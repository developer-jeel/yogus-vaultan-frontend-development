/* Yogu's Vault — theme engine. Loaded in <head> so the theme is applied before first paint. */
(function () {
  'use strict';
  var KEY = 'vaultan:theme';
  var THEMES = {
    violet: 'Royal Violet',
    wine: 'Burgundy Wine',
    ocean: 'Sapphire Ocean',
    pink: 'Blossom Pink'
  };
  var state = { theme: 'pink', mode: 'light' };
  try {
    var saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && THEMES[saved.theme]) state.theme = saved.theme;
    if (saved && (saved.mode === 'light' || saved.mode === 'dark')) state.mode = saved.mode;
  } catch (e) { /* ignore corrupt value */ }

  function apply() {
    var r = document.documentElement;
    r.setAttribute('data-theme', state.theme);
    r.setAttribute('data-mode', state.mode);
    r.setAttribute('data-bs-theme', state.mode);
  }
  apply();

  window.VTheme = {
    themes: THEMES,
    get: function () { return { theme: state.theme, mode: state.mode }; },
    set: function (patch) {
      if (patch.theme && THEMES[patch.theme]) state.theme = patch.theme;
      if (patch.mode === 'light' || patch.mode === 'dark') state.mode = patch.mode;
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
      apply();
      document.dispatchEvent(new CustomEvent('vtheme', { detail: state }));
    },
    toggleMode: function () { this.set({ mode: state.mode === 'light' ? 'dark' : 'light' }); }
  };
})();
