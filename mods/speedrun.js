// ==SunnyMod==
// @id           speedrun
// @name         Speedrun
// @version      1.4.0
// @apiVersion   1
// @raceApi      1
// @description  Timer, split summaries, personal bests, and mission practice.
// @flag         --speedrun: --no-save, --no-music, --commands
// ==/SunnyMod==

// Speedrun timer + splits. Needs --speedrun (which also switches on --no-save, --no-music and --commands).
//   first input starts the timer, every new mission in the save is a split, 21/21 stops it.
//   keys (rebind with /keybind): timer F6 = back to waiting, pause F7, hide F8. (F9 = full reset is built in.)
// /mission N [gear|all]: restart the game with missions 1..N-1 done.
//   gear = what those missions would have unlocked, all = everything.
// Only works in a throwaway session (--no-save, which --speedrun switches on), so a real save is never touched.
const inMultiplayerRace = Boolean(api.session.get('multiplayer-race'));
const MISSION_NAMES = [
  'Start Your Engines', 'Two Wheels', 'Into The Blue', 'Bonk School', 'The Wheel Thief',
  'School Run', 'Splash Patrol', 'Ice Cream Dash', 'Rooftop Airlift', 'Turbo Tess',
  'Market Run', 'Clank at the Docks', 'Harbour Patrol', 'Beach Taxi', 'Chopper Chaz',
  'Waffles on the Roof', 'Storm Watch', 'The Stakeout', 'Scrapyard Raid', 'Baron Rust',
  'The Grand Race',
];
const MISSIONS = MISSION_NAMES.length;
const missionName = (id) => MISSION_NAMES[Number(id.slice(1)) - 1] ?? id;
const GEAR_KEYS = ['hasBat', 'hasBlaster', 'hasScooter', 'hasCar', 'hasSportsCar', 'hasHeli', 'hasBoat'];
// What each mission hands out when you finish it (from playing the game)
const UNLOCKS = { 1: 'hasCar', 2: 'hasScooter', 3: 'hasHeli', 4: 'hasBat', 7: 'hasBlaster', 12: 'hasSportsCar' };
// Unlocks stored as a number in the save (1 = owned), not true/false
const COUNTER_UNLOCKS = { 2: 'turbo' };

// Takes the session's current save (or nothing) and marks missions 1..n-1 as done
const buildSave = (raw, n, gear, all) => {
  let outer, inner;
  try { outer = JSON.parse(raw); inner = JSON.parse(outer.sunnybay_save_v1); } catch { outer = {}; inner = { version: 1 }; }
  if (!outer || typeof outer !== 'object') outer = {};
  if (!inner || typeof inner !== 'object') inner = { version: 1 };
  inner.done = Array.from({ length: n - 1 }, (_, i) => 'm' + String(i + 1).padStart(2, '0'));
  if (all) {                                                                    // everything, boat included
    for (const k of GEAR_KEYS) inner[k] = true;
    for (const k of Object.values(COUNTER_UNLOCKS)) inner[k] = Math.max(1, Number(inner[k]) || 0);
  } else if (gear) {                                                            // only what missions 1..n-1 gave you
    for (const [m, k] of Object.entries(UNLOCKS)) inner[k] = Number(m) < n;
    for (const [m, k] of Object.entries(COUNTER_UNLOCKS)) {
      inner[k] = Number(m) < n ? Math.max(1, Number(inner[k]) || 0) : 0;        // never lowers one you already have
    }
  }
  outer.sunnybay_save_v1 = JSON.stringify(inner);
  return JSON.stringify(outer);
};

api.commands.register('mission', (args) => {
  if (inMultiplayerRace) return { error: 'Practice is unavailable in a speedrun room.' };
  if (!api.flags.has('no-save')) return { error: 'practice needs --no-save (or --speedrun)' };
  const n = /^\d+$/.test(args[0] || '') ? parseInt(args[0], 10) : NaN;
  if (!(n >= 1 && n <= MISSIONS)) return { error: 'usage: /mission 1-' + MISSIONS + ' [gear|all]' };
  const opts = args.slice(1).map((s) => s.toLowerCase());
  if (opts.includes('live')) return { error: "'live' was removed: the game doesn't re-read the save" };
  const save = buildSave(api.game.getSaveRaw(), n, opts.includes('gear'), opts.includes('all'));
  api.session.set('practice', true);              // other mods (the timer) stay hidden until a full reset
  api.session.set('practiceMsg', 'practice: mission ' + n + ' (F9 resets)');
  api.game.reset({ seed: save });
}, 'restart at a mission: /mission 3 [gear|all]');

