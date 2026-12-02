// ==SunnyMod==
// @id           shader-loader
// @name         Shader Loader
// @version      0.3.0
// @apiVersion   1
// @description  Loads shaderpacks from ZIP files. Use /shaders for controls.
// ==/SunnyMod==

const availablePacks = api.shaderpacks?.packs || [];
const selectedPack = api.storage.get('pack', 'sunset');
const activePack = availablePacks.find((pack) => pack.id === selectedPack)
  || availablePacks.find((pack) => pack.id === 'sunset') || availablePacks[0];
if (!activePack) {
  api.commands.register('shaders', async (args) => {
    if (args[0] === 'folder' && api.shaderpacks) {
      const result = await api.shaderpacks.openFolder();
      return result?.error ? result : 'Opened the shaderpacks folder.';
    }
    return api.shaderpacks
      ? { error: api.shaderpacks.errors.join(' · ') || 'No shaderpacks found. Use /shaders folder, then restart.' }
      : { error: 'This Shader Loader needs the updated wrapper.' };
  });
  return;
}

const locations = new WeakMap();
const programs = new WeakMap();
let enabled = false;
let nativeSun;
let unityHooks;

function releaseNativeSun() {
  nativeSun?.dispose();
  nativeSun = null;
}

function setNativeSun() {
  // Unity directional light travels along local +Z, away from the sun.
  const heading = (azimuth + 180) * Math.PI / 360;
  const tilt = elevation * Math.PI / 360;
  const sx = Math.sin(tilt);
  const cx = Math.cos(tilt);
  const sy = Math.sin(heading);
  const cy = Math.cos(heading);
  api.events.emit('unity-hook-api:request', (value) => { unityHooks = value; });
  if (!unityHooks) api.events.emit('ghosts-api:request', (value) => { unityHooks = value; });
  if (!unityHooks?.createSunOverride) {
    return false;
  }
  try {
    nativeSun ||= unityHooks.createSunOverride();
    nativeSun.write([cy * sx, sy * cx, -sy * sx, cy * cx]);
    return true;
  } catch (error) {
    releaseNativeSun();
    api.log(error);
    return false;
  }
}
let azimuth = activePack.azimuth;
let elevation = activePack.elevation;
let revision = 0;
let direction;
let rotateShadows = false;
let shadowTransform;
let stockSun;
let shadowTarget;
let shadowProgram;
let liveGameContext;
let liveGameProgram;
let casterSnapshot;
let shadowFrame = 0;
let shadowFramePending = false;
let patchedReceiver;

function updateDirection() {
  const heading = azimuth * Math.PI / 180;
  const pitch = elevation * Math.PI / 180;
  direction = [Math.sin(heading) * Math.cos(pitch), Math.sin(pitch), Math.cos(heading) * Math.cos(pitch)];
  nextRevision();
}

function nextRevision() {
  restoreReceiver();
  revision++;
  if (!rotateShadows) shadowTransform = null;
  stockSun = null;
}
updateDirection();

const gl = window.WebGL2RenderingContext?.prototype;
if (!gl) {
  api.commands.register('sunset', () => ({ error: 'WebGL 2 is unavailable.' }));
  return;
}

const getLocation = gl.getUniformLocation;
const uniform4fv = gl.uniform4fv;
const uniform4f = gl.uniform4f;
const useProgram = gl.useProgram;
const isGame = (context) => context.canvas.id === 'unity-canvas';

gl.getUniformLocation = function (program, name) {
  const location = getLocation.call(this, program, name);
  if (!location || !isGame(this)) return location;

  const base = name.replace(/\[\d+\]$/, '');
  if (base === '_MainLightPosition' || base === '_MainLightColor') {
    const entry = { name: base, location, stock: null, revision };
    locations.set(location, entry);
    if (!programs.has(program)) programs.set(program, []);
    programs.get(program).push(entry);
  }
  return location;
};

function sunsetValue(entry) {
  const [x, y, z, w] = entry.stock;
  if (!enabled) return entry.stock;
  // URP packs the direction toward the sun with w=0 for directional lights.
  if (entry.name === '_MainLightPosition') return !nativeSun && w === 0 ? [...direction, w] : entry.stock;
  return [x, y * 0.54, z * 0.27, w];
}

