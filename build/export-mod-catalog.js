const fs = require('node:fs');
const path = require('node:path');
const { scanMods } = require('../modhost');
const { HOST_FILES, digest, validateCatalog } = require('../mod-catalog');

const root = path.resolve(__dirname, '..');
if (!process.argv[2]) throw new Error('Pass an empty directory for the catalog export.');
const output = path.resolve(process.argv[2]);
fs.mkdirSync(output, { recursive: true });
if (fs.readdirSync(output).length) throw new Error('The catalog export directory must be empty.');
const starterMods = scanMods([path.join(root, 'mods')]).filter((mod) => mod.enabled && mod.id !== 'cinematic');
const optionalMods = scanMods([path.join(root, 'optional-mods')])
  .filter((mod) => mod.enabled && !['tuscan-house', 'spoiler-test'].includes(mod.id));
const files = new Map();
const mods = [...starterMods, ...optionalMods].map(({ id, name, code, folder, version, manifest }) => {
  const file = path.basename(folder);
  files.set('mods/' + file, code);
  const hostFile = HOST_FILES[id];
  const host = hostFile && fs.readFileSync(path.join(root, 'optional-mods', 'host', hostFile));
  if (host) files.set('host/' + hostFile, host);
  return {
    id, name, version, file, sha256: digest(code), starter: starterMods.some((mod) => mod.id === id),
    description: manifest.description ?? '', dependencies: manifest.dependencies ?? [],
    ...(host && { host: { file: hostFile, sha256: digest(host) } }),
  };
});
const catalog = { format: 1, mods };
validateCatalog(catalog);
files.set('catalog.json', JSON.stringify(catalog, null, 2) + '\n');
for (const [file, contents] of files) {
  const destination = path.join(output, file);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, contents, { flag: 'wx' });
}
console.log('Exported ' + mods.length + ' mods to ' + output);
