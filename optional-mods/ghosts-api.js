// ==SunnyMod==
// @id           ghosts-api
// @name         Ghosts API
// @version      1.1.1
// @apiVersion   1
// @description  Samples local actors and renders collision-free ghosts for other mods.
// @dependencies unity-hook-api
// ==/SunnyMod==

let hooks;
api.events.emit('unity-hook-api:request', (service) => { hooks = service; });
if (!hooks) throw new Error('Unity Hook API is unavailable.');

const { fields: FIELDS, sampleTransform, heapPointer, validUnityObject, readIl2CppArray,
  transformPoint, carIdentity, captureCar } = hooks;
const MAX_BONES = 160;
let replay;
hooks.onAttached((exports) => { replay = exports; });

function createSampler() {
  const capture = { scratch: 0 };
  let lastCar = 0;
  let disposed = false;
  return {
    sample() {
      if (!replay || disposed) return null;
      const pointer = replay.replayPlayer.value >>> 0;
      if (!pointer) return null;
      capture.scratch ||= replay.ij(128);
      if (!capture.scratch) throw new Error('Could not allocate ghost sampling space.');
      const player = sampleTransform(pointer, capture.scratch);
      if (!player) return null;
      const field = (offset) => heapPointer(pointer, offset);
      const occupied = field(FIELDS.current);
      const nearbyVehicle = field(FIELDS.nearby);
      const parked = field(FIELDS.parked);
      const nearby = nearbyVehicle || parked || field(FIELDS.traffic);
      if (occupied) {
        lastCar = occupied;
        rememberCar(occupied);
      }
      const trackedCar = occupied || lastCar || nearby;
      const vehicle = sampleTransform(trackedCar, capture.scratch);
      if (lastCar && !occupied && !vehicle) lastCar = 0;
      const frame = {
        player,
        vehicle: vehicle ? {
          ...vehicle,
          source: occupied ? 'occupied' : lastCar ? 'last-driven' : 'nearby',
          model: carIdentity(trackedCar, !occupied && !lastCar && !nearbyVehicle && parked === trackedCar)?.id ?? null,
        } : null,
        inVehicle: Boolean(occupied),
      };
      capturePlayerAnimation(capture, pointer, frame);
      return frame;
    },
    playerRig() {
      const rig = capture.playerRig;
      return rig ? { count: rig.bones.length, signature: rig.signature } : null;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (capture.scratch) replay.jj(capture.scratch);
    },
  };
}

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
const SOLID_VEHICLE_FALLBACK = {
  vertices: Float32Array.from(CAR_POINTS.flat()),
  triangles: Uint32Array.of(
    0,1,2, 0,2,3, 0,4,5, 0,5,1, 1,5,6, 1,6,2, 2,6,7, 2,7,3, 3,7,4, 3,4,0,
    4,5,9, 4,9,8, 5,6,10, 5,10,9, 6,7,12, 6,7,11, 6,11,10, 7,4,8, 7,8,11,
    8,9,10, 8,10,11,
  ),
};
const PLAYER_GHOST_SCALE = 0.92;
const PLAYER_EDGES = [[0,1],[1,2],[2,3],[1,4],[4,5],[5,6],[4,7],[7,8],[2,9],[2,10],[9,11],[11,10]];
const WALKING_POINTS = [
  [0,1.4,0],[0,1.2,0],[-0.22,1.1,0],[-0.32,0.75,0],[0,0.75,0],[-0.16,0.4,0],
  [-0.17,0.05,0],[0.16,0.4,0],[0.17,0.05,0],[-0.16,1.1,0],[0.16,1.1,0],[0,1.45,0],
];
const SEATED_POINTS = [
  [0,0.97,0],[0,0.78,0],[-0.20,0.67,0],[-0.22,0.48,0.35],[0,0.31,0],[-0.14,0.29,0.26],
  [-0.14,0.09,0.38],[0.14,0.29,0.26],[0.14,0.09,0.38],[-0.14,0.67,0],[0.14,0.67,0],[0,1.02,0],
];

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

function drawShape(ctx, points, edges, transform, project, color, scale = 1) {
  if (!transform) return;
  const projected = points.map(([x, y, z]) => project(worldPoint(transform, [x * scale, y * scale, z * scale])));
  ctx.beginPath();
  for (const [a, b] of edges) {
    if (!projected[a] || !projected[b]) continue;
    ctx.moveTo(...projected[a]);
    ctx.lineTo(...projected[b]);
  }
  ctx.strokeStyle = color;
  ctx.stroke();
}

