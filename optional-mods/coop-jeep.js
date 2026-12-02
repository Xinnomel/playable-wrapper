// ==SunnyMod==
// @id           coop-jeep
// @name         Co-op Jeep Test
// @version      0.1.4
// @apiVersion   1
// @dependencies multiplayer, unity-hook-api
// @description  Drive shared parked cars and a Jeep in an isolated private co-op session.
// ==/SunnyMod==

if (!api.flags.has('coop') || !api.race) return;

let hooks;
api.events.emit('unity-hook-api:request', (service) => { hooks = service; });

let room, peerId;
const vehicles = new Map();
const traffic = new Map();
let lastTrafficAt = 0;
let trafficReceived = false;
let trafficFailed = false;
let driverWarningShown = false;
let partner, sampler, remotePlayer, renderedPartner;
let lastFrameAt = 0;
let lastPlayerAt = 0;
let playerErrors = 0;
let revision = 0;
let waitingForCheckpoint = true;
let claimPending = null;
let lastPoseAt = 0;
const send = (type, fields = {}) => api.race.send(JSON.stringify({ type, ...fields }));

function clearPartner() {
  remotePlayer?.dispose();
  partner = remotePlayer = renderedPartner = null;
  playerErrors = 0;
}

function clearRoom() {
  clearPartner();
  sampler = null;
  for (const entry of vehicles.values()) entry.car?.dispose();
  vehicles.clear();
  for (const entry of traffic.values()) entry.car?.dispose();
  traffic.clear();
  hooks?.setCoopTrafficGuest?.(false);
  trafficReceived = trafficFailed = driverWarningShown = false;
  room = peerId = null;
  revision = 0;
  waitingForCheckpoint = true;
  claimPending = null;
}

async function loadCheckpoint() {
  const result = await api.race.request('coop-load');
  if (result?.error) api.ui.message(result.error, 'error');
}

function decodePlayerFrame(packet) {
  if (!Number.isInteger(packet.count) || packet.count < 1 || packet.count > 160 ||
      typeof packet.bones !== 'string' || packet.bones.length !== 4 * Math.ceil(packet.count * 28 / 3)) return null;
  const bytes = Uint8Array.from(atob(packet.bones), (char) => char.charCodeAt(0));
  if (bytes.length !== packet.count * 28) return null;
  const frame = new Float32Array(bytes.buffer);
  for (let i = 0; i < frame.length; i += 7) {
    if (!frame.subarray(i, i + 3).every((n) => Number.isFinite(n) && Math.abs(n) <= 100)) return null;
    const norm = Math.hypot(...frame.subarray(i + 3, i + 7));
    if (!Number.isFinite(norm) || Math.abs(norm - 1) > 0.05) return null;
  }
  return frame;
}

function interpolatePose(from, target, amount) {
  if (!from || Math.hypot(...from.position.map((coordinate, i) => coordinate - target.position[i])) > 15) return target;
  const dot = from.rotation.reduce((sum, value, i) => sum + value * target.rotation[i], 0);
  const sign = dot < 0 ? -1 : 1;
  const rotation = from.rotation.map((value, i) => value + (target.rotation[i] * sign - value) * amount);
  const norm = Math.hypot(...rotation);
  return {
    position: from.position.map((value, i) => value + (target.position[i] - value) * amount),
    rotation: norm > 0 ? rotation.map((value) => value / norm) : target.rotation,
  };
}

function updateVehicleState(state) {
  const entry = vehicles.get(state.id);
  if (entry) {
    const wasControlledLocally = entry.state.controller === peerId;
    entry.state = state;
    if (wasControlledLocally && state.controller !== peerId) entry.rendered = null;
  } else {
    vehicles.set(state.id, { state, car: null, rendered: null, errors: 0 });
  }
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
      for (const vehicle of packet.vehicles) updateVehicleState(vehicle);
      break;
    case 'presence':
      if (packet.players < 2) clearPartner();
      if (room) room.players = packet.players;
      break;
    case 'coop-traffic': {
      if (!room || room.host || !Array.isArray(packet.cars)) break;
      trafficReceived = true;
      const live = new Set(packet.cars.map((car) => car.id));
      for (const [id, entry] of traffic) {
        if (live.has(id)) continue;
        entry.car?.dispose();
        traffic.delete(id);
      }
      for (const state of packet.cars) {
        const entry = traffic.get(state.id);
        if (entry) entry.state = state;
        else traffic.set(state.id, { state, car: null, rendered: null });
      }
      break;
    }
    case 'coop-player': {
      if (!peerId || packet.peerId === peerId) break;
      const frame = decodePlayerFrame(packet);
      if (frame) partner = { pose: packet.pose, frame, receivedAt: performance.now() };
      break;
    }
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
      updateVehicleState(packet.vehicle);
      if (packet.vehicle.controller === peerId &&
          (claimPending === 'parked' || claimPending === packet.vehicle.id)) {
        claimPending = packet.vehicle.id;
      }
      break;
    case 'connection-closed':
      clearRoom();
      break;
    case 'error':
    case 'coop-error':
      claimPending = null;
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
  if (event.code !== 'KeyE' || !room || !peerId || api.ui.isCapturing() ||
      hooks?.readGameUiState()?.state !== 'playing') return;
  const shared = [...vehicles.values()].find((entry) => entry.car?.nearby());
  const parked = !shared && hooks.nearbyCoopParked?.();
  if (!shared && !parked) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (event.repeat || claimPending !== null) return;
  if (parked) {
    claimPending = 'parked';
    send('coop-parked-claim', parked);
    return;
  }
  if (shared.state.controller) return api.ui.message('The shared car is occupied.', 'error');
  claimPending = shared.state.id;
  send('coop-vehicle-claim', { id: shared.state.id });
}, true);

