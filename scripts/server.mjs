import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT) || 5174;
const HOST = process.env.HOST || '0.0.0.0';
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm'
};

// ---------------- LAN IP Discovery ----------------
function getLanAddresses() {
  const nets = os.networkInterfaces();
  const list = [];
  for (const [iface, addrs] of Object.entries(nets)) {
    if (!addrs) continue;
    for (const addr of addrs) {
      if (addr.family === 'IPv4' && !addr.internal) {
        list.push({ iface, address: addr.address });
      }
    }
  }
  const priority = (ip) => {
    if (ip.startsWith('192.168.')) return 0;
    if (ip.startsWith('10.')) return 1;
    if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return 2;
    return 3;
  };
  list.sort((a, b) => priority(a.address) - priority(b.address));
  return list;
}

// ---------------- RFC 6455 WebSocket Connection ----------------
function encodeWsFrame(payloadBuf, opcode = 0x1) {
  const len = payloadBuf.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x80 | opcode;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payloadBuf]);
}

class WsClient {
  constructor(socket, id) {
    this.socket = socket;
    this.id = id;
    this.name = `CMD-${id.slice(0, 4).toUpperCase()}`;
    this.roomCode = null;
    this.nation = 'ru';
    this.tankClass = 'ru_t72b3';
    this.team = 'blue';
    this.ready = false;
    this.closed = false;
    this.lastSeen = Date.now();
    this.recvBuf = Buffer.alloc(0);
    this.fragChunks = [];
    this.fragOpcode = 0;

    socket.setNoDelay(true);
    socket.on('data', (chunk) => this._onData(chunk));
    socket.on('close', () => this._handleClose());
    socket.on('error', () => this._handleClose());
  }

  send(obj) {
    if (this.closed || this.socket.destroyed) return;
    try {
      const payload = Buffer.from(JSON.stringify(obj), 'utf8');
      this.socket.write(encodeWsFrame(payload, 0x1));
    } catch {
      this._handleClose();
    }
  }

  sendRawFrame(buf, opcode) {
    if (this.closed || this.socket.destroyed) return;
    try {
      this.socket.write(encodeWsFrame(buf, opcode));
    } catch {
      this._handleClose();
    }
  }

  close() {
    if (this.closed) return;
    try {
      this.sendRawFrame(Buffer.alloc(0), 0x8);
      this.socket.end();
    } catch {
      // ignore
    }
    this._handleClose();
  }

  _handleClose() {
    if (this.closed) return;
    this.closed = true;
    onClientDisconnect(this);
  }

