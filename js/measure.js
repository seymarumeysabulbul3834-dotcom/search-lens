/* =========================================================================
   measure.js — measurement lab: the same search 5 times (Phase 4a)
   -------------------------------------------------------------------------
   "Measure 5×" asks the sources of the search on the screen again, 5 rounds,
   and shows how fast each source is with statistics (js/stats.js).

   Rules:
     - every round: all sources in parallel, with each source's own buildUrl
       and parse (js/sources.js), the same as a search
     - the cache (SourceCache) is not used at all: nothing is read, nothing is
       written (and the browser's HTTP cache is skipped: cache "no-store")
     - time per source with performance.now(): request sent → whole answer read
     - 2 s pause between rounds (API limits, GitHub above all)
     - 429, or 403 that says "rate limit", counts as "limit reached": it is
       counted on its own and left out of the speed figures (so are errors)
     - nothing on the page changes: results, scores, 👍 / 👎, the address
     - "Stop": the request in flight is cancelled; the finished rounds are kept

   The raw data of the last measurement is kept for a later CSV export
   (sessionStorage "al.measure"):
     { query, lang, scoring, startedAt, rounds: [{ round, source, ms, ok, count, status }] }
     status: "ok" | "limit" | "error" | "timeout"

   Everything here works without the page: fetch, the clock and the pause are
   passed in, so the unit tests can use fake ones. app.js wires it up.
   ========================================================================= */

