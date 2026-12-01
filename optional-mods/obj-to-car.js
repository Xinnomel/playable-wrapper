// ==SunnyMod==
// @id           obj-to-car
// @name         OBJ to Car
// @version      0.1.7
// @apiVersion   1
// @dependencies commands-plus, unity-hook-api
// @replaces     tuscan-house
// @configBundles car.json
// @description  Load custom vehicles from folders in config/obj-to-car.
// ==/SunnyMod==

/* ==SunnyConfig==
{
  "template.json": {
    "id": "my-car",
    "name": "My Car",
    "obj": "body.obj",
    "mtl": "body.mtl",
    "chassis": "sports",
    "traffic": false,
    "widthMetres": 2,
    "scale": 1,
    "rotation": [0, 0, 0],
    "seatOffset": [0, 0, 0],
    "wheels": [],
    "steeringWheels": ["wheel_fl", "wheel_fr"],
    "upAxis": "Y",
    "topSpeedKph": 160,
    "acceleration": 1,
    "steering": 1,
    "braking": 1,
    "mass": 1
  }
}
==/SunnyConfig== */

const chassisIds = new Set(['sedan', 'hatch', 'van', 'pickup', 'sports', 'taxi', 'police', 'gang-van', 'bus', 'jeep']);
const registered = [];
const issues = [...(modSettings.errors || [])];
if (!Array.isArray(modSettings.bundles) && !issues.length) {
  issues.push('This wrapper build does not read car config folders.');
}

function relativeAsset(reference, from = '') {
  const name = reference.trim().replace(/^"|"$/g, '').replaceAll('\\', '/');
  if (!name || name.startsWith('/') || /^[a-z]+:/i.test(name)) throw new Error('Use an asset path relative to the car folder.');
  const path = from ? from.split('/').slice(0, -1) : [];
  for (const part of name.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (!path.length) throw new Error('An asset path leaves the car folder.');
      path.pop();
    } else path.push(part);
  }
  return path.join('/');
}

function readOptions(config) {
  if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Error('The car settings JSON must contain an object.');
  const {
    id, name, obj, mtl, chassis = 'sports', upAxis = 'Y', widthMetres = 2,
    yawDegrees = 0, scale = 1, rotation = [0, yawDegrees, 0],
    seatOffset = [0, 0, 0], wheels = [], steeringWheels, traffic = false,
    topSpeedKph = 160, acceleration = 1, steering = 1, braking = 1, mass = 1,
  } = config;
  if (typeof id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,47}$/.test(id)) throw new Error('Use a lowercase vehicle ID.');
  if (typeof name !== 'string' || !name.trim() || name.length > 96) throw new Error('Enter a car name of up to 96 characters.');
  if (typeof obj !== 'string' || !/\.obj$/i.test(obj)) throw new Error('Set obj to an OBJ filename.');
  if (mtl != null && (typeof mtl !== 'string' || !/\.mtl$/i.test(mtl))) throw new Error('Set mtl to an MTL filename or null.');
  if (typeof traffic !== 'boolean') throw new Error('Set traffic to true or false.');
  if (!chassisIds.has(chassis)) throw new Error('Choose a stock car chassis (' + [...chassisIds].join(', ') + ').');
  if (!Array.isArray(rotation) || rotation.length !== 3 || !rotation.every(Number.isFinite)) {
    throw new Error('Set rotation to three angles in degrees, in X, Y, Z order.');
  }
  if (!Array.isArray(seatOffset) || seatOffset.length !== 3 ||
      !seatOffset.every((value) => typeof value === 'number' && Number.isFinite(Math.fround(value)))) {
    throw new Error('Set seatOffset to three numbers in metres, in X, Y, Z order.');
  }
  if (!Array.isArray(wheels) || wheels.some((group) => typeof group !== 'string' || !group.trim())) {
    throw new Error('Set wheels to a list of OBJ group or object names.');
  }
  if (steeringWheels !== undefined && (!Array.isArray(steeringWheels) ||
      steeringWheels.some((group) => typeof group !== 'string' || !group.trim()))) {
    throw new Error('Set steeringWheels to a list of OBJ wheel group names.');
  }
  if (!['Y', 'Z'].includes(upAxis) ||
      ![widthMetres, scale, topSpeedKph, acceleration, steering, braking, mass].every((n) => Number.isFinite(n) && n > 0)) {
    throw new Error('Use Y or Z for upAxis, and supply valid numeric settings.');
  }
  return { id, name, obj: relativeAsset(obj), mtl: mtl === undefined ? undefined : mtl === null ? null : relativeAsset(mtl),
    chassis, upAxis, widthMetres, scale, rotation, seatOffset, wheels, steeringWheels, traffic, topSpeedKph, acceleration, steering, braking, mass };
}