function updatePlayer(now, blend) {
  if (!hooks.createCoopPlayerSampler || room.players < 2 || playerErrors >= 3) return;
  try {
    if (now - lastPlayerAt >= 100) {
      lastPlayerAt = now;
      if (!sampler?.active()) sampler = hooks.createCoopPlayerSampler();
      const player = sampler.sample();
      if (player) send('coop-player', player);
    }
    if (partner && now - partner.receivedAt > 2000) clearPartner();
    if (partner) {
      remotePlayer ??= hooks.createCoopPlayer();
      renderedPartner = interpolatePose(renderedPartner, partner.pose, blend);
      if (!remotePlayer.move(renderedPartner, partner.frame)) remotePlayer = renderedPartner = null;
    }
    playerErrors = 0;
  } catch (error) {
    if (++playerErrors === 3) api.ui.message('Other player unavailable: ' + error.message, 'error');
  }
}

function updateTraffic(now, blend) {
  if (!hooks.sampleCoopTraffic || trafficFailed) return;
  try {
    if (room.host) {
      if (room.players < 2 || now - lastTrafficAt < 200) return;
      lastTrafficAt = now;
      send('coop-traffic', { cars: hooks.sampleCoopTraffic() });
      return;
    }
    if (!trafficReceived) return;
    hooks.setCoopTrafficGuest(true);
    for (const entry of traffic.values()) {
      if (!entry.car?.active()) {
        entry.car = hooks.createCoopVehicle({ ...entry.state, traffic: true });
        entry.rendered = entry.state.pose;
      }
      if (!entry.driverFailed) {
        try { entry.car.setTrafficDriver?.(entry.state.driver === true); }
        catch (error) {
          entry.driverFailed = true;
          if (!driverWarningShown) {
            driverWarningShown = true;
            api.ui.message('A traffic driver could not render: ' + error.message, 'error');
          }
        }
      }
      entry.rendered = interpolatePose(entry.rendered, entry.state.pose, blend);
      entry.car.move(entry.rendered);
    }
  } catch (error) {
    trafficFailed = true;
    for (const entry of traffic.values()) entry.car?.dispose();
    traffic.clear();
    hooks.setCoopTrafficGuest(false);
    api.ui.message('Shared traffic unavailable: ' + error.message, 'error');
  }
}

function update(now) {
  requestAnimationFrame(update);
  const elapsed = Math.min(100, now - lastFrameAt);
  lastFrameAt = now;
  if (!room || !peerId || !hooks?.createCoopVehicle || hooks.readGameUiState()?.state !== 'playing') return;
  const blend = 1 - Math.exp(-elapsed / 60);
  updatePlayer(now, blend);
  updateTraffic(now, blend);
  for (const entry of vehicles.values()) {
    if (entry.errors >= 3) continue;
    const { state } = entry;
    try {
      if (!entry.car?.active()) {
        entry.car = hooks.createCoopVehicle(state);
        entry.rendered = state.pose;
      }
      const car = entry.car;
      if (state.controller === peerId) {
        if (claimPending === state.id) {
          claimPending = null;
          car.move(state.pose);
          entry.rendered = null;
          car.setLocalPhysics(true);
          if (car.enter()) continue;
        }
        if (now - lastPoseAt < 100) continue;
        lastPoseAt = now;
        const pose = car.sample() ?? state.pose;
        send(car.driving() ? 'coop-vehicle-pose' : 'coop-vehicle-release', { id: state.id, pose });
      } else {
        car.setLocalPhysics(false);
        const far = !entry.rendered || entry.rendered.position.some((value, axis) => Math.abs(value - state.pose.position[axis]) > 0.001);
        const rotationChanged = !entry.rendered || 1 - Math.abs(entry.rendered.rotation.reduce(
          (dot, value, axis) => dot + value * state.pose.rotation[axis], 0)) > 0.00001;
        if (entry.rendered !== state.pose) {
          entry.rendered = far || rotationChanged ? interpolatePose(entry.rendered, state.pose, blend) : state.pose;
          car.move(entry.rendered);
        }
      }
      entry.errors = 0;
    } catch (error) {
      if (++entry.errors === 3) {
        if (claimPending === state.id) claimPending = null;
        if (state.controller === peerId) send('coop-vehicle-release', { id: state.id, pose: state.pose });
        api.ui.message('Shared car unavailable: ' + error.message, 'error');
      }
    }
  }
}
requestAnimationFrame(update);

function connect(type, endpoint, fields) {
  if (!hooks?.nearbyCoopParked) return { error: 'Install the updated co-op test Unity Hook API first.' };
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
      if ([...vehicles.values()].some(({ state }) => !state.origin)) return { error: 'This room already has a shared Jeep.' };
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
      if ([...vehicles.values()].some(({ car }) => car?.driving())) return { error: 'Exit the shared car before reloading the checkpoint.' };
      await loadCheckpoint();
      return;
    case 'leave':
      if ([...vehicles.values()].some(({ car }) => car?.driving())) return { error: 'Exit the shared car before leaving.' };
      await api.race.request('leave');
      clearRoom();
      return 'Left the co-op room.';
    case 'status':
      return room ? 'Co-op room ' + room.code + ' · checkpoint ' + revision : 'No co-op room.';
    default:
      return { error: usage };
  }
}, 'host or join a two-player Jeep test');
