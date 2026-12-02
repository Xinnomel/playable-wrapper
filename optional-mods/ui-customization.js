// ==SunnyMod==
// @id           ui-customization
// @name         UI Customization
// @version      0.16.3
// @apiVersion   1
// @dependencies unity-hook-api
// @replaces     banner-layout
// @description  Customize Unity HUD panels with per-element JSON settings.
// ==/SunnyMod==

/* ==SunnyConfig==
{
  "mission-banner.json": {
    "enabled": true,
    "offset": [
      0,
      0
    ],
    "background": {
      "style": "glass",
      "color": null,
      "opacity": null,
      "blur": true
    },
    "accent": true,
    "text": {
      "title": null,
      "body": null,
      "distance": null,
      "font": null,
      "outline": false
    }
  },
  "notification-toast.json": {
    "enabled": true,
    "offset": [
      0,
      0
    ],
    "background": {
      "style": "glass",
      "color": null,
      "opacity": null,
      "blur": true
    },
    "text": {
      "body": null,
      "font": null,
      "outline": false
    },
    "icon": false,
    "iconBackground": null
  },
  "tip.json": {
    "enabled": true,
    "offset": [
      0,
      0
    ],
    "background": {
      "style": "glass",
      "color": null,
      "opacity": null,
      "blur": true
    },
    "accent": true,
    "icon": true,
    "iconBackground": null,
    "text": {
      "title": null,
      "body": null,
      "font": null,
      "outline": false
    }
  },
  "interaction-prompt.json": {
    "enabled": true,
    "offset": [
      0,
      0
    ],
    "background": {
      "style": "glass",
      "color": null,
      "opacity": null,
      "blur": false
    },
    "showKey": true,
    "keyBackground": null,
    "text": {
      "body": null,
      "key": null,
      "font": null,
      "outline": false
    }
  },
  "wrong-way.json": {
    "enabled": true,
    "offset": [
      0,
      0
    ],
    "background": {
      "style": "midnight",
      "color": null,
      "opacity": 0
    },
    "text": {
      "body": "#FFF0D6",
      "font": "system-ui, sans-serif",
      "outline": false
    }
  },
  "mission-timer.json": {
    "enabled": true,
    "offset": [
      0,
      0
    ],
    "text": {
      "body": "#FFFFFF",
      "font": "system-ui, sans-serif",
      "outline": false
    }
  },
  "mission-results.json": {
    "enabled": true,
    "background": {
      "style": "midnight",
      "color": null,
      "opacity": 0.74
    },
    "text": {
      "title": "#FFF0D6",
      "subtitle": null,
      "body": null,
      "font": null,
      "outline": false
    }
  },
  "daily-gift.json": {
    "enabled": true,
    "background": {
      "style": "midnight",
      "color": null,
      "opacity": 0.74
    },
    "text": {
      "title": "#FFF0D6",
      "subtitle": null,
      "body": null,
      "font": null,
      "outline": false
    }
  },
  "mission-header.json": {
    "enabled": true,
    "background": {
      "style": "midnight",
      "color": null,
      "opacity": 0.35
    },
    "text": {
      "body": "#FFF0D6",
      "font": null,
      "outline": false
    }
  },
  "secondary-interaction-prompt.json": {
    "enabled": true,
    "offset": [
      0,
      0
    ],
    "background": {
      "style": "glass",
      "color": null,
      "opacity": null,
      "blur": false
    },
    "text": {
      "font": null,
      "outline": false
    }
  },
  "tutorial-prompt.json": {
    "enabled": true,
    "offset": [
      0,
      0
    ],
    "background": {
      "style": "glass",
      "color": null,
      "opacity": null,
      "blur": false
    },
    "text": {
      "font": null,
      "outline": false
    }
  },
  "quest-tracker.json": {
    "enabled": true,
    "offset": [
      0,
      0
    ],
    "background": {
      "style": "glass",
      "color": null,
      "opacity": null,
      "blur": false
    },
    "text": {
      "title": null,
      "state": null,
      "font": null,
      "outline": false
    }
  },
  "dialogue-box.json": {
    "enabled": true,
    "offset": [
      0,
      0
    ],
    "background": {
      "style": "glass",
      "color": null,
      "opacity": null,
      "blur": false
    },
    "accent": true,
    "text": {
      "name": null,
      "body": null,
      "hint": null,
      "font": null,
      "outline": false
    }
  },
  "cutscene-text.json": {
    "enabled": true,
    "text": {
      "kicker": "#FFF0D6",
      "title": "#FFFFFF",
      "font": "system-ui, sans-serif",
      "outline": false
    }
  },
  "skip-prompt.json": {
    "enabled": true,
    "offset": [
      0,
      0
    ],
    "background": {
      "style": "glass",
      "color": null,
      "opacity": 0,
      "blur": false
    },
    "text": {
      "body": null,
      "font": "system-ui, sans-serif",
      "outline": false
    }
  },
  "speedometer.json": {
    "enabled": true,
    "offset": [
      0,
      0
    ],
    "background": {
      "style": "glass",
      "color": null,
      "opacity": null,
      "blur": false
    },
    "text": {
      "body": null,
      "font": null,
      "outline": false
    }
  },
  "altitude-indicator.json": {
    "enabled": true,
    "offset": [
      0,
      0
    ],
    "background": {
      "style": "glass",
      "color": null,
      "opacity": null,
      "blur": false
    },
    "text": {
      "body": null,
      "font": null,
      "outline": false
    }
  },
  "how-to-fly.json": {
    "enabled": true,
    "offset": [
      0,
      0
    ],
    "background": {
      "style": "glass",
      "color": null,
      "opacity": null,
      "blur": false
    },
    "text": {
      "title": null,
      "body": null,
      "font": null,
      "outline": false
    }
  },
  "position-tracker.json": {
    "enabled": true,
    "offset": [
      0,
      0
    ],
    "background": {
      "style": "glass",
      "color": null,
      "opacity": null,
      "blur": false
    },
    "text": {
      "rank": null,
      "entrants": null,
      "font": null,
      "outline": false
    }
  },
  "currency.json": {
    "enabled": true,
    "coinIcon": true,
    "starIcon": true,
    "text": {
      "coins": null,
      "stars": null,
      "font": null,
      "outline": false
    }
  },
  "central-notification.json": {
    "enabled": true,
    "text": {
      "title": null,
      "body": null,
      "font": null,
      "outline": false
    }
  },
  "race-countdown.json": {
    "enabled": true,
    "text": {
      "title": null,
      "body": null,
      "font": null,
      "outline": false
    }
  },
  "race-finish.json": {
    "enabled": true,
    "text": {
      "title": null,
      "body": null,
      "font": "system-ui, sans-serif",
      "outline": false
    }
  },
  "close-call.json": {
    "enabled": true,
    "text": {
      "title": null,
      "body": null,
      "font": null,
      "outline": false
    }
  },
  "turbo-meter.json": {
    "enabled": true,
    "offset": [
      0,
      0
    ],
    "background": {
      "style": "glass",
      "color": null,
      "opacity": null,
      "blur": false
    },
    "fill": null,
    "text": {
      "body": null,
      "font": null,
      "outline": false
    }
  },
  "cutscene-caption.json": {
    "enabled": true,
    "offset": [
      0,
      0
    ],
    "background": {
      "style": "glass",
      "color": null,
      "opacity": null,
      "blur": false
    },
    "text": {
      "body": "#FFFFFF",
      "font": "system-ui, sans-serif",
      "outline": false
    }
  }
}
==/SunnyConfig== */

