/* =========================================================================
   cache.js — Short memory of the sources' answers
   -------------------------------------------------------------------------
   One entry per source and simplified query:  key = "github|turing machine"
   (the query as analyzeQuery() simplifies it: lower case, Turkish letters
   folded, single spaces).

   - Only successful answers are saved; a source that failed is always asked again.
   - An entry is valid for 10 minutes; at most 30 entries (the oldest goes first).
   - Kept in memory and in sessionStorage (so a reload of the tab keeps it; a new
     tab starts empty). Without sessionStorage it silently uses memory only.
   - What is saved is the source's own answer (results before scoring). The score
     is calculated again with the same function, so a cached result gets exactly
     the score it would get from the network.

   create() takes the storage and the clock as parameters, so tests/index.html
   can check everything with a fake storage and a fake clock.
   ========================================================================= */

(function (global) {
  'use strict';

  const TTL_MS = 10 * 60 * 1000;
  const MAX = 30;
  const STORAGE_KEY = 'al.cache';

  const key = (sourceId, query) => `${sourceId}|${query}`;

  /**
   * create({ storage, now, ttl, max, storageKey }) → { get, set, clear, size, keys }
   *   storage : something like sessionStorage (getItem / setItem / removeItem) or null
   *   now     : () => milliseconds (default Date.now)
   */
  function create(opts) {
    const o = opts || {};
    const storage = o.storage || null;
    const now = o.now || (() => Date.now());
    const ttl = o.ttl || TTL_MS;
    const max = o.max || MAX;
    const skey = o.storageKey || STORAGE_KEY;
    let list = [];          // [{ k, t, v }], oldest first

    // Read what an earlier page load of this tab saved (broken data is ignored)
    try {
      const raw = storage && storage.getItem(skey);
      const saved = raw ? JSON.parse(raw) : [];
      if (Array.isArray(saved)) list = saved.filter((e) => e && typeof e.k === 'string' && typeof e.t === 'number' && e.v);
    } catch (e) { list = []; }

    const fresh = (e) => now() - e.t < ttl && now() >= e.t;
    function save() {
      if (!storage) return;
      try { storage.setItem(skey, JSON.stringify(list)); } catch (e) { /* full or blocked: memory only */ }
    }
    function prune() {
      const before = list.length;
      list = list.filter(fresh);
      return list.length !== before;
    }
    if (prune()) save();

    return {
      /** The saved answer and when it was saved: { v, t }, or null (missing or older than 10 minutes) */
      get(sourceId, query) {
        const k = key(sourceId, query);
        const e = list.find((x) => x.k === k);
        if (!e) return null;
        if (!fresh(e)) { list = list.filter((x) => x !== e); save(); return null; }
        return { v: e.v, t: e.t };
      },
      /** Saves an answer (a copy of it). The same key is replaced; above the limit the oldest is removed. */
      set(sourceId, query, value) {
        let v;
        try { v = JSON.parse(JSON.stringify(value)); } catch (e) { return false; }
        const k = key(sourceId, query);
        prune();
        list = list.filter((x) => x.k !== k);
        list.push({ k, t: now(), v });
        while (list.length > max) list.shift();
        save();
        return true;
      },
      clear() { list = []; save(); },
      size() { prune(); return list.length; },
      keys() { prune(); return list.map((e) => e.k); }
    };
  }

  /** sessionStorage if the browser allows it, otherwise null (memory only) */
  function sessionStore() {
    try {
      const s = global.sessionStorage;
      const probe = '__al_probe';
      s.setItem(probe, '1');
      s.removeItem(probe);
      return s;
    } catch (e) { return null; }
  }

  const api = { create, key, sessionStore, TTL_MS, MAX, STORAGE_KEY };
  global.SourceCache = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
