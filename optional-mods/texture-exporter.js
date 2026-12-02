// ==SunnyMod==
// @id           texture-exporter
// @name         Texture Exporter
// @version      0.2.0
// @apiVersion   1
// @description  Record loaded 2D textures and export PNG batches for texture pack experiments.
// ==/SunnyMod==

const gl = window.WebGL2RenderingContext?.prototype;
if (!gl) {
  api.commands.register('textures', () => ({ error: 'WebGL 2 is unavailable.' }));
  return;
}

const MAX_TRACKED = 2048;
const MAX_PIXELS = 4_194_304;
const BATCH_PIXELS = 12_582_912;
const BATCH_FILES = 48;
const textures = new Map();
const renderTargets = new WeakSet();
const exported = new WeakSet();
const flatTextures = new WeakSet();
let lastId = 0;
let dropped = 0;
let busy = false;

const isGame = (context) => context.canvas.id === 'unity-canvas';
// WebGL prototype accessors require a real context, so only read method descriptors.
const native = Object.create(null);
for (let prototype = gl; prototype && prototype !== Object.prototype; prototype = Object.getPrototypeOf(prototype)) {
  for (const [name, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(prototype))) {
    if (typeof descriptor.value === 'function' && !(name in native)) native[name] = descriptor.value;
  }
}
const captureMethods = {
  texImage2D(args) {
    if (args[1] !== 0) return;
    if (args.length < 9) {
      const image = args[5];
      return [image?.videoWidth || image?.width, image?.videoHeight || image?.height, args[2], args[3]];
    }
    return [args[3], args[4], args[2], args[6]];
  },
  texStorage2D: (args) => [args[3], args[4], args[2]],
  compressedTexImage2D: (args) => args[1] === 0 ? [args[3], args[4], args[2]] : undefined,
};

// Only sample normalized or floating-point colour textures as sampler2D.
const excludedFormats = new Set([
  0x1901, 0x1902, 0x84f9, 0x81a5, 0x81a6, 0x8cac, 0x88f0, 0x8cad,
  0x8d48, 0x8d46, 0x8d47, 0x8d49,
  0x8d94, 0x8228, 0x8d98, 0x8d99, 0x906f,
  0x8231, 0x8232, 0x8233, 0x8234, 0x8235, 0x8236,
  0x8237, 0x8238, 0x8239, 0x823a, 0x823b, 0x823c,
  0x8d7c, 0x8d76, 0x8d70, 0x8d8e, 0x8d88, 0x8d82,
  0x8d7d, 0x8d77, 0x8d71, 0x8d8f, 0x8d89, 0x8d83,
]);

for (const [method, dimensions] of Object.entries(captureMethods)) {
  gl[method] = function (...args) {
    const result = native[method].apply(this, args);
    if (args[0] !== this.TEXTURE_2D || !isGame(this)) return result;
    const info = dimensions(args);
    if (!info) return result;
    const [width, height, format, external] = info;
    if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 1 || height <= 1) return result;
    const texture = this.getParameter(this.TEXTURE_BINDING_2D);
    if (!texture) return result;
    if (width * height > MAX_PIXELS || excludedFormats.has(format) || excludedFormats.has(external)) {
      textures.delete(texture);
      return result;
    }
    const previous = textures.get(texture);
    if (!previous && textures.size >= MAX_TRACKED) {
      dropped++;
      return result;
    }
    textures.set(texture, { id: previous?.id || ++lastId, width, height, format, context: this });
    return result;
  };
}

for (const method of ['framebufferTexture2D', 'framebufferTextureLayer']) {
  gl[method] = function (...args) {
    const result = native[method].apply(this, args);
    const texture = args[method === 'framebufferTexture2D' ? 3 : 2];
    if (texture && isGame(this)) renderTargets.add(texture);
    return result;
  };
}
gl.deleteTexture = function (texture) {
  textures.delete(texture);
  return native.deleteTexture.apply(this, arguments);
};

function isSRGB(format) {
  return [0x8c41, 0x8c43, 0x8c4c, 0x8c4d, 0x8c4e, 0x8c4f, 0x9275, 0x9277, 0x9279, 0x8e8d].includes(format) ||
    (format >= 0x93d0 && format <= 0x93dd);
}