function upload(context, entry, stock) {
  entry.stock = stock;
  entry.revision = revision;
  const value = sunsetValue(entry);
  uniform4fv.call(context, entry.location, value);
  if (entry.name === '_MainLightPosition') stockSun = stock;
}

gl.uniform4fv = function (location, values, offset = 0, length = 0) {
  const entry = locations.get(location);
  if (!entry || !values || (length || values.length - offset) !== 4) {
    return uniform4fv.apply(this, arguments);
  }
  return upload(this, entry, [values[offset], values[offset + 1], values[offset + 2], values[offset + 3]]);
};

gl.uniform4f = function (location, x, y, z, w) {
  const entry = locations.get(location);
  return entry ? upload(this, entry, [x, y, z, w]) : uniform4f.apply(this, arguments);
};

// Leave Unity's uniform block intact. Apply the world transform as the shader
// reads each column of the original projection.
const receiverSources = new WeakMap();
const receiverPrograms = new WeakMap();
const shaderSource = gl.shaderSource;
const compileShader = gl.compileShader;
const receiverUniform = 'sbhShadowWorldTransform';
const stockTransform = new Float32Array(16);

function rewriteReceiver(source) {
  const matrix = 'hlslcc_mtx4x4_MainLightWorldToShadow';
  const declaration = /\bvec4\s+hlslcc_mtx4x4_MainLightWorldToShadow\s*\[\s*20\s*\]\s*;/;
  const member = declaration.exec(source);
  if (!member || !/\buniform\s+LightShadows\s*\{/.test(source.slice(0, member.index))) return source;
  const end = /^[^{}]*\}\s*;/.exec(source.slice(member.index + member[0].length));
  if (!end) return source;
  const split = member.index + member[0].length + end[0].length;
  const tail = source.slice(split);
  const accesses = new RegExp('\\b' + matrix + '\\s*\\[([^;{}\\[\\]]+)\\]', 'g');
  const code = tail.replace(accesses, 'sbhShadowColumn($1)');
  if (code === tail || code.includes(matrix)) return source;
  return source.slice(0, split) + `
uniform highp mat4 ${receiverUniform};
highp vec4 sbhShadowColumn(int index) {
  if (${receiverUniform}[3].w == 0.0) return ${matrix}[index];
  int column = index % 4;
  int base = index - column;
  return mat4(${matrix}[base], ${matrix}[base + 1], ${matrix}[base + 2], ${matrix}[base + 3])
    * ${receiverUniform}[column];
}
` + code;
}

const atmospherePrograms = new WeakMap();
let coolAmbient = false;
let distanceHaze = false;
let atmosphereRevision = 0;
let atmosphereMatches = 0;
let atmosphereContext;
let atmosphereProgram;