let hooks;
let banner;
let panel;
let offset;
let tint;
let tintName;
let timer;
const textTints = new Map();
let accent;
let hideAccent = false;
const panelChanges = [];
let raceFrame;
let releaseRaceColors;
const raceColors = new Map();
const raceLabels = new Map();
const keyStripFonts = new Map();
const keyStripNodes = new Map();
let keyStripCapture;
let promptTracker;
const liveBlurBounds = new Map();
const popupSettings = new Map();
const popupLabels = new Map();

const EXTRA_LABELS = {
  questTracker: ['questTitle', 'questState'],
  dialogue: ['dialogueName', 'dialogueBody', 'dialogueHint'],
  cutsceneTitle: ['cutsceneKicker', 'cutsceneHeadline'],
  cutsceneCaption: ['cutsceneCaptionText'],
  skipBackground: ['skipText'],
  speedometer: ['speedometerText'],
  altitude: ['altitudeText'],
  flightHelp: ['flightHelpTitle', 'flightHelpText'],
  racePosition: ['raceRank', 'raceEntrants'],
  currency: ['currency', 'currencyStars'], turboMeter: ['turboText'],
};
const EXTRA_LABEL_SIZES = {
  questTitle: 0.018, questState: 0.016, dialogueName: 0.027, dialogueBody: 0.03, dialogueHint: 0.018,
  cutsceneKicker: 0.026, cutsceneHeadline: 0.052, cutsceneCaptionText: 0.035, skipText: 0.025,
  speedometerText: 0.04, altitudeText: 0.025, flightHelpTitle: 0.026, flightHelpText: 0.023,
  raceRank: 0.044, raceEntrants: 0.02, currency: 0.05, currencyStars: 0.025, turboText: 0.018,
};
const LEFT_ALIGNED_LABELS = new Set(['questTitle', 'dialogueName', 'dialogueBody', 'cutsceneKicker', 'cutsceneHeadline', 'flightHelpText']);
const RIGHT_ALIGNED_LABELS = new Set(['currency', 'currencyStars']);
const NATIVE_LABEL_REPLACEMENTS = new Set(['cutsceneKicker', 'cutsceneHeadline', 'cutsceneCaptionText', 'skipText']);
const SCENE_PANELS = new Set(['dialogue', 'cutsceneTitle', 'cutsceneCaption', 'skipBackground', 'missionResults', 'dailyGift']);
const inScene = (state) => state === 'cutscene' || state === 'dialogue';
const HUD_LABEL_POSITIONS = {
  objectiveTitle: [0, 0.04, 0.022, 0.70], objectiveBody: [0, 0.077, 0.028, 0.70],
  objectiveDistance: [0, 0.105, 0.021, 0.70], toastText: [0, 0.249, 0.027, 0.70],
  hintTitle: [-0.36, 0.61, 0.022, 0.13], hintText: [0, 0.66, 0.028, 0.79],
  promptText: [0.02, 0.835, 0.027, 0.39], promptKey: [-0.107, 0.835, 0.024, 0.08],
  missionResultsTitle: [0, 0.315, 0.066, 1.25],
  missionResultsSubtitle: [0, 0.417, 0.034, 1.0],
  missionResultsBody: [0, 0.535, 0.028, 0.93],
  dailyGiftTitle: [0, 0.292, 0.066, 1.25], dailyGiftSubtitle: [0, 0.397, 0.034, 1.0],
  dailyGiftBody: [0, 0.462, 0.028, 0.93], missionHeader: [0, 0.329, 0.036, 0.9],
  missionTimer: [0, 0.178, 0.048, 0.6], roadBanner: [0, 0.329, 0.036, 0.9],
};
const panelBlur = new Map();
let hasPanelBlur = false;
const BLUR_PANELS = new Set(['toast', 'hint', 'prompt', 'secondaryPrompt', 'tutorialPrompt', 'questTracker', 'dialogue', 'speedometer', 'altitude', 'flightHelp', 'racePosition', 'turboMeter', 'cutsceneCaption']);
const webgl = window.WebGL2RenderingContext?.prototype;
const programs = new WeakMap();
const hudPrograms = new WeakMap();
let blurEnabled = false;
let blurFramePending = false;
let blurFrames = 0;
let blurStatus = '';
const blurTargets = new Map();
let blurSawGameDraw = false;
api.events.emit('unity-hook-api:request', (service) => { hooks = service; });

const PRESETS = {
  midnight: [0.24, 0.34, 0.52, 0.9],
  glass: [0.54, 0.73, 0.92, 0.42],
  frost: [0.32, 0.45, 0.57, 0.78],
};

function applyOffset() {
  if (!offset) return;
  if (!banner?.isLive()) {
    banner?.dispose();
    banner = hooks.createHudOffset('objective');
  }
  banner.set(...offset);
}

function applyTint() {
  if (!tint) return;
  if (!panel?.isLive()) {
    panel?.dispose();
    panel = hooks.createHudTint('objective');
  }
  panel.set(tint);
}

const TEXT_FIELDS = Object.freeze({
  title: 'objectiveTitle', body: 'objectiveBody', distance: 'objectiveDistance',
});

function applyTextTint(role, rgba) {
  let entry = textTints.get(role);
  if (!entry?.handle?.isLive()) {
    entry?.handle?.dispose();
    entry = { rgba, handle: hooks.createHudTint(TEXT_FIELDS[role]) };
    textTints.set(role, entry);
  }
  entry.handle.set(rgba);
  entry.rgba = rgba;
}

function applyAccent() {
  if (!hideAccent) return;
  if (!accent?.isLive()) {
    accent?.dispose();
    accent = hooks.createHudTint('objectiveAccent');
  }
  accent.set([1, 1, 1, 0]);
}

function stopIfIdle() {
  if (offset || tint || textTints.size || hideAccent || panelChanges.length) return;
  clearInterval(timer);
  timer = undefined;
}

function restoreText() {
  for (const [role, { handle }] of textTints) {
    textTints.delete(role);
    handle?.dispose();
  }
  stopIfIdle();
}

function restoreAccent() {
  hideAccent = false;
  const current = accent;
  accent = null;
  current?.dispose();
  stopIfIdle();
}

function startSync() {
  if (timer !== undefined) return;
  timer = setInterval(() => {
    try { applyOffset(); } catch { /* The HUD can be unavailable between scenes. */ }
    try { applyTint(); } catch { /* The HUD can be unavailable between scenes. */ }
    for (const [role, { rgba }] of textTints) {
      try { applyTextTint(role, rgba); } catch { /* Wait for the next HUD. */ }
    }
    try { applyAccent(); } catch { /* Wait for the next HUD. */ }
    for (const change of panelChanges) {
      if (change.panel !== 'roadBanner' && change.panel !== 'missionTimer') {
        try { applyPanelChange(change); } catch { /* Wait for the next HUD. */ }
      }
    }
  }, 150);
}

function applyPanelChange(change) {
  if (!change.handle?.isLive()) {
    change.handle?.dispose();
    change.handle = hooks[change.method](change.element);
  }
  if (change.element === 'cutsceneCaption' && change.method === 'createHudTint' && hooks.readHudCaptionOpacity) {
    const [r, g, b, alpha] = change.args[0];
    if (alpha !== undefined) {
      change.handle.set([r, g, b, alpha * hooks.readHudCaptionOpacity()]);
      return;
    }
  }
  change.handle.set(...change.args);
}

