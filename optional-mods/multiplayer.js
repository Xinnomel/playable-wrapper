// ==SunnyMod==
// @id           multiplayer
// @name         Multiplayer ghosts
// @version      1.1.3
// @apiVersion   1
// @description  Share a collision-free ghost with one racer in a private relay room.
// @dependencies ghosts-api
// @flag         --multiplayer: --commands
// ==/SunnyMod==

let ghosts;
api.events.emit('ghosts-api:request', (service) => { ghosts = service; });
if (ghosts?.version !== 1) throw new Error('Multiplayer requires Ghosts API version 1.');

const VERSION = 1;
const DEFAULT_RELAY = 'wss://sunny-bay-ghost-relay.onrender.com/ghosts';
const MAX_MESSAGE = 15_000;
const SAMPLE_MS = 100;
const CHAT_LIMIT = 280;
const PLAYBACK_DELAY = 200;
const STALE_MS = 1500;
const CODE = /^[A-F0-9]{16}$/;
const HEX_COLOR = /^#[a-f0-9]{6}$/i;
const NAME = /^[^\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]{1,24}$/;
let endpoint = api.storage.get('relay', DEFAULT_RELAY);
let appearance = readAppearance(api.storage.get('appearance', null));
let room;

function readAppearance(value) {
  return {
    username: typeof value?.username === 'string' && NAME.test(value.username.trim()) ? value.username.trim() : null,
    playerColor: typeof value?.playerColor === 'string' && HEX_COLOR.test(value.playerColor) ? value.playerColor.toLowerCase() : null,
    carColor: typeof value?.carColor === 'string' && HEX_COLOR.test(value.carColor) ? value.carColor.toLowerCase() : null,
  };
}

function setAppearance(field, value) {
  appearance = { ...appearance, [field]: value };
  api.storage.set('appearance', appearance);
  if (room?.profileSupport) sendProfile(room);
}

function sendProfile(state) {
  if (state.code && state.profileSupport) state.socket.send(JSON.stringify({ type: 'profile', appearance }));
}

function relayAddress(input) {
  const url = new URL(input);
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'wss:' && !(url.protocol === 'ws:' && loopback)) {
    throw new Error('Use a wss:// relay address, or ws:// on this computer.');
  }
  if (url.username || url.password || url.search || url.hash || !['/', '/ghosts'].includes(url.pathname)) {
    throw new Error('Enter the relay address without credentials or URL parameters.');
  }
  url.pathname = '/ghosts';
  return url.href;
}

function resetPeer(state) {
  state.ghost?.dispose();
  state.ghost = null;
  state.ghostRig = null;
  state.ghostAppearance = null;
  state.peerRig = null;
  state.samples.length = 0;
  state.view = null;
}

function disconnect(message, kind = 'ok') {
  const state = room;
  if (!state) return;
  room = null;
  state.table?.remove();
  api.race?.setReset(null);
  clearTimeout(state.timeout);
  clearInterval(state.interval);
  cancelAnimationFrame(state.animation);
  resetPeer(state);
  state.sampler?.dispose();
  if (state.socket.readyState < WebSocket.CLOSING) state.socket.close();
  if (message) api.ui.message(message, kind);
}

function vector(value, length, limit) {
  return Array.isArray(value) && value.length === length &&
    value.every((n) => Number.isFinite(n) && Math.abs(n) <= limit);
}

function validPose(value) {
  return value && vector(value.position, 3, 100_000) && vector(value.rotation, 4, 1.1) &&
    Math.abs(Math.hypot(...value.rotation) - 1) <= 0.05;
}

