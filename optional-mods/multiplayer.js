// ==SunnyMod==
// @id           multiplayer
// @name         Multiplayer ghosts
// @version      1.0.6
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
  const profile = readAppearance(peerAppearance);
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
    state.code = packet.code;
    state.chat = packet.chat === true;
    state.interval = setInterval(() => sendPose(state), SAMPLE_MS);
    state.animation = requestAnimationFrame((time) => drawPeer(state, time));
    api.ui.message('Private room ' + state.code + ' · Share this code with your friend.', 'ok');
    if (state.hosting) void copyHostedCode(state);
  } else if (state.code && packet.type === 'presence' && [1, 2].includes(packet.players)) {
    if (state.players === packet.players) return;
    state.players = packet.players;
    if (state.players === 1) resetPeer(state);
    api.ui.message('Room ' + state.code + (state.players === 2 ? ' · Both racers connected.' : ' · Waiting for a racer.'), 'ok');
  } else if (state.code && packet.type === 'pose') {
    acceptPose(state, packet);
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

function connect(type, code) {
  if (room) return { error: 'Use /mp leave before changing rooms.' };
  try {
    const socket = new WebSocket(relayAddress(endpoint));
    const state = {
      socket, hosting: type === 'host', players: 0, samples: [],
      sent: 0, received: 0, rejected: 0, drawn: 0, skipped: 0,
    };
    room = state;
    state.timeout = setTimeout(() => {
      if (room === state) disconnect('Could not reach the relay. Check the address.', 'error');
    }, 10_000);
    socket.addEventListener('open', () => {
      if (room === state) socket.send(JSON.stringify({ type, version: VERSION, build: ghosts.build, code }));
    });
    socket.addEventListener('message', (event) => {
      if (room === state) routeMessage(state, event.data);
    });
    socket.addEventListener('close', () => {
      if (room === state) disconnect(state.code ? 'Disconnected from the ghost room.' : 'Could not connect to the ghost relay.', 'error');
    });
    return 'Connecting to the ghost relay…';
  } catch (err) {
    return { error: err.message };
  }
}

function multiplayerCommand(args) {
  const [action, value] = args;
  if (action === 'say') return sendChat(args.slice(1).join(' '));
  if (action === 'username') {
    if (value) {
      const name = args.slice(1).join(' ').trim();
      if (!NAME.test(name)) return { error: 'Username must be 1–24 characters.' };
      setAppearance('username', name === 'default' ? null : name);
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
  if (action === 'host' && args.length === 1) return connect('host');
  if (action === 'join' && args.length === 2) {
    const code = value.toUpperCase();
    return CODE.test(code) ? connect('join', code) : { error: 'Enter the 16-character room code.' };
  }
  if (action === 'leave' && args.length === 1) {
    disconnect();
    return 'Left the ghost room.';
  }
  return { error: 'Usage: /mp [status | debug | say | username | playercolour | carcolour | server | host | join | leave]' };
}
api.commands.register('mp', multiplayerCommand, 'host or join a private two-player ghost room');
api.commands.register('race', multiplayerCommand, 'alias for /mp');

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

window.addEventListener('pagehide', () => disconnect());