function* statements(source) {
  for (const line of source.replace(/\\\r?\n/g, ' ').split(/\r?\n/)) {
    const clean = line.replace(/\s*#.*$/, '').trim();
    if (!clean) continue;
    const match = /^(\S+)\s*(.*)$/.exec(clean);
    yield [match[1], match[2]];
  }
}

function normalOf(vertices) {
  const normal = [0, 0, 0];
  let previous = vertices.at(-1);
  for (const point of vertices) {
    normal[0] += (previous[1] - point[1]) * (previous[2] + point[2]);
    normal[1] += (previous[2] - point[2]) * (previous[0] + point[0]);
    normal[2] += (previous[0] - point[0]) * (previous[1] + point[1]);
    previous = point;
  }
  return normal;
}

function normalize(vector) {
  const length = Math.hypot(...vector);
  return length ? vector.map((value) => value / length) : [0, 1, 0];
}

function triangulate(points, normal) {
  if (points.length === 3) return [[0, 1, 2]];
  if (points.length > 1024) throw new Error('A face has over 1024 corners.');
  const axis = normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs)));
  const plane = points.map((point) => [point[(axis + 1) % 3], point[(axis + 2) % 3]]);
  const sign = Math.sign(normal[axis]);
  const side = (a, b, c) => {
    const [x, y] = plane[a];
    return sign * ((plane[b][0] - x) * (plane[c][1] - y) - (plane[b][1] - y) * (plane[c][0] - x));
  };
  const remaining = points.map((_, i) => i);
  const triangles = [];
  while (remaining.length > 3) {
    const ear = remaining.findIndex((b, i) => {
      const a = remaining.at(i - 1);
      const c = remaining[(i + 1) % remaining.length];
      if (side(a, b, c) <= 0) return false;
      return remaining.every((p) => p === a || p === b || p === c ||
        side(a, b, p) < 0 || side(b, c, p) < 0 || side(c, a, p) < 0);
    });
    if (ear < 0) {
      const flat = remaining.findIndex((b, i) =>
        side(remaining.at(i - 1), b, remaining[(i + 1) % remaining.length]) === 0);
      if (flat < 0) throw new Error('Could not triangulate a polygon. Try triangulating it before exporting.');
      remaining.splice(flat, 1);
      continue;
    }
    triangles.push([remaining.at(ear - 1), remaining[ear], remaining[(ear + 1) % remaining.length]]);
    remaining.splice(ear, 1);
  }
  triangles.push([...remaining]);
  return triangles;
}

