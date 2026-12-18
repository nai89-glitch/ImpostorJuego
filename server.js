// Servidor del impostor online. Guarda las salas en memoria y reparte
// a cada jugador solo lo que le corresponde ver.
const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');
const { ORDER, META, loadItems } = require('./themes');

const PORT = process.env.PORT || 3000;
const MAX_PLAYERS = 10;
const MIN_PLAYERS = 3;

const app = express();
app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (req, res) => res.send('ok'));
const server = http.createServer(app);
const io = new Server(server);

const ITEMS = loadItems();
const THEME_LIST = ORDER.map((k) => ({ key: k, name: META[k].name, desc: META[k].desc, count: ITEMS[k].length }));
const rooms = new Map();

/* ---------- utilidades ---------- */
function clean(s, n) {
  return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
}
function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function newCode() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  for (;;) {
    let s = '';
    for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)];
    if (!rooms.has(s)) return s;
  }
}
function createRoom() {
  const room = {
    code: newCode(), phase: 'lobby', theme: ORDER[0], hostPid: null, players: [],
    round: 0, lap: 1, order: [], impostor: null, item: null, words: [], skipped: new Set(),
    result: null, used: {}, emptySince: null
  };
  rooms.set(room.code, room);
  return room;
}
const getPlayer = (room, pid) => room.players.find((p) => p.pid === pid) || null;

/* ---------- reglas del juego ---------- */
function pickItem(room) {
  const list = ITEMS[room.theme];
  let used = room.used[room.theme];
  if (!used || used.size >= list.length) used = room.used[room.theme] = new Set();
  const free = [];
  list.forEach((_, i) => { if (!used.has(i)) free.push(i); });
  const idx = free[Math.floor(Math.random() * free.length)];
  used.add(idx);
  return list[idx];
}

function startRound(room) {
  const connected = room.players.filter((p) => p.connected);
  if (connected.length < MIN_PLAYERS) return false;
  room.players.forEach((p) => { p.inRound = p.connected; p.ready = false; p.vote = null; });
  const ids = room.players.filter((p) => p.inRound).map((p) => p.pid);
  room.order = shuffle(ids);
  room.impostor = ids[Math.floor(Math.random() * ids.length)];
  room.item = pickItem(room);
  room.round += 1;
  room.lap = 1;
  room.words = [];
  room.skipped = new Set();
  room.result = null;
  room.phase = 'deal';
  return true;
}

function speakerOf(room) {
  for (const pid of room.order) {
    const p = getPlayer(room, pid);
    if (!p || !p.connected) continue;
    if (room.skipped.has(pid)) continue;
    if (room.words.some((w) => w.lap === room.lap && w.pid === pid)) continue;
    return pid;
  }
  return null;
}

function finishVote(room) {
  const inRound = room.players.filter((p) => p.inRound);
  const tally = {};
  inRound.forEach((p) => { tally[p.pid] = 0; });
  const votes = [];
  inRound.forEach((p) => {
    if (p.vote && tally[p.vote] !== undefined) { tally[p.vote] += 1; votes.push([p.pid, p.vote]); }
  });
  const max = Math.max(0, ...Object.values(tally));
  const top = Object.keys(tally).filter((k) => tally[k] === max);
  const accused = max > 0 && top.length === 1 ? top[0] : null;
  const caught = accused === room.impostor;
  if (caught) inRound.forEach((p) => { if (p.pid !== room.impostor) p.score += 1; });
  else { const ip = getPlayer(room, room.impostor); if (ip) ip.score += 2; }
  room.result = { impostor: room.impostor, accused, caught, item: room.item, tally, votes };
  room.phase = 'result';
}

// Pasa de fase solo cuando corresponde (todos listos, todos votaron).
function advance(room) {
  const active = room.players.filter((p) => p.inRound && p.connected);
  if (room.phase === 'deal' && active.length && active.every((p) => p.ready)) room.phase = 'words';
  else if (room.phase === 'vote' && active.length && active.every((p) => p.vote)) finishVote(room);
}

/* ---------- lo que ve cada jugador ---------- */
function view(room, pid) {
  const me = getPlayer(room, pid);
  const v = {
    code: room.code, phase: room.phase, me: pid, host: room.hostPid,
    theme: room.theme, round: room.round, lap: room.lap,
    players: room.players.map((p) => ({
      pid: p.pid, name: p.name, connected: p.connected, score: p.score,
      inRound: p.inRound, ready: p.ready, voted: !!p.vote
    }))
  };
  if (room.phase === 'lobby' || room.phase === 'result') v.themes = THEME_LIST;
  if (room.phase !== 'lobby' && me && me.inRound) {
    const themeName = META[room.theme].name;
    v.card = pid === room.impostor
      ? { impostor: true, themeName }
      : { impostor: false, themeName, name: room.item.name, image: room.item.image || null };
  }
  if (room.phase === 'words' || room.phase === 'vote' || room.phase === 'result') {
    v.order = room.order;
    v.words = room.words;
    v.speaker = room.phase === 'words' ? speakerOf(room) : null;
    v.skipped = Array.from(room.skipped);
  }
  if (room.phase === 'vote') v.myVote = me ? me.vote : null;
  if (room.phase === 'result') v.result = room.result;
  return v;
}

function broadcast(room) {
  room.players.forEach((p) => {
    if (p.connected && p.sid) io.to(p.sid).emit('state', view(room, p.pid));
  });
}

function pickHost(room) {
  const h = getPlayer(room, room.hostPid);
  if (h && h.connected) return;
  const next = room.players.find((p) => p.connected);
  room.hostPid = next ? next.pid : room.hostPid;
}