function acceptPose(state, { frame, playerRig, appearance: peerAppearance }) {
  if (state.players !== 2) return;
  if (!validPose(frame?.player) || typeof frame.inVehicle !== 'boolean') {
    state.rejected++;
    return;
  }
  if (frame.vehicle !== null && (!validPose(frame.vehicle) ||
      (frame.vehicle.model != null && (typeof frame.vehicle.model !== 'string' || frame.vehicle.model.length > 128)))) {
    state.rejected++;
    return;
  }

  if (frame.playerBones != null) {
    const bones = frame.playerBones;
    if (Number.isInteger(playerRig?.count) && playerRig.count >= 1 && playerRig.count <= ghosts.maxBones &&
        typeof playerRig.signature === 'string' && /^[a-f0-9]{1,8}$/.test(playerRig.signature) &&
        typeof bones === 'string' && bones.length === playerRig.count * 64 && /^[a-z0-9+/]+$/i.test(bones)) {
      state.peerRig = playerRig;
    } else {
      delete frame.playerBones;
    }
  }
  state.received++;

  const now = performance.now();
  const previous = state.samples.at(-1);
  const at = previous ? Math.max(now, previous.at + 1) : now;
  const rig = state.peerRig;
  const profile = readAppearance(peerAppearance ?? state.peerAppearance);
  state.samples.push({
    at, frame, rig, rigKey: rig ? rig.count + ':' + rig.signature : '',
    profile, appearanceKey: JSON.stringify(profile),
  });
  if (state.samples.length > 32) state.samples.shift();
}

function drawPeer(state, timestamp) {
  if (room !== state) return;
  state.animation = requestAnimationFrame((next) => drawPeer(state, next));
  const { samples } = state;
  if (!samples.length || !ghosts.hasPlayer()) return;
  if (timestamp - samples.at(-1).at > STALE_MS) {
    resetPeer(state);
    state.view = 'peer poses timed out';
    return;
  }
  const target = timestamp - PLAYBACK_DELAY;
  if (target < samples[0].at) return;
  while (samples.length > 1 && samples[1].at <= target) samples.shift();
  const [before, after] = samples;
  try {
    if (!state.ghost || before.rigKey !== state.ghostRig || before.appearanceKey !== state.ghostAppearance) {
      state.ghost?.dispose();
      state.ghost = ghosts.createGhost({
        playerRig: before.rig, solidVehicleFallback: true,
        playerLabel: before.profile.username || 'Racer',
        playerColor: before.profile.playerColor, carColor: before.profile.carColor,
      });
      state.ghostRig = before.rigKey;
      state.ghostAppearance = before.appearanceKey;
    }
    const next = after?.rigKey === before.rigKey ? after : null;
    const fraction = next ? Math.min(1, (target - before.at) / (next.at - before.at)) : 0;
    state.view = state.ghost.draw(before.frame, next?.frame, fraction, timestamp) ?? 'drawing';
    state.drawn++;
  } catch (err) {
    resetPeer(state);
    state.view = 'draw error';
    api.log(err);
    api.ui.message('Could not draw the other racer’s ghost.', 'error');
  }
}

function sendPose(state) {
  if (state.mode === 'speedrun' && state.phase !== 'running') {
    if (state.players === 2 && state.phase === 'loading') {
      const now = performance.now();
      if (ghosts.hasPlayer() && now - (state.lastReady ?? -Infinity) >= 1000) {
        state.lastReady = now;
        state.socket.send(JSON.stringify({ type: 'race-ready', round: state.round }));
      }
      if (now - (state.lastRaceStatus ?? -Infinity) >= 1000) {
        state.lastRaceStatus = now;
        updateRaceTable(state);
      }
    }
    return;
  }
  if (state.players !== 2 || !ghosts.hasPlayer() || state.socket.readyState !== WebSocket.OPEN ||
      state.socket.bufferedAmount > MAX_MESSAGE * 4) return;
  try {
    state.sampler ||= ghosts.createSampler();
    const frame = state.sampler.sample();
    if (!frame) return;
    state.localPosition = frame.player.position;
    const packet = JSON.stringify({
      type: 'pose', frame, playerRig: frame.playerBones ? state.sampler.playerRig() : null, appearance,
    });
    if (packet.length <= MAX_MESSAGE) {
      state.socket.send(packet);
      state.sent++;
    } else {
      state.skipped++;
    }
  } catch (err) {
    api.log(err);
    disconnect('Could not sample the local racer.', 'error');
  }
}

async function copyHostedCode(state) {
  let copied = false;
  try {
    if (api.copyRoomCode) copied = await api.copyRoomCode(state.code);
    else if (navigator.clipboard) {
      await navigator.clipboard.writeText(state.code);
      copied = true;
    }
  } catch { /* the code is still available via /mp status */ }
  if (room === state && copied) api.ui.message('Room code copied: ' + state.code, 'ok');
}

