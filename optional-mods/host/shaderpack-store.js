const fs = require('node:fs/promises');
const path = require('node:path');

const MAX_ARCHIVE = 512 * 1024;
const MAX_MANIFEST = 8 * 1024;
const MAX_SHADER = 32 * 1024;
const PACK_ID = /^[a-z0-9][a-z0-9-]{0,47}$/;

async function readEntry(files, name, limit) {
  const entries = files.filter((file) => file.path === name && file.type === 'File');
  if (entries.length !== 1 || entries[0].uncompressedSize > limit) {
    throw new Error('Missing, duplicate, or oversized ' + name);
  }
  const chunks = [];
  let length = 0;
  for await (const chunk of entries[0].stream()) {
    length += chunk.length;
    if (length > limit) throw new Error('Oversized ' + name);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function readShaderpack(file, archiveReader) {
  const archive = await fs.readFile(file);
  if (archive.length > MAX_ARCHIVE) throw new Error('Archive is too large');
  const { files } = await archiveReader.buffer(archive);
  const manifest = JSON.parse(await readEntry(files, 'shaderpack.json', MAX_MANIFEST));
  if (manifest?.format !== 1 || typeof manifest.id !== 'string' || !PACK_ID.test(manifest.id) ||
      typeof manifest.name !== 'string' || !manifest.name.trim() || manifest.name.length > 64 ||
      !Number.isFinite(manifest.azimuth) || manifest.azimuth < 0 || manifest.azimuth > 360 ||
      !Number.isFinite(manifest.elevation) || manifest.elevation < 0 || manifest.elevation > 90) {
    throw new Error('Invalid shaderpack manifest');
  }
  const defaults = Object.fromEntries(['lighting', 'shadows', 'aa', 'ambient', 'haze'].map((name) =>
    [name, manifest.defaults?.[name] === true]));
  const atmosphere = await readEntry(files, 'atmosphere.glsl', MAX_SHADER);
  return { id: manifest.id, name: manifest.name, azimuth: manifest.azimuth, elevation: manifest.elevation, defaults, atmosphere };
}

async function loadShaderpacks(directory, archiveReader) {
  await fs.mkdir(directory, { recursive: true });
  const files = await fs.readdir(directory, { withFileTypes: true });
  const packs = [];
  const seen = new Set();
  const errors = [];
  for (const entry of files.sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isFile() || path.extname(entry.name).toLowerCase() !== '.zip') continue;
    try {
      const file = path.join(directory, entry.name);
      if ((await fs.stat(file)).size > MAX_ARCHIVE) throw new Error('Archive is too large');
      const pack = await readShaderpack(file, archiveReader);
      if (seen.has(pack.id)) throw new Error('Duplicate pack ID ' + pack.id);
      seen.add(pack.id);
      packs.push(pack);
    } catch (error) {
      errors.push(entry.name + ' (' + error.message + ')');
    }
  }
  return { packs, errors };
}

module.exports = { loadShaderpacks, readShaderpack };
