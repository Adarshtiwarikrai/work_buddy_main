import { useState, useEffect, useRef } from "react";
import { UseSocket } from "./usestate";
import { Device } from "mediasoup-client";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";


const  Videocall=()=> {
  const { socket, sendmessage, message } = UseSocket();
  const videoRef = useRef(null);
 
 
  const [time,settime]=useState(0);
  
  const [isInitialized, setIsInitialized] = useState(false);
  const [device,setdevice]=useState(null);
  const [count,setcount]=useState(0);
  const transport=useRef([]);
  const producerId=useRef(null);
  const [stream,setstream]=useState(null);
  const remotestreams=useRef(new Map());
  const remotevideoref=useRef(new Map());
  const [update,setupdate]=useState(0);
  const [active, setactive] = useState(false)
 const getvideo =async ()=>{
  const video=await navigator.mediaDevices.getUserMedia({ video: true })
  setstream(video)
  if(videoRef.current){
    videoRef.current.srcObject = video
    videoRef.current.play()
  }
   return video
 }
 const showNotification = () => {
  toast.success("Notification sent!", {
    position: "top-right",
    autoClose: 3000, // 3 seconds
  });
};
  useEffect(() => {
    const handleTransport = async () => {
      const room1 = "room1";
      if(count==0){
        console.log(count,"fdddddddddddddddddddd")

        sendmessage({ type: 'joinroom', room: "room1" });
        setcount(count+1)
      }
      
      if(message.type=='roomcreated'){
        console.log("788888888888888888888888888888888888888888888888d")
        const device=new Device()
       await  device.load({
        routerRtpCapabilities: message.rtpCapabilities
        })
         setdevice(device)
       sendmessage({type:'createwebrtctransport',consumer:'sender'})
       
       sendmessage({type:'createwebrtctransport',consumer:'recevier'})

      }
      if(message.type==='transportcreated'){
        if(message.sender=='sender'){
        const  producertransport=device.createSendTransport(message.params)
         console.log("producer transport created",producertransport)
         producertransport.on('connect',async ({dtlsParameters},callback,reject)=>{
        sendmessage({type:'sender-transport',transportId:producertransport.id,dtlsParameters:dtlsParameters,params:message.params})
        callback()
         })
        producertransport.on('produce',async ({kind,rtpParameters},callback,reject)=>{
          const requestId = Math.random().toString(36).substr(2, 9);
             sendmessage({type:'sender-produce',id:requestId,transportId:producertransport.id,kind:kind, rtpParameters:rtpParameters,params:message.params})
             callback({id:message.producerId})
        })
       console.log("222222222222222222222222222222222222222222222222222222222222222222",producertransport)
       transport.current.push({
        id:producertransport.id,
        transport:producertransport,
        sender:'sender'
      })
        console.log(transport.current.length)
        const track=await getvideo();
        track.getTracks().forEach( async newtrack=>{
          const producer= await producertransport.produce({track:newtrack})
          producer.on('trackended',()=>{
            console.log("track ended")
          })
          console.log("producer created",producer)
        })
        }
        if(message.sender=='recevier'){
          console.log("receiver turdssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssn")
          const recvtransport= device.createRecvTransport(message.params)
          console.log("recv transport created",recvtransport)
          recvtransport.on('connect',async ({dtlsParameters},callback,reject)=>{
            sendmessage({type:'recevier-transport',transportId:recvtransport.id,dtlsParameters:dtlsParameters})
            callback()
          })
          transport.current.push({
            id:recvtransport.id,
            transport:recvtransport,
            sender:'receiver'
          })

          transport.current.forEach((item)=>console.log("this is prev to monday",item))
          console.log("mondayyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy",transport.current.length)
          console.log(recvtransport.id)
          console.log("prducer id from the recevier transport connected",producerId)
          console.log("prducer id from the recevier transport connected",device.rtpCapabilities)
          sendmessage({
            type:'consume',
            rtpParameters:device.rtpCapabilities,
            transportId:recvtransport.id,
            paused:false
           })
        }}
         
         if(message.type=='consumercreated'){
         
          const contransport=transport.current.find(t=>t.id==message.transportId)
          console.log("4555555555555555555555555555555555555555555555555555",transport.current.length,contransport,transport.current)
          const rectransport=await contransport.transport.consume({
            id:message.id,
            producerId:message.producerId,
            kind:message.kind,
            rtpParameters:message.rtpParameters,
            transportId:message.transportId,
           })
          console.log("this is what you looking for ",rectransport)
          const stream = new MediaStream();
          stream.addTrack(rectransport.track);
          console.log("this is what you looking for tracks",stream.getTracks())
         // if(!remotestreams.current.has(message.producerId)){
          // const streamId = streamManager.add(stream,{type: 'local',
          //   createdAt: Date.now()})
          // //}
         
          sendmessage({
            type:'addstream',
            stream:stream.id,
            metadata:{type: 'local',
                createdAt: Date.now()
              }
          })
          //console.log("this is after ",streamManager.get(streamId).getTracks())
         // remotestreams.current.get(message.producerId).push(stream)
         remotestreams.current.set(message.producerId,stream)
         console.log("asdfasdfjklasdfjlksdfjasldfjslkjflksdjflkasjdlkf",stream.getTracks(),remotestreams.current)
          setupdate(update+1)
         
          // dispatch(streamAdded({
          //   id: streamId,
          //   metadata: streamManager.getMetadata(streamId)
          // }));
          console.log(watch,"heyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy",stream.active,message.id)
         }
         if (message.type === 'newproducer') {
          console.log('New producer detected:', message.id);
          showNotification();
          // sendmessage({
          //     // type: 'createwebrtctransport',
          //     // consumer: true,
          //     // producerId: message.producerId
          // });
      }
      if(message.type=='producerconnected'){
        producerId.current=message.producerId
      }
      if(message.type=='addedstream'){
        console.log("addstream",message.status)
        sendmessage({
          type:'givestream'
        })
        // remotestreams.current.get(message.producerId).push(message.stream)
        setupdate(update+1)
      }
      if(message.type=='allstream'){
        console.log("allstream",message.streams)
      }
    }
     
    if (message) {
      handleTransport();
    }
  
  }, [message ,time,remotestreams]);
  useEffect(() => {
    
    if(active){
      remotevideoref.current.forEach((video)=>{
        
        if(video.srcObject){
          console.log(video,"this is the video")
          console.log(video.srcObject,"this is the video")
          video.play().then(()=>{
            console.log("video is playing")
          }).catch((err)=>{
            console.log(err,"this is the error")
          })
        }
      })
    }
  },[active])
  
  return (
  <>
  
   <div>
     
   <video ref={videoRef} autoPlay={true} playsInline ></video>
   {/* {Object.entries(watch).map(([userId, user]) => (
        <video
          key={userId}
          ref={el => {
            if (el) {
              const stream = remotestreams.current.get(userId); 
              console.log("you",stream)// ✅ Get actual `MediaStream`
              if (stream) {
                el.srcObject = stream;
                setTimeout(() => el.play(), 500);
              }
            }
          }}
          autoPlay
          playsInline
          muted
          style={{ width: 300, height: 200 }}
        />
      ))} */}
      
      {Array.from(remotestreams.current.values()).map((stream, index) => (
  <video
    key={index}
    ref={(el) => {
      if (el) {
        console.log("here buddy", stream.getTracks(), stream.getTracks()[0].enabled, remotestreams.current.size, index, Array.from(remotestreams.current.keys()));
        
        remotevideoref.current.set(index, el);
        el.srcObject = stream;
        
        if (active) {
          console.log("youououououuo", el.srcObject.getTracks());
          setTimeout(() => {
            el.play().then(() => {
              console.log("playing");
            });
          }, 1000);
        }
      }
    }}
    autoPlay={true}
    playsInline
    muted={!active}
    style={{ width: 300, height: 200 }}
  />
))}


      {!active&&(
        <button onClick={()=>setactive(true)}>CLICK ME </button>
      )}
   </div>
   </>
  );
}

export default Videocall;


// if(!remotestreams.current.has(message.producerId)){
//   remotestreams.current.set(message.producerId,[])
// }
// remotestreams.current.get(message.producerId).push(stream)