function drawGhost(ghost, a, b, fraction, timestamp) {
  if (ghost.disposed) return;
  const { canvas, context, scratch } = ghost;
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
      const projectRaw = (point) => {
        new Float32Array(replay.Vi.buffer, scratch, 3).set(point);
        replay.replayProject(scratch + 16, camera, scratch, 0);
        const [x, y, depth] = new Float32Array(replay.Vi.buffer, scratch + 16, 3);
        if (![x, y, depth].every(Number.isFinite)) return null;
        return [x * rect.width / surface.width, rect.height - y * rect.height / surface.height, depth];
      };
      const project = (point) => {
        const projected = projectRaw(point);
        return projected && projected[2] > 0.1 ? projected.slice(0, 2) : null;
      };
      const car = blendPose(a.vehicle, b?.vehicle, fraction);
      if (a.vehicle) selectPlaybackModel(ghost, Object.hasOwn(a.vehicle, 'model') ? a.vehicle.model : ghost.legacyModel);
      if (ghost.car) {
        try {
          drawCar(ghost.car, car, camera, scratch, rect, width, height);
        } catch (err) {
          api.log(err);
          removeCarOverlay(ghost.car);
          ghost.car = null;
          api.ui.message('Car model unavailable. Showing the wireframe.', 'error');
        }
      }
      if (!ghost.car) drawShape(context, CAR_POINTS, CAR_EDGES, car, project, ghost.carColor || '#60edff');
      const playerFraction = b?.inVehicle === a.inVehicle ? fraction : 0;
      const player = blendPose(a.player, b?.player, playerFraction);
      const visible = playerVisible(ghost, player, a.inVehicle, camera, scratch, timestamp);
      if (visible) {
        if (!drawAnimatedPlayer(ghost, a, b, playerFraction, player, camera, scratch, rect, width, height)) {
          const points = a.inVehicle ? SEATED_POINTS : WALKING_POINTS;
          drawShape(context, points, PLAYER_EDGES, player,
            project, ghost.playerColor || '#ffd580', PLAYER_GHOST_SCALE);
        }
      } else if (ghost.player) {
        drawCar(ghost.player.overlay, null, camera, scratch, rect, width, height);
      }
      if (!ghost.playerLabel) return;
      const anchor = projectRaw(worldPoint(player, [0, (a.inVehicle ? 1.45 : 1.75) * PLAYER_GHOST_SCALE, 0]));
      if (!anchor || anchor[2] <= 0.1) return 'behind camera';
      const [x, y] = anchor;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return 'off-screen';
      if (!visible) return 'blocked by scenery';
      context.font = '600 14px system-ui, sans-serif';
      context.textAlign = 'center';
      context.fillStyle = ghost.playerColor || '#ffd580';
      context.fillText(ghost.playerLabel, x, Math.max(15, y));
      return 'in view';
    }
  }
  return 'camera unavailable';
}

function createGhost({
  playerRig = null, legacyModel = null, solidVehicleFallback = false,
  playerLabel = null, playerColor = null, carColor = null,
} = {}) {
  if (!replay) throw new Error(hooks.status());
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not create the replay overlay.');
  const scratch = replay.ij(128);
  if (!scratch) throw new Error('Could not allocate ghost playback space.');
  canvas.style.cssText = 'position:fixed;pointer-events:none;z-index:2147483646;';
  document.body.appendChild(canvas);
  const hex = /^#[a-f0-9]{6}$/i;
  const ghost = {
    canvas, context, scratch, legacyModel, solidVehicleFallback, playerLabel,
    playerColor: typeof playerColor === 'string' && hex.test(playerColor) ? playerColor : null,
    carColor: typeof carColor === 'string' && hex.test(carColor) ? carColor : null,
  };

  if (playerRig) {
    try {
      const skin = getPlayerSkin(replay.replayPlayer.value >>> 0, playerRig);
      ghost.player = { ...skin, overlay: createCarOverlay(skin, true, ghost.playerColor), cache: new Map() };
    } catch (err) {
      api.log(err);
      api.ui.message('Player model unavailable with this rig. Showing the wireframe.', 'error');
    }
  }

  return {
    draw: (before, after, fraction, timestamp) => drawGhost(ghost, before, after, fraction, timestamp),
    dispose() {
      if (ghost.disposed) return;
      ghost.disposed = true;
      ghost.canvas.remove();
      removeCarOverlay(ghost.car);
      removeCarOverlay(ghost.player?.overlay);
      replay.jj(ghost.scratch);
    },
  };
}

const carModels = new Map();
const failedCaptures = new Map();
function loadModels(models) {
  if (!Array.isArray(models)) return;
  for (const model of models.slice(0, 24)) {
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

function saveModels() {
  api.storage.set('car-models', [...carModels.values()].map(({ id, name, vertices, triangles }) => ({
    id, name, vertices: Array.from(vertices), triangles: Array.from(triangles),
  })));
}

loadModels(api.storage.get('car-models', []));

function selectPlaybackModel(ghost, id) {
  const model = carModels.get(id) || (ghost.solidVehicleFallback ? SOLID_VEHICLE_FALLBACK : null);
  if (ghost.model === model) return;
  removeCarOverlay(ghost.car);
  ghost.car = null;
  ghost.model = model;
  if (model) {
    try { ghost.car = createCarOverlay(model, false, ghost.carColor); }
    catch (err) { api.log(err); }
  }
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
    saveModels();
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
  if (!validUnityObject(player)) return;
  for (const offset of [FIELDS.current, FIELDS.nearby, FIELDS.jackable]) {
    rememberCar(heapPointer(player, offset));
  }
}, 500);

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
}

