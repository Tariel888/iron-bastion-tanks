// Zero-dependency LAN / Wi-Fi WebSocket Client for 2-8 Player Squads

export class LanClient {
  constructor() {
    this.ws = null;
    this.id = null;
    this.room = null;
    this.connected = false;
    this.pingMs = 0;
    this.lanInfo = { urls: [], rooms: [], offline: false };
    this.listeners = new Map();
    this._pingTimer = null;
    this._customBaseUrl = null;
  }

  on(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(fn);
    return () => this.listeners.get(type)?.delete(fn);
  }

  emit(type, data) {
    const set = this.listeners.get(type);
    if (!set) return;
    for (const fn of set) {
      try {
        fn(data);
      } catch (e) {
        console.error('[LAN listener error]', e);
      }
    }
  }

  getHttpBase() {
    if (this._customBaseUrl) return this._customBaseUrl.replace(/\/$/, '');
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      return location.origin;
    }
    return 'http://localhost:5174';
  }

  getWsUrl() {
    const base = this.getHttpBase();
    return base.replace(/^http/i, 'ws') + '/ws';
  }

  setCustomServer(url) {
    const trimmed = String(url || '').trim();
    if (!trimmed) {
      this._customBaseUrl = null;
      return;
    }
    if (/^wss?:\/\//i.test(trimmed)) {
      this._customBaseUrl = trimmed.replace(/^ws/i, 'http').replace(/\/ws$/i, '');
    } else {
      this._customBaseUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
    }
  }

  async fetchLanInfo() {
    try {
      const res = await fetch(`${this.getHttpBase()}/api/lan-info`, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      this.lanInfo = {
        urls: Array.isArray(data.urls) ? data.urls : [],
        rooms: Array.isArray(data.rooms) ? data.rooms : [],
        onlinePlayers: data.onlinePlayers || 0,
        offline: Boolean(data.offline)
      };
      this.emit('lan_info', this.lanInfo);
      return this.lanInfo;
    } catch {
      this.lanInfo = { urls: [], rooms: [], offline: true };
      this.emit('lan_info', this.lanInfo);
      return this.lanInfo;
    }
  }

  connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return Promise.resolve(true);
    }

    return new Promise((resolve) => {
      let settled = false;
      const done = (val) => {
        if (!settled) {
          settled = true;
          resolve(val);
        }
      };

      try {
        const ws = new WebSocket(this.getWsUrl());
        this.ws = ws;

        const timeout = setTimeout(() => {
          if (!this.connected) {
            try { ws.close(); } catch { /* ignore */ }
            done(false);
          }
        }, 4000);

        ws.onopen = () => {
          clearTimeout(timeout);
          this.connected = true;
          this.emit('status', { connected: true });
          this._startPing();
          done(true);
        };

        ws.onmessage = (ev) => {
          let msg;
          try {
            msg = JSON.parse(ev.data);
          } catch {
            return;
          }
          if (msg.type === 'welcome') {
            this.id = msg.id;
            this.emit('welcome', msg);
            this.emit('room_list', msg.rooms || []);
          } else if (msg.type === 'pong') {
            this.pingMs = Math.max(1, Math.round(Date.now() - (msg.t || Date.now())));
            this.emit('ping', this.pingMs);
          } else if (msg.type === 'room_joined') {
            this.room = msg.room;
            this.id = msg.you || this.id;
            this.emit('room_joined', msg.room);
          } else if (msg.type === 'room_update') {
            this.room = msg.room;
            this.emit('room_update', msg.room);
          } else if (msg.type === 'room_left') {
            this.room = null;
            this.emit('room_left');
          } else if (msg.type === 'room_list') {
            this.emit('room_list', msg.rooms || []);
          } else if (msg.type === 'match_start') {
            this.room = msg.room;
            this.emit('match_start', msg);
          } else if (msg.type === 'lobby_return') {
            this.room = msg.room;
            this.emit('lobby_return', msg.room);
          } else {
            this.emit(msg.type, msg);
          }
        };

        ws.onclose = () => {
          clearTimeout(timeout);
          this._stopPing();
          const wasConnected = this.connected;
          this.connected = false;
          this.ws = null;
          if (wasConnected) {
            this.emit('status', { connected: false });
          }
          done(false);
        };

        ws.onerror = () => {
          clearTimeout(timeout);
          done(false);
        };
      } catch {
        done(false);
      }
    });
  }

  disconnect() {
    this._stopPing();
    if (this.ws) {
      try { this.ws.close(); } catch { /* ignore */ }
      this.ws = null;
    }
    this.connected = false;
    this.room = null;
  }

  _startPing() {
    this._stopPing();
    this._pingTimer = setInterval(() => {
      this.send({ type: 'ping', t: Date.now() });
    }, 3000);
  }

  _stopPing() {
    if (this._pingTimer) {
      clearInterval(this._pingTimer);
      this._pingTimer = null;
    }
  }

  send(obj) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    try {
      this.ws.send(JSON.stringify(obj));
      return true;
    } catch {
      return false;
    }
  }

  get isHost() {
    return Boolean(this.room && this.id && this.room.hostId === this.id);
  }

  listRooms() {
    this.send({ type: 'list_rooms' });
  }

  createRoom({ name, mode = 'lan_coop', mapIndex = 0, nation = 'ru', tankClass = 'ru_t72b3', fillBots = true, roundsToWin = 3 }) {
    this.send({ type: 'create_room', name, mode, mapIndex, nation, tankClass, fillBots, roundsToWin });
  }

  joinRoom({ code, name, nation = 'ru', tankClass = 'ru_t72b3', quickJoin = false }) {
    this.send({ type: 'join_room', code, name, nation, tankClass, quickJoin });
  }

  leaveRoom() {
    this.send({ type: 'leave_room' });
    this.room = null;
  }

  updatePlayer(patch) {
    this.send({ type: 'update_player', ...patch });
  }

  updateSettings(patch) {
    this.send({ type: 'update_settings', ...patch });
  }

  startMatch() {
    this.send({ type: 'start_match' });
  }

  returnLobby() {
    this.send({ type: 'return_lobby' });
  }

  sendInput(input) {
    this.send({ type: 'input', input });
  }

  sendBuyRequest(itemId) {
    this.send({ type: 'buy_request', itemId });
  }

  sendCommand(cmdId, tx, ty, nation = 'ru') {
    this.send({ type: 'command_request', cmdId, tx, ty, nation });
  }

  sendChat(text) {
    this.send({ type: 'chat', text });
  }

  sendState(snapshot) {
    this.send({ type: 'state', snapshot });
  }

  sendEvent(event) {
    this.send({ type: 'event', event });
  }
}