function chatUnavailable() {
  if (!room?.code || room.players !== 2 || room.socket.readyState !== WebSocket.OPEN) {
    return 'Join a room with another racer to chat.';
  }
  if (!room.chat) return 'This relay does not support chat yet.';
  return null;
}

function cleanChat(input) {
  if (typeof input !== 'string') return null;
  const text = input.trim();
  return text && text.length <= CHAT_LIMIT && !/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/.test(text) ? text : null;
}

function sendChat(input) {
  const error = chatUnavailable();
  if (error) return { error };
  const text = cleanChat(input);
  if (!text) return { error: 'Enter a chat message up to 280 characters.' };
  if (room.socket.bufferedAmount > MAX_MESSAGE * 4) return { error: 'The connection is busy. Try again.' };
  try { room.socket.send(JSON.stringify({ type: 'chat', text, username: appearance.username })); }
  catch { return { error: 'Could not send chat. Check the connection.' }; }
}

function routeMessage(state, data) {
  if (typeof data !== 'string' || data.length > MAX_MESSAGE) return;
  let packet;
  try { packet = JSON.parse(data); } catch { return; }
  if (!packet || typeof packet !== 'object') return;

  if (packet.type === 'error') {
    disconnect(typeof packet.message === 'string' ? packet.message.slice(0, 160) : 'Room request failed.', 'error');
  } else if (packet.type === 'room' && !state.code && typeof packet.code === 'string' &&
      CODE.test(packet.code) && packet.build === ghosts.build) {
    clearTimeout(state.timeout);
    if ((state.requestedMode === 'speedrun' && packet.mode !== 'speedrun') ||
        (packet.mode === 'speedrun' && packet.lobby !== true)) {
      disconnect('This relay does not support speedrun rooms yet.', 'error');
      return;
    }
    state.code = packet.code;
    state.mode = packet.mode === 'speedrun' ? 'speedrun' : 'free';
    if (state.mode === 'speedrun') {
      state.phase = 'waiting';
      state.round = Number.isSafeInteger(packet.round) ? packet.round : 0;
      state.localSplit = FIRST_MISSION;
      state.peerSplit = FIRST_MISSION;
      api.race?.setReset(requestRestart);
      updateRaceTable(state);
    }
    state.chat = packet.chat === true;
    state.profileSupport = packet.profiles === true;
    state.interval = setInterval(() => sendPose(state), SAMPLE_MS);
    state.animation = requestAnimationFrame((time) => drawPeer(state, time));
    api.ui.message('Private room ' + state.code + ' · Share this code with your friend.', 'ok');
    if (state.hosting) void copyHostedCode(state);
  } else if (state.code && packet.type === 'presence' && [1, 2].includes(packet.players)) {
    if (state.players === packet.players) return;
    state.players = packet.players;
    if (state.players === 1) {
      resetPeer(state);
      state.peerAppearance = null;
      state.peerName = null;
      if (state.mode === 'speedrun') {
        state.phase = 'waiting';
        state.voteText = null;
        state.peerSplit = FIRST_MISSION;
        state.localSplit = FIRST_MISSION;
        api.session.set('multiplayer-race-ready', false);
      }
    }
    if (state.players === 2) sendProfile(state);
    if (state.mode === 'speedrun') updateRaceTable(state);
    api.ui.message('Room ' + state.code + (state.players === 2 ? ' · Both racers connected.' : ' · Waiting for a racer.'), 'ok');
  } else if (state.code && packet.type === 'profile') {
    state.peerAppearance = readAppearance(packet.appearance);
    state.peerName = state.peerAppearance.username;
    if (state.mode === 'speedrun') updateRaceTable(state);
  } else if (state.code && packet.type === 'pose') {
    acceptPose(state, packet);
    if (state.mode === 'speedrun') {
      const peerName = readAppearance(packet.appearance ?? state.peerAppearance).username || 'Racer';
      if (state.peerName !== peerName) { state.peerName = peerName; updateRaceTable(state); }
    }
  } else if (state.code && state.mode === 'speedrun' && typeof packet.type === 'string' && packet.type.startsWith('race-')) {
    racePacket(state, packet);
  } else if (packet.type === 'connection-closed') {
    const reason = typeof packet.reason === 'string' && packet.reason.trim() ? ' ' + packet.reason.trim().slice(0, 120) : '';
    disconnect('Disconnected from the ghost room.' + reason, 'error');
  } else if (state.code && packet.type === 'chat') {
    const text = cleanChat(packet.text);
    if (text) {
      const name = readAppearance({ username: packet.username }).username;
      const line = (packet.own === true ? 'You' : name || 'Racer') + ': ' + text;
      if (api.ui.chat) api.ui.chat(line);
      else api.ui.message(line, 'ok');
    }
  } else if (state.code && packet.type === 'chat-error' && typeof packet.message === 'string') {
    api.ui.message(packet.message.slice(0, 160), 'error');
  }
}

