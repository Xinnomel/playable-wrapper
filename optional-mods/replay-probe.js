// ==SunnyMod==
// @id           replay-probe
// @name         Replay transform test
// @version      0.7.0
// @apiVersion   1
// @description  Record and preview player and car transforms on one Sunny Bay WebGL build.
// @flag         --record: --speedrun
// @flag         --play-best: --speedrun
// ==/SunnyMod==

// This exact local build's IL2CPP method and field layout.
const BUILD_HASH = '51565ebbc0fc821d0b0606f5a640587123fda7a5bd9cc8457add2db04c0c635f';
const BUILD_LENGTH = 22394900;
const HOOKS = new Map([[38265, 'replayPlayer'], [38703, 'replayCameraRig']]);
const FIELDS = { current: 36, nearby: 76, parked: 80, traffic: 84 };
const GETTERS = {
  replayTransform: 573, replayPosition: 641, replayRotation: 1099,
  replayMainCamera: 2543, replayProject: 43205,
  replaySharedMesh: 3604, replayVertices: 4532, replayTriangles: 13111,
  replayLocalToWorld: 4017, replayWorldToLocal: 7620,
  replayView: 5406, replayProjection: 5407,
  replayBones: 7278, replayBindPoses: 9302, replayBoneWeights: 44317,
  replayLinecast: 29394,
};
const SAMPLE_MS = 100;
const MAX_SAMPLES = 6000;
const MAX_BONES = 160;
const BONE_PAYLOAD_LIMIT = 12_000_000;

function readUint(bytes, cursor) {
  let value = 0;
  let shift = 0;
  while (cursor.offset < bytes.length && shift <= 28) {
    const byte = bytes[cursor.offset++];
    value += (byte & 127) * 2 ** shift;
    if (!(byte & 128)) return value;
    shift += 7;
  }
  throw new Error('Invalid WASM integer.');
}

function encodeUint(value) {
  const bytes = [];
  do {
    const chunk = value & 127;
    value >>>= 7;
    bytes.push(value ? chunk | 128 : chunk);
  } while (value);
  return Uint8Array.from(bytes);
}

