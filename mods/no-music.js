// ==SunnyMod==
// @id           no-music
// @name         No music
// @version      1.0.0
// @apiVersion   1
// @description  With --no-music, the game starts with music off (effects stay on). Your own setting is put back when it saves.
// ==/SunnyMod==

// Needs the --no-music flag (--speedrun turns it on). New saves start with music off;
// an existing save has music off for this session only, and your own setting is restored when the game saves.
if (!api.flags.has('no-music')) return;

let origMusic = true;

// Save format: { "sunnybay_save_v1": "<json string>" }
const edit = (raw, fn) => {
  try {
    const outer = JSON.parse(raw);
    const inner = JSON.parse(outer.sunnybay_save_v1);
    fn(inner);
    outer.sunnybay_save_v1 = JSON.stringify(inner);
    return JSON.stringify(outer);
  } catch (e) {
    return raw;                                   // empty or unexpected format: leave untouched
  }
};

api.save.onLoad((d) => {
  if (!d) {                                       // brand new save: hand the game one with music off
    origMusic = false;
    return JSON.stringify({ sunnybay_save_v1: JSON.stringify({ version: 1, musicOn: false }) });
  }
  return edit(d, (s) => { origMusic = s.musicOn; s.musicOn = false; });
});
api.save.onSave((d) => edit(d, (s) => { s.musicOn = origMusic; }));