function updateRaceLabels() {
  if (!raceLabels.size) return;
  const canvas = document.getElementById('unity-canvas');
  const bounds = canvas?.getBoundingClientRect();
  const state = hooks.readGameUiState?.()?.state;
  for (const [element, label] of raceLabels) {
    const hideStockObject = NATIVE_LABEL_REPLACEMENTS.has(element) && Boolean(hooks.createHudVisibility);
    const gameplayHidden = inScene(state) && !SCENE_PANELS.has(label.panel);
    const captionOpacity = label.panel === 'cutsceneCaption' ? hooks.readHudCaptionOpacity?.() ?? 1 : 1;
    let value = !bounds?.height || gameplayHidden || captionOpacity <= 0.01 ? '' : label.panel
      ? hooks.readHudLabel(element, label.panel, hideStockObject)
      : releaseRaceColors ? hooks.readHudRaceText(element) : '';
    const extra = Object.hasOwn(EXTRA_LABEL_SIZES, element);
    const nativeBannerBounds = label.panel === 'objective';
    const rect = (extra || nativeBannerBounds) && value ? promptTracker?.bounds?.(element) : null;
    const leftAligned = extra && LEFT_ALIGNED_LABELS.has(element);
    const rightAligned = extra && RIGHT_ALIGNED_LABELS.has(element);
    if (extra && (!rect || !canvas.width || !canvas.height)) value = '';
    if (extra && value) value = value.replace(/<\/?(?:color|size|b|i)(?:=[^>]+)?>/gi, '');
    const tracksPrompt = label.panel === 'prompt';
    const tracksTip = label.panel === 'hint';
    const sampledPose = (tracksPrompt || tracksTip) && value ? promptTracker?.sample(element) : null;
    const tipTextBounds = tracksTip && sampledPose ? promptTracker.bounds?.(element) : null;
    const nativeY = tipTextBounds ? (tipTextBounds[1] + tipTextBounds[3]) / 2 : sampledPose?.y;
    const pose = sampledPose && nativeY > 0 && nativeY < canvas?.height
      ? { ...sampledPose, y: nativeY } : null;
    const panelRect = tracksPrompt && value ? promptTracker?.bounds?.('prompt') : null;
    const keyRect = tracksPrompt && value && !label.centerPrompt ? promptTracker?.bounds?.('promptCap') : null;
    const key = element === 'promptKey';
    const keyWidth = keyRect ? keyRect[2] - keyRect[0] : 0;
    const actionLeft = keyRect && panelRect ? Math.min(panelRect[2], keyRect[2] + keyWidth * 0.22) : panelRect?.[0];
    const promptX = key && keyRect ? (keyRect[0] + keyRect[2]) / 2
      : panelRect ? (actionLeft + panelRect[2]) / 2 : 0;
    const promptY = key && keyRect ? (keyRect[1] + keyRect[3]) / 2
      : panelRect ? (panelRect[1] + panelRect[3]) / 2 : 0;
    if (tracksPrompt && !(panelRect && (label.centerPrompt || keyRect) &&
        promptX > 0 && promptX < canvas.width && promptY > 0 && promptY < canvas.height)) value = '';
    if (label.panel && value) {
      if (!label.stock?.isLive()) {
        label.stock?.dispose();
        label.stock = hideStockObject ? hooks.createHudVisibility(element) : hooks.createHudTint(element);
        if (tracksPrompt && !label.color) {
          const [r, g, b] = label.stock.read();
          label.stockColor = 'rgb(' + [r, g, b].map((channel) => Math.round(channel * 255)).join(',') + ')';
        }
      }
    } else if (label.stock) {
      label.stock.dispose();
      label.stock = null;
    }
    if (value) {
      if (!label.node) {
        const node = document.createElement('div');
        node.setAttribute('aria-hidden', 'true');
        Object.assign(node.style, {
          position: 'fixed', pointerEvents: 'none', zIndex: '100',
          transform: leftAligned ? 'translateY(-50%)' : rightAligned ? 'translate(-100%, -50%)' : 'translate(-50%, -50%)',
          textAlign: leftAligned ? 'left' : rightAligned ? 'right' : 'center',
          whiteSpace: label.wrap ? 'pre-line' : 'nowrap',
          fontFamily: label.font, fontWeight: '650', lineHeight: '1',
          fontVariantNumeric: 'tabular-nums', color: label.color,
          webkitTextStroke: label.outline ? '0.065em #101725' : '0',
          paintOrder: 'stroke fill',
        });
        node.setAttribute('data-ui-customization-overlay', '');
        document.body.append(node);
        label.node = node;
      }
      const node = label.node;
      if (label.panel === 'cutsceneCaption') node.style.opacity = String(captionOpacity);
      const [x, y, size, maxWidth] = HUD_LABEL_POSITIONS[element] ?? [0, 0, EXTRA_LABEL_SIZES[element], 1];
      const scale = bounds.height / 1080;
      node.hidden = false;
      if (node.textContent !== value) node.textContent = value;
      node.style.color = label.color || label.stockColor || '#FFFFFF';
      node.style.left = bounds.left + (tracksPrompt ? bounds.width * promptX / canvas.width
        : bounds.width / 2 + x * bounds.height + label.offset[0] * scale) + 'px';
      node.style.top = bounds.top + (tracksPrompt ? bounds.height * (1 - promptY / canvas.height)
        : pose ? bounds.height * (1 - pose.y / canvas.height)
        : bounds.height * y - label.offset[1] * scale) + 'px';
      node.style.fontSize = bounds.height * size * (pose?.scale ?? 1) + 'px';
      node.style.maxWidth = bounds.height * maxWidth + 'px';
      if (tracksPrompt && !key) {
        node.style.maxWidth = (panelRect[2] - actionLeft) * bounds.width / canvas.width + 'px';
        node.style.overflow = 'hidden';
        node.style.textOverflow = 'ellipsis';
      }
      if (rect && canvas.width && canvas.height) {
        const anchor = leftAligned ? rect[0] : rightAligned ? rect[2] : (rect[0] + rect[2]) / 2;
        node.style.left = bounds.left + anchor * bounds.width / canvas.width + 'px';
        node.style.top = bounds.top + (1 - (rect[1] + rect[3]) / (2 * canvas.height)) * bounds.height + 'px';
        node.style.maxWidth = (rect[2] - rect[0]) * bounds.width / canvas.width + 'px';
      }
      if (label.wrap) node.style.width = node.style.maxWidth;
      label.stock?.set(hideStockObject ? false : [0, 0, 0, 0]);
      if (element === 'raceRank') hooks.setRaceRankTextHidden?.(true);
    } else if (label.node) {
      label.node.hidden = true;
      if (element === 'raceRank') hooks.setRaceRankTextHidden?.(false);
    }
  }
}

function configureRaceLabel(element, config, color, position) {
  const { font, outline, body } = config;
  if (font != null && (typeof font !== 'string' || !font.trim() || font.length > 120)) {
    throw new Error('text.font must be a font family name');
  }
  if (outline !== undefined && typeof outline !== 'boolean') throw new Error('text.outline must be true or false');
  if (body === false || font === null || (font === undefined && outline === undefined)) return false;
  if (!hooks?.readHudRaceText) throw new Error('install Unity Hook API 1.2.12 for font and outline settings');
  const rgb = (color ?? [1, 1, 1]).slice(0, 3).map((channel) => Math.round(channel * 255));
  raceLabels.set(element, {
    font: font || 'system-ui, sans-serif',
    outline: outline === true, color: 'rgb(' + rgb.join(',') + ')', offset: position,
  });
  return true;
}