function parseObj(source, options) {
  const positions = [], uvs = [], normals = [], faces = [], libraries = [];
  const smoothNormals = new Map();
  let material = '', smoothing = '', object = '', groupsInFace = [];
  const wheelNames = new Set(options.wheels);
  function vector(value, length) {
    const values = value.split(/\s+/).slice(0, length).map(Number);
    if (values.length !== length || !values.every(Number.isFinite)) throw new Error('An OBJ vector has invalid coordinates.');
    return values;
  }
  function index(raw, count, required) {
    if (!raw && !required) return -1;
    if (!/^-?[1-9]\d*$/.test(raw || '')) throw new Error('An OBJ face index is invalid.');
    const value = Number(raw);
    const result = value < 0 ? count + value : value - 1;
    if (result < 0 || result >= count) throw new Error('An OBJ face index is out of bounds.');
    return result;
  }
  for (const [key, value] of statements(source)) {
    switch (key) {
      case 'v': positions.push(vector(value, 3)); break;
      case 'vt': uvs.push(vector(value, value.split(/\s+/).length === 1 ? 1 : 2)); break;
      case 'vn': normals.push(vector(value, 3)); break;
      case 'o': object = value; groupsInFace = []; break;
      case 'g': groupsInFace = value.split(/\s+/); break;
      case 'usemtl': material = value; break;
      case 'mtllib': libraries.push(value); break;
      case 's': smoothing = value === 'off' || value === '0' ? '' : value; break;
      case 'f': {
        const corners = value.split(/\s+/).map((corner) => {
          const [v, t, n] = corner.split('/');
          return [index(v, positions.length, true), index(t, uvs.length, false), index(n, normals.length, false)];
        });
        if (corners.length < 3) throw new Error('An OBJ face has fewer than three corners.');
        const normal = normalOf(corners.map(([v]) => positions[v]));
        if (Math.hypot(...normal) === 0) break;
        const wheel = groupsInFace.find((group) => wheelNames.has(group)) || (wheelNames.has(object) ? object : null);
        faces.push({ corners, normal, material, smoothing, wheel });
        if (smoothing) {
          for (const [v] of corners) {
            const key = smoothing + '/' + v;
            const total = smoothNormals.get(key) || [0, 0, 0];
            normal.forEach((value, axis) => { total[axis] += value; });
            smoothNormals.set(key, total);
          }
        }
        break;
      }
    }
  }
  if (!faces.length) throw new Error('The OBJ has no renderable faces.');

  const [xAngle, yAngle, zAngle] = options.rotation.map((degrees) => degrees * Math.PI / 180);
  const [cx, cy, cz] = [xAngle, yAngle, zAngle].map(Math.cos);
  const [sx, sy, sz] = [xAngle, yAngle, zAngle].map(Math.sin);
  const reorient = ([a, b, c]) => {
    const [x, y, z] = options.upAxis === 'Z' ? [a, c, b] : [a, b, -c];
    const pitchY = y * cx - z * sx;
    const pitchZ = y * sx + z * cx;
    const yawX = x * cy + pitchZ * sy;
    const yawZ = pitchZ * cy - x * sy;
    return [yawX * cz - pitchY * sz, yawX * sz + pitchY * cz, yawZ];
  };
  const upright = positions.map(reorient);
  const lower = [Infinity, Infinity, Infinity], upper = [-Infinity, -Infinity, -Infinity];
  for (const { corners } of faces) {
    for (const [v] of corners) {
      upright[v].forEach((coordinate, axis) => {
        lower[axis] = Math.min(lower[axis], coordinate);
        upper[axis] = Math.max(upper[axis], coordinate);
      });
    }
  }
  const scale = options.widthMetres * options.scale / (upper[0] - lower[0]);
  if (!Number.isFinite(scale)) throw new Error('The rotated OBJ has no measurable width.');
  const origin = [(upper[0] + lower[0]) / 2, lower[1], (upper[2] + lower[2]) / 2];
  const chunks = [];
  const groups = new Map();
  for (const [faceIndex, face] of faces.entries()) {
    const { corners, normal, material, smoothing, wheel } = face;
    const groupKey = JSON.stringify([material, wheel]);
    const triangles = triangulate(corners.map(([v]) => positions[v]), normal);
    for (const [a, b, c] of triangles) {
      let part = groups.get(groupKey);
      if (!part || part.indices.size + 3 > 60_000) {
        part = { material, wheel, vertices: [], normals: [], uv: [], triangles: [], indices: new Map() };
        groups.set(groupKey, part);
        chunks.push(part);
      }
      for (const corner of [a, c, b]) {
        const [v, t, n] = corners[corner];
        const key = [v, t, n, n >= 0 ? '' : smoothing ? 's' + smoothing : 'f' + faceIndex].join('/');
        if (!part.indices.has(key)) {
          part.indices.set(key, part.indices.size);
          part.vertices.push(...upright[v].map((value, axis) => (value - origin[axis]) * scale));
          part.uv.push(uvs[t]?.[0] ?? 0, uvs[t]?.[1] ?? 0);
          const shading = normals[n] || smoothNormals.get(smoothing + '/' + v) || normal;
          part.normals.push(...normalize(reorient(shading)));
        }
        part.triangles.push(part.indices.get(key));
      }
    }
  }
  const pivots = new Map();
  for (const chunk of chunks) {
    if (!chunk.wheel) continue;
    const bounds = pivots.get(chunk.wheel) || [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
    for (const [index, value] of chunk.vertices.entries()) {
      const axis = index % 3;
      bounds[0][axis] = Math.min(bounds[0][axis], value);
      bounds[1][axis] = Math.max(bounds[1][axis], value);
    }
    pivots.set(chunk.wheel, bounds);
  }
  for (const name of wheelNames) {
    if (!pivots.has(name)) throw new Error('Wheel group not found: ' + name);
  }
  for (const chunk of chunks) {
    if (!chunk.wheel) continue;
    const [min, max] = pivots.get(chunk.wheel);
    chunk.wheelPivot = min.map((value, axis) => (value + max[axis]) / 2);
    chunk.vertices = chunk.vertices.map((value, index) => value - chunk.wheelPivot[index % 3]);
  }
  return { libraries, chunks };
}

function parseMtl(source, filename, materials) {
  let material;
  for (const [key, value] of statements(source)) {
    if (key === 'newmtl') {
      material = { tint: [1, 1, 1] };
      materials.set(value, material);
    } else if (material && key === 'Kd') {
      const channels = value.split(/\s+/).slice(0, 3).map(Number);
      if (channels.length === 3 && channels.every(Number.isFinite)) {
        material.tint = channels.map((channel) => {
          const c = Math.min(1, Math.max(0, channel));
          return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
        });
      }
    } else if (material && key === 'map_Kd') {
      // A texture filename may contain spaces and be preceded by standard MTL map options.
      const tokens = value.match(/"[^"]*"|\S+/g) || [];
      while (tokens[0]?.startsWith('-')) {
        const option = tokens.shift();
        if (['-o', '-s', '-t'].includes(option)) {
          const values = [];
          while (values.length < 3 && tokens.length && Number.isFinite(Number(tokens[0]))) {
            values.push(Number(tokens.shift()));
          }
          if (option === '-o') material.uvOffset = values;
          if (option === '-s') material.uvScale = values;
        } else tokens.splice(0, option === '-mm' ? 2 : 1);
      }
      if (tokens.length) material.texture = relativeAsset(tokens.join(' '), filename);
    }
  }
}

async function decodeImage(base64) {
  const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
  const bitmap = await createImageBitmap(new Blob([bytes]));
  try {
    const scale = Math.min(1, 2048 / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.translate(0, height);
    ctx.scale(1, -1);
    ctx.drawImage(bitmap, 0, 0, width, height);
    return { width, height, pixels: ctx.getImageData(0, 0, width, height).data };
  } finally {
    bitmap.close();
  }
}

async function loadModel(options, assets) {
  if (!Object.hasOwn(assets, options.obj)) throw new Error('OBJ not found: ' + options.obj);
  const { libraries, chunks } = parseObj(assets[options.obj], options);
  if (chunks.length > 32) throw new Error('The model needs over 32 mesh sections. Merge some materials or simplify the mesh.');
  const materials = new Map();
  const paths = options.mtl === null ? [] : options.mtl ? [options.mtl] : libraries.flatMap((library) => {
    const full = relativeAsset(library, options.obj);
    return Object.hasOwn(assets, full) ? [full]
      : (library.match(/"[^"]*"|\S+/g) || []).map((file) => relativeAsset(file, options.obj));
  });
  for (const file of paths) {
    if (!Object.hasOwn(assets, file)) throw new Error('MTL not found: ' + file);
    parseMtl(assets[file], file, materials);
  }
  const images = new Map();
  const appearances = new Map();
  const parts = [];
  for (const chunk of chunks) {
    if (!appearances.has(chunk.material)) {
      const { tint = [1, 1, 1], texture } = materials.get(chunk.material) || {};
      let appearance = { width: 1, height: 1, pixels: Uint8Array.of(...tint.map((c) => Math.round(c * 255)), 255) };
      if (texture && Object.hasOwn(assets, texture)) {
        if (!images.has(texture)) images.set(texture, await decodeImage(assets[texture]));
        const { width, height, pixels } = images.get(texture);
        const tinted = Uint8Array.from(pixels, (value, i) => i % 4 === 3 ? value : Math.round(value * tint[i % 4]));
        appearance = { width, height, pixels: tinted };
      } else if (texture) {
        api.log('Texture missing, using material colour: ' + texture);
      }
      appearances.set(chunk.material, appearance);
    }
    const { uvScale = [], uvOffset = [] } = materials.get(chunk.material) || {};
    parts.push({
      vertices: Float32Array.from(chunk.vertices), normals: Float32Array.from(chunk.normals),
      uv: Float32Array.from(chunk.uv, (value, i) => value * (uvScale[i % 2] ?? 1) + (uvOffset[i % 2] ?? 0)),
      triangles: Uint32Array.from(chunk.triangles),
      ...appearances.get(chunk.material),
      wheelPivot: chunk.wheelPivot,
      wheelSteers: Boolean(chunk.wheel && (options.steeringWheels
        ? options.steeringWheels.includes(chunk.wheel)
        : /^wheel_(?:fl|fr)$/i.test(chunk.wheel))),
    });
  }
  return parts;
}

const trafficModels = [];
async function startTraffic() {
  let hooks;
  api.events.emit('unity-hook-api:request', (service) => { hooks = service; });
  if (!hooks?.updateNewTrafficModels) {
    issues.push('Traffic models require Unity Hook API 1.2.45 or newer.');
    return;
  }
  const ready = [];
  for (const entry of trafficModels) {
    try {
      ready.push({ ...entry.options, parts: await entry.load() });
    } catch (error) {
      issues.push(entry.folder + ' traffic — ' + error.message);
    }
  }
  if (!ready.length) return;
  function update() {
    try {
      hooks.updateNewTrafficModels(() => {
        // Leave most traffic stock and give each opt-in model an equal chance.
        if (Math.random() >= 0.25) return null;
        return ready[Math.floor(Math.random() * ready.length)];
      });
    } catch (error) {
      issues.push('Traffic models — ' + error.message);
      return;
    }
    requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

api.events.emit('commands-plus:request', (commands) => {
  for (const { folder, config, assets } of modSettings.bundles || []) {
    try {
      const options = readOptions(config);
      if (!Object.hasOwn(assets, options.obj)) throw new Error('OBJ not found: ' + options.obj);
      if (options.mtl && !Object.hasOwn(assets, options.mtl)) throw new Error('MTL not found: ' + options.mtl);
      let model;
      const load = () => model ??= loadModel(options, assets);
      commands.registerVehicle(options.id, async ({ spawnBaseVehicle }) => {
        let hooks;
        api.events.emit('unity-hook-api:request', (service) => { hooks = service; });
        if (!hooks?.prepareCustomVehicle) throw new Error('OBJ to Car requires Unity Hook API 1.2.40 or newer.');
        if ((options.seatOffset.some(Boolean) || options.wheels.length) && !hooks.supportsCustomWheels) {
          throw new Error('Seat offsets and wheels require Unity Hook API 1.2.42 or newer.');
        }
        if (options.wheels.length && !hooks.supportsCustomWheelSteering) {
          throw new Error('Wheel steering requires Unity Hook API 1.2.43 or newer.');
        }
        let parts;
        try { parts = await load(); }
        catch (error) { throw new Error(folder + ' — ' + error.message); }
        hooks.prepareCustomVehicle(spawnBaseVehicle(options.chassis), { ...options, parts });
      });
      registered.push(options.id);
      if (options.traffic) trafficModels.push({ folder, options, load });
    } catch (error) {
      issues.push(folder + ' — ' + error.message);
    }
  }
});

if (trafficModels.length) void startTraffic();

api.commands.register('objcar', () => {
  const lines = [registered.length ? 'Custom cars: ' + registered.join(', ') : 'No cars configured. Copy template.json into a car folder and edit it.'];
  return lines.concat(issues).join('\n');
}, 'list imported cars and configuration errors');
