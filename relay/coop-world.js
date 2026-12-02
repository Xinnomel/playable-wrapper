const fs = require('node:fs');
const path = require('node:path');
const { randomUUID, timingSafeEqual } = require('node:crypto');
const { MAX_MESSAGE_BYTES, pose } = require('./protocol');

const VEHICLE_LIMIT = 1;
const VEHICLE_MODELS = new Set(['jeep']);
const savePacket = (checkpoint) => ({ type: 'coop-save', ...checkpoint });

function validSave(save) {
  if (typeof save !== 'string' || Buffer.byteLength(save) >= MAX_MESSAGE_BYTES) return false;
  try {
    const inner = JSON.parse(JSON.parse(save).sunnybay_save_v1);
    return Boolean(inner && typeof inner === 'object' && !Array.isArray(inner));
  } catch {
    return false;
  }
}

function createCoopWorld({ file, hostToken }) {
  if (!file || typeof hostToken !== 'string' || Buffer.byteLength(hostToken) < 24) {
    throw new Error('Co-op requires a checkpoint file and a host token of at least 24 bytes.');
  }
  const secret = Buffer.from(hostToken);
  file = path.resolve(file);
  let checkpoint = { revision: 0, save: null };
  try {
    const stat = fs.statSync(file);
    if (!stat.isFile() || stat.size > MAX_MESSAGE_BYTES) throw new Error('Invalid co-op checkpoint file.');
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!Number.isSafeInteger(data?.revision) || data.revision < 1 ||
        !validSave(data.save) || Buffer.byteLength(JSON.stringify(savePacket(data))) > MAX_MESSAGE_BYTES) {
      throw new Error('Invalid co-op checkpoint.');
    }
    checkpoint = { revision: data.revision, save: data.save };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  function canHost(token) {
    if (typeof token !== 'string') return false;
    const candidate = Buffer.from(token);
    return candidate.length === secret.length && timingSafeEqual(candidate, secret);
  }

  function save(revision, data) {
    if (revision !== checkpoint.revision) throw new Error('The checkpoint changed. Download the latest save first.');
    if (!validSave(data)) throw new Error('Invalid Sunny Bay save.');
    const next = { revision: revision + 1, save: data };
    if (Buffer.byteLength(JSON.stringify(savePacket(next))) > MAX_MESSAGE_BYTES) throw new Error('The save is too large.');
    const temporary = file + '.' + randomUUID() + '.tmp';
    try {
      fs.writeFileSync(temporary, JSON.stringify(next), { flag: 'wx', mode: 0o600 });
      fs.renameSync(temporary, file);
    } finally {
      fs.rmSync(temporary, { force: true });
    }
    checkpoint = next;
    return savePacket(checkpoint);
  }

  function createRoom(host) {
    const vehicles = new Map();
    let nextId = 1;
    const vehiclePacket = (vehicle) => ({ type: 'coop-vehicle', vehicle });

    function receive(player, packet, send, broadcast) {
      if (!packet.type.startsWith('coop-')) return false;
      try {
        const vehicle = vehicles.get(packet.id);
        switch (packet.type) {
          case 'coop-player': {
            const transform = pose(packet.pose);
            const { count, bones } = packet;
            if (!transform || !Number.isInteger(count) || count < 1 || count > 160 ||
                typeof bones !== 'string' || bones.length !== 4 * Math.ceil(count * 28 / 3) ||
                !/^[A-Za-z0-9+/]+={0,2}$/.test(bones)) throw new Error('Invalid co-op player pose.');
            broadcast({ type: 'coop-player', peerId: player.peerId, pose: transform, count, bones });
            break;
          }
          case 'coop-save-get':
            send(player, savePacket(checkpoint));
            break;
          case 'coop-save-put':
            if (player !== host) throw new Error('Only the room host can publish a checkpoint.');
            broadcast(save(packet.revision, packet.save));
            break;
          case 'coop-vehicle-spawn': {
            if (player !== host) throw new Error('Only the room host can create shared vehicles.');
            const transform = pose(packet.pose);
            if (vehicles.size >= VEHICLE_LIMIT || !VEHICLE_MODELS.has(packet.model) || !transform) {
              throw new Error('Invalid shared vehicle or room vehicle limit reached.');
            }
            const created = { id: nextId++, model: packet.model, controller: null, pose: transform };
            vehicles.set(created.id, created);
            broadcast(vehiclePacket(created));
            break;
          }
          case 'coop-vehicle-claim':
            if (!vehicle || vehicle.controller) throw new Error('The vehicle is unavailable.');
            if ([...vehicles.values()].some((car) => car.controller === player.peerId)) {
              throw new Error('Release your current vehicle first.');
            }
            vehicle.controller = player.peerId;
            broadcast(vehiclePacket(vehicle));
            break;
          case 'coop-vehicle-pose':
          case 'coop-vehicle-release': {
            if (!vehicle || vehicle.controller !== player.peerId) throw new Error('You do not control that vehicle.');
            const transform = pose(packet.pose);
            if (!transform) throw new Error('Invalid vehicle pose.');
            vehicle.pose = transform;
            if (packet.type === 'coop-vehicle-release') vehicle.controller = null;
            broadcast(vehiclePacket(vehicle));
            break;
          }
          default:
            throw new Error('Unknown co-op message.');
        }
      } catch (error) {
        send(player, { type: 'coop-error', message: error.code ? 'Could not write the checkpoint.' : error.message });
      }
      return true;
    }

    return {
      receive,
      sync(player, send) {
        send(player, { type: 'coop-state', peerId: player.peerId, vehicles: [...vehicles.values()] });
        send(player, savePacket(checkpoint));
      },
      leave(player, broadcast) {
        for (const vehicle of vehicles.values()) {
          if (vehicle.controller !== player.peerId) continue;
          vehicle.controller = null;
          broadcast(vehiclePacket(vehicle));
        }
      },
    };
  }

  return { canHost, createRoom };
}

module.exports = { createCoopWorld };
