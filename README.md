Check out the [itch.io for this project](https://lemonnix.itch.io/sunny-bay-heroes-ew)

# What is this?

This is an Electron wrapper for Sunny Bay Heroes by Playgama

# Why?

It's funny, this game is surprisingly good for speedrunning & preservation is cool. (I also want to mod it)

# How do I mod the game?

Currently, you can only mod the game with JSModloader, which is bundled with the game. In the future, I'll make a C# Loader similar to Harmony.
There is some documentation for JSModloader in [ModsREADME.md](mods/JSModloaderDocumentation.md) (Thanks Claude)

### Startup arguments:

| Argument | What it does |
|----|---|
| `--speedrun` | Adds a speedrun timer, splits, a practice mode and a PB system. Requires speedrun (JSMod)  |
| `--no-save` | Temporarily restricts SBH's access to the save  |
| `--no-music` | Turns off music in the save automatically |
| `--no-rpc` | Disables Discord RPC. Requires discord (JSMod) |
