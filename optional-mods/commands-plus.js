// ==SunnyMod==
// @id           commands-plus
// @name         Commands+
// @version      0.5.1
// @apiVersion   1
// @dependencies unity-hook-api
// @description  Spawn vehicles, pedestrians, traffic, and props with /spawn. Fly with /fly.
// ==/SunnyMod==

const carStyles = ['sedan', 'hatch', 'van', 'pickup', 'sports', 'taxi', 'police', 'gang-van', 'bus', 'jeep'];
const vehicles = new Map(carStyles.map((id, style) => [id, { style }]));
vehicles.set('scooter', { kind: 1 });
vehicles.set('helicopter', { kind: 2 });
vehicles.set('boat', { kind: 3 });
const customVehicles = new Map();
const objects = new Map(['cone', 'trash-can', 'mailbox', 'hydrant', 'barrel', 'beach-ball', 'crate']
  .map((id, kind) => [id, kind]));
const objectAliases = new Map([['box', 'crate'], ['boxes', 'crate'], ['fire-hydrant', 'hydrant']]);
const usage = 'Usage: /spawn [vehicle|object] <id> [count] | /spawn vehicles | /spawn objects | /spawn npc|traffic [count] [here] | /spawn verify [auto]';
let pending;
let spawning = false;
let autoVerify = false;

function registerVehicle(id, spawn) {
  if (typeof id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,47}$/.test(id) ||
      ['vehicle', 'vehicles', 'object', 'objects', 'npc', 'traffic', 'verify'].includes(id) ||
      vehicles.has(id) || customVehicles.has(id) || typeof spawn !== 'function') {
    throw new Error('Vehicle registration requires a unique lowercase ID and a spawn function.');
  }
  customVehicles.set(id, spawn);
  return () => {
    if (customVehicles.get(id) === spawn) customVehicles.delete(id);
  };
}

const service = Object.freeze({ registerVehicle });
api.events.on('commands-plus:request', (accept) => {
  if (typeof accept === 'function') accept(service);
});

async function executeSpawn({ id, type, population, count, atPlayer }) {
  let hooks;
  api.events.emit('unity-hook-api:request', (value) => { hooks = value; });
  if (!hooks?.spawnObject) {
    return { error: 'Commands+ requires Unity Hook API 1.2.37 or newer.' };
  }

  const object = type === 'object';
  if (!population && !object && !hooks.supportsRoadVehicleSpawn) {
    return { error: 'Vehicle spawning requires Unity Hook API 1.2.48 or newer.' };
  }
  const label = population ? (type === 'npc' ? 'pedestrians' : 'traffic cars')
    : `${object ? 'objects' : 'vehicles'} with ID ${id}`;
  let spawned = 0;
  let placed = 0;
  let reason = '';
  spawning = true;
  try {
    const customSpawn = customVehicles.get(id);
    if (!population && !object && !customSpawn && !vehicles.has(id)) {
      throw new Error('That vehicle ID is no longer registered.');
    }
    while (spawned < count) {
      const batch = Math.min(10, count - spawned);
      if (population) {
        const result = hooks.spawnPopulation(type, batch, { atPlayer });
        spawned += result.spawned;
        placed += result.placed;
        if (result.spawned < batch) {
          reason = 'The game could not find enough spawn points.';
          break;
        }
      } else {
        for (let index = 0; index < batch; index++) {
          const placement = spawned;
          if (object) {
            hooks.spawnObject(objects.get(id), placement);
          } else if (customSpawn) {
            await customSpawn(Object.freeze({
              spawnBaseVehicle(baseId) {
                const vehicle = vehicles.get(baseId);
                if (!vehicle) throw new Error('Unknown base vehicle ID.');
                return hooks.spawnVehicle(vehicle, placement);
              },
            }));
          } else {
            hooks.spawnVehicle(vehicles.get(id), placement);
          }
          spawned++;
        }
      }
      if (count > 30 && spawned < count) await new Promise((resolve) => setTimeout(resolve, 16));
    }
  } catch (error) {
    if (!spawned) throw error;
    reason = error.message;
  } finally {
    spawning = false;
  }

  if (!population && spawned === 1 && count === 1) return `Spawned ${id}.`;
  const total = spawned === count ? spawned : `${spawned} of ${count}`;
  const location = atPlayer ? ` Placed ${placed} at your position.` : '';
  return `Spawned ${total} ${label}.${location}${reason ? ' ' + reason : ''}`;
}

