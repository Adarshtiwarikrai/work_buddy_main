"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
const ws_1 = require("ws");
const mediasoup = __importStar(require("mediasoup"));
const streammanger_1 = require("./streammanger");
const wss = new ws_1.WebSocketServer({ host: "0.0.0.0", port: 9000 });
let worker;
let rooms = new Map();
let peers = new Map();
let producers = new Map(); // Key is now roomName + producerId
let roommapping = new Map();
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
const createRoom = (message, ws) => __awaiter(void 0, void 0, void 0, function* () {
    //  const roomName = Math.random().toString(36).substring(7); // Generate a random room name
    const roomName = message.room;
    if (!rooms.has(roomName)) {
        const router = yield worker.createRouter({ mediaCodecs });
        console.log;
        rooms.set(roomName, { router, peers: new Set() });
        console.log(`Room created with ID: ${roomName}`);
        const room = rooms.get(roomName);
    }
    const room = rooms.get(roomName);
    room.peers.add(ws);
    peers.set(ws, {
        room: roomName,
        transport: new Set(),
        producer: new Set(),
        consumer: new Set()
    });
    ws.send(JSON.stringify({
        type: "roomcreated",
        roomid: roomName,
        rtpCapabilities: room.router.rtpCapabilities,
    }));
});
const createWebRtcTransport = (router) => __awaiter(void 0, void 0, void 0, function* () {
    const transport = yield router.createWebRtcTransport({
        listenIps: [{ ip: '0.0.0.0', announcedIp: '127.0.0.1' }],
        enableUdp: true,
        enableTcp: true,
        preferUdp: true,
        enableSctp: true
    });
    console.log(`Transport created with ID: ${transport.id}`);
    return transport;
});
const handleWebRtcTransport = (message, ws) => __awaiter(void 0, void 0, void 0, function* () {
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
    const transport = yield createWebRtcTransport(room.router);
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
        params: {
            id: transport.id,
            iceParameters: transport.iceParameters,
            iceCandidates: transport.iceCandidates,
            dtlsParameters: transport.dtlsParameters,
        },
        sender: message.consumer
    }));
});
const connecttransport = (message, ws) => __awaiter(void 0, void 0, void 0, function* () {
    const { dtlsParameters, transportId } = message;
    console.log("hiiiiii", transportId);
    const peer = peers.get(ws);
    const newtransport = Array.from(peer.transport).find((x) => x.id === transportId);
    if (!newtransport) {
        console.error('Transport not found');
    }
    else {
        console.log(`Transport connected: ${newtransport.id}`);
    }
    yield newtransport.connect({ dtlsParameters });
    console.log("kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk", Array.from(peers.get(ws).transport).length, Array.from(peers.get(ws).consumer).length, Array.from(peers.get(ws).producer).length);
    console.log("peers data structure:", peers);
    ws.send(JSON.stringify({ type: `${message.type}-transportconnected`, transportId: transportId, params: message.params }));
    console.log("transported connected");
});
const transportproduce = (message, ws) => __awaiter(void 0, void 0, void 0, function* () {
    const { transportId, kind, rtpParameters } = message;
    const peer = peers.get(ws);
    console.log("working here ");
    const exsitroom = peers.get(ws).room;
    const newtransport = Array.from(peer.transport).find((x) => x.id === transportId);
    if (newtransport) {
        const newproducer = yield newtransport.produce({ kind, rtpParameters });
        peers.get(ws).producer.add(newproducer);
        rooms.get(exsitroom).peers.forEach((peer) => {
            if (peer !== ws && peer.readyState === ws_1.WebSocket.OPEN) {
                const peerdata = peers.get(ws);
                peer.send(JSON.stringify({ type: "newproducer",
                    id: newproducer.id,
                    kind: kind,
                    rtpParameters: rtpParameters }));
            }
        });
        console.log("newproducerididddddddddddddddddddddddddddddddddddddddd", newproducer.id);
        const roomname = peers.get(ws).roomname;
        const producerKey = `${exsitroom}_${newproducer.id}`;
        producers.set(producerKey, newproducer);
        console.log("newproducerididddddddddddddddddddddddddddddddddddddddd", producers);
        // ws.send(JSON.stringify({ type:"r",params:message.params}))
        ws.send(JSON.stringify({ type: "producerconnected", id: message.requestId, producerId: newproducer.id, kind: kind, rtpParameters: rtpParameters, transportId: transportId }));
    }
});
const transportconsume = (message, ws) => __awaiter(void 0, void 0, void 0, function* () {
    const { transportId, rtpParameters, paused } = message;
    console.log(transportId, rtpParameters, paused, "thisssssssssssssssssssssssuowwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww");
    const peerdata = peers.get(ws);
    // Get all producers for this room
    // const roomProducers = Array.from(producers.entries())
    //   .filter(([key]) => key.startsWith(exsitroom + "_"))
    //   .map(([_, producer]) => producer);
    const transportdata = Array.from(peerdata.transport).find((t) => t.id === transportId);
    if (!transportdata) {
        console.log(Array.from(peerdata.consumer).length, Array.from(peerdata.producer).length, Array.from(peerdata.transport).length);
        return;
    }
    console.log(rtpParameters);
    // Create consumers for all producers in the room
    for (const [key, value] of producers) {
        console.log("dasfffffffffffffffffffffffffffffffffffffffffffffffffffffff", value.id);
        const consumer = yield transportdata.consume({
            producerId: value.id,
            rtpCapabilities: rtpParameters,
            paused
        });
        peers.get(ws).consumer.add(consumer);
        console.log('done', value);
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
    const roomid = peers.get(ws).room;
    rooms.get(roomid).peers.forEach((peer) => {
        if (peer !== ws && peer.readyState === ws_1.WebSocket.OPEN) {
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
});
wss.on('listening', () => __awaiter(void 0, void 0, void 0, function* () {
    worker = yield mediasoup.createWorker({
        rtcMinPort: 10000,
        rtcMaxPort: 20000
    });
    console.log('Mediasoup worker ready');
}));
wss.on("connection", (ws) => __awaiter(void 0, void 0, void 0, function* () {
    console.log("New connection");
    ws.send(JSON.stringify({ type: "welcome" }));
    ws.on("message", (data) => __awaiter(void 0, void 0, void 0, function* () {
        const message = JSON.parse(data.toString());
        console.log("Received message:", message);
        if (message.type === 'joinroom') {
            yield createRoom(message, ws);
            console.log("this is", peers.get(ws));
        }
        if (message.type === 'createwebrtctransport') {
            yield handleWebRtcTransport(message, ws);
            console.log("this is peer2", peers.get(ws));
        }
        if (message.type === 'sender-transport') {
            yield connecttransport(message, ws);
        }
        if (message.type === 'recevier-transport') {
            yield connecttransport(message, ws);
        }
        if (message.type === 'sender-produce') {
            yield transportproduce(message, ws);
        }
        if (message.type === 'consume') {
            yield transportconsume(message, ws);
        }
        if (message.type == 'addstream') {
            streammanger_1.streamManager.add(message.stream, message.metadata);
            ws.send(JSON.stringify({
                type: 'addedstream',
                status: 'success'
            }));
        }
        if (message.type == 'givestream') {
            ws.send(JSON.stringify({
                type: 'allstream',
                streams: streammanger_1.streamManager.getAllIds()
            }));
        }
    }));
}));
