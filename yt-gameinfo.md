<<<<<<< HEAD
# Playable wrapper (personal use)

1. Open the Playable on YouTube with DevTools > Network. Find the game iframe's URL
   (the document request that loads index.html on a separate origin).
2. `./fetch-game.sh "<that url>"` (or save files manually into ./game so ./game/index.html exists).
   If the path has subfolders, move the contents so index.html sits directly in ./game.
3. `npm install && npm start`
4. Optional: `npm run dist` builds an installer.

Troubleshooting
- Blank screen: open DevTools (Ctrl+Shift+I) and check for 404s. Missing runtime-loaded assets
  need downloading by hand into ./game at the same relative path.
- "ytgame.xyz is not a function": add that method to ytgame-shim.js.
- Requests to youtube/google endpoints failing: stub them or ignore if the game still runs.
=======
# playable-wrapper
slop youtube playable meets electron wrapper
>>>>>>> 77a26bbd58424a73c039920c4cdec63417fa6571
