import { WebSocketServer } from "ws";

const PORT = Number(process.env.PORT || 8787);
const wss = new WebSocketServer({ port: PORT });

const rooms = new Map(); // room -> Set<ws>
let nextPeerSeq = 1;

function broadcastRoom(room, data, exclude = null) {
  const peers = rooms.get(room);
  if (!peers) return;
  const raw = JSON.stringify(data);
  for (const client of peers) {
    if (client !== exclude && client.readyState === 1) {
      client.send(raw);
    }
  }
}

function emitPeerList(room) {
  const peers = rooms.get(room);
  if (!peers) return;
  const ids = Array.from(peers).map((c) => c.peerId);
  broadcastRoom(room, { type: "peers", count: peers.size, ids });
}

wss.on("connection", (ws) => {
  ws.peerId = `p${nextPeerSeq++}`;
  ws.roomName = null;

  ws.on("message", (buf) => {
    let msg;
    try {
      msg = JSON.parse(buf.toString("utf8"));
    } catch {
      return;
    }

    if (msg.type === "join") {
      const room = String(msg.room || "room1").slice(0, 32);
      if (ws.roomName && rooms.has(ws.roomName)) {
        rooms.get(ws.roomName).delete(ws);
        emitPeerList(ws.roomName);
      }
      ws.roomName = room;
      if (!rooms.has(room)) rooms.set(room, new Set());
      rooms.get(room).add(ws);

      ws.send(JSON.stringify({ type: "welcome", id: ws.peerId, count: rooms.get(room).size }));
      emitPeerList(room);
      return;
    }

    if (!ws.roomName) return;
    if (msg.type === "state") {
      broadcastRoom(ws.roomName, { ...msg, id: ws.peerId }, ws);
    } else if (msg.type === "event") {
      broadcastRoom(ws.roomName, { ...msg, id: ws.peerId }, ws);
    }
  });

  ws.on("close", () => {
    if (ws.roomName && rooms.has(ws.roomName)) {
      const peers = rooms.get(ws.roomName);
      peers.delete(ws);
      if (peers.size === 0) rooms.delete(ws.roomName);
      else emitPeerList(ws.roomName);
    }
  });
});

console.log(`[unrailed-relay] listening on ws://localhost:${PORT}`);
