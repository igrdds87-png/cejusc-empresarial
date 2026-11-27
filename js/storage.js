/* ==========================================================================
   js/storage.js — Preferências Locais (API Key opcional + Seletores Rápidos)
   ========================================================================== */

(function (global) {
  'use strict';

  const API_KEY_STORAGE = 'cejusc_gemini_api_key';
  const PREFS_KEY = 'cejusc_session_prefs_v3';
  const THEME_KEY = 'cejusc_theme_mode';

  function getTheme() {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
    } catch (_) {
      return 'light';
    }
  }

  function setTheme(mode) {
    try {
      localStorage.setItem(THEME_KEY, mode === 'dark' ? 'dark' : 'light');
    } catch (_) { /* ignore */ }
  }

  function getApiKey() {
    try {
      return (localStorage.getItem(API_KEY_STORAGE) || '').trim();
    } catch (_) {
      return '';
    }
  }

  function setApiKey(key) {
    try {
      const clean = String(key || '').trim();
      if (clean) localStorage.setItem(API_KEY_STORAGE, clean);
      else localStorage.removeItem(API_KEY_STORAGE);
      return true;
    } catch (_) {
      return false;
    }
  }

  function getPrefs() {
    const D = global.CejuscData;
    const def = {
      horario: D.HORARIOS_PAUTA[0],
      juizId: D.JUIZES[0].id,
      conciliadorId: D.CONCILIADORES[0].id,
      conciliadorCustomNome: '',
      conciliadorGenero: D.CONCILIADORES[0].genero
    };
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return def;
      return Object.assign(def, JSON.parse(raw));
    } catch (_) {
      return def;
    }
  }

  function savePrefs(prefs) {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch (_) { /* ignore */ }
  }

  global.CejuscStorage = {
    getApiKey,
    setApiKey,
    getPrefs,
    savePrefs,
    getTheme,
    setTheme
  };
})(window);
