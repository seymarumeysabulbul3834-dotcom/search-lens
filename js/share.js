/* =========================================================================
   share.js — Shareable link (?q=...)
   -------------------------------------------------------------------------
   - After a search the address becomes  index.html?q=turing+machine
     (Turkish letters are encoded:  ?q=yaz%C4%B1l%C4%B1m).
   - A page opened with ?q=... starts that search by itself (app.js).
   - The browser's back / forward buttons go back to the earlier search or
     to the home page (app.js listens to "popstate").

   readQuery, withQuery and shareUrl are pure functions (text in, text out),
   so tests/index.html can check them. push() writes the browser history;
   when the page is opened as a file (file://) the browser may refuse that,
   so the error is caught and the step is skipped silently.
   ========================================================================= */

(function (global) {
  'use strict';

  const MAX = 500;   // a longer text in the address is cut (no source accepts more)

  /** "?q=yaz%C4%B1l%C4%B1m&x=1"  →  "yazılım"  ("" when there is no q) */
  function readQuery(search) {
    try {
      const q = new URLSearchParams(search || '').get('q');
      return q ? q.trim().slice(0, MAX) : '';
    } catch (e) { return ''; }
  }

  /**
   * Phase 3b: a search narrowed to one meaning also keeps the original search
   * and the meaning:  ?q=apple+meyve&from=apple&sense=meyve&sid=Q89 (Phase 3b-2: sid = its Wikidata id)
   * "?..." → { from, name }, or null when it is an ordinary search.
   */
  function readSense(search) {
    try {
      const p = new URLSearchParams(search || '');
      const from = (p.get('from') || '').trim().slice(0, MAX), name = (p.get('sense') || '').trim().slice(0, 100);
      const id = /^Q\d{1,12}$/.test(p.get('sid') || '') ? p.get('sid') : '';   // Phase 3b-2: the meaning's Wikidata id
      return from && name && p.get('q') ? (id ? { from, name, id } : { from, name }) : null;
    } catch (e) { return null; }
  }

  // Phase 5a / 5b: the tabs that are written into the address ('all' is the default: no tab)
  const TABS = ['images', 'videos'];

  /** The tab in the address: "?q=moon&tab=images" → 'images', "&tab=videos" → 'videos', otherwise 'all' */
  function readTab(search) {
    try { const t = new URLSearchParams(search || '').get('tab'); return TABS.includes(t) ? t : 'all'; } catch (e) { return 'all'; }
  }

  /** The same address with &tab=images / &tab=videos (or without tab for 'all'). null when it cannot be read. */
  function withTab(href, tab) {
    try {
      const u = new URL(href);
      if (TABS.includes(tab)) u.searchParams.set('tab', tab); else u.searchParams.delete('tab');
      return u.toString();
    } catch (e) { return null; }
  }

  /**
   * The same address with ?q set to the query (or removed when the query is empty; the tab goes with it).
   * sense ({ from, name, id }) adds &from=…&sense=…&sid=…; without it they are removed.
   * Other parameters and the #hash stay. null when the address cannot be read.
   */
  function withQuery(href, q, sense) {
    try {
      const u = new URL(href);
      q = String(q || '').trim();
      if (q) u.searchParams.set('q', q.slice(0, MAX)); else { u.searchParams.delete('q'); u.searchParams.delete('tab'); }
      if (q && sense && sense.from && sense.name) {
        u.searchParams.set('from', String(sense.from).slice(0, MAX));
        u.searchParams.set('sense', String(sense.name).slice(0, 100));
        if (/^Q\d{1,12}$/.test(sense.id || '')) u.searchParams.set('sid', sense.id); else u.searchParams.delete('sid');
      } else { u.searchParams.delete('from'); u.searchParams.delete('sense'); u.searchParams.delete('sid'); }
      return u.toString();
    } catch (e) { return null; }
  }

  /** The address to share: the page itself + ?q=... (and the meaning; Phase 5a/5b: &tab=images / videos), without other parameters or #hash */
  function shareUrl(href, q, sense, tab) {
    try {
      const u = new URL(href);
      u.search = '';
      u.hash = '';
      const url = withQuery(u.toString(), q, sense);
      return url && String(q || '').trim() && TABS.includes(tab) ? withTab(url, tab) : url;
    } catch (e) { return null; }
  }

  /**
   * Writes the query into the address bar.
   *   replace: true → the current history entry is changed, no new entry
   * Returns true when the address changed. Nothing happens when the address is
   * already the same, and nothing breaks when the browser refuses (file://).
   */
  function push(q, replace, sense) {
    try {
      const url = withQuery(global.location.href, q, sense);
      if (!url || url === global.location.href) return false;
      global.history[replace ? 'replaceState' : 'pushState']({ q: String(q || '').trim() }, '', url);
      return true;
    } catch (e) { return false; }
  }

  /** Phase 5a: writes the tab into the address (a new history entry, so "back" returns to the other tab) */
  function pushTab(tab) {
    try {
      const url = withTab(global.location.href, tab);
      if (!url || url === global.location.href) return false;
      global.history.pushState({ tab }, '', url);
      return true;
    } catch (e) { return false; }
  }

  /** Copies text to the clipboard. Returns a Promise of true / false (never throws). */
  async function copyText(text) {
    try {
      if (global.navigator.clipboard && global.isSecureContext) {
        await global.navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) { /* try the old way below */ }
    try {
      const doc = global.document;
      const ta = doc.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
      doc.body.appendChild(ta);
      ta.select();
      const ok = doc.execCommand('copy');
      ta.remove();
      return !!ok;
    } catch (e) { return false; }
  }

  const api = { readQuery, readSense, readTab, withQuery, withTab, shareUrl, push, pushTab, copyText, MAX };
  global.Share = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
