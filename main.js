const { app, BrowserWindow, protocol, session, Menu, ipcMain, dialog, shell, clipboard } = require('electron');
const { Client: RPCClient } = require('@xhayper/discord-rpc');
const fs = require('fs');
const path = require('path');
const { missingGameFiles } = require('./setup/install');
const { openGameSetup } = require('./setup/window');
const { scanMods, installStarterMods, orderMods, expandFlags, modScript } = require('./modhost');

const { createModCatalog } = require('./mod-catalog');

const DISCORD_CLIENT_ID = '1575119186454118460';

// Portable Windows build: keep saves next to the exe (harmless elsewhere)
if (process.env.PORTABLE_EXECUTABLE_DIR) {
  app.setPath('userData', path.join(process.env.PORTABLE_EXECUTABLE_DIR, 'SaveData'));
}

const SHIM = fs.readFileSync(path.join(__dirname, 'ytgame-shim.js'), 'utf8');
const LOADER = fs.readFileSync(path.join(__dirname, 'modloader.js'), 'utf8');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg',
  '.wav': 'audio/wav', '.mp4': 'video/mp4', '.webm': 'video/webm', '.ttf': 'font/ttf',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.data': 'application/octet-stream',
};

protocol.registerSchemesAsPrivileged([
  { scheme: 'game', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
]);

// ---- small file helpers (everything lives in the app's data folder) ----------
const userFile = (name) => path.join(app.getPath('userData'), name);
const readJson = (file, fallback) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; } };
const writeJson = (file, data) => {
  try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(data, null, 2)); } catch {}
};
const forHtml = (value) => JSON.stringify(value).replace(/</g, '\\u003c');   // safe to put inside a <script>
const isPlainKey = (k) => typeof k === 'string' && k !== '__proto__';

function checkForWindowsUpdate(flags) {
  if (!app.isPackaged || process.platform !== 'win32' || flags.has('speedrun') || flags.has('no-update')) return;
  if (!process.env.GH_TOKEN && !process.env.GITHUB_TOKEN) return;

  const { autoUpdater } = require('electron-updater');
  autoUpdater.on('error', (error) => console.warn('Windows update failed:', error.message));
  void autoUpdater.checkForUpdates().then((result) => result?.downloadPromise).catch(() => {
    // electron-updater reports check and download failures through the error event.
  });
}