function rewriteAtmosphere(source) {
  if (!/\b(?:_MainLightColor|_MainLightPosition|hlslcc_mtx4x4_MainLightWorldToShadow)\b/.test(source)) {
    return source;
  }
  const outputs = [...source.matchAll(
    /^\s*(?:layout\s*\([^\n]*\)\s*)?out\s+(?:(?:lowp|mediump|highp)\s+)?(?:vec[234]|float)\s+(\w+)\s*;/gm
  )];
  if (outputs.length !== 1 || !/\bvec4\b/.test(outputs[0][0])) return source;
  const main = /\bvoid\s+main\s*\(\s*(?:void\s*)?\)\s*\{/;
  if (!main.test(source)) return source;
  const color = outputs[0][1];
  return source.replace(main, 'void sbhSceneMain() {') + `
uniform highp vec2 sbhAtmosphere;
${activePack.atmosphere}
void main() {
  sbhSceneMain();
  sbhPackAtmosphere(${color});
}
`;
}

function syncAtmosphere(context, program) {
  if (!program || !atmosphereRevision) return;
  let state = atmospherePrograms.get(program);
  if (!state) {
    state = { location: getLocation.call(context, program, 'sbhAtmosphere'), revision: 0 };
    atmospherePrograms.set(program, state);
    if (state.location) atmosphereMatches++;
  }
  if (!state.location || state.revision === atmosphereRevision) return;
  context.uniform2f(state.location, Number(coolAmbient), Number(distanceHaze));
  state.revision = atmosphereRevision;
}

function updateAtmosphere() {
  atmosphereRevision++;
  if (atmosphereContext) syncAtmosphere(atmosphereContext, atmosphereProgram);
}

gl.shaderSource = function (shader, source) {
  if (!isGame(this)) return shaderSource.apply(this, arguments);
  const receiver = rewriteReceiver(source);
  const fragment = this.getShaderParameter(shader, this.SHADER_TYPE) === this.FRAGMENT_SHADER;
  const rewritten = fragment ? rewriteAtmosphere(receiver) : receiver;
  if (rewritten !== source) receiverSources.set(shader, { source, receiver });
  else receiverSources.delete(shader);
  return shaderSource.call(this, shader, rewritten);
};

gl.compileShader = function (shader) {
  compileShader.apply(this, arguments);
  const original = receiverSources.get(shader);
  if (original && !this.getShaderParameter(shader, this.COMPILE_STATUS)) {
    receiverSources.delete(shader);
    if (original.receiver !== original.source) {
      shaderSource.call(this, shader, original.receiver);
      compileShader.call(this, shader);
      if (this.getShaderParameter(shader, this.COMPILE_STATUS)) return;
    }
    shaderSource.call(this, shader, original.source);
    compileShader.call(this, shader);
  }
};

function applyReceiverTransform(context, program, transform) {
  let state = receiverPrograms.get(program);
  if (!state) {
    state = { location: getLocation.call(context, program, receiverUniform), transform: null };
    receiverPrograms.set(program, state);
  }
  if (!state.location) return false;
  if (state.transform !== transform) {
    if (transform && !transform.shaderMatrix) {
      const { pivot, rotation } = transform;
      const translation = pivot.map((value, i) =>
        value - rotation.reduce((sum, column, j) => sum + column[i] * pivot[j], 0));
      transform.shaderMatrix = new Float32Array([
        ...rotation[0], 0, ...rotation[1], 0, ...rotation[2], 0, ...translation, 1,
      ]);
    }
    context.uniformMatrix4fv(state.location, false, transform?.shaderMatrix || stockTransform);
    state.transform = transform;
  }
  return true;
}

gl.useProgram = function (program) {
  useProgram.call(this, program);
  if (isGame(this)) {
    atmosphereContext = liveGameContext = this;
    atmosphereProgram = liveGameProgram = program;
    syncAtmosphere(this, program);
  }
  if (this === shadowContext) shadowProgram = program;
  if (program && !rotateShadows && receiverPrograms.get(program)?.transform) {
    applyReceiverTransform(this, program, null);
  }
  for (const entry of programs.get(program) || []) {
    if (entry.stock && entry.revision !== revision) upload(this, entry, entry.stock);
  }
};

let shadowContext;
const deleteFramebuffer = gl.deleteFramebuffer;
gl.deleteFramebuffer = function (framebuffer) {
  if (this === shadowContext && framebuffer && framebuffer === shadowTarget) {
    restoreReceiver();
    shadowTarget = null;
    casterSnapshot = null;
    shadowTransform = null;
  }
  return deleteFramebuffer.apply(this, arguments);
};
function attachmentType(context, slot) {
  const type = context.getFramebufferAttachmentParameter(
    context.DRAW_FRAMEBUFFER, slot, context.FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE
  );
  if (type === context.TEXTURE) return 'texture';
  if (type === context.RENDERBUFFER) return 'renderbuffer';
  return 'none';
}

for (const method of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
  const draw = gl[method];
  if (typeof draw !== 'function') continue;
  gl[method] = function () {
    if (this === shadowContext) {
      if (rotateShadows) return drawWithProjection(this, draw, arguments);
      if (shadowProgram && receiverPrograms.get(shadowProgram)?.transform) {
        applyReceiverTransform(this, shadowProgram, null);
      }
    }
    return draw.apply(this, arguments);
  };
}

const projectionPrograms = new WeakMap();
const receiverSnapshots = new WeakMap();
const bufferSubData = gl.bufferSubData;

function writeReceiver(context, buffer, offset, data) {
  const target = context.COPY_WRITE_BUFFER;
  const previous = context.getParameter(context.COPY_WRITE_BUFFER_BINDING);
  try {
    context.bindBuffer(target, buffer);
    bufferSubData.call(context, target, offset, data);
  } finally {
    context.bindBuffer(target, previous);
  }
}

function restoreReceiver() {
  if (!patchedReceiver) return;
  const { context, buffer, offset, snapshot } = patchedReceiver;
  patchedReceiver = null;
  if (!context.isContextLost()) writeReceiver(context, buffer, offset, snapshot.stock);
}

const deleteBuffer = gl.deleteBuffer;
gl.deleteBuffer = function (buffer) {
  if (patchedReceiver?.context === this && patchedReceiver.buffer === buffer) patchedReceiver = null;
  return deleteBuffer.apply(this, arguments);
};

// Keep a CPU copy of the shadow matrices when Unity uploads new values.
function mirrorShadowUpload(snapshot, destination, source, sourceOffset = 0, length = 0) {
  if (!ArrayBuffer.isView(source) || !source.BYTES_PER_ELEMENT) return false;
  const elementBytes = source.BYTES_PER_ELEMENT;
  const start = sourceOffset * elementBytes;
  const size = length ? length * elementBytes : source.byteLength - start;
  if (start < 0 || size < 0 || start + size > source.byteLength) return false;
  const overlapStart = Math.max(snapshot.offset, destination);
  const overlapEnd = Math.min(snapshot.offset + snapshot.stock.byteLength, destination + size);
  if (overlapStart >= overlapEnd) return true;

  const into = new Uint8Array(snapshot.stock.buffer);
  const from = new Uint8Array(source.buffer, source.byteOffset + start + overlapStart - destination,
    overlapEnd - overlapStart);
  into.set(from, overlapStart - snapshot.offset);
  snapshot.transform = null;
  snapshot.frame = shadowFrame;
  return true;
}

for (const method of ['bufferData', 'bufferSubData', 'copyBufferSubData']) {
  const write = gl[method];
  gl[method] = function () {
    if (patchedReceiver?.context === this) {
      const target = arguments[method === 'copyBufferSubData' ? 1 : 0];
      if (target === this.UNIFORM_BUFFER || target === this.COPY_WRITE_BUFFER ||
          (method === 'copyBufferSubData' && arguments[0] === this.COPY_READ_BUFFER)) restoreReceiver();
    }
    const result = write.apply(this, arguments);
    if (rotateShadows && this === shadowContext) {
      const target = arguments[method === 'copyBufferSubData' ? 1 : 0];
      if (target === this.UNIFORM_BUFFER || target === this.COPY_WRITE_BUFFER) {
        const binding = target === this.UNIFORM_BUFFER ? this.UNIFORM_BUFFER_BINDING : this.COPY_WRITE_BUFFER_BINDING;
        const buffer = this.getParameter(binding);
        const snapshot = receiverSnapshots.get(buffer);
        if (snapshot && (snapshot.frame < shadowFrame - 1 || method !== 'bufferSubData' ||
            !mirrorShadowUpload(snapshot, arguments[1], arguments[2], arguments[3], arguments[4]))) {
          receiverSnapshots.delete(buffer);
        }
      }
    }
    return result;
  };
}

const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];

