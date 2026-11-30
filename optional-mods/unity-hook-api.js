// ==SunnyMod==
// @id           unity-hook-api
// @name         Unity Hook API
// @version      1.2.30
// @apiVersion   1
// @description  Shared build-specific Unity hooks for camera, lighting, and meshes.
// ==/SunnyMod==

const BUILD_HASH = '51565ebbc0fc821d0b0606f5a640587123fda7a5bd9cc8457add2db04c0c635f';
const BUILD_LENGTH = 22394900;
const CAMERA_RIG_UPDATE = 38703;
const TRAFFIC_CAR_UPDATE = 38685;
const HUD_BUILD = 19437;
const DIALOGUE_BUILD = 19376;
const CUTSCENE_BUILD = 19717;
const UI_BUTTON_BUILD = 2157;
const HUD_SHOW_BANNER = 3031;
const HUD_SET_TIMER = 7032;
const HUD_SET_RACE_POSITION = 7033;
const SHOW_MISSION_PANEL = 8935;
const HUD_SET_KEYS = 12084;
const UI_TEXT_SET_TEXT = 26105;
const KEY_STRIP_LABEL_LIMIT = 64;
const HUD_GRAPHIC_CALLS = [
  ['objectiveAccent', 3788, [0x10, 0xd4, 0x26, 0x1a]],
  ['promptCapBacking', 6233, [0x10, 0xb0, 0x0c, 0x22, 2]],
  ['flightHelpTitle', 8587, [0x10, 0x9b, 0x07, 0x1a]],
  ['hintAccent', 9539, [0x10, 0xd4, 0x26, 0x1a]],
  ['hintIconBackground', 9721, [0x10, 0xf0, 0x08, 0x22]],
  ['hintIcon', 9946, [0x10, 0xf0, 0x08, 0x1a]],
];
const TRAFFIC_VISUAL_OFFSET = 48;
const TRAFFIC_BUCKETS = 256;
const DRAW_ATTACHMENT_MESH = 22119;
const MESH_TYPE_SLOT = 2846640;
const SET_WORLD_POSITION = 979;
const SET_WORLD_ROTATION = 1109;
const HOOKS = new Map([[38265, 'replayPlayer'], [CAMERA_RIG_UPDATE, 'replayCameraRig']]);
const FIELDS = { current: 36, nearby: 76, parked: 80, traffic: 84, jackable: 88 };
const GETTERS = {
  sunsetGetSun: 54029,
  initializeType: 532, newManagedObject: 535, newManagedArray: 551,
  meshConstructor: 2706, setMeshChannel: 22922, setMeshIndices: 13119,
  getGraphicColor: 14553, setGraphicColor: 51304,
  getRectAnchoredPosition: 1225, setRectAnchoredPosition: 905,
  getTransformRect: 956,
  getGameManager: 38089, getGameHud: 38489, isGameMapOpen: 19641,
  getComponentGameObject: 616, getGameObjectActiveSelf: 1823, setGameObjectActive: 719,
  meshVertexCount: 9315,
  cloneUnityObject: 13140, setSkinnedMesh: 5949, recalculateMeshBounds: 22902,
  meshHasAttribute: 13150, meshReadAttribute: 23004,
  meshSetSubmeshCount: 22908, rendererSetEnabled: 3622,
  recalculateMeshNormals: 22900, readSharedMaterials: 7245, destroyNativeObject: 19972,
  cinematicSetPosition: SET_WORLD_POSITION, cinematicSetRotation: SET_WORLD_ROTATION,
  replayTransform: 573, replayPosition: 641, replayRotation: 1099,
  replayMainCamera: 2543, replayProject: 43205,
  replaySharedMesh: 3604, replayVertices: 4532, replayTriangles: 13111,
  replayLocalToWorld: 4017, replayWorldToLocal: 7620,
  replayView: 5406, replayProjection: 5407,
  replayBones: 7278, replayBindPoses: 9302, replayBoneWeights: 44317,
  replayLinecast: 29394,
};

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

// Keep the follow rig's pose separate from the pose used to render freecam.
function cameraOverrideCode(globals, beforeUpdate) {
  const bytes = (...values) => Uint8Array.of(...values);
  const get = (name) => joinBytes([bytes(0x23), encodeUint(globals.get(name))]);
  const set = (name) => joinBytes([bytes(0x24), encodeUint(globals.get(name))]);
  const call = (index) => joinBytes([bytes(0x10), encodeUint(index)]);
  const pose = get('cinematicPose');
  const transform = bytes(0x20, 16);
  const constant = (value) => bytes(0x41, value);
  const address = (offset) => offset ? joinBytes([pose, constant(offset), bytes(0x6a)]) : pose;
  const restore = (offset, setter) => joinBytes([transform, address(offset), constant(0), call(setter)]);
  const save = (offset, getter) => joinBytes([address(offset), transform, constant(0), call(getter)]);
  const conditional = bytes(0x04, 0x40);
  const end = bytes(0x0b);

  return joinBytes([
    pose, conditional,
    // Local 16 is an existing i32 scratch local in this build.
    bytes(0x20, 0, 0x28, 2, 20, 0x22, 16), conditional,
    transform, bytes(0x28, 2, 8), conditional,
    transform, constant(0), call(GETTERS.replayTransform), bytes(0x22, 16), conditional,
    ...(beforeUpdate ? [
      transform, get('cinematicStockTransform'), bytes(0x46), conditional,
      restore(32, SET_WORLD_POSITION), restore(48, SET_WORLD_ROTATION), end,
    ] : [
      save(32, GETTERS.replayPosition), save(48, GETTERS.replayRotation),
      transform, set('cinematicStockTransform'),
      restore(0, SET_WORLD_POSITION), restore(16, SET_WORLD_ROTATION),
      get('cinematicFrames'), constant(1), bytes(0x6a), set('cinematicFrames'),
    ]),
    end, end, end, end,
    ...(beforeUpdate ? [constant(0), bytes(0x21, 16)] : []),
  ]);
}

function drawAttachmentTail(globals) {
  const bytes = (...values) => Uint8Array.of(...values);
  const get = (name) => joinBytes([bytes(0x23), encodeUint(globals.get(name))]);
  const set = (name) => joinBytes([bytes(0x24), encodeUint(globals.get(name))]);
  const call = (index) => joinBytes([bytes(0x10), encodeUint(index)]);
  const zero = bytes(0x41, 0);
  const one = bytes(0x41, 1);
  const conditional = bytes(0x04, 0x40);
  const block = get('attachmentDrawState');
  const load = (offset) => joinBytes([block, bytes(0x28, 2, offset)]);
  const matrix = joinBytes([block, bytes(0x41, 16, 0x6a)]);
  return joinBytes([
    block, conditional,
    get('replayPlayer'), bytes(0x22, 16), conditional,
    bytes(0x20, 16, 0x28, 2, FIELDS.current), load(0), bytes(0x46), conditional,
    load(4), bytes(0x22, 16, 0x28, 2, 8), conditional,
    matrix, bytes(0x20, 16), zero, call(GETTERS.replayLocalToWorld),
    // Mesh, submesh, matrix, material, layer, camera, properties, cast, receive, probe options.
    load(8), zero, matrix, load(12), zero, zero, zero, one, one, zero, zero, zero, zero,
    call(DRAW_ATTACHMENT_MESH),
    get('attachmentDrawCount'), one, bytes(0x6a), set('attachmentDrawCount'),
    bytes(0x0b, 0x0b, 0x0b, 0x0b),
  ]);
}

function trafficSampleHead(globals) {
  const buffer = joinBytes([Uint8Array.of(0x23), encodeUint(globals.get('trafficSamples'))]);
  // Store this car in a bounded hash bucket. No Unity calls occur in the hook.
  return joinBytes([
    buffer, Uint8Array.of(0x04, 0x40), buffer,
    Uint8Array.of(0x20, 0, 0x41, 4, 0x76, 0x20, 0, 0x41, 9, 0x76, 0x73,
      0x41, 0xff, 1, 0x71, 0x41, 2, 0x74, 0x6a, 0x20, 0, 0x36, 2, 0, 0x0b),
  ]);
}

