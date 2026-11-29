// ==SunnyMod==
// @id           replay-probe
// @name         Replay
// @version      1.0.0
// @apiVersion   1
// @description  Record and play local and speedrun ghost replays.
// @dependencies ghosts-api
// @flag         --record: --speedrun
// @flag         --play-best: --speedrun
// ==/SunnyMod==

// The historical ID keeps installed preferences and supersedes replay-probe.js.
let ghosts;
api.events.emit('ghosts-api:request', (service) => { ghosts = service; });
if (ghosts?.version !== 1) throw new Error('Replay requires Ghosts API version 1.');
ghosts.importLegacy({
  models: api.storage.get('car-models', []),
  walls: api.storage.get('player-through-walls', null),
});

const SAMPLE_MS = 100;
const MAX_SAMPLES = 6000;
const BONE_PAYLOAD_LIMIT = 12_000_000;
let recording;
let playing;
let picker;
let legacySelection;

function sample() {
  const tMs = Math.round(recording.clock ? recording.clock.elapsed() : performance.now() - recording.started);
  if (recording.samples.length && tMs <= recording.samples.at(-1).tMs) return;
  const frame = recording.sampler.sample();
  if (!frame) return;
  if (frame.playerBones) {
    if (recording.animationBytes + frame.playerBones.length > BONE_PAYLOAD_LIMIT) {
      recording.animationLimit = true;
      delete frame.playerBones;
    } else {
      recording.animationBytes += frame.playerBones.length;
      recording.animatedFrames++;
    }
  }
  recording.samples.push({ tMs, ...frame });
}

function thinRecording(run) {
  run.samples = run.samples.filter((_, index) => index % 2 === 0);
  run.intervalMs *= 2;
  run.animationLimit = false;
  run.animatedFrames = 0;
  run.animationBytes = 0;
  for (const frame of run.samples) {
    if (!frame.playerBones) continue;
    run.animatedFrames++;
    run.animationBytes += frame.playerBones.length;
  }
}

function takeSample(force = false) {
  const run = recording;
  if (!run || !ghosts.isAttached() || run.clock?.paused() || run.failed) return;
  try {
    if (run.clock && !force && run.samples.length &&
        run.clock.elapsed() - run.samples.at(-1).tMs < run.intervalMs - 5) return;
    if (run.clock && run.samples.length >= MAX_SAMPLES) thinRecording(run);
    sample();
    if (run.clock && run.animationLimit) thinRecording(run);
    if (!run.clock && (run.samples.length >= MAX_SAMPLES || run.animationLimit)) {
      clearInterval(run.interval);
      api.ui.message('Recording limit reached. Use /ghost stop to export.', 'ok');
    }
  } catch (err) {
    clearInterval(run.interval);
    run.failed = true;
    api.log(err);
    api.ui.message('Replay sampling stopped. The captured part is still available.', 'error');
  }
}

function beginRecording(clock = null) {
  recording = {
    clock, sampler: ghosts.createSampler(), started: performance.now(), samples: [], intervalMs: SAMPLE_MS,
    animationBytes: 0, animatedFrames: 0, interval: setInterval(takeSample, SAMPLE_MS),
  };
  takeSample(true);
}

function releaseRecording() {
  const run = recording;
  if (!run) return null;
  clearInterval(run.interval);
  run.sampler.dispose();
  recording = null;
  return run;
}

function serializeRecording(run, metadata = {}) {
  const { samples, sampler, animatedFrames } = run;
  return JSON.stringify({
    format: 'sunnybay-replay-probe-v1', sampleMs: run.intervalMs, build: ghosts.build,
    playerRig: animatedFrames ? sampler.playerRig() : undefined,
    ...metadata, samples,
  });
}

function exportRecording() {
  const run = releaseRecording();
  const { samples, animatedFrames } = run;
  const data = serializeRecording(run);
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'sunnybay-ghost-' + new Date().toISOString().replaceAll(':', '-') + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'Exported ' + samples.length + ' samples (' + animatedFrames + ' animated).';
}