function roomState(socket, hosting, requestedMode) {
  return {
    socket, hosting, requestedMode, players: 0, samples: [],
    sent: 0, received: 0, rejected: 0, drawn: 0, skipped: 0,
  };
}

function persistentSocket() {
  return {
    readyState: WebSocket.OPEN, bufferedAmount: 0,
    send: api.race.send,
    close() { this.readyState = WebSocket.CLOSING; void api.race.request('leave'); },
  };
}

function connect(type, code, mode = 'free') {
  if (room) return { error: 'Use /mp leave before changing rooms.' };
  if (mode === 'speedrun' && !api.race) return { error: 'Speedrun rooms require the updated wrapper.' };
  try {
    const address = relayAddress(endpoint);
    const hello = { type, version: VERSION, build: ghosts.build, code, mode, lobby: true, appearance };
    const socket = api.race ? persistentSocket() : new WebSocket(address);
    const state = roomState(socket, type === 'host', mode);
    room = state;
    state.timeout = setTimeout(() => {
      if (room === state) disconnect('Could not reach the relay. Check the address.', 'error');
    }, 10_000);
    if (api.race) {
      void api.race.request('connect', { endpoint: address, hello }).then((result) => {
        if (room === state && result.error) disconnect(result.error, 'error');
      }).catch(() => {
        if (room === state) disconnect('Could not connect to the ghost relay.', 'error');
      });
    } else {
      socket.addEventListener('open', () => {
        if (room === state) socket.send(JSON.stringify(hello));
      });
      socket.addEventListener('message', (event) => {
        if (room === state) routeMessage(state, event.data);
      });
      socket.addEventListener('close', () => {
        if (room === state) disconnect(state.code ? 'Disconnected from the ghost room.' : 'Could not connect to the ghost relay.', 'error');
      });
    }
    return 'Connecting to the ghost relay…';
  } catch (err) {
    return { error: err.message };
  }
}

const FIRST_MISSION = { mission: 'Start Your Engines', splitMs: null, finished: false };

function formatSplit(ms) {
  if (!Number.isFinite(ms)) return '—';
  const value = Math.floor(ms);
  return Math.floor(value / 60000) + ':' +
    String(Math.floor(value / 1000) % 60).padStart(2, '0') + '.' + String(value % 1000).padStart(3, '0');
}

function updateRaceTable(state) {
  if (!document.body) return;
  if (!state.table) {
    const panel = document.createElement('section');
    panel.setAttribute('aria-label', 'Speedrun room splits');
    panel.style.cssText = 'position:fixed;right:8px;top:8px;z-index:2147483647;pointer-events:none;' +
      'background:rgba(0,0,0,.55);color:#fff;border-radius:6px;padding:4px 10px;max-width:calc(100vw - 36px);' +
      'font:600 22px/1.2 ui-monospace,Menlo,Consolas,monospace;overflow-wrap:anywhere;';
    const status = document.createElement('div');
    const table = document.createElement('table');
    table.style.cssText = 'border-spacing:8px 3px;text-align:left;';
    const head = table.createTHead().insertRow();
    for (const title of ['Racer', 'Mission', 'Last split']) {
      const th = document.createElement('th');
      th.scope = 'col'; th.textContent = title; head.appendChild(th);
    }
    const body = table.createTBody();
    state.cells = Array.from({ length: 2 }, () => {
      const row = body.insertRow();
      return Array.from({ length: 3 }, () => row.insertCell());
    });
    panel.append(status, table);
    document.body.appendChild(panel);
    state.table = panel;
    state.status = status;
  }
  state.status.textContent = state.phase === 'running' ? (state.voteText || 'Speedrun room · Round ' + state.round)
    : state.phase === 'loading' ? (ghosts.hasPlayer() ? 'Waiting for racers (' + (state.readyCount ?? 0) + '/2 ready)…'
      : 'Start your game when prompted · ' + ghosts.status())
      : state.players === 2 ? state.voteText || 'Both racers joined · press F4 to begin' : 'Waiting for another racer…';
  const entries = [
    [appearance.username || 'You', state.localSplit],
    [state.players === 2 ? state.peerName || 'Racer' : '—', state.players === 2 ? state.peerSplit : null],
  ];
  entries.forEach(([name, split], i) => {
    const [racer, mission, time] = state.cells[i];
    racer.textContent = name;
    racer.style.color = (i === 0 ? appearance.playerColor : state.peerAppearance?.playerColor) || '#fff';
    mission.textContent = split?.mission ?? '—';
    time.textContent = formatSplit(split?.splitMs);
  });
}

