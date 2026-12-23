/* =========================================================================
   theme.js — Light / dark theme (Phase 1c)
   -------------------------------------------------------------------------
   Loaded in <head>, BEFORE the page is drawn, so the saved theme is applied
   at once (no white flash when the dark theme is selected).

   - The theme is an attribute on <html>: data-theme="light" | "dark".
     css/style.css only changes its colour tokens for [data-theme="dark"].
   - The user's choice is saved in localStorage ("al.theme").
   - With no saved choice, the theme follows the operating system setting
     (prefers-color-scheme) and changes with it.
   - The moon/sun button ([data-theme-toggle]) switches the theme. Its
     label comes from the dictionary (theme.toDark / theme.toLight).
   ========================================================================= */

(function (global) {
  'use strict';

  const THEMES = ['light', 'dark'];
  const STORAGE_KEY = 'al.theme';
  const META_COLOR = { light: '#F8FAFD', dark: '#131314' };   // v2.1: Gemini-like palette
  const doc = global.document;

  /** Accepts only a known theme name, otherwise null */
  function resolve(v) {
    return THEMES.indexOf(v) >= 0 ? v : null;
  }

  function readSaved() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      return resolve(raw && raw.replace(/^"|"$/g, ''));   // also accepts a JSON-quoted value
    } catch (e) { return null; }
  }

  const media = global.matchMedia ? global.matchMedia('(prefers-color-scheme: dark)') : null;
  function system() {
    return media && media.matches ? 'dark' : 'light';
  }

  let current = readSaved() || system();

  /** Updates the toggle buttons: pressed state + label in the current language */
  function updateButtons() {
    if (!doc) return;
    const I = global.I18n;
    const dark = current === 'dark';
    const label = I ? I.t(dark ? 'theme.toLight' : 'theme.toDark') : (dark ? 'Switch to light theme' : 'Switch to dark theme');
    doc.querySelectorAll('[data-theme-toggle]').forEach((b) => {
      b.setAttribute('aria-pressed', String(dark));
      b.setAttribute('aria-label', label);
      b.setAttribute('title', label);
    });
  }

  /** Puts the theme on the page (does not save it) */
  function apply(theme) {
    if (!doc) return;
    doc.documentElement.setAttribute('data-theme', theme);
    const meta = doc.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', META_COLOR[theme]);
    updateButtons();
  }

  /** Selects and saves a theme. Returns false for an unknown theme. */
  function set(theme) {
    theme = resolve(theme);
    if (!theme) return false;
    try { global.localStorage.setItem(STORAGE_KEY, theme); } catch (e) { /* storage unavailable */ }
    current = theme;
    apply(theme);
    try { doc.dispatchEvent(new CustomEvent('themechange', { detail: { theme } })); } catch (e) {}
    return true;
  }

  function get() { return current; }
  function toggle() { return set(current === 'dark' ? 'light' : 'dark'); }

  // ---------- Start ----------
  apply(current);

  // No saved choice: follow the operating system when it changes
  if (media) {
    const follow = () => { if (!readSaved()) { current = system(); apply(current); } };
    if (media.addEventListener) media.addEventListener('change', follow);
    else if (media.addListener) media.addListener(follow);
  }

  if (doc) {
    doc.addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('[data-theme-toggle]');
      if (b) { e.preventDefault(); toggle(); }
    });
    // Labels need the dictionaries, which load after this file
    doc.addEventListener('DOMContentLoaded', () => {
      updateButtons();
      if (global.I18n) global.I18n.onChange(updateButtons);
    });
  }

  global.Theme = { THEMES, STORAGE_KEY, resolve, system, get, set, toggle, apply };
})(typeof window !== 'undefined' ? window : globalThis);