function createReader(context) {
  const call = (name, ...args) => native[name].apply(context, args);
  const program = call('createProgram');
  const shaderSources = [
    [context.VERTEX_SHADER, `#version 300 es
      out vec2 uv;
      void main() {
        uv = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
        gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
      }`],
    [context.FRAGMENT_SHADER, `#version 300 es
      precision highp float;
      in vec2 uv;
      uniform sampler2D sourceTexture;
      uniform bool restoreSRGB;
      out vec4 color;
      void main() {
        color = textureLod(sourceTexture, uv, 0.0);
        if (restoreSRGB) {
          vec3 lin = max(color.rgb, vec3(0.0));
          color.rgb = mix(1.055 * pow(lin, vec3(1.0 / 2.4)) - 0.055, lin * 12.92,
            lessThanEqual(lin, vec3(0.0031308)));
        }
      }`],
  ];
  try {
    for (const [type, source] of shaderSources) {
      const shader = call('createShader', type);
      try {
        call('shaderSource', shader, source);
        call('compileShader', shader);
        if (!call('getShaderParameter', shader, context.COMPILE_STATUS)) throw new Error(call('getShaderInfoLog', shader));
        call('attachShader', program, shader);
      } finally {
        call('deleteShader', shader);
      }
    }
    call('linkProgram', program);
    if (!call('getProgramParameter', program, context.LINK_STATUS)) throw new Error(call('getProgramInfoLog', program));
    const vao = call('createVertexArray');
    const framebuffer = call('createFramebuffer');
    const target = call('createTexture');
    const sampler = call('createSampler');
    call('samplerParameteri', sampler, context.TEXTURE_MIN_FILTER, context.NEAREST);
    call('samplerParameteri', sampler, context.TEXTURE_MAG_FILTER, context.NEAREST);
    const sourceUnit = call('getUniformLocation', program, 'sourceTexture');
    const srgb = call('getUniformLocation', program, 'restoreSRGB');
    let width = 0;
    let height = 0;

    return {
      read(texture, info) {
        const flags = ['BLEND', 'DEPTH_TEST', 'STENCIL_TEST', 'SCISSOR_TEST', 'CULL_FACE', 'RASTERIZER_DISCARD', 'DITHER'];
        const enabled = flags.filter((flag) => call('isEnabled', context[flag]));
        const params = ['ACTIVE_TEXTURE', 'CURRENT_PROGRAM', 'VERTEX_ARRAY_BINDING', 'DRAW_FRAMEBUFFER_BINDING',
          'READ_FRAMEBUFFER_BINDING', 'VIEWPORT', 'COLOR_WRITEMASK', 'PIXEL_PACK_BUFFER_BINDING',
          'PIXEL_UNPACK_BUFFER_BINDING', 'PACK_ALIGNMENT', 'PACK_ROW_LENGTH', 'PACK_SKIP_ROWS', 'PACK_SKIP_PIXELS'];
        const state = Object.fromEntries(params.map((name) => [name, call('getParameter', context[name])]));
        call('activeTexture', context.TEXTURE0);
        const previousTexture = call('getParameter', context.TEXTURE_BINDING_2D);
        const previousSampler = call('getParameter', context.SAMPLER_BINDING);
        try {
          call('bindFramebuffer', context.FRAMEBUFFER, framebuffer);
          call('bindBuffer', context.PIXEL_UNPACK_BUFFER, null);
          if (width !== info.width || height !== info.height) {
            width = info.width;
            height = info.height;
            call('bindTexture', context.TEXTURE_2D, target);
            call('texImage2D', context.TEXTURE_2D, 0, context.RGBA8, width, height, 0,
              context.RGBA, context.UNSIGNED_BYTE, null);
            call('framebufferTexture2D', context.FRAMEBUFFER, context.COLOR_ATTACHMENT0, context.TEXTURE_2D, target, 0);
            if (call('checkFramebufferStatus', context.FRAMEBUFFER) !== context.FRAMEBUFFER_COMPLETE) {
              width = height = 0;
              throw new Error('Texture readback framebuffer is incomplete.');
            }
          }
          for (const flag of enabled) call('disable', context[flag]);
          call('colorMask', true, true, true, true);
          call('viewport', 0, 0, width, height);
          call('useProgram', program);
          call('uniform1i', sourceUnit, 0);
          call('uniform1i', srgb, Number(isSRGB(info.format)));
          call('bindVertexArray', vao);
          call('bindTexture', context.TEXTURE_2D, texture);
          call('bindSampler', 0, sampler);
          call('drawArrays', context.TRIANGLES, 0, 3);
          call('bindBuffer', context.PIXEL_PACK_BUFFER, null);
          for (const name of ['PACK_ALIGNMENT', 'PACK_ROW_LENGTH', 'PACK_SKIP_ROWS', 'PACK_SKIP_PIXELS']) {
            call('pixelStorei', context[name], name === 'PACK_ALIGNMENT' ? 1 : 0);
          }
          const pixels = new Uint8Array(width * height * 4);
          call('readPixels', 0, 0, width, height, context.RGBA, context.UNSIGNED_BYTE, pixels);
          return pixels;
        } finally {
          for (const name of ['PACK_ALIGNMENT', 'PACK_ROW_LENGTH', 'PACK_SKIP_ROWS', 'PACK_SKIP_PIXELS']) {
            call('pixelStorei', context[name], state[name]);
          }
          call('bindBuffer', context.PIXEL_PACK_BUFFER, state.PIXEL_PACK_BUFFER_BINDING);
          call('bindBuffer', context.PIXEL_UNPACK_BUFFER, state.PIXEL_UNPACK_BUFFER_BINDING);
          call('bindSampler', 0, previousSampler);
          call('bindTexture', context.TEXTURE_2D, previousTexture);
          call('activeTexture', state.ACTIVE_TEXTURE);
          call('bindVertexArray', state.VERTEX_ARRAY_BINDING);
          call('useProgram', state.CURRENT_PROGRAM);
          call('viewport', ...state.VIEWPORT);
          call('colorMask', ...state.COLOR_WRITEMASK);
          for (const flag of enabled) call('enable', context[flag]);
          call('bindFramebuffer', context.DRAW_FRAMEBUFFER, state.DRAW_FRAMEBUFFER_BINDING);
          call('bindFramebuffer', context.READ_FRAMEBUFFER, state.READ_FRAMEBUFFER_BINDING);
        }
      },
      dispose() {
        call('deleteSampler', sampler);
        call('deleteTexture', target);
        call('deleteFramebuffer', framebuffer);
        call('deleteVertexArray', vao);
        call('deleteProgram', program);
      },
    };
  } catch (error) {
    call('deleteProgram', program);
    throw error;
  }
}

