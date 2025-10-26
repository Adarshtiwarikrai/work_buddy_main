import { WebSocket, WebSocketServer } from "ws";
import * as mediasoup from 'mediasoup';
import { streamManager } from "./streammanger";
const wss = new WebSocketServer({ host: "0.0.0.0", port: 9000 });
let worker: mediasoup.types.Worker;
let rooms: Map<string, any> = new Map();
let peers: Map<WebSocket, any> = new Map();
let producers:Map<string,any>=new Map() // Key is now roomName + producerId

let roommapping:Map<any,any>=new Map();
const mediaCodecs = [
    {
        kind: "audio",
        mimeType: "audio/opus",
        clockRate: 48000,
        channels: 2,
    },
    {
        kind: "video",
        mimeType: "video/H264",
        clockRate: 90000,
        parameters: {
            "packetization-mode": 1,
            "profile-level-id": "42e01f",
            "level-asymmetry-allowed": 1,
        },
    },
];

const createRoom = async (message: any, ws: WebSocket) => {
  //  const roomName = Math.random().toString(36).substring(7); // Generate a random room name
     const roomName=message.room
    if (!rooms.has(roomName)) {
        const router = await worker.createRouter({ mediaCodecs });
        console.log
        rooms.set(roomName, { router, peers: new Set() });
        console.log(`Room created with ID: ${roomName}`);
        const room = rooms.get(roomName);
    }
    const room = rooms.get(roomName);
    room.peers.add(ws);
    peers.set(ws, {
        room: roomName,
        transport:new Set(),
        producer: new Set(),
        consumer: new Set()
    });
    
    ws.send(JSON.stringify({
        type: "roomcreated",
        roomid: roomName,
        rtpCapabilities: room.router.rtpCapabilities,
    }));

};

const createWebRtcTransport = async (router: mediasoup.types.Router) => {
    const transport = await router.createWebRtcTransport({
        listenIps: [{ ip: '0.0.0.0', announcedIp: '127.0.0.1' }],
        enableUdp: true,
        enableTcp: true,
        preferUdp: true,
        enableSctp: true
    });
    console.log(`Transport created with ID: ${transport.id}`);
    return transport;
};

const handleWebRtcTransport = async (message: any, ws: WebSocket) => {
    // if(roommapping.has(message.room)){
    //     let a=roommapping.get(message.room)
    //     ws.send(JSON.stringify({
    //         type: 'transportcreated',
    //         params:{
    //         id: a.id,
    //         iceParameters: transport.iceParameters,
    //         iceCandidates: transport.iceCandidates,
    //         dtlsParameters: transport.dtlsParameters,
    
    //         },
    //         sender:message.consumer==false?'sender':'receiver'
    //     }));
    // }
    const peer = peers.get(ws);
    if (!peer) {
        console.error('Peer not found');
        return;
    }
    const room = rooms.get(peer.room);
    if (!room) {
        console.error('Room not found');
        return;
    }
    const transport = await createWebRtcTransport(room.router);
    peers.get(ws).transport.add(transport);
    // if(!roommapping.has(message.room)){
    //     roommapping.set(message.room,{transport.id,
    //         iceParameters: transport.iceParameters,
    //         iceCandidates: transport.iceCandidates,
    //         dtlsParameters: transport.dtlsParameters,
    
    //         })
    // }
    ws.send(JSON.stringify({
        type: 'transportcreated',
        params:{
        id: transport.id,
        iceParameters: transport.iceParameters,
        iceCandidates: transport.iceCandidates,
        dtlsParameters: transport.dtlsParameters,

        },
        sender:message.consumer
    }));
};





const connecttransport = async (message: any, ws: WebSocket) => {
   const{dtlsParameters,transportId} = message;

   console.log("hiiiiii",transportId)
   const peer = peers.get(ws);
   const newtransport=Array.from(peer.transport).find((x) => x.id === transportId);

   if(!newtransport){
       console.error('Transport not found');
   }
   else{
    console.log(`Transport connected: ${newtransport.id}`)
   }
   await newtransport.connect({ dtlsParameters })
   console.log("kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk",Array.from(peers.get(ws).transport).length,Array.from(peers.get(ws).consumer).length,Array.from(peers.get(ws).producer).length)
   console.log("peers data structure:", peers);
   ws.send(JSON.stringify({ type: `${message.type}-transportconnected`,transportId:transportId ,params:message.params}));
   console.log("transported connected")
}
const transportproduce= async (message: any, ws: WebSocket) => {
    const {transportId,kind,rtpParameters}=message;
    const peer = peers.get(ws);
    console.log("working here ")
    const exsitroom=peers.get(ws).room
    const newtransport=Array.from(peer.transport).find((x) => x.id === transportId);
    if(newtransport){
     const newproducer=  await  newtransport.produce({ kind, rtpParameters })
      peers.get(ws).producer.add(newproducer);
       rooms.get(exsitroom).peers.forEach((peer) => {
        if (peer !== ws&&peer.readyState===WebSocket.OPEN) {

            const peerdata=peers.get(ws)
          peer.send(JSON.stringify({ type: "newproducer",
            id: newproducer.id,
            kind:kind,
            rtpParameters:rtpParameters }));
        }
       })

      console.log("newproducerididddddddddddddddddddddddddddddddddddddddd",newproducer.id)
      const roomname=peers.get(ws).roomname;
      const producerKey = `${exsitroom}_${newproducer.id}`;
      producers.set(producerKey, newproducer);
      console.log("newproducerididddddddddddddddddddddddddddddddddddddddd",producers)
     
     // ws.send(JSON.stringify({ type:"r",params:message.params}))
     ws.send(JSON.stringify({ type: "producerconnected", id:message.requestId,producerId:newproducer.id,kind:kind,rtpParameters:rtpParameters,transportId:transportId }));
     
    }
}



