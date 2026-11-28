// ==SunnyMod==
// @id           mouse-lock
// @name         Mouse lock
// @version      1.0.0
// @apiVersion   1
// @description  Mouse is locked by default. Hold the unlock key (Alt/Option) to use menus.
// ==/SunnyMod==

// Mouse locked by default; hold the "unlock" key to free it. Rebind with /keybind unlock <key>.
let held = false;
const canvas = () => document.querySelector('canvas');
const lock = () => {
  if (!held && !document.pointerLockElement) canvas()?.requestPointerLock();
};

api.keys.register('unlock', 'AltLeft', {
  onDown(e) {
    e.preventDefault();
    if (e.repeat) return;
    held = true;
    document.exitPointerLock();
  },
  onUp(e) {
    e.preventDefault();
    held = false;
    lock();
  },
});

window.addEventListener('mousedown', lock, true);
window.addEventListener('blur', () => { held = false; });
