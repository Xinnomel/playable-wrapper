const fs = require('node:fs');
const path = require('node:path');
const { fetchGame } = require('../fetch-game');

const REQUIRED_FILES = [
  'index.html',
  'playgama-bridge.js',
  'Build/SunnyBay-Playgama.loader.js',
  'Build/SunnyBay-Playgama.data.unityweb',
  'Build/SunnyBay-Playgama.framework.js.unityweb',
  'Build/SunnyBay-Playgama.wasm.unityweb',
];

function missingGameFiles(folder) {
  return REQUIRED_FILES.filter((file) => {
    try {
      const entry = fs.statSync(path.join(folder, file));
      return !entry.isFile() || entry.size === 0;
    } catch {
      return true;
    }
  });
}

function checkGameCopy(folder) {
  const missing = missingGameFiles(folder);
  if (missing.length) throw new Error('Missing game files: ' + missing.join(', '));
  const index = fs.readFileSync(path.join(folder, 'index.html'), 'utf8');
  if (!index.includes('createUnityInstance') || !index.includes('SunnyBay-Playgama.loader.js')) {
    throw new Error('The selected index.html is not the Sunny Bay Heroes game page.');
  }
}

async function installGame(destination, { url, source, signal, log }) {
  const parent = path.dirname(destination);
  await fs.promises.mkdir(parent, { recursive: true });
  const stage = await fs.promises.mkdtemp(path.join(parent, '.game-setup-'));
  const stagedGame = path.join(stage, 'game');
  try {
    if (source) {
      checkGameCopy(source);
      log?.('Copying the game files…');
      await fs.promises.cp(source, stagedGame, {
        recursive: true,
        async filter(file) {
          signal?.throwIfAborted();
          if ((await fs.promises.lstat(file)).isSymbolicLink()) {
            throw new Error('Choose a game folder containing files instead of symbolic links.');
          }
          return true;
        },
      });
    } else {
      await fetchGame(url, { outDir: stagedGame, restricted: true, signal, log });
    }
    checkGameCopy(stagedGame);
    signal?.throwIfAborted();

    if (missingGameFiles(destination).length === 0) return;
    // Keep a previous incomplete copy available for recovery.
    let backup;
    if (fs.existsSync(destination)) {
      const backupDir = await fs.promises.mkdtemp(path.join(parent, 'game-backup-'));
      backup = path.join(backupDir, 'game');
      await fs.promises.rename(destination, backup);
    }
    try {
      await fs.promises.rename(stagedGame, destination);
    } catch (err) {
      if (backup && !fs.existsSync(destination)) await fs.promises.rename(backup, destination);
      throw err;
    }
  } finally {
    await fs.promises.rm(stage, { recursive: true, force: true }).catch(() => {});
  }
}

module.exports = { installGame, missingGameFiles };