function configureHudFont(panel, font, outline, position, fields, centerPrompt = false) {
  if (font == null) return;
  if (typeof font !== 'string' || !font.trim() || font.length > 120) {
    throw new Error('text.font must be a font family name or null');
  }
  if (outline !== undefined && typeof outline !== 'boolean') throw new Error('text.outline must be true or false');
  if (!hooks?.readHudLabel) throw new Error('install Unity Hook API 1.2.13 for HUD fonts');
  if (panel === 'prompt' && !hooks.createHudGeometryTracker && !hooks.createHudPromptTracker) {
    throw new Error('install Unity Hook API 1.2.19 for tracked prompt fonts');
  }
  for (const [element, rgb, wrap] of fields) {
    const color = (rgb ?? [1, 1, 1]).map((channel) => Math.round(channel * 255));
    raceLabels.set(element, { panel, font, outline, wrap, offset: position, centerPrompt,
      color: rgb || panel !== 'prompt' ? 'rgb(' + color.join(',') + ')' : null });
  }
  startRaceSync();
}

function configureKeyStripFont(panel, text) {
  if (text?.font == null) return;
  if (typeof text.font !== 'string' || !text.font.trim() || text.font.length > 120) {
    throw new Error('text.font must be a font family name or null');
  }
  if (text.outline !== undefined && typeof text.outline !== 'boolean') {
    throw new Error('text.outline must be true or false');
  }
  if (!hooks?.captureHudKeyLabels) throw new Error('install Unity Hook API 1.2.17 for prompt strip fonts');
  keyStripFonts.set(panel, { font: text.font, outline: text.outline === true });
}

function clearKeyStripNode(pointer, item) {
  item.node.remove();
  item.tint.dispose();
  keyStripNodes.delete(pointer);
}

function updateKeyStripFonts() {
  if (!keyStripCapture) return;
  const canvas = document.getElementById('unity-canvas');
  const bounds = canvas?.getBoundingClientRect();
  const visible = new Set();
  if (bounds?.height && canvas.width && canvas.height && !inScene(hooks.readGameUiState?.()?.state)) {
    for (const [panel, style] of keyStripFonts) {
      for (const { pointer, text, x, y } of keyStripCapture.labels(panel)) {
        const screenX = x / canvas.width;
        const screenY = y / canvas.height;
        if (!(screenX > 0 && screenX < 1 && screenY > 0 && screenY < 1)) continue;
        visible.add(pointer);
        let item = keyStripNodes.get(pointer);
        if (!item?.tint.isLive() || item.panel !== panel) {
          if (item) clearKeyStripNode(pointer, item);
          const tint = keyStripCapture.tint(pointer);
          const [r, g, b, alpha] = tint.read();
          // Keycaps use centered dark glyphs. The light action labels start
          // at their Unity anchor, alongside the preceding keycap.
          const keycap = Math.max(r, g, b) < 0.5;
          const node = document.createElement('div');
          node.setAttribute('aria-hidden', 'true');
          Object.assign(node.style, {
            position: 'fixed', pointerEvents: 'none', zIndex: '100',
            transform: keycap ? 'translate(-50%, -50%)' : 'translateY(-50%)',
            whiteSpace: 'nowrap',
            fontFamily: style.font, fontWeight: '650', lineHeight: '1',
            color: 'rgba(' + [r, g, b].map((value) => Math.round(value * 255)).concat(alpha).join(',') + ')',
            webkitTextStroke: style.outline ? '0.065em currentColor' : '0',
            paintOrder: 'stroke fill',
          });
          node.setAttribute('data-ui-customization-overlay', '');
          document.body.append(node);
          item = { panel, node, tint, keycap };
          keyStripNodes.set(pointer, item);
        }
        item.node.textContent = text;
        const padding = item.keycap ? 0 : bounds.height * 0.007;
        item.node.style.left = bounds.left + screenX * bounds.width + padding + 'px';
        item.node.style.top = bounds.top + (1 - screenY) * bounds.height + 'px';
        item.node.style.fontSize = bounds.height * 0.02 + 'px';
        item.tint.set([0, 0, 0, 0]);
      }
    }
  }
  for (const [pointer, item] of keyStripNodes) {
    if (!visible.has(pointer)) clearKeyStripNode(pointer, item);
  }
}

function popupKind(title) {
  const text = title.replace(/<[^>]+>/g, '').trim();
  if (/^close call[!\s]*$/i.test(text)) return 'closecall';
  if (/^(?:[123]|go|ready|set)[!.\s]*$/i.test(text)) return 'racecountdown';
  if (/^finish[!.\s]*$/i.test(text)) return 'racefinish';
  return 'centralnotification';
}

function loadPopupSettings(kind, config) {
  if (config === undefined) return;
  if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Error('expected a JSON object');
  if (config.enabled !== undefined && typeof config.enabled !== 'boolean') throw new Error('enabled must be true or false');
  if (config.enabled === false) return;
  const text = config.text ?? {};
  if (typeof text !== 'object' || Array.isArray(text)) throw new Error('text must be an object');
  const { font = null, outline = false } = text;
  if (font !== null && (typeof font !== 'string' || !font.trim() || font.length > 120)) {
    throw new Error('text.font must be a font family name or null');
  }
  if (typeof outline !== 'boolean') throw new Error('text.outline must be true or false');
  const colors = {};
  for (const role of ['title', 'body']) {
    const value = text[role];
    if (value == null) continue;
    const color = typeof value === 'string' && parseHex(value);
    if (!color) throw new Error('text.' + role + ' must be a hex colour or null');
    colors[role] = color;
  }
  if (font || Object.keys(colors).length) popupSettings.set(kind, { font, outline, colors });
}

function removePopupLabel(pointer, entry) {
  entry.node?.remove();
  entry.visibility?.dispose();
  entry.tint.dispose();
  popupLabels.delete(pointer);
}

function updatePopupLabels() {
  if (!popupSettings.size || !promptTracker?.popups) return;
  const canvas = document.getElementById('unity-canvas');
  const bounds = canvas?.getBoundingClientRect();
  const visible = new Set();
  if (bounds?.height && canvas.width && canvas.height) {
    for (const popup of promptTracker.popups()) {
      const kind = popupKind(popup.heading);
      const raceMessage = kind === 'racecountdown' || kind === 'racefinish';
      if (popup.flash && !raceMessage) continue;
      const settings = popupSettings.get(kind);
      if (!settings) continue;
      for (const { pointer, text, role, rect, parentObject } of popup.labels) {
        const color = settings.colors[role];
        if (!color && !settings.font) continue;
        const [left, bottom, right, top] = rect;
        if (right <= 0 || top <= 0 || left >= canvas.width || bottom >= canvas.height) continue;
        visible.add(pointer);
        let entry = popupLabels.get(pointer);
        if (!entry?.tint.isLive() || entry.kind !== kind) {
          if (entry) removePopupLabel(pointer, entry);
          const tint = promptTracker.popupTint(pointer);
          entry = { kind, tint, stock: tint.read() };
          popupLabels.set(pointer, entry);
        }
        if (!settings.font) {
          entry.tint.set(color);
          continue;
        }
        if (!entry.node) {
          const node = document.createElement('div');
          node.setAttribute('aria-hidden', 'true');
          Object.assign(node.style, {
            position: 'fixed', zIndex: '100', pointerEvents: 'none',
            transform: 'translate(-50%, -50%)', whiteSpace: 'nowrap',
            fontFamily: settings.font, fontWeight: '700', lineHeight: '1',
            webkitTextStroke: settings.outline ? '0.065em #101725' : '0',
            paintOrder: 'stroke fill',
          });
          node.setAttribute('data-ui-customization-overlay', '');
          document.body.append(node);
          entry.node = node;
        }
        const node = entry.node;
        const current = entry.tint.read();
        if (current[3] > 0) entry.stock = current;
        const rgb = (color ?? entry.stock).slice(0, 3).map(value => Math.round(value * 255));
        node.style.color = 'rgba(' + rgb.concat(entry.stock[3]).join(',') + ')';
        node.textContent = text.replace(/<[^>]+>/g, '');
        node.style.left = bounds.left + (left + right) * bounds.width / (2 * canvas.width) + 'px';
        node.style.top = bounds.top + (1 - (bottom + top) / (2 * canvas.height)) * bounds.height + 'px';
        node.style.fontSize = bounds.height * (role === 'body' ? 0.026 : 0.055) + 'px';
        if (promptTracker.popupVisibility && entry.visibility !== null) {
          if (!entry.visibility?.isLive()) {
            entry.visibility?.dispose();
            entry.visibility = promptTracker.popupVisibility(pointer, parentObject);
          }
        }
        if (entry.visibility) entry.visibility.set(false);
        else entry.tint.set([0, 0, 0, 0]);
      }
    }
  }
  for (const [pointer, entry] of popupLabels) {
    if (!visible.has(pointer)) removePopupLabel(pointer, entry);
  }
}

