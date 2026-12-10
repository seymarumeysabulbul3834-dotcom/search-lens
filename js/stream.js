/* =========================================================================
   stream.js — Showing results as they arrive, without the list jumping
   -------------------------------------------------------------------------
   Every time a source answers, app.js merges everything that has arrived so
   far (same deduplication and scores as always) and asks place() where each
   result should go on the screen:

     - results already on the screen keep their order;
     - a new result goes to its place by score, among the results on screen;
     - but never above the "protected" part: the results the reader has
       already seen (on screen or above it) or is using (focus, open score).

   The full sort by score is done when the search ends, and only if it will
   not move what the reader is looking at (app.js decides that).

   Pure functions: tests/index.html checks them.
   ========================================================================= */

(function (global) {
  'use strict';

  /**
   * Same order as the normal search: higher score first, then the source's own rank.
   * Phase 2e: with BM25, results with the same score (e.g. several at 100) are ordered by
   * their raw BM25 value first. Classic results have no raw value, so their order is as before.
   */
  const compare = (a, b) => b.score - a.score || (b.raw || 0) - (a.raw || 0) || a.rank - b.rank;

  /**
   * place(prevKeys, items, protect, keyOf) → items in screen order
   *   prevKeys : keys of the results on the screen now, in screen order
   *   items    : all results now (deduplicated, sorted best first)
   *   protect  : how many results at the top must not move (0 = none)
   *   keyOf    : result → key (the same key the deduplication uses)
   */
  function place(prevKeys, items, protect, keyOf) {
    const byKey = new Map(items.map((x) => [keyOf(x), x]));
    const out = (prevKeys || []).filter((k) => byKey.has(k)).map((k) => byKey.get(k));
    const shown = new Set(out.map(keyOf));
    const p = Math.min(Math.max(0, Math.floor(protect) || 0), out.length);
    items.forEach((x) => {
      if (shown.has(keyOf(x))) return;
      let i = out.findIndex((e, idx) => idx >= p && compare(x, e) < 0);
      if (i < 0) i = out.length;
      out.splice(i, 0, x);
    });
    return out;
  }

  /** Are the two lists in the same order (by key)? */
  function sameOrder(a, b, keyOf) {
    return a.length === b.length && a.every((x, i) => keyOf(x) === keyOf(b[i]));
  }

  /** How many sources are still being waited for */
  function waiting(active, done) {
    return active.filter((s) => !done[s.id]).length;
  }

  const api = { compare, place, sameOrder, waiting };
  global.Stream = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