if (api.session.get('practice')) {
  api.onReady(() => {                             // the blue label, where the timer normally is
    const p = document.createElement('div');
    p.id = '__practice';
    p.style.cssText = 'position:fixed;top:8px;left:8px;z-index:2147483647;padding:4px 10px;' +
      'font:600 22px/1.2 ui-monospace,Menlo,Consolas,monospace;color:#60a5fa;' +
      'background:rgba(0,0,0,.55);border-radius:6px;pointer-events:none;';
    p.textContent = 'Practice';
    document.body.appendChild(p);
  });
  window.addEventListener('load', () => {
    const msg = api.session.get('practiceMsg');
    if (msg) { api.ui.message(msg, 'ok'); api.session.set('practiceMsg', null); }
  });
}

if (!api.flags.has('speedrun') || api.session.get('practice')) return;

const DELTA_MS = 4000;                          // how long a split's delta stays on screen
let PB = api.storage.get('pb', null);           // personal best { total, splits, date } or null
let lastRun = api.storage.get('lastRun', null);
const oldSignNote = 'Positive time saved means faster than the previous PB.';
const signNote = 'Negative means faster than the previous PB. Positive means slower.';

if (typeof lastRun?.summary === 'string') {
  // Upgrade stored reports so re-exporting uses mission names and the timer's signs.
  const oldSigns = lastRun.summary.includes(oldSignNote);
  const totalPrefix = 'Total time saved vs previous PB: ';
  const flip = (value) => /^[+-]/.test(value) && value !== '+0.000'
    ? (value[0] === '+' ? '-' : '+') + value.slice(1) : value;
  const summary = lastRun.summary.split('\n').filter((line, index, lines) =>
    line !== oldSignNote && line !== signNote &&
    (line !== '' || (lines[index - 1] !== oldSignNote && lines[index - 1] !== signNote)),
  ).map((line) => {
    if (oldSigns && line.startsWith(totalPrefix)) return totalPrefix + flip(line.slice(totalPrefix.length));
    if (!/^m\d{2} \| /.test(line)) return line;
    const columns = line.split(' | ');
    if (columns.length !== 6) return line;
    columns[0] = missionName(columns[0]);
    if (oldSigns) {
      columns[3] = flip(columns[3]);
      columns[4] = flip(columns[4]);
    }
    return columns.join(' | ');
  }).join('\n');
  if (summary !== lastRun.summary) {
    lastRun = { ...lastRun, summary };
    api.storage.set('lastRun', lastRun);
  }
}
const bestSegments = { ...api.storage.get('bestSegments', {}) };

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
const segmentTimes = (runSplits = []) => new Map(runSplits.map(({ id, ms }, i) =>
  [id, ms - (runSplits[i - 1]?.ms ?? 0)]));

const updateBestSegments = (runSplits) => {
  for (const [id, ms] of segmentTimes(runSplits)) {
    if (Number.isFinite(ms) && ms >= 0 && (!Number.isFinite(bestSegments[id]) || ms < bestSegments[id])) {
      bestSegments[id] = ms;
    }
  }
};
updateBestSegments(PB?.splits);

