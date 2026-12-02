// Stand-in for the YouTube Playables SDK. Saves go to localStorage.
// Mods can change the save as it is read or written through window.__saveHooks (see api.save).
(() => {
  const KEY = 'ytgame-save';
  const noop = () => {};
  const unsub = () => noop;
  const hooks = (window.__saveHooks = window.__saveHooks || { load: [], save: [] });
  const run = (list, data) => {
    for (const f of list) {
      try { const r = f(data); if (typeof r === 'string') data = r; } catch (e) { console.error('[shim] save hook failed', e); }
    }
    return data;
  };

  window.ytgame = {
    IN_PLAYABLES_ENV: true,
    SDK_VERSION: 'local-shim',
    game: {
      firstFrameReady: noop,
      gameReady: noop,
      saveData: async (d) => { localStorage.setItem(KEY, run(hooks.save, d)); },
      loadData: async () => {
        const seed = window.__SEED__;          // handed over by api.game.reset({ seed })
        if (seed) {
          localStorage.setItem(KEY, seed);
          if (window.__SUNNY?.flags?.includes('coop')) window.__SEED__ = null;
        }
        return run(hooks.load, localStorage.getItem(KEY) ?? '');
      },
    },
    engagement: { sendScore: async () => {}, openYTContent: async () => {} },
    health: { logError: noop, logWarning: noop },
    system: {
      isAudioEnabled: () => true,
      getLanguage: async () => 'en',
      onAudioEnabledChange: unsub,
      onPause: unsub,
      onResume: unsub,
    },
  };
})();
