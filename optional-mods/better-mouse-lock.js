// ==SunnyMod==
// @id           better-mouse-lock
// @name         Better Mouse Lock
// @version      0.2.0
// @apiVersion   1
// @dependencies unity-hook-api
// @description  Locks the mouse during gameplay and releases it for menus and the map.
// ==/SunnyMod==

let hooks;
let playing = false;
let pending = false;
let owned = false;
let requestTimer;
api.events.emit('unity-hook-api:request', (service) => { hooks = service; });

const gameCanvas = () => document.querySelector('#unity-canvas');
const focused = () => document.hasFocus() && !document.hidden;

function finishRequest() {
  pending = false;
  clearTimeout(requestTimer);
}

function release(onlyOwned = false) {
  const canvas = gameCanvas();
  if (canvas && document.pointerLockElement === canvas && (!onlyOwned || owned)) {
    document.exitPointerLock?.();
  }
}

function requestLock() {
  const canvas = gameCanvas();
  if (!playing || !focused() || pending || document.pointerLockElement ||
      !canvas?.requestPointerLock) return;
  pending = true;
  requestTimer = setTimeout(finishRequest, 1000);
  try {
    const result = canvas.requestPointerLock();
    result?.catch(finishRequest);
  } catch {
    finishRequest();
  }
}

function sync() {
  if (!hooks?.readGameUiState) return;
  const game = hooks.readGameUiState();
  const dialogOpen = Boolean(document.querySelector('dialog[open]'));
  const commandOpen = api.ui.isCapturing?.() === true;
  const next = game?.state === 'playing' && !game.mapOpen && !dialogOpen && !commandOpen && focused();
  const resumed = next && !playing;
  playing = next;
  if (!playing) release();
  else if (resumed) requestLock();
}

function onGesture(event) {
  if (event.code === 'Escape' || event.repeat) return;
  if (event.type === 'mousedown' && (event.button !== 0 || event.target !== gameCanvas())) return;
  setTimeout(() => {
    if (event.defaultPrevented) return;
    sync();
    requestLock();
  }, 0);
}

document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === gameCanvas() && gameCanvas()) {
    if (pending) owned = true;
    if (!playing) release(true);
  } else {
    owned = false;
  }
  finishRequest();
});
document.addEventListener('pointerlockerror', finishRequest);
document.addEventListener('visibilitychange', sync);
window.addEventListener('blur', () => {
  playing = false;
  release();
});
window.addEventListener('focus', sync);
window.addEventListener('mousedown', onGesture, true);
window.addEventListener('keydown', onGesture, true);
setInterval(sync, 75);