const transportconsume = async (message:any,ws:WebSocket) =>{
    const { transportId, rtpParameters,paused } = message;
    console.log(transportId, rtpParameters,paused ,"thisssssssssssssssssssssssuowwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww")
    const peerdata=peers.get(ws)
    // Get all producers for this room
    // const roomProducers = Array.from(producers.entries())
    //   .filter(([key]) => key.startsWith(exsitroom + "_"))
    //   .map(([_, producer]) => producer);

   const transportdata=Array.from(peerdata.transport).find((t) => t.id === transportId);
   if(!transportdata){
    console.log(Array.from(peerdata.consumer).length,Array.from(peerdata.producer).length,Array.from(peerdata.transport).length)
    return ;
   }
   console.log(rtpParameters)
    // Create consumers for all producers in the room
   for (const [key,value] of producers) {
    console.log("dasfffffffffffffffffffffffffffffffffffffffffffffffffffffff",value.id)
      const consumer = await transportdata.consume({
        producerId: value.id,
        rtpCapabilities: rtpParameters,
        paused
      });
      peers.get(ws).consumer.add(consumer);
      console.log('done',value)
      ws.send(JSON.stringify({
        type: "consumercreated",
        id: consumer.id,
        kind: consumer.kind,
        rtpParameters: consumer.rtpParameters,
        producerId: value.id,
        transportId: transportId,
        consumerId: consumer.id
      }));
    }
    
    const roomid=peers.get(ws).room;
    rooms.get(roomid).peers.forEach((peer) => {
           if (peer !== ws && peer.readyState === WebSocket.OPEN) {
             peer.send(JSON.stringify({ 
               type: "newproducer",
               id: transportdata.id,
      
             }));
           }
         });
   
    // peers.get(ws).consumer.add(consumer);
    // const exsitroom=peers.get(ws).room;
    // console.log("uuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu",rooms.get(exsitroom).peers.add(consumer))
    // rooms.get(exsitroom).peers.add(consumer)
    // peerdata.consumer.add(consumer);
       // Notify all peers about the new producer
    //    rooms.get(exsitroom).peers.forEach((peer) => {
    //      if (peer !== ws && peer.readyState === WebSocket.OPEN) {
    //        peer.send(JSON.stringify({ 
    //          type: "newproducer",
    //          id: newproducer.id,
    //          kind: kind,
    //          rtpParameters: rtpParameters
    //        }));
    //      }
    //    });

    // console.log("consumer added to peer",consumer.id)
    //   ws.send( JSON.stringify({
    //     type: "consumercreated",
    //     id: consumer.id,
    //     kind: consumer.kind,
    //     rtpParameters: consumer.rtpParameters,
    //     producerId: id,
    //     transportId: transportId,
    //     consumerId: consumer.id
    // }))
}
wss.on('listening', async () => {
    worker = await mediasoup.createWorker({
        rtcMinPort: 10000,
        rtcMaxPort: 20000
    });
    console.log('Mediasoup worker ready');
});

wss.on("connection", async (ws) => {
    console.log("New connection");
    ws.send(JSON.stringify({ type: "welcome" }));

    ws.on("message", async (data) => {

        const message = JSON.parse(data.toString());
        console.log("Received message:", message);

        if (message.type === 'joinroom') {
            await createRoom(message, ws);
            console.log("this is",peers.get(ws))
        }  
        if (message.type === 'createwebrtctransport') {
            await handleWebRtcTransport(message, ws);
            console.log("this is peer2",peers.get(ws))
        }
        if(message.type === 'sender-transport') {
            await connecttransport(message, ws);
        }
        if(message.type==='recevier-transport') {
            await connecttransport(message, ws);
        }
        if(message.type === 'sender-produce'){
            await transportproduce(message, ws);
        }
        if(message.type==='consume'){
            await transportconsume(message, ws);
        }
        if(message.type=='addstream'){
            streamManager.add(message.stream,message.metadata);
            ws.send(JSON.stringify({
                type:'addedstream',
                status:'success'
            }))
        }
        if(message.type=='givestream'){
           
            ws.send(JSON.stringify({
                type:'allstream',
                streams: streamManager.getAllIds();
            }))
        }
    })});
