/* =========================================================================
   speak.js — Reading a result aloud (Phase 7b)
   -------------------------------------------------------------------------
   - Uses the browser's own speech synthesis (window.speechSynthesis).
     Without it, the 🔊 "Read" buttons are not shown at all (app.js).
   - Reads the title and the description of one result. Only one reading at
     a time: starting another one stops the first (app.js also stops it on a
     new search, on the home page and when the tab changes).
   - The voice language follows the TEXT, not the interface: Wikipedia (TR)
     or a text with Turkish letters → 'tr-TR', otherwise 'en-US'. When there
     is no voice for that language, the browser's default voice is used.
   - HTML and "…" leftovers are removed; at most ~600 characters are read.

   cleanText, readText, langOf, pickVoice and chunks are pure, so
   tests/index.html can check them. say() drives one reading; the e2e test
   gives it a fake speechSynthesis.
   ========================================================================= */
(function (global) {
  'use strict';

  const MAX = 600;
  const CHUNK = 200;   // long utterances are split: some browsers stop after ~15 s of one utterance
  const TURKISH = /[çğıöşüÇĞİÖŞÜ]/;
  const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };

  /** HTML tags and entities, "…" / "..." leftovers and extra spaces out. */
  function cleanText(s) {
    return String(s == null ? '' : s)
      .replace(/<[^>]*>/g, ' ')
      .replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (m, e) => {
        const k = e.toLowerCase();
        if (ENTITIES[k] != null) return ENTITIES[k];
        if (k[0] === '#') { const n = k[1] === 'x' ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ' '; }
        return m;
      })
      .replace(/\s*(?:…|\.{3,})\s*/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** Cuts a text to at most max characters: at the end of a sentence if one is near, else at a space. */
  function limit(s, max) {
    const m = max || MAX;
    if (s.length <= m) return s;
    const cut = s.slice(0, m);
    const dot = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
    if (dot >= m * 0.6) return cut.slice(0, dot + 1).trim();
    const sp = cut.lastIndexOf(' ');
    return (sp >= m * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,;:–—-]+$/, '').trim();
  }

  /** Title + description → the text to read (cleaned, joined with a full stop, at most max). */
  function readText(title, desc, max) {
    const a = cleanText(title), b = cleanText(desc);
    if (!b || b === a) return limit(a, max);
    if (!a) return limit(b, max);
    return limit((/[.!?:;]$/.test(a) ? a : a + '.') + ' ' + b, max);
  }

  /** Language of the text: Wikipedia (TR) or Turkish letters → tr-TR, otherwise en-US. */
  function langOf(text, sourceId) {
    if (sourceId === 'wiki-tr') return 'tr-TR';
    return TURKISH.test(String(text || '')) ? 'tr-TR' : 'en-US';
  }

  /** A voice for the language: same language and country, then same language; else null (default voice). */
  function pickVoice(voices, lang) {
    const norm = (s) => String(s || '').replace('_', '-').toLowerCase();
    const want = norm(lang), base = want.split('-')[0];
    const list = Array.from(voices || []);
    return list.find((v) => norm(v.lang) === want) || list.find((v) => norm(v.lang).split('-')[0] === base) || null;
  }

  /** The text in pieces of at most size characters, cut at sentence ends (or spaces). */
  function chunks(text, size) {
    const n = size || CHUNK, out = [];
    let rest = String(text || '').trim();
    while (rest.length > n) {
      const part = rest.slice(0, n);
      let at = Math.max(part.lastIndexOf('. '), part.lastIndexOf('! '), part.lastIndexOf('? '));
      if (at < n * 0.4) at = part.lastIndexOf(' ');
      if (at < 1) at = n - 1;
      out.push(rest.slice(0, at + 1).trim());
      rest = rest.slice(at + 1).trim();
    }
    if (rest) out.push(rest);
    return out;
  }

  function synthOf(win) {
    const w = win || {};
    const s = w.speechSynthesis, U = w.SpeechSynthesisUtterance;
    return s && typeof s.speak === 'function' && typeof U === 'function' ? { s, U } : null;
  }
  function isSupported(win) { return !!synthOf(win); }

  let token = 0;
  /**
   * Reads text aloud. Starting a new reading stops the one before.
   * opts: win, text, lang, onEnd(reason)   reason: 'done' | 'error'
   * Returns { stop() } or null without support.
   */
  function say(opts) {
    const o = opts || {};
    const sy = synthOf(o.win || global);
    if (!sy) return null;
    const my = ++token;
    let over = false;
    const end = (reason) => {
      if (over || my !== token) return;
      over = true;
      try { if (typeof o.onEnd === 'function') o.onEnd(reason); } catch (e) { /* the page must not freeze */ }
    };
    try {
      sy.s.cancel();
      const voice = pickVoice(sy.s.getVoices ? sy.s.getVoices() : [], o.lang);
      const parts = chunks(o.text);
      if (!parts.length) { end('done'); return { stop() {} }; }
      parts.forEach((p, i) => {
        const u = new sy.U(p);
        u.lang = o.lang || 'en-US';
        if (voice) u.voice = voice;
        if (i === parts.length - 1) u.onend = () => end('done');
        u.onerror = (e) => { const c = e && e.error; if (c !== 'interrupted' && c !== 'canceled') end('error'); };
        sy.s.speak(u);
      });
    } catch (e) {
      end('error');
    }
    return {
      stop() {
        if (my !== token) return;
        over = true;
        token++;
        try { sy.s.cancel(); } catch (e) { /* ignore */ }
      },
    };
  }

  const api = { cleanText, limit, readText, langOf, pickVoice, chunks, isSupported, say, MAX };
  global.Speak = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