function makeShadowTransform(matrix, sun) {
  const rows = Array.from({ length: 3 }, (_, i) => [matrix[i], matrix[i + 4], matrix[i + 8]]);
  const pivot = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const norm = dot(rows[i], rows[i]);
    if (norm < 1e-10) return null;
    for (let j = 0; j < 3; j++) pivot[j] -= rows[i][j] * matrix[12 + i] / norm;
  }
  const magnitude = Math.hypot(...sun);
  if (magnitude < 1e-6) return null;
  const stock = sun.map((value) => value / magnitude);
  // Map the desired sun vector back into Unity's original light space.
  const cosine = Math.max(-1, Math.min(1, dot(direction, stock)));
  const axis = cross(direction, stock);
  const sine = Math.hypot(...axis);
  if (sine < 1e-6 && cosine < 0) {
    axis.splice(0, 3, ...cross(direction, Math.abs(direction[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
  }
  const length = Math.hypot(...axis);
  const unit = length < 1e-6 ? [1, 0, 0] : axis.map((value) => value / length);
  const rotation = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((basis) => {
    const perpendicular = cross(unit, basis);
    return basis.map((value, i) =>
      cosine * value + sine * perpendicular[i] + (1 - cosine) * dot(unit, basis) * unit[i]);
  });
  return { pivot, rotation };
}

function rotateProjection(values, { pivot, rotation }) {
  const result = values.slice();
  for (let base = 0; base < values.length; base += 16) {
    for (let row = 0; row < 4; row++) {
      const original = [values[base + row], values[base + row + 4], values[base + row + 8]];
      const rotated = rotation.map((column) => dot(original, column));
      for (let col = 0; col < 3; col++) result[base + row + col * 4] = rotated[col];
      result[base + row + 12] += dot(original, pivot) - dot(rotated, pivot);
    }
  }
  return result;
}

function projectionLayout(context, program) {
  if (projectionPrograms.has(program)) return projectionPrograms.get(program);
  const layout = {};
  const count = context.getProgramParameter(program, context.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const uniform = context.getActiveUniform(program, i);
    if (!uniform) continue;
    if (uniform.name === '_LightDirection') layout.lightDirection = true;
    if (uniform.name === '_ShadowBias') layout.shadowBias = true;
    if (uniform.type !== context.FLOAT_VEC4) continue;
    if (uniform.name === 'hlslcc_mtx4x4unity_MatrixVP[0]' && uniform.size === 4) {
      layout.caster = Array.from({ length: 4 }, (_, column) =>
        getLocation.call(context, program, 'hlslcc_mtx4x4unity_MatrixVP[' + column + ']'));
    }
    if (uniform.name === 'hlslcc_mtx4x4_MainLightWorldToShadow[0]' && uniform.size === 20) {
      const [block] = context.getActiveUniforms(program, [i], context.UNIFORM_BLOCK_INDEX);
      const [offset] = context.getActiveUniforms(program, [i], context.UNIFORM_OFFSET);
      const [stride] = context.getActiveUniforms(program, [i], context.UNIFORM_ARRAY_STRIDE);
      if (offset === 0 && stride === 16 && block >= 0 && block !== 0xffffffff &&
          context.getActiveUniformBlockName(program, block) === 'LightShadows') layout.receiver = block;
    }
  }
  projectionPrograms.set(program, layout);
  return layout;
}

function drawWithProjection(context, draw, args) {
  const program = shadowProgram;
  if (!program) {
    restoreReceiver();
    return draw.apply(context, args);
  }
  const { caster, receiver, lightDirection, shadowBias } = projectionLayout(context, program);
  let drawingShadow = false;
  if (caster?.every(Boolean)) {
    const bound = context.getParameter(context.DRAW_FRAMEBUFFER_BINDING);
    if (!shadowTarget && bound &&
        lightDirection && shadowBias &&
        attachmentType(context, context.DEPTH_ATTACHMENT) === 'texture') {
      shadowTarget = bound;
    }
    drawingShadow = !!shadowTarget && bound === shadowTarget;
  }
  if (drawingShadow) {
    restoreReceiver();
    const sun = stockSun;
    if (!sun || sun[3] !== 0) return draw.apply(context, args);
    const stock = Float32Array.from(caster.flatMap((location) => Array.from(context.getUniform(program, location))));
    if (!casterSnapshot || !stock.every((value, i) => value === casterSnapshot.stock[i]) ||
        !sun.every((value, i) => value === casterSnapshot.sun[i])) {
      const transform = makeShadowTransform(stock, sun.slice(0, 3));
      if (!transform) return draw.apply(context, args);
      casterSnapshot = { stock, sun, transform, changed: rotateProjection(stock, transform) };
    }
    shadowTransform = casterSnapshot.transform;
    const changed = casterSnapshot.changed;
    const write = (values) => caster.forEach((location, column) =>
      uniform4fv.call(context, location, values.subarray(column * 4, column * 4 + 4)));
    write(changed);
    try {
      return draw.apply(context, args);
    } finally {
      write(stock);
    }
  }
  if (receiver !== undefined && applyReceiverTransform(context, program, shadowTransform || null)) {
    restoreReceiver();
    return draw.apply(context, args);
  }
  if (receiver === undefined || !shadowTransform) {
    restoreReceiver();
    return draw.apply(context, args);
  }

  const binding = context.getActiveUniformBlockParameter(program, receiver, context.UNIFORM_BLOCK_BINDING);
  const buffer = context.getIndexedParameter(context.UNIFORM_BUFFER_BINDING, binding);
  const offset = context.getIndexedParameter(context.UNIFORM_BUFFER_START, binding);
  const range = context.getIndexedParameter(context.UNIFORM_BUFFER_SIZE, binding);
  const bytes = 80 * Float32Array.BYTES_PER_ELEMENT;
  if (!buffer || (range && range < bytes)) {
    restoreReceiver();
    return draw.apply(context, args);
  }
  if (patchedReceiver?.buffer === buffer && patchedReceiver.offset === offset &&
      patchedReceiver.snapshot.transform === shadowTransform) {
    return draw.apply(context, args);
  }
  restoreReceiver();
  if (!shadowFramePending) {
    shadowFramePending = true;
    requestAnimationFrame(() => {
      restoreReceiver();
      shadowFrame++;
      shadowFramePending = false;
    });
  }
  const targetType = context.COPY_WRITE_BUFFER;
  const previous = context.getParameter(context.COPY_WRITE_BUFFER_BINDING);
  context.bindBuffer(targetType, buffer);
  try {
    let snapshot = receiverSnapshots.get(buffer);
    if (snapshot?.frame !== shadowFrame || snapshot.offset !== offset) {
      if (offset + bytes > context.getBufferParameter(targetType, context.BUFFER_SIZE)) {
        return draw.apply(context, args);
      }
      const stock = new Float32Array(80);
      context.getBufferSubData(targetType, offset, stock);
      snapshot = { frame: shadowFrame, offset, stock };
      receiverSnapshots.set(buffer, snapshot);
    }
    if (snapshot.transform !== shadowTransform) {
      snapshot.changed = rotateProjection(snapshot.stock, shadowTransform);
      snapshot.transform = shadowTransform;
    }
    bufferSubData.call(context, targetType, offset, snapshot.changed);
    patchedReceiver = { context, buffer, offset, snapshot };
  } finally {
    context.bindBuffer(targetType, previous);
  }
  return draw.apply(context, args);
}

api.commands.register('sunset', (args) => {
  if (args.length === 1 && (args[0] === 'on' || args[0] === 'off')) {
    releaseNativeSun();
    enabled = args[0] === 'on';
    rotateShadows = false;
    nextRevision();
    return 'Sunset ' + args[0] + '.';
  }
  if (args[0] === 'angle' && args.length === 3) {
    const heading = Number(args[1]);
    const pitch = Number(args[2]);
    if (Number.isFinite(heading) && heading >= 0 && heading <= 360 &&
        Number.isFinite(pitch) && pitch >= 0 && pitch <= 90) {
      azimuth = heading;
      elevation = pitch;
      enabled = true;
      restoreReceiver();
      shadowTransform = null;
      casterSnapshot = null;
      shadowFrame++;
      const usingNativeSun = setNativeSun();
      rotateShadows = !usingNativeSun && !!liveGameContext;
      if (rotateShadows) shadowContext = liveGameContext;
      shadowProgram = rotateShadows ? liveGameProgram : null;
      updateDirection();
      return 'Sunset angle: ' + azimuth + '° azimuth, ' + elevation + '° elevation. ' +
        (usingNativeSun ? 'Native Unity sun on.' : rotateShadows ? 'Shader projection on.' : 'Lighting only.');
    }
  }
  return { error: 'Usage: /sunset on | off | angle <azimuth 0–360> <elevation 0–90>' };
}, 'adjust the warm light and sun angle');

// The standalone pack presents its final colour pass on a separate canvas so
// Unity retains ownership of its WebGL state and render targets.
let antialias;
let antialiasError;
let presentPending = false;

function createAntialias(source) {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;pointer-events:none;z-index:1;visibility:hidden;';
  const context = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
  if (!context) throw new Error('Could not create the FXAA context.');

  const vertex = `#version 300 es
    out vec2 uv;
    void main() {
      uv = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
      gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
    }`;
  const fragment = `#version 300 es
    precision highp float;
    uniform sampler2D scene;
    in vec2 uv;
    out vec4 color;
    float luma(vec3 rgb) { return dot(rgb, vec3(0.299, 0.587, 0.114)); }
    void main() {
      vec2 px = 1.0 / vec2(textureSize(scene, 0));
      vec3 center = texture(scene, uv).rgb;
      float m = luma(center);
      float nw = luma(texture(scene, uv + px * vec2(-1.0,  1.0)).rgb);
      float ne = luma(texture(scene, uv + px * vec2( 1.0,  1.0)).rgb);
      float sw = luma(texture(scene, uv + px * vec2(-1.0, -1.0)).rgb);
      float se = luma(texture(scene, uv + px * vec2( 1.0, -1.0)).rgb);
      float lo = min(m, min(min(nw, ne), min(sw, se)));
      float hi = max(m, max(max(nw, ne), max(sw, se)));
      if (hi - lo < max(0.045, hi * 0.12)) {
        color = vec4(center, 1.0);
        return;
      }
      vec2 direction = vec2(sw + se - nw - ne, nw + sw - ne - se);
      float reduce = max((nw + ne + sw + se) * 0.03125, 0.0078125);
      direction = clamp(direction / (min(abs(direction.x), abs(direction.y)) + reduce),
        vec2(-8.0), vec2(8.0)) * px;
      vec3 a = 0.5 * (texture(scene, uv - direction / 6.0).rgb +
                      texture(scene, uv + direction / 6.0).rgb);
      vec3 b = a * 0.5 + 0.25 * (texture(scene, uv - direction * 0.5).rgb +
                                 texture(scene, uv + direction * 0.5).rgb);
      float lb = luma(b);
      color = vec4(lb < lo || lb > hi ? a : b, 1.0);
    }`;
  const program = context.createProgram();
  for (const [type, source] of [[context.VERTEX_SHADER, vertex], [context.FRAGMENT_SHADER, fragment]]) {
    const shader = context.createShader(type);
    context.shaderSource(shader, source);
    context.compileShader(shader);
    if (!context.getShaderParameter(shader, context.COMPILE_STATUS)) {
      throw new Error(context.getShaderInfoLog(shader) || 'FXAA shader compilation failed.');
    }
    context.attachShader(program, shader);
    context.deleteShader(shader);
  }
  context.linkProgram(program);
  if (!context.getProgramParameter(program, context.LINK_STATUS)) {
    throw new Error(context.getProgramInfoLog(program) || 'FXAA shader linking failed.');
  }
  context.useProgram(program);
  const texture = context.createTexture();
  context.bindTexture(context.TEXTURE_2D, texture);
  context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MIN_FILTER, context.LINEAR);
  context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MAG_FILTER, context.LINEAR);
  context.texParameteri(context.TEXTURE_2D, context.TEXTURE_WRAP_S, context.CLAMP_TO_EDGE);
  context.texParameteri(context.TEXTURE_2D, context.TEXTURE_WRAP_T, context.CLAMP_TO_EDGE);
  context.pixelStorei(context.UNPACK_FLIP_Y_WEBGL, true);

  function position() {
    const rect = source.getBoundingClientRect();
    Object.assign(canvas.style, {
      left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px',
    });
  }
  const observer = new ResizeObserver(position);
  observer.observe(source);
  position();
  document.body.append(canvas);
  return { source, canvas, context, observer, program, texture, frames: 0 };
}

function stopAntialias() {
  if (!antialias) return;
  const { canvas, context, observer, texture, program } = antialias;
  antialias = null;
  observer.disconnect();
  canvas.remove();
  context.deleteTexture(texture);
  context.deleteProgram(program);
}

function presentAntialias() {
  presentPending = false;
  if (!antialias) return;
  const { canvas, context, source } = antialias;
  if (context.isContextLost() || !source.isConnected) {
    antialiasError = 'FXAA surface is unavailable.';
    stopAntialias();
    return;
  }
  try {
    const resized = canvas.width !== source.width || canvas.height !== source.height || !antialias.frames;
    if (resized) {
      canvas.width = source.width;
      canvas.height = source.height;
      context.viewport(0, 0, canvas.width, canvas.height);
      context.texImage2D(context.TEXTURE_2D, 0, context.RGBA, context.RGBA, context.UNSIGNED_BYTE, source);
    } else {
      context.texSubImage2D(context.TEXTURE_2D, 0, 0, 0, context.RGBA, context.UNSIGNED_BYTE, source);
    }
    context.drawArrays(context.TRIANGLES, 0, 3);
    if (!antialias.frames) canvas.style.visibility = 'visible';
    antialias.frames++;
  } catch (err) {
    antialiasError = err.message;
    stopAntialias();
  }
}

// Coalesce Unity's draws and sample after its current frame has been submitted,
// before the browser composites and clears a non-preserved drawing buffer.
for (const method of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'blitFramebuffer']) {
  const draw = gl[method];
  if (typeof draw !== 'function') continue;
  gl[method] = function () {
    const result = draw.apply(this, arguments);
    if (antialias?.source === this.canvas && !presentPending) {
      presentPending = true;
      queueMicrotask(presentAntialias);
    }
    return result;
  };
}