  _onData(chunk) {
    this.lastSeen = Date.now();
    this.recvBuf = Buffer.concat([this.recvBuf, chunk]);
    if (this.recvBuf.length > 2 * 1024 * 1024) {
      this.close();
      return;
    }

    while (this.recvBuf.length >= 2) {
      const b0 = this.recvBuf[0];
      const b1 = this.recvBuf[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let payloadLen = b1 & 0x7f;
      let offset = 2;

      if (payloadLen === 126) {
        if (this.recvBuf.length < 4) return;
        payloadLen = this.recvBuf.readUInt16BE(2);
        offset = 4;
      } else if (payloadLen === 127) {
        if (this.recvBuf.length < 10) return;
        const bigLen = this.recvBuf.readBigUInt64BE(2);
        if (bigLen > 2097152n) {
          this.close();
          return;
        }
        payloadLen = Number(bigLen);
        offset = 10;
      }

      const maskLen = masked ? 4 : 0;
      const frameLen = offset + maskLen + payloadLen;
      if (this.recvBuf.length < frameLen) return;

      let maskKey = null;
      if (masked) {
        maskKey = this.recvBuf.subarray(offset, offset + 4);
        offset += 4;
      }

      const payload = Buffer.from(this.recvBuf.subarray(offset, offset + payloadLen));
      this.recvBuf = this.recvBuf.subarray(frameLen);

      if (masked && maskKey) {
        for (let i = 0; i < payload.length; i++) {
          payload[i] ^= maskKey[i & 3];
        }
      }

      if (opcode === 0x8) {
        this.close();
        return;
      }
      if (opcode === 0x9) {
        this.sendRawFrame(payload, 0xA);
        continue;
      }
      if (opcode === 0xA) {
        continue;
      }

      if (opcode === 0x1 || opcode === 0x2) {
        if (fin) {
          this._dispatchMessage(opcode, payload);
        } else {
          this.fragOpcode = opcode;
          this.fragChunks = [payload];
        }
      } else if (opcode === 0x0) {
        if (this.fragChunks.length > 0) {
          this.fragChunks.push(payload);
          if (fin) {
            const full = Buffer.concat(this.fragChunks);
            const op = this.fragOpcode;
            this.fragChunks = [];
            this.fragOpcode = 0;
            this._dispatchMessage(op, full);
          }
        }
      }
    }
  }

  _dispatchMessage(opcode, payload) {
    if (opcode !== 0x1) return;
    try {
      const msg = JSON.parse(payload.toString('utf8'));
      onClientMessage(this, msg);
    } catch {
      // Ignore malformed JSON frames
    }
  }
}

// ---------------- Room Manager (2-8 Players) ----------------
const clients = new Map();
const rooms = new Map();

function generateRoomCode() {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return String(Date.now()).slice(-4);
}

function sanitizeName(name, fallback) {
  const clean = String(name || '').replace(/[^\p{L}\p{N}_\-\s]/gu, '').trim().slice(0, 14);
  return clean || fallback;
}

function serializeRoom(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    mode: room.mode,
    mapIndex: room.mapIndex,
    roundsToWin: room.roundsToWin,
    fillBots: room.fillBots,
    started: room.started,
    maxPlayers: 8,
    players: room.players.map((p, idx) => ({
      id: p.id,
      name: p.name,
      nation: p.nation || 'ru',
      tankClass: p.tankClass,
      team: p.team,
      ready: p.ready,
      isHost: p.id === room.hostId,
      slotIndex: idx
    }))
  };
}

function getPublicRoomList() {
  const list = [];
  for (const room of rooms.values()) {
    list.push({
      code: room.code,
      hostName: room.players.find((p) => p.id === room.hostId)?.name || 'HOST',
      mode: room.mode,
      mapIndex: room.mapIndex,
      count: room.players.length,
      maxPlayers: 8,
      started: room.started
    });
  }
  return list;
}

function broadcastRoom(room, msg, excludeId = null) {
  for (const player of room.players) {
    if (excludeId && player.id === excludeId) continue;
    player.send(msg);
  }
}

function autoPickTeam(room) {
  if (room.mode !== 'lan_cs') return 'blue';
  const blueCount = room.players.filter((p) => p.team === 'blue').length;
  const redCount = room.players.filter((p) => p.team === 'red').length;
  return blueCount <= redCount ? 'blue' : 'red';
}

function leaveCurrentRoom(client) {
  if (!client.roomCode) return;
  const room = rooms.get(client.roomCode);
  client.roomCode = null;
  client.ready = false;
  if (!room) return;

  room.players = room.players.filter((p) => p.id !== client.id);
  if (room.players.length === 0) {
    rooms.delete(room.code);
    return;
  }

  if (room.hostId === client.id) {
    room.hostId = room.players[0].id;
    room.players[0].ready = true;
  }
  broadcastRoom(room, { type: 'room_update', room: serializeRoom(room) });
  broadcastRoom(room, { type: 'player_left', id: client.id, hostId: room.hostId });
}

function onClientDisconnect(client) {
  leaveCurrentRoom(client);
  clients.delete(client.id);
}