function createCarOverlay({ vertices, triangles }, player = false, color = null) {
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
  const tint = color ? [1, 3, 5].map((index) => parseInt(color.slice(index, index + 2), 16) / 255)
    : player ? [1, 0.74, 0.28] : [0.22, 0.83, 1];
  gl.uniform3fv(gl.getUniformLocation(program, 'tint'), tint);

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

function capturePlayerAnimation(capture, player, sample) {
  if (capture.animationFailed) return;
  try {
    const rig = capture.playerRig ??= getPlayerRig(player);
    if (heapPointer(heapPointer(player, 16), 36) !== rig.renderer) {
      throw new Error('Player model changed during the capture.');
    }
    const root = replay.replayTransform(player, 0);
    if (!validUnityObject(root)) throw new Error('Player root transform is unavailable.');
    const { scratch } = capture;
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
    sample.playerBones = btoa(String.fromCharCode(...new Uint8Array(transforms.buffer)));
  } catch (err) {
    capture.animationFailed = true;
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
        out[i + row] += weight * PLAYER_GHOST_SCALE * (x * matrices[offset + row] + y * matrices[offset + 3 + row] +
          z * matrices[offset + 6 + row] + matrices[offset + 9 + row]);
      }
    }
  }
  return out;
}

function drawAnimatedPlayer(ghost, a, b, fraction, pose, camera, scratch, rect, width, height) {
  const skin = ghost.player;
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
    ghost.player = null;
    return false;
  }
}


// Sunny Bay's camera sight test uses this mask for world obstructions.
const SIGHT_MASK = 9984;
const IGNORE_TRIGGERS = 1;

function playerVisible(ghost, pose, seated, camera, scratch, timestamp) {
  if (throughWalls || ghost.visibilityFailed) return true;
  if (ghost.visibilityRevision === visibilityRevision && ghost.visibilityAt !== undefined && timestamp - ghost.visibilityAt < 50 &&
      ghost.visibilitySeat === seated) return ghost.playerVisible;

  try {
    const transform = replay.replayTransform(camera, 0);
    if (!validUnityObject(transform)) return true;
    replay.replayPosition(scratch, transform, 0);
    const heights = seated ? [0.35, 0.65, 0.95] : [0.35, 0.85, 1.35];
    ghost.playerVisible = heights.some((height) => {
      const target = worldPoint(pose, [0, height, 0]);
      new Float32Array(replay.Vi.buffer, scratch + 16, 3).set(target);
      return !replay.replayLinecast(scratch, scratch + 16, SIGHT_MASK, IGNORE_TRIGGERS, 0);
    });
    ghost.visibilityRevision = visibilityRevision;
    ghost.visibilityAt = timestamp;
    ghost.visibilitySeat = seated;
    return ghost.playerVisible;
  } catch (err) {
    ghost.visibilityFailed = true;
    api.log(err);
    api.ui.message('Wall visibility test failed. Showing the player ghost.', 'error');
    return true;
  }
}

let throughWalls = api.storage.get('player-through-walls', true) !== false;
let visibilityRevision = 0;

function setThroughWalls(value) {
  throughWalls = value;
  visibilityRevision++;
  api.storage.set('player-through-walls', value);
}

function importLegacy({ models, walls }) {
  if (api.storage.get('legacy-replay-imported', false)) return;
  if (!carModels.size && Array.isArray(models) && models.length) {
    loadModels(models);
    saveModels();
  }
  if (typeof walls === 'boolean') setThroughWalls(walls);
  api.storage.set('legacy-replay-imported', true);
}

const ghosts = Object.freeze({
  version: 1,
  build: hooks.build,
  maxBones: MAX_BONES,
  status: hooks.status,
  isAttached: () => Boolean(replay),
  hasPlayer: () => Boolean(replay?.replayPlayer.value),
  createSampler,
  // Compatibility for installed Cinematic, Sunset and spoiler versions.
  createCameraOverride: hooks.createCameraOverride,
  createSunOverride: hooks.createSunOverride,
  createVehicleAttachment: hooks.createVehicleAttachment,
  createGhost,
  models: () => [...carModels.values()].map(({ id, name }) => ({ id, name })),
  captureCurrentCar() {
    if (!replay) throw new Error(hooks.status());
    const player = replay.replayPlayer.value >>> 0;
    const id = rememberCar(player && heapPointer(player, FIELDS.current), true);
    return { id, name: carModels.get(id).name };
  },
  throughWalls: () => throughWalls,
  setThroughWalls,
  importLegacy,
});

api.events.on('ghosts-api:request', (accept) => {
  if (typeof accept === 'function') accept(ghosts);
});