const summarize = ({ date, total, splits: runSplits }, previousPB) => {
  const previousSplits = new Map((previousPB?.splits ?? []).map(({ id, ms }) => [id, ms]));
  const previousSegments = segmentTimes(previousPB?.splits);
  const segments = segmentTimes(runSplits);
  const saved = (reference, actual) => Number.isFinite(reference) ? fmtDelta(actual - reference) : '—';
  const sumOfBest = Array.from({ length: MISSIONS }, (_, i) => bestSegments['m' + pad(i + 1, 2)]);
  return [
    'Sunny Bay Heroes — Speedrun summary',
    'Finished: ' + date,
    'Total time: ' + fmt(total),
    'Previous PB: ' + (previousPB ? fmt(previousPB.total) : 'First recorded run'),
    'Total time saved vs previous PB: ' + saved(previousPB?.total, total),
    'Sum of best: ' + (sumOfBest.every(Number.isFinite)
      ? fmt(sumOfBest.reduce((sum, ms) => sum + ms, 0)) : 'Unavailable'),
    '',
    'Mission | Split time | Segment time | Segment saved | Cumulative saved | Best segment',
    ...runSplits.map(({ id, ms }) => [
      missionName(id), fmt(ms), fmt(segments.get(id)), saved(previousSegments.get(id), segments.get(id)),
      saved(previousSplits.get(id), ms), fmt(bestSegments[id]),
    ].join(' | ')),
    '',
  ].join('\n');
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
  emitSplit();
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
  api.events.emit('speedrun:finish', { totalMs: ms });
  clearTimeout(hideT);                                 // the final result stays up until you reset
  const run = { total: ms, splits: splits.slice(), date: new Date().toISOString() };
  updateBestSegments(run.splits);
  const summary = summarize(run, PB);
  lastRun = { date: run.date, summary };
  api.storage.set('lastRun', lastRun);
  api.storage.set('bestSegments', bestSegments);
  if (!PB || ms < PB.total) {                          // new personal best (or the first run)
    if (dl) {
      dl.textContent = (dl.textContent + ' PB!').trim();
      dl.style.color = '#facc15';
      dl.style.display = '';
    }
    PB = run;
    api.storage.set('pb', PB);
  }
};

function emitSplit(id = 'm01', delta = null, splitMs = null) {
  const nextMission = MISSION_NAMES.find((_, i) => !seen.has('m' + pad(i + 1, 2)));
  api.events.emit('speedrun:split', {
    mission: missionName(id),
    delta: delta === null ? null : fmtDelta(delta),
    currentMission: nextMission || 'Finished',
    splitMs,
    finished: !nextMission,
  });
}

// Every save write: each newly completed mission is a split
api.events.on('save', (raw) => {
  if (state !== 'running') return;
  let done;
  try { done = JSON.parse(JSON.parse(raw).sunnybay_save_v1).done; } catch (e) { return; }
  if (!Array.isArray(done)) return;
  for (const id of done) {
    if (!/^m(?:0[1-9]|1[0-9]|2[01])$/.test(id) || seen.has(id)) continue;
    seen.add(id);
    const ms = elapsed();
    splits.push({ id: id, ms: ms });
    const ref = PB?.splits?.find((split) => split.id === id);
    const delta = Number.isFinite(ref?.ms) ? ms - ref.ms : null;
    if (delta !== null) showDelta(delta);
    emitSplit(id, delta, ms);
    if (seen.size >= MISSIONS) { finish(ms); break; }
  }
});

const begin = () => {
  if (state !== 'idle' || (inMultiplayerRace && !api.session.get('multiplayer-race-ready'))) return;
  state = 'running';
  start = Date.now();
  pausedAt = null;
  api.events.emit('speedrun:start', { elapsed, paused: () => pausedAt !== null });
};
// Fullscreen, modifiers, and mod keybinds leave the timer idle.
const NON_START_KEYS = ['AltLeft', 'AltRight', 'ShiftLeft', 'ShiftRight',
  'ControlLeft', 'ControlRight', 'MetaLeft', 'MetaRight', 'CapsLock', 'F11'];
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (!NON_START_KEYS.includes(e.code) && !api.keys.codes().includes(e.code)) begin();
}, true);
window.addEventListener('mousedown', begin, true);

api.keys.register('timer', 'F6', {
  onDown(e) {
    if (e.repeat) return;
    if (inMultiplayerRace) return api.ui.message('Use F9 to request a race restart.', 'error');
    state = 'idle'; pausedAt = null; splits = []; seen.clear();
    api.events.emit('speedrun:reset');
    clearTimeout(hideT);
    if (dl) dl.style.display = 'none';
    emitSplit();
  },
});
api.keys.register('pause', 'F7', {
  onDown(e) {
    if (e.repeat || state !== 'running') return;
    if (inMultiplayerRace) return api.ui.message('The timer keeps running in a speedrun room.', 'error');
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

let exporting = false;
api.keys.register('export', 'F10', {
  swallow: true,
  async onDown(e) {
    if (e.repeat || exporting) return;
    if (!lastRun) return api.ui.message('Finish a run before exporting.', 'error');
    exporting = true;
    try {
      const result = await api.exportRun(lastRun);
      if (result?.error) api.ui.message(result.error, 'error');
      else if (result?.saved) api.ui.message('Run summary saved.', 'ok');
    } catch (err) {
      api.ui.message('Could not export run summary.', 'error');
    } finally {
      exporting = false;
    }
  },
});
