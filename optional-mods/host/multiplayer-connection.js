const MAX_PACKET = 15_000;

function relayURL(value, coop) {
  const url = new URL(value);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  const [first, second] = url.hostname.split('.').map(Number);
  const privateIPv4 = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(url.hostname) &&
    (first === 10 || (first === 192 && second === 168) || (first === 172 && second >= 16 && second <= 31));
  const lan = coop && privateIPv4;
  if ((url.protocol !== 'wss:' && !(url.protocol === 'ws:' && (local || lan))) ||
      url.username || url.password || url.search || url.hash || url.pathname !== '/ghosts') {
    throw new Error('Invalid multiplayer relay address.');
  }
  return url.href;
}

function createMultiplayerConnection({ forward, reset, leave, Socket = WebSocket }) {
  let active;

  function connect(endpoint, hello, supportsRace) {
    if (active) throw new Error('Leave your current room first.');
    if (!['host', 'join'].includes(hello?.type)) throw new Error('Invalid room request.');
    const socket = new Socket(relayURL(endpoint, hello.mode === 'coop'));
    const state = { socket, room: null, presence: null, phase: null, round: 0, profiles: new Map(), loading: null, coopState: null, checkpoint: null, vehicles: new Map() };
    active = state;
    socket.addEventListener('open', () => {
      if (active === state) socket.send(JSON.stringify({ ...hello, race: supportsRace }));
    });
    socket.addEventListener('message', (event) => {
      if (active !== state || typeof event.data !== 'string' || event.data.length > MAX_PACKET) return;
      let packet;
      try { packet = JSON.parse(event.data); } catch { return; }
      if (!packet || typeof packet !== 'object') return;
      if (packet.type === 'room') {
        state.room = packet;
        if (packet.lobby && Number.isSafeInteger(packet.round) && packet.round >= 0) state.round = packet.round;
      }
      if (packet.type === 'presence') {
        state.presence = packet;
        if (packet.players === 1) state.profiles.clear();
        else if (Array.isArray(packet.peers)) {
          for (const id of state.profiles.keys()) {
            if (!packet.peers.includes(id)) state.profiles.delete(id);
          }
        }
      }
      if (packet.type === 'profile' && state.profiles.size <= 3) {
        const id = packet.peerId ?? 'legacy';
        if (state.profiles.has(id) || state.profiles.size < 3) state.profiles.set(id, packet);
      }
      if (state.room?.mode === 'coop') {
        if (packet.type === 'coop-state' && Array.isArray(packet.vehicles)) {
          state.coopState = packet;
          state.vehicles = new Map(packet.vehicles.map((car) => [car.id, car]));
        }
        if (packet.type === 'coop-vehicle' && packet.vehicle) state.vehicles.set(packet.vehicle.id, packet.vehicle);
        if (packet.type === 'coop-save') state.checkpoint = packet;
      }
      if (state.room?.mode === 'speedrun' && (!hello.lobby || state.room.lobby === true)) {
        if (packet.type === 'race-reset' && Number.isSafeInteger(packet.round) && packet.round > state.round) {
          state.round = packet.round;
          state.phase = packet;
          state.loading = null;
          reset().catch((err) => {
            console.warn('Race reset failed:', err.message);
            forward(JSON.stringify({ type: 'error', message: 'Could not reset the temporary race save.' }));
            disconnect();
          });
          return;
        }
        if (packet.type === 'race-loading' && packet.round === state.round) state.loading = packet;
        if (packet.type === 'race-go' && packet.round === state.round) state.phase = packet;
        if (packet.type === 'presence' && (packet.players === 1 || packet.phase === 'waiting')) {
          state.phase = null;
          state.loading = null;
        }
      }
      forward(event.data);
    });
    socket.addEventListener('close', (event) => {
      if (active !== state) return;
      active = null;
      forward(JSON.stringify({ type: 'connection-closed', reason: event.reason || (event.code === 1006 ? 'The connection was interrupted.' : '') }));
      if (state.room?.mode === 'speedrun') void leave();
    });
  }

  function disconnect() {
    const state = active;
    if (!state) return;
    active = null;
    if (state.socket.readyState < Socket.CLOSING) state.socket.close();
    if (state.room?.mode === 'speedrun') return leave();
  }

  return {
    connect,
    disconnect,
    coopCheckpoint: () => active?.room?.mode === 'coop' ? active.checkpoint : null,
    snapshot() {
      if (!active?.room) return [];
      if (active.room.mode === 'coop') {
        const world = active.coopState && { ...active.coopState, vehicles: [...active.vehicles.values()] };
        return [active.room, world, active.checkpoint, active.presence].filter(Boolean).map((packet) => JSON.stringify(packet));
      }
      const start = active.phase?.type === 'race-go' ? { type: 'race-reset', round: active.round } : null;
      const room = !active.phase && active.room.lobby ? { ...active.room, round: active.round } : active.room;
      const race = start ? [start, active.loading, active.phase] : [active.phase, active.loading];
      return [room, active.presence, ...active.profiles.values(), ...race].filter(Boolean).map((packet) => JSON.stringify(packet));
    },
    send(data) {
      const socket = active?.socket;
      if (socket?.readyState === Socket.OPEN && socket.bufferedAmount < MAX_PACKET * 4 &&
          typeof data === 'string' && data.length <= MAX_PACKET) socket.send(data);
    },
  };
}

module.exports = { createMultiplayerConnection };
