/* =========================================================================
   preview.js — Preview of a result (Phase 3c)
   -------------------------------------------------------------------------
   Wide screens (simple view, a mouse): the mouse rests on a result for
   DELAY (400 ms), or the keyboard reaches it → a quiet panel in the empty
   space on the right shows more about it. Narrow screens and phones: a small
   "Preview" button under each result opens it inside the result.

   What a preview shows:
     - Wikipedia results: the page's first paragraph and a small picture, from
       the Wikipedia REST API (page/summary, CORS allowed). One request per
       page, cached; on an error the preview silently shows what is known.
     - Every other source: NO new request; the full description, the info line,
       a short summary of the score and "also in".
   Preview requests are not one of the 8 sources: they are not scored and not
   counted. "Behind the scenes" lists them separately.

   Pure functions + a small timer helper (createHover); tests/index.html checks them.
   ========================================================================= */
(function (global) {
  'use strict';

  const DELAY = 400;               // ms the mouse rests on a result before its preview opens
  const MAX_TEXT = 700;            // characters of the first paragraph at most
  // The panel needs room on the right of the 720 px column, and a mouse (hover).
  // css/style.css uses the same numbers.
  const PANEL_MEDIA = '(min-width: 1360px) and (hover: hover)';

  /** A Wikipedia result → { lang, title } (other sources → null: no request for them) */
  function wikiOf(item) {
    if (!item || (item.sourceId !== 'wiki-tr' && item.sourceId !== 'wiki-en')) return null;
    const m = String(item.url || '').match(/^https:\/\/(tr|en)\.wikipedia\.org\/wiki\/([^?#]+)$/);
    if (!m) return null;
    let title;
    try { title = decodeURIComponent(m[2]).replace(/_/g, ' '); } catch (e) { return null; }
    return title ? { lang: m[1], title } : null;
  }

  /** Address of the page summary (Wikipedia REST API) */
  const summaryUrl = (w) => `https://${w.lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(w.title.replace(/ /g, '_'))}`;

  /** Key of a summary in the cache: "tr|Elma" */
  const cacheKey = (w) => `${w.lang}|${w.title}`;

  /** The first paragraph, at most MAX_TEXT characters (cut after a sentence when it can) */
  function firstParagraph(text, max = MAX_TEXT) {
    const p = String(text || '').split(/\n+/).map((s) => s.trim()).find(Boolean) || '';
    if (p.length <= max) return p;
    const cut = p.slice(0, max);
    const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
    return end > max * 0.5 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, '') + '…';
  }

  /** What is kept from a page/summary answer: { title, text, desc, thumb } or null (nothing useful) */
  function parseSummary(d) {
    if (!d || typeof d !== 'object') return null;
    const text = firstParagraph(d.extract);
    if (!text) return null;
    const t = d.thumbnail;
    const thumb = t && /^https:\/\//.test(String(t.source || '')) ? { src: String(t.source), width: +t.width || 0, height: +t.height || 0 } : null;
    return { title: String(d.title || ''), text, desc: String(d.description || ''), thumb };
  }

  /** The largest parts of a score breakdown (for "Score 87: title 40 · description 30"), at most n */
  function topParts(breakdown, n = 3) {
    return (breakdown || []).filter((b) => b && b.value > 0.05).slice().sort((a, b) => b.value - a.value).slice(0, n);
  }

  /**
   * The "rest for 400 ms" rule, without flicker:
   *   enter(key)  the mouse is on a result: its preview opens after `delay`
   *               (the result already shown → nothing happens)
   *   leave()     the mouse left the results: a waiting preview is cancelled,
   *               the one on screen stays (it changes only for another result)
   *   focus(key)  the keyboard reached a result: it opens at once
   *   reset()     closed (Esc, a new search): nothing shown, nothing waiting
   * The timer functions are parameters, so the tests can use a fake clock.
   */
  function createHover({ delay = DELAY, setTimer, clearTimer, show }) {
    let shown = null, waiting = null, timer = null;
    const cancel = () => { if (timer != null) clearTimer(timer); timer = null; waiting = null; };
    const open = (key) => { cancel(); if (key !== shown) { shown = key; show(key); } };
    return {
      enter(key) {
        if (key === waiting) return;
        cancel();
        if (key === shown) return;
        waiting = key;
        timer = setTimer(() => { timer = null; waiting = null; open(key); }, delay);
      },
      leave: cancel,
      focus: open,
      reset() { cancel(); shown = null; },
      get shown() { return shown; },
      get waiting() { return waiting; }
    };
  }

  const api = { DELAY, MAX_TEXT, PANEL_MEDIA, wikiOf, summaryUrl, cacheKey, firstParagraph, parseSummary, topParts, createHover };
  global.Preview = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
