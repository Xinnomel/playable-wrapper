// Sunny Bay mod loader (page side). Runs before the game and before any mod.
// Each mod gets an `api` object; see mods/README.md.
(() => {
  const S = window.__SUNNY || {};
  S.flags = S.flags || []; S.session = S.session || {}; S.storage = S.storage || {}; S.keys = S.keys || {}; S.mods = S.mods || [];
  const host = window.__host || { send() {}, onKey() {} };
  const flags = new Set(S.flags);
  const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const SAVE_KEY = 'ytgame-save';

  // ---------------------------------------------------------------- events
  const listeners = {};
  const emit = (name, data) => (listeners[name] || []).slice().forEach((f) => {
    try { f(data); } catch (e) { console.error('[mods] listener for "' + name + '" failed', e); }
  });
  const on = (name, f) => { (listeners[name] = listeners[name] || []).push(f); };
  const onReady = (f) => { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', f); else f(); };

  // "save" fires whenever the game's save changes (instantly on a write, with a slow poll as a backup)
  let lastSave = null;
  const _set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    const r = _set.apply(this, arguments);
    if (k === SAVE_KEY) { lastSave = v; emit('save', v); }
    return r;
  };
  setInterval(() => {
    let cur = null;
    try { cur = localStorage.getItem(SAVE_KEY); } catch {}
    if (cur !== lastSave) { lastSave = cur; emit('save', cur); }
  }, 500);

  // ---------------------------------------------------------------- key names
  const NAMED_KEYS = {
    alt: 'AltLeft', option: 'AltLeft', shift: 'ShiftLeft', ctrl: 'ControlLeft', control: 'ControlLeft',
    space: 'Space', insert: 'Insert', delete: 'Delete', home: 'Home', end: 'End',
    pageup: 'PageUp', pagedown: 'PageDown', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight',
    capslock: 'CapsLock', '`': 'Backquote', '-': 'Minus', '=': 'Equal', '[': 'BracketLeft', ']': 'BracketRight',
    ';': 'Semicolon', "'": 'Quote', ',': 'Comma', '.': 'Period', '\\': 'Backslash',
  };
  // Never bindable: the command box's own keys, and the game's UI keys
  const BLOCKED_KEYS = new Set(['Slash', 'Escape', 'Enter', 'NumpadEnter', 'Backspace', 'KeyG', 'KeyP', 'Tab', 'KeyM']);
  const keyToCode = (name) => {
    const n = String(name).toLowerCase();
    if (hasOwn(NAMED_KEYS, n)) return NAMED_KEYS[n];
    if (/^f([1-9]|1\d|2[0-4])$/.test(n)) return n.toUpperCase();
    if (/^[a-z]$/.test(n)) return 'Key' + n.toUpperCase();
    if (/^[0-9]$/.test(n)) return 'Digit' + n;
    if (/^numpad[0-9]$/.test(n)) return 'Numpad' + n.slice(6);
    return null;
  };
  const codeToName = (code) => {
    if (/^Key[A-Z]$/.test(code)) return code.slice(3);
    if (/^Digit[0-9]$/.test(code)) return code.slice(5);
    if (code === 'AltLeft') return 'Alt';
    if (String(code).startsWith('Arrow')) return code.slice(5);
    return code;
  };

  // ---------------------------------------------------------------- key bindings
  // Actions are named ("reset", "unlock", ...). Their keys are saved by the app and can be changed with /keybind.
  const bindings = Object.assign({}, S.keys);
  const actions = {};
  const codes = () => Object.keys(actions).map((a) => bindings[a]);
  let capturing = false, syncQueued = false;
  let catalogPanel;

  const syncKeys = () => {
    const swallow = [];
    if (flags.has('commands')) swallow.push('key:/');
    for (const a of Object.keys(actions)) if (actions[a].swallow && bindings[a]) swallow.push('code:' + bindings[a]);
    host.send('keys:config', { swallow, capture: capturing });
  };
  const queueSync = () => {
    if (syncQueued) return;
    syncQueued = true;
    Promise.resolve().then(() => { syncQueued = false; syncKeys(); });
  };
  const dispatch = (type, e) => {
    if (catalogPanel) return;
    for (const a of Object.keys(actions)) {
      if (bindings[a] !== e.code) continue;
      const fn = type === 'down' ? actions[a].onDown : actions[a].onUp;
      if (fn) { try { fn(e); } catch (err) { console.error('[mods] key action "' + a + '" failed', err); } }
    }
  };
  window.addEventListener('keydown', (e) => dispatch('down', e), true);
  window.addEventListener('keyup', (e) => dispatch('up', e), true);

  const bindKey = (action, keyName) => {
    if (!hasOwn(actions, action)) return { err: 'unknown action (' + Object.keys(actions).join(', ') + ')' };
    const code = keyToCode(keyName);
    if (!code) return { err: 'unknown key: ' + keyName };
    if (BLOCKED_KEYS.has(code)) return { err: codeToName(code) + " can't be used (command box or game key)" };
    const other = Object.keys(actions).find((a) => a !== action && bindings[a] === code);
    if (other) return { err: codeToName(code) + ' is already used by ' + other };
    bindings[action] = code;
    return { name: codeToName(code) };
  };
  const saveKeys = () => host.send('keys:save', Object.assign({}, bindings));

  // ---------------------------------------------------------------- message / command box (bottom-left)
  let boxEl = null, boxTimer = null, buf = '', prompt = null;
  let pendingChat = false;
  const chatLines = [];
  const ensureBox = () => {
    if (boxEl || !document.body) return boxEl;
    boxEl = document.createElement('div');
    boxEl.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:2147483647;display:none;padding:4px 10px;' +
      'font:600 18px/1.2 ui-monospace,Menlo,Consolas,monospace;color:#fff;background:rgba(0,0,0,.55);' +
      'border-radius:6px;pointer-events:none;white-space:pre-wrap;overflow-wrap:anywhere;max-width:calc(100vw - 36px);';
    document.body.appendChild(boxEl);
    return boxEl;
  };
  const show = (text, kind) => {                     // kind: 'input' | 'ok' | 'error'
    const el = ensureBox();
    if (!el) return;
    clearTimeout(boxTimer);
    el.style.color = kind === 'error' ? '#ff5555' : kind === 'ok' ? '#4ade80' : '#fff';
    el.textContent = kind === 'input' ? text + '_' : text;
    el.style.display = '';
    if (kind !== 'input') boxTimer = setTimeout(() => { el.style.display = 'none'; }, kind === 'chat' ? 8000 : 4000);
  };
  const hideBox = () => { clearTimeout(boxTimer); if (boxEl) boxEl.style.display = 'none'; };

  const showChat = (text) => {
    const now = Date.now();
    while (chatLines.length && now - chatLines[0].at >= 8000) chatLines.shift();
    chatLines.push({ text, at: now });
    if (chatLines.length > 4) chatLines.shift();
    if (capturing) pendingChat = true;
    else show(chatLines.map((line) => line.text).join('\n'), 'chat');
  };

  // ---------------------------------------------------------------- commands
  const commands = {};
  const runCommand = async (text) => {
    const parts = text.trim().replace(/^\//, '').split(/\s+/);
    const name = (parts[0] || '').toLowerCase();
    if (!hasOwn(commands, name)) return show('unknown command (try /help)', 'error');
    try {
      const out = await commands[name].fn(parts.slice(1), text);
      if (typeof out === 'string') show(out, 'ok');
      else if (out && out.error) show(out.error, 'error');
    } catch (e) {
      console.error('[mods] command "' + name + '" failed', e);
      show('command failed: ' + (e && e.message || e), 'error');
    }
  };
  const setCapture = (v) => { capturing = v; syncKeys(); };
  const renderBoxInput = () => show(prompt ? prompt.label + ': ' + buf : buf, 'input');
  const openBox = () => { buf = '/'; setCapture(true); renderBoxInput(); };
  const openPrompt = (label, submit, limit) => {
    if (capturing) return false;
    prompt = { label, submit, limit };
    buf = '';
    setCapture(true);
    renderBoxInput();
    return true;
  };
  const closeBox = () => {
    buf = '';
    prompt = null;
    setCapture(false);
    hideBox();
    if (pendingChat) {
      pendingChat = false;
      show(chatLines.map((line) => line.text).join('\n'), 'chat');
    }
  };
  const boxKey = (ev) => {
    if (ev.key === 'Escape') return closeBox();
    if (ev.key === 'Enter') {
      const text = buf;
      const submit = prompt?.submit;
      closeBox();
      if (!submit) return runCommand(text);
      if (text.trim()) {
        const result = submit(text);
        if (result?.error) show(result.error, 'error');
      }
      return;
    }
    const limit = prompt?.limit ?? 2048;
    if (typeof ev.paste === 'string') {
      const text = ev.paste.replace(/[\s\u0000-\u001f\u007f]+/g, ' ');
      buf += !prompt && buf === '/' ? text.trimStart().replace(/^\//, '') : text;
      buf = buf.slice(0, limit);
    } else if (ev.key === 'Backspace') {
      buf = buf.slice(0, -1);
      if (!prompt && !buf) return closeBox();
    } else if (ev.key.length === 1 && !ev.control && !ev.meta && buf.length < limit) buf += ev.key;
    renderBoxInput();
  };

  // Keys the app swallowed so the game never sees them (the "/" opener, swallowed actions, typing)
  host.onKey((ev) => {
    if (catalogPanel) return;
    if (capturing) return boxKey(ev);
    if (flags.has('commands') && ev.key === '/' && !ev.control && !ev.meta && !ev.alt) return openBox();
    dispatch('down', { code: ev.code, key: ev.key, repeat: false, ctrlKey: !!ev.control, metaKey: !!ev.meta,
      altKey: !!ev.alt, shiftKey: !!ev.shift, preventDefault() {} });
  });

  // ---------------------------------------------------------------- per-mod services
  const storageFor = (id) => ({
    get: (k, d) => { const s = S.storage[id] || {}; return hasOwn(s, k) ? s[k] : d; },
    set: (k, v) => {
      if (k === '__proto__') return;
      (S.storage[id] = S.storage[id] || {})[k] = v;
      host.send('storage:set', { mod: id, key: k, value: v });
    },
  });
  const session = {                                    // survives game reloads, cleared by a full reset
    get: (k) => (hasOwn(S.session, k) ? S.session[k] : undefined),
    set: (k, v) => { if (k === '__proto__') return; S.session[k] = v; host.send('session:set', { key: k, value: v }); },
  };
  const getSaveRaw = () => { try { return localStorage.getItem(SAVE_KEY); } catch { return null; } };
  const game = {
    reset: (opts = {}) => host.send('game:reset', { full: !!opts.full, seed: opts.seed || null }),
    quit: () => host.send('game:quit'),
    getSaveRaw,
  };
  const hooks = (window.__saveHooks = window.__saveHooks || { load: [], save: [] });
  const save = { onLoad: (f) => { hooks.load.push(f); }, onSave: (f) => { hooks.save.push(f); }, raw: getSaveRaw };
  const presence = { set: (activity) => host.send('presence:set', activity) };

  const localReset = flags.has('commands') && flags.has('no-save') && !flags.has('coop')
    ? { defaultCode: 'F9', swallow: true, onDown: () => game.reset({ full: true }), owner: 'core' }
    : null;
  const setRoomReset = (handler) => {
    if (handler) actions.reset = { defaultCode: 'F9', swallow: true, onDown: handler, owner: 'multiplayer' };
    else if (localReset) actions.reset = localReset;
    else delete actions.reset;
    if (actions.reset && !bindings.reset) bindings.reset = 'F9';
    queueSync();
  };

  const makeApi = (id) => ({
    id,
    flags: { has: (name) => flags.has(name) },
    onReady,
    events: { on, emit },
    commands: { register: (name, fn, help) => { commands[String(name).toLowerCase()] = { fn, help: help || '', owner: id }; } },
    keys: {
      register: (action, defaultCode, opts = {}) => {
        actions[action] = { defaultCode, swallow: !!opts.swallow, onDown: opts.onDown, onUp: opts.onUp, owner: id };
        if (!hasOwn(bindings, action) || !bindings[action]) bindings[action] = defaultCode;
        const clash = Object.keys(actions).find((a) => a !== action && bindings[a] === bindings[action]);
        if (clash) console.warn('[mod:' + id + '] key ' + codeToName(bindings[action]) + ' for "' + action + '" is already used by "' + clash + '" - change one with /keybind');
        queueSync();
      },
      get: (action) => bindings[action],
      codes,
    },
    storage: storageFor(id),
    session, game, save, presence,
    ...(id === 'shader-loader' && {
      shaderpacks: {
        packs: S.shaderpacks?.packs || [],
        errors: S.shaderpacks?.errors || [],
        openFolder: () => host.invoke('shaderpacks:folder'),
      },
    }),
    ...(id === 'debug' && { versions: { wrapper: S.wrapperVersion, game: S.gameVersion } }),
    ...((id === 'multiplayer' || (id === 'coop-jeep' && flags.has('coop'))) && {
      copyRoomCode: (code) => host.invoke('race:copy-code', code),
      ...(typeof host.onRace === 'function' && {
        race: {
          onPacket: host.onRace, request: (action, data) => host.invoke('race:transport', action, data),
          send: (packet) => host.send('race:packet', packet), setReset: setRoomReset,
        },
      }),
    }),
    ...(id === 'replay-probe' && { replays: (action, data) => host.invoke('speedrun:replays', action, data) }),
    ...(id === 'speedrun' && { exportRun: (run) => host.invoke('speedrun:export', run) }),
    ui: { message: show, chat: showChat, prompt: openPrompt, isCapturing: () => capturing || Boolean(catalogPanel) },
    log: (...a) => console.log('[mod:' + id + ']', ...a),
  });

  window.SunnyMods = {
    load(id, fn) {
      try { fn(makeApi(id)); } catch (e) { console.error('[mod:' + id + '] failed to start', e); }
    },
    list: () => S.mods.slice(),
  };

  // ---------------------------------------------------------------- built-in commands
  const core = (name, fn, help) => { commands[name] = { fn, help, owner: 'core' }; };

  core('help', () => 'commands: ' + Object.keys(commands).map((c) => '/' + c).join(' '), 'list commands');
  core('quit', (args) => (args.length ? { error: 'usage: /quit' } : (game.quit(), undefined)), 'close the game');
  core('keybind', (args) => {
    const first = (args[0] || '').toLowerCase();
    if (first === 'list') return Object.keys(actions).map((a) => a + ' ' + codeToName(bindings[a])).join(' · ') || 'no bindable keys';
    if (first === 'defaults') {
      for (const a of Object.keys(actions)) bindings[a] = actions[a].defaultCode;
      saveKeys(); syncKeys();
      return 'keybinds reset to defaults';
    }
    if (args.length !== 2) return { error: 'usage: /keybind <' + Object.keys(actions).join('|') + '> <key>  (or list, defaults)' };
    const r = bindKey(first, args[1]);
    if (r.err) return { error: r.err };
    saveKeys(); syncKeys();
    return first + ' = ' + r.name;
  }, 'rebind a key');
  // This listener precedes installed mods that lock the pointer on window mousedown.
  window.addEventListener('mousedown', (event) => {
    if (catalogPanel?.contains(event.target)) event.stopImmediatePropagation();
  }, true);
  function keepCatalogMouseFree() {
    if (catalogPanel && document.pointerLockElement) document.exitPointerLock();
  }
  document.addEventListener('pointerlockchange', keepCatalogMouseFree);

  function openModCatalog() {
    if (catalogPanel) return;

    const panel = document.createElement('dialog');
    catalogPanel = panel;
    panel.setAttribute('aria-labelledby', 'sunny-mod-catalog-title');
    panel.style.cssText = 'color-scheme:light;width:min(480px,calc(100vw - 48px));' +
      'max-height:calc(100vh - 48px);padding:16px;box-sizing:border-box;' +
      'border:1px solid GrayText;border-radius:4px;background:#fff;color:#181818;' +
      'font:13px/1.45 system-ui,sans-serif;';
    const header = document.createElement('div');
    header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px';
    const title = document.createElement('strong');
    title.id = 'sunny-mod-catalog-title';
    title.textContent = 'Mod downloads';
    const close = document.createElement('button');
    close.textContent = 'Close';
    close.onclick = () => panel.close();
    panel.addEventListener('close', () => {
      catalogPanel = null;
      panel.remove();
    }, { once: true });
    header.append(title, close);
    const status = document.createElement('div');
    status.style.cssText = 'margin-top:8px;font:12px/1.4 ui-monospace,Menlo,Consolas,monospace;overflow-wrap:anywhere';
    status.setAttribute('role', 'status');
    const rows = document.createElement('div');
    rows.style.cssText = 'margin-top:8px;font:12px/1.4 ui-monospace,Menlo,Consolas,monospace';
    panel.append(header, status, rows);
    panel.addEventListener('keydown', (event) => event.stopPropagation());
    panel.addEventListener('keyup', (event) => event.stopPropagation());
    document.body.append(panel);
    panel.showModal();
    keepCatalogMouseFree();
    close.focus();

    let busy = false;
    async function refresh(message = 'Loading mod catalog…') {
      status.textContent = message;
      const result = await host.invoke('mods:catalog', 'list');
      if (result?.error || !Array.isArray(result?.mods)) {
        status.textContent = result?.error || 'Mod downloads are unavailable.';
        const retry = document.createElement('button');
        retry.textContent = 'Retry';
        retry.onclick = () => void refresh();
        rows.replaceChildren(retry);
        return;
      }
      status.textContent = message === 'Loading mod catalog…' ? '' : message;
      rows.replaceChildren();
      for (const mod of result.mods) {
        const row = document.createElement('div');
        row.style.cssText = 'display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;' +
          'align-items:center;min-height:25px;';
        const label = document.createElement('span');
        label.textContent = mod.name + '  ' + (mod.status === 'update' && mod.installedVersion !== mod.version
          ? mod.installedVersion + ' → ' + mod.version : mod.installedVersion || mod.version);
        if (mod.description) label.title = mod.description;
        const canInstall = mod.status === 'available' || mod.status === 'update';
        const action = document.createElement(canInstall ? 'button' : 'span');
        action.textContent = {
          available: 'Download', update: 'Update', current: 'Installed', newer: 'Newer locally', local: 'Local copy',
        }[mod.status];
        if (!canInstall) action.style.color = 'GrayText';
        if (canInstall) action.onclick = async () => {
          if (busy) return;
          busy = true;
          action.disabled = true;
          status.textContent = 'Downloading ' + mod.name + '…';
          try {
            const result = await host.invoke('mods:catalog', 'install', mod.id);
            if (result?.error) {
              status.textContent = result.error;
              action.disabled = false;
              return;
            }
            await refresh(result?.installed?.length
              ? 'Download complete. Restart the wrapper to apply changes.'
              : 'Already up to date.');
          } catch (error) {
            status.textContent = error.message;
            action.disabled = false;
          } finally {
            busy = false;
          }
        };
        row.append(label, action);
        rows.append(row);
      }
    }
    void refresh().catch((error) => { status.textContent = error.message; });
  }

  const manageMods = async (args) => {
    const sub = (args[0] || '').toLowerCase();
    if (!sub || sub === 'list') {
      return S.mods.map((m) => m.id + (m.enabled ? '' : ' (off' + (m.reason && m.reason !== 'disabled' ? ': ' + m.reason : '') + ')')).join(' · ') || 'no mods';
    }
    if (sub === 'download' && args.length === 1) {
      openModCatalog();
      return;
    }
    if (sub === 'folder' && args.length === 1) {
      const result = await host.invoke('mods:folder');
      return result?.error ? result : 'Opened the mods folder';
    }
    if ((sub === 'enable' || sub === 'disable') && args.length === 2) {
      const m = S.mods.find((x) => x.id === args[1]);
      if (!m) return { error: 'no mod called ' + args[1] };
      host.send('mods:config', { id: m.id, enabled: sub === 'enable' });
      return m.id + ' ' + sub + 'd - restart to apply';
    }
    return { error: 'usage: /mods [list | download | folder | enable <id> | disable <id>]' };
  };
  core('mods', manageMods, 'list, download, enable, or disable mods');
  core('mod', manageMods, 'alias for /mods');

  setRoomReset(null);
})();
