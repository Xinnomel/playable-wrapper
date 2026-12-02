const fs = require('node:fs');
const http = require('node:http');
const https = require('node:https');
const { networkInterfaces } = require('node:os');
const { randomBytes } = require('node:crypto');
const { WebSocket, WebSocketServer } = require('ws');
const { VERSION, MAX_MESSAGE_BYTES, CODE_PATTERN, BUILD_PATTERN, sanitizeFrame, sanitizeAppearance, sanitizeChat, sanitizeRaceSplit } = require('./protocol');

const { createCoopWorld } = require('./coop-world');

function createRelay({ tls, coopOptions } = {}) {
  const coop = coopOptions && createCoopWorld(coopOptions);
  const rooms = new Map();
  const handleRequest = (req, res) => {
    const alive = req.method === 'GET' && req.url === '/health';
    res.writeHead(alive ? 200 : 404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(alive ? 'ok\n' : 'Not found\n');
  };
  const server = tls ? https.createServer(tls, handleRequest) : http.createServer(handleRequest);
  const sockets = new WebSocketServer({
    server, path: '/ghosts', maxPayload: MAX_MESSAGE_BYTES, perMessageDeflate: false,
  });

  function send(socket, packet) {
    if (socket.readyState === WebSocket.OPEN && socket.bufferedAmount < MAX_MESSAGE_BYTES * 4) {
      socket.send(JSON.stringify(packet));
    }
  }

  function updateRoom(room) {
    for (const player of room.players) {
      send(player, {
        type: 'presence', players: room.players.size, phase: room.phase,
        peers: [...room.players].filter((peer) => peer !== player).map((peer) => peer.peerId),
      });
    }
  }

  function broadcast(room, packet) {
    for (const racer of room.players) send(racer, packet);
  }

  function resetRace(room) {
    room.round++;
    room.phase = 'loading';
    room.ready.clear();
    room.votes.clear();
    broadcast(room, { type: 'race-reset', round: room.round });
  }

  sockets.on('connection', (socket) => {
    socket.on('error', () => {});
    if (sockets.clients.size > 200) {
      socket.close(1013, 'Relay is full');
      return;
    }
    const handshakeLimit = setTimeout(() => socket.close(1008, 'Room request timed out'), 10_000);
    let room;
    socket.peerId = randomBytes(8).toString('hex');
    let alive = true;
    let windowStarted = Date.now();
    let messages = 0;
    let chatTimes = [];
    socket.on('pong', () => { alive = true; });
    const heartbeat = setInterval(() => {
      if (!alive) return socket.terminate();
      alive = false;
      if (socket.readyState === WebSocket.OPEN) socket.ping();
    }, 15_000);

    function reject(message) {
      send(socket, { type: 'error', message });
      socket.close(1008, 'Room request rejected');
    }

    socket.on('message', (raw, binary) => {
      if (Date.now() - windowStarted >= 1000) {
        windowStarted = Date.now();
        messages = 0;
      }
      if (binary || ++messages > 30) return socket.close(1008, 'Invalid message rate or encoding');
      let packet;
      try { packet = JSON.parse(raw.toString('utf8')); } catch { return reject('Invalid room message.'); }
      if (!packet || typeof packet !== 'object') return reject('Invalid room message.');
      if (!room) {
        if (packet.version !== VERSION || typeof packet.build !== 'string' || !BUILD_PATTERN.test(packet.build)) {
          return reject('Incompatible multiplayer protocol or game build.');
        }
        let key;
        if (packet.type === 'host') {
          if (rooms.size >= 100) return reject('Relay is full. Try again later.');
          do { key = randomBytes(8).toString('hex').toUpperCase(); } while (rooms.has(key));
          const mode = ['speedrun', 'coop'].includes(packet.mode) ? packet.mode : 'free';
          if (mode === 'coop' && (!coop?.canHost(packet.hostToken) ||
              [...rooms.values()].some((existing) => existing.mode === 'coop'))) {
            return reject('Co-op hosting is unavailable or a co-op room already exists.');
          }
          if (mode === 'speedrun' && (packet.race !== true || packet.lobby !== true)) return reject('Update the multiplayer mod to host a speedrun room.');
          room = { key, build: packet.build, mode, capacity: mode !== 'coop' && packet.maxPlayers === 4 ? 4 : 2, players: new Set(), round: 0,
            ready: new Set(), votes: new Set(), profiles: new Map(), phase: 'waiting' };
          if (mode === 'coop') {
            room.world = coop.createRoom(socket);
            room.host = socket;
          }
          rooms.set(key, room);
        } else if (packet.type === 'join' && typeof packet.code === 'string' && CODE_PATTERN.test(packet.code)) {
          room = rooms.get(packet.code);
          if (!room) return reject('Room not found. Check the relay address and code.');
          if (room.mode === 'coop' && packet.mode !== 'coop') {
            room = null;
            return reject('This room requires the co-op client.');
          }
          if (room.mode === 'speedrun' && (packet.race !== true || packet.lobby !== true)) {
            room = null;
            return reject('Install the updated wrapper and Speedrun mod to join this race.');
          }
          if (room.players.size >= room.capacity || room.build !== packet.build ||
              (room.capacity === 4 && packet.maxPlayers !== 4) ||
              (room.mode === 'speedrun' && room.phase !== 'waiting')) {
            const reason = room.build !== packet.build ? 'The racers need the same game build.'
              : room.players.size >= room.capacity ? 'This room is full.'
                : room.mode === 'speedrun' && room.phase !== 'waiting' ? 'Wait for the next race lobby to join.'
                  : 'Update the multiplayer mod to join this four-player room.';
            room = null;
            return reject(reason);
          }
        } else {
          return reject('Host or join a private room first.');
        }
        clearTimeout(handshakeLimit);
        room.players.add(socket);
        room.votes.clear();
        room.profiles.set(socket, sanitizeAppearance(packet.appearance));
        send(socket, {
          type: 'room', code: room.key, build: room.build, chat: true, profiles: true, mode: room.mode, capacity: room.capacity,
          ...(room.mode === 'coop' && { host: room.host === socket }),
          ...(room.mode === 'speedrun' && { lobby: true, round: room.round }),
        });
        room.world?.sync(socket, send);
        updateRoom(room);
        for (const peer of room.players) {
          if (peer !== socket) {
            send(peer, { type: 'profile', peerId: socket.peerId, appearance: room.profiles.get(socket) });
            send(socket, { type: 'profile', peerId: peer.peerId, appearance: room.profiles.get(peer) });
          }
        }
        return;
      }

      if (typeof packet.type === 'string' &&
          room.world?.receive(socket, packet, send, (message) => broadcast(room, message))) return;

      if (packet.type === 'profile') {
        const appearance = sanitizeAppearance(packet.appearance);
        room.profiles.set(socket, appearance);
        for (const peer of room.players) if (peer !== socket) send(peer, { type: 'profile', peerId: socket.peerId, appearance });
        return;
      }

      if (['race-begin', 'race-ready', 'race-vote', 'race-split'].includes(packet.type)) {
        if (room.mode !== 'speedrun' || room.players.size < 2 || packet.round !== room.round) return;
        if (packet.type === 'race-begin' && room.phase === 'waiting') {
          room.votes.add(socket);
          if (room.votes.size === room.players.size) resetRace(room);
          else for (const racer of room.players) {
            send(racer, { type: 'race-begin', round: room.round, own: room.votes.has(racer), votes: room.votes.size });
          }
        }
        if (packet.type === 'race-ready' && room.phase === 'loading') {
          const before = room.ready.size;
          room.ready.add(socket);
          if (room.ready.size !== before) broadcast(room, { type: 'race-loading', round: room.round, ready: room.ready.size });
          if (room.ready.size === room.players.size) {
            room.phase = 'running';
            broadcast(room, { type: 'race-go', round: room.round });
          }
        }
        if (packet.type === 'race-vote' && room.phase === 'running') {
          room.votes.add(socket);
          if (room.votes.size === room.players.size) resetRace(room);
          else {
            for (const racer of room.players) send(racer, { type: 'race-vote', round: room.round, own: room.votes.has(racer), votes: room.votes.size });
          }
        }
        if (packet.type === 'race-split' && room.phase === 'running') {
          const split = sanitizeRaceSplit(packet);
          if (split) for (const racer of room.players) {
            if (racer !== socket) send(racer, { type: 'race-split', round: room.round, peerId: socket.peerId, ...split });
          }
        }
        return;
      }

      if (packet.type === 'chat') {
        const text = sanitizeChat(packet.text);
        if (!text || room.players.size < 2) {
          send(socket, { type: 'chat-error', message: 'Chat needs at least two racers and a message up to 280 characters.' });
          return;
        }
        const now = Date.now();
        chatTimes = chatTimes.filter((time) => now - time < 5000);
        if (chatTimes.length >= 4) {
          send(socket, { type: 'chat-error', message: 'Slow down before sending more chat.' });
          return;
        }
        chatTimes.push(now);
        const username = sanitizeAppearance({ username: packet.username }).username;
        for (const peer of room.players) send(peer, { type: 'chat', text, username, own: peer === socket });
        return;
      }

      if (packet.type !== 'pose') return reject('Unexpected room message.');
      const sample = sanitizeFrame(packet.frame, packet.playerRig);
      if (!sample) return reject('Invalid ghost pose.');
      for (const peer of room.players) {
        if (peer !== socket) send(peer, { type: 'pose', peerId: socket.peerId, ...sample, appearance: sanitizeAppearance(packet.appearance) });
      }
    });

    socket.once('close', () => {
      clearTimeout(handshakeLimit);
      clearInterval(heartbeat);
      if (!room) return;
      room.players.delete(socket);
      room.world?.leave(socket, (packet) => broadcast(room, packet));
      room.profiles.delete(socket);
      room.ready.clear();
      room.votes.clear();
      room.phase = 'waiting';
      if (room.players.size) updateRoom(room);
      else rooms.delete(room.key);
    });
  });

  function close() {
    for (const socket of sockets.clients) socket.terminate();
    sockets.close();
    return new Promise((resolve) => server.close(resolve));
  }

  return { server, close };
}

if (require.main === module) {
  let host = process.env.RELAY_HOST || '127.0.0.1';
  if (process.argv.includes('--lan')) {
    const addresses = Object.values(networkInterfaces()).flat().filter((entry) =>
      entry && !entry.internal && entry.family === 'IPv4' &&
      /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2[0-9]|3[01])\.)/.test(entry.address)
    ).map((entry) => entry.address);
    if (!process.env.RELAY_HOST && addresses.length !== 1) {
      throw new Error('Set RELAY_HOST to this computer’s local IPv4 address. Candidates: ' + (addresses.join(', ') || 'none'));
    }
    host = process.env.RELAY_HOST || addresses[0];
    if (!addresses.includes(host)) throw new Error('LAN hosting requires a local private IPv4 address.');
  }
  const port = Number(process.env.RELAY_PORT || 8765);
  const cert = process.env.RELAY_TLS_CERT;
  const key = process.env.RELAY_TLS_KEY;
  if (Boolean(cert) !== Boolean(key)) throw new Error('Set both RELAY_TLS_CERT and RELAY_TLS_KEY for WSS.');
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid RELAY_PORT.');
  const tls = cert && { cert: fs.readFileSync(cert), key: fs.readFileSync(key) };
  const file = process.env.RELAY_COOP_SAVE;
  const hostToken = process.env.RELAY_COOP_HOST_TOKEN;
  const coopOptions = file || hostToken ? { file, hostToken } : null;
  const { server, close } = createRelay({ tls, coopOptions });
  server.listen(port, host, () => {
    console.log('Relay address: ' + (tls ? 'wss://' : 'ws://') + host + ':' + port + '/ghosts');
  });
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => void close());
}

module.exports = { createRelay };
