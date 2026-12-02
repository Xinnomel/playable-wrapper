// ==SunnyMod==
// @id           car-exporter
// @name         Car Mesh Tools
// @version      0.3.0
// @apiVersion   1
// @dependencies unity-hook-api
// @description  Export and import the current car's OBJ geometry and UVs.
// ==/SunnyMod==

let hooks;
let replacement;
let frame;
let picker;
api.events.emit('unity-hook-api:request', (service) => { hooks = service; });

const MAX_FILE_SIZE = 5 * 1024 * 1024;

function makeObj(name, vertices, triangles, uv) {
  const safeName = name.replace(/[^a-z0-9_-]+/gi, '_').replace(/^_+|_+$/g, '') || 'car';
  const lines = [
    '# Sunny Bay Heroes car mesh',
    '# Vehicle-local coordinates. Import as -Z Forward, Y Up, Scale 1.',
    'o ' + safeName,
  ];
  for (let i = 0; i < vertices.length; i += 3) {
    lines.push('v ' + vertices[i] + ' ' + vertices[i + 1] + ' ' + -vertices[i + 2]);
  }
  if (uv) {
    for (let i = 0; i < uv.length; i += 2) lines.push('vt ' + uv[i] + ' ' + uv[i + 1]);
  }
  const face = (index) => uv ? index + '/' + index : String(index);
  for (let i = 0; i < triangles.length; i += 3) {
    lines.push('f ' + face(triangles[i] + 1) + ' ' + face(triangles[i + 2] + 1) + ' ' + face(triangles[i + 1] + 1));
  }
  return { filename: 'sbh-' + safeName + '.obj', contents: lines.join('\n') + '\n' };
}

function parseObj(contents) {
  const positions = [], textures = [], sourceNormals = [];
  const vertices = [], uv = [], normals = [], triangles = [];
  const corners = new Map();
  let uvCorners = 0;
  let normalCorners = 0;

  const indexOf = (value, size) => {
    const index = Number(value);
    const resolved = index < 0 ? size + index : index - 1;
    if (!Number.isInteger(index) || resolved < 0 || resolved >= size) throw new Error('Invalid OBJ face index.');
    return resolved;
  };

  for (const line of contents.split(/\r?\n/)) {
    const [kind, ...parts] = line.split('#', 1)[0].trim().split(/\s+/);
    if (kind === 'v' || kind === 'vt' || kind === 'vn') {
      const width = kind === 'vt' ? 2 : 3;
      const values = parts.slice(0, width).map(Number);
      if (values.length !== width || !values.every(Number.isFinite)) throw new Error('Invalid OBJ coordinate.');
      if (width === 3) values[2] = -values[2];
      (kind === 'v' ? positions : kind === 'vt' ? textures : sourceNormals).push(values);
    }
    if (kind !== 'f') continue;
    if (parts.length !== 3) throw new Error('Export with Triangulated Mesh enabled in Blender.');
    const face = parts.map((token) => {
      const [v, t, n] = token.split('/');
      const position = indexOf(v, positions.length);
      const tex = t ? indexOf(t, textures.length) : -1;
      const normal = n ? indexOf(n, sourceNormals.length) : -1;
      const key = position + '/' + tex + '/' + normal;
      if (corners.has(key)) return corners.get(key);
      const index = vertices.length / 3;
      corners.set(key, index);
      vertices.push(...positions[position]);
      if (tex >= 0) { uv.push(...textures[tex]); uvCorners++; }
      if (normal >= 0) { normals.push(...sourceNormals[normal]); normalCorners++; }
      return index;
    });
    triangles.push(face[0], face[2], face[1]);
    if (vertices.length > 100_000 || triangles.length > 150_000) throw new Error('OBJ exceeds the mesh size limit.');
  }
  if (!triangles.length) throw new Error('The OBJ contains no triangles.');
  if (uvCorners && uvCorners !== corners.size) throw new Error('Some faces are missing UVs. Export UVs for the whole mesh.');
  return {
    vertices: Float32Array.from(vertices),
    triangles: Uint32Array.from(triangles),
    uv: uvCorners ? Float32Array.from(uv) : null,
    normals: normalCorners === corners.size ? Float32Array.from(normals) : null,
  };
}

