// ==SunnyMod==
// @id           cinematic
// @name         Cinematic camera test
// @version      0.4.1
// @apiVersion   1
// @description  U toggles freecam. F1 toggles cinematic HUD hiding.
// @dependencies unity-hook-api
// ==/SunnyMod==

const gl = window.WebGL2RenderingContext?.prototype;
const cameraCanvas = () => document.querySelector('#unity-canvas');
const movement = { KeyW: [2, 1], KeyS: [2, -1], KeyA: [0, -1], KeyD: [0, 1] };
const held = new Set();
const programs = new WeakMap();
const contexts = new WeakMap();
let freecam = false;
let hidden = false;
let camera;
let yaw = 0;
let pitch = 0;
let previousFrame;
let flightFrame;
let override;
let lastCameraFrames = 0;
let hooks;
api.events.emit('unity-hook-api:request', (value) => { hooks = value; });
let hiddenDraws = 0;
let hideStyle;
let ownsPointerLock = false;

const unit = (vector) => {
  const n = Math.hypot(...vector);
  return n > 1e-6 ? vector.map((value) => value / n) : null;
};

function startCamera({ position, rotation: [x, y, z, w] }) {
  const forward = [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)];
  yaw = Math.atan2(forward[0], forward[2]);
  pitch = Math.max(-1.48, Math.min(1.48, Math.asin(Math.max(-1, Math.min(1, forward[1])))));
  return { position: position.slice() };
}

function cameraBasis() {
  return [
    [Math.cos(yaw), 0, -Math.sin(yaw)],
    [0, 1, 0],
    [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)],
  ];
}

function writeCamera() {
  const sx = Math.sin(-pitch / 2);
  const cx = Math.cos(pitch / 2);
  const sy = Math.sin(yaw / 2);
  const cy = Math.cos(yaw / 2);
  override.write(camera.position, [cy * sx, sy * cx, -sy * sx, cy * cx]);
}

function fly(timestamp) {
  if (!freecam) return;
  const dt = previousFrame == null ? 0 : Math.min((timestamp - previousFrame) / 1000, 0.05);
  previousFrame = timestamp;
  if (camera && held.size) {
    const basis = cameraBasis();
    const travel = [0, 0, 0];
    for (const key of held) {
      const [axis, sign] = movement[key];
      basis[axis].forEach((value, i) => { travel[i] += value * sign; });
    }
    const direction = unit(travel);
    if (direction) camera.position = camera.position.map((value, i) => value + direction[i] * dt * 12);
  }
  writeCamera();
  flightFrame = requestAnimationFrame(fly);
}

function toggleCamera() {
  held.clear();
  if (!freecam) {
    if (!hooks?.createCameraOverride) {
      api.ui.message('Install Unity Hook API for native freecam.', 'error');
      return;
    }
    try {
      override = hooks.createCameraOverride();
      camera = startCamera(override.initial);
      writeCamera();
    } catch (err) {
      override?.dispose();
      override = null;
      api.ui.message(err.message, 'error');
      return;
    }
    freecam = true;
    previousFrame = undefined;
    flightFrame = requestAnimationFrame(fly);
    api.ui.message('Native freecam on · WASD to fly · click game for mouse look · U to exit');
  } else {
    freecam = false;
    cancelAnimationFrame(flightFrame);
    lastCameraFrames = override.frames();
    override.dispose();
    override = null;
    if (ownsPointerLock && document.pointerLockElement === cameraCanvas()) document.exitPointerLock();
    ownsPointerLock = false;
    api.ui.message('Freecam off.');
  }
}

function toggleHud(event) {
  if (event?.repeat) return;
  hidden = !hidden;
  document.documentElement.toggleAttribute('data-cinematic-hide-hud', hidden);
  if (hidden) {
    hiddenDraws = 0;
    hideStyle = document.createElement('style');
    hideStyle.textContent = 'body :is([style*="z-index: 2147483647"], [style*="z-index:2147483647"], #__practice, [data-ui-customization-overlay]) { visibility: hidden !important; }';
    document.head.append(hideStyle);
  } else {
    hideStyle?.remove();
    hideStyle = null;
    api.ui.message('HUD restored.');
  }
}

api.keys.register('cinematic-freecam', 'KeyU', { swallow: true, onDown: toggleCamera });
api.keys.register('cinematic-hud', 'F1', { swallow: true, onDown: toggleHud });
api.commands.register('cinematic', () =>
  'Freecam ' + (freecam ? 'on' : 'off') + ' · native camera updates ' + (override?.frames() ?? lastCameraFrames) +
  ' · HUD ' + (hidden ? 'hidden' : 'shown') + ' · UI draws skipped ' + hiddenDraws,
'check freecam and HUD hooks');

function captureMovement(event) {
  if (!freecam || !Object.hasOwn(movement, event.code)) return;
  if (event.type === 'keydown') held.add(event.code);
  else held.delete(event.code);
  event.preventDefault();
  event.stopImmediatePropagation();
}
window.addEventListener('keydown', captureMovement, true);
window.addEventListener('keyup', captureMovement, true);
window.addEventListener('blur', () => held.clear());
window.addEventListener('mousedown', (event) => {
  if (!freecam || event.button !== 0 || event.target !== cameraCanvas()) return;
  if (!document.pointerLockElement) {
    try {
      const request = event.target.requestPointerLock();
      ownsPointerLock = true;
      request?.catch(() => { ownsPointerLock = false; });
    } catch {
      ownsPointerLock = false;
    }
  }
  event.preventDefault();
  event.stopImmediatePropagation();
}, true);
window.addEventListener('mousemove', (event) => {
  if (!freecam || document.pointerLockElement !== cameraCanvas()) return;
  yaw += event.movementX * 0.003;
  pitch = Math.max(-1.48, Math.min(1.48, pitch - event.movementY * 0.003));
  event.stopImmediatePropagation();
}, true);
if (!gl) return;

const nativeUseProgram = gl.useProgram;
const uiName = /^(?:_TextureSampleAdd|_UIMaskSoftness[XY]|_FaceDilate|_WeightNormal|_MaskSoftness[XY])$/;

function isHudProgram(context, program) {
  if (programs.has(program)) return programs.get(program);
  const count = context.getProgramParameter(program, context.ACTIVE_UNIFORMS);
  let hud = false;
  for (let i = 0; i < count; i++) {
    if (uiName.test(context.getActiveUniform(program, i)?.name || '')) {
      hud = true;
      break;
    }
  }
  programs.set(program, hud);
  return hud;
}

gl.useProgram = function (program) {
  const result = nativeUseProgram.apply(this, arguments);
  if (this.canvas.id === 'unity-canvas') contexts.set(this, program);
  return result;
};

for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
  const draw = gl[name];
  if (typeof draw !== 'function') continue;
  gl[name] = function () {
    if (hidden && this.canvas.id === 'unity-canvas') {
      const program = contexts.get(this);
      if (program && isHudProgram(this, program)) {
        hiddenDraws++;
        return;
      }
    }
    return draw.apply(this, arguments);
  };
}