function updateBlurBounds() {
  liveBlurBounds.clear();
  if (!promptTracker?.bounds || (!blurEnabled && !hasPanelBlur)) return;
  const canvas = document.getElementById('unity-canvas');
  if (!canvas?.width || !canvas.height) return;
  const state = hooks.readGameUiState?.()?.state;
  function sample(region, element) {
    if (inScene(state) && !SCENE_PANELS.has(element)) return;
    try {
      if (!hooks.isHudPanelVisible(element)) return;
      const rect = promptTracker.bounds(element);
      if (!rect) return;
      const normalized = rect.map((value, index) => value / (index % 2 ? canvas.height : canvas.width));
      if (normalized.every(Number.isFinite)) liveBlurBounds.set(region, normalized);
    } catch { /* The panel can be rebuilt between frames. */ }
  }
  if (blurEnabled) sample('banner', 'objective');
  for (const [region, state] of panelBlur) {
    if (state.enabled) sample(region, region);
  }
}

function startRaceSync() {
  if (raceFrame !== undefined) return;
  const update = () => {
    raceFrame = requestAnimationFrame(update);
    updateBlurBounds();
    try { updatePopupLabels(); } catch { /* Unity can recycle a popup between frames. */ }
    try { updateKeyStripFonts(); } catch { /* A prompt can be rebuilt between frames. */ }
    try {
      updateRaceLabels();
      const wrongWay = hooks.isHudWrongWayVisible();
      for (const change of panelChanges) {
        if (change.panel === 'missionTimer' || (change.panel === 'roadBanner' && wrongWay)) {
          try { applyPanelChange(change); } catch { /* Wait for the next HUD. */ }
        } else if (change.panel === 'roadBanner' && change.handle) {
          change.handle.dispose();
          change.handle = null;
        }
      }
    } catch { /* The HUD can be unavailable between scenes. */ }
  };
  raceFrame = requestAnimationFrame(update);
}

function restoreTint() {
  tint = null;
  tintName = null;
  const current = panel;
  panel = null;
  current?.dispose();
  stopIfIdle();
}

function reset() {
  stopBlur();
  if (raceLabels.has('raceRank')) hooks.setRaceRankTextHidden?.(false);
  if (raceFrame !== undefined) cancelAnimationFrame(raceFrame);
  raceFrame = undefined;
  releaseRaceColors?.();
  releaseRaceColors = undefined;
  for (const [pointer, item] of keyStripNodes) clearKeyStripNode(pointer, item);
  keyStripCapture?.dispose();
  keyStripCapture = undefined;
  for (const [pointer, entry] of popupLabels) removePopupLabel(pointer, entry);
  promptTracker?.dispose();
  promptTracker = undefined;
  for (const label of raceLabels.values()) {
    label.stock?.dispose();
    label.node?.remove();
  }
  raceLabels.clear();
  clearInterval(timer);
  timer = undefined;
  for (const change of panelChanges.splice(0)) change.handle?.dispose();
  offset = null;
  const current = banner;
  banner = null;
  try {
    current?.dispose();
  } finally {
    restoreTint();
    restoreText();
    restoreAccent();
  }
}

function releaseBlurTargets(region) {
  const targets = blurTargets.get(region);
  if (!targets) return;
  const { gl, levels } = targets;
  for (const { framebuffer, color } of levels) {
    gl.deleteFramebuffer(framebuffer);
    gl.deleteRenderbuffer(color);
  }
  blurTargets.delete(region);
}

function stopBlur() {
  blurEnabled = false;
  hasPanelBlur = false;
  liveBlurBounds.clear();
  for (const state of panelBlur.values()) state.enabled = false;
  for (const region of blurTargets.keys()) releaseBlurTargets(region);
}

function getBlurTargets(gl, region, width, height) {
  const cached = blurTargets.get(region);
  if (cached?.gl === gl && cached.width === width && cached.height === height) {
    return cached.levels;
  }
  releaseBlurTargets(region);
  const levels = [];
  blurTargets.set(region, { gl, width, height, levels });
  const previous = gl.getParameter(gl.RENDERBUFFER_BINDING);
  try {
    for (const scale of [2, 4, 8, 16]) {
      const w = Math.max(1, Math.floor(width / scale));
      const h = Math.max(1, Math.floor(height / scale));
      const framebuffer = gl.createFramebuffer();
      const color = gl.createRenderbuffer();
      levels.push({ framebuffer, color, w, h });
      if (!framebuffer || !color) throw new Error('Could not allocate blur targets.');
      gl.bindRenderbuffer(gl.RENDERBUFFER, color);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, w, h);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, framebuffer);
      gl.framebufferRenderbuffer(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color);
      if (gl.checkFramebufferStatus(gl.DRAW_FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        throw new Error('Blur framebuffer is incomplete.');
      }
    }
    return levels;
  } finally {
    gl.bindRenderbuffer(gl.RENDERBUFFER, previous);
  }
}