function onClientMessage(client, msg) {
  if (!msg || typeof msg.type !== 'string') return;

  switch (msg.type) {
    case 'ping': {
      client.send({ type: 'pong', t: msg.t || Date.now() });
      break;
    }
    case 'list_rooms': {
      client.send({ type: 'room_list', rooms: getPublicRoomList() });
      break;
    }
    case 'create_room': {
      leaveCurrentRoom(client);
      const code = generateRoomCode();
      client.name = sanitizeName(msg.name, client.name);
      client.nation = String(msg.nation || 'ru').slice(0, 8);
      client.tankClass = msg.tankClass || 'ru_t72b3';
      const mode = msg.mode === 'lan_cs' ? 'lan_cs' : msg.mode === 'lan_endless' ? 'lan_endless' : 'lan_coop';
      client.team = 'blue';
      client.ready = true;
      const room = {
        code,
        hostId: client.id,
        mode,
        mapIndex: Number.isInteger(msg.mapIndex) ? msg.mapIndex : 0,
        roundsToWin: Number.isInteger(msg.roundsToWin) ? Math.max(1, Math.min(7, msg.roundsToWin)) : 3,
        fillBots: msg.fillBots !== false,
        started: false,
        players: [client],
        createdAt: Date.now()
      };
      rooms.set(code, room);
      client.roomCode = code;
      client.send({ type: 'room_joined', room: serializeRoom(room), you: client.id });
      break;
    }
    case 'join_room': {
      leaveCurrentRoom(client);
      let code = String(msg.code || '').toUpperCase().trim();
      let room = code ? rooms.get(code) : null;
      if (!room && msg.quickJoin) {
        for (const r of rooms.values()) {
          if (!r.started && r.players.length < 8) {
            room = r;
            code = r.code;
            break;
          }
        }
      }
      if (!room) {
        client.send({ type: 'error', code: 'ROOM_NOT_FOUND' });
        return;
      }
      if (room.players.length >= 8) {
        client.send({ type: 'error', code: 'ROOM_FULL' });
        return;
      }
      if (room.started) {
        client.send({ type: 'error', code: 'MATCH_ALREADY_STARTED' });
        return;
      }
      client.name = sanitizeName(msg.name, client.name);
      client.nation = String(msg.nation || 'ru').slice(0, 8);
      client.tankClass = msg.tankClass || 'ru_t72b3';
      client.team = autoPickTeam(room);
      client.ready = false;
      client.roomCode = room.code;
      room.players.push(client);
      client.send({ type: 'room_joined', room: serializeRoom(room), you: client.id });
      broadcastRoom(room, { type: 'room_update', room: serializeRoom(room) }, client.id);
      break;
    }
    case 'leave_room': {
      leaveCurrentRoom(client);
      client.send({ type: 'room_left' });
      break;
    }
    case 'update_player': {
      const room = client.roomCode ? rooms.get(client.roomCode) : null;
      if (!room) return;
      if (msg.name !== undefined) client.name = sanitizeName(msg.name, client.name);
      if (msg.nation) client.nation = String(msg.nation).slice(0, 8);
      if (msg.tankClass) client.tankClass = String(msg.tankClass);
      if (msg.team === 'blue' || msg.team === 'red') {
        client.team = room.mode === 'lan_cs' ? msg.team : 'blue';
      }
      if (typeof msg.ready === 'boolean') client.ready = msg.ready;
      broadcastRoom(room, { type: 'room_update', room: serializeRoom(room) });
      break;
    }
    case 'update_settings': {
      const room = client.roomCode ? rooms.get(client.roomCode) : null;
      if (!room || room.hostId !== client.id) return;
      if (msg.mode === 'lan_coop' || msg.mode === 'lan_cs' || msg.mode === 'lan_endless') {
        room.mode = msg.mode;
        if (room.mode !== 'lan_cs') {
          for (const p of room.players) p.team = 'blue';
          room.mapIndex = Math.max(0, Math.min(room.mode === 'lan_endless' ? 5 : 35, room.mapIndex));
        } else {
          room.players.forEach((p, idx) => {
            p.team = idx % 2 === 0 ? 'blue' : 'red';
          });
          room.mapIndex = Math.max(0, Math.min(3, room.mapIndex));
        }
      }
      if (Number.isInteger(msg.mapIndex)) room.mapIndex = Math.max(0, msg.mapIndex);
      if (typeof msg.fillBots === 'boolean') room.fillBots = msg.fillBots;
      if (Number.isInteger(msg.roundsToWin)) {
        room.roundsToWin = Math.max(1, Math.min(7, msg.roundsToWin));
      }
      broadcastRoom(room, { type: 'room_update', room: serializeRoom(room) });
      break;
    }
    case 'start_match': {
      const room = client.roomCode ? rooms.get(client.roomCode) : null;
      if (!room || room.hostId !== client.id) return;
      room.started = true;
      const seed = Math.floor(Math.random() * 1e9);
      broadcastRoom(room, {
        type: 'match_start',
        seed,
        room: serializeRoom(room)
      });
      break;
    }
    case 'return_lobby': {
      const room = client.roomCode ? rooms.get(client.roomCode) : null;
      if (!room || room.hostId !== client.id) return;
      room.started = false;
      for (const p of room.players) p.ready = p.id === room.hostId;
      broadcastRoom(room, { type: 'lobby_return', room: serializeRoom(room) });
      break;
    }
    case 'input': {
      const room = client.roomCode ? rooms.get(client.roomCode) : null;
      if (!room || !room.started) return;
      const host = room.players.find((p) => p.id === room.hostId);
      if (host && host.id !== client.id) {
        host.send({ type: 'peer_input', fromId: client.id, input: msg.input });
      }
      break;
    }
    case 'buy_request': {
      const room = client.roomCode ? rooms.get(client.roomCode) : null;
      if (!room || !room.started) return;
      const host = room.players.find((p) => p.id === room.hostId);
      if (host) {
        host.send({ type: 'peer_buy', fromId: client.id, itemId: msg.itemId });
      }
      break;
    }
    case 'command_request': {
      const room = client.roomCode ? rooms.get(client.roomCode) : null;
      if (!room || !room.started) return;
      const host = room.players.find((p) => p.id === room.hostId);
      if (host) {
        host.send({
          type: 'peer_command',
          fromId: client.id,
          cmdId: msg.cmdId,
          tx: msg.tx,
          ty: msg.ty,
          nation: msg.nation || client.nation || 'ru'
        });
      }
      break;
    }
    case 'state': {
      const room = client.roomCode ? rooms.get(client.roomCode) : null;
      if (!room || room.hostId !== client.id) return;
      broadcastRoom(room, { type: 'state', snapshot: msg.snapshot }, client.id);
      break;
    }
    case 'event': {
      const room = client.roomCode ? rooms.get(client.roomCode) : null;
      if (!room || room.hostId !== client.id) return;
      broadcastRoom(room, { type: 'event', event: msg.event }, client.id);
      break;
    }
    case 'chat': {
      const room = client.roomCode ? rooms.get(client.roomCode) : null;
      if (!room) return;
      const text = String(msg.text || '').trim().slice(0, 120);
      if (!text) return;
      broadcastRoom(room, {
        type: 'chat',
        fromId: client.id,
        name: client.name,
        team: client.team,
        text
      });
      break;
    }
  }
}

