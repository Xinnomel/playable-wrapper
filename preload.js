// The only bridge between the game page (and its mods) and the app. A fixed list of messages, nothing else.
const { contextBridge, ipcRenderer } = require('electron');

const SEND = new Set(['storage:set', 'keys:config', 'keys:save', 'session:set', 'game:reset', 'game:quit', 'presence:set', 'mods:config', 'race:packet']);
const INVOKE = new Set(['mods:folder', 'mods:catalog', 'shaderpacks:folder', 'speedrun:export', 'speedrun:replays', 'race:copy-code', 'race:transport']);
let keyCallback = null;
let raceCallback = null;

ipcRenderer.on('host:key', (_event, key) => { if (keyCallback) { try { keyCallback(key); } catch {} } });

ipcRenderer.on('host:race', (_event, packet) => { if (raceCallback) { try { raceCallback(packet); } catch {} } });

contextBridge.exposeInMainWorld('__host', {
  send: (channel, data) => { if (SEND.has(channel)) ipcRenderer.send(channel, data); },
  invoke: (channel, ...args) => { if (INVOKE.has(channel)) return ipcRenderer.invoke(channel, ...args); },
  onRace: (callback) => { raceCallback = callback; },
  onKey: (callback) => { keyCallback = callback; },
});
