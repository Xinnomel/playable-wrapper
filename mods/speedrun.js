// ==SunnyMod==
// @id           speedrun
// @name         Speedrun timer
// @version      1.0.0
// @apiVersion   1
// @description  Timer that starts on your first input, a split for every mission, stops at 21/21. Run with --speedrun.
// @flag         --speedrun: --no-save, --no-music, --commands
// ==/SunnyMod==

// Speedrun timer + splits. Needs --speedrun (which also switches on --no-save, --no-music and --commands).
//   first input starts the timer, every new mission in the save is a split, 21/21 stops it.
//   keys (rebind with /keybind): timer F6 = back to waiting, pause F7, hide F8. (F9 = full reset is built in.)
if (!api.flags.has('speedrun')) return;

if (api.session.get('practice')) return;        // practice mode hides the timer until a full reset

const TOTAL = 21;                               // missions needed to finish the game
const DELTA_MS = 4000;                          // how long a split's delta stays on screen
let PB = api.storage.get('pb', null);           // personal best { total, splits, date } or null

let state = 'idle';                             // idle -> running -> done
let start = 0, pausedAt = null, endMs = 0;
let splits = [];
const seen = new Set();
let box = null, el = null, dl = null, hideT = null;

const pad = (n, w) => String(n).padStart(w, '0');
const fmt = (ms) => {
  const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60;
  const s = Math.floor(ms / 1000) % 60, f = Math.floor(ms % 1000);
  return (h ? h + ':' + pad(m, 2) : m) + ':' + pad(s, 2) + '.' + pad(f, 3);
};
const fmtDelta = (d) => {
  const a = Math.abs(d), sign = d < 0 ? '-' : '+';
  if (a < 60000) return sign + Math.floor(a / 1000) + '.' + pad(Math.floor(a % 1000), 3);
  return sign + fmt(a);
};
const elapsed = () => state === 'idle' ? 0
  : state === 'done' ? endMs
  : (pausedAt ?? Date.now()) - start;

api.onReady(() => {
  box = document.createElement('div');
  box.style.cssText = 'position:fixed;top:8px;left:8px;z-index:2147483647;display:flex;' +
    'gap:6px;pointer-events:none;font:600 22px/1.2 ui-monospace,Menlo,Consolas,monospace;';
  const chip = 'padding:4px 10px;background:rgba(0,0,0,.55);border-radius:6px;';
  el = document.createElement('div');
  dl = document.createElement('div');
  el.style.cssText = chip + 'color:#fff;';
  dl.style.cssText = chip + 'display:none;';
  box.appendChild(el);
  box.appendChild(dl);
  document.body.appendChild(box);
  setInterval(() => {
    el.textContent = fmt(elapsed());
    el.style.color = state === 'done' ? '#7CFC8A' : '#fff';
  }, 50);
  el.textContent = fmt(0);
});

const showDelta = (d) => {
  if (!dl) return;
  clearTimeout(hideT);
  dl.textContent = fmtDelta(d);
  dl.style.color = d > 0 ? '#ff5555' : '#4ade80';     // red = behind, green = ahead
  dl.style.display = '';
  hideT = setTimeout(() => { dl.style.display = 'none'; }, DELTA_MS);
};

const finish = (ms) => {
  state = 'done';
  endMs = ms;
  clearTimeout(hideT);                                 // the final result stays up until you reset
  if (!PB || ms < PB.total) {                          // new personal best (or the first run)
    if (dl) {
      dl.textContent = (dl.textContent + ' PB!').trim();
      dl.style.color = '#facc15';
      dl.style.display = '';
    }
    PB = { total: ms, splits: splits.slice(), date: new Date().toISOString() };
    api.storage.set('pb', PB);
  }
};

// Every save write: each newly completed mission is a split
api.events.on('save', (raw) => {
  if (state !== 'running') return;
  let done;
  try { done = JSON.parse(JSON.parse(raw).sunnybay_save_v1).done; } catch (e) { return; }
  if (!Array.isArray(done)) return;
  for (const id of done) {
    if (seen.has(id)) continue;
    seen.add(id);
    const ms = elapsed();
    splits.push({ id: id, ms: ms });
    const ref = PB && PB.splits && PB.splits[splits.length - 1];
    if (ref) showDelta(ms - ref.ms);
    if (seen.size >= TOTAL) { finish(ms); break; }
  }
});

const begin = () => {
  if (state === 'idle') { state = 'running'; start = Date.now(); pausedAt = null; }
};
// Keys that should not count as the first input: modifiers and our own control keys
const MODS = ['AltLeft', 'AltRight', 'ShiftLeft', 'ShiftRight',
  'ControlLeft', 'ControlRight', 'MetaLeft', 'MetaRight', 'CapsLock'];
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (!MODS.includes(e.code) && !api.keys.codes().includes(e.code)) begin();
}, true);
window.addEventListener('mousedown', begin, true);

api.keys.register('timer', 'F6', {
  onDown(e) {
    if (e.repeat) return;
    state = 'idle'; pausedAt = null; splits = []; seen.clear();
    clearTimeout(hideT);
    if (dl) dl.style.display = 'none';
  },
});
api.keys.register('pause', 'F7', {
  onDown(e) {
    if (e.repeat || state !== 'running') return;
    if (pausedAt) { start += Date.now() - pausedAt; pausedAt = null; }
    else pausedAt = Date.now();
  },
});
api.keys.register('hide', 'F8', {
  onDown(e) {
    if (e.repeat || !box) return;
    box.style.display = box.style.display === 'none' ? 'flex' : 'none';
  },
});