function blurBeforeHud(gl, target, regions) {
  const [left, bottom, width, height] = gl.getParameter(gl.VIEWPORT);
  // Skip the minimap and other small UI surfaces. Full-size intermediate
  // targets can differ from the drawing buffer when render scaling is active.
  const aspect = width / height;
  const canvasAspect = gl.drawingBufferWidth / gl.drawingBufferHeight;
  if (width < gl.drawingBufferWidth / 2 || height < gl.drawingBufferHeight / 2 ||
      Math.abs(aspect / canvasAspect - 1) > 0.025) {
    blurStatus = 'waiting for a full-size HUD target';
    return false;
  }
  if (gl.getParameter(gl.SAMPLE_BUFFERS)) {
    blurStatus = 'multisampled HUD target is unsupported';
    return false;
  }
  const colorAttachment = target ? gl.COLOR_ATTACHMENT0 : gl.BACK;
  if (gl.getParameter(gl.DRAW_BUFFER0) !== colorAttachment) {
    blurStatus = 'waiting for a HUD colour target';
    return false;
  }
  const scissor = gl.isEnabled(gl.SCISSOR_TEST);
  const previousRead = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, target);
  const readBuffer = gl.getParameter(gl.READ_BUFFER);
  try {
    if (scissor) gl.disable(gl.SCISSOR_TEST);
    if (readBuffer !== colorAttachment) gl.readBuffer(colorAttachment);
    for (const region of regions) {
      const rect = liveBlurBounds.get(region);
      if (!rect) continue;
      const inset = Math.max(2, Math.ceil(height * 0.004));
      const x = left + Math.max(0, Math.ceil(width * rect[0]) + inset);
      const right = left + Math.min(width, Math.floor(width * rect[2]) - inset);
      const y = bottom + Math.max(0, Math.ceil(height * rect[1]) + inset);
      const top = bottom + Math.min(height, Math.floor(height * rect[3]) - inset);
      if (right <= x || top <= y) continue;
      const levels = getBlurTargets(gl, region, right - x, top - y);
      let source = { framebuffer: target, x, y, right, top };
      for (const { framebuffer, w, h } of levels) {
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, source.framebuffer);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, framebuffer);
        gl.blitFramebuffer(source.x, source.y, source.right, source.top, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.LINEAR);
        source = { framebuffer, x: 0, y: 0, right: w, top: h };
      }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, source.framebuffer);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, target);
      gl.blitFramebuffer(0, 0, source.right, source.top, x, y, right, top, gl.COLOR_BUFFER_BIT, gl.LINEAR);
      if (region === 'banner') blurFrames++;
      else panelBlur.get(region).frames++;
    }
    blurStatus = target ? 'active on offscreen HUD' : 'active on canvas HUD';
    return true;
  } finally {
    if (readBuffer !== colorAttachment) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, target);
      gl.readBuffer(readBuffer);
    }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, previousRead);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, target);
    if (scissor) gl.enable(gl.SCISSOR_TEST);
  }
}

function isHudProgram(gl, program) {
  if (hudPrograms.has(program)) return hudPrograms.get(program);
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  let hud = false;
  for (let i = 0; i < count; i++) {
    const name = gl.getActiveUniform(program, i)?.name;
    if (/^(?:_TextureSampleAdd|_UIMaskSoftness[XY]|_FaceDilate|_WeightNormal|_MaskSoftness[XY])$/.test(name)) {
      hud = true;
      break;
    }
  }
  hudPrograms.set(program, hud);
  return hud;
}

if (webgl) {
  const useProgram = webgl.useProgram;
  webgl.useProgram = function (program) {
    const result = useProgram.apply(this, arguments);
    if (this.canvas.id === 'unity-canvas') programs.set(this, program);
    return result;
  };
  for (const method of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
    const draw = webgl[method];
    if (typeof draw !== 'function') continue;
    webgl[method] = function () {
      if ((blurEnabled || hasPanelBlur) && !blurFramePending && this.canvas.id === 'unity-canvas' &&
          !document.documentElement.hasAttribute('data-cinematic-hide-hud')) {
        if (!blurSawGameDraw) {
          blurSawGameDraw = true;
          blurStatus = 'game draws seen, waiting for a HUD shader';
        }
        const program = programs.get(this);
        if (program && isHudProgram(this, program)) {
          try {
            const target = this.getParameter(this.DRAW_FRAMEBUFFER_BINDING);
            // The frame callback already checked visibility and sampled bounds.
            // Do not enter Unity again from within its WebGL draw.
            const regions = [...liveBlurBounds.keys()];
            if (!regions.length || blurBeforeHud(this, target, regions)) {
              blurFramePending = true;
              queueMicrotask(() => { blurFramePending = false; });
            }
          } catch (error) {
            blurStatus = error.message;
            for (const state of panelBlur.values()) state.status = error.message;
            stopBlur();
          }
        }
      }
      return draw.apply(this, arguments);
    };
  }
}

function parseHex(value) {
  const hex = value.replace(/^#/, '');
  return /^[0-9a-f]{6}$/i.test(hex)
    ? [0, 2, 4].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
    : null;
}

function loadBannerSettings(document) {
  if (!document || typeof document !== 'object' || Array.isArray(document)) {
    throw new Error('expected a JSON object');
  }
  const { enabled = true, offset: position = [0, 0], background = {}, accent: showAccent = true, text = {} } = document;
  if (typeof enabled !== 'boolean' || typeof showAccent !== 'boolean') {
    throw new Error('enabled and accent must be true or false');
  }
  if (!enabled) return;
  if (!Array.isArray(position) || position.length !== 2 ||
      !position.every((value) => Number.isFinite(value) && Math.abs(value) <= 600)) {
    throw new Error('offset must contain two numbers between -600 and 600');
  }
  for (const [key, value] of Object.entries({ background, text })) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(key + ' must be an object');
  }

  const { style = 'stock', color = null, opacity = null, blur = false } = background;
  if (style !== 'stock' && !Object.hasOwn(PRESETS, style)) throw new Error('unknown background style');
  if (typeof blur !== 'boolean') throw new Error('background.blur must be true or false');
  if (opacity !== null && (!Number.isFinite(opacity) || opacity < 0 || opacity > 1)) {
    throw new Error('background.opacity must be between 0 and 1');
  }

  function readColor(value, field) {
    if (value === null) return null;
    const rgb = typeof value === 'string' && parseHex(value);
    if (!rgb) throw new Error(field + ' must be a hex colour or null');
    return rgb;
  }

  const rgb = readColor(color, 'background.color');
  const preset = PRESETS[style];
  if (opacity !== null && !rgb && !preset) throw new Error('background.opacity needs a colour or a preset');
  const colors = Object.keys(TEXT_FIELDS).map((role) => [role, readColor(text[role] ?? null, 'text.' + role)]);

  configureHudFont('objective', text.font, text.outline, position,
    colors.map(([role, rgb]) => [TEXT_FIELDS[role], rgb, role === 'body']));
  offset = position.some((value) => value !== 0) ? position : null;
  tint = rgb || preset ? [...(rgb ?? preset.slice(0, 3)), opacity ?? preset?.[3] ?? 0.8] : null;
  tintName = rgb ? color : style;
  hideAccent = !showAccent;
  for (const [role, colorValue] of colors) {
    if (colorValue && !text.font) textTints.set(role, { rgba: [...colorValue, 1] });
  }
  if (blur) {
    blurEnabled = Boolean(webgl && hooks?.supportsHudBounds);
    blurStatus = blurEnabled ? 'waiting for game draws' : 'requires WebGL 2 and Unity Hook API 1.2.22';
  }
  if (offset || tint || textTints.size || hideAccent) startSync();
}

