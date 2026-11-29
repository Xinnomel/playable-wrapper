// ==SunnyMod==
// @id           discord
// @name         Discord presence
// @version      1.1.0
// @apiVersion   1
// @description  Shows the latest speedrun split or your mission count and coins on Discord. Turn off with --no-rpc.
// ==/SunnyMod==

// The app owns the Discord connection; this mod only says what to show.
if (api.flags.has('no-rpc')) return;

const startedAt = Date.now();
let speedrunSplit;
api.events.on('speedrun:split', (split) => {
  speedrunSplit = split;
  update();
});
const update = () => {
  if (speedrunSplit) {
    const { mission, delta } = speedrunSplit;
    const state = delta === null ? mission : mission + ' · ' + delta;
    api.presence.set({ details: 'Speedrunning', state, largeImageKey: 'icon' });
    return;
  }
  let state = 'Exploring Sunny Bay';
  try {
    const save = JSON.parse(JSON.parse(api.save.raw()).sunnybay_save_v1);
    state = `${save.done.length} missions done · ${save.coins} coins`;
  } catch {}
  api.presence.set({ details: 'Sunny Bay Heroes', state, startTimestamp: startedAt, largeImageKey: 'icon' });
};
setTimeout(update, 5000);
setInterval(update, 20000);