// ---------------- Static HTTP + Gzip Cache + LAN API Server ----------------
const GZIP_EXTS = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg']);
const staticCache = new Map();

function serveStatic(req, res, urlPath) {
  let relPath = decodeURIComponent(urlPath.split('?')[0]);
  if (relPath === '/' || relPath === '') relPath = '/index.html';

  const safePath = path.normalize(relPath).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(ROOT, safePath);

  if (!fullPath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(fullPath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    const etag = `"${stat.size}-${Math.floor(stat.mtimeMs)}"`;
    const acceptEnc = String(req.headers['accept-encoding'] || '');
    const wantGzip = GZIP_EXTS.has(ext) && acceptEnc.includes('gzip');

    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, { 'ETag': etag, 'Access-Control-Allow-Origin': '*' });
      res.end();
      return;
    }

    const cacheKey = `${fullPath}:${stat.mtimeMs}:${wantGzip ? 'gz' : 'raw'}`;
    const sendBuf = (buf) => {
      const headers = {
        'Content-Type': mime,
        'Content-Length': buf.length,
        'ETag': etag,
        'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=15',
        'Access-Control-Allow-Origin': '*'
      };
      if (wantGzip) {
        headers['Content-Encoding'] = 'gzip';
        headers['Vary'] = 'Accept-Encoding';
      }
      res.writeHead(200, headers);
      if (req.method === 'HEAD') res.end();
      else res.end(buf);
    };

    const cached = staticCache.get(cacheKey);
    if (cached) {
      sendBuf(cached);
      return;
    }

    fs.readFile(fullPath, (readErr, raw) => {
      if (readErr) {
        res.writeHead(500);
        res.end('Read Error');
        return;
      }
      if (!wantGzip) {
        if (raw.length < 512000) staticCache.set(cacheKey, raw);
        sendBuf(raw);
        return;
      }
      zlib.gzip(raw, { level: 6 }, (gzErr, gzBuf) => {
        const out = gzErr ? raw : gzBuf;
        if (!gzErr) staticCache.set(cacheKey, out);
        sendBuf(out);
      });
    });
  });
}

