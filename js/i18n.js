/* =========================================================================
   i18n.js — Language system (English / Turkish)
   -------------------------------------------------------------------------
   "i18n" is short for "internationalization" (18 letters between i and n).

   What it does:
     1) Picks the language: the one saved in localStorage, otherwise English.
     2) t(key, params) → the text for that key in the current language.
        Missing in Turkish? Falls back to English. Missing everywhere? Returns
        the key itself, so a mistake is visible instead of an empty space.
     3) apply(root) → fills every element that has a data-i18n* attribute:
          data-i18n="key"              → the element's text
          data-i18n-html="key"         → the element's HTML (own texts only)
          data-i18n-placeholder="key"  → placeholder attribute
          data-i18n-aria-label="key"   → aria-label (read by screen readers)
          data-i18n-title="key"        → title attribute (tooltip)
          data-i18n-content="key"      → content attribute (<meta>)
          data-i18n-params='{"n":50}'  → values for the {placeholders}
          data-lang-block="tr"         → shown only when that language is on
          data-set-lang="tr"           → a button that switches to that language
                                         (aria-pressed shows which one is on)
        If a key is not found, the English text already in the HTML stays.
     4) setLang(lang) → saves the choice, updates the page and tells the app
        (onChange listeners + a "langchange" event on document).
     5) Number / time helpers that follow the language (1,234 vs 1.234).

   Results from the sources are never passed through this file.

   Load order in index.html: lang/en.js, lang/tr.js, i18n.js, then the rest.
   This file does not need the DOM to translate, so it also works in tests.
   ========================================================================= */