function removePlayer(room, pid) {
  room.players = room.players.filter((p) => p.pid !== pid);
  room.order = room.order.filter((x) => x !== pid);
  room.words = room.words.filter((w) => w.pid !== pid);
  if (room.players.length === 0) { rooms.delete(room.code); return; }
  pickHost(room);
  advance(room);
}

/* ---------- conexiones ---------- */
io.on('connection', (socket) => {
  socket.on('join', (data, cb) => {
    if (typeof cb !== 'function') cb = () => {};
    const name = clean(data && data.name, 14);
    const pid = clean(data && data.pid, 40);
    if (!name || pid.length < 8) return cb({ ok: false, error: 'Datos inválidos.' });
    const wanted = clean(data.code, 4).toUpperCase();
    let room;
    if (wanted === 'NEW') room = createRoom();
    else room = rooms.get(wanted);
    if (!room) return cb({ ok: false, error: 'Esa sala no existe. Revisá el código.' });

    // si este socket estaba en otra sala, sale de ahí
    if (socket.data.code && socket.data.code !== room.code) leaveCurrent(socket);

    let p = getPlayer(room, pid);
    if (!p) {
      if (room.players.length >= MAX_PLAYERS) return cb({ ok: false, error: 'La sala está llena.' });
      p = { pid, name, sid: null, connected: true, score: 0, inRound: false, ready: false, vote: null, dcAt: null };
      room.players.push(p);
    }
    p.name = name; p.sid = socket.id; p.connected = true; p.dcAt = null;
    room.emptySince = null;
    socket.data.pid = pid; socket.data.code = room.code;
    socket.join(room.code);
    if (!room.hostPid || !getPlayer(room, room.hostPid)) room.hostPid = pid;
    pickHost(room);
    cb({ ok: true, code: room.code });
    broadcast(room);
  });

  socket.on('act', (m) => {
    if (!m || typeof m !== 'object') return;
    const room = rooms.get(socket.data.code);
    if (!room) return;
    const p = getPlayer(room, socket.data.pid);
    if (!p) return;
    const isHost = room.hostPid === p.pid;

    switch (m.t) {
      case 'theme':
        if (isHost && room.phase === 'lobby' && META[m.v]) room.theme = m.v;
        break;
      case 'start':
        if (isHost && (room.phase === 'lobby' || room.phase === 'result')) {
          if (!startRound(room)) socket.emit('notice', 'Faltan jugadores. Mínimo ' + MIN_PLAYERS + '.');
        }
        break;
      case 'ready':
        if (room.phase === 'deal' && p.inRound) p.ready = true;
        break;
      case 'forcewords':
        if (isHost && room.phase === 'deal') room.phase = 'words';
        break;
      case 'word':
        if (room.phase === 'words' && p.inRound && speakerOf(room) === p.pid) {
          const text = clean(m.v, 24);
          if (text) room.words.push({ pid: p.pid, lap: room.lap, text });
        }
        break;
      case 'skip':
        if (isHost && room.phase === 'words') { const s = speakerOf(room); if (s) room.skipped.add(s); }
        break;
      case 'lap':
        if (isHost && room.phase === 'words' && !speakerOf(room)) { room.lap += 1; room.skipped = new Set(); }
        break;
      case 'tovote':
        if (isHost && room.phase === 'words') {
          room.players.forEach((q) => { q.vote = null; });
          room.phase = 'vote';
        }
        break;
      case 'vote': {
        const t = getPlayer(room, m.v);
        if (room.phase === 'vote' && p.inRound && t && t.inRound && t.pid !== p.pid) p.vote = t.pid;
        break;
      }
      case 'closevote':
        if (isHost && room.phase === 'vote') finishVote(room);
        break;
      case 'tolobby':
        if (isHost && room.phase === 'result') {
          room.phase = 'lobby';
          room.players.forEach((q) => { q.inRound = false; q.ready = false; q.vote = null; });
        }
        break;
      case 'leave':
        leaveCurrent(socket);
        return;
      default:
        return;
    }
    advance(room);
    broadcast(room);
  });

  socket.on('disconnect', () => {
    const room = rooms.get(socket.data.code);
    if (!room) return;
    const p = getPlayer(room, socket.data.pid);
    if (!p || p.sid !== socket.id) return;
    p.connected = false; p.dcAt = Date.now();
    pickHost(room);
    if (!room.players.some((q) => q.connected)) room.emptySince = Date.now();
    advance(room);
    broadcast(room);
  });
});

function leaveCurrent(socket) {
  const room = rooms.get(socket.data.code);
  const pid = socket.data.pid;
  socket.leave(socket.data.code);
  socket.data.code = null; socket.data.pid = null;
  if (!room) return;
  removePlayer(room, pid);
  if (rooms.has(room.code)) broadcast(room);
}

// Limpieza: salas vacías y jugadores que no volvieron.
setInterval(() => {
  const now = Date.now();
  rooms.forEach((room) => {
    if (room.emptySince && now - room.emptySince > 10 * 60 * 1000) { rooms.delete(room.code); return; }
    if (room.phase === 'lobby' || room.phase === 'result') {
      const gone = room.players.filter((p) => !p.connected && p.dcAt && now - p.dcAt > 2 * 60 * 1000);
      if (gone.length) {
        gone.forEach((p) => removePlayer(room, p.pid));
        if (rooms.has(room.code)) broadcast(room);
      }
    }
  });
}, 30 * 1000);

server.listen(PORT, () => console.log('Impostor online escuchando en el puerto ' + PORT));

module.exports = { server };