const server = http.createServer((req, res) => {
  const urlPath = req.url || '/';

  if (urlPath.startsWith('/api/lan-info')) {
    const addrs = getLanAddresses();
    const urls = addrs.map((a) => `http://${a.address}:${PORT}`);
    const body = JSON.stringify({
      ok: true,
      port: PORT,
      hostname: os.hostname(),
      addresses: addrs,
      urls,
      rooms: getPublicRoomList(),
      onlinePlayers: clients.size
    });
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*'
    });
    res.end(body);
    return;
  }

  serveStatic(req, res, urlPath);
});

server.on('upgrade', (req, socket) => {
  const urlPath = (req.url || '').split('?')[0];
  if (urlPath !== '/ws') {
    socket.destroy();
    return;
  }
  const key = req.headers['sec-websocket-key'];
  if (!key) {
    socket.destroy();
    return;
  }
  const accept = crypto
    .createHash('sha1')
    .update(key + WS_GUID)
    .digest('base64');

  const headers = [
    'HTTP/1.1 101 Switching Protocols',
    'Upgrade: websocket',
    'Connection: Upgrade',
    `Sec-WebSocket-Accept: ${accept}`,
    '',
    ''
  ].join('\r\n');

  socket.write(headers);
  const id = crypto.randomBytes(6).toString('hex');
  const client = new WsClient(socket, id);
  clients.set(id, client);
  client.send({
    type: 'welcome',
    id,
    rooms: getPublicRoomList()
  });
});

// Keepalive ping every 20s to detect dropped Wi-Fi peers cleanly
const heartbeat = setInterval(() => {
  const now = Date.now();
  for (const client of clients.values()) {
    if (now - client.lastSeen > 55000) {
      client.close();
    } else {
      client.sendRawFrame(Buffer.from('hb'), 0x9);
    }
  }
}, 20000);
heartbeat.unref();

server.listen(PORT, HOST, () => {
  const addrs = getLanAddresses();
  console.log('');
  console.log('==============================================================');
  console.log('  IRON BASTION: TANK ASSAULT — DEV & LAN MULTIPLAYER SERVER');
  console.log('==============================================================');
  console.log(`  Local:    http://localhost:${PORT}`);
  if (addrs.length > 0) {
    for (const a of addrs) {
      console.log(`  LAN/WiFi: http://${a.address}:${PORT}  (${a.iface})`);
    }
  } else {
    console.log('  LAN/WiFi: Connect to Wi-Fi or Phone Hotspot to share over LAN');
  }
  console.log('  WebSocket LAN Hub: ws://<LAN-IP>:' + PORT + '/ws');
  console.log('==============================================================');
  console.log('');
});