function ghostCommand(args) {
  if (args[0] === 'walls') {
    if (args.length > 2 || (args[1] && args[1] !== 'on' && args[1] !== 'off')) {
      return { error: 'Usage: /ghost walls [on | off]' };
    }
    if (args[1]) {
      ghosts.setThroughWalls(args[1] === 'on');
    }
    return ghosts.throughWalls() ? 'Player ghost shows through walls.' : 'Player ghost hides behind walls.';
  }
  if (args[0] === 'folder') {
    if (!api.replays) return { error: 'The replays folder requires the updated wrapper.' };
    return api.replays('folder').then((result) => result.error ? result : 'Opened the replays folder.');
  }
  if (args[0] === 'car') {
    if (!ghosts.isAttached()) return { error: ghosts.status() };
    try {
      const model = ghosts.captureCurrentCar();
      legacySelection = model.id;
      return 'Saved ' + model.name + ' and selected it for older replays.';
    } catch (err) {
      api.log(err);
      return { error: err.message || 'Could not capture this car model.' };
    }
  }
  if (args[0] === 'models') {
    const models = ghosts.models();
    return models.length ? 'Saved models: ' + models.map((model) => model.name).join(', ')
      : 'Drive a car to save its model automatically.';
  }
  if (args[0] === 'play') {
    if (recording) return { error: 'Stop recording before starting playback.' };
    if (!ghosts.isAttached()) return { error: ghosts.status() };
    if (!ghosts.hasPlayer()) return { error: 'Enter gameplay before starting playback.' };
    showReplayPicker();
    return;
  }
  if (args[0] === 'stop' && playing) {
    stopPlayback();
    return 'Replay stopped.';
  }
  if (!args.length || args[0] === 'status') {
    return recording ? 'Replay samples: ' + recording.samples.length : playing ? 'Replay playing.' : ghosts.status();
  }
  if (args[0] === 'stop') {
    if (recording?.clock) return { error: 'Automatic recording stops when the run finishes.' };
    return recording ? exportRecording() : { error: 'No replay is recording.' };
  }
  if (args[0] !== 'record') return { error: 'Usage: /ghost [status | record | car | models | play | stop | walls | folder]' };
  if (recording || playing) return { error: 'Use /ghost stop before starting another replay.' };
  if (!ghosts.isAttached()) return { error: ghosts.status() };
  if (!ghosts.hasPlayer()) return { error: 'Enter gameplay first so the probe can find the player.' };
  beginRecording();
  return 'Recording player animation and car movement. Use /ghost stop to export.';
}
api.commands.register('ghost', ghostCommand, 'record, play, or configure a replay ghost');
api.commands.register('replay', ghostCommand, 'alias for /ghost');

const vector = (value, length) => Array.isArray(value) && value.length === length && value.every(Number.isFinite);
const pose = (value) => value && vector(value.position, 3) && vector(value.rotation, 4) &&
  Math.abs(Math.hypot(...value.rotation) - 1) < 0.05;

function parseReplay(text) {
  const { format, build, samples, playerRig } = JSON.parse(text);
  if (format !== 'sunnybay-replay-probe-v1' || build !== ghosts.build ||
      !Array.isArray(samples) || !samples.length || samples.length > MAX_SAMPLES) {
    throw new Error('Choose a replay recorded by this probe on the same game build.');
  }
  if (playerRig != null && (!Number.isInteger(playerRig.count) || playerRig.count < 1 ||
      playerRig.count > ghosts.maxBones || !/^[0-9a-f]{1,8}$/.test(playerRig.signature))) {
    throw new Error('Invalid player rig in replay.');
  }
  let animationBytes = 0;
  let prior = -1;
  for (const frame of samples) {
    if (!Number.isFinite(frame?.tMs) || frame.tMs < 0 || frame.tMs <= prior ||
        !pose(frame.player) || typeof frame.inVehicle !== 'boolean' ||
        (frame.vehicle !== null && (!pose(frame.vehicle) ||
          (frame.vehicle.model != null && (typeof frame.vehicle.model !== 'string' || frame.vehicle.model.length > 128))))) {
      throw new Error('The replay contains an invalid frame.');
    }
    if (frame.playerBones != null) {
      const packed = frame.playerBones;
      if (!playerRig || typeof packed !== 'string' || packed.length !== playerRig.count * 64 ||
          !/^[a-z0-9+/]+$/i.test(packed)) throw new Error('Invalid player animation frame.');
      animationBytes += packed.length;
      if (animationBytes > BONE_PAYLOAD_LIMIT) throw new Error('Replay animation data is too large.');
    }
    prior = frame.tMs;
  }
  return { samples, playerRig };
}

function drawPlayback(timestamp) {
  if (!playing) return;
  try {
    const { samples, clock, start, ghost } = playing;
    const elapsed = clock ? clock.elapsed() : timestamp - start;
    if (elapsed > samples.at(-1).tMs + 350) {
      stopPlayback();
      api.ui.message('Replay finished.', 'ok');
      return;
    }
    while (playing.index + 1 < samples.length && samples[playing.index + 1].tMs <= elapsed) playing.index++;
    const before = samples[playing.index];
    const after = samples[playing.index + 1];
    const fraction = after ? Math.min(1, Math.max(0, (elapsed - before.tMs) / (after.tMs - before.tMs))) : 0;
    ghost.draw(before, after, fraction, timestamp);
    playing.frame = requestAnimationFrame(drawPlayback);
  } catch (err) {
    stopPlayback();
    api.log(err);
    api.ui.message('Replay projection failed. See the console.', 'error');
  }
}

function startPlayback({ samples, playerRig }, clock = null) {
  if (playing) stopPlayback();
  const models = ghosts.models();
  const legacyModel = legacySelection || (models.length === 1 ? models[0].id : null);
  const ghost = ghosts.createGhost({ playerRig, legacyModel });
  playing = { samples, clock, ghost, index: 0, start: performance.now() + 900, legacyModel };
  playing.frame = requestAnimationFrame(drawPlayback);
}