function wrongWayColorCode(globals) {
  const b = (...bytes) => Uint8Array.of(...bytes);
  const get = (name) => joinBytes([b(0x23), encodeUint(globals.get(name))]);
  const call = (index) => joinBytes([b(0x10), encodeUint(index)]);
  const address = (block, offset) => offset ? joinBytes([block, b(0x41, offset, 0x6a)]) : block;
  const graphic = (offset) => b(0x20, 0, 0x28, 2, offset, 2);
  const when = b(0x04, 0x40);
  const end = b(0x0b);
  const zero = b(0x41, 0);
  // Compare the first nine UTF-16 code units against “WRONG WAY”.
  const match = joinBytes([
    b(0x20, 1), when,
    b(0x20, 1, 0x28, 2, 8, 0x41, 9, 0x4f), when,
    b(0x20, 1, 0x29, 1, 12, 0x42, 0xd7, 0x80, 0xc8, 0x82, 0xf0, 0x89, 0x80, 0x27, 0x51),
    b(0x20, 1, 0x29, 1, 20, 0x42, 0xc7, 0x80, 0x80, 0x81, 0xf0, 0x8a, 0xc0, 0x20, 0x51, 0x71),
    b(0x20, 1, 0x2f, 1, 28, 0x41, 0xd9, 0, 0x46, 0x71, 0x21, 3),
    end, end,
  ]);
  const edits = [[0xcc, 0, 32, 1], [0xc8, 16, 48, 2]];
  const visit = (block, fn) => edits.flatMap(([field, color, original, bit]) => [
    block, b(0x28, 2, 64, 0x41, bit, 0x71), when, ...fn(field, color, original), end,
  ]);
  const wrong = get('hudWrongWayStyle');
  const header = get('hudMissionHeaderStyle');
  const modes = [[wrong, b(0x20, 3)], [header, b(0x20, 3, 0x45)]];
  const restore = (block, active) => [
    block, when, active, b(0x45), when,
    block, b(0x28, 2, 68, 0x20, 0, 0x46), when,
    ...visit(block, (field, _, original) => [graphic(field), address(block, original), zero, call(GETTERS.setGraphicColor)]),
    block, zero, b(0x36, 2, 68), end, end, end,
  ];
  const apply = (block, active) => [
    block, when, active, when,
    block, b(0x28, 2, 68, 0x20, 0, 0x47), when,
    ...visit(block, (field, _, original) => [address(block, original), graphic(field), zero, call(GETTERS.getGraphicColor)]),
    block, b(0x20, 0, 0x36, 2, 68), end,
    ...visit(block, (field, color) => [graphic(field), address(block, color), zero, call(GETTERS.setGraphicColor)]),
    end, end,
  ];
  return joinBytes([wrong, header, b(0x72), when, zero, b(0x21, 3), match,
    ...modes.flatMap(([block, active]) => restore(block, active)),
    ...modes.flatMap(([block, active]) => apply(block, active)), end]);

}

