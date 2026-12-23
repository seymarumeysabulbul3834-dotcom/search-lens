/* =========================================================================
   app.js — The brain of the application
   -------------------------------------------------------------------------
   Flow:
     Enter → analyzeQuery → parallel fetch to every source → measure each
           → score results → deduplicate → sort → draw on screen
   Every step is written to the "System Log".

   The page has two states (a class on <body>):
     is-home    → Google-style centered logo and search box
     is-results → search bar on top, results in the middle, details on the sides
   ========================================================================= */

(function () {
  'use strict';

  const { SOURCES } = window.Sources;
  const R = window.Ranking;

  // ---------- Small helpers ----------
  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ms = (v) => (v == null || isNaN(v) ? '—' : v < 10 ? `${v.toFixed(2)} ms` : v < 1000 ? `${v.toFixed(0)} ms` : `${(v / 1000).toFixed(2)} s`);
  const kb = (b) => (b == null ? '—' : b < 1024 ? `${b} B` : `${(b / 1024).toFixed(1)} KB`);
  const num = (n) => (n == null ? '—' : Number(n).toLocaleString('en-US'));
  const pct = (x) => (x == null || isNaN(x) ? '—' : `${Math.round(x * 100)}%`);

  // Inline SVG icons (no emoji as icons)
  const ICON = {
    check: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    x: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    clock: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    alert: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>',
    chev: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>'
  };

  // localStorage wrapper: storage may be disabled, so every call is guarded
  const store = {
    get(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } },
    set(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* storage unavailable */ } }
  };

  const EXAMPLES = ['Turing machine', 'operational amplifier', 'artificial intelligence', 'affine transformation', 'linux kernel', 'quantum computing', 'binary search tree'];

  // ---------- State ----------
  const state = {
    enabled: new Set(store.get('al.sources', SOURCES.map((s) => s.id))),
    history: store.get('al.history', []),
    last: null,          // all data of the most recent search
    filter: 'all',
    busy: false,
    t0: 0                // reference time for the log
  };

  // ---------- Page mode ----------
  function setMode(mode) {
    document.body.classList.toggle('is-home', mode === 'home');
    document.body.classList.toggle('is-results', mode === 'results');
    $('#report').hidden = mode !== 'results';
  }

  // ---------- System log ----------
  const logEl = $('#log');
  function log(msg, type = 'info') {
    const t = state.t0 ? `+${(performance.now() - state.t0).toFixed(1).padStart(7)}ms` : new Date().toLocaleTimeString('en-GB');
    const line = document.createElement('span');
    line.className = `ln ln-${type}`;
    line.textContent = `[${t}] ${msg}\n`;
    logEl.appendChild(line);
    logEl.scrollTop = logEl.scrollHeight;
  }

  function setStatus(text, mode) {
    const el = $('#sysStatus');
    el.className = `sys-status ${mode || ''}`;
    el.innerHTML = `<span class="dot"></span> ${esc(text)}`;
  }

  // ---------- Settings (sources + timeout) ----------
  function updateSettingsSummary() {
    const n = state.enabled.size;
    $('#settingsSummary').textContent = `${n} source${n === 1 ? '' : 's'} · ${Number($('#timeout').value) / 1000} s timeout`;
  }

  function renderSourceChips() {
    const box = $('#sourceChips');
    box.innerHTML = '';
    for (const s of SOURCES) {
      const on = state.enabled.has(s.id);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (on ? ' on' : '');
      b.title = `${s.note} — ${s.host}`;
      b.setAttribute('aria-pressed', on);
      b.innerHTML = `${on ? ICON.check.replace('class="icon"', 'class="icon check-mark"') : `<i class="sw" style="background:${s.color}"></i>`}${esc(s.name)}`;
      b.onclick = () => {
        if (state.enabled.has(s.id)) state.enabled.delete(s.id); else state.enabled.add(s.id);
        store.set('al.sources', [...state.enabled]);
        renderSourceChips();
      };
      box.appendChild(b);
    }
    updateSettingsSummary();
  }

  function renderExamples() {
    const box = $('#examples');
    box.innerHTML = '<span>Try:</span>';
    EXAMPLES.slice(0, 5).forEach((q) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = q;
      b.onclick = () => { $('#q').value = q; syncClear(); search(q); };
      box.appendChild(b);
    });
  }

  // ---------- Run and measure a single source ----------
  async function runSource(src, qa, t0, timeoutMs, onDone) {
    const url = src.buildUrl(qa.raw);
    const rec = { src, url, status: 'pending', start: performance.now() - t0 };
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    log(`GET ${src.host} → request sent`, 'req');

    try {
      const res = await fetch(url, { signal: ctrl.signal });
      rec.headersAt = performance.now() - t0;          // first byte (headers arrived)
      rec.http = res.status;

      const rl = res.headers.get('x-ratelimit-remaining');
      if (rl != null) log(`${src.host}: requests remaining = ${rl}`, 'dim');

      const text = await res.text();
      rec.bodyAt = performance.now() - t0;             // body downloaded
      rec.bytes = new Blob([text]).size;

      if (!res.ok) {
        let reason = `HTTP ${res.status}`;
        if (res.status === 403 || res.status === 429) reason += ' (rate limit hit, wait a bit and retry)';
        throw new Error(reason);
      }

      const data = JSON.parse(text);
      const parsed = src.parse(data);
      if (data && data.quota_remaining != null) log(`${src.host}: daily quota remaining = ${data.quota_remaining}`, 'dim');

      rec.items = parsed.items.filter((it) => it.title && it.url).map((it, i, arr) => {
        const sc = R.scoreResult(it, qa, i, arr.length);
        return { ...it, sourceId: src.id, sourceName: src.name, color: src.color, rank: i + 1, score: sc.score, breakdown: sc.breakdown };
      });
      rec.totalHits = parsed.totalHits;
      rec.serverMs = parsed.serverMs ?? null;
      rec.end = performance.now() - t0;
      rec.status = 'ok';
      log(`${src.host} ← ${rec.http} · ${kb(rec.bytes)} · ${rec.items.length} results · ${ms(rec.end - rec.start)}`, 'ok');
    } catch (err) {
      rec.end = performance.now() - t0;
      rec.items = [];
      if (err.name === 'AbortError') {
        rec.status = 'timeout';
        rec.error = `No response within ${timeoutMs / 1000} s`;
        log(`${src.host} ✕ timeout (${timeoutMs} ms)`, 'err');
      } else {
        rec.status = 'error';
        rec.error = err.message === 'Failed to fetch' ? 'Network/CORS error (server unreachable)' : err.message;
        log(`${src.host} ✕ ${rec.error}`, 'err');
      }
    } finally {
      clearTimeout(timer);
    }

    rec.net = readResourceTiming(url);
    onDone(rec);
    return rec;
  }

  /** The browser's own network timings (DNS, TCP, TLS). Zero if the server does not allow it. */
  function readResourceTiming(url) {
    try {
      const e = performance.getEntriesByName(url).pop();
      if (!e) return null;
      const visible = e.domainLookupEnd > 0 || e.requestStart > 0;
      if (!visible) return { hidden: true };
      return {
        hidden: false,
        dns: e.domainLookupEnd - e.domainLookupStart,
        tcp: e.connectEnd - e.connectStart,
        tls: e.secureConnectionStart > 0 ? e.connectEnd - e.secureConnectionStart : 0,
        ttfb: e.responseStart - e.requestStart,
        transfer: e.transferSize || null,
        protocol: e.nextHopProtocol || null
      };
    } catch (e) { return null; }
  }

  // ---------- Main search function ----------
  async function search(raw) {
    raw = String(raw || '').trim();
    if (!raw || state.busy) return;
    const active = SOURCES.filter((s) => state.enabled.has(s.id));
    if (!active.length) { alertInline('Select at least one source.'); $('#settings').open = true; return; }

    state.busy = true;
    setBusyButtons(true);
    $('#settings').open = false;
    const timeoutMs = Number($('#timeout').value);
    try { performance.clearResourceTimings(); performance.setResourceTimingBufferSize(500); } catch (e) {}

    const t0 = performance.now();
    state.t0 = t0;
    const stages = [];
    let mark = t0;
    const stage = (name, detail) => { const now = performance.now(); stages.push({ name, dur: now - mark, detail }); mark = now; };

    logEl.appendChild(Object.assign(document.createElement('span'), { className: 'ln ln-sep', textContent: `──────── new search: "${raw}" ────────\n` }));
    setStatus('Searching…', 'busy');
    const ticker = setInterval(() => setStatus(`Searching… ${ms(performance.now() - t0)}`, 'busy'), 50);

    // 1) Query analysis
    const qa = R.analyzeQuery(raw);
    log(`Query analysis: normalized="${qa.normalized}" · terms=[${qa.terms.join(', ')}]` + (qa.removed.length ? ` · stopwords removed=[${qa.removed.join(', ')}]` : ''));
    stage('Query analysis', `${qa.tokens.length} words → ${qa.terms.length} terms`);

    // Switch to the results page and draw the source rows as "pending"
    setMode('results');
    document.title = `${raw} – SearchLens`;
    renderPendingRows(active);
    $('#kpis').innerHTML = '';
    $('#pipeline').innerHTML = '';
    $('#filterChips').innerHTML = '';
    $('#waterfall').innerHTML = '<p class="muted small">Requests in flight…</p>';
    $('#results').innerHTML = '';
    $('#resultStats').textContent = `Searching ${active.length} sources…`;

    // 2) Parallel requests
    log(`Dispatching parallel requests to ${active.length} sources (timeout ${timeoutMs} ms)`);
    const netStart = performance.now();
    const promises = active.map((src) => runSource(src, qa, t0, timeoutMs, updateRow));
    stage('Request dispatch', `${active.length} requests started at once`);
    const recs = await Promise.all(promises);
    const netWall = performance.now() - netStart;
    stage('Waiting for responses', 'set by the slowest source');

    // 3) Merge and deduplicate
    const all = recs.flatMap((r) => r.items);
    const { items: unique, removed } = R.dedupe(all);
    log(`Merge: ${all.length} raw results → ${unique.length} unique (${removed} duplicates removed)`);
    stage('Merge + deduplicate', `${all.length} → ${unique.length}`);

    // 4) Ranking
    unique.sort((a, b) => b.score - a.score || a.rank - b.rank);
    const relevant = unique.filter((x) => x.score >= R.RELEVANT_THRESHOLD).length;
    log(`Ranking: sorted by match · ${relevant}/${unique.length} results with ≥ ${R.RELEVANT_THRESHOLD}% match`);
    stage('Match + rank', `${unique.length} results ranked`);

    // 5) Summary
    const okRecs = recs.filter((r) => r.status === 'ok');
    const sumDur = recs.reduce((a, r) => a + (r.end - r.start), 0);
    const fastest = okRecs.slice().sort((a, b) => (a.end - a.start) - (b.end - b.start))[0];
    const slowest = okRecs.slice().sort((a, b) => (b.end - b.start) - (a.end - a.start))[0];

    state.last = { qa, recs, unique, removed, relevant, netWall, sumDur, fastest, slowest, stages, okCount: okRecs.length };
    state.filter = 'all';

    // 6) Render
    renderResults();
    renderWaterfall(recs);
    renderSourceTable(recs);
    stage('Render', 'tables, chart and results');

    const total = performance.now() - t0;
    state.last.total = total;
    renderKpis();
    renderPipeline();
    renderResultStats();
    clearInterval(ticker);
    log(`Done: total ${ms(total)} · ${okRecs.length}/${recs.length} sources succeeded`, 'ok');
    setStatus(`Last search took ${ms(total)}`, 'done');

    addHistory({ time: new Date().toLocaleTimeString('en-GB'), q: raw, total, unique: unique.length, precision: unique.length ? relevant / unique.length : null, ok: `${okRecs.length}/${recs.length}` });

    state.t0 = 0;
    state.busy = false;
    setBusyButtons(false);
  }

  function setBusyButtons(busy) {
    ['#searchBtn', '#searchIconBtn', '#surpriseBtn'].forEach((s) => ($(s).disabled = busy));
  }

  function alertInline(msg) {
    log(msg, 'err');
    setStatus(msg, 'error');
  }

  // ---------- Result stats line (like "About 1,234 results (0.52 seconds)") ----------
  function renderResultStats() {
    const L = state.last;
    $('#resultStats').innerHTML =
      `<b>${num(L.unique.length)}</b> results from <b>${L.okCount} of ${L.recs.length}</b> sources ` +
      `(<span class="num">${(L.total / 1000).toFixed(2)}</span> seconds) · estimated precision <b>${pct(L.unique.length ? L.relevant / L.unique.length : null)}</b>`;
  }

  // ---------- Overview (left column) ----------
  function toneTag(tone, label) {
    if (!tone) return '';
    const ic = tone === 'good' ? ICON.check : ICON.alert;
    return `<span class="tone ${tone}">${ic}${esc(label)}</span>`;
  }

  function renderKpis() {
    const L = state.last;
    const prec = L.unique.length ? L.relevant / L.unique.length : null;
    const speedup = L.netWall > 0 ? L.sumDur / L.netWall : null;
    const precTone = prec == null ? '' : prec >= 0.6 ? 'good' : prec >= 0.3 ? 'warn' : 'bad';
    const precLabel = precTone === 'good' ? 'high' : precTone === 'warn' ? 'medium' : 'low';
    const cards = [
      { k: 'Total time', v: ms(L.total), s: `Network ${ms(L.netWall)} · other ${ms(L.total - L.netWall)}` },
      { k: 'Unique results', v: num(L.unique.length), s: `${L.removed} duplicates merged` },
      { k: 'Estimated precision', v: pct(prec), s: `${L.relevant} results with ≥ ${R.RELEVANT_THRESHOLD}% match`, tag: toneTag(precTone, precLabel) },
      { k: 'Sources succeeded', v: `${L.okCount}/${L.recs.length}`, s: L.okCount < L.recs.length ? 'Some sources did not respond' : 'All sources responded', tag: toneTag(L.okCount === L.recs.length ? 'good' : 'warn', L.okCount === L.recs.length ? 'all' : 'partial') },
      { k: 'Parallel speed-up', v: speedup ? `${speedup.toFixed(1)}×` : '—', s: `Sequentially ≈ ${ms(L.sumDur)}` },
      { k: 'Fastest source', v: L.fastest ? L.fastest.src.name : '—', s: L.fastest ? `${ms(L.fastest.end - L.fastest.start)} · slowest: ${L.slowest.src.name} (${ms(L.slowest.end - L.slowest.start)})` : '' }
    ];
    $('#kpis').innerHTML = cards.map((c) => `
      <div class="stat">
        <dt>${esc(c.k)} ${c.tag || ''}</dt>
        <dd><div class="stat-v">${esc(c.v)}</div><div class="stat-s">${esc(c.s)}</div></dd>
      </div>`).join('');
  }

  // ---------- Pipeline (left column) ----------
  function renderPipeline() {
    const st = state.last.stages;
    const max = Math.max(...st.map((s) => s.dur), 1);
    $('#pipeline').innerHTML = st.map((s, i) => `
      <li class="stage">
        <span class="stage-n">${i + 1}</span>
        <div>
          <div class="stage-name">${esc(s.name)}</div>
          <div class="stage-bar"><span style="width:${Math.max(2, (s.dur / max) * 100)}%"></span></div>
          <div class="stage-meta"><b>${ms(s.dur)}</b> · ${esc(s.detail)}</div>
        </div>
      </li>`).join('');
  }

  // ---------- Source report (right column, "Sources" tab) ----------
  function statusBadge(r) {
    if (r.status === 'pending') return '<span class="badge pending"><span class="spin"></span>pending</span>';
    if (r.status === 'ok') return `<span class="badge ok">${ICON.check}success</span>`;
    if (r.status === 'timeout') return `<span class="badge err" title="${esc(r.error)}">${ICON.clock}timeout</span>`;
    return `<span class="badge err" title="${esc(r.error)}">${ICON.x}error</span>`;
  }

  function renderPendingRows(active) {
    $('#srcBody').innerHTML = active.map((s) => `
      <li class="src-item" id="row-${s.id}">
        <div class="src-top">
          <i class="sw" style="background:${s.color}"></i>
          <span class="src-name">${esc(s.name)}<small>${esc(s.host)}</small></span>
          ${statusBadge({ status: 'pending' })}
        </div>
      </li>`).join('');
  }

  function rowHtml(r) {
    const n = r.items.length;
    const avg = n ? r.items.reduce((a, b) => a + b.score, 0) / n : null;
    const rel = n ? r.items.filter((x) => x.score >= R.RELEVANT_THRESHOLD).length / n : null;
    const dur = r.end - r.start;
    const cell = (label, value) => `<div>${label}<b>${value}</b></div>`;
    return `
      <div class="src-top">
        <i class="sw" style="background:${r.src.color}"></i>
        <span class="src-name">${esc(r.src.name)}<small>${esc(r.src.host)}</small></span>
        <span class="src-time">${ms(dur)}</span>
        ${statusBadge(r)}
      </div>
      ${r.error ? `<div class="err-text">${esc(r.error)}</div>` : ''}
      <div class="src-grid">
        ${cell('HTTP', r.http ?? '—')}
        ${cell('1st byte', r.headersAt ? ms(r.headersAt - r.start) : '—')}
        ${cell('Size', kb(r.bytes))}
        ${cell('Results', n)}
        ${cell('Matches', num(r.totalHits))}
        ${cell('Avg match', avg == null ? '—' : avg.toFixed(0) + '%')}
        ${cell('Relevant', pct(rel))}
        ${r.serverMs != null ? cell('Server', `${r.serverMs} ms`) : ''}
      </div>`;
  }

  function updateRow(r) {
    const li = document.getElementById(`row-${r.src.id}`);
    if (li) li.innerHTML = rowHtml(r);
  }

  function renderSourceTable(recs) {
    $('#srcBody').innerHTML = recs.map((r) => `<li class="src-item" id="row-${r.src.id}">${rowHtml(r)}</li>`).join('');
  }

  // ---------- Network timeline (right column, "Timeline" tab) ----------
  function renderWaterfall(recs) {
    const maxEnd = Math.max(...recs.map((r) => r.end), 1);
    const scale = (v) => (v / maxEnd) * 100;
    const ticks = 4;
    const axis = Array.from({ length: ticks + 1 }, (_, i) => `<span style="left:${(i / ticks) * 100}%">${ms((maxEnd * i) / ticks)}</span>`).join('');

    const rows = recs.map((r, idx) => {
      let segs = '';
      if (r.status === 'ok') {
        segs += `<span class="seg seg-wait" style="left:${scale(r.start)}%;width:${scale(r.headersAt - r.start)}%"></span>`;
        segs += `<span class="seg seg-dl" style="left:${scale(r.headersAt)}%;width:${scale(r.bodyAt - r.headersAt)}%"></span>`;
        segs += `<span class="seg seg-proc" style="left:${scale(r.bodyAt)}%;width:${scale(r.end - r.bodyAt)}%"></span>`;
      } else {
        segs += `<span class="seg seg-err" style="left:${scale(r.start)}%;width:${scale(r.end - r.start)}%"></span>`;
      }
      return `
        <div class="wf-row" data-idx="${idx}" tabindex="0" aria-label="${esc(r.src.name)}: ${ms(r.end - r.start)}">
          <div class="wf-label"><i class="sw" style="background:${r.src.color}"></i>${esc(r.src.name)}</div>
          <div class="wf-track">${segs}</div>
          <div class="wf-val">${ms(r.end - r.start)}</div>
        </div>`;
    }).join('');

    $('#waterfall').innerHTML = `${rows}<div class="wf-axis"><div></div><div class="wf-ticks">${axis}</div><div></div></div>`;

    const tip = $('#tooltip');
    document.querySelectorAll('.wf-row').forEach((row) => {
      const show = (ev) => {
        const r = recs[+row.dataset.idx];
        tip.innerHTML = tooltipHtml(r);
        tip.hidden = false;
        const box = row.closest('.ptab-body').getBoundingClientRect();
        const rr = row.getBoundingClientRect();
        const x = ev && ev.clientX ? ev.clientX - box.left : rr.width / 2;
        tip.style.left = `${Math.min(Math.max(8, x - 130), box.width - 268)}px`;
        tip.style.top = `${rr.bottom - box.top + 6}px`;
      };
      row.addEventListener('mousemove', show);
      row.addEventListener('focus', show);
      row.addEventListener('mouseleave', () => (tip.hidden = true));
      row.addEventListener('blur', () => (tip.hidden = true));
    });
  }

  function tooltipHtml(r) {
    const lines = [`<b>${esc(r.src.name)}</b> <span class="muted">${esc(r.src.host)}</span>`];
    lines.push(`Started at: +${ms(r.start)}`);
    if (r.status === 'ok') {
      lines.push(`Waiting + first byte: ${ms(r.headersAt - r.start)}`);
      lines.push(`Download: ${ms(r.bodyAt - r.headersAt)} (${kb(r.bytes)})`);
      lines.push(`Processing: ${ms(r.end - r.bodyAt)}`);
    } else {
      lines.push(`<span class="err-text">${esc(r.error)}</span>`);
    }
    if (r.net) {
      if (r.net.hidden) lines.push('<span class="muted">DNS/TCP/TLS: hidden by the server</span>');
      else lines.push(`DNS ${ms(r.net.dns)} · TCP ${ms(r.net.tcp)} · TLS ${ms(r.net.tls)}${r.net.protocol ? ' · ' + esc(r.net.protocol) : ''}`);
    }
    lines.push(`<b>Total: ${ms(r.end - r.start)}</b>`);
    return lines.join('<br>');
  }

  // ---------- Result list (center column) ----------
  function renderFilterChips() {
    const L = state.last;
    const counts = {};
    L.unique.forEach((x) => (counts[x.sourceId] = (counts[x.sourceId] || 0) + 1));
    const tabs = [{ id: 'all', name: 'All', color: null, n: L.unique.length }]
      .concat(L.recs.filter((r) => counts[r.src.id]).map((r) => ({ id: r.src.id, name: r.src.name, color: r.src.color, n: counts[r.src.id] })));
    const box = $('#filterChips');
    box.innerHTML = '';
    tabs.forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tab' + (state.filter === c.id ? ' on' : '');
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', state.filter === c.id);
      b.innerHTML = `${c.color ? `<i class="sw" style="background:${c.color}"></i>` : ''}${esc(c.name)} <span class="count">${c.n}</span>`;
      b.onclick = () => { state.filter = c.id; renderResults(); };
      box.appendChild(b);
    });
  }

  function scoreTone(s) { return s >= 70 ? 'good' : s >= R.RELEVANT_THRESHOLD ? 'mid' : 'low'; }

  /** Turns a URL into a readable breadcrumb: "en.wikipedia.org › wiki › Turing_machine" */
  function breadcrumb(url) {
    try {
      const u = new URL(url);
      const parts = decodeURIComponent(u.pathname).split('/').filter(Boolean).slice(0, 3);
      return [u.hostname.replace(/^www\./, '')].concat(parts).join(' › ');
    } catch (e) { return url; }
  }

  function renderResults() {
    const L = state.last;
    if (!L) return;
    renderFilterChips();
    let list = L.unique.slice();
    if (state.filter !== 'all') list = list.filter((x) => x.sourceId === state.filter);
    if ($('#onlyRelevant').checked) list = list.filter((x) => x.score >= R.RELEVANT_THRESHOLD);
    if ($('#sortBy').value === 'source') {
      const order = SOURCES.map((s) => s.id);
      list.sort((a, b) => order.indexOf(a.sourceId) - order.indexOf(b.sourceId) || a.rank - b.rank);
    }

    if (!list.length) {
      $('#results').innerHTML = `<li class="empty-msg">${L.unique.length ? 'No results for this filter.' : 'No results found. Try a shorter query or another language.'}</li>`;
      return;
    }
    $('#results').innerHTML = list.map((x) => `
      <li class="result">
        <div class="r-body">
          <div class="r-src">
            <span class="r-fav"><i class="sw" style="background:${x.color}"></i></span>
            <span class="r-src-text">
              <span class="r-src-name">${esc(x.sourceName)} · #${x.rank}</span>
              <span class="r-url">${esc(breadcrumb(x.url))}</span>
            </span>
          </div>
          <a class="r-title" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.title)}</a>
          ${x.snippet ? `<p class="r-snippet">${highlight(x.snippet, L.qa)}</p>` : ''}
          <div class="r-meta">
            <span>${esc(x.meta || '')}</span>
            ${x.alsoIn && x.alsoIn.length ? `<span class="also">also in: ${esc(x.alsoIn.join(', '))}</span>` : ''}
          </div>
          <details class="why">
            <summary>${ICON.chev}Why a ${x.score}% match?</summary>
            <table>
              ${x.breakdown.map((b) => `
                <tr>
                  <td>${esc(b.label)}</td>
                  <td class="bar-cell"><span class="mini-bar"><span style="width:${(b.value / b.max) * 100}%"></span></span></td>
                  <td class="num">${b.value.toFixed(1)} / ${b.max}</td>
                  <td class="muted small">${esc(b.detail)}</td>
                </tr>`).join('')}
            </table>
          </details>
        </div>
        <div class="score ${scoreTone(x.score)}" title="Match: how well this result fits your query (0–100%)">${x.score}%<small>match</small></div>
      </li>`).join('');
  }

  /** Highlights query terms inside text (insensitive to Turkish characters) */
  function highlight(text, qa) {
    const src = String(text || '');
    const words = src.split(/([^\p{L}\p{N}]+)/u);
    return words.map((w) => {
      if (!w) return '';
      const f = R.foldText(w);
      const hit = qa.terms.some((t) => f === t || (t.length >= 3 && f.startsWith(t)));
      return hit ? `<mark>${esc(w)}</mark>` : esc(w);
    }).join('');
  }

  // ---------- History ----------
  function addHistory(entry) {
    state.history.unshift(entry);
    state.history = state.history.slice(0, 15);
    store.set('al.history', state.history);
    renderHistory();
  }

  function runAgain(q) { $('#q').value = q; syncClear(); search(q); }

  function renderHistory() {
    const has = state.history.length > 0;
    $('#historyCard').hidden = !has;
    $('#recentHome').hidden = !has;

    $('#historyBody').innerHTML = state.history.map((h, i) => `
      <li><button type="button" data-i="${i}" title="Run this search again">
        <span class="h-q">${esc(h.q)}</span><span class="h-t">${ms(h.total)}</span>
        <span class="h-m">${num(h.unique)} results · precision ${pct(h.precision)} · ${esc(h.ok)} sources · ${esc(h.time)}</span>
      </button></li>`).join('');
    document.querySelectorAll('#historyBody button').forEach((b) => {
      b.onclick = () => runAgain(state.history[+b.dataset.i].q);
    });

    // Home page: unique recent queries as chips
    const seen = new Set();
    const recent = state.history.filter((h) => !seen.has(h.q) && seen.add(h.q)).slice(0, 5);
    const box = $('#recentChips');
    box.innerHTML = '';
    recent.forEach((h) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.innerHTML = `${ICON.clock.replace('class="icon"', 'class="icon check-mark"')}${esc(h.q)}`;
      b.onclick = () => runAgain(h.q);
      box.appendChild(b);
    });
  }

  // ---------- Right panel tabs ----------
  const TABS = ['timeline', 'sources', 'log'];
  function showTab(name) {
    TABS.forEach((t) => {
      const on = t === name;
      $(`#t-${t}`).classList.toggle('on', on);
      $(`#t-${t}`).setAttribute('aria-selected', on);
      $(`#tab-${t}`).hidden = !on;
    });
    if (name === 'log') logEl.scrollTop = logEl.scrollHeight;
  }

  // ---------- Search box helpers ----------
  function syncClear() { $('#clearQ').hidden = !$('#q').value; }

  function goHome() {
    if (state.busy) return;
    setMode('home');
    document.title = 'SearchLens: behind the scenes of a search';
    $('#q').value = '';
    syncClear();
    $('#q').focus();
  }

  // ---------- Event listeners ----------
  $('#searchForm').addEventListener('submit', (e) => { e.preventDefault(); search($('#q').value); });
  $('#q').addEventListener('input', syncClear);
  $('#clearQ').addEventListener('click', () => { $('#q').value = ''; syncClear(); $('#q').focus(); });
  $('#surpriseBtn').addEventListener('click', () => {
    const q = EXAMPLES[Math.floor(Math.random() * EXAMPLES.length)];
    $('#q').value = q; syncClear(); search(q);
  });
  $('#homeBtn').addEventListener('click', goHome);
  $('#timeout').addEventListener('change', updateSettingsSummary);
  $('#sortBy').addEventListener('change', renderResults);
  $('#onlyRelevant').addEventListener('change', renderResults);
  $('#clearLog').addEventListener('click', () => (logEl.innerHTML = ''));
  $('#clearHistory').addEventListener('click', () => { state.history = []; store.set('al.history', []); renderHistory(); });
  TABS.forEach((t) => $(`#t-${t}`).addEventListener('click', () => showTab(t)));

  const dlg = $('#howDialog');
  const openHow = () => { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); };
  $('#openHow').addEventListener('click', openHow);
  $('#openHow2').addEventListener('click', openHow);
  $('#closeHow').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // click on backdrop closes

  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== $('#q') && !dlg.open) { e.preventDefault(); $('#q').focus(); }
  });

  // ---------- Start ----------
  renderSourceChips();
  renderExamples();
  renderHistory();
  setMode('home');
  log(`System started · ${SOURCES.length} sources loaded · platform: ${navigator.userAgent.split(') ')[0].split(' (')[1] || 'unknown'}`);
  log(`Clock source: performance.now() (precision ≈ ${performance.now() % 1 ? 'microseconds' : 'milliseconds'})`, 'dim');
  $('#q').focus();
})();
