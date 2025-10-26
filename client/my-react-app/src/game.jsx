import { useState, useEffect, useRef } from "react";
import { UseSocket } from "./usestate";
import { Device } from "mediasoup-client";

function Game() {
  const videoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const { socket, sendmessage, message } = UseSocket();
  const [device, setdevice] = useState(null);
  const [stream, setstream] = useState(null);
  const [producerTransport, setProducerTransport] = useState(null);
  const [consumerTransport, setConsumerTransport] = useState(null);
  const [isInitialized, setIsInitialized] = useState(false);

  // Get camera access and set up local video
  useEffect(() => {
    if (!isInitialized) {
      const initMedia = async () => {
        try {
          const mediaStream = await navigator.mediaDevices.getUserMedia({
            video: {
              width: { ideal: 640 },
              height: { ideal: 480 }
            },
            audio: true
          });
          
          console.log('Got media stream:', mediaStream.id);
          setstream(mediaStream);
          
          if (videoRef.current) {
            videoRef.current.srcObject = mediaStream;
            try{
              await videoRef.current.play()
              console.log("play success")
              console.log(videoRef.current)
            }
            catch(e){
              console.log("play error",e)
            }
            await videoRef.current.play().catch(e => console.log('Play error:', e));
            console.log('Local video playing');
          }
          
          setIsInitialized(true);
        } catch (err) {
          console.error("Media access error:", err.message);
        }
      };

      initMedia();
    }
  }, [isInitialized]);

  // Handle WebRTC messages
  useEffect(() => {
    const handleTransport = async () => {
      console.log('Message type:', message.type);
      
      try {
        switch (message.type) {
          case "rtp":
            const newDevice = new Device();
            await newDevice.load({ routerRtpCapabilities: message.data });
            setdevice(newDevice);
            console.log('Device loaded, requesting transport');
            sendmessage({ type: 'createwebrtctransport', sender: 'sender' });
            break;

          case "transportcreate":
            if (!device) {
              console.log('Device not ready yet');
              return;
            }

            if (message.sender === 'sender') {
              console.log('Creating send transport');
              const transport = device.createSendTransport(message.params);

              transport.on('connect', ({ dtlsParameters }, callback) => {
                console.log('Connecting send transport');
                sendmessage({
                  type: 'transport-connect',
                  sender: 'sender',
                  data: dtlsParameters
                });
                callback();
              });

              transport.on('produce', ({ kind, rtpParameters }, callback) => {
                console.log('Producing media');
                sendmessage({
                  type: 'transport-produce',
                  kind: kind,
                  rtp: rtpParameters
                });
                callback({ id: null });
              });

              setProducerTransport(transport);

              if (stream) {
                const videoTrack = stream.getVideoTracks()[0];
                if (videoTrack) {
                  console.log('Starting production with track:', videoTrack.id);
                  await transport.produce({ track: videoTrack });
                }
              }
            } else {
              console.log('Creating receive transport');
              const transport = device.createRecvTransport(message.params);

              transport.on('connect', ({ dtlsParameters }, callback) => {
                console.log('Connecting receive transport');
                sendmessage({
                  type: 'transport-connect',
                  sender: 'receiver',
                  data: dtlsParameters
                });
                callback();
              });

              setConsumerTransport(transport);
            }
            break;

          case "consumeSuccess":
            if (!consumerTransport) {
              console.log('Consumer transport not ready');
              return;
            }

            console.log('Consuming media');
            const { id, producerId, kind, rtpParameters } = message;
            const consumer = await consumerTransport.consume({
              id,
              producerId,
              kind,
              rtpParameters
            });

            const remoteStream = new MediaStream([consumer.track]);
            console.log('Created remote stream:', remoteStream.id);
            
            if (remoteVideoRef.current) {
              remoteVideoRef.current.srcObject = remoteStream;
              await remoteVideoRef.current.play().catch(e => console.log('Remote play error:', e));
              console.log('Remote video playing');
            }
            break;
        }
      } catch (error) {
        console.error('Transport error:', error.message);
      }
    };

    if (message) {
      handleTransport();
    }
  }, [message, device, stream]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => {
          track.stop();
          console.log('Stopped track:', track.id);
        });
      }
    };
  }, [stream]);

  return (
    <div className="bg-red-800 min-h-screen p-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="relative">
          <h2 className="text-white mb-2">Local Video</h2>
          <video 
            ref={videoRef}
            autoPlay 
            playsInline 
            muted 
            className="w-full bg-black rounded"
            style={{ minHeight: "300px" }}
          />
          {!stream && (
            <div className="absolute inset-0 flex items-center justify-center text-white">
              Initializing camera...
            </div>
          )}
        </div>
        <div className="relative">
          <h2 className="text-white mb-2">Remote Video</h2>
          <video 
            ref={remoteVideoRef}
            autoPlay 
            playsInline 
            className="w-full bg-black rounded"
            style={{ minHeight: "300px" }}
          />
        </div>
      </div>
      <div className="mt-4">
        <p className="text-white">
          Status: {isInitialized ? 'Connected' : 'Initializing...'}
        </p>
      </div>
    </div>
  );
}

export default Game;