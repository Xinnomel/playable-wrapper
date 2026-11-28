// ==SunnyMod==
// @id           practice
// @name         Practice mode
// @version      1.0.0
// @apiVersion   1
// @description  /mission N [gear|all] reloads the game at mission N. Shows a blue Practice label until you do a full reset.
// ==/SunnyMod==

// /mission N [gear|all]: restart the game with missions 1..N-1 done.
//   gear = what those missions would have unlocked, all = everything.
// Only works in a throwaway session (--no-save, which --speedrun switches on), so a real save is never touched.
const MISSIONS = 21;                              // missions in the game (m01..m21)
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
