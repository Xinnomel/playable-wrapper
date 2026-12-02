const VERSION = 1;
const MAX_MESSAGE_BYTES = 15_000;
const CODE_PATTERN = /^[A-F0-9]{16}$/;
const BUILD_PATTERN = /^[a-f0-9]{64}$/;
const MAX_BONES = 160;

function vector(value, length, limit) {
  return Array.isArray(value) && value.length === length &&
    value.every((n) => Number.isFinite(n) && Math.abs(n) <= limit);
}

function pose(value) {
  if (!value || !vector(value.position, 3, 100_000) || !vector(value.rotation, 4, 1.1) ||
      Math.abs(Math.hypot(...value.rotation) - 1) > 0.05) return null;
  return { position: value.position, rotation: value.rotation };
}

function sanitizeFrame(frame, rig) {
  const player = pose(frame?.player);
  if (!player || typeof frame.inVehicle !== 'boolean') return null;
  let vehicle = null;
  if (frame.vehicle !== null) {
    vehicle = pose(frame.vehicle);
    if (!vehicle) return null;
    const model = frame.vehicle.model;
    if (model != null && (typeof model !== 'string' || model.length > 128)) return null;
    vehicle.model = model ?? null;
  }
  const cleanFrame = { player, vehicle, inVehicle: frame.inVehicle };
  let playerRig = null;
  if (frame.playerBones != null) {
    const packed = frame.playerBones;
    if (!Number.isInteger(rig?.count) || rig.count < 1 || rig.count > MAX_BONES ||
        typeof rig.signature !== 'string' || !/^[a-f0-9]{1,8}$/.test(rig.signature) ||
        typeof packed !== 'string' || packed.length !== rig.count * 64 || !/^[a-z0-9+/]+$/i.test(packed)) return null;
    cleanFrame.playerBones = packed;
    playerRig = { count: rig.count, signature: rig.signature };
  }
  return { frame: cleanFrame, playerRig };
}

function sanitizeAppearance(value) {
  if (!value || typeof value !== 'object') return null;
  const name = typeof value.username === 'string' ? value.username.trim() : '';
  const color = (hex) => typeof hex === 'string' && /^#[a-f0-9]{6}$/i.test(hex) ? hex.toLowerCase() : null;
  return {
    username: /^[^\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]{1,24}$/.test(name) ? name : null,
    playerColor: color(value.playerColor),
    carColor: color(value.carColor),
  };
}

function sanitizeChat(text) {
  if (typeof text !== 'string') return null;
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > 280 || /[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/.test(trimmed)) return null;
  return trimmed;
}

function sanitizeRaceSplit(value) {
  if (typeof value?.mission !== 'string' || !/^[^\x00-\x1f\x7f]{1,48}$/.test(value.mission) ||
      typeof value.finished !== 'boolean' ||
      (value.splitMs !== null && (!Number.isFinite(value.splitMs) || value.splitMs < 0 || value.splitMs > 86_400_000))) return null;
  return { mission: value.mission, splitMs: value.splitMs, finished: value.finished };
}

module.exports = { VERSION, MAX_MESSAGE_BYTES, pose, CODE_PATTERN, BUILD_PATTERN, sanitizeFrame, sanitizeAppearance, sanitizeChat, sanitizeRaceSplit };
