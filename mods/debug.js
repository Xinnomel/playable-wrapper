// ==SunnyMod==
// @id           debug
// @name         Debug overlay
// @version      1.0.1
// @apiVersion   1
// @description  F3 toggles a read-only overlay with live diagnostics and saved game stats.
// ==/SunnyMod==

let panel;
let details;
let frameRequest;
let sampleStart;
let frames = 0;
let save;
let observedAt;

function readSave(raw) {
  try {
    const data = JSON.parse(JSON.parse(raw)?.sunnybay_save_v1);
    save = data && typeof data === 'object' && !Array.isArray(data) ? data : null;
  } catch {
    save = null;
  }
}

function count(value) {
  return Number.isFinite(value) ? value.toLocaleString() : '—';
}

function draw(fps) {
  let loaded;
  api.events.emit('unity-hook-api:request', (hooks) => { loaded = hooks?.readLoadedCounts?.(); });
  const canvas = document.querySelector('canvas');
  const bridge = window.PlatformBridge;
  const practice = api.session.get('practice');
  const missions = Array.isArray(save?.done)
    ? new Set(save.done.filter((id) => typeof id === 'string' && /^m(?:0[1-9]|1[0-9]|2[01])$/.test(id))).size
    : '—';
  const saveLabel = observedAt === undefined ? 'loaded snapshot'
    : 'write observed ' + Math.floor((performance.now() - observedAt) / 1000) + 's ago';
  const gameVersion = window.unityInstance?.Module?.productVersion || api.versions.game;
  details.textContent = [
    'Game version ' + (gameVersion || 'Unavailable'),
    'Frame rate   ' + (fps === undefined ? 'Sampling…' : Math.round(fps) + ' FPS'),
    'Render size  ' + (canvas ? canvas.width + ' × ' + canvas.height : '—'),
    'Unity        ' + (window.unityInstance ? 'Ready' : 'Loading'),
    'Loaded objects   ' + count(loaded?.objects),
    'Loaded traffic   ' + count(loaded?.traffic),
    'Loaded vehicles  ' + count(loaded?.vehicles),
    'Host pause   ' + (typeof bridge?.hostPaused === 'function' ? (bridge.hostPaused() ? 'Yes' : 'No') : '—'),
    'Session      ' + (practice ? 'Practice' : api.flags.has('speedrun') ? 'Speedrun' : api.flags.has('no-save') ? 'No-save' : 'Normal'),
    '',
    save ? 'Save data · ' + saveLabel : 'Save data · Waiting for a snapshot',
    'Missions     ' + missions + ' / 21',
    'Coins        ' + count(save?.coins) + '  |  Goons caught  ' + count(save?.goonsCaught),
    'Stunts       ' + count(save?.stuntCount) + '  |  Near misses   ' + count(save?.nearMisses),
    'Best jump    ' + count(save?.bestJump) + '  |  Driven        ' + count(save?.distanceDriven),
  ].join('\n');
}

function sample(timestamp) {
  sampleStart ??= timestamp;
  const interval = timestamp - sampleStart;
  if (interval >= 500) {
    draw(frames * 1000 / interval);
    sampleStart = timestamp;
    frames = 0;
  }
  frames++;
  frameRequest = requestAnimationFrame(sample);
}

api.events.on('save', (raw) => {
  readSave(raw);
  observedAt = performance.now();
});

function toggle() {
  if (!panel) return;
  panel.hidden = !panel.hidden;
  if (panel.hidden) {
    cancelAnimationFrame(frameRequest);
    return;
  }
  readSave(api.game.getSaveRaw());
  sampleStart = undefined;
  frames = 0;
  draw();
  frameRequest = requestAnimationFrame(sample);
}

api.onReady(() => {
  panel = document.createElement('div');
  panel.hidden = true;
  panel.style.cssText = 'position:fixed;top:44px;left:8px;z-index:2147483647;' +
    'max-width:calc(100vw - 16px);pointer-events:none;';
  const chip = 'padding:4px 10px;color:#fff;background:rgba(0,0,0,.55);border-radius:6px;' +
    'white-space:pre-wrap;overflow-wrap:anywhere;';
  const font = 'px/1.2 ui-monospace,Menlo,Consolas,monospace;';
  const heading = document.createElement('div');
  heading.style.cssText = chip + 'font:600 22' + font;
  heading.textContent = 'SBH Electron Wrapper ' + api.versions.wrapper;
  details = document.createElement('pre');
  details.style.cssText = chip + 'margin:6px 0 0;font:600 18' + font;
  panel.appendChild(heading);
  panel.appendChild(details);
  document.body.appendChild(panel);
});

api.keys.register('debug', 'F3', {
  swallow: true,
  onDown(e) {
    if (!e.repeat) toggle();
  },
});
api.commands.register('debug', () => toggle(), 'toggle the debug overlay');
