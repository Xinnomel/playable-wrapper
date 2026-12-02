const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const FILE_LIMIT = 20_000_000;
const STAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

function parseFinished(data) {
  if (typeof data !== 'string' || Buffer.byteLength(data) > FILE_LIMIT) throw new Error('Replay is too large.');
  let replay;
  try { replay = JSON.parse(data); } catch { throw new Error('Invalid replay data.'); }
  if (replay?.format !== 'sunnybay-replay-probe-v1' ||
      !Number.isFinite(replay.totalMs) || replay.totalMs <= 0 ||
      typeof replay.finished !== 'string' || !STAMP.test(replay.finished) ||
      !Array.isArray(replay.samples) || !replay.samples.length) {
    throw new Error('Replay does not contain a completed run.');
  }
  return replay;
}

function createReplayStore(folder) {
  const latest = path.join(folder, '.latest.json');
  const best = path.join(folder, 'best.json');
  let pending = Promise.resolve();

  async function read(file) {
    try {
      if ((await fs.promises.stat(file)).size > FILE_LIMIT) throw new Error('Replay is too large.');
      return await fs.promises.readFile(file, 'utf8');
    } catch (err) {
      if (err.code === 'ENOENT') return null;
      throw err;
    }
  }

  async function write(file, data) {
    await fs.promises.mkdir(folder, { recursive: true });
    const temp = path.join(folder, '.' + randomUUID() + '.tmp');
    try {
      await fs.promises.writeFile(temp, data, { flag: 'wx' });
      await fs.promises.rename(temp, file);
    } finally {
      await fs.promises.rm(temp, { force: true }).catch(() => {});
    }
  }

  return {
    finish(data) {
      const operation = pending.then(async () => {
        const run = parseFinished(data);
        await write(latest, data);
        const previous = await read(best);
        let previousRun;
        if (previous) {
          try { previousRun = parseFinished(previous); } catch { /* replace an invalid best file */ }
        }
        const isBest = !previousRun || run.build !== previousRun.build || run.totalMs < previousRun.totalMs;
        if (isBest) await write(best, data);
        return { isBest };
      });
      pending = operation.catch(() => {});
      return operation;
    },
    async best() {
      await pending;
      return { data: await read(best) };
    },
    async exportLatest() {
      await pending;
      const data = await read(latest);
      if (!data) return { error: 'Finish a run with --record before exporting.' };
      const { finished } = parseFinished(data);
      const filename = 'sunnybay-ghost-' + finished.replaceAll(':', '-') + '.json';
      try {
        await fs.promises.writeFile(path.join(folder, filename), data, { flag: 'wx' });
      } catch (err) {
        if (err.code !== 'EEXIST') throw err;
      }
      return { filename };
    },
  };
}

module.exports = { createReplayStore };
