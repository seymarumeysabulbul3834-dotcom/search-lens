/* =========================================================================
   stats.js — simple statistics for the measurement lab (Phase 4a)
   -------------------------------------------------------------------------
   Pure functions (no page, no DOM), so they can be unit-tested:
     mean([..])     average
     sd([..])       sample standard deviation (divides by n − 1)
     median([..])   middle value (average of the two middle values when n is even)
     min / max
     summary([..])  all of them at once: { n, mean, sd, median, min, max }
     round(v, d)    rounds to d decimals without the 2.345 → 2.34 surprise

   Edge cases: no values → every figure is null (shown as "—");
   one value → sd is null (a spread needs at least two values).
   Values that are not finite numbers (null, NaN, "x") are ignored.
   ========================================================================= */

(function (global) {
  'use strict';

  const clean = (xs) => (Array.isArray(xs) ? xs.filter((x) => typeof x === 'number' && isFinite(x)) : []);

  function mean(xs) {
    const v = clean(xs);
    if (!v.length) return null;
    return v.reduce((a, b) => a + b, 0) / v.length;
  }

  /** Sample standard deviation: sqrt( Σ (x − mean)² / (n − 1) ) */
  function sd(xs) {
    const v = clean(xs);
    if (v.length < 2) return null;
    const m = mean(v);
    return Math.sqrt(v.reduce((a, x) => a + (x - m) * (x - m), 0) / (v.length - 1));
  }

  function median(xs) {
    const v = clean(xs).sort((a, b) => a - b);
    if (!v.length) return null;
    const mid = Math.floor(v.length / 2);
    return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
  }

  const min = (xs) => { const v = clean(xs); return v.length ? Math.min.apply(null, v) : null; };
  const max = (xs) => { const v = clean(xs); return v.length ? Math.max.apply(null, v) : null; };

  function summary(xs) {
    return { n: clean(xs).length, mean: mean(xs), sd: sd(xs), median: median(xs), min: min(xs), max: max(xs) };
  }

  /** round(2.345, 2) → 2.35 (decimal shift by text, not by multiplying); null stays null */
  function round(v, digits = 0) {
    if (v == null || !isFinite(v)) return null;
    const p = Math.pow(10, digits);
    const r = /e/i.test(String(v)) ? Math.round(v * p) / p   // very small / large numbers are already in e-notation
      : Number(Math.round(Number(v + 'e' + digits)) + 'e-' + digits);
    return Object.is(r, -0) ? 0 : r;
  }

  global.Stats = { mean, sd, median, min, max, summary, round };
})(typeof window !== 'undefined' ? window : globalThis);
