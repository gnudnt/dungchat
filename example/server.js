const express = require('express');
const http = require('http');
const WebSocket = require('ws');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Lưu trữ User và Phòng
const users = new Map();
const rooms = new Map();

// Hàm ghi log có thời gian
function log(msg) {
  const time = new Date().toISOString().replace('T', ' ').substring(0, 19);
  console.log(`[${time}] ${msg}`);
}

// === HEARTBEAT: Giữ kết nối không bị Nginx cắt ===
const interval = setInterval(function ping() {
  wss.clients.forEach(function each(ws) {
    if (ws.isAlive === false) return ws.terminate();
    ws.isAlive = false;
    ws.ping();
  });
}, 30000);

wss.on('close', function close() { clearInterval(interval); });

// Helper functions
function joinRoom(ws, roomId) {
  if (!rooms.has(roomId)) rooms.set(roomId, new Set());
  rooms.get(roomId).add(ws);
  ws.__roomId = roomId;
}

function leaveRoom(ws) {
  const roomId = ws.__roomId;
  if (!roomId) return;
  const set = rooms.get(roomId);
  if (set) {
    set.delete(ws);
    if (set.size === 0) {
      rooms.delete(roomId);
      log(`ROOM: Phong ${roomId} da xoa.`);
    }
  }
}

function broadcastToRoom(roomId, sender, payload) {
  const set = rooms.get(roomId);
  if (!set) return;
  for (const client of set) {
    if (client !== sender && client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}

wss.on('connection', (ws, req) => {
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });

  const ip = req.socket.remoteAddress;

  ws.on('message', (raw) => {
    let msg = {};
    try { msg = JSON.parse(raw); } catch (e) { return; }

    if (msg.type === 'login') {
      const name = msg.name;
      ws.__username = name;
      users.set(name, ws);
      log(`LOGIN: User '${name}' (IP: ${ip})`);
      ws.send(JSON.stringify({ type: 'login_success', name: name }));
    }
    else if (msg.type === 'call_request') {
      const caller = ws.__username;
      const target = msg.target;
      log(`CALL: '${caller}' -> '${target}'`);
      const targetWs = users.get(target);
      if (targetWs && targetWs.readyState === WebSocket.OPEN) {
        targetWs.send(JSON.stringify({ type: 'incoming_call', from: caller }));
      } else {
        ws.send(JSON.stringify({ type: 'user_not_found', target: target }));
      }
    }
    else if (msg.type === 'call_response') {
      const responder = ws.__username;
      const callerName = msg.to;
      const decision = msg.response;
      log(`RESPONSE: '${responder}' -> ${decision}`);
      
      const callerWs = users.get(callerName);
      if (decision === 'accept') {
        const roomId = `room-${Date.now()}`;
        const p = JSON.stringify({ type: 'start_call', room: roomId });
        ws.send(p);
        if (callerWs) callerWs.send(p);
      } else {
        if (callerWs) callerWs.send(JSON.stringify({ type: 'call_rejected', from: responder }));
      }
    }
    else if (msg.type === 'join') { joinRoom(ws, msg.room); }
    else if (['offer', 'answer', 'candidate'].includes(msg.type)) {
      const roomId = ws.__roomId;
      if (roomId) broadcastToRoom(roomId, ws, JSON.stringify({ ...msg, room: roomId }));
    }
  });

  ws.on('close', () => {
    if (ws.__username) {
      users.delete(ws.__username);
      log(`DISCONNECT: '${ws.__username}'`);
    }
    leaveRoom(ws);
  });
});

server.listen(8080, () => {
  log('SERVER STARTED ON PORT 8080');
});