function exportCar() {
  const { name, vertices, triangles, uv } = hooks.readCurrentCarMesh();
  const { filename, contents } = makeObj(name, vertices, triangles, uv);
  const url = URL.createObjectURL(new Blob([contents], { type: 'text/plain' }));
  const download = document.createElement('a');
  download.href = url;
  download.download = filename;
  try {
    download.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return 'Export requested for ' + filename + ' · ' + (uv ? 'UVs included' : 'no stock UVs found') + '.';
}

function restoreCar() {
  cancelAnimationFrame(frame);
  const previous = replacement;
  replacement = null;
  previous?.dispose();
}

function watchCar() {
  if (!replacement) return;
  if (!replacement.isCurrent()) {
    restoreCar();
    return;
  }
  replacement.hideStock();
  frame = requestAnimationFrame(watchCar);
}

// Nearest-vertex transfer can put the three corners of a new triangle on
// unrelated atlas swatches. Give only those triangles their own UV corners.
function repairPaletteSeams(vertices, normals, triangles, attributes) {
  const uv = attributes.find(({ channel }) => channel === 4);
  if (!uv) return { vertices, normals, triangles, repaired: 0 };
  const positions = Array.from(vertices);
  const shading = normals && Array.from(normals);
  const indices = triangles.slice();
  const channels = attributes.map((attribute) => ({ ...attribute, output: Array.from(attribute.values) }));
  const maxSpanSquared = 0.045 ** 2;
  let repaired = 0;

  for (let i = 0; i < triangles.length; i += 3) {
    const corners = Array.from(triangles.subarray(i, i + 3));
    const pairs = corners.map((a, index) => {
      const b = corners[(index + 1) % 3];
      const dx = uv.values[a * 2] - uv.values[b * 2];
      const dy = uv.values[a * 2 + 1] - uv.values[b * 2 + 1];
      return { a, distance: dx * dx + dy * dy };
    });
    if (pairs.every(({ distance }) => distance <= maxSpanSquared)) continue;
    const { a: swatch } = pairs.reduce((best, pair) => pair.distance < best.distance ? pair : best);
    for (let j = 0; j < 3; j++) {
      const corner = corners[j];
      indices[i + j] = positions.length / 3;
      positions.push(...vertices.subarray(corner * 3, corner * 3 + 3));
      if (shading) shading.push(...normals.subarray(corner * 3, corner * 3 + 3));
      for (const { channel, width, values, output } of channels) {
        const offset = (channel === 4 ? swatch : corner) * width;
        output.push(...values.subarray(offset, offset + width));
      }
    }
    repaired++;
  }
  if (!repaired) return { vertices, normals, triangles, repaired };
  channels.forEach(({ output }, index) => { attributes[index].values = Float32Array.from(output); });
  return {
    vertices: Float32Array.from(positions),
    normals: shading && Float32Array.from(shading),
    triangles: indices,
    repaired,
  };
}

function openImporter() {
  if (picker?.open) return 'The OBJ picker is already open.';
  const { id, name } = hooks.readCurrentCarMesh();
  picker = document.createElement('dialog');
  const dialog = picker;
  const message = document.createElement('p');
  message.textContent = 'Choose a triangulated OBJ for ' + name + '.';
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.obj';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Close';
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) return;
    input.disabled = true;
    try {
      if (file.size > MAX_FILE_SIZE) throw new Error('OBJ must be 5 MiB or smaller.');
      const mesh = parseObj(await file.text());
      if (!dialog.open) return;
      restoreCar();
      replacement = hooks.createVehicleReplacement({ ...mesh, id, name, prepareAppearance: mesh.uv ? undefined : repairPaletteSeams });
      frame = requestAnimationFrame(watchCar);
      dialog.close();
      api.ui.message('Imported ' + file.name + ' · ' + (mesh.uv ? 'using OBJ UVs' : 'using stock UV transfer') + '.');
    } catch (error) {
      message.textContent = error.message;
      input.value = '';
    } finally {
      input.disabled = false;
    }
  });
  dialog.append(message, input, close);
  document.body.append(dialog);
  dialog.showModal();
}

api.commands.register('car', (args) => {
  if (args.length !== 1) return { error: 'Usage: /car export | import | restore | status' };
  if (!hooks?.supportsAppearancePreparation || !hooks.readCurrentCarMesh || !hooks.createVehicleReplacement) {
    return { error: 'Install Unity Hook API 1.2.0 or later.' };
  }
  try {
    switch (args[0]) {
      case 'export': return exportCar();
      case 'import': return openImporter();
      case 'restore': restoreCar(); return 'Stock car restored.';
      case 'status': return replacement
        ? 'Imported car · ' + (replacement.appearance || 'no appearance channels') + ' · draws ' + replacement.draws()
        : 'Stock car.';
      default: return { error: 'Usage: /car export | import | restore | status' };
    }
  } catch (error) {
    return { error: error.message };
  }
}, 'export, import, or restore the current car mesh');