async function toPNG(pixels, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const image = new ImageData(width, height);
  const stride = width * 4;
  for (let y = 0; y < height; y++) {
    const start = (height - 1 - y) * stride;
    image.data.set(pixels.subarray(start, start + stride), y * stride);
  }
  canvas.getContext('2d').putImageData(image, 0, 0);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PNG encoding failed.');
  return new Uint8Array(await blob.arrayBuffer());
}

const encoder = new TextEncoder();
const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  for (let i = 0; i < 8; i++) value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0);
  return value >>> 0;
});

function makeZip(files) {
  const local = [];
  const directory = [];
  let offset = 0;
  let dirSize = 0;
  for (const { name, bytes } of files) {
    const filename = encoder.encode(name);
    let sum = 0xffffffff;
    for (const byte of bytes) sum = (sum >>> 8) ^ crcTable[(sum ^ byte) & 255];
    const crc = (sum ^ 0xffffffff) >>> 0;
    const header = new DataView(new ArrayBuffer(30));
    header.setUint32(0, 0x04034b50, true);
    header.setUint16(4, 20, true);
    header.setUint32(14, crc, true);
    header.setUint32(18, bytes.length, true);
    header.setUint32(22, bytes.length, true);
    header.setUint16(26, filename.length, true);
    local.push(header.buffer, filename, bytes);

    const record = new DataView(new ArrayBuffer(46));
    record.setUint32(0, 0x02014b50, true);
    record.setUint16(4, 20, true);
    record.setUint16(6, 20, true);
    record.setUint32(16, crc, true);
    record.setUint32(20, bytes.length, true);
    record.setUint32(24, bytes.length, true);
    record.setUint16(28, filename.length, true);
    record.setUint32(42, offset, true);
    directory.push(record.buffer, filename);
    offset += header.byteLength + filename.length + bytes.length;
    dirSize += record.byteLength + filename.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, dirSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...local, ...directory, end.buffer], { type: 'application/zip' });
}