function requestBegin() {
  if (room?.mode !== 'speedrun' || room.players !== 2 || room.phase !== 'waiting') {
    return { error: 'Both racers must be in the pre-game lobby to propose a start.' };
  }
  room.socket.send(JSON.stringify({ type: 'race-begin', round: room.round }));
}

window.addEventListener('keydown', (event) => {
  if (event.code !== 'F4' || room?.mode !== 'speedrun' || room.phase !== 'waiting') return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (event.repeat) return;
  const result = requestBegin();
  if (result?.error) api.ui.message(result.error, 'error');
}, true);

function requestRestart(e) {
  if (e.repeat) return;
  if (room?.mode !== 'speedrun' || room.players !== 2 || room.phase !== 'running') {
    api.ui.message('Both racers must be playing before you can request a restart.', 'error');
    return;
  }
  room.socket.send(JSON.stringify({ type: 'race-vote', round: room.round }));
}

function racePacket(state, packet) {
  if (!Number.isSafeInteger(packet.round) || packet.round < 0) return;
  if (packet.type === 'race-begin' && packet.round === state.round && state.phase === 'waiting') {
    state.voteText = packet.own ? 'Start proposed · waiting for the other racer'
      : 'Start proposed · press F4 to agree';
  } else if (packet.type === 'race-reset' && (!state.round || packet.round > state.round)) {
    state.round = packet.round;
    state.phase = 'loading';
    state.lastReady = undefined;
    state.readyCount = 0;
    state.voteText = null;
    state.localSplit = FIRST_MISSION;
    state.peerSplit = FIRST_MISSION;
    api.session.set('multiplayer-race-ready', false);
    resetPeer(state);
  } else if (packet.type === 'race-loading' && packet.round === state.round && [0, 1, 2].includes(packet.ready)) {
    state.readyCount = packet.ready;
  } else if (packet.type === 'race-go' && packet.round === state.round) {
    state.phase = 'running';
    api.session.set('multiplayer-race-ready', true);
    api.ui.message('Both racers are ready. Go!', 'ok');
  } else if (packet.type === 'race-vote' && packet.round === state.round) {
    state.voteText = packet.own ? 'Restart requested · waiting for the other racer'
      : 'Restart requested · press F9 to agree';
  } else if (packet.type === 'race-split' && packet.round === state.round &&
      typeof packet.mission === 'string' && packet.mission.length <= 48 &&
      (packet.splitMs === null || Number.isFinite(packet.splitMs))) {
    state.peerSplit = { mission: packet.mission, splitMs: packet.splitMs, finished: packet.finished === true };
  }
  updateRaceTable(state);
}

api.events.on('speedrun:split', (split) => {
  if (room?.mode !== 'speedrun' || room.phase !== 'running' || typeof split?.currentMission !== 'string') return;
  room.localSplit = { mission: split.currentMission, splitMs: split.splitMs ?? null, finished: split.finished };
  room.socket.send(JSON.stringify({ type: 'race-split', round: room.round, ...room.localSplit }));
  updateRaceTable(room);
});

if (api.race) {
  api.race.onPacket((packet) => { if (room) routeMessage(room, packet); });
  void api.race.request('snapshot').then(({ packets }) => {
    if (room || !packets?.length) return;
    room = roomState(persistentSocket(), false, 'free');
    for (const packet of packets) if (room) routeMessage(room, packet);
  }).catch((err) => api.log(err));
}

