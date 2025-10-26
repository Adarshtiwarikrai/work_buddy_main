import {WebSocket,WebSocketServer} from 'ws'
const wss=new WebSocketServer({port:3000})
wss.on('connection',(ws)=>{
    console.log('hiiii')
})