function joinBytes(parts) {
  const output = new Uint8Array(parts.reduce((size, part) => size + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
}

function instrument(bytes) {
  const cursor = { offset: 8 };
  const sections = [bytes.subarray(0, 8)];
  const encoder = new TextEncoder();
  const globals = new Map();
  let imports;
  while (cursor.offset < bytes.length) {
    const id = bytes[cursor.offset++];
    const size = readUint(bytes, cursor);
    const body = bytes.subarray(cursor.offset, cursor.offset + size);
    cursor.offset += size;
    let payload = body;
    if (id === 2) {
      // This build imports functions only.
      imports = readUint(body, { offset: 0 });
    } else if (id === 6) {
      const start = { offset: 0 };
      const count = readUint(body, start);
      for (const name of HOOKS.values()) globals.set(name, count + globals.size);
      const mutableI32Zero = Uint8Array.of(0x7f, 1, 0x41, 0, 0x0b);
      payload = joinBytes([
        encodeUint(count + globals.size), body.subarray(start.offset),
        ...Array.from(globals, () => mutableI32Zero),
      ]);
    } else if (id === 7) {
      const start = { offset: 0 };
      const count = readUint(body, start);
      const additions = Object.entries(GETTERS).map(([name, index]) => [name, 0, index]);
      for (const [name, index] of globals) additions.push([name, 3, index]);
      const exports = additions.map(([name, kind, index]) => {
        const label = encoder.encode(name);
        return joinBytes([encodeUint(label.length), label, Uint8Array.of(kind), encodeUint(index)]);
      });
      payload = joinBytes([encodeUint(count + exports.length), body.subarray(start.offset), ...exports]);
    } else if (id === 10) {
      const start = { offset: 0 };
      const count = readUint(body, start);
      const replacements = [];
      let last = 0;
      for (let i = 0; i < count; i++) {
        const entry = start.offset;
        const length = readUint(body, start);
        const end = start.offset + length;
        const name = HOOKS.get(i + imports);
        if (name) {
          const locals = { offset: start.offset };
          const groups = readUint(body, locals);
          for (let group = 0; group < groups; group++) {
            readUint(body, locals);
            locals.offset++;
          }
          // Save the existing 'this' argument in a dedicated global.
          const hook = joinBytes([Uint8Array.of(0x20, 0, 0x24), encodeUint(globals.get(name))]);
          replacements.push(body.subarray(last, entry), encodeUint(length + hook.length),
            body.subarray(start.offset, locals.offset), hook);
          last = locals.offset;
        }
        start.offset = end;
      }
      payload = joinBytes([...replacements, body.subarray(last)]);
    }
    sections.push(Uint8Array.of(id), encodeUint(payload.length), payload);
  }
  return joinBytes(sections);
}

const nativeInstantiate = WebAssembly.instantiate;
const nativeStreaming = WebAssembly.instantiateStreaming;
let replay;
let probeStatus = 'Waiting for the game to load.';

async function loadForProbe(bytes, imports) {
  try {
    const hash = await crypto.subtle.digest('SHA-256', bytes);
    const hex = Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('');
    if (hex !== BUILD_HASH) {
      probeStatus = 'This game build is unsupported by the replay test.';
    } else {
      const patched = instrument(bytes);
      const result = await nativeInstantiate.call(WebAssembly, patched, imports);
      replay = result.instance.exports;
      probeStatus = 'Replay probe is ready.';
      return result;
    }
  } catch (err) {
    probeStatus = 'Replay probe could not attach. See the console.';
    api.log(err);
  }
  return nativeInstantiate.call(WebAssembly, bytes, imports);
}

WebAssembly.instantiate = function (source, imports) {
  if (source instanceof ArrayBuffer && source.byteLength === BUILD_LENGTH) {
    return loadForProbe(new Uint8Array(source), imports);
  }
  if (ArrayBuffer.isView(source) && source.byteLength === BUILD_LENGTH) {
    return loadForProbe(new Uint8Array(source.buffer, source.byteOffset, source.byteLength), imports);
  }
  return nativeInstantiate.apply(this, arguments);
};

if (nativeStreaming) {
  WebAssembly.instantiateStreaming = async function (source, imports) {
    const response = await source;
    if (!response.ok || !/\/SunnyBay-Playgama\.wasm(?:\.unityweb)?(?:[?#]|$)/i.test(response.url)) {
      return nativeStreaming.call(this, response, imports);
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength !== BUILD_LENGTH) {
      // Let Unity handle compression and its standard non-streaming fallback.
      return nativeStreaming.call(this, new Response(bytes, { headers: response.headers }), imports);
    }
    return loadForProbe(bytes, imports);
  };
}

let recording;
let lastCar = 0;

function sampleTransform(pointer, scratch) {
  const memory = new Uint32Array(replay.Vi.buffer);
  if (!pointer || pointer % 4 || pointer + 12 > memory.byteLength || !memory[(pointer + 8) / 4]) return null;
  const transform = replay.replayTransform(pointer, 0);
  if (!transform) return null;
  replay.replayPosition(scratch, transform, 0);
  const position = Array.from(new Float32Array(replay.Vi.buffer, scratch, 3));
  replay.replayRotation(scratch, transform, 0);
  const rotation = Array.from(new Float32Array(replay.Vi.buffer, scratch, 4));
  return [...position, ...rotation].every(Number.isFinite) ? { position, rotation } : null;
}

function sample() {
  if (!replay || !recording.scratch) return;
  const tMs = Math.round(recording.clock ? recording.clock.elapsed() : performance.now() - recording.started);
  if (recording.samples.length && tMs <= recording.samples.at(-1).tMs) return;
  const pointer = replay.replayPlayer.value >>> 0;
  const player = sampleTransform(pointer, recording.scratch);
  if (!player) return;
  const heap = new Uint32Array(replay.Vi.buffer);
  const field = (offset) => heap[(pointer + offset) / 4] || 0;
  const occupied = field(FIELDS.current);
  const nearbyVehicle = field(FIELDS.nearby);
  const parked = field(FIELDS.parked);
  const nearby = nearbyVehicle || parked || field(FIELDS.traffic);
  if (occupied) {
    lastCar = occupied;
    rememberCar(occupied);
  }
  const trackedCar = occupied || lastCar || nearby;
  const vehicle = sampleTransform(trackedCar, recording.scratch);
  if (lastCar && !occupied && !vehicle) lastCar = 0;
  const sample = {
    tMs,
    player,
    vehicle: vehicle ? {
      ...vehicle,
      source: occupied ? 'occupied' : lastCar ? 'last-driven' : 'nearby',
      model: carIdentity(trackedCar, !occupied && !lastCar && !nearbyVehicle && parked === trackedCar)?.id ?? null,
    } : null,
    inVehicle: Boolean(occupied),
  };
  capturePlayerAnimation(pointer, sample);
  recording.samples.push(sample);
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
  if (!run || !replay || run.clock?.paused() || run.failed) return;
  try {
    run.scratch ||= replay.ij(128);
    if (!run.scratch) throw new Error('Could not allocate replay sampling space.');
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
  lastCar = 0;
  recording = {
    clock, scratch: 0, started: performance.now(), samples: [], intervalMs: SAMPLE_MS,
    animationBytes: 0, animatedFrames: 0, interval: setInterval(takeSample, SAMPLE_MS),
  };
  takeSample(true);
}

function releaseRecording() {
  const run = recording;
  if (!run) return null;
  clearInterval(run.interval);
  if (run.scratch) replay.jj(run.scratch);
  recording = null;
  return run;
}

function serializeRecording(run, metadata = {}) {
  const { samples, playerRig, animatedFrames } = run;
  return JSON.stringify({
    format: 'sunnybay-replay-probe-v1', sampleMs: run.intervalMs, build: BUILD_HASH,
    playerRig: animatedFrames ? { count: playerRig.bones.length, signature: playerRig.signature } : undefined,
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

let throughWalls = api.storage.get('player-through-walls', true) !== false;

function ghostCommand(args) {
  if (args[0] === 'walls') {
    if (args.length > 2 || (args[1] && args[1] !== 'on' && args[1] !== 'off')) {
      return { error: 'Usage: /ghost walls [on | off]' };
    }
    if (args[1]) {
      throughWalls = args[1] === 'on';
      api.storage.set('player-through-walls', throughWalls);
      if (playing) playing.visibilityAt = undefined;
    }
    return throughWalls ? 'Player ghost shows through walls.' : 'Player ghost hides behind walls.';
  }
  if (args[0] === 'folder') {
    if (!api.replays) return { error: 'The replays folder requires the updated wrapper.' };
    return api.replays('folder').then((result) => result.error ? result : 'Opened the replays folder.');
  }
  if (args[0] === 'car') {
    if (!replay) return { error: probeStatus };
    try {
      const player = replay.replayPlayer.value >>> 0;
      const vehicle = player && heapPointer(player, FIELDS.current);
      legacySelection = rememberCar(vehicle, true);
      return 'Saved ' + carModels.get(legacySelection).name + ' and selected it for older replays.';
    } catch (err) {
      api.log(err);
      return { error: err.message || 'Could not capture this car model.' };
    }
  }
  if (args[0] === 'models') {
    return carModels.size ? 'Saved models: ' + [...carModels.values()].map((model) => model.name).join(', ')
      : 'Drive a car to save its model automatically.';
  }
  if (args[0] === 'play') {
    if (recording) return { error: 'Stop recording before starting playback.' };
    if (!replay) return { error: probeStatus };
    if (!replay.replayPlayer.value) return { error: 'Enter gameplay before starting playback.' };
    showReplayPicker();
    return;
  }
  if (args[0] === 'stop' && playing) {
    stopPlayback();
    return 'Replay stopped.';
  }
  if (!args.length || args[0] === 'status') {
    return recording ? 'Replay samples: ' + recording.samples.length : playing ? 'Replay playing.' : probeStatus;
  }
  if (args[0] === 'stop') {
    if (recording?.clock) return { error: 'Automatic recording stops when the run finishes.' };
    return recording ? exportRecording() : { error: 'No replay is recording.' };
  }
  if (args[0] !== 'record') return { error: 'Usage: /ghost [status | record | car | models | play | stop | walls | folder]' };
  if (recording || playing) return { error: 'Use /ghost stop before starting another replay.' };
  if (!replay) return { error: probeStatus };
  if (!replay.replayPlayer.value) return { error: 'Enter gameplay first so the probe can find the player.' };
  beginRecording();
  return 'Recording player animation and car movement. Use /ghost stop to export.';
}
api.commands.register('ghost', ghostCommand, 'record, play, or configure a replay ghost');
api.commands.register('replay', ghostCommand, 'alias for /ghost');

// A transparent world-space preview projected through Unity's real camera.
const CAR_POINTS = [
  [-0.85, 0.12, -1.75], [0.85, 0.12, -1.75], [0.85, 0.12, 1.75], [-0.85, 0.12, 1.75],
  [-0.85, 0.75, -1.75], [0.85, 0.75, -1.75], [0.85, 0.75, 1.75], [-0.85, 0.75, 1.75],
  [-0.7, 1.25, -0.85], [0.7, 1.25, -0.85], [0.7, 1.25, 0.65], [-0.7, 1.25, 0.65],
  [0, 0.78, 2.0],
];
const CAR_EDGES = [
  [0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7],
  [8,9],[9,10],[10,11],[11,8],[4,8],[5,9],[6,10],[7,11],[6,12],[7,12],
];
const PLAYER_EDGES = [[0,1],[1,2],[2,3],[1,4],[4,5],[5,6],[4,7],[7,8],[2,9],[2,10],[9,11],[11,10]];
const WALKING_POINTS = [
  [0,1.4,0],[0,1.2,0],[-0.22,1.1,0],[-0.32,0.75,0],[0,0.75,0],[-0.16,0.4,0],
  [-0.17,0.05,0],[0.16,0.4,0],[0.17,0.05,0],[-0.16,1.1,0],[0.16,1.1,0],[0,1.45,0],
];
const SEATED_POINTS = [
  [0,0.97,0],[0,0.78,0],[-0.20,0.67,0],[-0.22,0.48,0.35],[0,0.31,0],[-0.14,0.29,0.26],
  [-0.14,0.09,0.38],[0.14,0.29,0.26],[0.14,0.09,0.38],[-0.14,0.67,0],[0.14,0.67,0],[0,1.02,0],
];

let playing;
let picker;
const vector = (value, length) => Array.isArray(value) && value.length === length && value.every(Number.isFinite);
const pose = (value) => value && vector(value.position, 3) && vector(value.rotation, 4) &&
  Math.abs(Math.hypot(...value.rotation) - 1) < 0.05;

function parseReplay(text) {
  const { format, build, samples, playerRig } = JSON.parse(text);
  if (format !== 'sunnybay-replay-probe-v1' || build !== BUILD_HASH ||
      !Array.isArray(samples) || !samples.length || samples.length > MAX_SAMPLES) {
    throw new Error('Choose a replay recorded by this probe on the same game build.');
  }
  if (playerRig != null && (!Number.isInteger(playerRig.count) || playerRig.count < 1 ||
      playerRig.count > MAX_BONES || !/^[0-9a-f]{1,8}$/.test(playerRig.signature))) {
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

function blendPose(a, b, fraction) {
  if (!a || !b || fraction <= 0) return a;
  const sign = a.rotation.reduce((sum, value, i) => sum + value * b.rotation[i], 0) < 0 ? -1 : 1;
  const rotation = a.rotation.map((value, i) => value + (sign * b.rotation[i] - value) * fraction);
  const norm = Math.hypot(...rotation);
  return {
    position: a.position.map((value, i) => value + (b.position[i] - value) * fraction),
    rotation: rotation.map((value) => value / norm),
  };
}

function worldPoint({ position, rotation }, [x, y, z]) {
  const [qx, qy, qz, qw] = rotation;
  const tx = 2 * (qy * z - qz * y);
  const ty = 2 * (qz * x - qx * z);
  const tz = 2 * (qx * y - qy * x);
  return [
    position[0] + x + qw * tx + qy * tz - qz * ty,
    position[1] + y + qw * ty + qz * tx - qx * tz,
    position[2] + z + qw * tz + qx * ty - qy * tx,
  ];
}

function drawShape(ctx, points, edges, transform, project, color) {
  if (!transform) return;
  const projected = points.map((point) => project(worldPoint(transform, point)));
  ctx.beginPath();
  for (const [a, b] of edges) {
    if (!projected[a] || !projected[b]) continue;
    ctx.moveTo(...projected[a]);
    ctx.lineTo(...projected[b]);
  }
  ctx.strokeStyle = color;
  ctx.stroke();
}

function drawPlayback(timestamp) {
  if (!playing) return;
  try {
    const { canvas, context, samples, scratch } = playing;
    const elapsed = playing.clock ? playing.clock.elapsed() : timestamp - playing.start;
    if (elapsed > samples.at(-1).tMs + 350) {
      stopPlayback();
      api.ui.message('Replay finished.', 'ok');
      return;
    }
    const surface = document.querySelector('#unity-canvas');
    const rect = surface?.getBoundingClientRect();
    if (rect?.width && rect.height && surface.width && surface.height) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(rect.width * dpr));
      const height = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      Object.assign(canvas.style, {
        left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px',
      });
      context.setTransform(width / rect.width, 0, 0, height / rect.height, 0, 0);
      context.clearRect(0, 0, rect.width, rect.height);
      context.lineWidth = 2.5;
      context.lineJoin = 'round';
      context.shadowColor = '#101820';
      context.shadowBlur = 4;

      const rig = replay.replayCameraRig.value >>> 0;
      const heap = new Uint32Array(replay.Vi.buffer);
      const rigCamera = rig && heap[(rig + 8) / 4] && heap[(rig + 20) / 4];
      const camera = (rigCamera && heap[(rigCamera + 8) / 4] && rigCamera) || replay.replayMainCamera(0);
      if (camera) {
        while (playing.index + 1 < samples.length && samples[playing.index + 1].tMs <= elapsed) playing.index++;
        const a = samples[playing.index];
        const b = samples[playing.index + 1];
        const fraction = b ? Math.min(1, Math.max(0, (elapsed - a.tMs) / (b.tMs - a.tMs))) : 0;
        const project = (point) => {
          new Float32Array(replay.Vi.buffer, scratch, 3).set(point);
          replay.replayProject(scratch + 16, camera, scratch, 0);
          const [x, y, depth] = new Float32Array(replay.Vi.buffer, scratch + 16, 3);
          if (depth <= 0.1 || !Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(depth)) return null;
          return [x * rect.width / surface.width, rect.height - y * rect.height / surface.height];
        };
        const car = blendPose(a.vehicle, b?.vehicle, fraction);
        if (a.vehicle) selectPlaybackModel(Object.hasOwn(a.vehicle, 'model') ? a.vehicle.model : playing.legacyModel);
        if (playing.car) {
          try {
            drawCar(playing.car, car, camera, scratch, rect, width, height);
          } catch (err) {
            api.log(err);
            removeCarOverlay(playing.car);
            playing.car = null;
            api.ui.message('Car model unavailable. Showing the wireframe.', 'error');
          }
        }
        if (!playing.car) drawShape(context, CAR_POINTS, CAR_EDGES, car, project, '#60edff');
        const playerFraction = b?.inVehicle === a.inVehicle ? fraction : 0;
        const player = blendPose(a.player, b?.player, playerFraction);
        if (playerVisible(player, a.inVehicle, camera, scratch, timestamp)) {
          if (!drawAnimatedPlayer(a, b, playerFraction, player, camera, scratch, rect, width, height)) {
            drawShape(context, a.inVehicle ? SEATED_POINTS : WALKING_POINTS, PLAYER_EDGES, player, project, '#ffd580');
          }
        } else if (playing.player) {
          drawCar(playing.player.overlay, null, camera, scratch, rect, width, height);
        }
      }
    }
    playing.frame = requestAnimationFrame(drawPlayback);
  } catch (err) {
    stopPlayback();
    api.log(err);
    api.ui.message('Replay projection failed. See the console.', 'error');
  }
}

function startPlayback({ samples, playerRig }, clock = null) {
  if (playing) stopPlayback();
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not create the replay overlay.');
  const scratch = replay.ij(128);
  if (!scratch) throw new Error('Could not allocate replay playback space.');
  canvas.style.cssText = 'position:fixed;pointer-events:none;z-index:2147483646;';
  document.body.appendChild(canvas);
  playing = {
    canvas, context, samples, scratch, clock, index: 0, start: performance.now() + 900,
    legacyModel: legacySelection || (carModels.size === 1 ? carModels.keys().next().value : null),
  };
  if (playerRig) {
    try {
      const skin = getPlayerSkin(replay.replayPlayer.value >>> 0, playerRig);
      playing.player = { ...skin, overlay: createCarOverlay(skin, true), cache: new Map() };
    } catch (err) {
      api.log(err);
      api.ui.message('Player model unavailable with this rig. Showing the wireframe.', 'error');
    }
  }
  playing.frame = requestAnimationFrame(drawPlayback);
}

function stopPlayback() {
  if (!playing) return;
  cancelAnimationFrame(playing.frame);
  playing.canvas.remove();
  removeCarOverlay(playing.car);
  removeCarOverlay(playing.player?.overlay);
  replay.jj(playing.scratch);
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

const carModels = new Map();
let legacySelection;
const failedCaptures = new Map();
const storedModels = api.storage.get('car-models', []);
if (Array.isArray(storedModels)) {
  for (const model of storedModels.slice(0, 24)) {
    if (!model || typeof model.id !== 'string' || typeof model.name !== 'string' ||
        !Array.isArray(model.vertices) || model.vertices.length > 300_000 ||
        !Array.isArray(model.triangles) || model.triangles.length > 600_000) continue;
    carModels.set(model.id, {
      ...model,
      vertices: Float32Array.from(model.vertices),
      triangles: Uint32Array.from(model.triangles),
    });
  }
}

function selectPlaybackModel(id) {
  const model = carModels.get(id);
  if (!model && !playing.car) return;
  if (playing.model === id) return;
  removeCarOverlay(playing.car);
  playing.car = null;
  playing.model = id;
  if (model) {
    try { playing.car = createCarOverlay(model); }
    catch (err) { api.log(err); }
  }
}

function carIdentity(vehicle, parked = false) {
  if (!validUnityObject(vehicle)) return null;
  const pointer = heapPointer(vehicle, parked ? 40 : 20);
  const length = pointer && heapPointer(pointer, 8);
  if (!length || length > 128 || pointer % 4 || pointer + 12 + length * 2 > replay.Vi.buffer.byteLength) return null;
  const chars = new Uint16Array(replay.Vi.buffer, pointer + 12, length);
  const name = String.fromCharCode(...chars).trim();
  return name ? { id: name.toLowerCase(), name } : null;
}

function rememberCar(vehicle, manual = false) {
  const identity = carIdentity(vehicle);
  if (!identity) {
    if (manual) throw new Error('Sit in the car you want to use, then type /ghost car.');
    return null;
  }
  const { id } = identity;
  if (!manual && (carModels.has(id) || carModels.size >= 24 ||
      (failedCaptures.get(id) ?? 0) > performance.now())) return id;
  if (carModels.size >= 24 && !carModels.has(id)) throw new Error('The local model library is full.');
  try {
    const model = { ...identity, ...captureCar(vehicle) };
    carModels.set(id, model);
    api.storage.set('car-models', [...carModels.values()].map(({ id, name, vertices, triangles }) => ({
      id, name, vertices: Array.from(vertices), triangles: Array.from(triangles),
    })));
    failedCaptures.delete(id);
    return id;
  } catch (err) {
    if (manual) throw err;
    failedCaptures.set(id, performance.now() + 30_000);
    api.log(err);
    return id;
  }
}

setInterval(() => {
  if (!replay || document.hidden) return;
  const player = replay.replayPlayer.value >>> 0;
  if (validUnityObject(player)) rememberCar(heapPointer(player, FIELDS.current));
}, 500);

function heapPointer(base, offset) {
  const heap = new Uint32Array(replay.Vi.buffer);
  return heap[(base + offset) / 4] || 0;
}

function validUnityObject(pointer) {
  return pointer > 0 && pointer % 4 === 0 && Boolean(heapPointer(pointer, 8));
}

function readIl2CppArray(pointer, Type, width, limit) {
  if (!pointer || pointer % 4) throw new Error('The car mesh did not expose readable data.');
  const length = heapPointer(pointer, 12);
  if (!length || length > limit || pointer + 16 + length * width * Type.BYTES_PER_ELEMENT > replay.Vi.buffer.byteLength) {
    throw new Error('The car mesh has an unsupported array layout.');
  }
  return new Type(replay.Vi.buffer, pointer + 16, length * width).slice();
}

function transformPoint(matrix, x, y, z) {
  return [
    matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12],
    matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13],
    matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14],
  ];
}

function captureCar(vehicle) {
  const visual = heapPointer(vehicle, 28);
  const renderer = visual && heapPointer(visual, 20);
  if (!validUnityObject(renderer)) throw new Error('This vehicle did not expose a skinned car model.');

  const mesh = replay.replaySharedMesh(renderer, 0);
  if (!validUnityObject(mesh)) throw new Error('Could not find the car’s shared mesh.');
  const vertices = readIl2CppArray(replay.replayVertices(mesh, 0), Float32Array, 3, 100_000);
  const triangles = readIl2CppArray(replay.replayTriangles(mesh, 0), Uint32Array, 1, 600_000);
  if (!vertices.every(Number.isFinite) || triangles.length % 3 ||
      !triangles.every((i) => i < vertices.length / 3)) {
    throw new Error('The car mesh failed geometry validation.');
  }

  const root = replay.replayTransform(vehicle, 0);
  const meshTransform = replay.replayTransform(renderer, 0);
  if (!validUnityObject(root) || !validUnityObject(meshTransform)) throw new Error('Car transforms are unavailable.');
  const scratch = replay.ij(128);
  if (!scratch) throw new Error('Could not allocate car transform space.');
  try {
    replay.replayLocalToWorld(scratch, meshTransform, 0);
    replay.replayWorldToLocal(scratch + 64, root, 0);
    const rendererToWorld = new Float32Array(replay.Vi.buffer, scratch, 16);
    const worldToVehicle = new Float32Array(replay.Vi.buffer, scratch + 64, 16);
    for (let i = 0; i < vertices.length; i += 3) {
      const world = transformPoint(rendererToWorld, vertices[i], vertices[i + 1], vertices[i + 2]);
      vertices.set(transformPoint(worldToVehicle, ...world), i);
    }
  } finally {
    replay.jj(scratch);
  }
  if (!vertices.every((n) => Number.isFinite(n) && Math.abs(n) < 50)) {
    throw new Error('The car mesh is not in the expected vehicle coordinates.');
  }
  return { vertices, triangles };
}

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
}

function createCarOverlay({ vertices, triangles }, player = false) {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;pointer-events:none;opacity:0.5;z-index:' +
    (player ? '2147483646' : '2147483645') + ';';
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!gl) throw new Error('WebGL2 is unavailable for the car preview.');
  const vertex = compileShader(gl, gl.VERTEX_SHADER, `#version 300 es
    in vec3 vertex;
    uniform vec3 origin;
    uniform vec4 rotation;
    uniform mat4 viewMatrix;
    uniform mat4 projectionMatrix;
    out vec3 surface;
    void main() {
      vec3 t = 2.0 * cross(rotation.xyz, vertex);
      surface = origin + vertex + rotation.w * t + cross(rotation.xyz, t);
      gl_Position = projectionMatrix * viewMatrix * vec4(surface, 1.0);
    }`);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float;
    in vec3 surface;
    out vec4 color;
    uniform vec3 tint;
    void main() {
      vec3 normal = normalize(cross(dFdx(surface), dFdy(surface)));
      float shade = 0.56 + 0.44 * abs(dot(normal, normalize(vec3(0.25, 1.0, 0.65))));
      color = vec4(tint * shade, 1.0);
    }`);
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.uniform3fv(gl.getUniformLocation(program, 'tint'), player ? [1, 0.74, 0.28] : [0.22, 0.83, 1]);

  const vertexBuffer = gl.createBuffer();
  const indexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, player ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
  const location = gl.getAttribLocation(program, 'vertex');
  gl.enableVertexAttribArray(location);
  gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangles, gl.STATIC_DRAW);
  const uniforms = Object.fromEntries(['origin', 'rotation', 'viewMatrix', 'projectionMatrix'].map((name) =>
    [name, gl.getUniformLocation(program, name)]));
  document.body.appendChild(canvas);
  return { canvas, gl, uniforms, count: triangles.length, vertexBuffer, indexBuffer, program };
}

function drawCar({ canvas, gl, uniforms, count }, pose, camera, scratch, rect, width, height) {
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  Object.assign(canvas.style, {
    left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px',
  });
  gl.viewport(0, 0, width, height);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  if (!pose) return;

  replay.replayView(scratch, camera, 0);
  replay.replayProjection(scratch + 64, camera, 0);
  gl.uniformMatrix4fv(uniforms.viewMatrix, false, new Float32Array(replay.Vi.buffer, scratch, 16));
  gl.uniformMatrix4fv(uniforms.projectionMatrix, false, new Float32Array(replay.Vi.buffer, scratch + 64, 16));
  gl.uniform3fv(uniforms.origin, pose.position);
  gl.uniform4fv(uniforms.rotation, pose.rotation);
  gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
}

function removeCarOverlay(car) {
  if (!car) return;
  car.gl.deleteBuffer(car.vertexBuffer);
  car.gl.deleteBuffer(car.indexBuffer);
  car.gl.deleteProgram(car.program);
  car.canvas.remove();
}

// Replays store sampled bone poses. Each installation reads its own local skin.
function getPlayerRig(player) {
  const rig = heapPointer(player, 16);
  const renderer = rig && heapPointer(rig, 36);
  if (!validUnityObject(renderer)) throw new Error('Player skin renderer is unavailable.');
  const mesh = replay.replaySharedMesh(renderer, 0);
  if (!validUnityObject(mesh)) throw new Error('Player skin mesh is unavailable.');
  const bones = readIl2CppArray(replay.replayBones(renderer, 0), Uint32Array, 1, MAX_BONES);
  const bind = readIl2CppArray(replay.replayBindPoses(mesh, 0), Float32Array, 16, MAX_BONES);
  if (bind.length !== bones.length * 16 || !bind.every(Number.isFinite)) {
    throw new Error('Unexpected player bind poses.');
  }
  let hash = 2166136261;
  for (const word of new Uint32Array(bind.buffer)) hash = Math.imul(hash ^ word, 16777619);
  return { renderer, mesh, bones, bind, signature: (hash >>> 0).toString(16) };
}

function multiplyAffine(out, offset, left, right, rightOffset = 0, rightStride = 4) {
  for (let column = 0; column < 4; column++) {
    const start = rightOffset + column * rightStride;
    const x = right[start], y = right[start + 1], z = right[start + 2];
    for (let row = 0; row < 3; row++) {
      out[offset + column * 3 + row] =
        left[row] * x + left[rightStride + row] * y + left[2 * rightStride + row] * z +
        (column === 3 ? left[3 * rightStride + row] : 0);
    }
  }
}

function capturePlayerAnimation(player, sample) {
  if (recording.animationFailed) return;
  try {
    const rig = recording.playerRig ??= getPlayerRig(player);
    if (heapPointer(heapPointer(player, 16), 36) !== rig.renderer) {
      throw new Error('Player model changed during the recording.');
    }
    const root = replay.replayTransform(player, 0);
    if (!validUnityObject(root)) throw new Error('Player root transform is unavailable.');
    const { scratch } = recording;
    replay.replayWorldToLocal(scratch, root, 0);
    const rootInverse = new Float32Array(replay.Vi.buffer, scratch, 16).slice();
    const transforms = new Float32Array(rig.bones.length * 12);
    for (let i = 0; i < rig.bones.length; i++) {
      const bone = rig.bones[i];
      if (!validUnityObject(bone)) throw new Error('A player bone is unavailable.');
      replay.replayLocalToWorld(scratch + 64, bone, 0);
      multiplyAffine(transforms, i * 12, rootInverse, new Float32Array(replay.Vi.buffer, scratch + 64, 16));
    }
    if (!transforms.every(Number.isFinite)) throw new Error('Invalid player bone transform.');
    const packed = btoa(String.fromCharCode(...new Uint8Array(transforms.buffer)));
    if (recording.animationBytes + packed.length > BONE_PAYLOAD_LIMIT) {
      recording.animationLimit = true;
      return;
    }
    recording.animationBytes += packed.length;
    recording.animatedFrames++;
    sample.playerBones = packed;
  } catch (err) {
    recording.animationFailed = true;
    api.log(err);
    api.ui.message('Player animation capture unavailable. Recording the replay paths.', 'error');
  }
}

function getPlayerSkin(player, expected) {
  const rig = getPlayerRig(player);
  if (rig.bones.length !== expected.count || rig.signature !== expected.signature) {
    throw new Error('The current player rig differs from the recorded rig.');
  }
  const vertices = readIl2CppArray(replay.replayVertices(rig.mesh, 0), Float32Array, 3, 100_000);
  const triangles = readIl2CppArray(replay.replayTriangles(rig.mesh, 0), Uint32Array, 1, 600_000);
  const packed = readIl2CppArray(replay.replayBoneWeights(rig.mesh, 0), Uint32Array, 8, 100_000);
  const weights = new Float32Array(packed.buffer);
  if (!vertices.every(Number.isFinite) || triangles.length % 3 ||
      !triangles.every((i) => i < vertices.length / 3) || packed.length !== vertices.length / 3 * 8) {
    throw new Error('The player mesh has an unexpected layout.');
  }
  for (let i = 0; i < packed.length; i += 8) {
    let sum = 0;
    for (let j = 0; j < 4; j++) {
      const weight = weights[i + j];
      if (!Number.isFinite(weight) || weight < 0 || (weight && packed[i + 4 + j] >= rig.bones.length)) {
        throw new Error('Invalid player skin weights.');
      }
      sum += weight;
    }
    if (Math.abs(sum - 1) > 0.05) throw new Error('Invalid player skin weight total.');
  }
  return { ...rig, vertices, triangles, packed, weights, blended: new Float32Array(vertices.length) };
}

function skinFrame(skin, packedBones) {
  const decoded = Uint8Array.from(atob(packedBones), (character) => character.charCodeAt(0));
  const poses = new Float32Array(decoded.buffer);
  if (!poses.every((n) => Number.isFinite(n) && Math.abs(n) < 10000)) throw new Error('Invalid replay bone pose.');
  const matrices = new Float32Array(poses.length);
  for (let i = 0; i < skin.bones.length; i++) {
    // Left side is a compressed 3x4 matrix; the bind pose is Unity's 4x4 column-major layout.
    const local = poses.subarray(i * 12, (i + 1) * 12);
    for (let col = 0; col < 4; col++) {
      const index = i * 16 + col * 4;
      for (let row = 0; row < 3; row++) {
        matrices[i * 12 + col * 3 + row] = local[row] * skin.bind[index] +
          local[row + 3] * skin.bind[index + 1] + local[row + 6] * skin.bind[index + 2] +
          local[row + 9] * skin.bind[index + 3];
      }
    }
  }
  const out = new Float32Array(skin.vertices.length);
  for (let i = 0, j = 0; i < out.length; i += 3, j += 8) {
    const x = skin.vertices[i], y = skin.vertices[i + 1], z = skin.vertices[i + 2];
    for (let k = 0; k < 4; k++) {
      const weight = skin.weights[j + k];
      if (!weight) continue;
      const offset = skin.packed[j + 4 + k] * 12;
      for (let row = 0; row < 3; row++) {
        out[i + row] += weight * (x * matrices[offset + row] + y * matrices[offset + 3 + row] +
          z * matrices[offset + 6 + row] + matrices[offset + 9 + row]);
      }
    }
  }
  return out;
}

function drawAnimatedPlayer(a, b, fraction, pose, camera, scratch, rect, width, height) {
  const skin = playing.player;
  if (!skin) return false;
  try {
    if (!a.playerBones) {
      drawCar(skin.overlay, null, camera, scratch, rect, width, height);
      return false;
    }
    const getFrame = (sample) => {
      if (!skin.cache.has(sample)) {
        if (skin.cache.size >= 2) skin.cache.delete(skin.cache.keys().next().value);
        skin.cache.set(sample, skinFrame(skin, sample.playerBones));
      }
      return skin.cache.get(sample);
    };
    let vertices = getFrame(a);
    if (fraction > 0 && b?.playerBones) {
      const next = getFrame(b);
      for (let i = 0; i < vertices.length; i++) skin.blended[i] = vertices[i] + (next[i] - vertices[i]) * fraction;
      vertices = skin.blended;
    }
    const { gl, vertexBuffer } = skin.overlay;
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, vertices);
    drawCar(skin.overlay, pose, camera, scratch, rect, width, height);
    return true;
  } catch (err) {
    api.log(err);
    removeCarOverlay(skin.overlay);
    playing.player = null;
    return false;
  }
}


// Sunny Bay's camera sight test uses this mask for world obstructions.
const SIGHT_MASK = 9984;
const IGNORE_TRIGGERS = 1;

function playerVisible(pose, seated, camera, scratch, timestamp) {
  if (throughWalls || playing.visibilityFailed) return true;
  if (playing.visibilityAt !== undefined && timestamp - playing.visibilityAt < 50 &&
      playing.visibilitySeat === seated) return playing.playerVisible;

  try {
    const transform = replay.replayTransform(camera, 0);
    if (!validUnityObject(transform)) return true;
    replay.replayPosition(scratch, transform, 0);
    const heights = seated ? [0.35, 0.65, 0.95] : [0.35, 0.85, 1.35];
    playing.playerVisible = heights.some((height) => {
      const target = worldPoint(pose, [0, height, 0]);
      new Float32Array(replay.Vi.buffer, scratch + 16, 3).set(target);
      return !replay.replayLinecast(scratch, scratch + 16, SIGHT_MASK, IGNORE_TRIGGERS, 0);
    });
    playing.visibilityAt = timestamp;
    playing.visibilitySeat = seated;
    return playing.playerVisible;
  } catch (err) {
    playing.visibilityFailed = true;
    api.log(err);
    api.ui.message('Wall visibility test failed. Showing the player ghost.', 'error');
    return true;
  }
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
          if (!replay || !replay.replayPlayer.value) {
            if (probeStatus.startsWith('Waiting') || replay) requestAnimationFrame(playWhenReady);
            else api.ui.message(probeStatus, 'error');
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