app.whenReady().then(async () => {
  // ---- mods and launch flags --------------------------------------------------
  const argvFlags = process.argv.filter((a) => a.startsWith('--')).map((a) => a.slice(2));
  const modsConfig = readJson(userFile('mods-config.json'), {});
  const disabledMods = Array.isArray(modsConfig.disabled) ? modsConfig.disabled : [];
  const modsDir = userFile('mods');
  const noMods = argvFlags.includes('no-mods');
  if (!noMods) {
    const starters = app.isPackaged ? path.join(process.resourcesPath, 'starter-mods') : path.join(__dirname, 'mods');
    try {
      installStarterMods(starters, modsDir, userFile('starter-mods-installed'));
    } catch (err) {
      console.warn('Could not install starter mods:', err.message);
    }
  }
  const allMods = noMods ? [] : scanMods([modsDir], disabledMods);
  const hasShaderLoader = allMods.some((mod) => mod.id === 'shader-loader' && mod.enabled);
  const legacySunset = allMods.find((mod) => mod.id === 'sunset' && mod.enabled);
  if (hasShaderLoader && legacySunset) {
    legacySunset.enabled = false;
    legacySunset.reason = 'replaced by shader-loader';
  }
  const modOrder = orderMods(allMods);
  const activeModIds = new Set(modOrder.map((mod) => mod.id));
  const modCatalog = createModCatalog({ modsDir });
  const developmentHostDir = app.isPackaged ? null : path.join(__dirname, 'optional-mods', 'host');
  const installedHostDir = path.join(modsDir, 'host');
  // Only these wrapper services may load an independently installed host helper.
  function loadOptionalHost(id, filename, exportName) {
    if (!activeModIds.has(id)) return null;
    for (const directory of [installedHostDir, developmentHostDir]) {
      if (!directory) continue;
      const file = path.join(directory, filename);
      if (!fs.existsSync(file)) continue;
      try {
        const service = require(file)[exportName];
        if (typeof service !== 'function') throw new Error('Missing export ' + exportName);
        return service;
      } catch (error) {
        console.warn('Could not load ' + file + ':', error.message);
      }
    }
    return null;
  }

  const shaderpacksDir = userFile('shaderpacks');
  const loadShaderpacks = loadOptionalHost('shader-loader', 'shaderpack-store.js', 'loadShaderpacks');
  const shaderpacks = loadShaderpacks
    ? await Promise.resolve().then(() => loadShaderpacks(shaderpacksDir, require('unzipper').Open))
      .catch((error) => ({ packs: [], errors: [error.message] }))
    : null;
  const isCoop = argvFlags.includes('coop');
  const startupFlags = isCoop
    ? argvFlags.filter((flag) => !['speedrun', 'record', 'play-best'].includes(flag)).concat('no-save', 'commands')
    : argvFlags;
  const flags = expandFlags(startupFlags, modOrder);       // mods can switch on other flags (--speedrun does)
  const launchFlags = [...flags];
  const NO_RPC = flags.has('no-rpc');

  const userGameDir = userFile('game');
  const gameDirs = app.isPackaged ? [userGameDir] : [userGameDir, path.join(__dirname, 'game')];
  let gameDir = gameDirs.find((dir) => missingGameFiles(dir).length === 0);
  let setupWindow;
  if (!gameDir) {
    setupWindow = await openGameSetup(userGameDir);
    if (!setupWindow || setupWindow.isDestroyed()) return;
    gameDir = userGameDir;
  }

  checkForWindowsUpdate(flags);

  // ---- state that lives in the app, not in the game page -----------------------
  const modStorage = {};
  for (const m of modOrder) {
    modStorage[m.id] = readJson(userFile('mods-data/' + m.id + '.json'), {});
    if (m.id === 'speedrun' && !('pb' in modStorage[m.id])) {        // one-time import of the old PB file
      const legacy = readJson(userFile('speedrun-pb.json'), null);
      if (legacy) modStorage[m.id].pb = legacy;
    }
  }
  let keybinds = {};
  for (const [a, c] of Object.entries(readJson(userFile('keybinds.json'), {}))) if (isPlainKey(a) && typeof c === 'string' && c) keybinds[a] = c;
  let sessionState = {};                              // survives reloads, cleared by a full reset
  let pendingSeed = null;                               // save handed to the game on its next load
  const hostKeys = { swallow: [], capture: false };     // keys the app keeps away from the game

  // Our own menu, with no "Close Window" item, so Cmd/Ctrl+W can't close the game by accident.
  // Quit (Cmd+Q), reload, DevTools and fullscreen are kept.
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : [{ label: 'File', submenu: [{ role: 'quit' }] }]),
    { role: 'editMenu' },
    { role: 'viewMenu' },
    { label: 'Window', submenu: [{ role: 'minimize' }] },
  ]));

  // --no-save / --speedrun use a throwaway in-memory session
  const homeSession = isCoop ? session.fromPartition('coop-jeep-test')
    : flags.has('no-save') ? session.fromPartition('nosave') : session.defaultSession;
  const homeState = sessionState;
  let ses = homeSession;
  let raceSession;
  let win;
  let inRace = false;

  const serveGame = (req) => {
    let rel = decodeURIComponent(new URL(req.url).pathname);
    if (rel === '/' || rel === '') rel = '/index.html';
    const file = path.normalize(path.join(gameDir, rel));
    if (!file.startsWith(gameDir + path.sep)) return new Response('Forbidden', { status: 403 });
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return new Response('Not found', { status: 404 });

    const headers = {};
    let ext = path.extname(file).toLowerCase();
    let compressed = false;
    // Unity builds: foo.wasm.br / foo.data.gz need Content-Encoding + the real type
    if (ext === '.br' || ext === '.gz') {
      headers['Content-Encoding'] = ext === '.br' ? 'br' : 'gzip';
      ext = path.extname(file.slice(0, -ext.length)).toLowerCase();
      compressed = true;
    }
    headers['Content-Type'] = MIME[ext] || 'application/octet-stream';

    let body = fs.readFileSync(file);
    if (ext === '.html' && !compressed) {
      let html = body.toString('utf8')
        // drop the hosted Playables SDK script, then inject the shim, the mod loader and every mod first
        .replace(/<script[^>]*(ytgame|playables|youtube\.com\/game_api)[^>]*><\/script>/gi, '');
      const data = {
        wrapperVersion: app.getVersion(),
        gameVersion: html.match(/\bproductVersion["']?\s*:\s*(['"])([^'"\r\n]+)\1/)?.[2] ?? null,
        flags: [...flags], session: sessionState, storage: modStorage, keys: keybinds,
        shaderpacks,
        mods: allMods.map((m) => ({ id: m.id, name: m.name, version: m.version, enabled: m.enabled, reason: m.reason })),
      };
      const seed = pendingSeed;
      if (isCoop && rel === '/index.html') pendingSeed = null;
      const tag = `<script>window.__SEED__=${forHtml(seed)};window.__SUNNY=${forHtml(data)};</script>` +
        `<script>${SHIM}</script><script>${LOADER}</script>` +
        modOrder.map((mod) => modScript(mod, { configRoot: userFile('config'), modsRoot: modsDir })).join('');
      html = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => m + tag) : tag + html;
      body = Buffer.from(html, 'utf8');
    }
    headers['Content-Length'] = String(body.length);
    return new Response(body, { status: 200, headers });
  };
  homeSession.protocol.handle('game', serveGame);

  let pendingCommandKey = null;
  let commandKeyGeneration = 0;
  function clearInputCapture() {
    hostKeys.swallow = [];
    hostKeys.capture = false;
    commandKeyGeneration++;
    pendingCommandKey = null;
  }

  function makeGameWindow(target, bounds = { width: 1280, height: 720 }, show = true) {
    const window = new BrowserWindow({
      ...bounds, show, autoHideMenuBar: true,
      webPreferences: { session: target, preload: path.join(__dirname, 'preload.js') },
    });
    window.webContents.on('before-input-event', onGameInput);
    return window;
  }

  function onGameInput(event, input) {
    if (input.type !== 'keyDown' || input.isAutoRepeat) return;
    const hit = hostKeys.capture || hostKeys.swallow.some((s) =>
      s.startsWith('code:') ? input.code === s.slice(5)
        : s.startsWith('key:') ? input.key === s.slice(4) && !input.control && !input.meta && !input.alt
          : false);
    if (!hit) return;
    event.preventDefault();
    const paste = hostKeys.capture && input.key?.toLowerCase() === 'v' && !input.alt &&
      (process.platform === 'darwin' ? input.meta && !input.control : input.control && !input.meta) &&
      win.webContents.getURL() === 'game://app/index.html';
    const key = {
      key: input.key, code: input.code, control: !!input.control, meta: !!input.meta, alt: !!input.alt, shift: !!input.shift,
    };
    if (!paste && !pendingCommandKey) {
      win.webContents.send('host:key', key);
      return;
    }

    // Clipboard access is asynchronous. Queue later keys behind it so Enter sees the pasted text.
    const generation = commandKeyGeneration;
    const next = (pendingCommandKey ?? Promise.resolve()).then(async () => {
      if (generation !== commandKeyGeneration) return;
      if (paste) {
        try {
          const text = await clipboard.readText();
          key.paste = typeof text === 'string' ? text.slice(0, 2048) : '';
        } catch (err) {
          console.warn('Command paste failed:', err.message);
          key.paste = '';
        }
      }
      if (generation === commandKeyGeneration && !win.webContents.isDestroyed() &&
          win.webContents.getURL() === 'game://app/index.html') win.webContents.send('host:key', key);
    }).catch((err) => console.warn('Could not forward command key:', err.message));
    pendingCommandKey = next;
    void next.finally(() => {
      if (pendingCommandKey === next) pendingCommandKey = null;
    });
  }

  // ---- game control ----------------------------------------------------------------
  const doReset = async ({ full, seed } = {}) => {
    if (!flags.has('no-save') || inRace) return;         // race resets are coordinated by the relay
    clearInputCapture();
    if (full) { for (const k of Object.keys(sessionState)) delete sessionState[k]; pendingSeed = null; }
    if (typeof seed === 'string' && seed) pendingSeed = seed;
    await win.loadURL('about:blank');                   // stops the game rewriting its save on unload
    await ses.clearStorageData();                       // wipes the in-memory session only
    await win.loadURL('game://app/index.html');
  };

  let raceTransition = Promise.resolve();

  function switchRaceMode(enter) {
    const operation = raceTransition.then(async () => {
      if (win.isDestroyed() || (!enter && !inRace)) return;
      clearInputCapture();
      const previous = win;
      const previousState = sessionState;
      const previousSeed = pendingSeed;
      const previousFlags = [...flags];
      const previousSession = ses;
      const previousRace = inRace;
      pendingSeed = null;
      if (enter) {
        if (!raceSession) {
          raceSession = session.fromPartition('multiplayer-race');
          raceSession.protocol.handle('game', serveGame);
        }
        if (inRace) await previous.loadURL('about:blank');
        await raceSession.clearStorageData();
        sessionState = { 'multiplayer-race': true };
      } else {
        sessionState = homeState;
      }
      if (previous.isDestroyed()) return;
      const nextSession = enter ? raceSession : homeSession;
      const nextFlags = enter ? expandFlags([...launchFlags, 'speedrun', 'no-save', 'commands'], modOrder) : launchFlags;
      const next = ses === nextSession ? previous : makeGameWindow(nextSession, previous.getBounds(), false);
      win = next;
      ses = nextSession;
      inRace = enter;
      flags.clear();
      for (const flag of nextFlags) flags.add(flag);

      try {
        try {
          await next.loadURL('game://app/index.html');
        } catch (err) {
          if ((err.code !== 'ERR_ABORTED' && err.errno !== -3) || next.isDestroyed()) throw err;
          await next.loadURL('game://app/index.html');
        }
        if (next.isDestroyed()) return;
        next.show();
        next.focus();
        if (next !== previous && !previous.isDestroyed()) previous.close();
      } catch (err) {
        if (next !== previous && !previous.isDestroyed()) {
          win = previous;
          ses = previousSession;
          inRace = previousRace;
          sessionState = previousState;
          pendingSeed = previousSeed;
          flags.clear();
          for (const flag of previousFlags) flags.add(flag);
          if (!next.isDestroyed()) next.close();
          previous.focus();
        }
        throw err;
      }
    });
    raceTransition = operation.catch(() => {});
    return operation;
  }

  const createMultiplayerConnection = loadOptionalHost(
    'multiplayer', 'multiplayer-connection.js', 'createMultiplayerConnection'
  );
  const multiplayer = createMultiplayerConnection?.({
    forward: (packet) => {
      if (win && !win.isDestroyed() && win.webContents.getURL() === 'game://app/index.html') {
        win.webContents.send('host:race', packet);
      }
    },
    reset: () => switchRaceMode(true),
    leave: () => switchRaceMode(false).catch((err) => console.warn('Could not exit race mode:', err.message)),
  });

  // ---- Discord presence: the app owns the connection, the discord mod supplies the text ----
  let rpc = null, rpcReady = false, lastActivity = null;
  const pushPresence = () => { if (rpcReady && lastActivity) rpc.user?.setActivity(lastActivity).catch(() => {}); };
  const connectRpc = () => {
    if (rpc || NO_RPC) return;
    rpc = new RPCClient({ clientId: DISCORD_CLIENT_ID });
    const login = () => rpc.login().catch(() => setTimeout(login, 30000));
    rpc.on('ready', () => { rpcReady = true; pushPresence(); });
    rpc.on('disconnected', () => { rpcReady = false; login(); });
    login();
  };
  const setPresence = (a) => {
    if (NO_RPC || !a || typeof a !== 'object') return;
    lastActivity = {
      details: String(a.details || ''), state: String(a.state || ''),
      startTimestamp: a.startTimestamp ? new Date(a.startTimestamp) : undefined,
      largeImageKey: a.largeImageKey ? String(a.largeImageKey) : undefined,
    };
    connectRpc();
    pushPresence();
  };

  // ---- messages from the page (only from our own window) ---------------------------
  const fromGame = (e) => e.sender === win.webContents;
  ipcMain.on('storage:set', (e, m) => {
    if (!fromGame(e) || !m || !isPlainKey(m.key) || !modStorage[m.mod]) return;
    modStorage[m.mod][m.key] = m.value;
    writeJson(userFile('mods-data/' + m.mod + '.json'), modStorage[m.mod]);
  });
  ipcMain.on('keys:config', (e, c) => {
    if (!fromGame(e) || !c) return;
    hostKeys.swallow = Array.isArray(c.swallow) ? c.swallow.filter((s) => typeof s === 'string') : [];
    hostKeys.capture = !!c.capture;
  });
  ipcMain.on('keys:save', (e, map) => {
    if (!fromGame(e) || !map || typeof map !== 'object') return;
    keybinds = {};
    for (const [a, c] of Object.entries(map)) if (isPlainKey(a) && typeof c === 'string' && c) keybinds[a] = c;
    writeJson(userFile('keybinds.json'), keybinds);
  });
  ipcMain.on('session:set', (e, m) => { if (fromGame(e) && m && isPlainKey(m.key)) sessionState[m.key] = m.value; });
  ipcMain.on('game:reset', (e, opts) => { if (fromGame(e) && !isCoop) doReset(opts || {}); });
  ipcMain.on('game:quit', (e) => { if (fromGame(e)) app.quit(); });
  ipcMain.on('presence:set', (e, a) => { if (fromGame(e)) setPresence(a); });
  const fromGamePage = (e) => fromGame(e) && e.senderFrame?.url === 'game://app/index.html';
  const canUseRace = (e) => fromGamePage(e) && multiplayer;
  let coopLoadPending = false;
  ipcMain.handle('race:transport', async (e, action, data) => {
    if (!canUseRace(e)) return { error: 'Multiplayer transport is unavailable.' };
    try {
      if (action === 'snapshot') return { packets: multiplayer.snapshot() };
      if (action === 'coop-load' && isCoop) {
        const checkpoint = multiplayer.coopCheckpoint?.();
        if (!checkpoint || typeof checkpoint.save !== 'string') return { error: 'No hosted checkpoint is available.' };
        if (coopLoadPending) return { error: 'A checkpoint is already loading.' };
        coopLoadPending = true;
        try {
          sessionState['coop-loaded-revision'] = checkpoint.revision;
          await doReset({ seed: checkpoint.save });
          return {};
        } finally {
          coopLoadPending = false;
        }
      }
      if (action === 'leave') { await multiplayer.disconnect(); return {}; }
      if (action === 'connect') {
        if (isCoop !== (data?.hello?.mode === 'coop')) return { error: 'Launch with --coop for the Jeep test.' };
        if (isCoop && !multiplayer.coopCheckpoint) return { error: 'Install the co-op test multiplayer helper first.' };
        if (isCoop) delete sessionState['coop-loaded-revision'];
        const supportsRace = modOrder.some((mod) => mod.id === 'speedrun' && mod.manifest.raceApi === '1');
        if (data.hello?.mode === 'speedrun' && !supportsRace) {
          return { error: 'Install the updated Speedrun mod to host a speedrun room.' };
        }
        multiplayer.connect(data.endpoint, data.hello, supportsRace);
        return {};
      }
      return { error: 'Invalid multiplayer transport action.' };
    } catch (err) { return { error: err.message }; }
  });
  ipcMain.on('race:packet', (e, packet) => { if (canUseRace(e)) multiplayer.send(packet); });
  ipcMain.handle('race:copy-code', async (e, code) => {
    if (!canUseRace(e) ||
        typeof code !== 'string' || !/^[A-F0-9]{16}$/.test(code)) return false;
    await clipboard.writeText(code);
    return true;
  });
  ipcMain.handle('mods:catalog', async (e, action, id) => {
    if (!fromGamePage(e)) return { error: 'The mod catalog is only available in the game.' };
    try {
      if (action === 'list') return { mods: await modCatalog.list() };
      if (action === 'install') return { installed: await modCatalog.install(id) };
      return { error: 'Unknown mod catalog action.' };
    } catch (error) {
      return { error: error.message };
    }
  });
  ipcMain.handle('mods:folder', async (e) => {
    if (!fromGamePage(e)) return { error: 'Mods folder is only available in the game.' };
    const folder = userFile('mods');
    try {
      await fs.promises.mkdir(folder, { recursive: true });
      const error = await shell.openPath(folder);
      if (!error) return {};
    } catch (err) {
      console.warn('Could not open mods folder:', err.message);
    }
    return { error: 'Could not open the mods folder.' };
  });
  ipcMain.handle('shaderpacks:folder', async (e) => {
    if (!fromGamePage(e) || !loadShaderpacks) return { error: 'Shader loader is unavailable.' };
    try {
      await fs.promises.mkdir(shaderpacksDir, { recursive: true });
      const error = await shell.openPath(shaderpacksDir);
      return error ? { error } : {};
    } catch (error) {
      return { error: error.message };
    }
  });
  const replaysFolder = userFile('replays');
  const createReplayStore = loadOptionalHost('replay-probe', 'speedrun-replays.js', 'createReplayStore');
  const replayStore = createReplayStore?.(replaysFolder);
  ipcMain.handle('speedrun:replays', async (e, action, data) => {
    if (!fromGamePage(e) || !replayStore) return { error: 'Replay mod is unavailable.' };
    try {
      if (action === 'finish' && flags.has('record') && flags.has('speedrun')) return await replayStore.finish(data);
      if (action === 'best' && flags.has('play-best') && flags.has('speedrun')) return await replayStore.best();
      if (action === 'export' && flags.has('speedrun')) return await replayStore.exportLatest();
      if (action === 'folder') {
        await fs.promises.mkdir(replaysFolder, { recursive: true });
        const error = await shell.openPath(replaysFolder);
        return error ? { error: 'Could not open the replays folder.' } : {};
      }
      return { error: 'Replay action is unavailable in this session.' };
    } catch (err) {
      console.warn('Replay action failed:', err.message);
      return { error: 'Could not complete the replay action.' };
    }
  });
  ipcMain.handle('speedrun:export', async (e, run) => {
    if (!fromGamePage(e) || !flags.has('speedrun') ||
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(run?.date) ||
        typeof run.summary !== 'string' || !run.summary || run.summary.length > 16000) {
      return { error: 'Run summary is unavailable.' };
    }
    const filename = 'sunny-bay-run-' + run.date.replaceAll(':', '-') + '.txt';
    try {
      const { canceled, filePath } = await dialog.showSaveDialog(win, {
        title: 'Export run summary',
        defaultPath: path.join(app.getPath('documents'), filename),
        filters: [{ name: 'Text files', extensions: ['txt'] }],
      });
      if (canceled || !filePath) return {};
      await fs.promises.writeFile(filePath, run.summary, 'utf8');
      return { saved: true };
    } catch (err) {
      console.warn('Could not export run summary:', err.message);
      return { error: 'Could not save run summary.' };
    }
  });
  ipcMain.on('mods:config', (e, m) => {
    if (!fromGame(e) || !m || typeof m.id !== 'string') return;
    const cfg = readJson(userFile('mods-config.json'), {});
    const off = new Set(Array.isArray(cfg.disabled) ? cfg.disabled : []);
    if (m.enabled) {
      off.delete(m.id);
      const legacy = allMods.find((mod) => mod.id === m.id)?.manifest.replaces;
      if (typeof legacy === 'string') off.delete(legacy);
    } else off.add(m.id);
    writeJson(userFile('mods-config.json'), { disabled: [...off] });
  });

  win = makeGameWindow(ses);
  win.loadURL('game://app/index.html');
  setupWindow?.close();
});

app.on('window-all-closed', () => app.quit());
