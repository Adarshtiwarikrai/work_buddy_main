import { WebSocket, WebSocketServer } from "ws";
import * as mediasoup from "mediasoup";

const wss = new WebSocketServer({ port: 3001 });
let worker;
let producer;
let consumer;
let router;
let producerTransport;
let consumerTransport;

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

wss.on("connection", async (ws) => {
  try {
    console.log("New WebSocket connection");
    ws.send(JSON.stringify({ type: "hello" }));
    
    if (!worker) {
      worker = await mediasoup.createWorker({ 
        rtcMinPort: 2000, 
        rtcMaxPort: 2020 
      });
      router = await worker.createRouter({ mediaCodecs });
    }
    
    ws.send(JSON.stringify({ type: "rtp", data: router.rtpCapabilities }));

    ws.on("message", async (data) => {
      try {
        const message = JSON.parse(data.toString());
        console.log("Received message:", message.type);

        if (message.type === 'createwebrtctransport') {
          console.log("Creating transport for:", message.sender);
          const transport = await createWebRtcTransport(router, ws, message.sender);
          
          if (message.sender === 'sender') {
            producerTransport = transport;
          } else {
            consumerTransport = transport;
          }
        }

        if (message.type === 'transport-connect') {
          console.log("Connecting transport for:", message.sender);
          const transport = message.sender === 'sender' ? producerTransport : consumerTransport;
          
          if (!transport) {
            console.error(`Transport not found for ${message.sender}`);
            return;
          }

          await transport.connect({ dtlsParameters: message.data });
          console.log(`Transport connected for ${message.sender}`);
          
          // Send success acknowledgment
          ws.send(JSON.stringify({ 
            type: 'transport-connected', 
            sender: message.sender 
          }));
        }

        if (message.type === 'transport-produce') {
          console.log("Producing media");
          if (!producerTransport) {
            console.error('Producer transport not found');
            return;
          }

          producer = await producerTransport.produce({
            kind: message.kind,
            rtpParameters: message.rtp,
          });

          console.log("Producer created:", producer.id);
          ws.send(JSON.stringify({ 
            type: 'producer-created', 
            id: producer.id 
          }));
        }

        if (message.type === 'consume') {
          console.log("Setting up consumer");
          if (!consumerTransport || !producer) {
            console.error('Consumer transport or producer not found');
            return;
          }

          if (router.canConsume({
            producerId: producer.id,
            rtpCapabilities: message.rtpCapabilities
          })) {
            consumer = await consumerTransport.consume({
              producerId: producer.id,
              rtpCapabilities: message.rtpCapabilities,
              paused: false,
            });

            console.log("Consumer created:", consumer.id);
            ws.send(JSON.stringify({
              type: 'consumer-created',
              id: consumer.id,
              producerId: producer.id,
              kind: consumer.kind,
              rtpParameters: consumer.rtpParameters
            }));
          }
        }
      } catch (error) {
        console.error("Message handling error:", error);
        ws.send(JSON.stringify({ 
          type: 'error', 
          message: error.message 
        }));
      }
    });
  } catch (error) {
    console.error("Connection error:", error);
    ws.send(JSON.stringify({ 
      type: 'error', 
      message: error.message 
    }));
  }
});

const createWebRtcTransport = async (router, ws, sender) => {
  const transport = await router.createWebRtcTransport({
    listenIps: [{ ip: "0.0.0.0", announcedIp: "127.0.0.1" }],
    enableUdp: true,
    enableTcp: true,
    preferUdp: true,
  });

  console.log(`Transport created for ${sender}:`, transport.id);
  ws.send(JSON.stringify({
    type: "transportcreate",
    sender: sender,
    params: {
      id: transport.id,
      iceParameters: transport.iceParameters,
      iceCandidates: transport.iceCandidates,
      dtlsParameters: transport.dtlsParameters,
    },
  }));
  return transport;
};