(function (global) {
  'use strict';

  const ROUNDS = 5;
  const GAP_MS = 2000;
  const STORE_KEY = 'al.measure';

  /** 429, or 403 whose answer says "rate limit" (or whose remaining quota is 0) */
  function isRateLimit(http, text, remaining) {
    if (http === 429) return true;
    if (http !== 403) return false;
    return /rate.?limit/i.test(String(text || '')) || String(remaining) === '0';
  }

  /**
   * One request to one source → { source, ms, ok, count, status }
   * o: { fetch, now, timeoutMs, signal (stop), ctx }
   */
  async function measureSource(src, raw, o) {
    const ctrl = new AbortController();
    const stop = () => ctrl.abort();
    if (o.signal) { if (o.signal.aborted) stop(); else o.signal.addEventListener('abort', stop); }
    const timer = setTimeout(stop, o.timeoutMs || 8000);
    const t1 = o.now();
    const out = { source: src.id, ms: null, ok: false, count: 0, status: 'error' };
    try {
      const res = await o.fetch(src.buildUrl(raw, o.ctx || {}), { signal: ctrl.signal, cache: 'no-store' });
      const text = await res.text();
      out.ms = o.now() - t1;
      if (!res.ok) {
        const remaining = res.headers && res.headers.get ? res.headers.get('x-ratelimit-remaining') : null;
        out.status = isRateLimit(res.status, text, remaining) ? 'limit' : 'error';
        return out;
      }
      const parsed = src.parse(JSON.parse(text));
      out.count = (parsed.items || []).filter((it) => it.title && it.url).length;
      out.ok = true;
      out.status = 'ok';
    } catch (e) {
      out.ms = o.now() - t1;
      out.status = e && e.name === 'AbortError' && !(o.signal && o.signal.aborted) ? 'timeout' : 'error';
    } finally {
      clearTimeout(timer);
      if (o.signal) o.signal.removeEventListener('abort', stop);
    }
    return out;
  }

  /**
   * Runs the rounds. o: {
   *   jobs: [{ src, raw }]   the sources and the query each one was asked
   *   rounds, gapMs, timeoutMs, ctx
   *   fetch, now, sleep(ms, signal) → promise
   *   signal       AbortSignal: "Stop"
   *   onRound(i, rounds)     a round starts (1-based)
   * } → { rounds: [records], done: finished rounds, stopped }
   * A round that was stopped half-way is left out.
   */
  async function run(o) {
    const n = o.rounds || ROUNDS;
    const gap = o.gapMs == null ? GAP_MS : o.gapMs;
    const all = [];
    let done = 0;
    for (let i = 1; i <= n; i++) {
      if (o.signal && o.signal.aborted) break;
      if (o.onRound) o.onRound(i, n);
      const recs = await Promise.all(o.jobs.map((j) => measureSource(j.src, j.raw, o)));
      if (o.signal && o.signal.aborted) break;
      recs.forEach((r) => all.push(Object.assign({ round: i }, r)));
      done = i;
      if (i < n) {
        await o.sleep(gap, o.signal);
        if (o.signal && o.signal.aborted) break;
      }
    }
    return { rounds: all, done, stopped: done < n };
  }

  /** The sleep used on the page: resolves after ms, or at once when stopped */
  function sleep(ms, signal) {
    return new Promise((resolve) => {
      const id = setTimeout(resolve, ms);
      if (signal) signal.addEventListener('abort', () => { clearTimeout(id); resolve(); });
    });
  }

  /**
   * Raw records → one row per source (in the order given):
   *   { id, stats (only "ok" times), ok, total, limit, errors }
   * fastestId: the source with the lowest average (null if none has a time)
   */
  function summarize(rounds, ids) {
    const S = global.Stats;
    const order = ids && ids.length ? ids : [...new Set((rounds || []).map((r) => r.source))];
    const rows = order.map((id) => {
      const mine = (rounds || []).filter((r) => r.source === id);
      const ok = mine.filter((r) => r.status === 'ok');
      return {
        id,
        stats: S.summary(ok.map((r) => r.ms)),
        ok: ok.length,
        total: mine.length,
        limit: mine.filter((r) => r.status === 'limit').length,
        errors: mine.filter((r) => r.status === 'error' || r.status === 'timeout').length
      };
    });
    let fastestId = null, best = Infinity;
    rows.forEach((r) => { if (r.stats.mean != null && r.stats.mean < best) { best = r.stats.mean; fastestId = r.id; } });
    const done = (rounds || []).reduce((m, r) => Math.max(m, r.round), 0);
    return { rows, fastestId, done };
  }

  /**
   * The results table (HTML). f: { t, esc, num, fixed, clock, name(id), more (show Median / Fastest / Slowest) }
   * data: the saved measurement { query, startedAt, rounds }
   */
  function tableHtml(data, f) {
    const { t, esc } = f;
    const sum = summarize(data.rounds);
    const dash = '—';
    const msOf = (v) => (v == null ? dash : f.num(Math.round(v)));
    const sdOf = (v) => (v == null ? dash : f.fixed(global.Stats.round(v, 1), 1));
    const success = (r) => {
      const extra = [];
      if (r.limit) extra.push(t('measure.limitN', { n: r.limit }));
      if (r.errors) extra.push(t('measure.errorN', { n: r.errors }));
      return `${r.ok}/${r.total}` + (extra.length ? `<small>${esc(extra.join(' · '))}</small>` : '');
    };
    const head = `<tr><th scope="col">${esc(t('measure.col.source'))}</th><th scope="col" class="m-num">${esc(t('measure.col.mean'))}</th>` +
      `<th scope="col" class="m-num">${esc(t('measure.col.sd'))}</th><th scope="col" class="m-num">${esc(t('measure.col.success'))}</th></tr>`;
    const body = sum.rows.map((r) => {
      const fast = r.id === sum.fastestId;
      const name = esc(f.name(r.id));
      const main = `<tr class="m-row${fast ? ' m-fast' : ''}" data-src="${esc(r.id)}">` +
        `<th scope="row">${fast ? `<b>${name}</b> <span class="m-star" aria-hidden="true">★</span><span class="sr-only"> (${esc(t('measure.fastest'))})</span>` : name}</th>` +
        `<td class="m-num m-mean">${fast ? `<b>${msOf(r.stats.mean)}</b>` : msOf(r.stats.mean)}</td>` +
        `<td class="m-num m-sd">${sdOf(r.stats.sd)}</td>` +
        `<td class="m-num m-ok">${success(r)}</td></tr>`;
      const more = `<tr class="m-more"${f.more ? '' : ' hidden'}><td colspan="4">` +
        `${esc(t('measure.col.median'))} <b>${msOf(r.stats.median)}</b> · ${esc(t('measure.col.min'))} <b>${msOf(r.stats.min)}</b> · ` +
        `${esc(t('measure.col.max'))} <b>${msOf(r.stats.max)}</b></td></tr>`;
      return main + more;
    }).join('');
    const when = data.startedAt ? new Date(data.startedAt) : null;
    const time = when ? f.clock(when) : dash;
    const meta = sum.done < ROUNDS
      ? t('measure.metaStopped', { q: data.query, time, n: sum.done, total: ROUNDS })    // “…” · 14:02 (stopped, 3/5 rounds)
      : t('measure.meta', { q: data.query, time, n: sum.done });
    return `<p class="m-meta">${esc(meta)}</p>
      <table class="m-table"><caption class="sr-only">${esc(t('measure.caption'))}</caption><thead>${head}</thead><tbody>${body}</tbody></table>
      <div class="m-foot">
        <button type="button" class="link-btn quiet m-toggle" id="measureMore" aria-expanded="${f.more ? 'true' : 'false'}">${esc(t(f.more ? 'measure.less' : 'measure.more'))}</button>
        ${sum.fastestId ? `<span class="m-legend"><span aria-hidden="true">★</span> ${esc(t('measure.fastestLegend'))}</span>` : ''}
      </div>
      <p class="m-note">${esc(t('measure.note'))}</p>`;
  }

  /** The saved last measurement (or null) */
  function load(storage) {
    try { const v = JSON.parse(storage.getItem(STORE_KEY)); return v && Array.isArray(v.rounds) ? v : null; } catch (e) { return null; }
  }
  function save(storage, data) {
    try { storage.setItem(STORE_KEY, JSON.stringify(data)); } catch (e) { /* storage full or unavailable */ }
  }

  global.Measure = { ROUNDS, GAP_MS, STORE_KEY, isRateLimit, measureSource, run, sleep, summarize, tableHtml, load, save };
})(typeof window !== 'undefined' ? window : globalThis);
