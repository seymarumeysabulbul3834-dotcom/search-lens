/* =========================================================================
   judge.js — 👍 / 👎: the user's own judgement of the results (Phase 3a)
   -------------------------------------------------------------------------
   The relevance score is a guess from text matching. Here the user marks a
   result as relevant (+1) or not relevant (-1), and two things are measured:

   1) Real precision = 👍 / (👍 + 👎) among the marked results.
   2) How well the scoring guessed: the score's guess ("score ≥ 50 →
      relevant") against the user's decision, as a 2 × 2 table:

                           user: relevant     user: not relevant
        guess: relevant    true positive      false positive
        guess: not         false negative     true negative

      agreement = (true positives + true negatives) / marked results.
      Done for both methods (classic and BM25), whichever one is selected.

   Marks are kept per simplified query + simplified result address, with the
   result's two scores (refreshed when the same search is made again), so
   the totals over every marked search need no new search. They never change
   a score or the order of the results.

   Storage: localStorage "al.judgments" =
     { [query]: { q: what was typed, t: last change (ms), items: { [url]: { v, c, b, title } } } }
     v: 1 relevant, -1 not relevant · c: classic score · b: BM25 score

   Pure functions (the store goes in, a new store comes out); tests/index.html checks them.
   ========================================================================= */
(function (global) {
  'use strict';

  const KEY = 'al.judgments';
  const MAX_QUERIES = 200;          // oldest marked searches are dropped above this
  const THRESHOLD = 50;             // same "relevant" line as the score (Ranking.RELEVANT_THRESHOLD)

  const isNum = (x) => typeof x === 'number' && isFinite(x);

  /** Keeps only well-formed entries (storage may hold anything) */
  function clean(raw) {
    const out = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    Object.keys(raw).forEach((q) => {
      const e = raw[q];
      if (!q || !e || typeof e !== 'object' || !e.items || typeof e.items !== 'object') return;
      const items = {};
      Object.keys(e.items).forEach((u) => {
        const it = e.items[u];
        if (u && it && (it.v === 1 || it.v === -1)) {
          items[u] = { v: it.v, c: isNum(it.c) ? it.c : null, b: isNum(it.b) ? it.b : null, title: String(it.title || '') };
        }
      });
      if (Object.keys(items).length) out[q] = { q: String(e.q || q), t: isNum(e.t) ? e.t : 0, items };
    });
    return out;
  }

  function load(storage) {
    try { return clean(JSON.parse(storage.getItem(KEY) || '{}')); } catch (e) { return {}; }
  }
  function save(storage, s) {
    try { storage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; }
  }

  /** The mark of one result: 1, -1 or 0 (none) */
  function get(s, query, url) {
    const e = s[query];
    return e && e.items[url] ? e.items[url].v : 0;
  }

  /**
   * Sets a mark; the same mark again takes it away.
   *   r: { query, raw, url, vote: 1 | -1, classic, bm25, title, now }
   * Returns a new store (the old one is not changed).
   */
  function toggle(s, r) {
    const next = JSON.parse(JSON.stringify(s || {}));
    const e = next[r.query] || { q: r.raw || r.query, t: 0, items: {} };
    const prev = e.items[r.url];
    if (prev && prev.v === r.vote) delete e.items[r.url];
    else e.items[r.url] = { v: r.vote, c: isNum(r.classic) ? r.classic : null, b: isNum(r.bm25) ? r.bm25 : null, title: String(r.title || '') };
    e.t = isNum(r.now) ? r.now : Date.now();
    if (r.raw) e.q = r.raw;
    if (Object.keys(e.items).length) next[r.query] = e;
    else delete next[r.query];
    // Above the limit: drop the searches changed longest ago
    const keys = Object.keys(next);
    if (keys.length > MAX_QUERIES) {
      keys.sort((a, b) => next[a].t - next[b].t).slice(0, keys.length - MAX_QUERIES).forEach((k) => delete next[k]);
    }
    return next;
  }

  /**
   * The same search again: the marked results that came back get today's scores.
   *   results: [{ url, classic, bm25 }]   (url already simplified)
   * Returns a new store, or the same one when nothing changed.
   */
  function refresh(s, query, results) {
    const e = s[query];
    if (!e) return s;
    let changed = false;
    const next = JSON.parse(JSON.stringify(s));
    (results || []).forEach((r) => {
      const it = next[query].items[r.url];
      if (!it) return;
      const c = isNum(r.classic) ? r.classic : it.c, b = isNum(r.bm25) ? r.bm25 : it.b;
      if (c !== it.c || b !== it.b) { it.c = c; it.b = b; changed = true; }
    });
    return changed ? next : s;
  }

  /** Marked results of one search, or of all of them: [{ v, c, b }] */
  const marksOf = (s, query) => (s[query] ? Object.values(s[query].items) : []);
  const allMarks = (s) => Object.keys(s).reduce((a, q) => a.concat(marksOf(s, q)), []);

  /** Real precision: { up, down, n, value } (value null when nothing is marked) */
  function precision(marks) {
    const up = marks.filter((m) => m.v === 1).length;
    const down = marks.filter((m) => m.v === -1).length;
    const n = up + down;
    return { up, down, n, value: n ? up / n : null };
  }

  /**
   * The score's guess against the user's decision, for one method.
   *   field: 'c' (classic) or 'b' (BM25). Results without that score are left out.
   * Returns { tp, fp, fn, tn, n, agree } (agree null when n is 0).
   */
  function confusion(marks, field, threshold = THRESHOLD) {
    const out = { tp: 0, fp: 0, fn: 0, tn: 0, n: 0, agree: null };
    marks.forEach((m) => {
      const sc = m[field];
      if (!isNum(sc)) return;
      const guess = sc >= threshold, user = m.v === 1;
      if (guess && user) out.tp++;
      else if (guess && !user) out.fp++;
      else if (!guess && user) out.fn++;
      else out.tn++;
    });
    out.n = out.tp + out.fp + out.fn + out.tn;
    out.agree = out.n ? (out.tp + out.tn) / out.n : null;
    return out;
  }

  /** Everything for a list of marks: { precision, classic, bm25 } */
  function summary(marks) {
    return { precision: precision(marks), classic: confusion(marks, 'c'), bm25: confusion(marks, 'b') };
  }

  /** Marked searches, last changed first: [{ query, q, t, ...summary }] */
  function list(s) {
    return Object.keys(s)
      .map((query) => Object.assign({ query, q: s[query].q, t: s[query].t }, summary(marksOf(s, query))))
      .sort((a, b) => b.t - a.t);
  }

  const api = { KEY, MAX_QUERIES, THRESHOLD, clean, load, save, get, toggle, refresh, marksOf, allMarks, precision, confusion, summary, list };
  global.Judge = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
