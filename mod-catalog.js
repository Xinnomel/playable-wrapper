const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');
const { API_VERSION, parseHeader, scanMods } = require('./modhost');

const DEFAULT_SOURCE = 'https://raw.githubusercontent.com/Xinnomel/sunny-bay-mods/main/';
const HOST_FILES = {
  'shader-loader': 'shaderpack-store.js',
  'replay-probe': 'speedrun-replays.js',
  multiplayer: 'multiplayer-connection.js',
};
const ID = /^[a-z0-9][a-z0-9_-]*$/;
const VERSION = /^\d{1,6}\.\d{1,6}\.\d{1,6}$/;
const HASH = /^[0-9a-f]{64}$/;
const FILE = /^[a-z0-9][a-z0-9_-]*\.js$/;
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const compare = (a, b) => {
  for (let i = 0; i < 3; i++) {
    const delta = Number(a.split('.')[i]) - Number(b.split('.')[i]);
    if (delta) return delta;
  }
  return 0;
};

function validateCatalog(data) {
  if (data?.format !== 1 || !Array.isArray(data.mods) || data.mods.length > 100) {
    throw new Error('The mod catalog format is unsupported.');
  }
  const entries = new Map();
  for (const entry of data.mods) {
    const { id, name, version, description, file, sha256, dependencies, host, starter } = entry ?? {};
    const expectedHost = typeof id === 'string' && Object.hasOwn(HOST_FILES, id) ? HOST_FILES[id] : null;
    if (typeof id !== 'string' || !ID.test(id) || entries.has(id) ||
        typeof name !== 'string' || name.length > 100 || typeof description !== 'string' || description.length > 500 ||
        typeof version !== 'string' || !VERSION.test(version) || typeof file !== 'string' || !FILE.test(file) ||
        typeof sha256 !== 'string' || !HASH.test(sha256) || typeof starter !== 'boolean' ||
        !Array.isArray(dependencies) || !dependencies.every((dep) => typeof dep === 'string' && ID.test(dep)) ||
        (expectedHost ? host?.file !== expectedHost || typeof host.sha256 !== 'string' || !HASH.test(host.sha256)
          : Boolean(host))) {
      throw new Error('The mod catalog contains an invalid entry.');
    }
    entries.set(id, entry);
  }
  return entries;
}

function createModCatalog({ modsDir, fetchFile = fetch, source = DEFAULT_SOURCE }) {
  let installing = false;

  async function read(relativePath, limit) {
    const response = await fetchFile(new URL(relativePath, source), {
      redirect: 'error', signal: AbortSignal.timeout(15000), cache: 'no-store',
    });
    if (!response.ok) throw new Error('Mod catalog HTTP ' + response.status + '.');
    const chunks = [];
    let size = 0;
    for await (const chunk of response.body) {
      size += chunk.length;
      if (size > limit) throw new Error('A mod catalog file is too large.');
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }
  const catalog = async () => validateCatalog(JSON.parse(await read('catalog.json', 128 * 1024)));

  async function status(entry, installed) {
    if (!installed) return 'available';
    if (!installed.folder.toLowerCase().endsWith('.js') || !VERSION.test(installed.version) ||
        !(await fs.lstat(installed.folder)).isFile()) return 'local';
    const delta = compare(entry.version, installed.version);
    if (delta > 0) return 'update';
    if (delta < 0) return 'newer';
    if (entry.host) {
      const file = path.join(modsDir, 'host', entry.host.file);
      try {
        const bytes = await fs.readFile(file);
        if (digest(bytes) !== entry.host.sha256) return 'update';
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        return 'update';
      }
    }
    return 'current';
  }

  async function list() {
    const entries = await catalog();
    const installed = new Map(scanMods([modsDir]).map((mod) => [mod.id, mod]));
    return Promise.all([...entries.values()].map(async (entry) => ({
      id: entry.id, name: entry.name, version: entry.version, description: entry.description,
      starter: entry.starter, installedVersion: installed.get(entry.id)?.version,
      status: await status(entry, installed.get(entry.id)),
    })));
  }

  async function install(id) {
    if (typeof id !== 'string' || !ID.test(id)) throw new Error('Choose a mod from the catalog.');
    if (installing) throw new Error('A mod download is already running.');
    installing = true;
    const staged = [];
    try {
      const entries = await catalog();
      const selected = entries.get(id);
      if (!selected) throw new Error('That mod is unavailable.');
      const installed = new Map(scanMods([modsDir]).map((mod) => [mod.id, mod]));
      const pending = new Map();
      const visiting = new Set();
      async function queue(entry) {
        if (pending.has(entry.id)) return;
        if (visiting.has(entry.id)) throw new Error('The catalog has a circular dependency.');
        visiting.add(entry.id);
        for (const dep of entry.dependencies) {
          if (entries.has(dep)) await queue(entries.get(dep));
          else if (!installed.has(dep)) throw new Error('Missing mod dependency ' + dep + '.');
        }
        visiting.delete(entry.id);
        const existing = installed.get(entry.id);
        const state = await status(entry, existing);
        if (state === 'available' || state === 'update') pending.set(entry.id, { entry, existing });
      }
      await queue(selected);
      if (!pending.size) return [];

      const writes = new Map();
      for (const { entry, existing } of pending.values()) {
        const contents = await read('mods/' + entry.file, 4 * 1024 * 1024);
        const header = parseHeader(contents.toString('utf8'));
        if (digest(contents) !== entry.sha256 || header?.id !== entry.id ||
            header.version !== entry.version || header.apiVersion !== API_VERSION ||
            JSON.stringify(header.dependencies || []) !== JSON.stringify(entry.dependencies)) {
          throw new Error('Could not verify ' + entry.name + '. Refresh the catalog and try again.');
        }
        const destination = existing?.folder ?? path.join(modsDir, entry.file);
        if (!existing && await fs.lstat(destination).catch((error) => {
          if (error.code !== 'ENOENT') throw error;
        })) throw new Error('A different local file already uses ' + entry.file + '.');
        if (entry.host) {
          const helper = await read('host/' + entry.host.file, 1024 * 1024);
          if (digest(helper) !== entry.host.sha256) throw new Error('Could not verify the helper for ' + entry.name + '.');
          writes.set(path.join(modsDir, 'host', entry.host.file), helper);
        }
        if (existing?.version !== entry.version) writes.set(destination, contents);
      }
      for (const [destination, bytes] of writes) {
        const directory = path.dirname(destination);
        await fs.mkdir(directory, { recursive: true });
        if ((await fs.lstat(directory)).isSymbolicLink()) throw new Error('The mods folder must be a local directory.');
        const temporary = path.join(directory, '.' + randomUUID() + '.download');
        await fs.writeFile(temporary, bytes, { flag: 'wx' });
        staged.push({ temporary, destination });
      }
      for (const { temporary, destination } of staged) await fs.rename(temporary, destination);
      return [...pending.keys()];
    } finally {
      await Promise.allSettled(staged.map(({ temporary }) => fs.rm(temporary, { force: true })));
      installing = false;
    }
  }

  return { list, install };
}

module.exports = { createModCatalog, HOST_FILES, validateCatalog, digest };