api.commands.register('shaders', async (args) => {
  const command = args.join(' ');
  if (command === 'folder') {
    const result = await api.shaderpacks.openFolder();
    return result?.error ? result : 'Opened the shaderpacks folder.';
  }
  if (command === 'list') {
    return availablePacks.map((pack) => pack.id + (pack === activePack ? ' (loaded)' : '')).join(' · ') +
      (api.shaderpacks.errors.length ? ' · Skipped: ' + api.shaderpacks.errors.join(' · ') : '');
  }
  if (!command || command === 'status') {
    return activePack.name + ' · ' + (enabled ? 'lighting on' : 'lighting off') + ' · FXAA ' +
      (antialias ? 'on (' + antialias.frames + ' frames)' : 'off' + (antialiasError ? ' · ' + antialiasError : '')) +
      ' · cool shade ' + (coolAmbient ? 'on' : 'off') + ' · haze ' + (distanceHaze ? 'on' : 'off') +
      ' · atmosphere shaders ' + atmosphereMatches;
  }
  if (args.length === 2 && ['ambient', 'haze'].includes(args[0]) && ['on', 'off'].includes(args[1])) {
    if (args[0] === 'ambient') coolAmbient = args[1] === 'on';
    else distanceHaze = args[1] === 'on';
    updateAtmosphere();
    return (args[0] === 'ambient' ? 'Cool shade' : 'Distance haze') + ' ' + args[1] + '.';
  }
  if (command === 'off' || command === 'aa off') {
    stopAntialias();
    if (command === 'off') {
      defaultsPending = false;
      releaseNativeSun();
      coolAmbient = distanceHaze = false;
      updateAtmosphere();
      enabled = rotateShadows = false;
      nextRevision();
    }
    return command === 'off' ? 'Sunset effects off.' : 'FXAA off.';
  }
  if (args.length === 2 && args[0] === 'use') {
    const pack = availablePacks.find((item) => item.id === args[1]);
    if (!pack) return { error: 'Unknown shaderpack. Use /shaders list.' };
    api.storage.set('pack', pack.id);
    if (pack !== activePack) return 'Selected ' + pack.name + '. Restart to load its shaders.';
    startPackDefaults();
    return pack.name + ' defaults enabled.';
  }
  if (command === 'aa on') {
    if (antialias) return 'FXAA is already on.';
    const source = document.querySelector('#unity-canvas');
    if (!window.unityInstance || !source?.width || !source?.height) return { error: 'Wait for the game to load.' };
    try {
      antialias = createAntialias(source);
      antialiasError = null;
      return 'FXAA on.';
    } catch (err) {
      antialiasError = err.message;
      return { error: 'FXAA unavailable. ' + antialiasError };
    }
  }
  return { error: 'Usage: /shaders folder | list | use <id> | aa/ambient/haze on/off | status | off' };
}, 'control the Sunset shaderpack and its anti-aliasing pass');