function timerColorCode(globals) {
  const ptr = joinBytes([Uint8Array.of(0x23), encodeUint(globals.get('hudTimerColor'))]);
  // SetTimer passes its stack colour at local 3 + 8 to the virtual setter.
  return joinBytes([
    ptr, Uint8Array.of(0x04, 0x40),
    Uint8Array.of(0x20, 3), ptr, Uint8Array.of(0x29, 3, 0, 0x37, 3, 8),
    Uint8Array.of(0x20, 3), ptr, Uint8Array.of(0x29, 3, 8, 0x37, 3, 16, 0x0b),
  ]);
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
      for (const name of [...HOOKS.values(), 'cinematicPose', 'cinematicFrames', 'cinematicStockTransform', 'attachmentDrawState', 'attachmentDrawCount', 'trafficSamples', 'hudGraphicOwner', 'hudBannerMessage', 'hudWrongWayStyle', 'hudMissionHeaderStyle', 'hudTimerColor', 'hudHideRaceRank', 'hudTimerMessage', 'missionResultsOwner', 'missionResultsSubtitle', 'hudKeyStripBackground', 'hudKeyStripTransform', 'keyStripLabels', 'keyStripLabelCapture', 'dialogueOwner', 'dialogueBackground', 'cutsceneOwner', 'captureSkipButton', 'skipBackground', 'skipText', ...HUD_GRAPHIC_CALLS.map(([name]) => name)]) {
        globals.set(name, count + globals.size);
      }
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
        if (i + imports === HUD_BUILD) {
          const parts = [];
          let from = start.offset;
          for (const [name, call, expected] of HUD_GRAPHIC_CALLS) {
            const at = start.offset + call;
            if (!expected.every((value, index) => body[at + index] === value)) {
              throw new Error('The HUD graphic hook did not match this build.');
            }
            const next = at + 3;
            const slot = encodeUint(globals.get(name));
            const dropped = body[next] === 0x1a;
            parts.push(body.subarray(from, next), Uint8Array.of(0x24), slot);
            if (!dropped) parts.push(Uint8Array.of(0x23), slot);
            if (name === 'objectiveAccent') {
              parts.push(Uint8Array.of(0x20, 0, 0x24), encodeUint(globals.get('hudGraphicOwner')));
            }
            from = next + Number(dropped);
          }
          const patched = joinBytes([...parts, body.subarray(from, end)]);
          replacements.push(body.subarray(last, entry), encodeUint(patched.length), patched);
          last = end;
          start.offset = end;
          continue;
        }
        if ([DIALOGUE_BUILD, CUTSCENE_BUILD, UI_BUTTON_BUILD].includes(i + imports)) {
          const fn = i + imports;
          const original = body.subarray(start.offset, end);
          const patches = [];
          const bytes = (...values) => Uint8Array.of(...values);
          const get = (name) => joinBytes([bytes(0x23), encodeUint(globals.get(name))]);
          const set = (name) => joinBytes([bytes(0x24), encodeUint(globals.get(name))]);
          const owner = (name) => joinBytes([bytes(0x20, 0), set(name)]);
          const insert = (offset, match, patch) => {
            if (!match.every((byte, at) => original[offset + at] === byte)) {
              throw new Error('The cutscene or dialogue UI hook did not match this build.');
            }
            patches.push([offset, patch]);
          };
          if (fn === DIALOGUE_BUILD) {
            insert(430, [0x22, 1], joinBytes([set('dialogueBackground'), get('dialogueBackground'), owner('dialogueOwner')]));
          } else if (fn === CUTSCENE_BUILD) {
            insert(2349, [0x10, 0xed, 0x10], joinBytes([owner('cutsceneOwner'), bytes(0x41, 1), set('captureSkipButton')]));
            insert(2352, [0x22, 1], joinBytes([bytes(0x41, 0), set('captureSkipButton')]));
          } else {
            for (const [offset, local, name] of [[343, 2, 'skipBackground'], [1195, 0, 'skipBackground'], [1818, 0, 'skipText']]) {
              insert(offset + 2, [], joinBytes([
                get('captureSkipButton'), bytes(0x04, 0x40, 0x20, local), set(name), bytes(0x0b),
              ]));
            }
          }
          const parts = [];
          let from = 0;
          for (const [offset, patch] of patches) {
            parts.push(original.subarray(from, offset), patch);
            from = offset;
          }
          const patched = joinBytes([...parts, original.subarray(from)]);
          replacements.push(body.subarray(last, entry), encodeUint(patched.length), patched);
          last = end;
          start.offset = end;
          continue;
        }
        if (i + imports === UI_TEXT_SET_TEXT) {
          if (body[start.offset] !== 0) throw new Error('UI Text hook did not match.');
          const get = (name) => joinBytes([Uint8Array.of(0x23), encodeUint(globals.get(name))]);
          const ptr = get('keyStripLabels');
          const b = (...values) => Uint8Array.of(...values);
          const count = joinBytes([ptr, b(0x28, 2, 0)]);
          const save = joinBytes([
            get('keyStripLabelCapture'), b(0x04, 0x40),
            // Positive 64 needs two bytes in signed LEB128.
            count, b(0x41, KEY_STRIP_LABEL_LIMIT | 0x80, 0, 0x49, 0x04, 0x40),
            ptr, count, b(0x41, 2, 0x74, 0x6a, 0x20, 0, 0x36, 2, 4),
            ptr, count, b(0x41, 1, 0x6a, 0x36, 2, 0, 0x0b, 0x0b),
          ]);
          replacements.push(body.subarray(last, entry), encodeUint(length + save.length),
            body.subarray(start.offset, start.offset + 1), save, body.subarray(start.offset + 1, end));
          last = end;
          start.offset = end;
          continue;
        }
        if (i + imports === HUD_SET_KEYS) {
          const point = start.offset + 737;
          if (![0x10, 0x83, 0x05, 0x21, 3].every((byte, index) => body[point - 5 + index] === byte)) {
            throw new Error('HUD key strip background hook did not match.');
          }
          const labels = joinBytes([Uint8Array.of(0x23), encodeUint(globals.get('keyStripLabels'))]);
          const captureFlag = joinBytes([Uint8Array.of(0x24), encodeUint(globals.get('keyStripLabelCapture'))]);
          const capture = joinBytes([
            Uint8Array.of(0x20, 3, 0x24), encodeUint(globals.get('hudKeyStripBackground')),
            Uint8Array.of(0x20, 0, 0x28, 2, 0xc8, 3, 0x24), encodeUint(globals.get('hudKeyStripTransform')),
            labels, Uint8Array.of(0x04, 0x40), labels,
            Uint8Array.of(0x41, 0, 0x36, 2, 0, 0x41, 1), captureFlag, Uint8Array.of(0x0b),
          ]);
          const stop = joinBytes([Uint8Array.of(0x41, 0), captureFlag]);
          replacements.push(body.subarray(last, entry), encodeUint(length + capture.length + stop.length),
            body.subarray(start.offset, point), capture, body.subarray(point, end - 1), stop, body.subarray(end - 1, end));
          last = end;
          start.offset = end;
          continue;
        }
        if (i + imports === SHOW_MISSION_PANEL) {
          const bodyStart = start.offset;
          const labelDrop = bodyStart + 2296;
          if (![0x10, 0x9b, 7, 0x1a].every((value, index) => body[labelDrop - 3 + index] === value)) {
            throw new Error('Mission results subtitle hook did not match.');
          }
          const save = joinBytes([
            Uint8Array.of(0x24), encodeUint(globals.get('missionResultsSubtitle')),
            Uint8Array.of(0x20, 0, 0x24), encodeUint(globals.get('missionResultsOwner')),
          ]);
          replacements.push(body.subarray(last, entry), encodeUint(length + save.length - 1),
            body.subarray(bodyStart, labelDrop), save, body.subarray(labelDrop + 1, end));
          last = end;
          start.offset = end;
          continue;
        }
        if (i + imports === HUD_SET_RACE_POSITION) {
          const rankColorCall = Uint8Array.of(0x20, 3, 0x20, 4, 0x20, 1, 0x20, 6, 0x11, 2, 0);
          const original = body.subarray(start.offset, end);
          const point = original.findIndex((_, index) =>
            rankColorCall.every((value, offset) => original[index + offset] === value));
          if (point < 0) throw new Error('Race rank colour hook did not match.');
          // This call passes a stack Color at local 4. Keep its RGB and clear alpha.
          const patch = joinBytes([
            Uint8Array.of(0x23), encodeUint(globals.get('hudHideRaceRank')),
            Uint8Array.of(0x04, 0x40, 0x20, 4, 0x41, 0, 0x36, 2, 12, 0x0b),
          ]);
          replacements.push(body.subarray(last, entry), encodeUint(length + patch.length),
            original.subarray(0, point), patch, original.subarray(point));
          last = end;
          start.offset = end;
          continue;
        }
        if (i + imports === HUD_SHOW_BANNER || i + imports === HUD_SET_TIMER) {
          const banner = i + imports === HUD_SHOW_BANNER;
          const functionBody = body.subarray(start.offset, end);
          const timerTail = Uint8Array.of(0x20, 0, 0x20, 3, 0x41, 8, 0x6a, 0x20, 4, 0x20, 2, 0x11, 2, 0);
          const point = banner ? 1 : functionBody.findIndex((_, index) =>
            timerTail.every((value, offset) => functionBody[index + offset] === value));
          if (point < 0 || (banner && functionBody[0] !== 0)) throw new Error('HUD style hook did not match.');
          const patch = banner
            ? joinBytes([Uint8Array.of(0x20, 1, 0x24), encodeUint(globals.get('hudBannerMessage')), wrongWayColorCode(globals)])
            : timerColorCode(globals);
          const parts = [functionBody.subarray(0, point), patch, functionBody.subarray(point)];
          if (!banner) {
            const textWrite = Uint8Array.of(0x20, 2, 0x10, 0x95, 4, 0x20, 2, 0x20, 4, 0x20, 2);
            const textPoint = functionBody.findIndex((_, index) =>
              textWrite.every((value, offset) => functionBody[index + offset] === value));
            if (textPoint < 0 || textPoint >= point) throw new Error('HUD timer text hook did not match.');
            const saveText = joinBytes([Uint8Array.of(0x20, 4, 0x24), encodeUint(globals.get('hudTimerMessage'))]);
            parts.splice(0, 1, functionBody.subarray(0, textPoint), saveText, functionBody.subarray(textPoint, point));
          }
          const patched = joinBytes(parts);
          replacements.push(body.subarray(last, entry), encodeUint(patched.length), patched);
          last = end;
          start.offset = end;
          continue;
        }
        const name = HOOKS.get(i + imports);
        const isTraffic = i + imports === TRAFFIC_CAR_UPDATE;
        if (name || isTraffic) {
          const locals = { offset: start.offset };
          const groups = readUint(body, locals);
          for (let group = 0; group < groups; group++) {
            readUint(body, locals);
            locals.offset++;
          }
          // Save the existing 'this' argument in a dedicated global.
          const hook = isTraffic ? trafficSampleHead(globals)
            : joinBytes([Uint8Array.of(0x20, 0, 0x24), encodeUint(globals.get(name))]);
          const isCamera = i + imports === CAMERA_RIG_UPDATE;
          const head = isCamera ? cameraOverrideCode(globals, true) : new Uint8Array();
          const tail = isCamera ? joinBytes([cameraOverrideCode(globals, false), drawAttachmentTail(globals)]) : new Uint8Array();
          replacements.push(body.subarray(last, entry), encodeUint(length + hook.length + head.length + tail.length),
            body.subarray(start.offset, locals.offset), hook, head, body.subarray(locals.offset, end - 1),
            tail, body.subarray(end - 1, end));
          last = end;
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
const nativeCompile = WebAssembly.compile;
const nativeCompileStreaming = WebAssembly.compileStreaming;
const NativeInstance = WebAssembly.Instance;
const NativeModule = WebAssembly.Module;
const moduleSources = new WeakMap();
let replay;
const attachListeners = new Set();
let probeStatus = 'Waiting for the game to load.';

function byteView(source) {
  if (ArrayBuffer.isView(source)) return new Uint8Array(source.buffer, source.byteOffset, source.byteLength);
  if (source instanceof ArrayBuffer) return new Uint8Array(source);
  return null;
}

function looksLikeWasm(bytes) {
  return bytes?.[0] === 0 && bytes[1] === 97 && bytes[2] === 115 && bytes[3] === 109;
}

async function prepareWasm(bytes, identified = false) {
  if (!looksLikeWasm(bytes)) return null;
  if (bytes.byteLength !== BUILD_LENGTH) {
    if (identified && !replay) probeStatus = 'Unsupported game WASM size (' + bytes.byteLength + ' bytes).';
    return null;
  }
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('');
  if (hex !== BUILD_HASH) {
    if (!replay) probeStatus = 'This game build is unsupported by Unity Hook API.';
    return null;
  }
  return instrument(bytes);
}

function attachInstance(result) {
  const exports = (result.instance || result).exports;
  if (exports?.replayPlayer && exports.replayCameraRig && exports.replayTransform) {
    replay = exports;
    probeStatus = 'Unity Hook API is ready.';
    for (const listener of attachListeners) {
      try { listener(exports); } catch (error) { api.log(error); }
    }
  }
  return result;
}

function reportAttachError(err) {
  if (!replay) probeStatus = 'Unity Hook API could not attach. See the console.';
  api.log(err);
}

async function instantiateBytes(source, imports, identified = false) {
  try {
    const patched = await prepareWasm(byteView(source), identified);
    if (patched) return attachInstance(await nativeInstantiate.call(WebAssembly, patched, imports));
  } catch (err) {
    reportAttachError(err);
  }
  return nativeInstantiate.call(WebAssembly, source, imports);
}

WebAssembly.instantiate = async function (source, imports) {
  const bytes = byteView(source);
  if (bytes?.byteLength === BUILD_LENGTH) return instantiateBytes(source, imports);

  // Instantiation with a compiled Module returns an Instance directly.
  const original = source instanceof NativeModule && moduleSources.get(source);
  if (original) {
    const result = await instantiateBytes(original, imports);
    return result.instance;
  }
  return attachInstance(await nativeInstantiate.call(this, source, imports));
};

if (nativeCompile) {
  WebAssembly.compile = async function (source, ...options) {
    const bytes = byteView(source);
    if (bytes?.byteLength === BUILD_LENGTH) {
      try {
        const patched = await prepareWasm(bytes);
        if (patched) return await nativeCompile.call(this, patched, ...options);
      } catch (err) {
        reportAttachError(err);
      }
    }
    return nativeCompile.call(this, source, ...options);
  };
}

// These also cover Unity/browser paths that compile first and instantiate later.
WebAssembly.Module = new Proxy(NativeModule, {
  construct(target, args, newTarget) {
    const module = Reflect.construct(target, args, newTarget);
    const bytes = byteView(args[0]);
    if (bytes?.byteLength === BUILD_LENGTH) moduleSources.set(module, bytes.slice());
    return module;
  },
});
WebAssembly.Instance = new Proxy(NativeInstance, {
  construct(target, args, newTarget) {
    return attachInstance(Reflect.construct(target, args, newTarget));
  },
});

async function inspectStream(source) {
  const response = await source;
  const named = /\/SunnyBay-Playgama\.wasm(?:\.unityweb)?(?:[?#]|$)/i.test(response.url);
  const anonymous = !response.url || response.url.startsWith('blob:');
  const binType = /^application\/wasm(?:;|$)/i.test(response.headers.get('Content-Type') || '');
  if (!response.ok || !(named || anonymous || binType)) return { response, bytes: null, named };
  // Inspect a clone. The original response stays usable for Unity's normal fallback.
  const bytes = new Uint8Array(await response.clone().arrayBuffer());
  return { response, bytes, named };
}

if (nativeStreaming) {
  WebAssembly.instantiateStreaming = async function (source, imports) {
    const response = await source;
    try {
      const { bytes, named } = await inspectStream(response);
      const patched = bytes && await prepareWasm(bytes, named);
      if (patched) return attachInstance(await nativeInstantiate.call(WebAssembly, patched, imports));
    } catch (err) {
      reportAttachError(err);
    }
    return attachInstance(await nativeStreaming.call(this, response, imports));
  };
}

if (nativeCompileStreaming) {
  WebAssembly.compileStreaming = async function (source, ...options) {
    const response = await source;
    try {
      const { bytes, named } = await inspectStream(response);
      const patched = bytes && await prepareWasm(bytes, named);
      if (patched) return await nativeCompile.call(WebAssembly, patched, ...options);
    } catch (err) {
      reportAttachError(err);
    }
    return nativeCompileStreaming.call(this, response, ...options);
  };
}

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

function carIdentity(vehicle, parked = false) {
  if (!validUnityObject(vehicle)) return null;
  const pointer = heapPointer(vehicle, parked ? 40 : 20);
  const length = pointer && heapPointer(pointer, 8);
  if (!length || length > 128 || pointer % 4 || pointer + 12 + length * 2 > replay.Vi.buffer.byteLength) return null;
  const chars = new Uint16Array(replay.Vi.buffer, pointer + 12, length);
  const name = String.fromCharCode(...chars).trim();
  return name ? { id: name.toLowerCase(), name } : null;
}

function createCameraOverride() {
  if (!replay?.cinematicPose || !replay?.cinematicFrames) throw new Error(probeStatus);
  if (replay.cinematicPose.value) throw new Error('The camera override is already in use.');
  const rig = replay.replayCameraRig.value >>> 0;
  const camera = rig && heapPointer(rig, 20);
  if (!camera) throw new Error('Wait for the gameplay camera.');
  const scratch = replay.ij(64);
  if (!scratch) throw new Error('Could not allocate camera pose.');
  let initial;
  try {
    initial = sampleTransform(camera, scratch);
    if (!initial) throw new Error('Could not read the gameplay camera.');
  } catch (err) {
    replay.jj(scratch);
    throw err;
  }
  let disposed = false;
  const initialFrames = replay.cinematicFrames.value;
  return {
    initial,
    write(position, rotation) {
      if (disposed) return;
      new Float32Array(replay.Vi.buffer, scratch, 8).set([...position, 0, ...rotation]);
      replay.cinematicPose.value = scratch;
    },
    frames: () => (replay.cinematicFrames.value - initialFrames) >>> 0,
    dispose() {
      if (disposed) return;
      disposed = true;
      try {
        if (replay.cinematicPose.value !== scratch) return;
        replay.cinematicPose.value = 0;
        const stock = replay.cinematicStockTransform.value >>> 0;
        replay.cinematicStockTransform.value = 0;
        const rig = replay.replayCameraRig.value >>> 0;
        const camera = rig && heapPointer(rig, 20);
        if (stock && validUnityObject(camera) && replay.replayTransform(camera, 0) === stock &&
            validUnityObject(stock)) {
          replay.cinematicSetPosition(stock, scratch + 32, 0);
          replay.cinematicSetRotation(stock, scratch + 48, 0);
        }
      } finally {
        replay.jj(scratch);
      }
    },
  };
}

function createSunOverride() {
  if (!replay?.sunsetGetSun) throw new Error('Native sun access is unavailable.');
  const light = replay.sunsetGetSun(0) >>> 0;
  if (!validUnityObject(light)) throw new Error('Unity has no assigned Sun light in this scene.');
  const transform = replay.replayTransform(light, 0) >>> 0;
  if (!validUnityObject(transform)) throw new Error('The Sun light has no live transform.');
  const scratch = replay.ij(32);
  if (!scratch) throw new Error('Could not allocate a light rotation.');
  try {
    replay.replayRotation(scratch, transform, 0);
  } catch (err) {
    replay.jj(scratch);
    throw err;
  }
  let disposed = false;
  const isLive = () => validUnityObject(light) && validUnityObject(transform) &&
    replay.sunsetGetSun(0) >>> 0 === light;
  return {
    write(rotation) {
      if (disposed || !isLive()) throw new Error('The scene Sun light changed.');
      new Float32Array(replay.Vi.buffer, scratch + 16, 4).set(rotation);
      replay.cinematicSetRotation(transform, scratch + 16, 0);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      try {
        if (isLive()) replay.cinematicSetRotation(transform, scratch, 0);
      } finally {
        replay.jj(scratch);
      }
    },
  };
}

function readMeshAttribute(mesh, channel, width, vertexCount) {
  if (!replay.meshHasAttribute(mesh, channel, 0)) return null;
  const pointer = replay.meshReadAttribute(mesh, channel, 0, width, 0);
  if (!pointer || heapPointer(pointer, 12) !== vertexCount) return null;
  const values = readIl2CppArray(pointer, Float32Array, width, 100_000);
  return values.every(Number.isFinite) ? { type: heapPointer(pointer, 0), values } : null;
}

function transferCarAppearance(source, stockVertices, vertices, importedUV) {
  const stockCount = stockVertices.length / 3;
  const attributes = [];
  for (const [name, channel, width] of [['vertex colours', 3, 4], ['UV0', 4, 2]]) {
    const attribute = readMeshAttribute(source, channel, width, stockCount);
    if (!attribute) continue;
    const imported = channel === 4 && importedUV;
    attributes.push({
      name: imported ? 'OBJ UV0' : name, channel, width, type: attribute.type,
      stock: imported ? null : attribute.values,
      values: imported || new Float32Array(vertices.length / 3 * width),
    });
  }
  const inferred = attributes.filter(({ stock }) => stock);
  if (!inferred.length) return attributes;

  const sorted = Array.from({ length: stockCount }, (_, i) => i * 3)
    .sort((a, b) => stockVertices[a] - stockVertices[b]);
  for (let i = 0; i < vertices.length; i += 3) {
    let lo = 0;
    let hi = sorted.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (stockVertices[sorted[mid]] < vertices[i]) lo = mid + 1;
      else hi = mid;
    }
    let nearest = sorted[0];
    let best = Infinity;
    for (const direction of [-1, 1]) {
      for (let j = lo - Number(direction < 0); j >= 0 && j < sorted.length; j += direction) {
        const index = sorted[j];
        const dx = stockVertices[index] - vertices[i];
        if (dx * dx > best) break;
        const dy = stockVertices[index + 1] - vertices[i + 1];
        const dz = stockVertices[index + 2] - vertices[i + 2];
        const squared = dx * dx + dy * dy + dz * dz;
        if (squared < best) {
          best = squared;
          nearest = index;
        }
      }
    }
    for (const { width, stock, values } of inferred) {
      const start = nearest / 3 * width;
      values.set(stock.subarray(start, start + width), i / 3 * width);
    }
  }
  return attributes;
}

function createVehicleAttachment(buildGeometry, replacement = null) {
  if (!replay?.attachmentDrawState) throw new Error('Vehicle attachments are unavailable.');
  if (replay.attachmentDrawState.value) throw new Error('A vehicle attachment is already active.');
  const player = replay.replayPlayer.value >>> 0;
  const car = player && heapPointer(player, FIELDS.current);
  if (!validUnityObject(car)) throw new Error('Get into a car first.');
  if (replacement && carIdentity(car)?.id !== replacement.id) {
    throw new Error('Get into a ' + replacement.name + ' first.');
  }
  const visual = heapPointer(car, 28);
  const renderer = visual && heapPointer(visual, 20);
  if (!validUnityObject(renderer)) throw new Error('Could not find this car’s renderer.');
  const source = replay.replaySharedMesh(renderer, 0);
  if (!validUnityObject(source)) throw new Error('Could not read this car’s mesh.');
  const root = replay.replayTransform(car, 0);
  const materials = replay.readSharedMaterials(renderer, 0);
  const material = materials && heapPointer(materials, 12) && heapPointer(materials, 16);
  if (!validUnityObject(root) || !validUnityObject(material)) throw new Error('Car transform or material unavailable.');

  let { vertices, triangles, normals } = replacement || buildGeometry(captureCar(car).vertices);
  if (!(vertices instanceof Float32Array) || !vertices.length || vertices.length % 3 ||
      vertices.length > 100_000 || !vertices.every(Number.isFinite) ||
      !(triangles instanceof Uint32Array) || !triangles.length || triangles.length % 3 ||
      triangles.length > 150_000 || !triangles.every((index) => index < vertices.length / 3)) {
    throw new Error('Invalid attachment geometry.');
  }
  if (normals && (!(normals instanceof Float32Array) || normals.length !== vertices.length ||
      !normals.every(Number.isFinite))) throw new Error('Invalid attachment normals.');
  const uv = replacement?.uv;
  if (uv && (!(uv instanceof Float32Array) || uv.length !== vertices.length / 3 * 2 ||
      !uv.every(Number.isFinite))) throw new Error('Invalid replacement UVs.');
  const appearance = replacement ? transferCarAppearance(source, captureCar(car).vertices, vertices, uv) : [];
  if (uv && !appearance.some(({ channel }) => channel === 4)) {
    throw new Error('This stock car has no compatible UV channel.');
  }
  const remapped = replacement?.prepareAppearance?.(vertices, normals, triangles, appearance);
  if (remapped) ({ vertices, normals, triangles } = remapped);
  const vertexType = heapPointer(replay.replayVertices(source, 0), 0);
  const indexType = heapPointer(replay.replayTriangles(source, 0), 0);
  if (!vertexType || !indexType) throw new Error('Mesh array types are unavailable.');
  const scratch = replay.ij(80);
  if (!scratch) throw new Error('Could not allocate attachment state.');
  let mesh;
  let nativeMesh = 0;
  try {
    replay.initializeType(MESH_TYPE_SLOT);
    const type = heapPointer(MESH_TYPE_SLOT, 0);
    if (!type) throw new Error('Unity Mesh type is unavailable.');
    mesh = replay.newManagedObject(type);
    replay.meshConstructor(mesh, 0);
    nativeMesh = heapPointer(mesh, 8);
    if (!nativeMesh) throw new Error('Unity could not create the mesh.');
    const positions = replay.newManagedArray(vertexType, vertices.length / 3);
    const indices = replay.newManagedArray(indexType, triangles.length);
    if (!positions || !indices) throw new Error('Could not allocate mesh arrays.');
    new Float32Array(replay.Vi.buffer, positions + 16, vertices.length).set(vertices);
    new Uint32Array(replay.Vi.buffer, indices + 16, triangles.length).set(triangles);
    replay.setMeshChannel(mesh, 0, 0, 3, positions, vertices.length / 3, 0, vertices.length / 3, 0, 0);
    for (const { channel, width, type, values } of appearance) {
      const count = values.length / width;
      const array = replay.newManagedArray(type, count);
      if (!array) throw new Error('Could not allocate mesh appearance data.');
      new Float32Array(replay.Vi.buffer, array + 16, values.length).set(values);
      replay.setMeshChannel(mesh, channel, 0, width, array, count, 0, count, 0, 0);
    }
    replay.meshSetSubmeshCount(mesh, 1, 0);
    replay.setMeshIndices(mesh, 0, 0, 1, indices, 0, triangles.length, 1, 0, 0);
    if (normals) {
      const normalArray = replay.newManagedArray(vertexType, normals.length / 3);
      if (!normalArray) throw new Error('Could not allocate mesh normals.');
      new Float32Array(replay.Vi.buffer, normalArray + 16, normals.length).set(normals);
      replay.setMeshChannel(mesh, 1, 0, 3, normalArray, normals.length / 3, 0, normals.length / 3, 0, 0);
    } else {
      replay.recalculateMeshNormals(mesh, 0, 0);
    }
    new Uint32Array(replay.Vi.buffer, scratch, 4).set([car, root, nativeMesh, heapPointer(material, 8)]);
    replay.attachmentDrawCount.value = 0;
    replay.attachmentDrawState.value = scratch;
  } catch (err) {
    if (nativeMesh) replay.destroyNativeObject(nativeMesh, 0, 0);
    replay.jj(scratch);
    throw err;
  }
  let disposed = false;
  let stockHidden = false;
  const nativeRenderer = heapPointer(renderer, 8);
  const draws = () => replay.attachmentDrawCount.value >>> 0;
  return {
    draws,
    appearance: appearance.map(({ name }) => name).join(', '),
    isCurrent() {
      const activePlayer = replay.replayPlayer.value >>> 0;
      return validUnityObject(activePlayer) && heapPointer(activePlayer, FIELDS.current) === car &&
        validUnityObject(renderer) && heapPointer(renderer, 8) === nativeRenderer;
    },
    hideStock() {
      if (!replacement || disposed || stockHidden || !draws() || !this.isCurrent()) return;
      replay.rendererSetEnabled(renderer, 0, 0);
      stockHidden = true;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      replay.attachmentDrawState.value = 0;
      try {
        if (stockHidden && validUnityObject(renderer) && heapPointer(renderer, 8) === nativeRenderer) {
          replay.rendererSetEnabled(renderer, 1, 0);
        }
      } finally {
        try {
          replay.destroyNativeObject(nativeMesh, 0, 0);
        } finally {
          replay.jj(scratch);
        }
      }
    },
  };
}

function createVehicleReplacement(geometry) {
  return createVehicleAttachment(null, geometry);
}
const skinnedCarClasses = new Set();

function findSkinnedCarTargets() {
  const targets = [];
  if (!replay) return targets;
  const player = replay.replayPlayer.value >>> 0;
  if (!validUnityObject(player)) return targets;
  // These three slots already use the car layout exercised by mesh capture.
  // The traffic slot can expose a different component, so check its class first.
  for (const [field, source] of [[FIELDS.current, 'driven'], [FIELDS.nearby, 'nearby'],
    [FIELDS.jackable, 'nearby'], [FIELDS.traffic, 'nearby']]) {
    const car = heapPointer(player, field);
    if (!validUnityObject(car) || targets.some(({ pointer }) => pointer === car)) continue;
    const type = heapPointer(car, 0);
    if (!type || (field === FIELDS.traffic && !skinnedCarClasses.has(type))) continue;
    const identity = carIdentity(car);
    const visual = identity && heapPointer(car, 28);
    if (!visual || !validUnityObject(heapPointer(visual, 20))) continue;
    if (field !== FIELDS.traffic) skinnedCarClasses.add(type);
    targets.push({ pointer: car, source, ...identity });
  }
  return targets;
}

function inspectCarSlots() {
  if (!replay) return [];
  const player = replay.replayPlayer.value >>> 0;
  if (!validUnityObject(player)) return [];
  return Object.entries(FIELDS).map(([slot, offset]) => {
    const pointer = heapPointer(player, offset);
    if (!validUnityObject(pointer)) return { slot, pointer: 0 };
    const identity = carIdentity(pointer, slot === 'parked') || carIdentity(pointer, slot !== 'parked');
    return { slot, pointer, name: identity?.name, compatible: skinnedCarClasses.has(heapPointer(pointer, 0)) };
  });
}

function unityClassIs(object, expected) {
  const klass = heapPointer(object, 0);
  const name = klass && heapPointer(klass, 8);
  if (!name) return false;
  const bytes = new Uint8Array(replay.Vi.buffer);
  for (let i = 0; i < expected.length; i++) {
    if (bytes[name + i] !== expected.charCodeAt(i)) return false;
  }
  return bytes[name + expected.length] === 0;
}

function trafficRenderer(car) {
  if (!validUnityObject(car) || !unityClassIs(car, 'TrafficCar')) return 0;
  const visual = heapPointer(car, TRAFFIC_VISUAL_OFFSET);
  const renderer = visual && heapPointer(visual, 20);
  return validUnityObject(renderer) && unityClassIs(renderer, 'SkinnedMeshRenderer') ? renderer : 0;
}

const trafficTargets = new Map();

function scanTrafficCars(selectModel) {
  const report = { sampled: 0, renderers: 0, targets: [] };
  if (!replay?.trafficSamples || !window.unityInstance || !validUnityObject(replay.replayPlayer.value >>> 0)) return report;
  if (!replay.trafficSamples.value) {
    const address = replay.ij(TRAFFIC_BUCKETS * 4);
    if (!address) throw new Error('Could not allocate traffic samples.');
    new Uint32Array(replay.Vi.buffer, address, TRAFFIC_BUCKETS).fill(0);
    replay.trafficSamples.value = address;
    return report;
  }
  const buckets = new Uint32Array(replay.Vi.buffer, replay.trafficSamples.value, TRAFFIC_BUCKETS);
  const samples = buckets.slice();
  buckets.fill(0);
  trafficTargets.clear();
  for (const car of samples) {
    if (!car) continue;
    report.sampled++;
    const renderer = trafficRenderer(car);
    if (!renderer) continue;
    report.renderers++;
    const mesh = replay.replaySharedMesh(renderer, 0) >>> 0;
    if (!validUnityObject(mesh)) continue;
    const native = heapPointer(mesh, 8);
    const id = selectModel({
      mesh, native,
      vertexCount: () => replay.meshVertexCount(mesh, 0),
      triangles() {
        const indices = replay.replayTriangles(mesh, 0);
        return indices && heapPointer(indices, 12)
          ? readIl2CppArray(indices, Uint32Array, 1, 600_000)
          : null;
      },
    });
    if (!id) continue;
    const target = { id, pointer: car, renderer, source: 'traffic' };
    trafficTargets.set(car, target);
    report.targets.push(target);
  }
  return report;
}

function stopTrafficSampling() {
  const address = replay?.trafficSamples?.value;
  if (!address) return;
  replay.trafficSamples.value = 0;
  replay.jj(address);
  trafficTargets.clear();
}

function createSkinnedCarReplacement({ id, vertices, normals, triangles }, target) {
  if (!replay?.cloneUnityObject) throw new Error('Skinned car replacement is unavailable.');
  if (replay.attachmentDrawState.value) throw new Error('Restore the other car replacement first.');
  const traffic = trafficTargets.get(target);
  const found = traffic?.id === id && trafficRenderer(traffic.pointer) === traffic.renderer ? traffic
    : findSkinnedCarTargets().find((candidate) => candidate.id === id &&
      (target === undefined ? candidate.source === 'driven' : candidate.pointer === target));
  if (!found) throw new Error('No compatible matching car is available.');
  const car = found.pointer;
  const getRenderer = () => found.source === 'traffic' ? trafficRenderer(car) : heapPointer(heapPointer(car, 28), 20);
  const renderer = getRenderer();
  if (!validUnityObject(renderer)) throw new Error('Could not find this car’s skinned renderer.');
  const original = replay.replaySharedMesh(renderer, 0);
  if (!validUnityObject(original)) throw new Error('Could not find the stock mesh.');
  const originalPositions = replay.replayVertices(original, 0);
  const count = originalPositions && heapPointer(originalPositions, 12);
  const stockTriangles = readIl2CppArray(replay.replayTriangles(original, 0), Uint32Array, 1, 600_000);
  if (!count || vertices.length !== count * 3 || normals.length !== vertices.length ||
      !vertices.every(Number.isFinite) || !normals.every(Number.isFinite) ||
      triangles.length !== stockTriangles.length || !stockTriangles.every((value, i) => value === triangles[i])) {
    throw new Error('The edited mesh must match the original vertex order and triangle topology.');
  }
  const arrayType = heapPointer(originalPositions, 0);
  const stockNative = heapPointer(original, 8);
  const upload = (mesh, positions, shading) => {
    for (const [channel, values] of [[0, positions], [1, shading]]) {
      const array = replay.newManagedArray(arrayType, count);
      if (!array) throw new Error('Could not allocate replacement vertex data.');
      new Float32Array(replay.Vi.buffer, array + 16, values.length).set(values);
      replay.setMeshChannel(mesh, channel, 0, 3, array, count, 0, count, 0, 0);
    }
    replay.recalculateMeshBounds(mesh, 0, 0);
  };
  const rendererNative = heapPointer(renderer, 8);
  const root = replay.replayTransform(car, 0);
  const transform = replay.replayTransform(renderer, 0);
  if (!validUnityObject(root) || !validUnityObject(transform)) throw new Error('Car transforms unavailable.');
  const scratch = replay.ij(128);
  if (!scratch) throw new Error('Could not allocate mesh conversion space.');
  let clone = 0;
  let cloneNative = 0;
  try {
    const positions = new Float32Array(vertices.length);
    const shading = new Float32Array(normals.length);
    replay.replayLocalToWorld(scratch, root, 0);
    replay.replayWorldToLocal(scratch + 64, transform, 0);
    const world = new Float32Array(replay.Vi.buffer, scratch, 16);
    const toMesh = new Float32Array(replay.Vi.buffer, scratch + 64, 16);
    for (let i = 0; i < vertices.length; i += 3) {
      positions.set(transformPoint(toMesh, ...transformPoint(world, vertices[i], vertices[i + 1], vertices[i + 2])), i);
    }
    replay.replayLocalToWorld(scratch, transform, 0);
    replay.replayWorldToLocal(scratch + 64, root, 0);
    const origin = transformPoint(toMesh, ...transformPoint(world, 0, 0, 0));
    const axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((axis) =>
      transformPoint(toMesh, ...transformPoint(world, ...axis)).map((value, j) => value - origin[j]));
    for (let i = 0; i < normals.length; i += 3) {
      const normal = axes.map(([a, b, c]) => a * normals[i] + b * normals[i + 1] + c * normals[i + 2]);
      const length = Math.hypot(...normal);
      if (length) shading.set(normal.map((value) => value / length), i);
    }
    clone = replay.cloneUnityObject(original, 0) >>> 0;
    if (!validUnityObject(clone) || clone === original) throw new Error('Unity could not clone the stock mesh.');
    cloneNative = heapPointer(clone, 8);
    upload(clone, positions, shading);
    replay.setSkinnedMesh(renderer, clone, 0);
  } catch (error) {
    if (cloneNative) replay.destroyNativeObject(cloneNative, 0, 0);
    throw error;
  } finally {
    replay.jj(scratch);
  }

  let disposed = false;
  return {
    isLive() {
      return !disposed && validUnityObject(car) && getRenderer() === renderer &&
        validUnityObject(renderer) && heapPointer(renderer, 8) === rendererNative &&
        (replay.replaySharedMesh(renderer, 0) >>> 0) === clone;
    },
    isCurrent() {
      const activePlayer = replay.replayPlayer.value >>> 0;
      return validUnityObject(activePlayer) && heapPointer(activePlayer, FIELDS.current) === car;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      try {
        if (validUnityObject(renderer) && heapPointer(renderer, 8) === rendererNative &&
            validUnityObject(original) && heapPointer(original, 8) === stockNative &&
            replay.replaySharedMesh(renderer, 0) >>> 0 === clone) {
          replay.setSkinnedMesh(renderer, original, 0);
        }
      } finally {
        replay.destroyNativeObject(cloneNative, 0, 0);
      }
    },
  };
}

const GAME_STATES = ['loading', 'menu', 'playing', 'paused', 'dialogue', 'cutscene', 'napping'];

function readGameUiState() {
  if (!replay || !window.unityInstance || !replay.getGameManager) return null;
  const manager = replay.getGameManager(0) >>> 0;
  if (!validUnityObject(manager)) return null;
  const state = GAME_STATES[heapPointer(manager, 16)] || 'unknown';
  const hud = state === 'playing' ? replay.getGameHud(0) >>> 0 : 0;
  const mapOpen = validUnityObject(hud) && Boolean(replay.isGameMapOpen(hud, 0));
  return { state, mapOpen };
}

const HUD_ELEMENT_OFFSETS = Object.freeze({
  objective: 80, objectiveTitle: 36, objectiveBody: 40, objectiveDistance: 44,
  toast: 296, toastText: 292, toastIcon: 120, toastIconBackground: 116,
  hint: 352, hintTitle: 356, hintText: 360,
  prompt: 72, promptText: 48, promptKey: 52, promptCap: 76,
  roadBanner: 332, roadBannerText: 328, missionTimer: 60,
  questTracker: 420, questTitle: 428, questState: 432,
  speedometer: 84, speedometerText: 56, altitude: 128, altitudeText: 136,
  flightHelp: 124, flightHelpText: 132, racePosition: 340, raceRank: 344, raceEntrants: 348,
  currency: 68, currencyStars: 32, currencyCoinIcon: 112, currencyStarIcon: 108,
  turboMeter: 444, turboFill: 448, turboText: 452,
});

const MISSION_RESULTS_FIELDS = Object.freeze({
  missionResults: 144, missionResultsTitle: 148, missionResultsBody: 156,
});

const DIALOGUE_FIELDS = Object.freeze({
  dialogueName: 28, dialogueBody: 32, dialogueHint: 36, dialogueAccent: 40,
});
const CUTSCENE_FIELDS = Object.freeze({
  cutsceneTitle: 32, cutsceneKicker: 48, cutsceneHeadline: 52,
  cutsceneCaption: 40, cutsceneCaptionText: 44, cutsceneFlash: 56,
});

function getHudComponent(element) {
  if (!replay?.getGameHud || !window.unityInstance) return 0;
  if (element === 'dialogue' || Object.hasOwn(DIALOGUE_FIELDS, element)) {
    const owner = replay.dialogueOwner.value >>> 0;
    const panel = validUnityObject(owner) ? heapPointer(owner, 16) : 0;
    if (!validUnityObject(panel) || !replay.getGameObjectActiveSelf(panel, 0)) return 0;
    const graphic = element === 'dialogue' ? replay.dialogueBackground.value >>> 0
      : heapPointer(owner, DIALOGUE_FIELDS[element]);
    return validUnityObject(graphic) ? graphic : 0;
  }
  if (Object.hasOwn(CUTSCENE_FIELDS, element) || element === 'skipBackground' || element === 'skipText') {
    const owner = replay.cutsceneOwner.value >>> 0;
    if (!validUnityObject(owner)) return 0;
    const skip = element.startsWith('skip');
    const caption = element.startsWith('cutsceneCaption');
    const root = heapPointer(owner, skip ? 24 : caption ? 28 : element === 'cutsceneFlash' ? 36 : 32);
    const object = validUnityObject(root) ? replay.getComponentGameObject(root, 0) >>> 0 : 0;
    if (!validUnityObject(object) || !replay.getGameObjectActiveSelf(object, 0)) return 0;
    const graphic = skip ? replay[element].value >>> 0 : heapPointer(owner, CUTSCENE_FIELDS[element]);
    return validUnityObject(graphic) ? graphic : 0;
  }
  const modal = element.startsWith('dailyGift') ? 'dailyGift'
    : element.startsWith('missionResults') ? 'missionResults' : null;
  if (modal) {
    const owner = replay.missionResultsOwner.value >>> 0;
    if (!validUnityObject(owner)) return 0;
    const root = heapPointer(owner, 44);
    if (!validUnityObject(root) || !replay.getGameObjectActiveSelf(root, 0)) return 0;
    const title = heapPointer(owner, 148);
    const daily = /daily gift/i.test(readHudGraphicText(title)) || validUnityObject(heapPointer(owner, 188));
    if (daily !== (modal === 'dailyGift')) return 0;
    const field = 'missionResults' + element.slice(modal.length);
    const graphic = field === 'missionResultsSubtitle' ? replay.missionResultsSubtitle.value >>> 0
      : heapPointer(owner, MISSION_RESULTS_FIELDS[field]);
    return validUnityObject(graphic) ? graphic : 0;
  }
  if (element === 'secondaryPrompt' || element === 'tutorialPrompt') {
    const hud = replay.getGameHud(0) >>> 0;
    if (!validUnityObject(hud)) return 0;
    const strip = heapPointer(hud, 456);
    if (!strip || strip !== replay.hudKeyStripTransform.value >>> 0) return 0;
    const spec = readHudString(heapPointer(hud, 460));
    const count = spec.split(';').filter((item) => item.trim()).length;
    if (!count || (count > 1) !== (element === 'tutorialPrompt')) return 0;
    const image = replay.hudKeyStripBackground.value >>> 0;
    return validUnityObject(image) && unityClassIs(image, 'Image') ? image : 0;
  }
  if (element === 'missionHeader' || element === 'missionHeaderText') {
    const message = readHudString(replay.hudBannerMessage.value >>> 0);
    if (!message || /^wrong way/i.test(message)) return 0;
    element = element === 'missionHeader' ? 'roadBanner' : 'roadBannerText';
  }
  const captured = HUD_GRAPHIC_CALLS.some(([name]) => name === element);
  if (!captured && !Object.hasOwn(HUD_ELEMENT_OFFSETS, element)) {
    throw new Error('Unknown HUD element.');
  }
  const hud = replay.getGameHud(0) >>> 0;
  if (!validUnityObject(hud)) return 0;
  const component = captured
    ? (replay.hudGraphicOwner?.value >>> 0) === hud ? replay[element].value >>> 0 : 0
    : heapPointer(hud, HUD_ELEMENT_OFFSETS[element]);
  if (element === 'turboMeter' || element === 'turboFill') {
    return validUnityObject(component) && unityClassIs(component, 'Image') ? component : 0;
  }
  if (element === 'turboText') {
    return validUnityObject(component) && unityClassIs(component, 'Text') ? component : 0;
  }
  return validUnityObject(component) ? component : 0;
}

function getHudRectTransform(element) {
  const component = getHudComponent(element);
  if (!component) return 0;
  const transform = replay.replayTransform(component, 0) >>> 0;
  return validUnityObject(transform) && unityClassIs(transform, 'RectTransform') ? transform : 0;
}

function isHudPanelVisible(element) {
  if (element === 'cutsceneCaption' && readHudCaptionOpacity() <= 0.01) return false;
  const panel = getHudComponent(element);
  if (!panel) return false;
  const object = replay.getComponentGameObject(panel, 0) >>> 0;
  return validUnityObject(object) && Boolean(replay.getGameObjectActiveSelf(object, 0));
}

function readHudCaptionOpacity() {
  if (!window.unityInstance || !replay?.cutsceneOwner) return 0;
  const owner = replay.cutsceneOwner.value >>> 0;
  if (!validUnityObject(owner) || owner + 72 > replay.Vi.buffer.byteLength) return 0;
  // CutsceneUI.Update drives the caption's colour from capA at offset 68.
  const alpha = new Float32Array(replay.Vi.buffer, owner + 68, 1)[0];
  return Number.isFinite(alpha) ? Math.max(0, Math.min(1, alpha)) : 0;
}

const hudTextDecoder = new TextDecoder('utf-16le');

function readHudString(pointer) {
  const memory = replay.Vi.buffer;
  if (!pointer || pointer + 12 > memory.byteLength) return '';
  const length = new DataView(memory).getInt32(pointer + 8, true);
  if (length < 1 || length > 4096 || pointer + 12 + length * 2 > memory.byteLength) return '';
  return hudTextDecoder.decode(new Uint8Array(memory, pointer + 12, length * 2));
}

function readHudRaceText(element) {
  if (!isHudPanelVisible(element)) return '';
  if (element === 'missionTimer') return readHudString(replay.hudTimerMessage.value >>> 0);
  if (element === 'roadBanner' || element === 'missionHeader') {
    const text = readHudString(replay.hudBannerMessage.value >>> 0);
    return /^wrong way/i.test(text) === (element === 'roadBanner') ? text : '';
  }
  return '';
}

function readHudLabel(element, panel, includeInactiveLabel = false) {
  if (!isHudPanelVisible(panel) || (!includeInactiveLabel && !isHudPanelVisible(element))) return '';
  return readHudGraphicText(getHudComponent(element));
}

function readHudGraphicText(text) {
  if (!validUnityObject(text)) return '';
  // The build's legacy Unity UI Text setter stores its managed string here.
  // Callers resolve known Text fields from the HUD or mission modal.
  return readHudString(heapPointer(text, 132));
}

function isHudWrongWayVisible() {
  return Boolean(readHudRaceText('roadBanner'));
}

function createHudOffset(element) {
  const transform = getHudRectTransform(element);
  if (!transform) throw new Error('The ' + element + ' panel is not ready.');
  const native = heapPointer(transform, 8);
  const scratch = replay.ij(8);
  if (!scratch) throw new Error('Could not allocate HUD layout state.');
  let original;
  let lastValue;
  let disposed = false;
  const equal = (a, b) => a && b && a.every((value, i) => Math.abs(value - b[i]) <= 0.02);
  const isLive = () => !disposed && validUnityObject(transform) && heapPointer(transform, 8) === native &&
    getHudRectTransform(element) === transform;
  const read = () => {
    replay.getRectAnchoredPosition(scratch, transform, 0);
    return Array.from(new Float32Array(replay.Vi.buffer, scratch, 2));
  };
  const write = (position) => {
    new Float32Array(replay.Vi.buffer, scratch, 2).set(position);
    replay.setRectAnchoredPosition(transform, scratch, 0);
  };

  return {
    isLive,
    set(x, y) {
      if (!isLive() || ![x, y].every(Number.isFinite)) return;
      const position = read();
      if (!position.every(Number.isFinite)) return;
      // The HUD recomputes its stock layout after a resize.
      if (!equal(position, lastValue)) original = position;
      const next = [original[0] + x, original[1] + y];
      if (!equal(position, next)) write(next);
      lastValue = next;
    },
    dispose() {
      if (disposed) return;
      try {
        if (isLive() && original && equal(read(), lastValue)) write(original);
      } finally {
        disposed = true;
        replay.jj(scratch);
      }
    },
  };
}

function createHudTint(element) {
  return createGraphicTint(() => getHudComponent(element), element);
}

function createGraphicTint(resolve, element) {
  if (!replay?.getGraphicColor || !replay.setGraphicColor) throw new Error('HUD tint is unavailable.');
  const graphic = resolve();
  // The supported build's HUD fields are typed as Text or Image. The accent
  // comes from the HUD builder's Image-returning helper. Both derive from Graphic.
  if (!graphic) throw new Error('The ' + element + ' graphic is not ready.');
  const native = heapPointer(graphic, 8);
  const scratch = replay.ij(16);
  if (!scratch) throw new Error('Could not allocate HUD colour state.');
  let disposed = false;
  let original;
  let lastValue;
  const equal = (a, b) => a && b && a.every((value, i) => Math.abs(value - b[i]) <= 0.001);
  const isLive = () => !disposed && validUnityObject(graphic) && heapPointer(graphic, 8) === native &&
    resolve() === graphic;
  const read = () => {
    replay.getGraphicColor(scratch, graphic, 0);
    return Array.from(new Float32Array(replay.Vi.buffer, scratch, 4));
  };
  const write = (rgba) => {
    new Float32Array(replay.Vi.buffer, scratch, 4).set(rgba);
    replay.setGraphicColor(graphic, scratch, 0);
  };
  return {
    isLive,
    read,
    set(rgba) {
      if (!isLive() || (rgba.length !== 3 && rgba.length !== 4) ||
          !rgba.every((value) => Number.isFinite(value) && value >= 0 && value <= 1)) return;
      const existing = read();
      if (!equal(existing, lastValue)) original = existing;
      const next = rgba.length === 3 ? [...rgba, original[3]] : [...rgba];
      if (!equal(existing, next)) write(next);
      lastValue = next;
    },
    dispose() {
      if (disposed) return;
      try {
        if (isLive() && original && equal(read(), lastValue)) write(original);
      } finally {
        disposed = true;
        replay.jj(scratch);
      }
    },
  };
}

function createHudRaceColors(timer, warningPanel, warningText, headerPanel, headerText) {
  const memory = replay;
  const allocations = [];
  function allocate(size) {
    const pointer = memory.ij(size);
    if (!pointer) throw new Error('Could not allocate HUD colour overrides.');
    allocations.push(pointer);
    return pointer;
  }
  function bannerBlock(panel, text) {
    if (!panel && !text) return 0;
    const pointer = allocate(72);
    new Uint8Array(memory.Vi.buffer, pointer, 72).fill(0);
    if (panel) new Float32Array(memory.Vi.buffer, pointer, 4).set(panel);
    if (text) new Float32Array(memory.Vi.buffer, pointer + 16, 4).set(text);
    new Uint32Array(memory.Vi.buffer, pointer + 64, 1)[0] = Number(Boolean(panel)) | (text ? 2 : 0);
    return pointer;
  }
  try {
    const timerPtr = timer ? allocate(16) : 0;
    const warningPtr = bannerBlock(warningPanel, warningText);
    const headerPtr = bannerBlock(headerPanel, headerText);
    if (timerPtr) new Float32Array(memory.Vi.buffer, timerPtr, 4).set(timer);
    memory.hudTimerColor.value = timerPtr;
    memory.hudWrongWayStyle.value = warningPtr;
    memory.hudMissionHeaderStyle.value = headerPtr;
  } catch (error) {
    for (const pointer of allocations) memory.jj(pointer);
    throw error;
  }
  return () => {
    memory.hudTimerColor.value = 0;
    memory.hudWrongWayStyle.value = 0;
    memory.hudMissionHeaderStyle.value = 0;
    for (const pointer of allocations) memory.jj(pointer);
  };
}

function createHudVisibility(element) {
  return createGraphicVisibility(() => getHudComponent(element), element);
}

function createGraphicVisibility(resolveGraphic, element) {
  const memory = replay;
  const resolve = () => {
    const graphic = resolveGraphic();
    return graphic ? memory.getComponentGameObject(graphic, 0) >>> 0 : 0;
  };
  const object = resolve();
  if (!validUnityObject(object)) throw new Error('The ' + element + ' object is not ready.');
  const native = heapPointer(object, 8);
  const original = Boolean(memory.getGameObjectActiveSelf(object, 0));
  const isLive = () => validUnityObject(object) && heapPointer(object, 8) === native && resolve() === object;
  return {
    isLive,
    set(visible) {
      if (isLive() && Boolean(memory.getGameObjectActiveSelf(object, 0)) !== visible) {
        memory.setGameObjectActive(object, Number(visible), 0);
      }
    },
    dispose() {
      if (isLive() && Boolean(memory.getGameObjectActiveSelf(object, 0)) !== original) {
        memory.setGameObjectActive(object, Number(original), 0);
      }
    },
  };
}

function createHudGeometryTracker() {
  const memory = replay;
  const scratch = memory.ij(64);
  if (!scratch) throw new Error('Could not allocate HUD geometry state.');
  const matrix = (transform) => {
    memory.replayLocalToWorld(scratch, transform, 0);
    return new Float32Array(memory.Vi.buffer, scratch, 16);
  };
  const bounds = (transform) => {
    if (!transform) return null;
    memory.getTransformRect(scratch, transform, 0);
    const [x, y, width, height] = new Float32Array(memory.Vi.buffer, scratch, 4);
    if (!(width > 0 && height > 0)) return null;
    const m = matrix(transform);
    const corners = [[x, y], [x + width, y], [x, y + height], [x + width, y + height]]
      .map(([px, py]) => [m[0] * px + m[4] * py + m[12], m[1] * px + m[5] * py + m[13]]);
    const xs = corners.map(([px]) => px);
    const ys = corners.map(([, py]) => py);
    const bounds = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    return bounds.every(Number.isFinite) ? bounds : null;
  };
  return {
    bounds(element) {
      return bounds(getHudRectTransform(element));
    },
    popups() {
      if (!window.unityInstance) return [];
      const result = [];
      const readLabel = (role, pointer, parentObject) => {
        if (!validUnityObject(pointer)) return null;
        const text = readHudGraphicText(pointer);
        if (!text) return null;
        const transform = memory.replayTransform(pointer, 0) >>> 0;
        const rect = validUnityObject(transform) && unityClassIs(transform, 'RectTransform') ? bounds(transform) : null;
        return rect ? { role, pointer, text, rect, parentObject } : null;
      };
      const flashGraphic = getHudComponent('cutsceneFlash');
      const cutsceneOwner = replay.cutsceneOwner.value >>> 0;
      const flashRoot = flashGraphic ? heapPointer(cutsceneOwner, 36) : 0;
      const flashParent = flashRoot ? memory.getComponentGameObject(flashRoot, 0) >>> 0 : 0;
      const flash = readLabel('title', flashGraphic, flashParent);
      if (flash) result.push({ heading: flash.text, flash: true, labels: [flash] });
      if (readGameUiState()?.state !== 'playing') return result;
      const hud = memory.getGameHud(0) >>> 0;
      const list = validUnityObject(hud) ? heapPointer(hud, 412) : 0;
      if (!list || !unityClassIs(list, 'List`1')) return result;
      const array = heapPointer(list, 8);
      const count = heapPointer(list, 12);
      if (!array || array % 4 || !count || count > 64 || count > heapPointer(array, 12) ||
          array + 16 + count * 4 > memory.Vi.buffer.byteLength) return result;
      for (let i = 0; i < count; i++) {
        const popup = heapPointer(array, 16 + i * 4);
        if (!popup || !unityClassIs(popup, 'Pop')) continue;
        const root = heapPointer(popup, 8);
        const object = validUnityObject(root) && unityClassIs(root, 'RectTransform')
          ? memory.getComponentGameObject(root, 0) >>> 0 : 0;
        if (!validUnityObject(object) || !unityClassIs(object, 'GameObject') ||
            !memory.getGameObjectActiveSelf(object, 0)) continue;
        // These fields are the typed Text references written by HUD.Popup.
        const title = readLabel('title', heapPointer(popup, 12), object);
        if (!title) continue;
        const body = readLabel('body', heapPointer(popup, 16), object);
        result.push({ heading: title.text, labels: body ? [title, body] : [title] });
      }
      return result;
    },
    popupTint(pointer) {
      return createGraphicTint(() => validUnityObject(pointer) ? pointer : 0, 'popup label');
    },
    popupVisibility(pointer, parentObject) {
      if (!parentObject || !validUnityObject(pointer) ||
          (memory.getComponentGameObject(pointer, 0) >>> 0) === parentObject) return null;
      return createGraphicVisibility(() => validUnityObject(pointer) ? pointer : 0, 'popup label');
    },
    sample(element) {
      const transform = getHudRectTransform(element);
      const panel = getHudRectTransform('prompt');
      const hud = memory.getGameHud(0) >>> 0;
      const root = validUnityObject(hud) ? heapPointer(hud, 16) : 0;
      if (!transform || !panel || !validUnityObject(root)) return null;
      const rootMatrix = matrix(root);
      const base = Math.hypot(rootMatrix[4], rootMatrix[5], rootMatrix[6]);
      const panelMatrix = matrix(panel);
      const scale = Math.hypot(panelMatrix[4], panelMatrix[5], panelMatrix[6]) / base;
      const labelMatrix = matrix(transform);
      const x = labelMatrix[12];
      const y = labelMatrix[13];
      return [x, y, scale].every(Number.isFinite) && scale > 0 ? { x, y, scale } : null;
    },
    dispose() {
      memory.jj(scratch);
    },
  };
}

function captureHudKeyLabels() {
  const memory = replay;
  if (memory.keyStripLabels.value) throw new Error('Key strip labels are already being captured.');
  const state = memory.ij((KEY_STRIP_LABEL_LIMIT + 1) * 4);
  const position = memory.ij(12);
  if (!state || !position) {
    if (state) memory.jj(state);
    if (position) memory.jj(position);
    throw new Error('Could not allocate key strip label state.');
  }
  new Uint32Array(memory.Vi.buffer, state, KEY_STRIP_LABEL_LIMIT + 1).fill(0);
  memory.keyStripLabels.value = state;
  return {
    labels(panel) {
      if (!isHudPanelVisible(panel)) return [];
      const capture = new Uint32Array(memory.Vi.buffer, state, KEY_STRIP_LABEL_LIMIT + 1);
      const count = Math.min(capture[0], KEY_STRIP_LABEL_LIMIT);
      const labels = [];
      for (const pointer of new Set(capture.subarray(1, count + 1))) {
        const text = readHudGraphicText(pointer);
        if (!text) continue;
        const transform = memory.replayTransform(pointer, 0) >>> 0;
        if (!validUnityObject(transform)) continue;
        memory.replayPosition(position, transform, 0);
        const [x, y] = new Float32Array(memory.Vi.buffer, position, 2);
        labels.push({ pointer, text, x, y });
      }
      return labels;
    },
    tint(pointer) {
      return createGraphicTint(() => validUnityObject(pointer) ? pointer : 0, 'key strip label');
    },
    dispose() {
      memory.keyStripLabelCapture.value = 0;
      memory.keyStripLabels.value = 0;
      memory.jj(position);
      memory.jj(state);
    },
  };
}

const hooks = Object.freeze({
  version: 1,
  supportsCarUV: true,
  supportsAppearancePreparation: true,
  supportsTrafficSelection: true,
  build: BUILD_HASH,
  fields: Object.freeze(FIELDS),
  status() {
    if (!replay && window.unityInstance && probeStatus === 'Waiting for the game to load.') {
      return 'Unity loaded before Unity Hook API attached. Restart and check the installed mod.';
    }
    return probeStatus;
  },
  onAttached(listener) {
    attachListeners.add(listener);
    if (replay) listener(replay);
  },
  sampleTransform,
  readGameUiState,
  createHudOffset,
  createHudTint,
  supportsToastLayout: true,
  isHudPanelVisible,
  isHudWrongWayVisible,
  createHudRaceColors,
  readHudRaceText,
  setRaceRankTextHidden(hidden) {
    if (replay?.hudHideRaceRank) replay.hudHideRaceRank.value = Number(Boolean(hidden));
  },
  readHudLabel,
  readHudCaptionOpacity,
  supportsMissionResults: true,
  supportsExtendedHudLayout: true,
  captureHudKeyLabels,
  createHudGeometryTracker,
  createHudPromptTracker: createHudGeometryTracker,
  supportsHudBounds: true,
  supportsExtraHudPanels: true,
  createHudVisibility,
  isHudToastVisible: () => isHudPanelVisible('toast'),
  heapPointer,
  validUnityObject,
  readIl2CppArray,
  transformPoint,
  carIdentity,
  captureCar,
  createCameraOverride,
  createSunOverride,
  createVehicleAttachment,
  createVehicleReplacement,
  createSkinnedCarReplacement,
  findSkinnedCarTargets,
  inspectCarSlots,
  scanTrafficCars,
  stopTrafficSampling,
  readCurrentCarMesh() {
    if (!replay) throw new Error(hooks.status());
    const player = replay.replayPlayer.value >>> 0;
    const vehicle = player && heapPointer(player, FIELDS.current);
    const identity = carIdentity(vehicle);
    if (!identity) throw new Error('Get into the car you want to export.');
    const geometry = captureCar(vehicle);
    const renderer = heapPointer(heapPointer(vehicle, 28), 20);
    const mesh = replay.replaySharedMesh(renderer, 0);
    const uv = readMeshAttribute(mesh, 4, 2, geometry.vertices.length / 3);
    return { ...identity, ...geometry, uv: uv?.values || null };
  },
});

api.events.on('unity-hook-api:request', (accept) => {
  if (typeof accept === 'function') accept(hooks);
});
