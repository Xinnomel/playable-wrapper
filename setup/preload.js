const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('setup', {
  install: (method, value) => ipcRenderer.invoke('setup:install', method, value),
  onProgress: (callback) => { ipcRenderer.on('setup:progress', (_event, message) => callback(message)); },
});