let defaultsPending = false;

function enableDefaultShadows() {
  if (setNativeSun()) {
    rotateShadows = false;
    return;
  }
  if (!liveGameContext) return;
  shadowContext = liveGameContext;
  shadowProgram = liveGameProgram;
  rotateShadows = true;
}

function startPackDefaults() {
  const defaults = activePack.defaults;
  enabled = defaults.lighting;
  coolAmbient = defaults.ambient;
  distanceHaze = defaults.haze;
  azimuth = activePack.azimuth;
  elevation = activePack.elevation;
  updateDirection();
  updateAtmosphere();
  if (!defaults.aa) stopAntialias();
  if (!defaults.shadows) {
    releaseNativeSun();
    rotateShadows = false;
    nextRevision();
  }
  if (defaultsPending) return;
  defaultsPending = true;
  const waitForGame = () => {
    if (!defaultsPending) return;
    if (!window.unityInstance || !liveGameContext) {
      setTimeout(waitForGame, 150);
      return;
    }
    defaultsPending = false;
    if (defaults.shadows) enableDefaultShadows();
    if (defaults.aa && !antialias) {
      try {
        antialias = createAntialias(liveGameContext.canvas);
      } catch (error) {
        antialiasError = error.message;
      }
    }
  };
  waitForGame();
}

startPackDefaults();
