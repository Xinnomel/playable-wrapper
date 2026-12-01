// Finding, ordering and packaging mods (main process). No Electron needed, so it is easy to test.
const fs = require('fs');
const path = require('path');

const API_VERSION = 1;
const ID_RE = /^[a-z0-9][a-z0-9_-]*$/;

// A mod is either a single .js file with a header, or a folder with a mod.json (for mods that need extra files).
//
//   // ==SunnyMod==
//   // @id           my-mod
//   // @name         My mod
//   // @version      1.0.0
//   // @apiVersion   1
//   // @description  What it does
//   // @dependencies other-mod, another-mod
//   // @flag         --my-flag: --no-save, --commands
//   // ==/SunnyMod==
const HEADER_RE = /\/\/\s*==SunnyMod==\s*\r?\n([\s\S]*?)\r?\n\s*\/\/\s*==\/SunnyMod==/;

const CONFIG_RE = /\/\*\s*==SunnyConfig==\s*\r?\n([\s\S]*?)==\/SunnyConfig==\s*\*\//;

const parseHeader = (text) => {
  const m = HEADER_RE.exec(text);
  if (!m) return null;
  const h = { flags: {} };
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^\s*\/\/\s*@(\w+)\s*(.*?)\s*$/.exec(line);
    if (!kv) continue;
    const key = kv[1], val = kv[2];
    if (key === 'flag') {                                    // @flag --speedrun: --no-save, --no-music
      const i = val.indexOf(':');
      if (i < 1) continue;
      const flag = val.slice(0, i).trim();
      h.flags[flag] = (h.flags[flag] || []).concat(val.slice(i + 1).split(',').map((x) => x.trim()).filter(Boolean));
    } else if (key === 'dependencies') h.dependencies = val.split(',').map((x) => x.trim()).filter(Boolean);
    else if (key === 'apiVersion') h.apiVersion = Number(val);
    else h[key] = val;
  }
  const config = CONFIG_RE.exec(text);
  if (config) {
    try {
      const defaults = JSON.parse(config[1]);
      if (!defaults || typeof defaults !== 'object' || Array.isArray(defaults)) {
        throw new Error('expected an object keyed by JSON filename');
      }
      h.config = { files: Object.keys(defaults), defaults };
    } catch (error) {
      h.config = { files: [], error: 'Invalid embedded mod config: ' + error.message };
    }
  }
  return h;
};

