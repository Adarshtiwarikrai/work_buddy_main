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
const wss = new ws_1.WebSocketServer({ port: 3001 });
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
wss.on("connection", (ws) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        console.log("New WebSocket connection");
        ws.send(JSON.stringify({ type: "hello" }));
        if (!worker) {
            worker = yield mediasoup.createWorker({
                rtcMinPort: 2000,
                rtcMaxPort: 2020
            });
            router = yield worker.createRouter({ mediaCodecs });
        }
        ws.send(JSON.stringify({ type: "rtp", data: router.rtpCapabilities }));
        ws.on("message", (data) => __awaiter(void 0, void 0, void 0, function* () {
            try {
                const message = JSON.parse(data.toString());
                console.log("Received message:", message.type);
                if (message.type === 'createwebrtctransport') {
                    console.log("Creating transport for:", message.sender);
                    const transport = yield createWebRtcTransport(router, ws, message.sender);
                    if (message.sender === 'sender') {
                        producerTransport = transport;
                    }
                    else {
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
                    yield transport.connect({ dtlsParameters: message.data });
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
                    producer = yield producerTransport.produce({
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
                        consumer = yield consumerTransport.consume({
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
            }
            catch (error) {
                console.error("Message handling error:", error);
                ws.send(JSON.stringify({
                    type: 'error',
                    message: error.message
                }));
            }
        }));
    }
    catch (error) {
        console.error("Connection error:", error);
        ws.send(JSON.stringify({
            type: 'error',
            message: error.message
        }));
    }
}));
const createWebRtcTransport = (router, ws, sender) => __awaiter(void 0, void 0, void 0, function* () {
    const transport = yield router.createWebRtcTransport({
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
});
