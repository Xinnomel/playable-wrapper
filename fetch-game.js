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

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] ? args[i + 1] : fallback; };
const force = args.includes('--force');
const outDir = path.resolve(opt('--out', 'game'));
const referer = opt('--referer', 'https://www.youtube.com/');
const urlArg = args.find((a) => /^https?:\/\//i.test(a));

if (!urlArg) {
  console.error('Usage: node fetch-game.js "<url of the game\'s index.html>" [--out game] [--referer <url>] [--force]');
  process.exit(2);
}
let start;
try { start = new URL(urlArg); } catch { console.error('That does not look like a URL: ' + urlArg); process.exit(2); }
start.hash = '';                                   // the #flags=... part is only for the page itself
if (start.pathname.endsWith('/')) start.pathname += 'index.html';
const baseDir = new URL('.', start);               // the folder that holds index.html
const startKey = start.href;

const TEXT = /\.(html?|js|mjs|css|json)$/i;        // files we read to find more files
// A quoted (or url(...)) relative path ending in a file type a game would load
const PATH_RE = /["'(]((?:\.{1,2}\/)?[\w@%\-./ ]+\.(?:js|mjs|json|css|html?|png|jpe?g|gif|svg|webp|ico|mp3|ogg|wav|m4a|woff2?|ttf|otf|wasm|data|unityweb|br|gz|mp4|webm|bin|txt|xml))(?:[?#][^"')]*)?["')]/gi;

const fmtSize = (n) => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
const inside = (url) => url.origin === baseDir.origin && url.pathname.startsWith(baseDir.pathname);
const targetFile = (rel) => { const p = path.resolve(outDir, rel); return p.startsWith(outDir + path.sep) ? p : null; };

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

(async () => {
  const queue = [{ url: start }];
  const seen = new Set(), missing = [];
  let downloaded = 0, kept = 0, bytes = 0;

  while (queue.length) {
    const { url } = queue.shift();
    const key = url.href.split('#')[0];
    if (seen.has(key)) continue;
    seen.add(key);
    if (!inside(url)) continue;                    // only the game's own folder
    let rel;
    try { rel = decodeURIComponent(url.pathname.slice(baseDir.pathname.length)); } catch { continue; }
    const file = rel && targetFile(rel);
    if (!file) continue;
    const direct = key === startKey || !!url.fromStart;

    let data = null;
    if (!force && fs.existsSync(file) && fs.statSync(file).isFile() && fs.statSync(file).size > 0) {
      kept++;
      if (TEXT.test(rel)) data = fs.readFileSync(file);
      console.log('kept     ' + rel);
    } else {
      let res;
      try { res = await fetch(url, { headers: { Referer: referer }, redirect: 'follow', signal: AbortSignal.timeout(120000) }); }
      catch (e) { missing.push({ rel, why: e.message, direct }); continue; }
      if (!res.ok) { missing.push({ rel, why: 'HTTP ' + res.status, direct }); continue; }
      data = Buffer.from(await res.arrayBuffer());
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, data);
      downloaded++; bytes += data.length;
      console.log('saved    ' + rel + '  (' + fmtSize(data.length) + ')');
    }
    if (data && TEXT.test(rel) && data.length < 8e6) {
      for (const u of scan(data.toString('utf8'), url)) { if (key === startKey) u.fromStart = true; queue.push({ url: u }); }
    }
  }

  const indexOk = fs.existsSync(path.join(outDir, path.basename(start.pathname)));
  if (!indexOk) {
    const why = missing.find((m) => m.rel === path.basename(start.pathname));
    console.error('\nCould not download the start page' + (why ? ' (' + why.why + ')' : '') + '.');
    console.error('Check that the URL is the game\'s own index.html (not the YouTube page), or try --referer with another address.');
    process.exit(1);
  }
  console.log('\nDone: ' + downloaded + ' downloaded (' + fmtSize(bytes) + '), ' + kept + ' already there. Folder: ' + outDir);
  const must = missing.filter((m) => m.direct);
  if (must.length) {
    console.log('\nThe start page refers to these, but they could not be downloaded:');
    for (const m of must) console.log('  ' + m.rel + '  (' + m.why + ')');
  }
  const guesses = missing.length - must.length;
  if (guesses) console.log('(' + guesses + ' other names found inside scripts did not exist. That is normal.)');
  console.log('\nNext: run the app (npm start). If the game shows a blank screen, open DevTools and look for 404s, then add those files with another run or by hand.');
})().catch((e) => { console.error(e); process.exit(1); });
