// ==SunnyMod==
// @id           discord
// @name         Discord presence
// @version      1.0.0
// @apiVersion   1
// @description  Shows missions done and coins on your Discord profile. Turn off with --no-rpc.
// ==/SunnyMod==

// The app owns the Discord connection; this mod only says what to show.
if (api.flags.has('no-rpc')) return;

const startedAt = Date.now();
const update = () => {
  let state = 'Exploring Sunny Bay';
  try {
    const save = JSON.parse(JSON.parse(api.save.raw()).sunnybay_save_v1);
    state = `${save.done.length} missions done · ${save.coins} coins`;
  } catch {}
  api.presence.set({ details: 'Sunny Bay Heroes', state, startTimestamp: startedAt, largeImageKey: 'icon' });
};
setTimeout(update, 5000);
setInterval(update, 20000);