function loadPanelSettings(config, panel, parts) {
  if (config === undefined) return;
  if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Error('expected a JSON object');
  const { enabled = true, offset: position = [0, 0], background = {} } = config;
  if (typeof enabled !== 'boolean') throw new Error('enabled must be true or false');
  if (!enabled) return;
  if (panel === 'prompt' && config.showKey !== undefined && typeof config.showKey !== 'boolean') {
    throw new Error('showKey must be true or false');
  }
  if (panel === 'missionResults' && !hooks?.supportsMissionResults) {
    throw new Error('install Unity Hook API 1.2.14 for mission results styling');
  }
  if (Object.hasOwn(EXTRA_LABELS, panel) && !hooks?.supportsExtraHudPanels) {
    throw new Error('install Unity Hook API 1.2.23 for this panel');
  }
  if (!hooks?.isHudPanelVisible) throw new Error('install Unity Hook API 1.2.8 for UI panel styling');
  if (!Array.isArray(position) || position.length !== 2 ||
      !position.every((value) => Number.isFinite(value) && Math.abs(value) <= 600)) {
    throw new Error('offset must contain two numbers between -600 and 600');
  }
  if (!background || typeof background !== 'object' || Array.isArray(background)) {
    throw new Error('background must be an object');
  }
  const { style = 'stock', color = null, opacity = null, blur = false } = background;
  if (typeof blur !== 'boolean') throw new Error('background.blur must be true or false');
  if (typeof style !== 'string' || (style !== 'stock' && !Object.hasOwn(PRESETS, style))) {
    throw new Error('unknown background style');
  }
  if (opacity !== null && (!Number.isFinite(opacity) || opacity < 0 || opacity > 1)) {
    throw new Error('background.opacity must be between 0 and 1');
  }
  const changes = [];
  if (['cutsceneTitle', 'currency'].includes(panel) &&
      (style !== 'stock' || color !== null || opacity !== null || position.some((value) => value !== 0))) {
    throw new Error('this UI supports text styling without a background or offset');
  }
  if (panel === 'prompt' && config.showKey === false) {
    if (!hooks.createHudVisibility) throw new Error('install Unity Hook API to hide the keycap');
    changes.push({ element: 'promptCap', method: 'createHudVisibility', args: [false] });
    changes.push({ element: 'promptCapBacking', method: 'createHudVisibility', args: [false] });
  }
  if (['missionResults', 'dailyGift', 'missionHeader'].includes(panel) && position.some((value) => value !== 0)) {
    throw new Error('this panel uses the stock layout');
  }
  if (position.some((value) => value !== 0)) {
    changes.push({ element: panel, method: 'createHudOffset', args: position });
  }
  const preset = PRESETS[style];
  const hideIcon = config.icon === false;
  const labelFields = {
    dailyGift: ['dailyGiftTitle', 'dailyGiftSubtitle', 'dailyGiftBody'],
    missionResults: ['missionResultsTitle', 'missionResultsSubtitle', 'missionResultsBody'],
    toast: ['toastText'], hint: ['hintTitle', 'hintText'], prompt: ['promptText', 'promptKey'],
  }[panel] || EXTRA_LABELS[panel] || [];
  const font = config.text?.font;
  const customFields = [];
  for (const [element, value, hidden] of [...(panel === 'currency' ? [] : [[panel, color]]), ...parts(config, hideIcon)]) {
    if (hidden) {
      changes.push({ element, method: 'createHudTint', args: [[0, 0, 0, 0]] });
      continue;
    }
    if (value === true) continue;
    const rgb = value == null ? null : typeof value === 'string' && parseHex(value);
    if (rgb === false || (value != null && !rgb)) throw new Error(element + ' colour must be hex or null');
    let rgba = rgb;
    if (element === panel && element !== 'currency') {
      if (opacity !== null && !rgb && !preset) throw new Error('background.opacity needs a colour or preset');
      if (preset || opacity !== null) rgba = [...(rgb ?? preset.slice(0, 3)), opacity ?? preset[3]];
    }
    if (font != null && labelFields.includes(element)) customFields.push([element, rgb, element === 'hintText' || element === 'missionResultsBody' || element === 'dailyGiftBody' || element === 'dialogueBody' || element === 'flightHelpText']);
    else if (rgba) changes.push({ element, method: 'createHudTint', args: [rgba] });
  }
  if (blur && !BLUR_PANELS.has(panel)) throw new Error('blur is unavailable for this banner');
  if (blur) {
    const active = Boolean(webgl && hooks?.supportsHudBounds);
    hasPanelBlur ||= active;
    panelBlur.set(panel, { enabled: active, frames: 0, status: active ? '' : 'requires WebGL 2 and Unity Hook API 1.2.22' });
  }
  if (panel === 'secondaryPrompt' || panel === 'tutorialPrompt') configureKeyStripFont(panel, config.text);
  if (labelFields.length) configureHudFont(panel, font, config.text?.outline, position, customFields,
    panel === 'prompt' && config.showKey === false);
  if (panel === 'roadBanner' || panel === 'missionHeader') {
    const textElement = panel + 'Text';
    const textColor = changes.find((change) => change.element === textElement)?.args[0];
    const custom = configureRaceLabel(panel, config.text ?? {}, textColor, position);
    for (let i = changes.length - 1; i >= 0; i--) {
      const change = changes[i];
      if (change.method !== 'createHudTint') continue;
      const [color] = change.args;
      raceColors.set(change.element, color.length === 3 ? [...color, 1] : color);
      changes.splice(i, 1);
    }
    if (custom) {
      raceColors.set(textElement, [0, 0, 0, 0]);
      startRaceSync();
    }
  }
  for (const change of changes) change.panel = panel;
  panelChanges.push(...changes);
  if (changes.length) {
    if (panel === 'roadBanner') startRaceSync();
    else startSync();
  }
}

window.addEventListener('pagehide', reset);

let settingsError;
try {
  if (typeof modSettings === 'undefined') throw new Error('this wrapper does not load mod settings');
  if (!Object.hasOwn(modSettings.settings, 'mission-banner.json')) {
    throw new Error(modSettings.errors.join(', ') || 'mission-banner.json is missing');
  }
  loadBannerSettings(modSettings.settings['mission-banner.json']);
} catch (error) {
  settingsError = error.message;
  console.warn('[UI Customization]', settingsError);
}

function loadTimerSettings(config) {
  if (config === undefined) return;
  if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Error('expected a JSON object');
  const { enabled = true, offset: position = [0, 0], text = {} } = config;
  if (typeof enabled !== 'boolean') throw new Error('enabled must be true or false');
  if (!enabled) return;
  if (!hooks?.createHudRaceColors) throw new Error('install Unity Hook API 1.2.11 for mission timer styling');
  if (!Array.isArray(position) || position.length !== 2 ||
      !position.every((value) => Number.isFinite(value) && Math.abs(value) <= 600)) {
    throw new Error('offset must contain two numbers between -600 and 600');
  }
  if (!text || typeof text !== 'object' || Array.isArray(text)) throw new Error('text must be an object');
  const color = text.body;
  const rgb = typeof color === 'string' ? parseHex(color) : null;
  if (color != null && color !== false && !rgb) throw new Error('text.body must be a hex colour, false, or null');
  if (position.some((value) => value !== 0)) {
    panelChanges.push({ panel: 'missionTimer', element: 'missionTimer', method: 'createHudOffset', args: position });
  }
  const custom = configureRaceLabel('missionTimer', text, rgb, position);
  const tint = color === false || custom ? [0, 0, 0, 0] : rgb;
  if (tint) raceColors.set('missionTimer', tint.length === 3 ? [...tint, 1] : tint);
  if (custom || position.some((value) => value !== 0)) startRaceSync();
}