function stopPlayback() {
  if (!playing) return;
  cancelAnimationFrame(playing.frame);
  playing.ghost.dispose();
  playing = null;
}

function showReplayPicker() {
  if (picker) return;
  const panel = document.createElement('div');
  const choose = document.createElement('button');
  const cancel = document.createElement('button');
  const fileInput = document.createElement('input');
  panel.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);' +
    'z-index:2147483647;background:rgba(0,0,0,.86);color:#fff;border-radius:6px;padding:14px;' +
    'font:600 18px/1.2 ui-monospace,Menlo,Consolas,monospace;';
  choose.textContent = 'Choose replay JSON';
  cancel.textContent = 'Cancel';
  cancel.style.marginLeft = '8px';
  fileInput.type = 'file';
  fileInput.accept = '.json,application/json';
  fileInput.hidden = true;
  picker = panel;
  const close = () => { panel.remove(); picker = null; };
  choose.addEventListener('click', (event) => { if (!event.detail) fileInput.click(); });
  cancel.addEventListener('click', close);
  panel.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    // Suppress the compatibility mousedown so the mouse-lock mod leaves the pointer free.
    event.preventDefault();
    if (event.target === choose) fileInput.click();
    if (event.target === cancel) close();
  });
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    if (!file) return;
    close();
    try {
      if (file.size > 20_000_000) throw new Error('Replay file is too large.');
      const parsed = parseReplay(await file.text());
      if (recording) throw new Error('Stop recording before starting playback.');
      startPlayback(parsed);
      const hasIdentity = parsed.samples.some((frame) => frame.vehicle && Object.hasOwn(frame.vehicle, 'model'));
      api.ui.message(hasIdentity || playing.legacyModel ? 'Playing replay. Amber player, cyan car.'
        : 'Older replay: use /ghost car to select a model, or watch the wireframe.', 'ok');
    } catch (err) {
      api.ui.message(err.message, 'error');
    }
  });
  panel.append(choose, cancel, fileInput);
  document.body.appendChild(panel);
  if (document.pointerLockElement) document.exitPointerLock();
  choose.focus();
}

if (api.replays && api.flags.has('speedrun')) {
  const automaticRecord = api.flags.has('record');
  const automaticPlay = api.flags.has('play-best');
  let generation = 0;
  let pendingSave = Promise.resolve();
  let exporting = false;

  async function readBestReplay() {
    try {
      const { data, error } = await api.replays('best');
      if (error) throw new Error(error);
      return data ? parseReplay(data) : null;
    } catch (err) {
      api.log(err);
      return null;
    }
  }

  let best = automaticPlay ? readBestReplay() : Promise.resolve(null);
  api.events.on('speedrun:start', (clock) => {
    const current = ++generation;
    if (automaticRecord) {
      releaseRecording();
      beginRecording(clock);
    }
    if (automaticPlay) {
      void best.then((data) => {
        if (current !== generation) return;
        if (!data) {
          api.ui.message('No best replay yet. Finish a run with --record.', 'ok');
          return;
        }
        const playWhenReady = () => {
          if (current !== generation) return;
          if (!ghosts.hasPlayer()) {
            if (ghosts.status().startsWith('Waiting') || ghosts.isAttached()) requestAnimationFrame(playWhenReady);
            else api.ui.message(ghosts.status(), 'error');
            return;
          }
          try { startPlayback(data, clock); }
          catch (err) { api.log(err); api.ui.message('Could not play the best replay.', 'error'); }
        };
        playWhenReady();
      });
    }
  });

  api.events.on('speedrun:finish', ({ totalMs }) => {
    generation++;
    if (playing?.clock) stopPlayback();
    if (!recording?.clock) return;
    takeSample(true);
    const run = releaseRecording();
    if (run.failed || !run.samples.length) {
      api.ui.message('This run did not produce a complete replay.', 'error');
      return;
    }
    const data = serializeRecording(run, { totalMs, finished: new Date().toISOString() });
    pendingSave = api.replays('finish', data).then((result) => {
      if (result.error) throw new Error(result.error);
      api.ui.message(result.isBest ? 'Best ghost saved. F2 exports this replay.'
        : 'Replay ready. Press F2 to export.', 'ok');
    }).catch((err) => { api.log(err); api.ui.message('Could not save this speedrun replay.', 'error'); });
    if (automaticPlay) best = pendingSave.then(readBestReplay);
  });

  api.events.on('speedrun:reset', () => {
    generation++;
    if (recording?.clock) releaseRecording();
    if (playing?.clock) stopPlayback();
  });

  api.keys.register('export-replay', 'F2', {
    swallow: true,
    async onDown(e) {
      if (e.repeat || exporting) return;
      exporting = true;
      try {
        await pendingSave;
        const result = await api.replays('export');
        if (result.error) api.ui.message(result.error, 'error');
        else api.ui.message('Replay saved in replays/' + result.filename, 'ok');
      } catch (err) {
        api.log(err);
        api.ui.message('Could not export the replay.', 'error');
      } finally {
        exporting = false;
      }
    },
  });
}
