# Writing a mod

A mod is a single `.js` file. To install one, drop it into `<app data folder>/mods/`
and restart the wrapper. Use `/mods folder` to open that folder. To share a mod
or an update, send the file.

This repository’s `mods/` directory contains starter copies. The wrapper copies
them on first launch and runs the copies in your personal mods folder.

The file starts with a short header, then the code:

```js
// ==SunnyMod==
// @id           my-mod
// @name         My mod
// @version      1.0.0
// @apiVersion   1
// @description  What it does
// @dependencies other-mod, another-mod
// @flag         --my-flag: --no-save, --commands
// ==/SunnyMod==

api.onReady(() => { /* your code */ });
```

`@apiVersion` is required (it is how the loader knows the mod fits). `@id` is optional: it defaults to the file name.
Ids are lowercase letters, digits, `-` and `_`. `@dependencies` load first. `@flag` says that one launch flag turns on others
(use it once per flag).
Built-in flags: `--no-save` (throwaway session), `--commands` (the `/` command box), `--no-rpc`, `--no-mods` (the game on its own).

A mod that needs extra files can also be a folder with a `mod.json` (same fields as the header, plus `"main": "main.js"`)
and a `main.js`. If a file and a folder have the same id, the file wins.

**The code** runs once, in the game page before the game starts, inside a function that receives `api`.
`return` at the top level to stop early. A mod that throws only breaks itself.

| `api.` | What it does |
|---|---|
| `flags.has('speedrun')` | was this launch flag set (without the `--`) |
| `onReady(fn)` | run when the page's body exists (build UI here) |
| `events.on(name, fn)` / `events.emit(name, data)` | `save` fires on every save write, with the raw text |
| `commands.register(name, fn(args), help)` | adds `/name`; return a string (green), `{ error }` (red) or nothing |
| `keys.register(action, 'F6', { onDown, onUp, swallow })` | named key; the player can rebind it with `/keybind`; `swallow` keeps it away from the game |
| `keys.get(action)`, `keys.codes()` | current key code(s) |
| `storage.get(key, default)` / `storage.set(key, value)` | per-mod data, saved by the app, survives resets and runs |
| `session.get(key)` / `session.set(key, value)` | survives reloads, cleared by a full reset |
| `save.onLoad(fn)` / `save.onSave(fn)` / `save.raw()` | change the save text as the game reads or writes it (return the new text) |
| `game.reset({ full, seed })` | reload the game (only in a `--no-save` session); `seed` = save text to start with |
| `game.quit()`, `game.getSaveRaw()` | |
| `presence.set({ details, state, startTimestamp, largeImageKey })` | Discord status |
| `ui.message(text, 'ok' or 'error')` | message in the bottom-left box |
| `log(...)` | console, tagged with the mod id |

Built-in key: `reset` (F9) does a full reset; it only exists with `--commands` and `--no-save`.
Core commands: `/help`, `/keybind <action> <key> | list | defaults`, `/mods [list | folder | enable id | disable id]`, `/quit`.
Mods can only talk to the app through this API (a fixed list of messages), but they run as ordinary page code,
so only install mods you trust.


## Ghosts API

Declare `@dependencies ghosts-api` and request the service during mod initialization.

```js
let ghosts;
api.events.emit('ghosts-api:request', (service) => { ghosts = service; });
if (ghosts?.version !== 1) throw new Error('Ghosts API version 1 is required');
```

- `ghosts.hasPlayer()` reports whether the local player is ready. `ghosts.build`
  identifies the supported game build.
- `ghosts.createSampler()` returns a local sampler. Call `sample()` for a player
  and vehicle frame, or `null` while gameplay is unavailable. `playerRig()`
  gives the animation rig descriptor once sampled. Call `dispose()` when finished.
- `ghosts.createGhost({ playerRig })` creates an independent renderer. Call
  `draw(before, after, fraction, timestamp)` with sampled frames, a blend
  fraction from 0 to 1, and the animation frame timestamp. `after` can be
  omitted. Call `dispose()` to remove its overlays and free its resources.

Replay owns the file format and the replay clock. A different mod can supply
frames and timing to Ghosts API.