const PANELS = [
  ['turboMeter', 'turbo-meter.json', (config) => [
    ['turboText', config.text?.body], ['turboFill', config.fill],
  ]],
  ['questTracker', 'quest-tracker.json', (config) => [
    ['questTitle', config.text?.title], ['questState', config.text?.state],
  ]],
  ['dialogue', 'dialogue-box.json', (config) => [
    ['dialogueName', config.text?.name], ['dialogueBody', config.text?.body], ['dialogueHint', config.text?.hint],
    ['dialogueAccent', config.accent, config.accent === false],
  ]],
  ['cutsceneCaption', 'cutscene-caption.json', (config) => [['cutsceneCaptionText', config.text?.body]]],
  ['cutsceneTitle', 'cutscene-text.json', (config) => [
    ['cutsceneKicker', config.text?.kicker], ['cutsceneHeadline', config.text?.title],
  ]],
  ['skipBackground', 'skip-prompt.json', (config) => [['skipText', config.text?.body]]],
  ['speedometer', 'speedometer.json', (config) => [['speedometerText', config.text?.body]]],
  ['altitude', 'altitude-indicator.json', (config) => [['altitudeText', config.text?.body]]],
  ['flightHelp', 'how-to-fly.json', (config) => [
    ['flightHelpTitle', config.text?.title], ['flightHelpText', config.text?.body],
  ]],
  ['racePosition', 'position-tracker.json', (config) => [
    ['raceRank', config.text?.rank], ['raceEntrants', config.text?.entrants],
  ]],
  ['currency', 'currency.json', (config) => [
    ['currency', config.text?.coins], ['currencyStars', config.text?.stars],
    ['currencyCoinIcon', config.coinIcon, config.coinIcon === false],
    ['currencyStarIcon', config.starIcon, config.starIcon === false],
  ]],
  ['toast', 'notification-toast.json', (config, hideIcon) => [
    ['toastText', typeof config.text === 'object' && config.text !== null ? config.text.body : config.text], ['toastIcon', config.icon, hideIcon],
    ['toastIconBackground', config.iconBackground, hideIcon],
  ]],
  ['hint', 'tip.json', (config, hideIcon) => [
    ['hintTitle', config.text?.title], ['hintText', config.text?.body],
    ['hintAccent', config.accent, config.accent === false],
    ['hintIcon', config.icon, hideIcon], ['hintIconBackground', config.iconBackground, hideIcon],
  ]],
  ['roadBanner', 'wrong-way.json', (config) => [['roadBannerText', config.text?.body]]],
  ['missionTimer', 'mission-timer.json'],
  ['missionHeader', 'mission-header.json', (config) => [['missionHeaderText', config.text?.body]]],
  ['dailyGift', 'daily-gift.json', (config) => [
    ['dailyGiftTitle', config.text?.title], ['dailyGiftSubtitle', config.text?.subtitle],
    ['dailyGiftBody', config.text?.body],
  ]],
  ['secondaryPrompt', 'secondary-interaction-prompt.json', () => []],
  ['tutorialPrompt', 'tutorial-prompt.json', () => []],
  ['missionResults', 'mission-results.json', (config) => [
    ['missionResultsTitle', config.text?.title], ['missionResultsSubtitle', config.text?.subtitle],
    ['missionResultsBody', config.text?.body],
  ]],
  ['prompt', 'interaction-prompt.json', (config) => [
    ['promptText', config.text?.body], ['promptKey', config.text?.key, config.showKey === false],
    ['promptCap', config.showKey === false ? null : config.keyBackground],
  ]],
];

for (const [panel, file, parts] of PANELS) {
  let settingsError;
  try {
    if (typeof modSettings !== 'undefined') {
      const readError = modSettings.errors.find((error) => error.startsWith(file + ' — '));
      if (readError) throw new Error(readError);
      const config = modSettings.settings[file];
      if (config && config.enabled !== false &&
          ['dailyGift', 'missionHeader', 'secondaryPrompt', 'tutorialPrompt'].includes(panel) &&
          !hooks?.supportsExtendedHudLayout) {
        throw new Error('install Unity Hook API 1.2.15 for this panel');
      }
      if (panel === 'missionTimer') loadTimerSettings(config);
      else {
        if (panel === 'roadBanner' && config?.enabled !== false && config && !hooks?.createHudRaceColors) {
          throw new Error('install Unity Hook API 1.2.11 for the wrong-way warning');
        }
        loadPanelSettings(config, panel, parts);
      }
    }
  } catch (error) {
    settingsError = error.message;
    console.warn('[UI Customization]', settingsError);
  }
  const command = { hint: 'tip', roadBanner: 'wrongway', missionTimer: 'missiontimer', missionResults: 'results', dailyGift: 'dailygift', missionHeader: 'missionheader',
    secondaryPrompt: 'secondaryprompt', tutorialPrompt: 'tutorialprompt', questTracker: 'questtracker',
    cutsceneTitle: 'cutscenetext', cutsceneCaption: 'cutscenecaption', skipBackground: 'skipprompt', flightHelp: 'howtofly', racePosition: 'positiontracker', turboMeter: 'turbometer' }[panel] || panel;
  api.commands.register(command, () => {
    if (settingsError) return { error: file + ' — ' + settingsError };
    const changes = panelChanges.filter((change) => change.panel === panel);
    const usesNativeColor = panel === 'missionTimer' ? raceColors.has(panel) :
      ['roadBanner', 'missionHeader'].includes(panel) && (raceColors.has(panel) || raceColors.has(panel + 'Text'));
    const blur = panelBlur.get(panel);
    const stripFont = keyStripFonts.has(panel) ? ' · font labels ' +
      [...keyStripNodes.values()].filter((entry) => entry.panel === panel).length : '';
    return file + ' · ' + changes.filter((change) => change.handle?.isLive()).length +
      '/' + changes.length + ' layout controls attached' +
      (usesNativeColor ? ' · native colour ' + (releaseRaceColors ? 'ready' : 'waiting') : '') + stripFont + ' · blur ' +
      (blur?.enabled ? blur.frames + ' frames' : blur?.status || 'off') + '.';
  }, 'check ' + file + ' settings');
}

for (const [command, file] of [
  ['centralnotification', 'central-notification.json'],
  ['racecountdown', 'race-countdown.json'],
  ['racefinish', 'race-finish.json'],
  ['closecall', 'close-call.json'],
]) {
  let error;
  try {
    const readError = typeof modSettings !== 'undefined' && modSettings.errors.find((entry) => entry.startsWith(file + ' — '));
    if (readError) throw new Error(readError);
    if (typeof modSettings !== 'undefined') loadPopupSettings(command, modSettings.settings[file]);
  } catch (problem) {
    error = problem.message;
  }
  api.commands.register(command, () => error ? { error } : file + ' · ' +
    (popupSettings.has(command) ? [...popupLabels.values()].filter(entry => entry.kind === command).length + ' styled labels' : 'stock text'),
  'check ' + file + ' settings');
}

if (blurEnabled || hasPanelBlur || popupSettings.size || [...raceLabels.values()].some((label) => ['prompt', 'hint', 'objective'].includes(label.panel) || Object.hasOwn(EXTRA_LABELS, label.panel))) {
  hooks.onAttached(() => {
    promptTracker = (hooks.createHudGeometryTracker ?? hooks.createHudPromptTracker)();
    startRaceSync();
  });
}

if (keyStripFonts.size) {
  hooks.onAttached(() => {
    keyStripCapture = hooks.captureHudKeyLabels();
    startRaceSync();
  });
}

if (raceColors.size) {
  hooks.onAttached(() => {
    releaseRaceColors = hooks.createHudRaceColors(
      raceColors.get('missionTimer'), raceColors.get('roadBanner'), raceColors.get('roadBannerText'),
      raceColors.get('missionHeader'), raceColors.get('missionHeaderText'),
    );
  });
}

api.commands.register('banner', (args) => {
  if (args[0] !== 'status' || args.length !== 1) {
    return 'Edit config/ui-customization/mission-banner.json and restart the game.';
  }
  if (settingsError) return { error: 'Mission banner settings — ' + settingsError };
  return 'Mission banner · ' + (offset ? 'offset ' + offset.join(', ') : 'stock position') +
    ' · ' + (tintName || 'stock style') +
    ' · blur ' + (blurEnabled ? blurStatus + ' (' + blurFrames + ' frames)' : 'off' + (blurStatus ? ' (' + blurStatus + ')' : '')) + '.';
}, 'check mission banner settings and blur status');
