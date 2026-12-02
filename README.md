Check out the [itch.io for this project](https://lemonnix.itch.io/sunny-bay-heroes-ew)

# What is this?

This is an Electron wrapper for Sunny Bay Heroes by Playgama

# Why?

It's funny, this game is surprisingly good for speedrunning & preservation is cool. (I also want to mod it)

# How do I mod the game?

Currently, you can only mod the game with the JavaScript modloader included in the wrapper. In the future, I'll make a C# Loader similar to Harmony.
There is some documentation for JSModloader in [ModsREADME.md](mods/JSModloaderDocumentation.md) (Thanks Claude)

## *Installing and editing mods*

*On the first launch with mods enabled, the wrapper copies the starter mods into your
personal mods folder. With commands enabled, use `/mods folder` to open it.
Edit, replace, or remove files there, then restart the wrapper. Updates to the wrapper
leave your installed mods alone. You can share a mod update as a single `.js` file
without building or releasing a new wrapper.*

### Better Mouse Lock and Better Cars

Download **Better Mouse Lock** with `/mods download`, run
`/mods disable mouse-lock`, then restart. Better Cars is also available in the
catalog. The downloader installs Unity Hook API as a dependency for both.

### UI Customization

Download **UI Customization** with `/mods download` and restart the wrapper.
On the mod's first game load, the wrapper creates `config/ui-customization/` next to
`mods/` and `shaderpacks/`. Edit the JSON for the UI element you want to
change, then restart the game.

If you used Banner Layout, leave its folder in `mods/` for the first load.
The wrapper imports its existing settings, fills in the remaining defaults,
and loads UI Customization in its place.

A single-file mod can include a `/* ==SunnyConfig== ... ==/SunnyConfig== */`
block containing a JSON object keyed by config filename. The wrapper seeds
those files from the embedded values when the mod first loads.

Folder mods can opt in with a `"config": { "files": ["example.json"] }`
entry in `mod.json` and a matching `defaults/example.json`. The wrapper seeds
`config/<mod-id>/` when that mod first loads, then reads the user's copies.
The mod script receives parsed values in `modSettings.settings` and any
read errors in `modSettings.errors`.

### Downloading and updating mods

Start the wrapper with `--commands` and run `/mods download`. The catalog
shows available mods, installed versions, and updates, including updates to
the starter mods. Download or update a mod and restart to apply it. The
installer fetches its dependencies and keeps saves, config, and enable/disable
preferences in place.

Optional mods ship through the catalog. If you already have Multiplayer,
Shader Loader, or Replay installed, use **Update** to install its helper in
`mods/host/`. Helpers can be updated independently of the wrapper and load
only when their associated mod is enabled. The wrapper can still seed the
starter mods on a fresh install with no internet connection.

To publish the catalog, run `node build/export-mod-catalog.js <empty-directory>`
and commit the generated `catalog.json`, `mods/`, and `host/` together to
`Xinnomel/sunny-bay-mods` on `main`. Bump a mod's header version when shipping
a changed mod script. The wrapper verifies file hashes and mod metadata before
writing downloads.

### Shaderpacks

Download **Shader Loader** with `/mods download` and restart the wrapper. Run
`/shaders folder`, and put your shaderpack ZIP in that directory without
extracting it. Restart again to load it. Shaderpacks are distributed separately.

`/shaders list` shows discovered packs. Use `/shaders use sunset` to restore
Sunset’s defaults, `/shaders status` to check its settings, or `/shaders off`
to turn off the effects for the current session.

### Startup arguments:

| Argument | What it does |
|----|---|
| `--speedrun` | Adds a speedrun timer, splits, a practice mode and a PB system. Requires speedrun (JSMod)  |
| `--no-save` | Temporarily restricts SBH's access to the save  |
| `--no-music` | Turns off music in the save automatically |
| `--no-rpc` | Disables Discord RPC. Requires discord (JSMod) |

## *Speedruns and practice*

*After finishing all 21 missions with `--speedrun`, press **F10** to save a text summary
of your latest completed run. It includes split and segment times, time saved on each
segment and cumulatively against your previous PB, total time saved, and your sum of best.
The summary stays available after an F9 reset or app restart. Rebind it with
`/keybind export <key>`.*

*Use `/mission N [gear|all]` to practice in a throwaway session.*

## *Debug overlay*

*Press **F3** in any play mode or enter `/debug` with commands enabled. The overlay
shows the wrapper and game versions, frame rate, render size, Unity status, and stats from the latest save.
Use `/keybind debug <key>` to rebind it.*

Human's note; the debug menu isn't exceedingly useful like it is in Minecraft for example. It's just an easy way to check the version that's being run

### Speedrun replays

Download **Replay** with `/mods download` to install it and Ghosts API.
Update **Speedrun** from the same catalog if an update is available.
Restart the wrapper after downloading the mods.

Replay uses Ghosts API for actor sampling, models, animation, and rendering.
Existing JSON files, best ghosts, car models, and wall settings carry over.

Launch with `--record` to record automatically from the first speedrun input
through the final mission. Press **F2** after the run to export it into your
local `replays/` folder. Open that folder with `/replay folder` and rebind
the key with `/keybind export-replay <key>`.

Launch with `--play-best` to race the fastest completed run you've recorded.
The ghost starts with the timer. You can use both flags together, and either
flag enables speedrun mode. Ghosts API currently supports one Sunny Bay build.

### Private multiplayer ghosts

Download **Multiplayer ghosts** with `/mods download` and restart with
`--multiplayer` or `--commands`.
All players need the same supported game build. For rooms with up to four players, everyone needs Multiplayer 1.2.0 or newer.

1. One player enters `/mp host`. The room code is copied to their clipboard
   in the updated wrapper.
2. Each friend enters `/mp join <code>`. Their ghosts appear as they move
   through the city. Use `/mp status` to see the code
   again, or `/mp leave` to disconnect. Paste commands or codes with
   Cmd+V on macOS or Ctrl+V on Windows in the updated wrapper.

Use `/mp username <name>`, `/mp playercolour #RRGGBB` and
`/mp carcolour #RRGGBB` to change what other racers see. These settings
are saved locally. Omit the value to see the current setting or use
`default` to reset it.

Press **T** to open room chat in the command bar. **Enter** sends the
message and **Esc** closes it. Use `/keybind chat <key>` to rebind T.
With the 1.0.14 wrapper, use `/mp say <message>` instead.

The mod defaults to the shared Render relay. If you previously set a custom
address, use `/mp server default` to switch back.

Each player connects to the same relay. The relay forwards live pose samples
and keeps the room only while someone is connected. Your wrapper renders the
other racers locally. Ghosts API learns exact models from cars you drive or
pass nearby. A car whose model isn't available locally uses a solid placeholder.
Saves, replay files, and game assets stay on each computer.
Ordinary rooms let you move around together with your normal saves.

For a speedrun race, all players need the updated wrapper, Multiplayer,
Ghosts API, and Speedrun mods. One player runs `/room host speedrun` and
the others run `/room join <code>`. A room can start with two to four racers.
Everyone in the lobby presses **F4** to agree to a start. `/room begin` also
works. The wrapper opens a fresh temporary save for each racer. Start the
game if prompted and wait for **All racers are ready. Go!** Your timer starts
on your first gameplay input. The top-right table shows each racer's current
mission and latest cumulative split.

Press **F9** to request a restart. When everyone agrees, the temporary saves
reset and the room code stays the same. Use
`/room leave` to return to your original session.

To run the relay locally from the repo, use `npm --prefix relay ci` and
`npm --prefix relay start`. Two clients on the same computer can use the
local relay by entering `/mp server ws://127.0.0.1:8765/ghosts` in both windows. For remote play, host the relay somewhere
both players can reach over WSS. The relay supports `RELAY_HOST`, `RELAY_PORT`,
`RELAY_TLS_CERT`, and `RELAY_TLS_KEY`. Set the cert and key together for direct
TLS, or terminate TLS at a reverse proxy that forwards WebSocket upgrades
to `/ghosts`.

## Volume

Press `[` or `]` to lower or raise the volume by five percentage points.
With `--commands` or `--speedrun`, use `/volume 25` to set it to 25%, `/volume`
to check the setting, or `/volume 0` to mute. Rebind the keys with
`/keybind volume-down <key>` and `/keybind volume-up <key>`.
The mod remembers the volume across launches.

## *First launch*

*If the wrapper cannot find a complete game copy, it opens setup. Paste a direct
HTTPS link to the hosted game’s `index.html` or choose an existing folder with
`index.html` and the `Build/` files. Setup checks the required startup files
and installs the copy in the app’s local `game/` folder before launching it.*

## *Windows installer*

*Install the x64 setup executable from GitHub Releases. The wrapper stores its
local game copy in `%APPDATA%\Sunny Bay Heroes\game\`.
For a development launch, `game/` next to `package.json` also works.

When moving from the portable build, close both apps before copying the old
`SaveData\` contents into `%APPDATA%\Sunny Bay Heroes\`. Keep the portable copy as a backup.*


### *Building and releasing*

*Run `npm ci` and `npm run dist:win` on Windows to build locally. The Windows installer
workflow can also be run manually to produce an artifact for testing. To publish a
release, commit the desired version in both package files, then push a matching
tag such as `v1.0.8`. The workflow checks the installer and publishes it with its
update manifest and blockmap. Keep `game/` local when building and releasing.*

Everything in italics is written by AI.

AI Disclaimer: Everything in this project is written by AI. The whole thing. The game is too I'm pretty sure.

### Two-player Jeep prototype

On Windows, download the portable co-op preview ZIP from the GitHub
prerelease and follow its README. For a source build, use the wrapper from
the `coop-jeep-test` branch. Install `coop-jeep.js`,
`multiplayer.js`, `ghosts-api.js`, and `unity-hook-api.js` from `optional-mods/`
in each test profile. Packaged builds also need
`optional-mods/host/multiplayer-connection.js` in the profile's `mods/host/`.
Launch with `--coop` to use a separate in-memory game partition.

Run `npm --prefix relay ci`. Set `RELAY_COOP_SAVE` to a checkpoint file in an
existing directory and `RELAY_COOP_HOST_TOKEN` to a random secret of at least
24 bytes, then run `npm --prefix relay start`. Use
`ws://127.0.0.1:8765/ghosts` for two clients on one machine or pass `--lan` to
`node relay/server.js` to bind a private IPv4 address. Use the printed LAN
address on both devices. If multiple addresses are listed, set `RELAY_HOST`
to the host's Wi-Fi or Ethernet IPv4 address. For players on different
networks use a private server's `wss://…/ghosts` endpoint.

1. The host runs `/coop host <endpoint>` and enters the token. The guest runs
   `/coop join <endpoint> <room-code>`.
2. Either player can press **E** at an existing parked car or scooter to share it with
   the room. Exit normally to release control, then the other player can
   drive it. Rejoining the same room keeps the car's moved position. The
   host can also use `/coop jeep` to create one shared Jeep.
3. The host runs `/coop save` to publish a checkpoint. New joiners load the
   latest checkpoint automatically. Players in the room can run `/coop load`.

Save checkpoints survive server restarts. Jeep position and driver ownership
last for the room. The host publishes up to 24 loaded traffic cars. The guest renders those
cars in Unity with local collision bodies and visible NPC drivers. Driver
appearance is selected locally. Traffic theft and live mission events are
outside this test. For a remote relay, set `RELAY_HOST` as appropriate and
configure TLS with `RELAY_TLS_CERT` and `RELAY_TLS_KEY`, or terminate TLS at
your reverse proxy.
