// ==SunnyMod==
// @id           unity-hook-api
// @name         Unity Hook API
// @version      1.2.53
// @apiVersion   1
// @description  Shared build-specific Unity hooks for camera, lighting, and meshes.
// ==/SunnyMod==

const BUILD_HASH = '51565ebbc0fc821d0b0606f5a640587123fda7a5bd9cc8457add2db04c0c635f';
const BUILD_LENGTH = 22394900;
const CAMERA_RIG_UPDATE = 38703;
const TRAFFIC_CAR_UPDATE = 38685;
const TRAFFIC_CAR_HIJACK = 19514;
const VEHICLE_AWAKE = 38673;
const VEHICLE_DESTROY = 38674;
const PARKED_VEHICLE_SLEEP = 19807;
const COOP_VEHICLE_SLOTS = Array.from({ length: 12 }, (_, index) => 'coopVehicle' + index);
const DYNAMIC_PROP_TYPE_SLOT = 2849140;
const POPULATION_IS_HIDDEN = 12214;
const POPULATION_SPAWN_TRAFFIC = 19808;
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
const TEXTURE_TYPE_SLOT = 2846664;
const GAME_OBJECT_TYPE_SLOT = 2849236;
const ADD_MESH_FILTER_SLOT = 2847736;
const ADD_MESH_RENDERER_SLOT = 2847740;
const SET_WORLD_POSITION = 979;
const SET_WORLD_ROTATION = 1109;
const HOOKS = new Map([[38265, 'replayPlayer'], [CAMERA_RIG_UPDATE, 'replayCameraRig']]);
const FIELDS = { current: 36, nearby: 76, parked: 80, traffic: 84, jackable: 88 };
const VEHICLE_VISUAL_SEAT = 56;
const VEHICLE_VISUAL_ROOF = 52;
const ADD_BOX_COLLIDER_SLOT = 2847452;
const CAR_WHEEL_SPIN = 184;
const CAR_WHEEL_STEER = 176;
const TRAFFIC_WHEEL_SPIN = 132;
const TRAFFIC_WHEEL_STEER = 136;
const CHARACTER_MOTOR_MOVE = 1702;
const CHARACTER_MOTOR_SWIM = 12047;
const GETTERS = {
  sunsetGetSun: 54029,
  initializeType: 532, newManagedObject: 535, newManagedArray: 551,
  meshConstructor: 2706, setMeshChannel: 22922, setMeshIndices: 13119,
  getGraphicColor: 14553, setGraphicColor: 51304,
  getRectAnchoredPosition: 1225, setRectAnchoredPosition: 905,
  getTransformRect: 956,
  getGameManager: 38089, getGameHud: 38489, isGameMapOpen: 19641,
  getPopulation: 39305, getPlayerPosition: 1092, getSafeSpot: 8871, nearestRoadLane: 8959, roadLanePoint: 3305, roadLaneDirection: 7086,
  makePlayerVehicle: 4937, createDriveableCar: 3298,
  createHelicopter: 12192, createBoat: 19745,
  spawnPedestrian: 19809, spawnTrafficCar: POPULATION_SPAWN_TRAFFIC, removeTrafficCar: 19804, knockTrafficCar: 12148,
  setLocalPosition: 1668, setLocalRotation: 1147, quaternionEuler: 815,
  setRigidbodyPosition: 55062, setRigidbodyKinematic: 5392,
  moveRigidbodyPosition: 29325, moveRigidbodyRotation: 29323,
  createCivilianLook: 7094, getVehicleSeat: 12106,
  wakeParkedVehicle: 19518, enterPlayerVehicle: 4366, setBodyInterpolation: 4658,
  createCharacterRig: 3033, getLocalPosition: 2884, getLocalRotation: 4072,
  getRigidbodyMass: 10539, setRigidbodyMass: 4659,
  setBoxCenter: 2439, setBoxSize: 2438, getDriverHipHeight: 8895,
  newStringUtf8: 10672, gameObjectConstructor: 21783, gameObjectTransform: 725,
  addComponentGeneric: 643, setTransformParent: 860, setFilterMesh: 1708,
  setRendererMaterial: 1445, setMaterialMainTexture: 12877,
  textureConstructor: 2305, getTexturePixels32: 22812, setTexturePixels32: 3085,
  applyTexture: 2015,
  getManagedTypeObject: 1523, findSceneObjects: 13141, getObjectName: 28256,
  getComponentByType: 7649, getTransformParent: 19902, getFilterMesh: 4445,
  canReadMesh: 3329, getMeshSubmeshCount: 5041, getSubmeshIndices: 22881,
  getRendererMaterials: 42971, getMaterialMainTexture: 3113,
  canReadTexture2D: 44295, getTextureWidth: 44307, getTextureHeight: 44305,
  moveCharacterController: 15929, getColliderEnabled: 7994, setColliderEnabled: 5398,
  teleportCharacterMotor: 4374,
  spawnDynamicProp: 1704,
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

function trafficSampleHead(globals, name = 'trafficSamples', local = 0) {
  const buffer = joinBytes([Uint8Array.of(0x23), encodeUint(globals.get(name))]);
  // Store this car in a bounded hash bucket. No Unity calls occur in the hook.
  return joinBytes([
    buffer, Uint8Array.of(0x04, 0x40), buffer,
    Uint8Array.of(0x20, local, 0x41, 4, 0x76, 0x20, local, 0x41, 9, 0x76, 0x73,
      0x41, 0xff, 1, 0x71, 0x41, 2, 0x74, 0x6a, 0x20, local, 0x36, 2, 0, 0x0b),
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
      for (const name of [...HOOKS.values(), ...COOP_VEHICLE_SLOTS, 'cinematicPose', 'cinematicFrames', 'cinematicStockTransform', 'attachmentDrawState', 'attachmentDrawCount', 'flightMotor', 'trafficSamples', 'newTrafficSamples', 'hijackedTraffic', 'hijackedVehicle', 'loadedVehicleCount', 'allowVisibleTrafficSpawn', 'coopSuppressTraffic', 'hudGraphicOwner', 'hudBannerMessage', 'hudWrongWayStyle', 'hudMissionHeaderStyle', 'hudTimerColor', 'hudHideRaceRank', 'hudTimerMessage', 'missionResultsOwner', 'missionResultsSubtitle', 'hudKeyStripBackground', 'hudKeyStripTransform', 'keyStripLabels', 'keyStripLabelCapture', 'dialogueOwner', 'dialogueBackground', 'cutsceneOwner', 'captureSkipButton', 'skipBackground', 'skipText', ...HUD_GRAPHIC_CALLS.map(([name]) => name)]) {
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
        if (i + imports === TRAFFIC_CAR_HIJACK) {
          // The factory returns the replacement CarController in local 3.
          // Capture the source before the native method destroys its GameObject.
          const functionBody = body.subarray(start.offset, end);
          const factory = Uint8Array.of(0x10, 0xe2, 0x19, 0x21, 3);
          const point = functionBody.findIndex((_, offset) =>
            factory.every((byte, index) => functionBody[offset + index] === byte));
          if (point < 0) throw new Error('Traffic hijack factory hook did not match.');
          const at = point + factory.length;
          const capture = joinBytes([
            Uint8Array.of(0x20, 0, 0x24), encodeUint(globals.get('hijackedTraffic')),
            Uint8Array.of(0x20, 3, 0x24), encodeUint(globals.get('hijackedVehicle')),
          ]);
          replacements.push(body.subarray(last, entry), encodeUint(length + capture.length),
            functionBody.subarray(0, at), capture, functionBody.subarray(at));
          last = end;
          start.offset = end;
          continue;
        }
        if (i + imports === POPULATION_SPAWN_TRAFFIC) {
          // Retain the route and factory setup. Ignore the lane overlap result for forced placement.
          const check = Uint8Array.of(0x10, 0xaf, 0x7c, 0x0d, 0);
          const functionBody = body.subarray(start.offset, end);
          const point = functionBody.findIndex((_, index) =>
            check.every((value, offset) => functionBody[index + offset] === value));
          if (point < 0) throw new Error('Traffic lane clearance check did not match.');
          const branch = point + 3;
          const condition = joinBytes([
            Uint8Array.of(0x23), encodeUint(globals.get('allowVisibleTrafficSpawn')),
            Uint8Array.of(0x41, 2, 0x47, 0x71),
          ]);
          const creation = Uint8Array.of(0x10, 0xde, 0x9a, 1, 0x22, 1, 0x10, 0x95, 4);
          const createdAt = functionBody.findIndex((_, index) =>
            creation.every((value, offset) => functionBody[index + offset] === value));
          if (createdAt < branch) throw new Error('Traffic creation hook did not match.');
          const sampleAt = createdAt + 6;
          const capture = joinBytes([
            Uint8Array.of(0x23), encodeUint(globals.get('allowVisibleTrafficSpawn')),
            Uint8Array.of(0x45, 0x04, 0x40),
            trafficSampleHead(globals, 'newTrafficSamples', 1), Uint8Array.of(0x0b),
          ]);
          const locals = { offset: 0 };
          const groups = readUint(functionBody, locals);
          for (let group = 0; group < groups; group++) {
            readUint(functionBody, locals);
            locals.offset++;
          }
          const suppress = joinBytes([
            Uint8Array.of(0x23), encodeUint(globals.get('coopSuppressTraffic')),
            Uint8Array.of(0x04, 0x40, 0x0f, 0x0b),
          ]);
          const patched = joinBytes([
            functionBody.subarray(0, locals.offset), suppress,
            functionBody.subarray(locals.offset, branch), condition,
            functionBody.subarray(branch, sampleAt), capture, functionBody.subarray(sampleAt),
          ]);
          replacements.push(body.subarray(last, entry), encodeUint(patched.length), patched);
          last = end;
          start.offset = end;
          continue;
        }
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
        const isPopulationVisibility = i + imports === POPULATION_IS_HIDDEN;
        const vehicleDelta = i + imports === VEHICLE_AWAKE ? 1 : i + imports === VEHICLE_DESTROY ? -1 : 0;
        const isParkedSleep = i + imports === PARKED_VEHICLE_SLEEP;
        const isMotorMove = i + imports === CHARACTER_MOTOR_MOVE || i + imports === CHARACTER_MOTOR_SWIM;
        if (name || isTraffic || isPopulationVisibility || vehicleDelta || isMotorMove || isParkedSleep) {
          const locals = { offset: start.offset };
          const groups = readUint(body, locals);
          for (let group = 0; group < groups; group++) {
            readUint(body, locals);
            locals.offset++;
          }
          // Save the existing 'this' argument in a dedicated global.
          const vehicleCount = encodeUint(globals.get('loadedVehicleCount'));
          const hook = isParkedSleep
            ? joinBytes(COOP_VEHICLE_SLOTS.map((slot) => joinBytes([
              Uint8Array.of(0x20, 1, 0x23), encodeUint(globals.get(slot)),
              Uint8Array.of(0x46, 0x04, 0x40, 0x0f, 0x0b),
            ])))
            : isMotorMove
            ? joinBytes([Uint8Array.of(0x20, 0, 0x23), encodeUint(globals.get('flightMotor')),
              Uint8Array.of(0x46, 0x04, 0x40, 0x0f, 0x0b)])
            : vehicleDelta
            ? joinBytes([
              Uint8Array.of(0x23), vehicleCount, Uint8Array.of(0x41, vehicleDelta & 0x7f, 0x6a, 0x24), vehicleCount,
              ...(vehicleDelta < 0 ? COOP_VEHICLE_SLOTS.map((slot) => joinBytes([
                Uint8Array.of(0x20, 0, 0x23), encodeUint(globals.get(slot)),
                Uint8Array.of(0x46, 0x04, 0x40, 0x41, 0, 0x24), encodeUint(globals.get(slot)), Uint8Array.of(0x0b),
              ])) : []),
            ])
            : isPopulationVisibility
            ? joinBytes([
              Uint8Array.of(0x23), encodeUint(globals.get('allowVisibleTrafficSpawn')),
              Uint8Array.of(0x04, 0x40, 0x41, 1, 0x0f, 0x0b),
            ])
            : isTraffic ? trafficSampleHead(globals)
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

function requireSpawnWorld() {
  if (!replay) throw new Error(hooks.status());
  const manager = replay.getGameManager(0) >>> 0;
  if (!validUnityObject(manager) || readGameUiState()?.state !== 'playing' ||
      !validUnityObject(replay.replayPlayer.value >>> 0)) {
    throw new Error('Enter the playable city before spawning anything.');
  }
  return manager;
}

function createPlayerFlight() {
  requireSpawnWorld();
  if (replay.flightMotor.value) throw new Error('A player flight session is already active.');
  const player = replay.replayPlayer.value >>> 0;
  if (validUnityObject(heapPointer(player, FIELDS.current))) throw new Error('Get out of the vehicle before flying.');
  const motor = heapPointer(player, 24);
  const controller = heapPointer(motor, 36);
  if (!validUnityObject(motor) || !unityClassIs(motor, 'CharacterMotor') ||
      !validUnityObject(controller) || !unityClassIs(controller, 'CharacterController') ||
      !replay.getColliderEnabled(controller, 0)) throw new Error('The player’s on-foot controller is unavailable.');
  const motorNative = heapPointer(motor, 8);
  const controllerNative = heapPointer(controller, 8);
  const transform = replay.replayTransform(motor, 0) >>> 0;
  if (!validUnityObject(transform)) throw new Error('The player has no live transform.');
  const scratch = replay.ij(16);
  if (!scratch) throw new Error('Could not allocate flight data.');

  let disposed = false;
  let noclip = false;
  const liveMotor = () => validUnityObject(motor) && heapPointer(motor, 8) === motorNative &&
    heapPointer(motor, 36) === controller && validUnityObject(controller) && heapPointer(controller, 8) === controllerNative;
  const inVehicle = () => validUnityObject(heapPointer(player, FIELDS.current));
  const stopMomentum = () => {
    new Float32Array(replay.Vi.buffer, motor + 40, 3).fill(0);
    new Float32Array(replay.Vi.buffer, motor + 84, 3).fill(0);
  };
  const isLive = () => !disposed && liveMotor() && replay.replayPlayer.value >>> 0 === player &&
    readGameUiState()?.state === 'playing' && !inVehicle();
  stopMomentum();
  replay.flightMotor.value = motor;
  return {
    isLive,
    setNoclip(enabled) {
      if (!isLive()) throw new Error('The player’s flight session ended.');
      if (enabled === noclip) return;
      replay.setColliderEnabled(controller, enabled ? 0 : 1, 0);
      noclip = enabled;
    },
    step(strafe, vertical, forward, distance) {
      if (!isLive() || !distance) return;
      const camera = replay.replayMainCamera(0) >>> 0;
      const view = validUnityObject(camera) ? replay.replayTransform(camera, 0) >>> 0 : transform;
      if (!validUnityObject(view)) return;
      replay.replayRotation(scratch, view, 0);
      const [qx, qy, qz, qw] = new Float32Array(replay.Vi.buffer, scratch, 4);
      const yaw = Math.atan2(2 * (qx * qz + qw * qy), 1 - 2 * (qx * qx + qy * qy));
      const scale = distance / Math.max(1, Math.hypot(strafe, vertical, forward));
      const dx = (strafe * Math.cos(yaw) + forward * Math.sin(yaw)) * scale;
      const dy = vertical * scale;
      const dz = (forward * Math.cos(yaw) - strafe * Math.sin(yaw)) * scale;
      if (![dx, dy, dz].every(Number.isFinite)) return;
      if (noclip) {
        replay.replayPosition(scratch, transform, 0);
        const position = new Float32Array(replay.Vi.buffer, scratch, 3);
        position[0] += dx;
        position[1] += dy;
        position[2] += dz;
        replay.teleportCharacterMotor(motor, scratch, 0);
      } else {
        new Float32Array(replay.Vi.buffer, scratch, 3).set([dx, dy, dz]);
        replay.moveCharacterController(controller, scratch, 0);
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      replay.flightMotor.value = 0;
      try {
        if (liveMotor() && replay.replayPlayer.value >>> 0 === player && !inVehicle()) {
          if (noclip) replay.setColliderEnabled(controller, 1, 0);
          stopMomentum();
        }
      } finally {
        replay.jj(scratch);
      }
    },
  };
}

function sampleVehicleLane(manager, scratch) {
  const city = heapPointer(manager, 28);
  const roads = city && heapPointer(city, 16);
  const segments = roads && heapPointer(roads, 12);
  if (!roads || !unityClassIs(roads, 'RoadNetwork') || !segments || !unityClassIs(segments, 'List`1')) {
    return null;
  }
  if (!replay.nearestRoadLane(roads, scratch, scratch + 32, scratch + 36, scratch + 40, 0)) return null;
  const fields = new DataView(replay.Vi.buffer);
  const index = fields.getInt32(scratch + 32, true);
  const forward = fields.getUint8(scratch + 36);
  const progress = fields.getFloat32(scratch + 40, true);
  const items = heapPointer(segments, 8);
  if (!items || index < 0 || index >= heapPointer(segments, 12) || !Number.isFinite(progress)) return null;
  const segment = heapPointer(items, 16 + index * 4);
  if (!segment) return null;
  replay.roadLanePoint(scratch + 16, roads, segment, forward, progress, 0);
  replay.roadLaneDirection(scratch + 32, roads, segment, forward, 0);
  const direction = new Float32Array(replay.Vi.buffer, scratch + 32, 3);
  if (!direction.every(Number.isFinite) || Math.hypot(direction[0], direction[2]) < 0.01) return null;
  return Math.atan2(direction[0], direction[2]) * 180 / Math.PI;
}

function spawnVehicle({ style, kind } = {}, placement = 0) {
  if (!Number.isSafeInteger(placement) || placement < 0) {
    throw new Error('Unsupported vehicle placement.');
  }
  const isCar = Number.isInteger(style) && style >= 0 && style <= 9 && kind === undefined;
  const otherVehicle = Number.isInteger(kind) && kind >= 1 && kind <= 3 && style === undefined;
  if (!isCar && !otherVehicle) throw new Error('Unsupported vehicle type.');
  const manager = requireSpawnWorld();
  const scratch = replay.ij(48) >>> 0;
  if (!scratch) throw new Error('Could not allocate vehicle spawn data.');
  try {
    replay.getPlayerPosition(scratch, manager, 0);
    const [x, y, z] = new Float32Array(replay.Vi.buffer, scratch, 3);
    if (![x, y, z].every(Number.isFinite)) throw new Error('Player position is unavailable.');
    const heading = (placement % 8) * Math.PI / 4;
    const distance = 6 + Math.floor((placement % 40) / 8) * 6;
    const nearby = [x + Math.cos(heading) * distance, y, z + Math.sin(heading) * distance];
    new Float32Array(replay.Vi.buffer, scratch, 3).set(nearby);
    let yaw = 0;
    if (isCar || kind === 1) {
      yaw = sampleVehicleLane(manager, scratch);
      if (yaw === null) throw new Error('No nearby road lane was found.');
    } else {
      // Helicopters and boats can be spawned away from roads.
      new Float32Array(replay.Vi.buffer, scratch + 16, 3).set(nearby);
    }
    const position = new Float32Array(replay.Vi.buffer, scratch + 16, 3);
    if (!position.every(Number.isFinite) || Math.hypot(position[0] - x, position[2] - z) > 40) {
      throw new Error('No nearby vehicle spawn point was found.');
    }
    new Float32Array(replay.Vi.buffer, scratch + 32, 4).set([0.2, 0.48, 0.8, 1]);
    let vehicle;
    if (isCar) {
      vehicle = replay.createDriveableCar(style, scratch + 32, scratch + 16, yaw, 0, 0);
    } else if (kind === 1) {
      vehicle = replay.makePlayerVehicle(manager, kind, scratch + 16, yaw, 0);
    } else {
      const create = kind === 2 ? replay.createHelicopter : replay.createBoat;
      vehicle = create(scratch + 32, scratch + 16, 0, 0);
    }
    if (!validUnityObject(vehicle >>> 0)) throw new Error('The game did not create the vehicle.');
    return vehicle >>> 0;
  } finally {
    replay.jj(scratch);
  }
}

function withCoopScratch(callback) {
  const scratch = replay.ij(48) >>> 0;
  if (!scratch) throw new Error('Could not allocate co-op transform data.');
  try { return callback(scratch); }
  finally { replay.jj(scratch); }
}

function coopJeepSpawnPose() {
  const manager = requireSpawnWorld();
  return withCoopScratch((scratch) => {
    replay.getPlayerPosition(scratch, manager, 0);
    const point = new Float32Array(replay.Vi.buffer, scratch, 3);
    const origin = Array.from(point);
    const facing = sampleTransform(replay.replayPlayer.value >>> 0, scratch + 32)?.rotation;
    if (facing) {
      const [x, y, z, w] = facing;
      const heading = Math.atan2(2 * (w * y + z * x), 1 - 2 * (x * x + y * y));
      point[0] += Math.sin(heading) * 6;
      point[2] += Math.cos(heading) * 6;
    }
    const heading = sampleVehicleLane(manager, scratch);
    if (heading === null) throw new Error('Move closer to a road before spawning the Jeep.');
    const position = Array.from(new Float32Array(replay.Vi.buffer, scratch + 16, 3));
    if (!position.every(Number.isFinite) || Math.hypot(position[0] - origin[0], position[2] - origin[2]) > 40) {
      throw new Error('No nearby road lane was found.');
    }
    const half = heading * Math.PI / 360;
    return { position, rotation: [0, Math.sin(half), 0, Math.cos(half)] };
  });
}

const ADD_PARKED_CAR_SLOT = 2841424;
let coopParkedType;

function coopParkedInfo(pointer, scratch) {
  if (!validUnityObject(pointer) || !unityClassIs(pointer, 'ParkedVehicle')) return null;
  const scooter = Boolean(new Uint8Array(replay.Vi.buffer)[pointer + 36]);
  const style = scooter ? 1 : heapPointer(pointer, 16);
  const origin = sampleTransform(pointer, scratch);
  const color = Array.from(new Float32Array(replay.Vi.buffer, pointer + 20, 4));
  return origin && style <= 9 && color.every((value) => Number.isFinite(value) && value >= 0 && value <= 1)
    ? { style, origin, color, scooter } : null;
}

function nearbyCoopParked() {
  if (!replay || readGameUiState()?.state !== 'playing') return null;
  const player = replay.replayPlayer.value >>> 0;
  if (!validUnityObject(player) || heapPointer(player, FIELDS.current) || heapPointer(player, FIELDS.nearby)) return null;
  return withCoopScratch((scratch) => coopParkedInfo(heapPointer(player, FIELDS.parked), scratch));
}

function findCoopParked({ style, origin, scooter }, scratch) {
  if (!coopParkedType) {
    for (const slot of [GAME_OBJECT_TYPE_SLOT, ADD_PARKED_CAR_SLOT]) replay.initializeType(slot);
    const probe = replay.newManagedObject(heapPointer(GAME_OBJECT_TYPE_SLOT, 0));
    replay.gameObjectConstructor(probe, 0);
    if (!validUnityObject(probe)) throw new Error('Could not resolve the parked-car type.');
    try {
      const component = replay.addComponentGeneric(probe, heapPointer(ADD_PARKED_CAR_SLOT, 0));
      if (!validUnityObject(component) || !unityClassIs(component, 'ParkedVehicle')) {
        throw new Error('The build has no compatible parked-car component.');
      }
      coopParkedType = replay.getManagedTypeObject(heapPointer(component, 0) + 16);
      if (!coopParkedType) throw new Error('Could not resolve parked cars.');
    } finally {
      replay.destroyNativeObject(heapPointer(probe, 8), 0, 0);
    }
  }
  const list = replay.findSceneObjects(coopParkedType, 0, 0, 0);
  if (!list || !heapPointer(list, 12)) return 0;
  for (const pointer of readIl2CppArray(list, Uint32Array, 1, 8192)) {
    const car = coopParkedInfo(pointer, scratch);
    if (car?.style === style && car.scooter === scooter && Math.hypot(...car.origin.position.map((value, axis) => value - origin.position[axis])) < 0.4) return pointer;
  }
  return 0;
}

const ADD_TRAFFIC_DRIVER_ANIMATOR_SLOT = 2846880;
function attachCoopTrafficDriver(car) {
  const { population } = coopTrafficList();
  const rng = population && heapPointer(population, 52);
  if (!rng || !unityClassIs(rng, 'Random')) throw new Error('The traffic appearance pool is unavailable.');
  return withCoopScratch((scratch) => {
    const look = replay.createCivilianLook(rng, 0);
    if (!look || !unityClassIs(look, 'CharacterLook')) throw new Error('Could not select a traffic driver.');
    const name = new TextEncoder().encode('Co-op traffic driver');
    new Uint8Array(replay.Vi.buffer, scratch, name.length).set(name);
    const label = replay.newStringUtf8(scratch, name.length);
    const rig = replay.createCharacterRig(look, label, 0) >>> 0;
    if (!validUnityObject(rig) || !unityClassIs(rig, 'CharacterRig')) throw new Error('Could not create the traffic driver.');
    const object = replay.getComponentGameObject(rig, 0);
    const native = heapPointer(object, 8);
    const dispose = () => {
      if (validUnityObject(object) && heapPointer(object, 8) === native) replay.destroyNativeObject(native, 0, 0);
    };
    try {
      const driver = replay.replayTransform(rig, 0);
      const parent = replay.replayTransform(car, 0);
      if (![driver, parent].every(validUnityObject)) throw new Error('Could not find the traffic seat transform.');
      replay.setTransformParent(driver, parent, 0, 0);
      replay.getVehicleSeat(scratch, car, 0);
      const position = new Float32Array(replay.Vi.buffer, scratch, 3);
      position[1] += 0.04 - replay.getDriverHipHeight(rig, 0);
      if (!position.every(Number.isFinite)) throw new Error('The traffic seat is invalid.');
      replay.setLocalPosition(driver, scratch, 0);

      // TrafficCar.Create installs this animator in its native driving state.
      replay.initializeType(ADD_TRAFFIC_DRIVER_ANIMATOR_SLOT);
      const animator = replay.addComponentGeneric(object, heapPointer(ADD_TRAFFIC_DRIVER_ANIMATOR_SLOT, 0));
      if (!validUnityObject(animator) || !unityClassIs(animator, 'CharacterAnimator')) {
        throw new Error('The traffic driving animation is unavailable.');
      }
      const fields = new DataView(replay.Vi.buffer);
      fields.setUint32(animator + 16, rig, true);
      fields.setInt32(animator + 20, 5, true);
      return dispose;
    } catch (error) {
      dispose();
      throw error;
    }
  });
}

function createCoopVehicle({ pose, origin, style = 9, color = [0.2, 0.48, 0.8, 1], scooter = false, traffic = false }) {
  requireSpawnWorld();
  const car = withCoopScratch((scratch) => {
    const parked = origin && findCoopParked({ style, origin, scooter }, scratch);
    if (parked) return replay.wakeParkedVehicle(parked, 0) >>> 0;
    new Float32Array(replay.Vi.buffer, scratch, 3).set(pose.position);
    new Float32Array(replay.Vi.buffer, scratch + 16, 4).set(color);
    const [x, y, z, w] = pose.rotation;
    const heading = Math.atan2(2 * (w * y + z * x), 1 - 2 * (x * x + y * y)) * 180 / Math.PI;
    return replay.createDriveableCar(style, scratch + 16, scratch, heading, Number(scooter), 0) >>> 0;
  });
  if (!validUnityObject(car) || !unityClassIs(car, 'CarController')) throw new Error('Unity did not create the shared car.');
  const native = heapPointer(car, 8);
  const body = heapPointer(car, 24);
  if (!validUnityObject(body) || !unityClassIs(body, 'Rigidbody')) throw new Error('The shared car has no rigidbody.');
  const active = () => validUnityObject(car) && heapPointer(car, 8) === native;
  const player = () => replay.replayPlayer.value >>> 0;
  const driving = () => active() && validUnityObject(player()) && heapPointer(player(), FIELDS.current) === car;
  let localPhysics, trafficDriver;
  function setLocalPhysics(enabled) {
    if (!active() || localPhysics === enabled) return;
    replay.setBodyInterpolation(body, enabled || traffic ? 1 : 0, 0);
    replay.setRigidbodyKinematic(body, enabled ? 0 : 1, 0);
    localPhysics = enabled;
  }
  function move(transform, snap = false) {
    if (!active()) return;
    withCoopScratch((scratch) => {
      const root = replay.replayTransform(car, 0);
      if (!validUnityObject(root)) return;
      new Float32Array(replay.Vi.buffer, scratch, 3).set(transform.position);
      new Float32Array(replay.Vi.buffer, scratch + 16, 4).set(transform.rotation);
      if (traffic && !snap) {
        replay.moveRigidbodyPosition(body, scratch, 0);
        replay.moveRigidbodyRotation(body, scratch + 16, 0);
      } else {
        replay.cinematicSetPosition(root, scratch, 0);
        replay.cinematicSetRotation(root, scratch + 16, 0);
      }
    });
  }
  function nearby() {
    return active() && validUnityObject(player()) &&
      !heapPointer(player(), FIELDS.current) && heapPointer(player(), FIELDS.nearby) === car;
  }
  const slot = traffic ? null : COOP_VEHICLE_SLOTS.find((name) => !replay[name].value);
  if (traffic) {
    new Uint8Array(replay.Vi.buffer)[car + 73] = 1; // Vehicle.Locked
  } else {
    if (!slot) throw new Error('The scene has reached its shared vehicle limit.');
    replay[slot].value = car;
  }
  setLocalPhysics(false);
  move(pose, true);
  return {
    active, driving, nearby, move, setLocalPhysics,
    setTrafficDriver(present) {
      if (!traffic || !active() || present === Boolean(trafficDriver)) return;
      if (present) trafficDriver = attachCoopTrafficDriver(car);
      else {
        trafficDriver?.();
        trafficDriver = null;
      }
    },
    sample: () => active() ? withCoopScratch((scratch) => sampleTransform(car, scratch)) : null,
    enter() {
      if (!active() || !validUnityObject(player()) || heapPointer(player(), FIELDS.current)) return false;
      const close = nearby() || withCoopScratch((scratch) => {
        const driver = sampleTransform(player(), scratch);
        const vehicle = sampleTransform(car, scratch);
        return driver && vehicle &&
          Math.hypot(...driver.position.map((value, axis) => value - vehicle.position[axis])) < 5;
      });
      if (!close) return false;
      replay.enterPlayerVehicle(player(), car, 0);
      return driving();
    },
    dispose() {
      if (!active()) return;
      if (slot) replay[slot].value = 0;
      trafficDriver?.();
      if (driving()) setLocalPhysics(true);
      else replay.destroyNativeObject(heapPointer(replay.getComponentGameObject(car, 0), 8), 0, 0);
    },
  };
}

function coopTrafficList() {
  const population = replay.getPopulation(0) >>> 0;
  const list = validUnityObject(population) && unityClassIs(population, 'Population') && heapPointer(population, 40);
  const count = list && heapPointer(list, 12);
  const items = list && heapPointer(list, 8);
  if (!count || count > 512 || !items || heapPointer(items, 12) < count) return { population, cars: [] };
  const cars = new Uint32Array(replay.Vi.buffer, items + 16, count).slice();
  return { population, cars };
}

function setCoopTrafficGuest(enabled) {
  if (!replay) return;
  const wasGuest = Boolean(replay.coopSuppressTraffic.value);
  replay.coopSuppressTraffic.value = Number(enabled);
  if (!enabled || wasGuest) return;
  const { population, cars } = coopTrafficList();
  for (const pointer of cars) {
    if (!trafficRenderer(pointer)) continue;
    const object = replay.getComponentGameObject(pointer, 0);
    replay.removeTrafficCar(population, pointer, 0);
    if (validUnityObject(object)) replay.destroyNativeObject(heapPointer(object, 8), 0, 0);
  }
}

const coopTrafficIds = new Map();
let nextCoopTrafficId = 1;
function sampleCoopTraffic() {
  const { cars } = coopTrafficList();
  const live = new Set(cars);
  for (const pointer of coopTrafficIds.keys()) if (!live.has(pointer)) coopTrafficIds.delete(pointer);
  return withCoopScratch((scratch) => {
    const result = [];
    for (const pointer of cars) {
      if (result.length >= 24) break;
      if (!trafficRenderer(pointer)) continue;
      const style = heapPointer(pointer, 16);
      const color = Array.from(new Float32Array(replay.Vi.buffer, pointer + 20, 4));
      const pose = sampleTransform(pointer, scratch);
      if (style > 9 || !pose || !color.every((value) => Number.isFinite(value) && value >= 0 && value <= 1)) continue;
      const native = heapPointer(pointer, 8);
      let entry = coopTrafficIds.get(pointer);
      if (!entry || entry.native !== native) {
        entry = { id: nextCoopTrafficId++, native };
        coopTrafficIds.set(pointer, entry);
      }
      const driver = heapPointer(pointer, 36);
      result.push({ id: entry.id, style, color, pose,
        driver: validUnityObject(driver) && unityClassIs(driver, 'CharacterRig') });
    }
    return result;
  });
}

const COOP_BONE_LIMIT = 160;
function coopRigBones(rig) {
  const renderer = heapPointer(rig, 36);
  if (!validUnityObject(renderer) || !unityClassIs(renderer, 'SkinnedMeshRenderer')) {
    throw new Error('The character has no compatible skin.');
  }
  return readIl2CppArray(replay.replayBones(renderer, 0), Uint32Array, 1, COOP_BONE_LIMIT);
}

function createCoopPlayerSampler() {
  requireSpawnWorld();
  const actor = replay.replayPlayer.value >>> 0;
  const bones = coopRigBones(heapPointer(actor, 16));
  const native = heapPointer(actor, 8);
  const frames = new Float32Array(bones.length * 7);
  return {
    active: () => (replay.replayPlayer.value >>> 0) === actor && heapPointer(actor, 8) === native,
    sample: () => withCoopScratch((scratch) => {
      const pose = sampleTransform(actor, scratch);
      if (!pose) return null;
      for (let i = 0; i < bones.length; i++) {
        const bone = bones[i];
        if (!validUnityObject(bone)) return null;
        replay.getLocalPosition(scratch, bone, 0);
        frames.set(new Float32Array(replay.Vi.buffer, scratch, 3), i * 7);
        replay.getLocalRotation(scratch, bone, 0);
        frames.set(new Float32Array(replay.Vi.buffer, scratch, 4), i * 7 + 3);
      }
      if (!frames.every(Number.isFinite)) return null;
      return { pose, count: bones.length, bones: btoa(String.fromCharCode(...new Uint8Array(frames.buffer))) };
    }),
  };
}

function createCoopPlayer() {
  requireSpawnWorld();
  const local = replay.replayPlayer.value >>> 0;
  const localRig = heapPointer(local, 16);
  const look = localRig && heapPointer(localRig, 48);
  if (!look) throw new Error('The local character appearance has not loaded.');
  const rig = withCoopScratch((scratch) => {
    const name = new TextEncoder().encode('Co-op player');
    new Uint8Array(replay.Vi.buffer, scratch, name.length).set(name);
    const label = replay.newStringUtf8(scratch, name.length);
    return replay.createCharacterRig(look, label, 0) >>> 0;
  });
  if (!validUnityObject(rig) || !unityClassIs(rig, 'CharacterRig')) throw new Error('Unity did not create the co-op character.');
  const object = replay.getComponentGameObject(rig, 0);
  const native = heapPointer(object, 8);
  const root = replay.replayTransform(rig, 0);
  const dispose = () => {
    if (validUnityObject(object) && heapPointer(object, 8) === native) replay.destroyNativeObject(native, 0, 0);
  };
  try {
    const bones = coopRigBones(rig);
    let appliedFrame;
    if (!validUnityObject(root)) throw new Error('The co-op character has no root transform.');
    return {
      dispose,
      move(pose, frame) {
        if (!validUnityObject(object) || heapPointer(object, 8) !== native) return false;
        withCoopScratch((scratch) => {
          new Float32Array(replay.Vi.buffer, scratch, 3).set(pose.position);
          new Float32Array(replay.Vi.buffer, scratch + 16, 4).set(pose.rotation);
          replay.cinematicSetPosition(root, scratch, 0);
          replay.cinematicSetRotation(root, scratch + 16, 0);
          if (!frame || frame === appliedFrame || frame.length !== bones.length * 7) return;
          appliedFrame = frame;
          for (let i = 0; i < bones.length; i++) {
            if (!validUnityObject(bones[i])) continue;
            const offset = i * 7;
            new Float32Array(replay.Vi.buffer, scratch, 3).set(frame.subarray(offset, offset + 3));
            new Float32Array(replay.Vi.buffer, scratch + 16, 4).set(frame.subarray(offset + 3, offset + 7));
            replay.setLocalPosition(bones[i], scratch, 0);
            replay.setLocalRotation(bones[i], scratch + 16, 0);
          }
        });
        return true;
      },
    };
  } catch (error) {
    dispose();
    throw error;
  }
}

const customVehicleAssets = new Map();
let customVehicleCleanup;
let customWheelFrame;

function animateCustomWheels() {
  customWheelFrame = undefined;
  const vehicles = [...customVehicleAssets].filter(([car, entry]) =>
    entry.wheels.length && validUnityObject(car) && heapPointer(car, 8) === entry.native);
  if (!vehicles.length) return;
  const scratch = replay.ij(32);
  if (!scratch) return;
  try {
    for (const [car, entry] of vehicles) {
      const fields = new DataView(replay.Vi.buffer);
      const spin = fields.getFloat32(car + (entry.traffic ? TRAFFIC_WHEEL_SPIN : CAR_WHEEL_SPIN), true);
      const steer = fields.getFloat32(car + (entry.traffic ? TRAFFIC_WHEEL_STEER : CAR_WHEEL_STEER), true);
      if (!Number.isFinite(spin)) continue;
      replay.quaternionEuler(scratch, spin, 0, 0);
      replay.quaternionEuler(scratch + 16, spin, Number.isFinite(steer) ? steer : 0, 0);
      for (const [wheel, native, steers] of entry.wheels) {
        if (validUnityObject(wheel) && heapPointer(wheel, 8) === native) {
          replay.setLocalRotation(wheel, steers ? scratch + 16 : scratch, 0);
        }
      }
    }
  } finally {
    replay.jj(scratch);
  }
  customWheelFrame = requestAnimationFrame(animateCustomWheels);
}

function destroyCustomAssets(assets) {
  for (const [object, native] of assets.reverse()) {
    if (validUnityObject(object) && heapPointer(object, 8) === native) {
      replay.destroyNativeObject(native, 0, 0);
    }
  }
}

function trackCustomVehicle(car, assets, wheels, trafficModel) {
  const traffic = Boolean(trafficModel);
  customVehicleAssets.set(car, { native: heapPointer(car, 8), assets, wheels, traffic, trafficModel });
  if (wheels.length) customWheelFrame ??= requestAnimationFrame(animateCustomWheels);
  customVehicleCleanup ??= setInterval(() => {
    for (const [vehicle, entry] of customVehicleAssets) {
      if (validUnityObject(vehicle) && heapPointer(vehicle, 8) === entry.native) continue;
      if (entry.traffic && vehicle === (replay.hijackedTraffic.value >>> 0)) continue;
      destroyCustomAssets(entry.assets);
      customVehicleAssets.delete(vehicle);
    }
    if (!customVehicleAssets.size) {
      clearInterval(customVehicleCleanup);
      customVehicleCleanup = undefined;
    }
  }, 1000);
}

function prepareCustomVehicle(car, model, traffic = false) {
  const { name, parts, topSpeedKph, acceleration, steering, braking, mass, seatOffset = [0, 0, 0] } = model;
  requireSpawnWorld();
  if (!validUnityObject(car) || !unityClassIs(car, traffic ? 'TrafficCar' : 'CarController') || customVehicleAssets.has(car)) {
    throw new Error('A new car chassis is required.');
  }
  if (typeof name !== 'string' || !name.trim() || name.length > 96 ||
      !Array.isArray(parts) || !parts.length || parts.length > 32 ||
      !Array.isArray(seatOffset) || seatOffset.length !== 3 ||
      !seatOffset.every((value) => typeof value === 'number' && Number.isFinite(Math.fround(value))) ||
      ![topSpeedKph, acceleration, steering, braking, mass].every((value) => Number.isFinite(value) && value > 0)) {
    throw new Error('Invalid custom vehicle settings.');
  }
  for (const { vertices, normals, uv, triangles, width, height, pixels, wheelPivot, wheelSteers } of parts) {
    const count = vertices?.length / 3;
    if (!Number.isInteger(count) || count < 3 || count > 60_000 ||
        normals?.length !== count * 3 || uv?.length !== count * 2 ||
        ![vertices, normals, uv].every((values) => values instanceof Float32Array && values.every(Number.isFinite)) ||
        !(triangles instanceof Uint32Array) || !triangles.length || triangles.length % 3 ||
        !triangles.every((index) => index < count) ||
        ![width, height].every((size) => Number.isInteger(size) && size > 0 && size <= 2048) ||
        !(pixels instanceof Uint8Array) || pixels.length !== width * height * 4 ||
        (wheelPivot !== undefined && (!Array.isArray(wheelPivot) || wheelPivot.length !== 3 ||
          !wheelPivot.every(Number.isFinite)))) {
      throw new Error('Invalid custom vehicle mesh or texture.');
    }
  }

  const boundsMin = [Infinity, Infinity, Infinity];
  const boundsMax = [-Infinity, -Infinity, -Infinity];
  let bodyParts = parts.filter((part) => !part.wheelPivot);
  if (!bodyParts.length) bodyParts = parts;
  for (const { vertices, wheelPivot } of bodyParts) {
    for (let i = 0; i < vertices.length; i++) {
      const axis = i % 3;
      const coordinate = vertices[i] + (wheelPivot?.[axis] ?? 0);
      boundsMin[axis] = Math.min(boundsMin[axis], coordinate);
      boundsMax[axis] = Math.max(boundsMax[axis], coordinate);
    }
  }

  const rigidbody = traffic ? 0 : heapPointer(car, 24);
  const visual = heapPointer(car, traffic ? TRAFFIC_VISUAL_OFFSET : 28);
  const stockRenderer = traffic ? trafficRenderer(car) : visual && heapPointer(visual, 20);
  if ((!traffic && (!validUnityObject(rigidbody) || !unityClassIs(rigidbody, 'Rigidbody'))) ||
      !validUnityObject(stockRenderer)) {
    throw new Error('The car chassis has no compatible renderer or rigidbody.');
  }
  const root = replay.replayTransform(car, 0);
  const stockMesh = replay.replaySharedMesh(stockRenderer, 0);
  const stockMaterials = replay.readSharedMaterials(stockRenderer, 0);
  const stockMaterial = stockMaterials && heapPointer(stockMaterials, 12) && heapPointer(stockMaterials, 16);
  if (![root, stockMesh, stockMaterial].every(validUnityObject)) throw new Error('The stock car appearance is unavailable.');
  const positionsType = heapPointer(replay.replayVertices(stockMesh, 0), 0);
  const indicesType = heapPointer(replay.replayTriangles(stockMesh, 0), 0);
  const uvType = readMeshAttribute(stockMesh, 4, 2, replay.meshVertexCount(stockMesh, 0))?.type;
  if (!positionsType || !indicesType || !uvType) throw new Error('The car does not expose mesh array types.');
  // Vehicle.get_SeatLocal reads the seat vector from this instance's visual rig.
  const seat = traffic ? [] : Array.from(new Float32Array(replay.Vi.buffer, visual + VEHICLE_VISUAL_SEAT, 3),
    (coordinate, axis) => Math.fround(coordinate + seatOffset[axis]));
  if (!seat.every(Number.isFinite)) throw new Error('The resulting seat position is out of range.');

  function resolveSlot(slot) {
    replay.initializeType(slot);
    const value = heapPointer(slot, 0);
    if (!value || value % 4) throw new Error('A Unity asset type is unavailable.');
    return value;
  }
  const meshType = resolveSlot(MESH_TYPE_SLOT);
  const textureType = resolveSlot(TEXTURE_TYPE_SLOT);
  const objectType = resolveSlot(GAME_OBJECT_TYPE_SLOT);
  const addFilter = resolveSlot(ADD_MESH_FILTER_SLOT);
  const addRenderer = resolveSlot(ADD_MESH_RENDERER_SLOT);
  const assets = [];
  const children = [];
  const wheels = [];
  const own = (object, message) => {
    if (!validUnityObject(object)) throw new Error(message);
    assets.push([object, heapPointer(object, 8)]);
    return object;
  };
  const array = (type, values, count) => {
    const pointer = replay.newManagedArray(type, count);
    if (!pointer) throw new Error('Could not allocate Unity mesh data.');
    new values.constructor(replay.Vi.buffer, pointer + 16, values.length).set(values);
    return pointer;
  };

  const encodedName = new TextEncoder().encode(name);
  const scratch = replay.ij(Math.max(encodedName.length, 80));
  if (!scratch) throw new Error('Could not allocate vehicle name.');
  try {
    for (const { vertices, normals, uv, triangles, width, height, pixels, wheelPivot, wheelSteers } of parts) {
      const child = replay.newManagedObject(objectType);
      replay.gameObjectConstructor(child, 0);
      if (!validUnityObject(child)) throw new Error('Unity could not create a house mesh object.');
      children.push([child, heapPointer(child, 8)]);
      const transform = replay.gameObjectTransform(child, 0);
      if (!validUnityObject(transform)) throw new Error('The body mesh has no transform.');
      replay.setTransformParent(transform, root, 0, 0);
      if (wheelPivot) {
        new Float32Array(replay.Vi.buffer, scratch, 3).set(wheelPivot);
        replay.setLocalPosition(transform, scratch, 0);
        wheels.push([transform, heapPointer(transform, 8), wheelSteers === true]);
      }

      const filter = replay.addComponentGeneric(child, addFilter);
      const renderer = replay.addComponentGeneric(child, addRenderer);
      if (!validUnityObject(filter) || !validUnityObject(renderer)) throw new Error('Unity could not attach a body renderer.');
      const mesh = replay.newManagedObject(meshType);
      replay.meshConstructor(mesh, 0);
      own(mesh, 'Unity could not create the body mesh.');
      const vertexCount = vertices.length / 3;
      for (const [channel, width, values, type] of [
        [0, 3, vertices, positionsType], [1, 3, normals, positionsType], [4, 2, uv, uvType],
      ]) {
        replay.setMeshChannel(mesh, channel, 0, width, array(type, values, vertexCount), vertexCount, 0, vertexCount, 0, 0);
      }
      replay.meshSetSubmeshCount(mesh, 1, 0);
      const indices = array(indicesType, triangles, triangles.length);
      replay.setMeshIndices(mesh, 0, 0, 1, indices, 0, triangles.length, 1, 0, 0);
      replay.setFilterMesh(filter, mesh, 0);

      const texture = replay.newManagedObject(textureType);
      replay.textureConstructor(texture, width, height, 4, 0, 0);
      own(texture, 'Unity could not create the body texture.');
      const colours = replay.getTexturePixels32(texture, 0);
      if (!colours || heapPointer(colours, 12) !== width * height) throw new Error('Unity returned an incompatible texture buffer.');
      new Uint8Array(replay.Vi.buffer, colours + 16, pixels.length).set(pixels);
      replay.setTexturePixels32(texture, colours, 0);
      replay.applyTexture(texture, 0, 1, 0);
      const material = own(replay.cloneUnityObject(stockMaterial, 0) >>> 0, 'Unity could not clone the car material.');
      replay.setMaterialMainTexture(material, texture, 0);
      replay.setRendererMaterial(renderer, material, 0);
    }
    const collider = findVehicleBoxCollider(car, objectType);
    const center = boundsMin.map((min, axis) => (min + boundsMax[axis]) / 2);
    const size = boundsMin.map((min, axis) => Math.max(0.1, boundsMax[axis] - min));
    new Float32Array(replay.Vi.buffer, scratch, 3).set(center);
    replay.setBoxCenter(collider, scratch, 0);
    new Float32Array(replay.Vi.buffer, scratch, 3).set(size);
    replay.setBoxSize(collider, scratch, 0);
    if (!traffic) {
      new Uint8Array(replay.Vi.buffer, scratch, encodedName.length).set(encodedName);
      const displayName = replay.newStringUtf8(scratch, encodedName.length) >>> 0;
      if (!displayName || heapPointer(displayName, 8) !== name.length) throw new Error('Unity could not create the vehicle name.');
      const view = new DataView(replay.Vi.buffer);
      view.setUint32(car + 20, displayName, true);
      view.setFloat32(car + 112, topSpeedKph / 3.6, true);
      for (const [offset, multiplier] of [[120, acceleration], [124, braking], [128, steering]]) {
        view.setFloat32(car + offset, view.getFloat32(car + offset, true) * multiplier, true);
      }
      replay.setRigidbodyMass(rigidbody, replay.getRigidbodyMass(rigidbody, 0) * mass, 0);
      new Float32Array(replay.Vi.buffer, visual + VEHICLE_VISUAL_SEAT, 3).set(seat);
      // FitUnderRoof uses the stock visual's roof height. A custom body has no stock roof.
      view.setFloat32(visual + VEHICLE_VISUAL_ROOF, 0, true);
    }
    replay.rendererSetEnabled(stockRenderer, 0, 0);
    trackCustomVehicle(car, assets, wheels, traffic ? model : null);
  } catch (error) {
    destroyCustomAssets(children);
    destroyCustomAssets(assets);
    throw error;
  } finally {
    replay.jj(scratch);
  }
}

let boxColliderType;
function findVehicleBoxCollider(car, objectType) {
  if (!boxColliderType) {
    replay.initializeType(ADD_BOX_COLLIDER_SLOT);
    const probe = replay.newManagedObject(objectType);
    replay.gameObjectConstructor(probe, 0);
    if (!validUnityObject(probe)) throw new Error('Could not resolve the vehicle hitbox type.');
    try {
      const component = replay.addComponentGeneric(probe, heapPointer(ADD_BOX_COLLIDER_SLOT, 0));
      if (!validUnityObject(component) || !unityClassIs(component, 'BoxCollider')) {
        throw new Error('The build does not expose a compatible vehicle hitbox.');
      }
      boxColliderType = replay.getManagedTypeObject(heapPointer(component, 0) + 16);
    } finally {
      replay.destroyNativeObject(heapPointer(probe, 8), 0, 0);
    }
  }
  const object = replay.getComponentGameObject(car, 0);
  const collider = object && boxColliderType && replay.getComponentByType(object, boxColliderType, 0);
  if (!validUnityObject(collider) || !unityClassIs(collider, 'BoxCollider')) {
    throw new Error('The vehicle has no compatible hitbox.');
  }
  return collider;
}

function applyHijackedTrafficModel() {
  const source = replay.hijackedTraffic.value >>> 0;
  const car = replay.hijackedVehicle.value >>> 0;
  replay.hijackedTraffic.value = 0;
  replay.hijackedVehicle.value = 0;
  const model = customVehicleAssets.get(source)?.trafficModel;
  if (!model || !validUnityObject(car)) return;
  prepareCustomVehicle(car, model);
  const driver = replay.replayPlayer.value >>> 0;
  if (!validUnityObject(driver) || heapPointer(driver, FIELDS.current) !== car) return;
  const transform = replay.replayTransform(driver, 0);
  if (!validUnityObject(transform)) return;
  const hipHeight = replay.getDriverHipHeight(driver, 0);
  if (!Number.isFinite(hipHeight)) return;
  const seat = new Float32Array(replay.Vi.buffer, heapPointer(car, 28) + VEHICLE_VISUAL_SEAT, 3).slice();
  const scratch = replay.ij(16);
  if (!scratch) return;
  try {
    // Hijack enters the replacement chassis before the JS callback runs. Reapply Vehicle.Enter's seat calculation.
    seat[1] += 0.04 - hipHeight;
    new Float32Array(replay.Vi.buffer, scratch, 3).set(seat);
    replay.setLocalPosition(transform, scratch, 0);
  } finally {
    replay.jj(scratch);
  }
}

function updateNewTrafficModels(chooseModel) {
  if (readGameUiState()?.state !== 'playing') {
    if (replay?.hijackedTraffic.value) {
      replay.hijackedTraffic.value = 0;
      replay.hijackedVehicle.value = 0;
    }
    if (replay?.newTrafficSamples.value) {
      new Uint32Array(replay.Vi.buffer, replay.newTrafficSamples.value, TRAFFIC_BUCKETS).fill(0);
    }
    return;
  }
  applyHijackedTrafficModel();
  if (!replay.newTrafficSamples.value) {
    const address = replay.ij(TRAFFIC_BUCKETS * 4);
    if (!address) throw new Error('Could not allocate new traffic samples.');
    new Uint32Array(replay.Vi.buffer, address, TRAFFIC_BUCKETS).fill(0);
    replay.newTrafficSamples.value = address;
    return;
  }
  const buckets = new Uint32Array(replay.Vi.buffer, replay.newTrafficSamples.value, TRAFFIC_BUCKETS);
  const newborns = buckets.slice();
  buckets.fill(0);
  let active = [...customVehicleAssets.values()].filter((entry) => entry.traffic).length;
  for (const car of newborns) {
    if (active >= 6) break;
    if (!car || customVehicleAssets.has(car) || !trafficRenderer(car)) continue;
    const model = chooseModel();
    if (!model) continue;
    prepareCustomVehicle(car, model, true);
    active++;
  }
}

function readMapScene() {
  requireSpawnWorld();
  const memory = replay;
  const scratch = memory.ij(64);
  if (!scratch) throw new Error('Could not allocate map capture data.');
  let probe = 0;
  try {
    for (const slot of [GAME_OBJECT_TYPE_SLOT, ADD_MESH_FILTER_SLOT, ADD_MESH_RENDERER_SLOT]) {
      memory.initializeType(slot);
    }
    probe = memory.newManagedObject(heapPointer(GAME_OBJECT_TYPE_SLOT, 0));
    if (!probe) throw new Error('Could not allocate the map capture probe.');
    memory.gameObjectConstructor(probe, 0);
    const filter = memory.addComponentGeneric(probe, heapPointer(ADD_MESH_FILTER_SLOT, 0));
    const renderer = memory.addComponentGeneric(probe, heapPointer(ADD_MESH_RENDERER_SLOT, 0));
    if (!unityClassIs(filter, 'MeshFilter') || !unityClassIs(renderer, 'MeshRenderer')) {
      throw new Error('The build did not expose the expected map component types.');
    }
    // IL2CPP class + 16 is the by-value type used by its reflection bridge.
    const filterType = memory.getManagedTypeObject(heapPointer(filter, 0) + 16);
    const rendererType = memory.getManagedTypeObject(heapPointer(renderer, 0) + 16);
    if (!filterType || !rendererType || memory.getComponentByType(probe, filterType, 0) !== filter ||
        memory.getComponentByType(probe, rendererType, 0) !== renderer) {
      throw new Error('Could not resolve the map component types.');
    }
    const found = memory.findSceneObjects(filterType, 0, 0, 0);
    if (!found || !heapPointer(found, 12)) throw new Error('The active scene contains no mesh filters.');
    const filters = readIl2CppArray(found, Uint32Array, 1, 150_000);
    const meshes = new Map(), materials = new Map(), textures = new Map();
    const nodes = [];
    const excludedRoots = new Set();
    for (const car of customVehicleAssets.keys()) {
      if (validUnityObject(car)) excludedRoots.add(memory.replayTransform(car, 0) >>> 0);
    }
    let skipped = 0;

    function nameOf(object, fallback) {
      const string = memory.getObjectName(object, 0) >>> 0;
      const length = string ? heapPointer(string, 8) : 0;
      if (!length || length > 512 || string + 12 + length * 2 > memory.Vi.buffer.byteLength) return fallback;
      return hudTextDecoder.decode(new Uint8Array(memory.Vi.buffer, string + 12, length * 2)) || fallback;
    }

    function captureMaterial(pointer) {
      if (!validUnityObject(pointer)) return null;
      if (materials.has(pointer)) return pointer;
      const name = nameOf(pointer, 'Material');
      const texture = memory.getMaterialMainTexture(pointer, 0) >>> 0;
      if (validUnityObject(texture) && unityClassIs(texture, 'Texture2D') && !textures.has(texture) &&
          memory.canReadTexture2D(texture, 0)) {
        const width = memory.getTextureWidth(texture, 0);
        const height = memory.getTextureHeight(texture, 0);
        if (width > 0 && height > 0 && width * height <= 4_194_304) {
          const pixels = memory.getTexturePixels32(texture, 0);
          if (pixels && heapPointer(pixels, 12) === width * height) {
            textures.set(texture, { name: nameOf(texture, name), width, height,
              pixels: readIl2CppArray(pixels, Uint8Array, 4, 4_194_304) });
          }
        }
      }
      materials.set(pointer, { name, texture: textures.has(texture) ? texture : null });
      return pointer;
    }

    for (const component of filters) {
      if (component === filter || !validUnityObject(component) || !unityClassIs(component, 'MeshFilter')) continue;
      const object = memory.getComponentGameObject(component, 0) >>> 0;
      if (!validUnityObject(object)) continue;
      const transform = memory.gameObjectTransform(object, 0) >>> 0;
      let excluded = false;
      if (excludedRoots.size) {
        for (let parent = transform; validUnityObject(parent); parent = memory.getTransformParent(parent, 0) >>> 0) {
          if (excludedRoots.has(parent)) {
            excluded = true;
            break;
          }
        }
      }
      if (excluded || !validUnityObject(transform)) continue;
      const meshRenderer = memory.getComponentByType(object, rendererType, 0) >>> 0;
      if (!validUnityObject(meshRenderer)) continue;
      const mesh = memory.getFilterMesh(component, 0) >>> 0;
      if (!validUnityObject(mesh)) continue;
      if (!meshes.has(mesh)) {
        if (!memory.canReadMesh(mesh, 0)) {
          meshes.set(mesh, null);
        } else {
          const count = memory.meshVertexCount(mesh, 0);
          const submeshes = memory.getMeshSubmeshCount(mesh, 0);
          if (!count || count > 4_000_000 || !submeshes || submeshes > 512) {
            meshes.set(mesh, null);
          } else {
            const vertices = readIl2CppArray(memory.replayVertices(mesh, 0), Float32Array, 3, 4_000_000);
            const attributes = [];
            for (const [channel, width, key] of [[1, 3, 'normals'], [3, 4, 'colors'], [4, 2, 'uv']]) {
              if (!memory.meshHasAttribute(mesh, channel, 0)) continue;
              const pointer = memory.meshReadAttribute(mesh, channel, 0, width, 0);
              if (pointer && heapPointer(pointer, 12) === count) {
                attributes.push([key, readIl2CppArray(pointer, Float32Array, width, 4_000_000)]);
              }
            }
            const sections = [];
            for (let index = 0; index < submeshes; index++) {
              const array = memory.getSubmeshIndices(mesh, index, 1, 0);
              const length = array ? heapPointer(array, 12) : 0;
              if (!length || length % 3 || length > 12_000_000) continue;
              const indices = readIl2CppArray(array, Uint32Array, 1, 12_000_000);
              if (indices.every((value) => value < count)) sections.push({ index, indices });
            }
            meshes.set(mesh, sections.length ? { vertices, sections, ...Object.fromEntries(attributes) } : null);
          }
        }
      }
      if (!meshes.get(mesh)) {
        skipped++;
        continue;
      }
      const stock = memory.getRendererMaterials(meshRenderer, 0);
      const slots = stock && heapPointer(stock, 12)
        ? Array.from(readIl2CppArray(stock, Uint32Array, 1, 512), captureMaterial) : [];
      memory.replayLocalToWorld(scratch, transform, 0);
      const matrix = new Float32Array(memory.Vi.buffer, scratch, 16).slice();
      if (!matrix.every(Number.isFinite)) {
        skipped++;
        continue;
      }
      nodes.push({ name: nameOf(object, 'Map mesh'), mesh, slots, matrix });
    }
    return { nodes, meshes, materials, textures, skipped };
  } finally {
    if (validUnityObject(probe)) memory.destroyNativeObject(heapPointer(probe, 8), 0, 0);
    memory.jj(scratch);
  }
}

function readLoadedCounts() {
  if (!replay || !window.unityInstance) return null;
  const population = replay.getPopulation(0) >>> 0;
  const trafficList = validUnityObject(population) && unityClassIs(population, 'Population')
    ? heapPointer(population, 40) : 0;
  // DynamicProp.TickAll uses the first static field for the live prop list.
  const propClass = heapPointer(DYNAMIC_PROP_TYPE_SLOT, 0);
  const propFields = propClass && propClass % 4 === 0 ? heapPointer(propClass, 92) : 0;
  const objectList = propFields ? heapPointer(propFields, 0) : 0;
  return {
    traffic: trafficList && unityClassIs(trafficList, 'List`1') ? heapPointer(trafficList, 12) : null,
    vehicles: Math.max(0, replay.loadedVehicleCount.value),
    objects: objectList && unityClassIs(objectList, 'List`1') ? heapPointer(objectList, 12) : null,
  };
}

function spawnObject(kind, placement = 0) {
  if (!Number.isInteger(kind) || kind < 0 || kind > 6 ||
      !Number.isSafeInteger(placement) || placement < 0) {
    throw new Error('Unsupported object type or placement.');
  }
  const manager = requireSpawnWorld();
  const scratch = replay.ij(16) >>> 0;
  if (!scratch) throw new Error('Could not allocate object spawn data.');
  try {
    replay.getPlayerPosition(scratch, manager, 0);
    const position = new Float32Array(replay.Vi.buffer, scratch, 3);
    if (!position.every(Number.isFinite)) throw new Error('Player position is unavailable.');
    // Spread a batch around the player so its colliders do not start overlapped.
    const angle = (placement % 8) * Math.PI / 4;
    const distance = 3 + Math.floor((placement % 64) / 8) * 2;
    position[0] += Math.cos(angle) * distance;
    position[2] += Math.sin(angle) * distance;
    const object = replay.spawnDynamicProp(kind, scratch, 0, 0) >>> 0;
    if (!validUnityObject(object) || !unityClassIs(object, 'DynamicProp')) {
      throw new Error('The game did not return a dynamic prop.');
    }
  } finally {
    replay.jj(scratch);
  }
}

function spawnPopulation(type, amount, { atPlayer = false } = {}) {
  if ((type !== 'npc' && type !== 'traffic') || !Number.isSafeInteger(amount) || amount < 1) {
    throw new Error('Choose npc or traffic and a positive whole number.');
  }
  const manager = requireSpawnWorld();
  const population = replay.getPopulation(0) >>> 0;
  if (!validUnityObject(population) || !unityClassIs(population, 'Population') ||
      !heapPointer(population, 48) || !new Uint8Array(replay.Vi.buffer)[population + 64]) {
    throw new Error('The city population is still loading.');
  }
  const pedestrian = type === 'npc';
  const list = heapPointer(population, pedestrian ? 36 : 40);
  if (!list || !unityClassIs(list, 'List`1')) throw new Error('The population list is unavailable.');
  const before = heapPointer(list, 12);
  const target = before + amount;
  const scratch = replay.ij(32) >>> 0;
  if (!scratch) throw new Error('Could not allocate population spawn data.');
  try {
    replay.getPlayerPosition(scratch, manager, 0);
    if (!new Float32Array(replay.Vi.buffer, scratch, 3).every(Number.isFinite)) {
      throw new Error('Player position is unavailable.');
    }
    if (atPlayer && !pedestrian) new Float32Array(replay.Vi.buffer, scratch + 16, 3).fill(0);
    const spawn = pedestrian ? replay.spawnPedestrian : replay.spawnTrafficCar;
    let placed = 0;
    let count = before;
    // Traffic samples the road network and rejects distant or occupied lanes.
    const attempts = amount * (pedestrian ? 3 : 48);
    const range = new DataView(replay.Vi.buffer);
    const nativeMin = range.getUint32(population + 24, true);
    const nativeMax = range.getUint32(population + 28, true);
    for (let attempt = 0; attempt < attempts && count < target; attempt++) {
      const previous = count;
      if (pedestrian) {
        spawn(population, scratch, 0);
      } else {
        // SpawnCar adds 15 and 20 respectively to these fields.
        // Keep the road clearance and path setup, but search close enough to see the car.
        const fields = new DataView(replay.Vi.buffer);
        fields.setFloat32(population + 24, atPlayer ? -15 : -9, true);
        fields.setFloat32(population + 28, atPlayer ? Infinity : 10, true);
        replay.allowVisibleTrafficSpawn.value = atPlayer ? 2 : 1;
        try {
          spawn(population, scratch, 0);
        } finally {
          replay.allowVisibleTrafficSpawn.value = 0;
          const current = new DataView(replay.Vi.buffer);
          current.setUint32(population + 24, nativeMin, true);
          current.setUint32(population + 28, nativeMax, true);
        }
      }
      count = heapPointer(list, 12);
      if (!atPlayer || count <= previous) continue;
      const entries = heapPointer(list, 8);
      if (!entries || count > heapPointer(entries, 12)) continue;
      for (let index = previous; index < count; index++) {
        const actor = heapPointer(entries, 16 + index * 4);
        if (!validUnityObject(actor) || !unityClassIs(actor, pedestrian ? 'Pedestrian' : 'TrafficCar')) continue;
        const transform = replay.replayTransform(actor, 0) >>> 0;
        if (!validUnityObject(transform)) continue;
        if (pedestrian) {
          replay.cinematicSetPosition(transform, scratch, 0);
        } else {
          const body = heapPointer(actor, 44);
          if (!validUnityObject(body) || !unityClassIs(body, 'Rigidbody')) continue;
          // Release lane control so the next AI tick does not undo the placement.
          replay.knockTrafficCar(actor, scratch + 16, 0, 0);
          // The next physics step uses the rigidbody pose, even if its transform was moved.
          replay.setRigidbodyPosition(body, scratch, 0);
          replay.cinematicSetPosition(transform, scratch, 0);
        }
        placed++;
      }
    }
    return { spawned: Math.max(0, count - before), placed };
  } finally {
    replay.jj(scratch);
  }
}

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
  readLoadedCounts,
  readMapScene,
  supportsSpawnBatches: true,
  supportsSpawnAtPlayer: true,
  supportsNearbyTrafficSpawn: true,
  supportsForcedTrafficSpawn: true,
  supportsRoadVehicleSpawn: true,
  spawnObject,
  spawnVehicle,
  createCoopVehicle,
  nearbyCoopParked,
  setCoopTrafficGuest,
  sampleCoopTraffic,
  coopJeepSpawnPose,
  createCoopPlayerSampler,
  createCoopPlayer,
  createPlayerFlight,
  prepareCustomVehicle,
  updateNewTrafficModels,
  supportsCustomSeatOffset: true,
  supportsCustomTrafficHijack: true,
  supportsCustomWheels: true,
  supportsCustomWheelSteering: true,
  spawnPopulation,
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
