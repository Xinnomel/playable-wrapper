// ==SunnyMod==
// @id           volume
// @name         Master volume
// @version      1.0.0
// @apiVersion   1
// @description  Set the game volume with /volume 0–100. The setting is saved.
// ==/SunnyMod==

const savedVolume = api.storage.get('percent', 100);
let percent = Number.isInteger(savedVolume) && savedVolume >= 0 && savedVolume <= 100
  ? savedVolume : 100;

const AudioContextClass = window.AudioContext || window.webkitAudioContext;
const AudioNodeClass = window.AudioNode;
if (!AudioContextClass || !AudioNodeClass) {
  api.commands.register('volume', () => ({ error: 'Game volume control is unavailable.' }));
  return;
}

const outputs = new Map();
const nativeConnect = AudioNodeClass.prototype.connect;
const nativeDisconnect = AudioNodeClass.prototype.disconnect;

// Unity creates its audio graph after the mods load. Route each real-time context
// through one master gain and preserve the native connect/disconnect overloads.
AudioNodeClass.prototype.connect = function (destination, ...args) {
  const context = this.context;
  if (!(context instanceof AudioContextClass) || destination !== context.destination) {
    return nativeConnect.apply(this, arguments);
  }

  let output = outputs.get(context);
  if (!output) {
    output = context.createGain();
    output.gain.value = percent / 100;
    nativeConnect.call(output, destination);
    outputs.set(context, output);
    context.addEventListener('statechange', () => {
      if (context.state === 'closed') outputs.delete(context);
    });
  }
  nativeConnect.call(this, output, ...args);
  return destination;
};

AudioNodeClass.prototype.disconnect = function (destination, ...args) {
  const output = outputs.get(this.context);
  if (output && destination === this.context.destination) {
    return nativeDisconnect.call(this, output, ...args);
  }
  return nativeDisconnect.apply(this, arguments);
};

api.commands.register('volume', (args) => {
  if (!args.length) return 'Volume: ' + percent + '%';
  if (args.length !== 1 || !/^(?:100|[0-9]{1,2})$/.test(args[0])) {
    return { error: 'Usage: /volume 0–100' };
  }

  percent = Number(args[0]);
  for (const [context, output] of outputs) {
    output.gain.setTargetAtTime(percent / 100, context.currentTime, 0.01);
  }
  api.storage.set('percent', percent);
  return 'Volume: ' + percent + '%';
}, 'show or set master volume: /volume [0–100]');