// Finds every mod in the given directories. Later directories override earlier ones with the same id;
// inside one directory a single-file mod overrides a folder with the same id.
const scanMods = (dirs, disabled = []) => {
  const byId = new Map();
  const finish = (mod) => {
    if (mod.enabled) {
      if (mod.badId) { mod.enabled = false; mod.reason = 'bad id'; }
      else if (mod.manifest.apiVersion !== API_VERSION) { mod.enabled = false; mod.reason = 'needs API version ' + mod.manifest.apiVersion; }
      else if (disabled.includes(mod.id) || disabled.includes(mod.manifest.replaces)) {
        mod.enabled = false; mod.reason = 'disabled';
      }
    }
    byId.set(mod.id, mod);
  };
  const base = (manifest, fallback, where) => {
    const valid = typeof manifest.id === 'string' && ID_RE.test(manifest.id);
    const id = valid ? manifest.id : fallback;
    return { id, badId: !valid, name: manifest.name || id, version: manifest.version || '0', manifest, folder: where, code: '', enabled: true, reason: null };
  };

  for (const dir of dirs) {
    let names = [];
    try { names = fs.readdirSync(dir).filter((n) => !n.startsWith('.')).sort(); } catch { continue; }
    const folders = [], files = [];
    for (const n of names) {
      let st;
      try { st = fs.statSync(path.join(dir, n)); } catch { continue; }
      if (st.isDirectory()) folders.push(n); else if (/\.js$/i.test(n)) files.push(n);
    }

    for (const name of folders) {                            // folder mod: mod.json + main.js
      const folder = path.join(dir, name);
      let manifest;
      try { manifest = JSON.parse(fs.readFileSync(path.join(folder, 'mod.json'), 'utf8')); } catch { continue; }
      if (!manifest || typeof manifest !== 'object') continue;
      const mod = base(manifest, name, folder);
      try { mod.code = fs.readFileSync(path.join(folder, manifest.main || 'main.js'), 'utf8'); }
      catch { mod.enabled = false; mod.reason = 'missing ' + (manifest.main || 'main.js'); }
      finish(mod);
    }

    for (const name of files) {                              // single-file mod: header + code
      const file = path.join(dir, name);
      let text;
      try { text = fs.readFileSync(file, 'utf8'); } catch { continue; }
      const header = parseHeader(text);
      const fromName = name.replace(/\.js$/i, '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
      const manifest = Object.assign({ id: fromName }, header || {});
      const mod = base(manifest, fromName || name, file);
      mod.code = text;
      if (!header) { mod.enabled = false; mod.reason = 'no // ==SunnyMod== header'; }
      finish(mod);
    }
  }
  for (const mod of byId.values()) {
    const legacy = byId.get(mod.manifest.replaces);
    if (!mod.badId && mod.code && mod.manifest.apiVersion === API_VERSION && legacy && legacy !== mod) {
      legacy.enabled = false;
      legacy.reason = 'replaced by ' + mod.id;
    }
  }
  return [...byId.values()];
};

// Seed the personal folder once, preserving existing mods by ID and filename.
function installStarterMods(source, destination, marker) {
  if (fs.existsSync(marker)) return;
  // Fail before writing the marker if the installer resources are missing.
  fs.accessSync(source, fs.constants.R_OK);
  fs.mkdirSync(destination, { recursive: true });
  const existingIds = new Set(scanMods([destination]).map((mod) => mod.id));
  for (const starter of scanMods([source])) {
    const filename = path.basename(starter.folder);
    if (!starter.enabled || existingIds.has(starter.id) ||
        !fs.statSync(starter.folder).isFile()) continue;
    try {
      fs.copyFileSync(starter.folder, path.join(destination, filename), fs.constants.COPYFILE_EXCL);
    } catch (err) {
      if (err.code !== 'EEXIST') throw err;
    }
  }
  fs.writeFileSync(marker, '');
}

// Drops mods whose dependencies are missing or off, then returns the rest in load order
const orderMods = (mods) => {
  const byId = new Map(mods.map((m) => [m.id, m]));
  let changed = true;
  while (changed) {
    changed = false;
    for (const m of mods) {
      if (!m.enabled) continue;
      for (const dep of m.manifest.dependencies || []) {
        const d = byId.get(dep);
        if (!d || !d.enabled) { m.enabled = false; m.reason = 'needs ' + dep; changed = true; break; }
      }
    }
  }
  const enabled = mods.filter((m) => m.enabled).sort((a, b) => a.id.localeCompare(b.id));
  const done = new Set(), order = [];
  let progress = true;
  while (progress) {
    progress = false;
    for (const m of enabled) {
      if (done.has(m.id)) continue;
      if ((m.manifest.dependencies || []).every((d) => done.has(d))) { done.add(m.id); order.push(m); progress = true; }
    }
  }
  for (const m of enabled) if (!done.has(m.id)) { m.enabled = false; m.reason = 'dependency cycle'; }
  return order;
};

// A mod can say that one flag turns on others: "flags": { "--speedrun": ["--no-save"] }
const expandFlags = (argvFlags, mods) => {
  const flags = new Set(argvFlags);
  const strip = (f) => String(f).replace(/^--/, '');
  let changed = true;
  while (changed) {
    changed = false;
    for (const m of mods) {
      for (const [flag, implied] of Object.entries(m.manifest.flags || {})) {
        if (!flags.has(strip(flag))) continue;
        for (const i of implied || []) if (!flags.has(strip(i))) { flags.add(strip(i)); changed = true; }
      }
    }
  }
  return flags;
};

const jsonSettingsFiles = (files) => Array.isArray(files)
  ? [...new Set(files.filter((file) => typeof file === 'string' && /^[a-z0-9-]+\.json$/.test(file)))]
  : [];

function readLocalSettingsFile(file) {
  const stat = fs.statSync(file);
  if (fs.realpathSync(file) !== file || !stat.isFile() || stat.size > 64 * 1024) {
    throw new Error('expected a local JSON file up to 64 KiB');
  }
  return fs.readFileSync(file, 'utf8');
}

function prepareModConfig(mod, files, configRoot, modsRoot) {
  if (!configRoot || !ID_RE.test(mod.id)) throw new Error('this wrapper does not provide a mod config directory');
  fs.mkdirSync(configRoot, { recursive: true });
  const directory = path.join(fs.realpathSync(configRoot), mod.id);
  fs.mkdirSync(directory, { recursive: true });
  if (fs.realpathSync(directory) !== directory) throw new Error('expected a local mod config directory');
  const initialized = path.join(directory, '.initialized');
  if (fs.existsSync(initialized)) return directory;
  const inline = mod.manifest.config.defaults;
  const defaults = inline ? null : path.join(fs.realpathSync(mod.folder), 'defaults');
  const previous = mod.manifest.replaces;
  const legacy = modsRoot && typeof previous === 'string' && ID_RE.test(previous)
    ? path.join(fs.realpathSync(modsRoot), previous, 'settings') : null;
  for (const name of files) {
    const destination = path.join(directory, name);
    if (fs.existsSync(destination)) continue;
    let contents;
    if (legacy) {
      try { contents = readLocalSettingsFile(path.join(legacy, name)); }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
    }
    contents ??= inline
      ? JSON.stringify(inline[name], null, 2) + '\n'
      : readLocalSettingsFile(path.join(defaults, name));
    try { fs.writeFileSync(destination, contents, { flag: 'wx' }); }
    catch (error) { if (error.code !== 'EEXIST') throw error; }
  }
  try { fs.writeFileSync(initialized, '', { flag: 'wx' }); }
  catch (error) { if (error.code !== 'EEXIST') throw error; }
  return directory;
}

function readModSettings(mod, { configRoot, modsRoot } = {}) {
  const settings = Object.create(null);
  const errors = [];
  const externalConfig = Array.isArray(mod.manifest.config?.files);
  if (mod.manifest.config?.error) return { settings, errors: [mod.manifest.config.error] };
  const files = jsonSettingsFiles(externalConfig ? mod.manifest.config.files : mod.manifest.settings);
  if (!files.length) return { settings, errors };
  let directory;
  try {
    directory = externalConfig
      ? prepareModConfig(mod, files, configRoot, modsRoot)
      : path.join(fs.realpathSync(mod.folder), 'settings');
  } catch (error) {
    return { settings, errors: [error.message] };
  }
  for (const name of files) {
    try {
      settings[name] = JSON.parse(readLocalSettingsFile(path.join(directory, name)));
    } catch (error) {
      errors.push(name + ' — ' + (error.code === 'ENOENT' ? 'file missing' : error.message));
    }
  }
  const bundles = jsonSettingsFiles([mod.manifest.configBundles]);
  if (!bundles.length) return { settings, errors };
  try {
    return { settings, errors, bundles: readConfigBundles(directory, bundles[0], errors) };
  } catch (error) {
    errors.push(error.message);
    return { settings, errors, bundles: [] };
  }
}

function readConfigBundles(directory, manifestName, errors) {
  const bundles = [];
  const textExtensions = new Set(['.obj', '.mtl']);
  const imageExtensions = new Set(['.png', '.jpg', '.jpeg', '.webp', '.bmp', '.gif', '.avif']);
  let bytes = 0;
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
    const root = path.join(directory, entry.name);
    let bundleBytes = 0;
    const assets = Object.create(null);
    function readAssets(folder, depth) {
      if (depth > 8) throw new Error('asset folders cannot be nested more than eight levels');
      for (const child of fs.readdirSync(folder, { withFileTypes: true })) {
        if (child.name.startsWith('.')) continue;
        const filename = path.join(folder, child.name);
        if (child.isDirectory()) {
          readAssets(filename, depth + 1);
          continue;
        }
        const extension = path.extname(child.name).toLowerCase();
        if (!child.isFile() || (!textExtensions.has(extension) && !imageExtensions.has(extension))) continue;
        const stat = fs.lstatSync(filename);
        if (!stat.isFile() || fs.realpathSync(filename) !== filename) continue;
        bundleBytes += stat.size;
        if (bundleBytes > 32 * 1024 * 1024 || bytes + bundleBytes > 64 * 1024 * 1024) {
          throw new Error('asset size exceeds 32 MiB per folder or 64 MiB total');
        }
        const key = path.relative(root, filename).split(path.sep).join('/');
        assets[key] = fs.readFileSync(filename, textExtensions.has(extension) ? 'utf8' : 'base64');
      }
    }
    try {
      if (fs.realpathSync(root) !== root) continue;
      const configs = fs.readdirSync(root, { withFileTypes: true })
        .filter((file) => file.isFile() && !file.name.startsWith('.') && /\.json$/i.test(file.name))
        .map((file) => file.name);
      const configName = configs.includes(manifestName) ? manifestName : configs[0];
      if (!configName) throw new Error('Add a JSON file with the car settings.');
      if (configs.length > 1 && configName !== manifestName) {
        throw new Error('Multiple JSON files found. Name the car settings ' + manifestName + '.');
      }
      const config = JSON.parse(readLocalSettingsFile(path.join(root, configName)));
      readAssets(root, 0);
      bytes += bundleBytes;
      bundles.push({ folder: entry.name, config, assets });
    } catch (error) {
      errors.push(entry.name + ' — ' + (error.code === 'ENOENT' ? manifestName + ' missing' : error.message));
    }
  }
  return bundles;
}

// Folder mod settings travel with that mod's script and are read on page load.
function modScript(mod, paths) {
  const settings = Array.isArray(mod.manifest.settings) || Array.isArray(mod.manifest.config?.files)
    ? 'const modSettings = JSON.parse(' +
      JSON.stringify(JSON.stringify(readModSettings(mod, paths))).replace(/</g, '\\u003c') + ');\n'
    : '';
  return '<script>SunnyMods.load(' + JSON.stringify(mod.id) + ',function(api){\n' +
    settings + mod.code.replace(/<\/script/gi, '<\\/script') + '\n});</script>';
}

module.exports = { scanMods, installStarterMods, orderMods, expandFlags, modScript, parseHeader, API_VERSION };
