// ==SunnyMod==
// @id           coop-jeep
// @name         Co-op Jeep Test
// @version      0.1.0
// @apiVersion   1
// @dependencies multiplayer, unity-hook-api
// @description  Drive one shared Unity Jeep in an isolated private co-op session.
// ==/SunnyMod==

if (!api.flags.has('coop') || !api.race) return;

let hooks;
api.events.emit('unity-hook-api:request', (service) => { hooks = service; });

let room, peerId, state, jeep;
let revision = 0;
let waitingForCheckpoint = true;
let claimPending = false;
let lastPoseAt = 0;
let errors = 0;
const send = (type, fields = {}) => api.race.send(JSON.stringify({ type, ...fields }));

function clearRoom() {
  jeep?.dispose();
  room = peerId = state = jeep = null;
  revision = 0;
  waitingForCheckpoint = true;
  claimPending = false;
  errors = 0;
}

async function loadCheckpoint() {
  const result = await api.race.request('coop-load');
  if (result?.error) api.ui.message(result.error, 'error');
}

function handlePacket(raw) {
  const packet = JSON.parse(raw);
  switch (packet.type) {
    case 'room':
      if (packet.mode !== 'coop') {
        void api.race.request('leave');
        api.ui.message('This server did not open a co-op room.', 'error');
        return;
      }
      room = packet;
      api.ui.message('Co-op room ' + room.code, 'ok');
      break;
    case 'coop-state':
      peerId = packet.peerId;
      state = packet.vehicles[0] ?? null;
      break;
    case 'coop-save':
      if (!room) break;
      revision = packet.revision;
      if (waitingForCheckpoint) {
        waitingForCheckpoint = false;
        if (packet.save && api.session.get('coop-loaded-revision') !== revision) void loadCheckpoint();
        else if (!packet.save) api.ui.message('No hosted save yet. The host can publish one with /coop save.');
      } else api.ui.message('Hosted checkpoint ' + revision + ' available. Use /coop load to reload it.', 'ok');
      break;
    case 'coop-vehicle':
      state = packet.vehicle;
      if (claimPending && state.controller === peerId && jeep) {
        claimPending = false;
        jeep.setLocalPhysics(true);
        if (!jeep.enter()) send('coop-vehicle-release', { id: state.id, pose: state.pose });
      }
      break;
    case 'connection-closed':
      clearRoom();
      break;
    case 'error':
    case 'coop-error':
      claimPending = false;
      api.ui.message(packet.message, 'error');
      break;
  }
}
function receive(raw) {
  try { handlePacket(raw); }
  catch (error) { api.ui.message('Co-op packet failed: ' + error.message, 'error'); }
}
api.race.onPacket(receive);
api.race.request('snapshot').then((result) => result?.packets?.forEach(receive));

window.addEventListener('keydown', (event) => {
  if (event.code !== 'KeyE' || !room || !jeep?.nearby() || api.ui.isCapturing()) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (event.repeat || claimPending || !state) return;
  if (state.controller) return api.ui.message('The shared Jeep is occupied.', 'error');
  claimPending = true;
  send('coop-vehicle-claim', { id: state.id });
}, true);

function update(now) {
  requestAnimationFrame(update);
  if (!state || !peerId || !hooks?.createCoopJeep || hooks.readGameUiState()?.state !== 'playing' ||
      now - lastPoseAt < 100 || errors >= 3) return;
  lastPoseAt = now;
  try {
    if (!jeep?.active()) jeep = hooks.createCoopJeep(state.pose);
    if (state.controller === peerId) {
      const pose = jeep.sample() ?? state.pose;
      send(jeep.driving() ? 'coop-vehicle-pose' : 'coop-vehicle-release', { id: state.id, pose });
    } else {
      jeep.setLocalPhysics(false);
      jeep.move(state.pose);
    }
    errors = 0;
  } catch (error) {
    if (++errors === 3) api.ui.message('Shared Jeep unavailable: ' + error.message, 'error');
  }
}
requestAnimationFrame(update);

function connect(type, endpoint, fields) {
  if (!hooks?.createCoopJeep) return { error: 'Install the co-op test Unity Hook API first.' };
  return api.race.request('connect', {
    endpoint,
    hello: { type, mode: 'coop', version: 1, build: hooks.build, maxPlayers: 2, ...fields },
  }).then((result) => result?.error ? result : 'Connecting to the private co-op server…');
}

const usage = 'Usage: /coop host <server> | /coop join <server> <code> | /coop jeep | /coop save | /coop load | /coop leave | /coop status';
api.commands.register('coop', async ([action, endpoint, code]) => {
  switch (action) {
    case 'host':
      if (!endpoint || code || room) return { error: usage };
      if (!api.ui.prompt('Host token', (hostToken) => {
        void Promise.resolve(connect('host', endpoint, { hostToken })).then((result) => {
          api.ui.message(result?.error ?? result, result?.error ? 'error' : 'ok');
        }).catch((error) => api.ui.message(error.message, 'error'));
      }, 256)) return { error: 'Close the current prompt first.' };
      return;
    case 'join':
      if (!endpoint || !/^[A-F0-9]{16}$/i.test(code ?? '') || room) return { error: usage };
      return connect('join', endpoint, { code: code.toUpperCase() });
    case 'jeep':
      if (!room?.host) return { error: 'Only the host can spawn the shared Jeep.' };
      if (state) return { error: 'This room already has a shared Jeep.' };
      send('coop-vehicle-spawn', { model: 'jeep', pose: hooks.coopJeepSpawnPose() });
      return 'Requested the shared Jeep.';
    case 'save': {
      if (!room?.host) return { error: 'Only the host can publish a checkpoint.' };
      const save = api.save.raw();
      if (!save) return { error: 'The game has not written a co-op save yet.' };
      if (new TextEncoder().encode(JSON.stringify({ type: 'coop-save-put', revision, save })).length > 15000) {
        return { error: 'The co-op checkpoint is too large.' };
      }
      send('coop-save-put', { revision, save });
      return 'Publishing the co-op checkpoint…';
    }
    case 'load':
      if (!room) return { error: 'Join a co-op room first.' };
      if (jeep?.driving()) return { error: 'Exit the Jeep before reloading the checkpoint.' };
      await loadCheckpoint();
      return;
    case 'leave':
      if (jeep?.driving()) return { error: 'Exit the Jeep before leaving.' };
      await api.race.request('leave');
      clearRoom();
      return 'Left the co-op room.';
    case 'status':
      return room ? 'Co-op room ' + room.code + ' · checkpoint ' + revision : 'No co-op room.';
    default:
      return { error: usage };
  }
}, 'host or join a two-player Jeep test');
