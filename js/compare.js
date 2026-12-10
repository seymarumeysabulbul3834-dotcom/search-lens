/* =========================================================================
   compare.js — two searches side by side (Phase 4b)
   -------------------------------------------------------------------------
   When a search has finished, app.js keeps a small record of it (a
   "snapshot") in localStorage "al.snapshots" (at most 20, newest first):
     { id, query, lang, scoring, sense, time, total, unique, relevant,
       estPrecision, realPrecision, ms, fromCache,
       perSource: [{ id, count, ms, ok }],
       top: the first 10 results [{ url (normalised), title, score, sourceId }] }
   The same query + language + scoring (+ meaning) searched again replaces
   its old record. "al.history" is not changed.

   Two records are compared from what is saved only: no request is made and
   nothing of the search on the screen changes.

   Pure functions (no page): add, overlap (shared results, Jaccard), better
   (which value is better), pair, previousOf, and tableHtml (the view, with
   the texts and number formats passed in).
   ========================================================================= */

(function (global) {
  'use strict';

  const MAX = 20;
  const TOP = 10;
  const STORE_KEY = 'al.snapshots';

  /** Same search = same query + language + scoring (+ the chosen meaning, if any) */
  function keyOf(s) {
    return [String(s.query || '').trim().toLowerCase(), s.lang, s.scoring, s.sense && s.sense.id ? s.sense.id : ''].join('|');
  }

  /** New list: the snapshot first; an older one of the same search is replaced; at most max records */
  function add(list, snap, max = MAX) {
    const k = keyOf(snap);
    return [snap].concat((list || []).filter((s) => s.id !== snap.id && keyOf(s) !== k)).slice(0, max);
  }

  /** Replaces the record with the same id in place (an update of the same search: 👍 / 👎, retry) */
  function update(list, snap) {
    return (list || []).map((s) => (s.id === snap.id ? snap : s));
  }

  /**
   * Shared results of two top-10 lists, matched by normalised address.
   * → { common: [{ url, title, rankA, rankB }], onlyA, onlyB, union, jaccard (0–1, null if both are empty) }
   */
  function overlap(topA, topB, norm = (u) => u) {
    const a = (topA || []).slice(0, TOP), b = (topB || []).slice(0, TOP);
    const posB = new Map();
    b.forEach((x, i) => { const k = norm(x.url); if (!posB.has(k)) posB.set(k, i); });
    const seenA = new Set();
    const common = [];
    a.forEach((x, i) => {
      const k = norm(x.url);
      if (seenA.has(k)) return;
      seenA.add(k);
      if (posB.has(k)) common.push({ url: k, title: x.title, rankA: i + 1, rankB: posB.get(k) + 1 });
    });
    const sizeA = seenA.size, sizeB = posB.size;
    const union = sizeA + sizeB - common.length;
    return { common, onlyA: sizeA - common.length, onlyB: sizeB - common.length, union, jaccard: union ? common.length / union : null };
  }

  /** Which value is better: 'a', 'b' or null (equal, or one is missing). dir: 'high' or 'low' */
  function better(a, b, dir = 'high') {
    if (a == null || b == null || isNaN(a) || isNaN(b) || a === b) return null;
    return (dir === 'low' ? a < b : a > b) ? 'a' : 'b';
  }

  /** The two chosen records, the older one as A */
  function pair(list, ids) {
    const two = (ids || []).map((id) => (list || []).find((s) => s.id === id)).filter(Boolean);
    if (two.length !== 2) return null;
    return two.sort((x, y) => String(x.time).localeCompare(String(y.time)));
  }

  /** The most recent record of a different search than the one with this id (for "Compare with the previous search") */
  function previousOf(list, id) {
    const cur = (list || []).find((s) => s.id === id);
    if (!cur) return null;
    const k = keyOf(cur);
    return (list || []).filter((s) => s.id !== id && keyOf(s) !== k)
      .sort((x, y) => String(y.time).localeCompare(String(x.time)))[0] || null;
  }

  function load(storage) {
    try { const v = JSON.parse(storage.getItem(STORE_KEY)); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function save(storage, list) {
    try { storage.setItem(STORE_KEY, JSON.stringify(list)); } catch (e) { /* storage full or unavailable */ }
  }

  /**
   * The comparison view (HTML). f: { t, esc, num, pct, ms, clock(date, lang), langName(code),
   *   scoringName(m), srcName(id), srcIds (order of the sources), th (the "relevant" threshold), norm }
   */
  function tableHtml(A, B, f) {
    const { t, esc } = f;
    const label = (s) => (s.sense && s.sense.name ? `${s.query} · ${s.sense.name}` : s.query);
    const mark = (side, which) => (side === which ? ` <span class="cmp-up" aria-hidden="true">▲</span><span class="sr-only"> (${esc(t('compare.better'))})</span>` : '');
    const cell = (text, side, which) => `<td class="cmp-v">${side === which ? `<b>${text}</b>` : text}${mark(side, which)}</td>`;
    const unfair = !!(A.fromCache || B.fromCache);

    const rows = [
      ['compare.row.total', A.total, B.total, f.num, 'high'],
      ['compare.row.unique', A.unique, B.unique, f.num, 'high'],
      ['compare.row.relevant', A.relevant, B.relevant, f.num, 'high'],
      ['compare.row.est', A.estPrecision, B.estPrecision, f.pct, 'high'],
      ['compare.row.real', A.realPrecision, B.realPrecision, f.pct, 'high']
    ].map(([key, a, b, fmt, dir]) => {
      const w = better(a, b, dir);
      const show = (v) => (v == null ? '—' : esc(fmt(v)));
      return `<tr><th scope="row">${esc(t(key, { th: f.th }))}</th>${cell(show(a), 'a', w)}${cell(show(b), 'b', w)}</tr>`;
    });
    const wt = unfair ? null : better(A.ms, B.ms, 'low');
    const timeOf = (s) => esc(f.ms(s.ms)) + (s.fromCache ? `<small class="cmp-note">${esc(t('compare.fromCache'))}</small>` : '');
    rows.push(`<tr><th scope="row">${esc(t('compare.row.time'))}</th>${cell(timeOf(A), 'a', wt)}${cell(timeOf(B), 'b', wt)}</tr>`);
    rows.push(`<tr><th scope="row">${esc(t('compare.row.scoring'))}</th><td class="cmp-v">${esc(f.scoringName(A.scoring))}</td><td class="cmp-v">${esc(f.scoringName(B.scoring))}</td></tr>`);
    rows.push(`<tr><th scope="row">${esc(t('compare.row.lang'))}</th><td class="cmp-v">${esc(f.langName(A.lang))}</td><td class="cmp-v">${esc(f.langName(B.lang))}</td></tr>`);

    // Results per source: A / B with two small bars (the numbers are always written too)
    const count = (s, id) => { const p = (s.perSource || []).find((x) => x.id === id); return p && p.ok ? p.count : null; };   // a failed source: "—"
    const ids = (f.srcIds || []).filter((id) => (A.perSource || []).some((x) => x.id === id) || (B.perSource || []).some((x) => x.id === id));
    const top = Math.max(1, ...ids.map((id) => Math.max(count(A, id) || 0, count(B, id) || 0)));
    const bar = (side, v) => `<span class="cmp-bar-row"><span class="cmp-side">${side}</span><span class="cmp-track"><span class="cmp-bar ${side.toLowerCase()}" style="width:${v ? Math.max(2, (v / top) * 100) : 0}%"></span></span><b class="cmp-n">${v == null ? '—' : esc(f.num(v))}</b></span>`;
    const per = ids.map((id) => {
      const a = count(A, id), b = count(B, id);
      return `<li class="cmp-src-row" aria-label="${esc(t('compare.srcRow', { name: f.srcName(id), a: a == null ? '—' : f.num(a), b: b == null ? '—' : f.num(b) }))}">
        <span class="cmp-src-name">${esc(f.srcName(id))}</span>${bar('A', a)}${bar('B', b)}</li>`;
    }).join('');

    // Shared results among the first 10
    const o = overlap(A.top, B.top, f.norm);
    const common = o.common.length
      ? `<ol class="cmp-common">${o.common.map((c) => `<li><span class="cmp-c-title">${esc(c.title)}</span> <span class="cmp-rank">${esc(t('compare.rank', { a: c.rankA, b: c.rankB }))}</span></li>`).join('')}</ol>`
      : `<p class="muted small">${esc(t('compare.noCommon'))}</p>`;
    const meta = (side, s) => `<li><b>${side}</b> “${esc(label(s))}” · ${esc(f.clock(new Date(s.time), s.lang))}</li>`;

    return `<div class="cmp-head">
        <h3 class="cmp-title" id="cmpTitle" tabindex="-1">${esc(t('compare.title', { a: label(A), b: label(B) }))}</h3>
        <button type="button" class="link-btn quiet cmp-close" id="cmpClose">${esc(t('compare.close'))}</button>
      </div>
      <ul class="cmp-meta">${meta('A', A)}${meta('B', B)}</ul>
      <table class="cmp-table"><caption class="sr-only">${esc(t('compare.caption'))}</caption>
        <thead><tr><th scope="col"><span class="sr-only">${esc(t('compare.metric'))}</span></th><th scope="col" class="cmp-v">A</th><th scope="col" class="cmp-v">B</th></tr></thead>
        <tbody>${rows.join('')}</tbody></table>
      ${unfair ? `<p class="cmp-warn">${esc(t('compare.unfair'))}</p>` : ''}
      <h4 class="cmp-sub">${esc(t('compare.perSource'))}</h4>
      <ul class="cmp-src">${per}</ul>
      <h4 class="cmp-sub">${esc(t('compare.common'))}</h4>
      <p class="cmp-counts">${esc(t('compare.counts', { c: o.common.length, a: o.onlyA, b: o.onlyB }))}</p>
      <p class="cmp-jac"><b>${esc(t('compare.jaccard', { p: o.jaccard == null ? '—' : f.pct(o.jaccard) }))}</b> <span class="cmp-jac-note">${esc(t('compare.jaccardNote'))}</span></p>
      ${common}`;
  }

  global.Compare = { MAX, TOP, STORE_KEY, keyOf, add, update, overlap, better, pair, previousOf, load, save, tableHtml };
})(typeof window !== 'undefined' ? window : globalThis);
