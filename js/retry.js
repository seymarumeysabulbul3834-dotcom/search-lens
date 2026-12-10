/* =========================================================================
   retry.js — "Retry" for sources that failed
   -------------------------------------------------------------------------
   Only the sources that gave an error or ran out of time are asked again;
   the sources that answered are NOT asked again. Their new answers are put
   in place of the failed ones, then everything is merged once more with the
   same deduplication and the same scores as a normal search (js/ranking.js).

   Rate limit (e.g. GitHub: about 10 searches a minute without signing in):
   after such an answer the retry waits 60 seconds; the button shows the
   seconds left.

   Every function here is pure (data in, data out), so tests/index.html can
   check them. app.js does the requests and the drawing.
   ========================================================================= */

(function (global) {
  'use strict';

  const COOLDOWN_MS = 60000;

  /** Did this source fail (error or time-out)? */
  const isFailed = (rec) => !!rec && (rec.status === 'error' || rec.status === 'timeout');

  /** Did this source answer "too many requests" (rate limit)? */
  const isRateLimited = (rec) => isFailed(rec) && !!(rec.errorInfo && rec.errorInfo.rateLimit);

  /** Seconds left until the rate-limit wait ends (0 = no wait) */
  function waitSeconds(now, until) {
    return until && now < until ? Math.ceil((until - now) / 1000) : 0;
  }

  /**
   * What can be retried now.
   *   recs : the source records of the search
   *   opts : { only: a source id or null, now, until }
   * → { ids: failed source ids, n: how many, wait: seconds to wait (0 = can retry) }
   * The wait only counts when one of the failed sources hit the rate limit.
   */
  function plan(recs, opts) {
    const o = opts || {};
    const failed = (recs || []).filter((r) => isFailed(r) && (!o.only || r.src.id === o.only));
    return { ids: failed.map((r) => r.src.id), n: failed.length, wait: failed.some(isRateLimited) ? waitSeconds(o.now, o.until) : 0 };
  }

  /** The end of the rate-limit wait after new answers: now + 60 s if one of them was rate-limited */
  function cooldownUntil(fresh, now, prev) {
    return (fresh || []).some(isRateLimited) ? now + COOLDOWN_MS : prev || 0;
  }

  /** The old records, with each retried source replaced by its new record (order kept) */
  function mergeRecs(oldRecs, fresh) {
    const byId = new Map((fresh || []).map((r) => [r.src.id, r]));
    return (oldRecs || []).map((r) => byId.get(r.src.id) || r);
  }

  /**
   * Everything the result page needs, from the source records. These are the same
   * steps as in a normal search (app.js, search()): merge → deduplicate → sort by
   * score → count the relevant ones; the fastest and slowest of the sources that answered.
   *   R: window.Ranking
   */
  function combine(recs, R) {
    const all = recs.flatMap((r) => r.items || []);
    const { items: unique, removed } = R.dedupe(all);
    unique.sort((a, b) => b.score - a.score || (b.raw || 0) - (a.raw || 0) || a.rank - b.rank);   // same order as Stream.compare
    const relevant = unique.filter((x) => x.score >= R.RELEVANT_THRESHOLD).length;
    const okRecs = recs.filter((r) => r.status === 'ok');
    // Phase 2d: answers from the cache did not use the network, so they are left out of
    // the network times (sum of durations → parallel speed-up, fastest / slowest source)
    const netRecs = recs.filter((r) => !r.cached);
    const netOk = okRecs.filter((r) => !r.cached);
    const sumDur = netRecs.reduce((a, r) => a + (r.end - r.start), 0);
    const fastest = netOk.slice().sort((a, b) => (a.end - a.start) - (b.end - b.start))[0];
    const slowest = netOk.slice().sort((a, b) => (b.end - b.start) - (a.end - a.start))[0];
    return { raw: all.length, unique, removed, relevant, sumDur, fastest, slowest, okCount: okRecs.length };
  }

  const api = { isFailed, isRateLimited, waitSeconds, plan, cooldownUntil, mergeRecs, combine, COOLDOWN_MS };
  global.Retry = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