(function (global) {
  'use strict';

  const LANGS = ['en', 'tr'];
  const DEFAULT_LANG = 'en';
  const STORAGE_KEY = 'al.lang';                 // same "al." prefix as the other settings
  const NAMES = { en: 'English', tr: 'Türkçe' }; // each language in its own name

  // Locales used for formatting. English keeps the formats the app used
  // before this file existed: numbers en-US (1,234), clock en-GB (24-hour).
  const NUMBER_LOCALE = { en: 'en-US', tr: 'tr-TR' };
  const TIME_LOCALE = { en: 'en-GB', tr: 'tr-TR' };

  const dicts = () => global.SearchLensLang || {};
  const listeners = [];

  // ---------- Saving the choice (storage may be disabled, so guard it) ----------
  function readSaved() {
    try { return global.localStorage ? global.localStorage.getItem(STORAGE_KEY) : null; } catch (e) { return null; }
  }
  function save(lang) {
    try { if (global.localStorage) global.localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* storage unavailable */ }
  }

  /** Any value → a supported language ('en' when unknown or empty) */
  function resolveLang(value) {
    return LANGS.includes(value) ? value : DEFAULT_LANG;
  }

  let current = resolveLang(readSaved());

  // ---------- Translation ----------
  /** Raw dictionary entry (string, plural object or array), with English fallback */
  function lookup(key, lang) {
    const d = dicts();
    if (d[lang] && d[lang][key] !== undefined) return d[lang][key];
    if (d[DEFAULT_LANG] && d[DEFAULT_LANG][key] !== undefined) return d[DEFAULT_LANG][key];
    return undefined;
  }

  /** Is there a text for this key (in this language or in English)? */
  function has(key, lang = current) {
    return lookup(key, lang) !== undefined;
  }

  /** Fills {name} placeholders. Unknown placeholders are left as they are. */
  function fill(text, params) {
    if (!params) return text;
    return text.replace(/\{(\w+)\}/g, (m, name) => (params[name] !== undefined && params[name] !== null ? String(params[name]) : m));
  }

  /** Chooses singular or plural with the browser's built-in plural rules */
  function pickPlural(entry, lang, n) {
    let form = 'other';
    try { form = new Intl.PluralRules(NUMBER_LOCALE[lang]).select(Number(n)); } catch (e) { /* old browser */ }
    return entry[form] !== undefined ? entry[form] : entry.other;
  }

  /**
   * translate('tr', 'count.answers', { n: 3 }) → "3 cevap"
   * Pure function: does not depend on or change the current language.
   */
  function translate(lang, key, params) {
    lang = resolveLang(lang);
    const entry = lookup(key, lang);
    if (entry === undefined) return key;
    if (Array.isArray(entry)) return entry.slice();
    if (entry && typeof entry === 'object') return fill(pickPlural(entry, lang, params && params.n), params);
    return fill(String(entry), params);
  }

  /** t('key', params) → text in the current language */
  function t(key, params) {
    return translate(current, key, params);
  }

  // ---------- Formatting ----------
  /** 1234 → "1,234" (en) / "1.234" (tr) */
  function num(n, lang = current) {
    if (n === null || n === undefined || n === '') return n;
    return Number(n).toLocaleString(NUMBER_LOCALE[resolveLang(lang)]);
  }

  /** Fixed decimals like toFixed, with the language's decimal mark: 0.54 / 0,54 */
  function fixed(v, digits, lang = current) {
    const s = Number(v).toFixed(digits);
    return resolveLang(lang) === 'tr' ? s.replace('.', ',') : s;
  }

  /** Clock time: "21:36:57" (both languages use 24-hour time) */
  function clock(date = new Date(), lang = current) {
    return date.toLocaleTimeString(TIME_LOCALE[resolveLang(lang)]);
  }

  // The three helpers below produce exactly the formats app.js used before
  // (English), and the Turkish equivalents. "—" means "no value".

  /** Milliseconds → "9.42 ms" / "540 ms" / "1.25 s"  (tr: "9,42 ms" / "540 ms" / "1,25 sn") */
  function duration(v, lang = current) {
    if (v == null || isNaN(v)) return '—';
    if (v < 10) return translate(lang, 'unit.ms', { v: fixed(v, 2, lang) });
    if (v < 1000) return translate(lang, 'unit.ms', { v: fixed(v, 0, lang) });
    return translate(lang, 'unit.s', { v: fixed(v / 1000, 2, lang) });
  }

  /** Bytes → "929 B" / "2.0 KB"  (tr: "929 B" / "2,0 KB") */
  function bytes(b, lang = current) {
    if (b == null) return '—';
    if (b < 1024) return translate(lang, 'unit.B', { v: b });
    return translate(lang, 'unit.KB', { v: fixed(b / 1024, 1, lang) });
  }

  /** Ratio 0–1 → "68%"  (tr: "%68") */
  function percent(x, lang = current) {
    if (x == null || isNaN(x)) return '—';
    return translate(lang, 'fmt.percent', { v: Math.round(x * 100) });
  }

  // ---------- Applying to the page ----------
  const ATTRS = [
    ['data-i18n-placeholder', 'placeholder'],
    ['data-i18n-aria-label', 'aria-label'],
    ['data-i18n-title', 'title'],
    ['data-i18n-content', 'content']
  ];

  function readParams(el) {
    const raw = el.getAttribute('data-i18n-params');
    if (!raw) return undefined;
    try { return JSON.parse(raw); } catch (e) { return undefined; }
  }

  /**
   * Translates every marked element inside root (default: the whole page).
   * lang can be given explicitly (used by the tests); otherwise the current one.
   */
  function apply(root, lang) {
    if (!global.document) return;
    root = root || global.document;
    lang = resolveLang(lang || current);
    const all = (sel) => {
      const list = Array.from(root.querySelectorAll(sel));
      if (root.matches && root.matches(sel)) list.unshift(root);
      return list;
    };

    all('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (has(key, lang)) el.textContent = translate(lang, key, readParams(el));
    });
    all('[data-i18n-html]').forEach((el) => {
      const key = el.getAttribute('data-i18n-html');
      if (has(key, lang)) el.innerHTML = translate(lang, key, readParams(el));
    });
    ATTRS.forEach(([dataAttr, attr]) => {
      all(`[${dataAttr}]`).forEach((el) => {
        const key = el.getAttribute(dataAttr);
        if (has(key, lang)) el.setAttribute(attr, translate(lang, key, readParams(el)));
      });
    });
    all('[data-lang-block]').forEach((el) => {
      el.hidden = el.getAttribute('data-lang-block') !== lang;
    });
    all('[data-set-lang]').forEach((el) => {
      el.setAttribute('aria-pressed', String(el.getAttribute('data-set-lang') === lang));
    });

    // Tells the browser (and screen readers, spell check, CSS text-transform)
    // which language the page is in. Only when translating the whole page.
    if (root === global.document) global.document.documentElement.lang = lang;
  }

  // ---------- Changing the language ----------
  function getLang() { return current; }

  /** Saves the language, updates the page and notifies the app. */
  function setLang(lang) {
    if (!LANGS.includes(lang)) return false;
    save(lang);
    if (lang === current) return true;
    current = lang;
    apply();
    listeners.slice().forEach((fn) => { try { fn(lang); } catch (e) { console.error(e); } });
    if (global.document && typeof global.CustomEvent === 'function') {
      global.document.dispatchEvent(new global.CustomEvent('langchange', { detail: { lang } }));
    }
    return true;
  }

  /** onChange(fn): fn(lang) runs after every language change. Returns an "unsubscribe" function. */
  function onChange(fn) {
    listeners.push(fn);
    return () => { const i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); };
  }

  // ---------- Start ----------
  // Translate the page once, but only if it actually has marked elements.
  // (So pages without translations, like the test page, are left untouched.)
  // It runs right away, because the script tags sit at the end of <body> and the
  // elements above them already exist: a saved Turkish choice is applied before
  // the first paint, without an English flash. It runs again when the whole
  // document is ready (harmless: translating twice gives the same result).
  function autoApply() {
    if (global.document && global.document.querySelector('[data-i18n],[data-i18n-html],[data-i18n-placeholder],[data-i18n-aria-label],[data-i18n-title],[data-i18n-content],[data-lang-block],[data-set-lang]')) {
      apply();
    }
  }
  if (global.document) {
    autoApply();
    if (global.document.readyState === 'loading') global.document.addEventListener('DOMContentLoaded', autoApply);

    // Language buttons: one listener for the whole page (works for buttons added later too)
    global.document.addEventListener('click', (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('[data-set-lang]') : null;
      if (btn) setLang(btn.getAttribute('data-set-lang'));
    });
  }

  const api = {
    LANGS, DEFAULT_LANG, STORAGE_KEY, NAMES,
    t, translate, has, resolveLang, getLang, setLang, onChange, apply,
    num, fixed, clock, duration, bytes, percent
  };
  global.I18n = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