api.commands.register('spawn', async ([action, ...args]) => {
  const type = action?.toLowerCase();
  if (!type) return { error: usage };
  if (type === 'vehicles' && !args.length) {
    return 'Vehicle IDs: ' + [...vehicles.keys(), ...customVehicles.keys()].join(', ');
  }
  if ((type === 'objects' || type === 'object') && !args.length) {
    return 'Object IDs: ' + [...objects.keys()].join(', ');
  }
  if (spawning) return { error: 'A spawn request is already running.' };
  if (type === 'verify' && args.length === 1 && args[0].toLowerCase() === 'auto') {
    autoVerify = !autoVerify;
    const status = `Automatic spawn verification is ${autoVerify ? 'on for this session' : 'off'}.`;
    return pending ? status + ' Run /spawn verify to proceed with the pending request.' : status;
  }
  if (type === 'verify' && !args.length) {
    if (!pending) return { error: 'There is no spawn request to verify.' };
    const request = pending;
    pending = undefined;
    return executeSpawn(request);
  }

  const population = type === 'npc' || type === 'traffic';
  const requestedId = type === 'vehicle' || type === 'object' ? args.shift()?.toLowerCase() : type;
  const objectId = objectAliases.get(requestedId) ?? requestedId;
  // Existing custom vehicle shortcuts take precedence over newly added object shortcuts.
  const object = type === 'object' ||
    (type !== 'vehicle' && !customVehicles.has(requestedId) && objects.has(objectId));
  const id = object ? objectId : requestedId;
  const atPlayer = population && args.at(-1)?.toLowerCase() === 'here';
  if (atPlayer) args.pop();
  if (!id || args.length > 1) return { error: usage };
  if (object && !objects.has(id)) {
    return { error: 'Unknown object ID. Use /spawn objects to list available IDs.' };
  }
  if (!population && !object && !vehicles.has(id) && !customVehicles.has(id)) {
    return { error: 'Unknown vehicle ID. Use /spawn vehicles to list available IDs.' };
  }
  const [quantity = '1'] = args;
  const count = Number(quantity);
  if (!/^[1-9][0-9]*$/.test(quantity) || !Number.isSafeInteger(count)) {
    return { error: 'Enter a positive whole number.' };
  }

  const request = { id, type: object ? 'object' : type, population, count, atPlayer };
  if (count > 30 && !autoVerify) {
    pending = request;
    return { error: `Spawning ${count} (${id}${atPlayer ? ' here' : ''}) can slow or crash the game. Run /spawn verify to proceed.` };
  }
  pending = undefined;
  return executeSpawn(request);
}, 'spawn vehicles, pedestrians, traffic, or objects');

const flightKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ControlLeft', 'ControlRight', 'ShiftLeft', 'ShiftRight']);
const heldFlightKeys = new Set();
let flight;
let flightFrame;
let flightNoclip = false;
let previousFlightFrame;

function stopFlight() {
  const previous = flight;
  flight = undefined;
  cancelAnimationFrame(flightFrame);
  heldFlightKeys.clear();
  previous?.dispose();
}

function moveFlight(timestamp) {
  try {
    if (!flight?.isLive()) {
      stopFlight();
      return;
    }
    const dt = previousFlightFrame === undefined ? 0 : Math.min((timestamp - previousFlightFrame) / 1000, 0.05);
    previousFlightFrame = timestamp;
    const strafe = Number(heldFlightKeys.has('KeyD')) - Number(heldFlightKeys.has('KeyA'));
    const forward = Number(heldFlightKeys.has('KeyW')) - Number(heldFlightKeys.has('KeyS'));
    const vertical = Number(heldFlightKeys.has('Space')) -
      Number(heldFlightKeys.has('ControlLeft') || heldFlightKeys.has('ControlRight'));
    const fast = heldFlightKeys.has('ShiftLeft') || heldFlightKeys.has('ShiftRight');
    if (strafe || forward || vertical) flight.step(strafe, vertical, forward, dt * (fast ? 28 : 12));
    flightFrame = requestAnimationFrame(moveFlight);
  } catch (error) {
    stopFlight();
    api.ui.message(error.message, 'error');
  }
}

window.addEventListener('keydown', (event) => {
  if (flight && flightKeys.has(event.code) && !event.metaKey && !event.defaultPrevented) {
    heldFlightKeys.add(event.code);
  }
}, true);
window.addEventListener('keyup', (event) => heldFlightKeys.delete(event.code), true);
window.addEventListener('blur', () => heldFlightKeys.clear());
window.addEventListener('pagehide', stopFlight);

api.commands.register('fly', ([action, ...extra]) => {
  action = action?.toLowerCase();
  if (extra.length || (action && action !== 'noclip' && action !== 'off')) {
    return { error: 'Usage: /fly [noclip | off]' };
  }
  if (flight && !flight.isLive()) stopFlight();
  const noclip = action === 'noclip';
  if (action === 'off' || (flight && flightNoclip === noclip)) {
    stopFlight();
    return 'Flight off.';
  }

  if (!flight) {
    let hooks;
    api.events.emit('unity-hook-api:request', (value) => { hooks = value; });
    if (!hooks?.createPlayerFlight) return { error: 'Flight requires Unity Hook API 1.2.47 or newer.' };
    flight = hooks.createPlayerFlight();
    previousFlightFrame = undefined;
    flightFrame = requestAnimationFrame(moveFlight);
  }
  try {
    flight.setNoclip(noclip);
    flightNoclip = noclip;
  } catch (error) {
    stopFlight();
    throw error;
  }
  return 'Flight on · ' + (noclip ? 'noclip' : 'collision enabled') +
    ' · WASD move · Space up · Ctrl down · Shift faster · /fly off to stop';
}, 'toggle player flight with optional noclip');