function multiplayerCommand(args) {
  const [action, value] = args;
  if (action === 'begin' && args.length === 1) return requestBegin();
  if (action === 'say') return sendChat(args.slice(1).join(' '));
  if (action === 'username') {
    if (value) {
      const name = args.slice(1).join(' ').trim();
      if (!NAME.test(name)) return { error: 'Username must be 1–24 characters.' };
      setAppearance('username', name === 'default' ? null : name);
      if (room?.mode === 'speedrun') updateRaceTable(room);
    }
    return 'Username: ' + (appearance.username || 'Racer');
  }
  if (['playercolor', 'playercolour', 'carcolor', 'carcolour'].includes(action)) {
    const player = action.startsWith('player');
    const field = player ? 'playerColor' : 'carColor';
    const label = player ? 'Player ghost colour' : 'Car ghost colour';
    if (value) {
      const color = value.startsWith('#') ? value : '#' + value;
      if (args.length !== 2 || (value !== 'default' && !HEX_COLOR.test(color))) {
        return { error: 'Usage: /mp ' + action + ' #RRGGBB|default' };
      }
      setAppearance(field, value === 'default' ? null : color.toLowerCase());
    }
    return label + ': ' + (appearance[field] || 'default');
  }
  if ((!action || action === 'status') && args.length <= 1) {
    if (!room) return 'Relay: ' + endpoint;
    return room.code ? 'Room ' + room.code + ' · ' + room.players + '/2 racers · ' + endpoint : 'Connecting to ' + endpoint;
  }
  if (action === 'debug' && args.length === 1) {
    const local = ghosts.hasPlayer() ? 'player ready' : ghosts.status();
    if (!room?.code) return 'No room · ' + local;
    const remote = room.samples.at(-1)?.frame.player.position;
    const distance = room.localPosition && remote
      ? ' · ' + Math.round(Math.hypot(...remote.map((value, i) => value - room.localPosition[i]))) + ' units apart'
      : '';
    const errors = room.rejected || room.skipped ? ' · rejected ' + room.rejected + ', skipped ' + room.skipped : '';
    return 'Sent ' + room.sent + ' · received ' + room.received + ' · drawn ' + room.drawn +
      ' · ' + local + ' · ' + (room.view || 'waiting for visible pose') + distance + errors;
  }
  if (action === 'server' && args.length <= 2) {
    if (!value) return 'Relay: ' + endpoint;
    if (room) return { error: 'Use /mp leave before changing relays.' };
    try {
      endpoint = value === 'default' ? DEFAULT_RELAY : relayAddress(value);
      api.storage.set('relay', endpoint);
      return 'Relay: ' + endpoint;
    } catch (err) { return { error: err.message }; }
  }
  if (action === 'host' && (args.length === 1 || (args.length === 2 && value === 'speedrun'))) {
    return connect('host', undefined, value === 'speedrun' ? 'speedrun' : 'free');
  }
  if (action === 'join' && args.length === 2) {
    const code = value.toUpperCase();
    return CODE.test(code) ? connect('join', code) : { error: 'Enter the 16-character room code.' };
  }
  if (action === 'leave' && args.length === 1) {
    disconnect();
    return 'Left the ghost room.';
  }
  return { error: 'Usage: /mp [status | debug | say | username | playercolour | carcolour | server | host [speedrun] | join | begin | leave]' };
}
api.commands.register('mp', multiplayerCommand, 'host or join a private two-player ghost room');
api.commands.register('race', multiplayerCommand, 'alias for /mp');
api.commands.register('room', multiplayerCommand, 'host or join a multiplayer room');

if (api.ui.prompt) {
  api.keys.register('chat', 'KeyT', {
    swallow: true,
    onDown(e) {
      if (e.repeat) return;
      const error = chatUnavailable();
      if (error) api.ui.message(error, 'error');
      else api.ui.prompt('Chat', sendChat, CHAT_LIMIT);
    },
  });
}

window.addEventListener('pagehide', () => {
  if (room?.mode !== 'speedrun') disconnect();
  else {
    clearInterval(room.interval);
    cancelAnimationFrame(room.animation);
    resetPeer(room);
    room.sampler?.dispose();
  }
});
