// ==SunnyMod==
// @id           map-exporter
// @name         Map Exporter
// @version      0.1.0
// @apiVersion   1
// @dependencies unity-hook-api
// @description  Export the active city's static mesh geometry and readable diffuse textures as GLB.
// ==/SunnyMod==

const FILE_NAME = 'sunny-bay-map.glb';
let exporting = false;

function pngBytes({ width, height, pixels }) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const image = context.createImageData(width, height);
  const stride = width * 4;
  for (let y = 0; y < height; y++) {
    const row = (height - 1 - y) * stride;
    image.data.set(pixels.subarray(row, row + stride), y * stride);
  }
  context.putImageData(image, 0, 0);
  return new Promise((resolve, reject) => {
    canvas.toBlob(async (blob) => {
      if (!blob) return reject(new Error('Could not encode a map texture.'));
      try { resolve(new Uint8Array(await blob.arrayBuffer())); }
      catch (error) { reject(error); }
    }, 'image/png');
  });
}

async function buildMapGlb(scene, encodeTexture = pngBytes) {
  const gltf = {
    asset: { version: '2.0', generator: 'Sunny Bay Map Exporter' },
    scene: 0,
    scenes: [{ name: 'Sunny Bay', nodes: [] }],
    nodes: [], meshes: [], materials: [], textures: [], images: [], accessors: [],
    bufferViews: [], buffers: [{ byteLength: 0 }],
  };
  const binary = [];
  let binarySize = 0;
  const pad = (size) => (4 - size % 4) % 4;
  function appendBuffer(values, target) {
    const index = gltf.bufferViews.length;
    const bytes = new Uint8Array(values.buffer, values.byteOffset, values.byteLength);
    const padding = pad(bytes.length);
    gltf.bufferViews.push({ buffer: 0, byteOffset: binarySize, byteLength: bytes.length, ...(target ? { target } : {}) });
    binary.push(bytes);
    if (padding) binary.push(new Uint8Array(padding));
    binarySize += bytes.length + padding;
    return index;
  }
  function accessor(values, width, type, target, bounds = false) {
    const index = gltf.accessors.length;
    const item = {
      bufferView: appendBuffer(values, target), componentType: values instanceof Uint32Array ? 5125 : 5126,
      count: values.length / width, type,
    };
    if (bounds) {
      item.min = [Infinity, Infinity, Infinity];
      item.max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < values.length; i++) {
        const axis = i % 3;
        item.min[axis] = Math.min(item.min[axis], values[i]);
        item.max[axis] = Math.max(item.max[axis], values[i]);
      }
    }
    gltf.accessors.push(item);
    return index;
  }

  const textureIds = new Map();
  for (const [key, texture] of scene.textures) {
    const data = await encodeTexture(texture);
    textureIds.set(key, gltf.textures.length);
    gltf.textures.push({ source: gltf.images.length });
    gltf.images.push({ name: texture.name, mimeType: 'image/png', bufferView: appendBuffer(data) });
  }
  const materialIds = new Map();
  for (const [key, material] of scene.materials) {
    const texture = textureIds.get(material.texture);
    const pbrMetallicRoughness = { metallicFactor: 0, roughnessFactor: 1 };
    if (texture !== undefined) pbrMetallicRoughness.baseColorTexture = { index: texture };
    materialIds.set(key, gltf.materials.length);
    gltf.materials.push({ name: material.name, pbrMetallicRoughness });
  }

  const geometry = new Map();
  const variants = new Map();
  for (const node of scene.nodes) {
    const mesh = scene.meshes.get(node.mesh);
    if (!mesh) continue;
    if (!geometry.has(node.mesh)) {
      const vertices = Float32Array.from(mesh.vertices, (value, i) => i % 3 === 2 ? -value : value);
      if (!vertices.every(Number.isFinite)) continue;
      const attributes = { POSITION: accessor(vertices, 3, 'VEC3', 34962, true) };
      if (mesh.normals?.every(Number.isFinite)) {
        const normals = mesh.normals.slice();
        for (let i = 0; i < normals.length; i += 3) {
          const length = Math.hypot(normals[i], normals[i + 1], normals[i + 2]);
          if (length) {
            normals[i] /= length;
            normals[i + 1] /= length;
            normals[i + 2] /= -length;
          } else normals[i + 1] = 1;
        }
        attributes.NORMAL = accessor(normals, 3, 'VEC3', 34962);
      }
      if (mesh.uv?.every(Number.isFinite)) {
        const uv = Float32Array.from(mesh.uv, (value, i) => i % 2 ? 1 - value : value);
        attributes.TEXCOORD_0 = accessor(uv, 2, 'VEC2', 34962);
      }
      if (mesh.colors?.every(Number.isFinite)) {
        attributes.COLOR_0 = accessor(Float32Array.from(mesh.colors, (value) => Math.min(1, Math.max(0, value))),
          4, 'VEC4', 34962);
      }
      const sections = mesh.sections.map(({ index, indices }) => {
        const faces = indices.slice();
        for (let i = 0; i < faces.length; i += 3) [faces[i + 1], faces[i + 2]] = [faces[i + 2], faces[i + 1]];
        return { index, indices: accessor(faces, 1, 'SCALAR', 34963) };
      });
      geometry.set(node.mesh, { attributes, sections });
    }

    const { attributes, sections } = geometry.get(node.mesh);
    const key = node.mesh + ':' + node.slots.join(',');
    if (!variants.has(key)) {
      const primitives = sections.map(({ index, indices }) => {
        const slot = node.slots[Math.min(index, node.slots.length - 1)];
        const textured = textureIds.has(scene.materials.get(slot)?.texture);
        const material = textured && attributes.TEXCOORD_0 === undefined ? undefined : materialIds.get(slot);
        return { attributes, indices, ...(material === undefined ? {} : { material }) };
      });
      variants.set(key, gltf.meshes.length);
      gltf.meshes.push({ name: node.name, primitives });
    }
    // Change basis from Unity's coordinates to glTF while preserving world placement.
    const signs = [1, 1, -1, 1];
    const matrix = Array.from(node.matrix, (value, i) => value * signs[i % 4] * signs[Math.floor(i / 4)]);
    gltf.scenes[0].nodes.push(gltf.nodes.length);
    gltf.nodes.push({ name: node.name, mesh: variants.get(key), matrix });
  }
  if (!gltf.nodes.length) throw new Error('There are no exportable map meshes in the active city.');
  for (const key of ['materials', 'textures', 'images']) if (!gltf[key].length) delete gltf[key];

  gltf.buffers[0].byteLength = binarySize;
  const json = new TextEncoder().encode(JSON.stringify(gltf));
  const jsonChunk = new Uint8Array(json.length + pad(json.length)).fill(0x20);
  jsonChunk.set(json);
  const totalSize = 28 + jsonChunk.length + binarySize;
  if (totalSize > 0xffffffff) throw new Error('The export exceeds the GLB size limit.');
  function header(...words) {
    const bytes = new Uint8Array(words.length * 4);
    const view = new DataView(bytes.buffer);
    words.forEach((word, index) => view.setUint32(index * 4, word, true));
    return bytes;
  }
  const blob = new Blob([
    header(0x46546c67, 2, totalSize, jsonChunk.length, 0x4e4f534a),
    jsonChunk, header(binarySize, 0x004e4942), ...binary,
  ], { type: 'model/gltf-binary' });
  return { blob, nodes: gltf.nodes.length, skipped: scene.skipped, textures: textureIds.size };
}

api.commands.register('exportmap', async (args) => {
  if (args.length) return { error: 'Usage: /exportmap' };
  if (exporting) return { error: 'A map export is already in progress.' };
  let hooks;
  api.events.emit('unity-hook-api:request', (value) => { hooks = value; });
  if (!hooks?.readMapScene) return { error: 'Map Exporter requires Unity Hook API 1.2.46 or newer.' };
  exporting = true;
  try {
    api.ui.message('Exporting the city as GLB…');
    await new Promise((resolve) => setTimeout(resolve, 40));
    const result = await buildMapGlb(hooks.readMapScene());
    const url = URL.createObjectURL(result.blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = FILE_NAME;
    try { link.click(); }
    finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
    const skipped = result.skipped ? ' · ' + result.skipped + ' unreadable meshes skipped' : '';
    return 'Export requested for ' + FILE_NAME + ' · ' + result.nodes + ' objects · ' + result.textures + ' textures' + skipped;
  } finally {
    exporting = false;
  }
}, 'export the loaded city to a Blender-compatible GLB');
