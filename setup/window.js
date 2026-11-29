const { BrowserWindow, dialog, ipcMain } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { installGame } = require('./install');

function openGameSetup(destination) {
  const page = path.join(__dirname, 'index.html');
  const pageUrl = pathToFileURL(page).href;
  const controller = new AbortController();
  const window = new BrowserWindow({
    width: 620, height: 435, minWidth: 440, minHeight: 370, autoHideMenuBar: true,
    title: 'Set up Sunny Bay Heroes',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), sandbox: true, contextIsolation: true },
  });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event) => event.preventDefault());
  let busy = false;
  let complete = false;

  return new Promise((resolve) => {
    ipcMain.handle('setup:install', async (event, method, value) => {
      if (event.sender !== window.webContents || event.senderFrame?.url !== pageUrl || busy || complete) {
        return { error: 'Setup is unavailable.' };
      }
      busy = true;
      try {
        let options;
        if (method === 'folder') {
          const { canceled, filePaths } = await dialog.showOpenDialog(window, {
            title: 'Select the folder containing the game’s index.html',
            properties: ['openDirectory'],
          });
          if (canceled) return {};
          options = { source: filePaths[0] };
        } else if (method === 'download' && typeof value === 'string') {
          options = { url: value.trim() };
        } else {
          return { error: 'Choose a game folder or enter its direct HTTPS link.' };
        }
        await installGame(destination, {
          ...options,
          signal: controller.signal,
          log: (message) => {
            if (!window.isDestroyed()) window.webContents.send('setup:progress', message);
          },
        });
        complete = true;
        resolve(window);
        return { installed: true };
      } catch (err) {
        return { error: err instanceof TypeError ? 'Enter a valid direct HTTPS link to index.html.' : err.message };
      } finally {
        busy = false;
      }
    });
    window.once('closed', () => {
      controller.abort();
      ipcMain.removeHandler('setup:install');
      resolve(null);
    });
    window.loadFile(page).catch((err) => {
      if (window.isDestroyed()) return;
      dialog.showErrorBox('Could not open game setup', err.message);
      window.close();
    });
  });
}

module.exports = { openGameSetup };
