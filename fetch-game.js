#!/usr/bin/env node
// fetch-game.js: download a web game's files into ./game so the app can run it offline.
//
//   node fetch-game.js "<url of the game's index.html>" [--out game] [--referer <url>] [--force]
//
// Works the same on Windows, Mac and Linux (it only needs Node, which the app already needs).
// It follows what index.html points at (scripts, styles, images, audio, Unity Build files) and what those
// files point at in turn. Files that are already there are kept, so you can run it again; --force re-downloads.
// For personal use: the files belong to the game's creator, so keep the output folder out of git and don't share it.
const fs = require('fs');
const path = require('path');
const { randomUUID } = require('node:crypto');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');

const TEXT = /\.(html?|js|mjs|css|json)$/i;        // files we read to find more files
// A quoted (or url(...)) relative path ending in a file type a game would load
const PATH_RE = /["'(]((?:\.{1,2}\/)?[\w@%\-./ ]+\.(?:js|mjs|json|css|html?|png|jpe?g|gif|svg|webp|ico|mp3|ogg|wav|m4a|woff2?|ttf|otf|wasm|data|unityweb|br|gz|mp4|webm|bin|txt|xml))(?:[?#][^"')]*)?["')]/gi;

const fmtSize = (n) => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
// Everything a file refers to, as absolute URLs
const scan = (text, fileUrl) => {
  const found = new Set();
  // Unity pages build their file names like:  buildUrl + "/Game.data.unityweb"
  const bm = /buildUrl\s*=\s*["']([^"']*)["']/.exec(text);
  if (bm) for (const m of text.matchAll(/buildUrl\s*\+\s*["']\/?([^"']+)["']/g)) found.add(bm[1].replace(/\/$/, '') + '/' + m[1]);
  for (const m of text.matchAll(PATH_RE)) found.add(m[1]);
  const urls = [];
  for (const p of found) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(p) || p.startsWith('//')) continue;   // other sites: not ours to copy
    try { urls.push(new URL(p, fileUrl)); } catch {}
  }
  return urls;
};

async function fetchGame(urlArg, {
  outDir = 'game', force = false, referer = 'https://www.youtube.com/',
  log = () => {}, restricted = false, signal,
} = {}) {
  outDir = path.resolve(outDir);
  const start = new URL(urlArg);
  if (!/^https?:$/.test(start.protocol) || start.username || start.password) {
    throw new Error('Enter a direct HTTP or HTTPS game link without credentials.');
  }
  if (restricted && start.protocol !== 'https:') throw new Error('Use a direct HTTPS game link.');
  start.hash = '';
  if (start.pathname.endsWith('/')) start.pathname += 'index.html';
  if (restricted && path.posix.basename(start.pathname) !== 'index.html') {
    throw new Error('Enter the direct link to the game’s index.html.');
  }
  const baseDir = new URL('.', start);
  const startKey = start.href;
  const inside = (url) => url.origin === baseDir.origin && url.pathname.startsWith(baseDir.pathname);
  const targetFile = (rel) => {
    const file = path.resolve(outDir, rel);
    return file.startsWith(outDir + path.sep) ? file : null;
  };
  const queue = [{ url: start }];
  const seen = new Set(), missing = [];
  let downloaded = 0, kept = 0, bytes = 0;

  while (queue.length) {
    signal?.throwIfAborted();
    const { url } = queue.shift();
    const key = url.href.split('#')[0];
    if (seen.has(key)) continue;
    seen.add(key);
    if (restricted && seen.size > 512) throw new Error('The game page references too many files.');
    if (!inside(url)) continue;                    // only the game's own folder
    let rel;
    try { rel = decodeURIComponent(url.pathname.slice(baseDir.pathname.length)); } catch { continue; }
    if (restricted && !/^[a-z0-9_@. /-]+$/i.test(rel)) continue;
    const file = rel && targetFile(rel);
    if (!file) continue;
    const direct = key === startKey || !!url.fromStart;

    let data = null;
    if (!force && fs.existsSync(file) && fs.statSync(file).isFile() && fs.statSync(file).size > 0) {
      kept++;
      if (TEXT.test(rel)) data = fs.readFileSync(file);
      log('kept     ' + rel);
    } else {
      const tempFile = file + '.' + randomUUID() + '.part';
      try {
        const timeout = AbortSignal.timeout(120000);
        const response = await fetch(url, {
          headers: { Referer: referer },
          redirect: restricted ? 'error' : 'follow',
          signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        });
        if (!response.ok) {
          await response.body?.cancel();
          throw new Error('HTTP ' + response.status);
        }
        if (!response.body) throw new Error('Empty response');
        await fs.promises.mkdir(path.dirname(file), { recursive: true });
        await pipeline(Readable.fromWeb(response.body), fs.createWriteStream(tempFile, { flags: 'wx' }), { signal });
        const size = (await fs.promises.stat(tempFile)).size;
        if (size === 0) throw new Error('Empty file');
        if (TEXT.test(rel) && size < 8e6) data = await fs.promises.readFile(tempFile);
        await fs.promises.rename(tempFile, file);
        downloaded++;
        bytes += size;
        log((restricted ? 'Downloaded ' : 'saved    ') + rel + ' (' + fmtSize(size) + ')');
      } catch (err) {
        await fs.promises.rm(tempFile, { force: true }).catch(() => {});
        signal?.throwIfAborted();
        missing.push({ rel, why: err.message, direct });
      }
    }
    if (data && TEXT.test(rel) && data.length < 8e6) {
      for (const u of scan(data.toString('utf8'), url)) { if (key === startKey) u.fromStart = true; queue.push({ url: u }); }
    }
  }

  const startFile = path.basename(start.pathname);
  if (!fs.existsSync(path.join(outDir, startFile))) {
    const failure = missing.find((item) => item.rel === startFile);
    throw new Error('Could not download the start page' + (failure ? ' (' + failure.why + ')' : '') +
      '. Check that the link points directly to the game’s index.html.');
  }
  return { downloaded, kept, bytes, missing };
}

async function runCli(args) {
  const opt = (name, fallback) => {
    const i = args.indexOf(name);
    return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
  };
  const url = args.find((arg) => /^https?:\/\//i.test(arg));
  if (!url) {
    console.error('Usage: node fetch-game.js "<url of the game’s index.html>" [--out game] [--referer <url>] [--force]');
    process.exitCode = 2;
    return;
  }
  const outDir = path.resolve(opt('--out', 'game'));
  const { downloaded, kept, bytes, missing } = await fetchGame(url, {
    outDir, force: args.includes('--force'), referer: opt('--referer', undefined), log: console.log,
  });
  console.log('\nDone: ' + downloaded + ' downloaded (' + fmtSize(bytes) + '), ' + kept + ' already there. Folder: ' + outDir);
  const must = missing.filter((item) => item.direct);
  if (must.length) {
    console.log('\nThe start page refers to these, but they could not be downloaded:');
    for (const item of must) console.log('  ' + item.rel + '  (' + item.why + ')');
  }
  const guesses = missing.length - must.length;
  if (guesses) console.log('(' + guesses + ' other names found inside scripts did not exist. That is normal.)');
  console.log('\nNext: run the app (npm start). If the game shows a blank screen, open DevTools and look for 404s, then add those files with another run or by hand.');
}

if (require.main === module) {
  runCli(process.argv.slice(2)).catch((err) => {
    console.error(err.message);
    if (err.message.startsWith('Could not download the start page')) {
      console.error('Check the direct link, or try --referer with another address.');
    }
    process.exitCode = 1;
  });
}

module.exports = { fetchGame };