function pendingTextures(includeSmall = false) {
  return [...textures]
    .filter(([handle, info]) => !renderTargets.has(handle) && !exported.has(handle) &&
      (includeSmall || (!flatTextures.has(handle) && Math.min(info.width, info.height) >= 32 &&
        info.width * info.height >= 4096)))
    .sort(([, a], [, b]) => b.width * b.height - a.width * a.height);
}

function isFlat(pixels) {
  for (let i = 4; i < pixels.length; i += 4) {
    if (pixels[i] !== pixels[0] || pixels[i + 1] !== pixels[1] ||
        pixels[i + 2] !== pixels[2] || pixels[i + 3] !== pixels[3]) return false;
  }
  return true;
}

function previewPage(items) {
  return '<!doctype html><meta charset="utf-8"><title>Sunny Bay textures</title>' +
    '<style>body{font:16px system-ui;margin:24px;background:#20242a;color:#eee}' +
    'main{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:16px}' +
    'a{color:inherit;text-decoration:none;overflow-wrap:anywhere}img{display:block;width:100%;height:140px;' +
    'object-fit:contain;background:#40464e;margin-bottom:6px}</style><h1>Sunny Bay textures</h1><main>' +
    items.map(({ name, width, height }) => '<a href="' + name + '"><img loading="lazy" src="' + name +
      '" alt=""><span>' + name + '</span></a>').join('') + '</main>';
}

async function exportTextures(includeSmall) {
  const pending = pendingTextures(includeSmall);
  if (!pending.length) return { error: includeSmall
    ? 'No new eligible textures. Explore more of the game first.'
    : 'No large textures queued. Explore more or use /textures export all.' };
  const files = [];
  const manifest = [];
  const readers = new Map();
  let pixels = 0;
  let failed = 0;
  let flat = 0;
  for (const [texture, info] of pending) {
    if (files.length >= BATCH_FILES || pixels + info.width * info.height > BATCH_PIXELS) break;
    if (!textures.has(texture) || renderTargets.has(texture) || info.context.isContextLost()) continue;
    try {
      let reader = readers.get(info.context);
      if (!reader) {
        reader = createReader(info.context);
        readers.set(info.context, reader);
      }
      const rgba = reader.read(texture, info);
      if (!includeSmall && isFlat(rgba)) {
        flatTextures.add(texture);
        flat++;
        await new Promise((resolve) => setTimeout(resolve, 0));
        continue;
      }
      const bytes = await toPNG(rgba, info.width, info.height);
      const name = 'texture-' + String(info.id).padStart(4, '0') + '-' + info.width + 'x' + info.height + '.png';
      files.push({ name, bytes });
      manifest.push({ name, width: info.width, height: info.height,
        internalFormat: '0x' + info.format.toString(16) });
      pixels += info.width * info.height;
    } catch (error) {
      failed++;
      api.log(error);
    }
    exported.add(texture);
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  for (const reader of readers.values()) reader.dispose();
  if (!files.length) return { error: flat
    ? 'The queued textures were flat. Use /textures export all to include them.'
    : 'No textures could be exported in this batch.' };
  files.push({ name: 'index.html', bytes: encoder.encode(previewPage(manifest)) });
  files.push({ name: 'manifest.json', bytes: encoder.encode(JSON.stringify({ format: 1, textures: manifest }, null, 2)) });
  const url = URL.createObjectURL(makeZip(files));
  const download = document.createElement('a');
  download.href = url;
  download.download = 'sunny-bay-textures-' + new Date().toISOString().replaceAll(':', '-') + '.zip';
  try {
    download.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return 'Export requested · ' + manifest.length + ' PNGs · ' + failed + ' failed · ' +
    pendingTextures(includeSmall).length + ' still queued.';
}

api.commands.register('textures', async (args) => {
  const command = args.join(' ');
  if (!command || command === 'status') {
    return pendingTextures().length + ' large textures queued · ' + pendingTextures(true).length +
      ' total queued · ' + dropped + ' tracking entries skipped';
  }
  if (command !== 'export' && command !== 'export all') return { error: 'Usage: /textures status | export [all]' };
  if (busy) return { error: 'A texture export is already running.' };
  busy = true;
  try {
    return await exportTextures(command === 'export all');
  } finally {
    busy = false;
  }
}, 'export loaded game textures as PNGs');
