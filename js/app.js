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

   Language: every interface text comes from t('key') (js/i18n.js and the
   dictionaries in js/lang/). Results from the sources are never translated.
   When the language changes, the current screen is redrawn from the data
   already in memory (state.last); the search is NOT repeated.
   ========================================================================= */

(function () {
  'use strict';

  const { SOURCES } = window.Sources;
  const R = window.Ranking;
  const T = window.I18n;
  const t = (key, params) => T.t(key, params);

  // ---------- Small helpers ----------
  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Formats follow the selected language (English output is the same as before)
  const ms = (v) => T.duration(v);                       // 9.42 ms · 540 ms · 1.25 s
  const kb = (b) => T.bytes(b);                          // 929 B · 2.0 KB
  const num = (n) => (n == null ? '—' : T.num(n));       // 1,234 (en) · 1.234 (tr)
  const pct = (x) => T.percent(x);                       // 68% (en) · %68 (tr)

  // Inline SVG icons (no emoji as icons)
  const ICON = {
    check: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    x: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    clock: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    alert: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>',
    chev: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
    // Phase 3a: 👍 / 👎 as plain line icons (the "down" one is the same thumb, turned over in CSS)
    thumb: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10v11"/><path d="M15 5.9 14 10h5.8a2 2 0 0 1 1.9 2.6l-2.3 8a2 2 0 0 1-1.9 1.4H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.8a2 2 0 0 0 1.8-1.1L12 2a3.1 3.1 0 0 1 3 3.9z"/></svg>'
  };

  // localStorage wrapper: storage may be disabled, so every call is guarded
  const store = {
    get(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } },
    set(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* storage unavailable */ } }
  };

  // Example searches come from the dictionary: English examples in English, Turkish ones in Turkish
  const examples = () => t('home.examples');

  // ---------- State ----------
  const state = {
    enabled: new Set(store.get('al.sources', SOURCES.map((s) => s.id))),
    history: store.get('al.history', []),
    // Search Insights details open? Phase 2a: one line by default; the choice is remembered.
    insightsOpen: window.Drawer.readBool(window.Drawer.DETAILS_KEY, false),
    judge: window.Judge.load(window.localStorage),   // Phase 3a: the user's 👍 / 👎 marks
    sense: null,         // Phase 3b: the meaning this search is narrowed to: { from, name, id, m (the meaning, when known) }
    senses: [],          // Phase 3b: meanings found for this search (shown as "Did you mean?")
    searchId: 0,         // Phase 3b-2: grows with every search (a late answer of an old search is ignored)
    preview: null,       // Phase 3c: key of the result in the preview panel (wide screens)
    inlineOpen: new Set(),   // Phase 3c: keys of the results whose preview is open inside them (narrow screens)
    pvLog: [],           // Phase 3c: preview requests of this search (Behind the scenes)
    last: null,          // all data of the most recent search
    filter: 'all',
    busy: false,
    t0: 0,               // reference time for the log
    mode: 'home',        // 'home' or 'results'
    query: '',           // text of the most recent search (for the tab title)
    status: null,        // how to redraw the status light: { mode, text: () => string }
    pending: null,       // while searching: { active sources, finished records by id }
    retryPending: null,  // Phase 2c: while retrying, the ids of the sources being asked again
    retryUntil: 0,       // Phase 2c: end of the rate-limit wait (Date.now() time), 0 = none
    retryTick: null,     // Phase 2c: once-a-second timer for the seconds left
    afterBusy: null,     // Phase 2c: back / forward pressed during a search: run it when done
    sortPending: false,  // Phase 2d: the full sort waits until the reader is back at the top
    // Phase 2e: scoring method, 'classic' (default) or 'bm25'; remembered
    method: store.get('al.scoring', 'classic') === 'bm25' ? 'bm25' : 'classic'
  };

  // Phase 2d: answers are kept for 10 minutes per source + simplified query (js/cache.js)
  const cache = window.SourceCache.create({ storage: window.SourceCache.sessionStore() });

  // Phase 3b-2: the one extra Wikidata request for "Did you mean?" (wbgetentities).
  // It is shown in "Behind the scenes" like a source, but it is not one of the 8 sources:
  // it has no results, is not scored and is not counted ("8/8", times, precision).
  const EXTRA = { id: 'wd-senses', host: 'www.wikidata.org', color: '#00927F', extra: true, get name() { return t('extra.name'); } };
  const senseMemo = new Map();   // id → { info, t }: records already fetched on this page

  // Phase 3c: Wikipedia summaries for the preview. Their own small cache (so they never push the
  // sources' answers out of the search cache), and this page's memory: key → promise / result.
  const pvCache = window.SourceCache.create({ storage: window.SourceCache.sessionStore(), storageKey: 'al.previewCache', max: 40 });
  const pvMemo = new Map();      // "tr|Elma" → promise of the summary (or null)
  const pvDone = new Map();      // "tr|Elma" → the summary (or null) once it is known
  /** "just now" / "3 min ago": how old a cached answer is */
  function cacheAge(savedAt) {
    const m = Math.floor((Date.now() - savedAt) / 60000);
    return m < 1 ? t('cache.ageNow') : t('cache.ageMin', { n: m });
  }

  // ---------- Page mode ----------
  function setMode(mode) {
    state.mode = mode;
    document.body.classList.toggle('is-home', mode === 'home');
    document.body.classList.toggle('is-results', mode === 'results');
    $('#report').hidden = mode !== 'results';
    $('#copyLink').hidden = mode !== 'results';   // Phase 2c: "Copy link" only with results
    $('#freshSearch').hidden = mode !== 'results'; // Phase 2d: "Search again (no cache)" only with results
  }

  /** Browser tab title for the current page and language */
  function updateTitle() {
    document.title = state.mode === 'results' && state.query ? t('page.titleSearch', { q: state.query }) : t('page.title');
  }

  // ---------- System log ----------
  // Log lines are a record of what happened: each line is written in the language
  // that was selected at that moment and is not rewritten later.
  const logEl = $('#log');
  function log(msg, type = 'info') {
    const stamp = state.t0 ? `+${(performance.now() - state.t0).toFixed(1).padStart(7)}ms` : T.clock();
    const line = document.createElement('span');
    line.className = `ln ln-${type}`;
    line.textContent = `[${stamp}] ${msg}\n`;
    logEl.appendChild(line);
    logEl.scrollTop = logEl.scrollHeight;
  }

  /**
   * Status light. text is a function, so the same status can be redrawn in
   * another language later (e.g. "Last search took 540 ms" ↔ "Son arama 540 ms sürdü").
   */
  function setStatus(text, mode) {
    state.status = { text, mode };
    const el = $('#sysStatus');
    el.className = `sys-status ${mode || ''}`;
    el.innerHTML = `<span class="dot"></span> ${esc(text())}`;
  }
  function renderStatus() {
    if (state.status) setStatus(state.status.text, state.status.mode);
  }

  /**
   * Text of a translatable piece that sources.js / ranking.js attached to a result:
   *   { text }           → shown as is (real content: names, dates, languages)
   *   { key, params }    → dictionary text; a param can itself be { key },
   *                        and the count "n" is written with the language's number format.
   */
  function partText(p) {
    if (p == null) return '';
    if (typeof p === 'string') return p;
    if (p.text != null) return String(p.text);
    const params = {};
    Object.entries(p.params || {}).forEach(([k, v]) => {
      params[k] = v && typeof v === 'object' ? partText(v) : k === 'n' && typeof v === 'number' ? T.num(v) : v;
    });
    return t(p.key, params);
  }
  // Display texts of a result. Without the extra keys the original text is shown.
  const titleText = (x) => (x.titleKey ? partText(x.titleKey) : x.title);
  const snippetText = (x) => (x.snippetKey ? partText(x.snippetKey) : x.snippet);
  const metaText = (x) => (x.metaParts ? x.metaParts.map(partText).join(' · ') : x.meta || '');
  const noteText = (s) => (s.noteKey ? t(s.noteKey, s.noteParams) : s.note);

  // ---------- Settings (sources + timeout) ----------
  function updateSettingsSummary() {
    const n = state.enabled.size;
    const text = t('settings.summary', { n, s: Number($('#timeout').value) / 1000 });
    $('#settingsSummary').textContent = text;
    $('#settings summary').title = text;   // the gear shows the summary as its tooltip
  }

  function renderSourceChips() {
    const box = $('#sourceChips');
    box.innerHTML = '';
    for (const s of SOURCES) {
      const on = state.enabled.has(s.id);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (on ? ' on' : '');
      b.title = `${noteText(s)} — ${s.host}`;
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
    box.innerHTML = `<span>${esc(t('home.try'))}</span>`;
    examples().slice(0, 4).forEach((q) => {        // Phase 2a: at most 4 examples
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = q;
      b.onclick = () => { $('#q').value = q; syncClear(); search(q); };
      box.appendChild(b);
    });
  }

  /** Scores the results of one source (the same for an answer from the network or from the cache) */
  function scoreItems(list, src, qa) {
    return list.map((it, i, arr) => {
      const sc = R.scoreWithMatch(it, qa, i, arr.length);   // = scoreResult unless Wikidata matched another name
      return { ...it, sourceId: src.id, sourceName: src.name, color: src.color, rank: i + 1, score: sc.score, breakdown: sc.breakdown,
        matchedUsed: sc.matchedUsed, classicScore: sc.score, classicBreakdown: sc.breakdown,   // Phase 2e: kept for switching back from BM25
        classicMatched: sc.matchedUsed };
    });
  }

  /**
   * Phase 2e: puts the chosen method's score on every result.
   *   classic → the score each result got when its source answered (unchanged)
   *   bm25    → BM25 over all the results of this search (js/bm25.js)
   * Deduplication and sorting then use this score as always.
   */
  function applyScoring(recs, qa) {
    const items = recs.flatMap((r) => r.items || []);
    // Phase 3a: both scores are kept on every result, so 👍 / 👎 can be compared with both methods.
    // Phase 3b-2: every result is scored against the query its source was asked; a search
    // narrowed to a meaning asks Turkish Wikipedia in Turkish and the others in English, so
    // BM25 runs once per query. A normal search has one query: exactly as before.
    const groups = new Map();
    recs.forEach((r) => {
      const q = r.qa || qa;
      if (!groups.has(q.normalized)) groups.set(q.normalized, { qa: q, items: [] });
      groups.get(q.normalized).items.push(...(r.items || []));
    });
    const scored = new Map();
    groups.forEach((g) => { window.BM25.scoreAll(g.items, g.qa, R).forEach((x, i) => scored.set(g.items[i], x)); });
    const res = items.map((it) => scored.get(it));
    items.forEach((it, i) => { it.bm25Score = res[i].score; });
    if (state.method === 'bm25') {
      items.forEach((it, i) => { it.score = res[i].score; it.raw = res[i].raw; it.breakdown = res[i].breakdown; it.matchedUsed = res[i].matchedUsed; it.method = 'bm25'; });
    } else {
      items.forEach((it) => { it.score = it.classicScore; delete it.raw; it.breakdown = it.classicBreakdown; it.matchedUsed = it.classicMatched; it.method = 'classic'; });
    }
  }

  // ---------- Run and measure a single source ----------
  // opts.cache === false: do not read the cache (a successful answer is still saved)
  /** Cache key: source (+ its variant, e.g. Wikidata's language: "wikidata@tr"); the simplified query goes next to it */
  function cacheIdOf(src, raw) {
    const ctx = { uiLang: T.getLang() };
    return src.cacheVariant ? `${src.id}@${src.cacheVariant(raw, ctx)}` : src.id;
  }

  async function runSource(src, qa, t0, timeoutMs, onDone, opts = {}) {
    // Phase 2e: the interface language goes along (Wikidata asks in Turkish when it is Turkish)
    const ctx = { uiLang: T.getLang() };
    const url = src.buildUrl(qa.raw, ctx);
    const cacheId = cacheIdOf(src, qa.raw);
    const rec = { src, url, qa, status: 'pending', start: performance.now() - t0 };   // 3b-2: qa = the query this source was asked

    // Phase 2d: a fresh answer in the cache → no request. Marked "cached"; its (tiny)
    // time is not a network time and is left out of the network figures.
    const hit = opts.cache === false ? null : cache.get(cacheId, qa.normalized);
    if (hit) {
      const v = hit.v;
      rec.cached = true;
      rec.cachedAt = hit.t;
      rec.http = v.http;
      rec.bytes = v.bytes;
      rec.items = scoreItems(v.items || [], src, qa);
      rec.totalHits = v.totalHits;
      rec.serverMs = v.serverMs ?? null;
      rec.end = performance.now() - t0;
      rec.status = 'ok';
      rec.net = null;
      log(t('log.cacheHit', { host: src.host, results: t('count.results', { n: rec.items.length }), age: cacheAge(hit.t) }), 'ok');
      onDone(rec);
      return rec;
    }

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    log(t('log.requestSent', { host: src.host }), 'req');

    try {
      const res = await fetch(url, { signal: ctrl.signal });
      rec.headersAt = performance.now() - t0;          // first byte (headers arrived)
      rec.http = res.status;

      const rl = res.headers.get('x-ratelimit-remaining');
      if (rl != null) log(t('log.rateRemaining', { host: src.host, n: rl }), 'dim');

      const text = await res.text();
      rec.bodyAt = performance.now() - t0;             // body downloaded
      rec.bytes = new Blob([text]).size;

      if (!res.ok) {
        // The error is stored as a key + values, so it can be shown in either language
        const e = new Error(`HTTP ${res.status}`);
        e.info = { key: 'error.http', params: { code: res.status }, rateLimit: res.status === 403 || res.status === 429 };
        throw e;
      }

      const data = JSON.parse(text);
      const parsed = src.parse(data);
      if (data && data.quota_remaining != null) log(t('log.quotaRemaining', { host: src.host, n: data.quota_remaining }), 'dim');

      const kept = parsed.items.filter((it) => it.title && it.url);
      rec.items = scoreItems(kept, src, qa);
      rec.totalHits = parsed.totalHits;
      rec.serverMs = parsed.serverMs ?? null;
      rec.end = performance.now() - t0;
      rec.status = 'ok';
      // Phase 2d: only successful answers are kept (the source's results before scoring)
      cache.set(cacheId, qa.normalized, { items: kept, totalHits: parsed.totalHits, serverMs: rec.serverMs, http: rec.http, bytes: rec.bytes });
      log(t('log.response', { host: src.host, http: rec.http, size: kb(rec.bytes), results: t('count.results', { n: rec.items.length }), t: ms(rec.end - rec.start) }), 'ok');
    } catch (err) {
      rec.end = performance.now() - t0;
      rec.items = [];
      if (err.name === 'AbortError') {
        rec.status = 'timeout';
        rec.errorInfo = { key: 'error.timeout', params: { s: timeoutMs / 1000 } };
        log(t('log.timeout', { host: src.host, ms: timeoutMs }), 'err');
      } else {
        rec.status = 'error';
        rec.errorInfo = err.info || (err.message === 'Failed to fetch' ? { key: 'error.network' } : { raw: err.message });
        log(t('log.error', { host: src.host, error: errText(rec.errorInfo) }), 'err');
      }
    } finally {
      clearTimeout(timer);
    }

    rec.net = readResourceTiming(url);
    onDone(rec);
    return rec;
  }

  /** Error message of a source in the current language (raw browser messages stay as they are) */
  function errText(info) {
    if (!info) return '';
    if (info.raw != null) return info.raw;
    return t(info.key, info.params) + (info.rateLimit ? ' ' + t('error.rateLimit') : '');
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
  // opts.fromUrl: the query came from the address (page opened with ?q=, back / forward),
  // so the address is not written again and no new history entry is added.
  // opts.noCache: ask every source again, without reading the cache (Phase 2d)
  async function search(raw, opts = {}) {
    raw = String(raw || '').trim();
    if (!raw || state.busy) return;
    const active = SOURCES.filter((s) => state.enabled.has(s.id));
    if (!active.length) { alertInline('error.noSource'); $('#settings').open = true; return; }
    // Phase 3b: a search narrowed to one meaning keeps the original search and the meaning
    const os = opts.sense;
    const sense = os && os.from && os.name ? { from: os.from, name: os.name, id: os.id || '', m: os.m || (os.id && senseMemo.has(os.id) ? senseMemo.get(os.id).info : null) } : null;
    // PWA: no internet and not every source is in the cache → a plain message, no search
    const allCached = !opts.noCache && active.every((s) => { const q = sourceQuery(s, raw, sense); return cache.get(cacheIdOf(s, q), R.analyzeQuery(q).normalized); });
    if (window.PWA.offlineBlocked(navigator.onLine, allCached)) { showOffline(); return; }
    hideOffline();
    state.sense = sense;
    state.senses = [];
    const searchId = ++state.searchId;
    stopMeasure();               // Phase 4a: a new search ends a measurement of the old one
    voiceStop(); voiceHide();     // Phase 7a: a new search ends listening and clears its message
    sayStop();                    // Phase 7b: and stops reading aloud
    closePanel();                 // Phase 3c: previews belong to the previous search
    state.inlineOpen = new Set();
    state.pvLog = [];
    if (!opts.fromUrl) window.Share.push(raw, false, state.sense);   // Phase 2c: address becomes ?q=... (skipped silently on file://)

    state.busy = true;
    setBusyButtons(true);
    $('#settings').open = false;
    const timeoutMs = Number($('#timeout').value);
    try { performance.clearResourceTimings(); performance.setResourceTimingBufferSize(500); } catch (e) {}

    const t0 = performance.now();
    state.t0 = t0;
    const stages = [];
    let mark = t0;
    // A stage keeps dictionary keys + values (not finished text), so it can be redrawn in either language
    const stage = (key, params) => { const now = performance.now(); stages.push({ key, params, dur: now - mark }); mark = now; };

    logEl.appendChild(Object.assign(document.createElement('span'), { className: 'ln ln-sep', textContent: t('log.newSearch', { q: raw }) + '\n' }));
    setStatus(() => t('status.searching'), 'busy');
    const ticker = setInterval(() => {
      const elapsed = performance.now() - t0;
      setStatus(() => t('status.searchingTime', { t: ms(elapsed) }), 'busy');
    }, 50);

    // Phase 3b-2: a meaning from a link or the back button: its record first (memory, cache or one request)
    let extra = [];
    if (sense && sense.id && !sense.m) {
      const got = await getEntities([sense.id], t0);
      extra = [got.rec];
      sense.m = got.infos[sense.id] ? window.Senses.meaningOf(got.infos[sense.id]) : null;
      mark = performance.now();   // the pipeline's stages start after it (the timeline shows the request)
    }

    // 1) Query analysis
    const qa = R.analyzeQuery(raw);
    log(t('log.queryAnalysis', { norm: qa.normalized, terms: qa.terms.join(', ') }) + (qa.removed.length ? ' · ' + t('log.stopwordsRemoved', { list: qa.removed.join(', ') }) : ''));
    stage('analysis', { words: qa.tokens.length, terms: qa.terms.length });

    // Switch to the results page and draw the source rows as "pending"
    setMode('results');
    state.query = raw;
    updateTitle();
    // Phase 2d: results are shown as each source answers (see liveUpdate)
    state.pending = { active, done: {}, qa, firstAt: null, raf: 0 };
    state.last = null;
    state.filter = 'all';
    state.sortPending = false;
    renderPendingRows(active);
    $('#kpis').innerHTML = '';
    $('#pipeline').innerHTML = '';
    $('#filterChips').innerHTML = '';
    $('#waterfall').innerHTML = `<p class="muted small">${esc(t('timeline.inFlight'))}</p>`;
    $('#results').innerHTML = '';
    resetInsights();
    renderLiveStats();
    clearMedia();                 // Phase 5a/5b: pictures and videos belong to the previous search
    if (MEDIA[media.kind]) runMedia(media.kind, raw, { noCache: opts.noCache });

    // 2) Parallel requests
    log(t('log.dispatch', { n: active.length, ms: timeoutMs }));
    const netStart = performance.now();
    const onDone = (rec) => {
      const P = state.pending;
      if (P && P.firstAt == null && rec.items.length) P.firstAt = performance.now() - t0;   // "Time to first result"
      updateRow(rec);
      scheduleLive();
    };
    // Phase 3b-2: narrowed to a meaning → Turkish sources get its Turkish words, the others its English words
    if (sense && sense.m) {
      const qs = window.Senses.queries(sense.from, sense.m, R);
      log(t('log.senseQueries', { en: qs.en, tr: qs.tr }), 'dim');
    }
    const qaOf = (src) => { const q = sourceQuery(src, raw, sense); return q === raw ? qa : R.analyzeQuery(q); };
    const promises = active.map((src) => runSource(src, qaOf(src), t0, timeoutMs, onDone, { cache: !opts.noCache }));
    stage('dispatch', { n: active.length });
    const recs = await Promise.all(promises);
    const netWall = performance.now() - netStart;
    stage('wait');
    const firstAt = state.pending.firstAt;
    if (state.pending.raf) cancelAnimationFrame(state.pending.raf);

    // 3) Merge and deduplicate (Phase 2e: with the chosen scoring method)
    applyScoring(recs, qa);
    const all = recs.flatMap((r) => r.items);
    const { items: unique, removed } = R.dedupe(all);
    log(t('log.merge', { raw: all.length, unique: unique.length, removed }));
    stage('merge', { raw: all.length, unique: unique.length });

    // 4) Ranking
    unique.sort(window.Stream.compare);   // score, then (BM25 only) the raw BM25 value, then the source's own rank
    const relevant = unique.filter((x) => x.score >= R.RELEVANT_THRESHOLD).length;
    log(t('log.ranking', { rel: relevant, n: unique.length, th: R.RELEVANT_THRESHOLD }));
    stage('rank', { n: unique.length });

    // 5) Summary. Phase 2d: answers from the cache used no network, so they are not
    // counted in the network times (sum of durations, fastest / slowest source).
    const okRecs = recs.filter((r) => r.status === 'ok');
    const netOk = okRecs.filter((r) => !r.cached);
    const sumDur = recs.filter((r) => !r.cached).reduce((a, r) => a + (r.end - r.start), 0);
    const fastest = netOk.slice().sort((a, b) => (a.end - a.start) - (b.end - b.start))[0];
    const slowest = netOk.slice().sort((a, b) => (b.end - b.start) - (a.end - a.start))[0];

    state.last = { qa, recs, extra, unique, removed, relevant, netWall, sumDur, fastest, slowest, stages, okCount: okRecs.length, t0, firstAt };
    state.pending = null;
    state.retryUntil = window.Retry.cooldownUntil(recs, Date.now(), state.retryUntil);   // Phase 2c: rate limit → 60 s wait

    // 6) Render. Phase 2d: the full sort by score only if it does not move what the
    // reader is looking at; otherwise new results stay where they were put and the
    // sort waits until the reader is back at the top of the page (maybeSort).
    const reading = isReading();
    renderResults(reading ? { live: true } : {});
    state.sortPending = reading && !sortedOnScreen();
    renderWaterfall(withExtra(state.last));     // Phase 3b-2: + the extra request, when there was one
    renderSourceTable(withExtra(state.last));
    stage('render');

    const total = performance.now() - t0;
    state.last.total = total;
    renderKpis();
    renderPipeline();
    refreshJudge();
    renderResultStats();
    renderInsights();
    renderJudge();
    // Phase 3b-2: "Did you mean?" may need one more request; the 8 sources' figures above are already final
    await findSenses(searchId);
    if (searchId !== state.searchId) return;
    renderSenses();
    clearInterval(ticker);
    log(t('log.done', { t: ms(total), ok: okRecs.length, n: recs.length }), 'ok');
    setStatus(() => t('status.done', { t: ms(total) }), 'done');

    state.last.doneAt = new Date();
    saveSnapshot();                 // Phase 4b: before the history row, so the row finds its record
    renderInsights();               // 4b fix: Details was drawn before the record existed → no "compare" link
    addHistory({ time: T.clock(state.last.doneAt), q: raw, total, unique: unique.length, precision: unique.length ? relevant / unique.length : null, ok: `${okRecs.length}/${recs.length}` });

    state.t0 = 0;
    state.busy = false;
    setBusyButtons(false);
    syncRetry();
    runAfterBusy();
  }

  // ---------- Phase 2d: results as they arrive (js/stream.js) ----------
  /** One redraw per screen frame, however many sources answer in it */
  function scheduleLive() {
    const P = state.pending;
    if (!P || P.raf) return;
    P.raf = requestAnimationFrame(() => { P.raf = 0; liveUpdate(); });
  }

  /** Merges what has arrived so far (same steps as the end of the search) and shows it */
  function liveUpdate() {
    const P = state.pending;
    if (!P) return;
    const recs = P.active.map((s) => P.done[s.id]).filter(Boolean);
    applyScoring(recs, P.qa);
    const c = window.Retry.combine(recs, R);
    state.last = { qa: P.qa, recs, unique: c.unique, removed: c.removed, relevant: c.relevant, okCount: c.okCount, live: true };
    renderResults({ live: true });
    renderLiveStats();
  }

  /** "23 results · waiting for 3 sources" while searching */
  function renderLiveStats() {
    const P = state.pending;
    if (!P) return;
    const n = state.last && state.last.live ? state.last.unique.length : 0;
    const w = window.Stream.waiting(P.active, P.done);
    $('#resultStats').textContent = t('results.liveN', { n }) + (w ? ' · ' + t('results.liveWait', { n: w }) : '');
  }

  /**
   * Is the reader using the list? Scrolled down, focus on a result, or an open
   * "Why N points?". Then the results they have seen must not move.
   */
  function isReading() {
    const ol = $('#results');
    return window.scrollY > 8 || ol.contains(document.activeElement) || !!ol.querySelector('.why-open');
  }

  /** How many results at the top must stay in place: those on screen or above, the focused one, an open one */
  function protectCount() {
    if (!isReading()) return 0;
    let p = 0;
    Array.prototype.forEach.call($('#results').children, (li, i) => {
      if (li.getBoundingClientRect().top < window.innerHeight || li.contains(document.activeElement) || li.classList.contains('why-open')) p = i + 1;
    });
    return p;
  }

  /** Is the list on screen in the full order (score, filters)? */
  function sortedOnScreen() {
    const want = visibleList().map(keyOf);
    const have = Array.prototype.map.call($('#results').children, (li) => li.dataset.key).filter(Boolean);
    return want.length === have.length && want.every((k, i) => k === have[i]);
  }

  /** The waiting full sort is done once the reader is back at the top (nothing they look at moves) */
  function maybeSort() {
    if (state.sortPending && !state.busy && !isReading()) renderResults();
  }

  /** Back / forward pressed while a search was running: do it now */
  function runAfterBusy() {
    const fn = state.afterBusy;
    state.afterBusy = null;
    if (fn) fn();
  }

  // ---------- Phase 2c: "Retry" (js/retry.js) ----------
  // Only the sources that failed (error or time-out) are asked again. Their new answers
  // replace the failed records; then the results are merged, deduplicated and sorted
  // exactly as in a normal search, and every panel is drawn again.
  async function retry(ids) {
    const L = state.last;
    if (!L || L.total == null || state.busy) return;
    const now = Date.now();
    const targets = L.recs.filter((r) => ids.includes(r.src.id) && window.Retry.isFailed(r));
    if (!targets.length) return;
    if (window.PWA.offlineBlocked(navigator.onLine, false)) { showOffline(); return; }   // no internet: nothing to retry
    if (targets.some((r) => window.Retry.isRateLimited(r)) && window.Retry.waitSeconds(now, state.retryUntil)) return;

    state.busy = true;
    state.retryPending = new Set(targets.map((r) => r.src.id));
    setBusyButtons(true);
    const timeoutMs = Number($('#timeout').value);
    const t0 = L.t0;            // same time line as the search: the timeline shows the retry where it happened
    state.t0 = t0;
    log(t('log.retry', { list: targets.map((r) => r.src.name).join(', ') }), 'req');
    setStatus(() => t('status.retrying'), 'busy');
    targets.forEach((r) => { const li = document.getElementById(`row-${r.src.id}`); if (li) li.innerHTML = pendingInner(r.src); });
    syncRetry();

    const mark = performance.now();
    const fresh = await Promise.all(targets.map((r) => runSource(r.src, r.qa || L.qa, t0, timeoutMs, (rec) => {
      state.retryPending.delete(rec.src.id);
      updateRow(rec);
    }, { cache: false })));   // asked again over the network; a successful answer goes into the cache
    const okN = fresh.filter((r) => r.status === 'ok').length;

    // Merge again (same steps and the same scores as a normal search)
    const recs = window.Retry.mergeRecs(L.recs, fresh);
    applyScoring(recs, L.qa);
    const c = window.Retry.combine(recs, R);
    log(t('log.merge', { raw: c.raw, unique: c.unique.length, removed: c.removed }));
    log(t('log.ranking', { rel: c.relevant, n: c.unique.length, th: R.RELEVANT_THRESHOLD }));
    Object.assign(L, {
      recs, unique: c.unique, removed: c.removed, relevant: c.relevant, sumDur: c.sumDur,
      fastest: c.fastest, slowest: c.slowest, okCount: c.okCount,
      stages: L.stages.concat({ key: 'retry', params: { ok: okN, n: fresh.length }, dur: performance.now() - mark })
    });
    state.retryUntil = window.Retry.cooldownUntil(fresh, Date.now(), state.retryUntil);
    state.retryPending = null;

    $('#tooltip').hidden = true;
    renderResults();
    renderKpis();
    renderPipeline();
    refreshJudge();
    await findSenses(state.searchId);
    renderWaterfall(withExtra(L));
    renderSourceTable(withExtra(L));
    renderResultStats();
    renderInsights();
    renderSenses();
    renderJudge();
    log(t('status.retried', { ok: okN, n: fresh.length }), okN ? 'ok' : 'err');
    saveSnapshot(true);             // Phase 4b: the record follows the merged results
    renderInsights();               // 4b fix: Details reads the updated record
    renderHistory();
    setStatus(() => t('status.retried', { ok: okN, n: fresh.length }), 'done');

    state.t0 = 0;
    state.busy = false;
    setBusyButtons(false);
    syncRetry();
    runAfterBusy();
  }

  /**
   * Shows / hides the "Retry (N)" link next to the result count and the "Retry"
   * buttons of the failed rows in Behind the scenes > Sources. During a rate-limit
   * wait they are inactive and show the seconds left (updated once a second).
   */
  function syncRetry() {
    const L = state.last;
    const now = Date.now();
    const show = L && L.total != null && (!state.busy || state.retryPending);
    const p = show ? window.Retry.plan(L.recs, { now, until: state.retryUntil }) : { n: 0, wait: 0 };
    const btn = $('#retryBtn');
    btn.hidden = !p.n;
    if (p.n) {
      btn.disabled = state.busy || p.wait > 0;
      btn.textContent = state.retryPending ? t('status.retrying') : p.wait ? t('retry.wait', { n: p.n, s: p.wait }) : t('retry.btn', { n: p.n });
      btn.title = p.wait ? t('retry.rateTitle', { s: p.wait }) : t('retry.title');
    }
    document.querySelectorAll('#srcBody [data-retry]').forEach((b) => {
      const rec = L && L.recs.find((r) => r.src.id === b.dataset.retry);
      const w = rec && window.Retry.isRateLimited(rec) ? window.Retry.waitSeconds(now, state.retryUntil) : 0;
      b.disabled = state.busy || w > 0;
      b.textContent = w ? t('retry.oneWait', { s: w }) : t('retry.one');
      b.title = w ? t('retry.rateTitle', { s: w }) : t('retry.title');
    });
    if (p.wait > 0 && !state.retryTick) state.retryTick = setInterval(syncRetry, 1000);
    if (!p.wait && state.retryTick) { clearInterval(state.retryTick); state.retryTick = null; }
  }

  function setBusyButtons(busy) {
    ['#searchBtn', '#searchIconBtn', '#surpriseBtn'].forEach((s) => ($(s).disabled = busy));
    syncMeasure();   // Phase 4a: "Measure 5×" only while a finished search is on the screen
  }

  function alertInline(key) {
    log(t(key), 'err');
    setStatus(() => t(key), 'error');
  }

  // ---------- Result stats line (like "About 1,234 results (0.52 seconds)") ----------
  // Phase 2b: the line above the results is short ("65 results · 0.9 s"); the full line
  // (sources, seconds, estimated precision) is the first item of "Details".
  function statsHtml() {
    const L = state.last;
    return t('results.statsHtml', {
      n: num(L.unique.length), ok: L.okCount, total: L.recs.length,
      sec: T.fixed(L.total / 1000, 2), prec: pct(L.unique.length ? L.relevant / L.unique.length : null)
    });
  }
  function renderResultStats() {
    const L = state.last;
    // v1.2: every source from the cache → "65 results · from cache" (a time of 0.0 s says nothing);
    // if only some came from the cache, the time is shown as usual
    const allCached = L.recs.length > 0 && L.recs.every((r) => r.cached);
    $('#resultStats').textContent = allCached
      ? t('results.statsCached', { n: L.unique.length })
      : t('results.statsShort', { n: L.unique.length, sec: T.fixed(L.total / 1000, 1) });
    syncRetry();
  }

  // ---------- Search Insights (center column, above the results) ----------
  // A plain-language summary of the search. Values come from js/insights.js,
  // which only reads the results. Every text comes from the dictionary.
  // Phase 2a: the panel is one line (verdict + the result-count line) with a
  // "Details" button; the full summary opens below it.
  /** While a search runs: only the "Searching N sources…" line, no verdict or details */
  function resetInsights() {
    $('#senseCard').hidden = true;
    $('#insVerdict').hidden = true;
    $('#insToggle').hidden = true;
    $('#insBody').hidden = true;
    $('#senses').hidden = true;
    delete $('#insights').dataset.verdict;
  }

  // ---------- Phase 3b: "Did you mean?" (js/senses.js) ----------
  /** The 8 sources' records + the extra request (Behind the scenes only) */
  const withExtra = (L) => L.recs.concat(L.extra || []);

  /** The query a source is asked: narrowed to a meaning, Turkish sources get its Turkish words, the others its English words */
  function sourceQuery(src, raw, sense) {
    if (!sense || !sense.m) return raw;
    const qs = window.Senses.queries(sense.from, sense.m, R);
    const turkish = src.id === 'wiki-tr' || (src.id === 'wikidata' && window.Sources.wikidataLang(sense.from, T.getLang()) === 'tr');
    return turkish ? qs.tr : qs.en;
  }

  /**
   * Phase 3b-2: the records of these ids (labels, descriptions, sitelinks), with ONE request.
   * From this page's memory or the cache when every id is there. → { rec (for Behind the scenes), infos }
   */
  async function getEntities(ids, t0) {
    const url = window.Senses.entitiesUrl(ids);
    const key = ids.slice().sort().join('|');
    const rec = { src: EXTRA, url, status: 'pending', start: performance.now() - t0, items: [], extra: true };
    const done = (infos) => { rec.count = Object.keys(infos).length; rec.end = performance.now() - t0; return { rec, infos }; };
    if (ids.every((id) => senseMemo.has(id))) {
      const infos = {};
      ids.forEach((id) => { infos[id] = senseMemo.get(id).info; });
      Object.assign(rec, { status: 'ok', cached: true, cachedAt: Math.min(...ids.map((id) => senseMemo.get(id).t)) });
      log(t('log.sensesCache', { n: ids.length, age: cacheAge(rec.cachedAt) }), 'ok');
      return done(infos);
    }
    const hit = cache.get(EXTRA.id, key);
    if (hit) {
      Object.keys(hit.v.infos || {}).forEach((id) => senseMemo.set(id, { info: hit.v.infos[id], t: hit.t }));
      Object.assign(rec, { status: 'ok', cached: true, cachedAt: hit.t, http: hit.v.http, bytes: hit.v.bytes });
      log(t('log.sensesCache', { n: ids.length, age: cacheAge(hit.t) }), 'ok');
      return done(hit.v.infos || {});
    }
    log(t('log.sensesRequest', { host: EXTRA.host, n: ids.length }), 'req');
    const ctrl = new AbortController();
    const timeoutMs = Number($('#timeout').value);
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      rec.headersAt = performance.now() - t0;
      rec.http = res.status;
      const text = await res.text();
      rec.bodyAt = performance.now() - t0;
      rec.bytes = new Blob([text]).size;
      if (!res.ok) { const e = new Error(`HTTP ${res.status}`); e.info = { key: 'error.http', params: { code: res.status } }; throw e; }
      const infos = window.Senses.parseEntities(JSON.parse(text));
      const now = Date.now();
      Object.keys(infos).forEach((id) => senseMemo.set(id, { info: infos[id], t: now }));
      cache.set(EXTRA.id, key, { infos, http: rec.http, bytes: rec.bytes });
      rec.status = 'ok';
      const out = done(infos);
      log(t('log.sensesResponse', { http: rec.http, size: kb(rec.bytes), n: rec.count, t: ms(rec.end - rec.start) }), 'ok');
      rec.net = readResourceTiming(url);
      return out;
    } catch (err) {
      rec.status = err.name === 'AbortError' ? 'timeout' : 'error';
      rec.errorInfo = err.name === 'AbortError' ? { key: 'error.timeout', params: { s: timeoutMs / 1000 } }
        : err.info || (err.message === 'Failed to fetch' ? { key: 'error.network' } : { raw: err.message });
      log(t('log.sensesError', { error: errText(rec.errorInfo) }), 'err');
      rec.net = readResourceTiming(url);
      return done({});
    } finally {
      clearTimeout(timer);
    }
  }

  /** Meanings for this search: candidates from its Wikidata answer, then (2 or more) one extra request */
  async function findSenses(searchId) {
    const L = state.last;
    state.senses = [];
    if (!L || state.sense) return;
    const wd = L.recs.find((r) => r.src.id === 'wikidata' && r.status === 'ok');
    const cands = wd ? window.Senses.candidates(wd.items, L.qa.raw, R) : [];
    if (cands.length < 2) return;
    const got = await getEntities(cands.map((c) => c.id), L.t0);
    if (searchId !== state.searchId || state.last !== L) return;   // a newer search started meanwhile
    L.extra = [got.rec];
    state.senses = window.Senses.rank(cands, got.infos, R);
    renderWaterfall(withExtra(L));
    renderSourceTable(withExtra(L));
  }

  function renderSenses() {
    const box = $('#senses'), card = $('#senseCard');
    const L = state.last, lang = T.getLang();
    card.hidden = true; card.innerHTML = '';
    if (!L || L.total == null || (!state.sense && !state.senses.length)) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    if (state.sense) {
      const m = state.sense.m;
      const name = (m && window.Senses.nameIn(m, lang)) || state.sense.name;
      box.innerHTML = `<span class="sense-label">${esc(t('senses.active'))}</span>
        <span class="sense-on">${esc(name)}<button type="button" class="sense-x" id="senseClear" aria-label="${esc(t('senses.clear', { q: state.sense.from }))}" title="${esc(t('senses.clear', { q: state.sense.from }))}">${ICON.x}</button></span>`;
      // Phase 3b-2: the meaning's own Wikipedia page, above the results (not scored, not counted)
      const pg = m && window.Senses.page(m, lang);
      if (pg) {
        const src = SOURCES.find((x) => x.id === (pg.lang === 'tr' ? 'wiki-tr' : 'wiki-en'));
        card.innerHTML = `<div class="sc-label">${esc(t('senses.mainPage'))}<span class="r-dot" aria-hidden="true">·</span><i class="sw" style="background:${src.color}"></i>${esc(src.name)}</div>
          <a class="sc-title" href="${esc(pg.url)}" target="_blank" rel="noopener noreferrer">${esc(pg.title)}</a>
          ${window.Senses.descIn(m, lang) ? `<p class="sc-desc">${esc(window.Senses.descIn(m, lang))}</p>` : ''}`;
        card.hidden = false;
      }
      return;
    }
    box.innerHTML = `<span class="sense-label">${esc(t('senses.ask'))}</span>` + state.senses.map((m, i) =>
      `${i ? '<span class="sense-dot" aria-hidden="true">·</span>' : ''}<button type="button" class="sense-btn" data-sense="${i}" title="${esc(window.Senses.descIn(m, lang))}">${esc(window.Senses.nameIn(m, lang))}</button>`).join('');
  }
  $('#senses').addEventListener('click', (e) => {
    if (state.busy) return;
    const L = state.last;
    if (e.target.closest('#senseClear') && state.sense) {
      const from = state.sense.from;
      log(t('log.senseClear', { q: from }), 'dim');
      runAgain(from);
      return;
    }
    const b = e.target.closest('.sense-btn');
    if (!b || !L) return;
    const m = state.senses[+b.dataset.sense];
    if (!m) return;
    const from = L.qa.raw, name = window.Senses.nameIn(m, T.getLang());
    const q = window.Senses.refine(from, name, R);
    log(t('log.sense', { name, q }), 'dim');
    $('#q').value = q; syncClear();
    search(q, { sense: { from, name, id: m.id, m } });
  });

  function renderInsights() {
    const L = state.last;
    const box = $('#insights');
    if (!L || L.total == null) { resetInsights(); return; }
    const ins = window.Insights.compute(L);
    box.dataset.verdict = ins.verdict;

    // Phase 2b: the verdict is a small coloured dot; its name is the tooltip and is read by screen readers
    const verdictLabel = t('insights.verdict.' + ins.verdict);
    const verdict = $('#insVerdict');
    verdict.hidden = false;
    verdict.className = `ins-verdict ${ins.verdict}`;
    verdict.title = verdictLabel;
    verdict.innerHTML = `<span class="dot" aria-hidden="true"></span><span class="sr-only">${esc(verdictLabel)}</span>`;

    const open = state.insightsOpen === true;
    const toggle = $('#insToggle');
    toggle.hidden = false;
    toggle.innerHTML = `${esc(t(open ? 'insights.hide' : 'insights.show'))}${ICON.chev.replace('class="icon"', 'class="icon ins-chev"')}`;
    toggle.setAttribute('aria-expanded', open);
    const body = $('#insBody');
    body.hidden = !open;
    if (!open) return;

    const share = (n) => (ins.total ? (n / ins.total) * 100 : 0);
    const bandsHtml = ['high', 'mid', 'low'].map((b) =>
      ins.bands[b] ? `<span class="ins-seg ${b}" style="width:${share(ins.bands[b])}%"></span>` : '').join('');
    const legendHtml = ['high', 'mid', 'low'].map((b) =>
      `<span><i class="ins-key ${b}" aria-hidden="true"></i>${esc(t('insights.band.' + b))} <b class="num">${num(ins.bands[b])}</b></span>`).join('');

    const best = ins.bestSources.length
      ? `<div class="ins-sources">${ins.bestSources.map((s) => `
          <button type="button" class="chip ins-src" data-src="${esc(s.id)}" title="${esc(t('insights.showOnly', { name: s.name }))}">
            <i class="sw" style="background:${s.color}"></i>${esc(s.name)} <span class="count">${esc(t('insights.bestCount', { n: num(s.relevant) }))}</span>
          </button>`).join('')}</div>`
      : `<p class="muted small">${esc(t('insights.noBest'))}</p>`;

    const terms = ins.terms.length ? `<div class="ins-terms">${ins.terms.map((w) => `<span class="ins-term">${esc(w)}</span>`).join('')}</div>` : '';
    const ignored = ins.ignored.length ? `<p class="muted small">${esc(t('insights.ignored', { list: ins.ignored.join(', ') }))}</p>` : '';
    const sourcesLine = esc(t('insights.sourcesLine', { ok: ins.okCount, total: ins.sourceCount })) +
      (ins.failed.length ? ` · ${esc(t('insights.noAnswer', { list: ins.failed.map((f) => f.name).join(', ') }))}` : '');

    const facts = [`<b>${esc(verdictLabel)}</b> · ${statsHtml()}`];
    if (ins.total) facts.push(esc(t('insights.summary', { rel: num(ins.relevant), n: ins.total, th: R.RELEVANT_THRESHOLD })) + ' ' + esc(t('insights.top', { s: ins.topScore })));
    if (ins.confirmed) facts.push(esc(t('insights.confirmed', { n: ins.confirmed })));
    facts.push(sourcesLine);
    // Phase 3a: estimated (score ≥ 50) and real (👍 / 👎) precision of this search
    const js = window.Judge.summary(window.Judge.marksOf(state.judge, L.qa.normalized));
    const est = L.unique.length ? L.relevant / L.unique.length : null;
    facts.push(js.precision.n
      ? esc(t('judge.insLine', { est: pct(est), real: pct(js.precision.value), n: js.precision.n })) + ' · ' +
        esc(t('judge.insAgree', { c: pct(js.classic.agree), b: pct(js.bm25.agree) }))
      : `<span class="muted">${esc(t('judge.hint'))}</span>`);
    // Phase 4a: measurement; Phase 4b: compare with the previous (different) search
    const prev = cmp.curId ? C.previousOf(cmp.snaps, cmp.curId) : null;
    facts.push(`<span class="ins-links"><button type="button" class="link-btn" data-measure-link>${esc(t('measure.link'))}</button>` +
      (prev ? `<button type="button" class="link-btn" data-compare-link>${esc(t('compare.link'))}</button>` : '') +
      `<button type="button" class="link-btn" data-csv-results>${esc(t('csv.results'))}</button></span>`);   // Phase 4c

    body.innerHTML = `
      <ul class="ins-facts">${facts.map((f) => `<li>${f}</li>`).join('')}</ul>
      ${ins.total ? `
      <div class="ins-block">
        <h3 class="ins-sub">${esc(t('insights.dist'))}</h3>
        <div class="ins-bar" role="img" aria-label="${esc(['high', 'mid', 'low'].map((b) => t('insights.band.' + b) + ': ' + ins.bands[b]).join(', '))}">${bandsHtml}</div>
        <div class="ins-legend">${legendHtml}</div>
      </div>` : ''}
      <div class="ins-cols">
        <div class="ins-block">
          <h3 class="ins-sub">${esc(t('insights.bestSources'))}</h3>
          ${best}
        </div>
        <div class="ins-block">
          <h3 class="ins-sub">${esc(t('insights.query'))}</h3>
          ${terms}${ignored}
        </div>
      </div>
      ${ins.tips.length ? `
      <div class="ins-block ins-tips">
        <h3 class="ins-sub">${esc(t('insights.tips'))}</h3>
        <ul>${ins.tips.map((tip) => `<li>${esc(t(tip.key, tip.params))}</li>`).join('')}</ul>
      </div>` : ''}`;

    body.querySelectorAll('.ins-src').forEach((b) => {
      b.onclick = () => {
        state.filter = b.dataset.src;
        renderResults();
        const tab = document.querySelector('#filterChips .tab.on');
        if (tab) tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      };
    });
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
    const precLabel = t(precTone === 'good' ? 'tone.high' : precTone === 'warn' ? 'tone.medium' : 'tone.low');
    const allOk = L.okCount === L.recs.length;
    const cachedN = L.recs.filter((r) => r.cached).length;   // Phase 2d
    const noNet = cachedN === L.recs.length;                  // every answer from the cache: no network at all
    const cards = [
      { k: t('kpi.totalTime'), v: ms(L.total), s: noNet ? t('kpi.noNetwork') : t('kpi.totalTimeSub', { net: ms(L.netWall), other: ms(L.total - L.netWall) }) },
      { k: t('kpi.firstResult'), v: L.firstAt != null ? ms(L.firstAt) : '—', s: t('kpi.firstResultSub') },
      { k: t('kpi.unique'), v: num(L.unique.length), s: t('kpi.uniqueSub', { n: L.removed }) },
      { k: t('kpi.precision'), v: pct(prec), s: t('kpi.precisionSub', { n: L.relevant, th: R.RELEVANT_THRESHOLD }), tag: toneTag(precTone, precLabel) },
      { k: t('kpi.sources'), v: `${L.okCount}/${L.recs.length}`, s: t(allOk ? 'kpi.sourcesAll' : 'kpi.sourcesPartial') + (cachedN ? ' · ' + t('kpi.fromCache', { n: cachedN }) : ''), tag: toneTag(allOk ? 'good' : 'warn', t(allOk ? 'tone.all' : 'tone.partial')) },
      { k: t('kpi.speedup'), v: speedup ? `${T.fixed(speedup, 1)}×` : '—', s: noNet ? t('kpi.noNetwork') : t('kpi.speedupSub', { t: ms(L.sumDur) }) },
      { k: t('kpi.fastest'), v: L.fastest ? L.fastest.src.name : '—', s: L.fastest ? t('kpi.fastestSub', { t: ms(L.fastest.end - L.fastest.start), name: L.slowest.src.name, t2: ms(L.slowest.end - L.slowest.start) }) : '' }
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
          <div class="stage-name">${esc(t('stage.' + s.key))}</div>
          <div class="stage-bar"><span style="width:${Math.max(2, (s.dur / max) * 100)}%"></span></div>
          <div class="stage-meta"><b>${ms(s.dur)}</b> · ${esc(t('stage.' + s.key + 'Detail', s.params))}</div>
        </div>
      </li>`).join('');
  }

  // ---------- Source report (right column, "Sources" tab) ----------
  function statusBadge(r) {
    if (r.status === 'pending') return `<span class="badge pending"><span class="spin"></span>${esc(t('badge.pending'))}</span>`;
    if (r.status === 'ok' && r.cached) return `<span class="badge cache" title="${esc(t('tip.cached', { age: cacheAge(r.cachedAt) }))}">${ICON.clock}${esc(t('badge.cache'))}</span>`;
    if (r.status === 'ok') return `<span class="badge ok">${ICON.check}${esc(t('badge.ok'))}</span>`;
    if (r.status === 'timeout') return `<span class="badge err" title="${esc(errText(r.errorInfo))}">${ICON.clock}${esc(t('badge.timeout'))}</span>`;
    return `<span class="badge err" title="${esc(errText(r.errorInfo))}">${ICON.x}${esc(t('badge.error'))}</span>`;
  }

  /** Inside of a source row that is waiting for its answer */
  function pendingInner(s) {
    return `
        <div class="src-top">
          <i class="sw" style="background:${s.color}"></i>
          <span class="src-name">${esc(s.name)}<small>${esc(s.host)}</small></span>
          ${statusBadge({ status: 'pending' })}
        </div>`;
  }

  function renderPendingRows(active) {
    $('#srcBody').innerHTML = active.map((s) => `
      <li class="src-item" id="row-${s.id}">${pendingInner(s)}
      </li>`).join('');
  }

  function rowHtml(r) {
    if (r.extra) return extraRowHtml(r);   // Phase 3b-2
    if (state.retryPending && state.retryPending.has(r.src.id)) return pendingInner(r.src);   // being retried
    const n = r.items.length;
    const avg = n ? r.items.reduce((a, b) => a + b.score, 0) / n : null;
    const rel = n ? r.items.filter((x) => x.score >= R.RELEVANT_THRESHOLD).length / n : null;
    const dur = r.end - r.start;
    const cell = (key, value) => `<div>${esc(t(key))}<b>${value}</b></div>`;
    return `
      <div class="src-top">
        <i class="sw" style="background:${r.src.color}"></i>
        <span class="src-name">${esc(r.src.name)}<small>${esc(r.src.host)}</small></span>
        <span class="src-time">${ms(dur)}</span>
        ${statusBadge(r)}
      </div>
      ${r.cached ? `<div class="src-note">${esc(t('src.cachedNote', { age: cacheAge(r.cachedAt) }))}</div>` : ''}
      ${r.errorInfo ? `<div class="err-text">${esc(errText(r.errorInfo))}</div>` : ''}
      ${window.Retry.isFailed(r) && !state.pending ? `<button type="button" class="link-btn quiet retry-row" data-retry="${esc(r.src.id)}">${esc(t('retry.one'))}</button>` : ''}
      <div class="src-grid">
        ${cell('src.http', r.http ?? '—')}
        ${cell('src.firstByte', r.headersAt ? ms(r.headersAt - r.start) : '—')}
        ${cell('src.size', kb(r.bytes))}
        ${cell('src.results', n)}
        ${cell('src.matches', num(r.totalHits))}
        ${cell('src.avgScore', avg == null ? '—' : t('fmt.percent', { v: avg.toFixed(0) }))}
        ${cell('src.relevant', pct(rel))}
        ${r.serverMs != null ? cell('src.server', esc(t('unit.ms', { v: r.serverMs }))) : ''}
      </div>`;
  }

  /** Phase 3b-2: the extra request for "Did you mean?": not a source, no results, not scored or counted */
  function extraRowHtml(r) {
    const cell = (key, value) => `<div>${esc(t(key))}<b>${value}</b></div>`;
    return `
      <div class="src-top">
        <i class="sw" style="background:${r.src.color}"></i>
        <span class="src-name">${esc(r.src.name)}<small>${esc(r.src.host)}</small></span>
        <span class="src-time">${ms(r.end - r.start)}</span>
        ${statusBadge(r)}
      </div>
      <div class="src-note">${esc(t('extra.note'))}${r.cached ? ' ' + esc(t('src.cachedNote', { age: cacheAge(r.cachedAt) })) : ''}</div>
      ${r.errorInfo ? `<div class="err-text">${esc(errText(r.errorInfo))}</div>` : ''}
      <div class="src-grid">
        ${cell('src.http', r.http ?? '—')}
        ${cell('src.firstByte', r.headersAt ? ms(r.headersAt - r.start) : '—')}
        ${cell('src.size', kb(r.bytes))}
        ${cell('extra.records', r.count ?? 0)}
      </div>`;
  }

  function updateRow(r) {
    if (state.pending) state.pending.done[r.src.id] = r;   // kept for redrawing after a language change
    const li = document.getElementById(`row-${r.src.id}`);
    if (li) li.innerHTML = rowHtml(r);
  }

  function renderSourceTable(recs) {
    $('#srcBody').innerHTML = recs.map((r) => `<li class="src-item" id="row-${r.src.id}">${rowHtml(r)}</li>`).join('') + pvRowHtml();
  }

  // ---------- Network timeline (right column, "Timeline" tab) ----------
  function renderWaterfall(recs) {
    const maxEnd = Math.max(...recs.map((r) => r.end), 1);
    const scale = (v) => (v / maxEnd) * 100;
    const ticks = 4;
    const axis = Array.from({ length: ticks + 1 }, (_, i) => `<span style="left:${(i / ticks) * 100}%">${ms((maxEnd * i) / ticks)}</span>`).join('');

    const rows = recs.map((r, idx) => {
      let segs = '';
      if (r.cached) {
        segs += `<span class="seg seg-cache" style="left:${scale(r.start)}%"></span>`;   // Phase 2d: no network request
      } else if (r.status === 'ok') {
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
          <div class="wf-val">${r.cached ? `<span class="wf-cache">${esc(t('badge.cache'))}</span>` : ms(r.end - r.start)}</div>
        </div>`;
    }).join('');

    $('#waterfall').innerHTML = `${rows}<div class="wf-axis"><div></div><div class="wf-ticks">${axis}</div><div></div></div>${pvTimelineHtml()}`;

    const tip = $('#tooltip');
    $('#waterfall').querySelectorAll('.wf-row').forEach((row) => {   // Phase 5a: not the image rows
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
    lines.push(esc(t('tip.started', { t: ms(r.start) })));
    if (r.cached) {
      lines.push(esc(t('tip.cached', { age: cacheAge(r.cachedAt) })));
      lines.push(`<span class="muted">${esc(t('tip.cacheNote'))}</span>`);
    } else if (r.status === 'ok') {
      lines.push(esc(t('tip.wait', { t: ms(r.headersAt - r.start) })));
      lines.push(esc(t('tip.download', { t: ms(r.bodyAt - r.headersAt), size: kb(r.bytes) })));
      lines.push(esc(t('tip.processing', { t: ms(r.end - r.bodyAt) })));
    } else {
      lines.push(`<span class="err-text">${esc(errText(r.errorInfo))}</span>`);
    }
    if (r.net) {
      if (r.net.hidden) lines.push(`<span class="muted">${esc(t('tip.netHidden'))}</span>`);
      else lines.push(`DNS ${ms(r.net.dns)} · TCP ${ms(r.net.tcp)} · TLS ${ms(r.net.tls)}${r.net.protocol ? ' · ' + esc(r.net.protocol) : ''}`);
    }
    lines.push(`<b>${esc(t('tip.total', { t: ms(r.end - r.start) }))}</b>`);
    return lines.join('<br>');
  }

  // ---------- Result list (center column) ----------
  // Phase 2b: "All" + the 3 sources with the most results as tabs; the others in the "More ▾" list.
  // A click on any of them filters the results (see the listeners at the end).
  function renderFilterChips() {
    const L = state.last;
    const counts = {};
    L.unique.forEach((x) => (counts[x.sourceId] = (counts[x.sourceId] || 0) + 1));
    const srcTabs = L.recs.filter((r) => counts[r.src.id]).map((r) => ({ id: r.src.id, name: r.src.name, color: r.src.color, n: counts[r.src.id] }));
    // v1.2: at most 3 source tabs, and only as many as fit on one line without being cut
    // (on a phone a tab that does not fit goes into the "More ▾" list)
    const box = $('#filterChips');
    let n = Math.min(3, srcTabs.length);
    drawChips(L, srcTabs, n);
    while (n > 0 && box.clientWidth > 0 && box.scrollWidth > box.clientWidth + 1) drawChips(L, srcTabs, --n);
  }

  function drawChips(L, srcTabs, n) {
    const { shown, more } = window.Menu.splitTop(srcTabs, n);
    const btn = (c, cls) => {
      const on = state.filter === c.id;
      return `<button type="button" class="${cls}${on ? ' on' : ''}" data-filter="${esc(c.id)}" aria-pressed="${on}">` +
        `${c.color ? `<i class="sw" style="background:${c.color}"></i>` : ''}${esc(c.name)} <span class="count">${c.n}</span></button>`;
    };
    $('#filterChips').innerHTML = [{ id: 'all', name: t('filter.all'), color: null, n: L.unique.length }].concat(shown).map((c) => btn(c, 'tab')).join('');
    $('#moreSrc').innerHTML = more.map((c) => btn(c, 'menu-item src-pick')).join('');
    $('#moreSrcWrap').hidden = !more.length;
    // When the selected source is in the list, the button shows its name
    const picked = more.find((c) => c.id === state.filter);
    $('#moreSrcBtn').classList.toggle('on', !!picked);
    $('#moreSrcText').textContent = picked ? picked.name : t('filter.more');
  }

  /** The small dot on "Filter" shows that the sort or "Relevant only" is not the default */
  function syncFilterDot() {
    $('#filterDot').hidden = $('#sortBy').value === 'score' && !$('#onlyRelevant').checked && state.method === 'classic';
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

  // Phase 2d: the key of a result on the screen = the address key of the deduplication
  const keyOf = (x) => R.normalizeUrl(x.url);
  let cardSeq = 0;

  /** The results to show, with the source tab, "Relevant only" and the sort applied */
  function visibleList() {
    const L = state.last;
    if (!L) return [];
    let list = L.unique.slice();
    if (state.filter !== 'all') list = list.filter((x) => x.sourceId === state.filter);
    if ($('#onlyRelevant').checked) list = list.filter((x) => x.score >= R.RELEVANT_THRESHOLD);
    if ($('#sortBy').value === 'source') {
      const order = SOURCES.map((s) => s.id);
      list.sort((a, b) => order.indexOf(a.sourceId) - order.indexOf(b.sourceId) || a.rank - b.rank);
    }
    return list;
  }

  /**
   * Draws the result list.
   *   opts.live: while results arrive (and at the end when the reader is busy):
   *              the cards on screen keep their order; new ones go to their place
   *              by score, never above what the reader has seen (js/stream.js).
   *   otherwise: the full order. Cards that stay are moved, not drawn again.
   */
  function renderResults(opts = {}) {
    const L = state.last;
    if (!L) return;
    renderFilterChips();
    let list = visibleList();
    if (opts.live && $('#sortBy').value === 'score') {
      const shown = Array.prototype.map.call($('#results').children, (li) => li.dataset.key).filter(Boolean);
      list = window.Stream.place(shown, list, protectCount(), keyOf);
    }
    if (!opts.live) state.sortPending = false;

    if (!list.length) {
      // While the first answers are still coming, the list stays empty (no "no results" yet)
      $('#results').innerHTML = L.live && !L.unique.length ? '' : `<li class="empty-msg">${esc(t(L.unique.length ? 'results.emptyFilter' : 'results.empty'))}</li>`;
      return;
    }
    renderCards(list);
  }

  /** Puts the cards in the given order, keeping the cards that are already there (focus, open score) */
  function renderCards(list) {
    const ol = $('#results');
    const old = new Map();
    Array.prototype.slice.call(ol.children).forEach((li) => { if (li.dataset.key) old.set(li.dataset.key, li); else li.remove(); });
    let prev = null;
    list.forEach((x) => {
      const k = keyOf(x);
      let li = old.get(k);
      if (li) {
        old.delete(k);
        if (li.dataset.sig !== cardSig(x)) fillCard(li, x);
      } else {
        li = document.createElement('li');
        li.className = 'result';
        li.dataset.key = k;
        li.dataset.wid = 'why-' + (++cardSeq);
        fillCard(li, x);
      }
      const at = prev ? prev.nextSibling : ol.firstChild;
      if (at !== li) ol.insertBefore(li, at);
      prev = li;
    });
    old.forEach((li) => li.remove());
  }

  /** What a card shows: when this changes, the card is drawn again */
  const cardSig = (x) => [x.score, x.method, x.sourceId, (x.alsoIn || []).join(','), T.getLang(), markOf(x)].join('|');

  // ---------- Phase 3a: 👍 / 👎 (js/judge.js) ----------
  /** The user's mark on a result in this search: 1, -1 or 0 */
  const markOf = (x) => (state.last ? window.Judge.get(state.judge, state.last.qa.normalized, keyOf(x)) : 0);
  function judgeButtons(x) {
    const m = markOf(x);
    const btn = (vote, cls, key) => `<button type="button" class="jbtn ${cls}${m === vote ? ' on' : ''}" data-vote="${vote}" aria-pressed="${m === vote}" aria-label="${esc(t(key))}" title="${esc(t(key))}">${ICON.thumb}</button>`;
    return `<span class="judge${m ? ' marked' : ''}" role="group" aria-label="${esc(t('judge.group'))}">${btn(1, 'up', 'judge.up')}${btn(-1, 'down', 'judge.down')}</span>`;
  }
  /** Sets / takes away a mark. The score and the order of the results do not change. */
  function judgeResult(li, vote) {
    const L = state.last;
    const x = L && L.unique.find((it) => keyOf(it) === li.dataset.key);
    if (!x) return;
    state.judge = window.Judge.toggle(state.judge, {
      query: L.qa.normalized, raw: L.qa.raw, url: keyOf(x), vote,
      classic: x.classicScore, bm25: x.bm25Score, title: titleText(x), now: Date.now()
    });
    window.Judge.save(window.localStorage, state.judge);
    const m = markOf(x);
    li.querySelectorAll('.jbtn').forEach((b) => {
      const on = +b.dataset.vote === m;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    li.querySelector('.judge').classList.toggle('marked', !!m);
    li.dataset.sig = cardSig(x);
    log(t(m ? 'log.judged' : 'log.unjudged', { title: titleText(x), mark: m === 1 ? '+1' : '−1' }), 'dim');
    if (L.total != null) { saveSnapshot(true); renderInsights(); renderHistory(); }   // Phase 4b: real precision in the record
    renderJudge();
  }
  /** The same search again: marked results that came back get today's two scores */
  function refreshJudge() {
    const L = state.last;
    if (!L) return;
    const next = window.Judge.refresh(state.judge, L.qa.normalized, L.unique.map((x) => ({ url: keyOf(x), classic: x.classicScore, bm25: x.bm25Score })));
    if (next !== state.judge) { state.judge = next; window.Judge.save(window.localStorage, state.judge); }
  }

  /** "Evaluation" tab: this search, all marked searches (2 × 2 tables), the list, "Clear marks" */
  function renderJudge() {
    const J = window.Judge;
    const all = J.allMarks(state.judge);
    const L = state.last;
    const mine = L ? J.marksOf(state.judge, L.qa.normalized) : [];
    const searches = J.list(state.judge);
    $('#judgeEmpty').hidden = all.length > 0;
    $('#clearJudge').hidden = !all.length;
    const block = (title, marks, sub) => {
      const s = J.summary(marks);
      return `<div class="judge-block">
        <h3 class="judge-sub">${esc(title)}</h3>
        <p class="judge-line">${esc(sub)}${esc(t('judge.realLine', { p: pct(s.precision.value), n: s.precision.n, up: num(s.precision.up), down: num(s.precision.down) }))}</p>
        <div class="judge-tables">${confTable(t('scoring.classic'), s.classic)}${confTable('BM25', s.bm25)}</div>
      </div>`;
    };
    let html = '';
    if (L && L.total != null) {
      html += mine.length ? block(t('judge.thisSearch', { q: L.qa.raw }), mine, '')
        : `<div class="judge-block"><h3 class="judge-sub">${esc(t('judge.thisSearch', { q: L.qa.raw }))}</h3><p class="muted small">${esc(t('judge.hint'))}</p></div>`;
    }
    if (all.length) html += block(t('judge.allSearches'), all, t('judge.searchCount', { n: searches.length }) + ' · ');
    if (searches.length) {
      html += `<div class="judge-block"><h3 class="judge-sub">${esc(t('judge.listTitle'))}</h3><ul class="history judge-list">${searches.map((s, i) => `
        <li><button type="button" data-j="${i}" title="${esc(t('history.again'))}">
          <span class="h-q">${esc(s.q)}</span><span class="h-t">${esc(pct(s.precision.value))}</span>
          <span class="h-m">${esc(t('judge.listLine', { n: s.precision.n, c: pct(s.classic.agree), b: pct(s.bm25.agree) }))}</span>
        </button></li>`).join('')}</ul></div>`;
    }
    $('#judgeBody').innerHTML = html;
    document.querySelectorAll('#judgeBody .judge-list button').forEach((b) => {
      b.onclick = () => runAgain(searches[+b.dataset.j].q);
    });
  }
  /** 2 × 2: the score's guess (rows) against the user (columns), and the agreement */
  function confTable(name, c) {
    return `<table class="conf">
      <caption>${esc(name)} · ${esc(t('judge.agree', { p: pct(c.agree) }))}</caption>
      <thead><tr><th scope="col"><span class="sr-only">${esc(t('judge.guess'))}</span></th><th scope="col">${esc(t('judge.userUp'))}</th><th scope="col">${esc(t('judge.userDown'))}</th></tr></thead>
      <tbody>
        <tr><th scope="row">${esc(t('judge.guessUp', { th: window.Judge.THRESHOLD }))}</th><td class="ok" title="${esc(t('judge.tp'))}">${num(c.tp)}</td><td class="no" title="${esc(t('judge.fp'))}">${num(c.fp)}</td></tr>
        <tr><th scope="row">${esc(t('judge.guessDown', { th: window.Judge.THRESHOLD }))}</th><td class="no" title="${esc(t('judge.fn'))}">${num(c.fn)}</td><td class="ok" title="${esc(t('judge.tn'))}">${num(c.tn)}</td></tr>
      </tbody>
    </table>`;
  }

  // Phase 2b card: "Source · address" / title + small score / snippet (2 lines).
  // The info line shows on hover, on keyboard focus and when "Why N points?" is open.
  // The score is the button that opens "Why N points?".
  function fillCard(li, x) {
    const L = state.last;
    const open = li.classList.contains('why-open');
    const ae = document.activeElement;
    const focus = li.contains(ae) ? (ae.classList.contains('score') ? '.score' : ae.classList.contains('r-title') ? '.r-title' : null) : null;
    const id = li.dataset.wid;
    const meta = metaText(x);
    li.dataset.sig = cardSig(x);
    li.innerHTML = `
        <div class="r-src"><i class="sw" style="background:${x.color}"></i><span class="r-src-name">${esc(x.sourceName)}</span><span class="r-dot" aria-hidden="true">·</span><span class="r-url">${esc(breadcrumb(x.url))}</span></div>
        <div class="r-head">
          <a class="r-title" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(titleText(x))}</a>
          <button type="button" class="score ${scoreTone(x.score)}" aria-expanded="${open}" aria-controls="${id}" aria-label="${esc(t('results.why', { n: x.score }))}" title="${esc(t('results.scoreTitle'))}">${esc(t('results.matchBadge', { n: x.score }))}</button>
          ${judgeButtons(x)}
        </div>
        ${R.matchedNameOf(x) ? `<p class="r-match">${esc(t('results.matchedName'))} <span${x.matchedLang ? ` lang="${esc(x.matchedLang)}"` : ''}>${esc(x.matchedName)}</span></p>` : ''}
        ${x.snippet ? `<p class="r-snippet">${highlight(snippetText(x), L.qa)}</p>` : ''}
        <div class="r-meta">
          <span>${esc(t('results.sourceRank', { n: x.rank }))}</span>
          ${meta ? `<span>${esc(meta)}</span>` : ''}
          ${x.alsoIn && x.alsoIn.length ? `<span class="also">${esc(t('results.alsoIn', { list: x.alsoIn.join(', ') }))}</span>` : ''}
        </div>
        <div class="why" id="${id}"${open ? '' : ' hidden'}>
          <p class="why-title">${esc(t('results.why', { n: x.score }))}${x.method === 'bm25' ? ' · BM25' : ''}</p>
          <table>
            ${x.breakdown.map((b) => `
              <tr>
                <td>${esc(b.key ? t(b.key) : b.termKey ? t(b.termKey, { term: b.label }) : b.label)}</td>
                <td class="bar-cell"><span class="mini-bar"><span style="width:${b.max ? Math.min(100, (b.value / b.max) * 100) : 0}%"></span></span></td>
                <td class="num">${T.fixed(b.value, 1)} / ${Number.isInteger(b.max) ? b.max : T.fixed(b.max, 1)}</td>
                <td class="muted small">${esc(b.detailKey ? t(b.detailKey, b.numParams ? numParams(b.params) : b.params) : b.detail)}</td>
              </tr>`).join('')}
          </table>
          ${x.matchedUsed ? `<p class="why-note muted small">${esc(t('score.matchedUsed', { name: x.matchedUsed }))}</p>` : ''}
          ${x.method === 'bm25' ? `<p class="why-note muted small">${esc(t('bm25.note'))}</p>` : ''}
        </div>
        ${inlineHtml(x, id)}`;
    if (focus) { const f = li.querySelector(focus); if (f) f.focus({ preventScroll: true }); }
  }

  /** Numbers in a breakdown text, in the language's format: 1.85 / 1,85 (whole numbers stay whole) */
  function numParams(p) {
    const out = {};
    Object.entries(p || {}).forEach(([k, v]) => { out[k] = typeof v === 'number' ? (Number.isInteger(v) ? T.num(v) : T.fixed(v, 2)) : v; });
    return out;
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

  // Runs a search again from the history; the drawer closes so the results are in view
  function runAgain(q) { drawer.close(); $('#q').value = q; syncClear(); search(q); }

  function renderHistory() {
    const has = state.history.length > 0;
    $('#historyEmpty').hidden = has;
    $('#tab-history').classList.toggle('is-empty', !has);   // hidden in the pinned left column when empty
    $('#recentHome').hidden = !has;

    // Phase 4b: a row whose search left a record gets a "Compare" box (older rows: none)
    const full = cmp.sel.length >= 2;
    const used = new Set();
    $('#historyBody').innerHTML = state.history.map((h, i) => {
      const s = snapOfRow(h);
      const sid = s && !used.has(s.id) ? (used.add(s.id), s.id) : null;
      const on = sid && cmp.sel.includes(sid);
      return `
      <li${sid ? ' class="has-cmp"' : ''}><button type="button" data-i="${i}" title="${esc(t('history.again'))}">
        <span class="h-q">${esc(h.q)}</span><span class="h-t">${ms(h.total)}</span>
        <span class="h-m">${esc(t('history.line', { n: num(h.unique), p: pct(h.precision), ok: h.ok, time: h.time }))}</span>
      </button>${sid ? `<label class="h-cmp"><input type="checkbox" data-sid="${esc(sid)}"${on ? ' checked' : ''}${full && !on ? ' disabled' : ''}
        aria-label="${esc(t('compare.labelFor', { q: h.q }))}" /><span aria-hidden="true">${esc(t('compare.label'))}</span></label>` : ''}</li>`;
    }).join('');
    renderCompare();
    document.querySelectorAll('#historyBody button').forEach((b) => {
      b.onclick = () => runAgain(state.history[+b.dataset.i].q);
    });

    // Home page: unique recent queries as chips
    const seen = new Set();
    const recent = state.history.filter((h) => !seen.has(h.q) && seen.add(h.q)).slice(0, 4);   // Phase 2a: at most 4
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

  // ---------- "Behind the scenes" drawer (js/drawer.js) ----------
  // Overview, Pipeline, Timeline, Sources, System log and History, in one drawer.
  // The panels keep their ids, so the functions above draw them as before.
  const drawer = window.Drawer.create({
    root: document.body,
    drawer: $('#drawer'),
    backdrop: $('#drawerBackdrop'),
    openBtn: $('#openDrawer'),
    closeBtn: $('#closeDrawer'),
    pinInput: $('#pinPanels'),
    drawerHost: $('#drawerBody'),
    sideHost: $('#sideLeft'),
    tabButton: (name) => $(`#t-${name}`),
    tabBody: (name) => $(`#tab-${name}`),
    onTab: (name) => {
      $('#tooltip').hidden = true;
      if (name === 'log') logEl.scrollTop = logEl.scrollHeight;
    }
  });

  // ---------- Phase 3c: preview (js/preview.js) ----------
  const PV = window.Preview;
  /** Panel on the right (wide screen, simple view, a mouse) or the "Preview" button inside each result */
  const panelMode = () => window.matchMedia(PV.PANEL_MEDIA).matches && !document.body.classList.contains('is-pinned');
  const itemByKey = (key) => (state.last && state.last.unique ? state.last.unique.find((x) => keyOf(x) === key) : null) || null;
  const pvSrc = (lang) => SOURCES.find((x) => x.id === (lang === 'tr' ? 'wiki-tr' : 'wiki-en'));

  /**
   * The Wikipedia summary of a page: this page's memory, the cache, or ONE request (page/summary).
   * → a promise of the summary, or of null (error or nothing useful: the preview then shows what is known).
   */
  function getSummary(w) {
    const k = PV.cacheKey(w);
    if (pvMemo.has(k)) return pvMemo.get(k);
    const logArr = state.pvLog;
    const rec = { title: w.title, lang: w.lang, status: 'pending' };
    logArr.push(rec);
    const done = (sum) => { pvDone.set(k, sum); refreshPvBehind(); return sum; };
    const hit = pvCache.get('summary', k);
    if (hit) {
      Object.assign(rec, { status: 'ok', cached: true, cachedAt: hit.t, bytes: hit.v.bytes });
      log(t('log.previewCache', { title: w.title, age: cacheAge(hit.t) }), 'ok');
      const p = Promise.resolve(done(hit.v.s || null));
      pvMemo.set(k, p);
      return p;
    }
    const url = PV.summaryUrl(w);
    const p = (async () => {
      const t1 = performance.now();
      const ctrl = new AbortController();
      const timeoutMs = Number($('#timeout').value);
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      log(t('log.previewRequest', { host: `${w.lang}.wikipedia.org`, title: w.title }), 'req');
      try {
        const res = await fetch(url, { signal: ctrl.signal });
        rec.http = res.status;
        const text = await res.text();
        rec.bytes = new Blob([text]).size;
        if (!res.ok) { const e = new Error(`HTTP ${res.status}`); e.info = { key: 'error.http', params: { code: res.status } }; throw e; }
        const sum = PV.parseSummary(JSON.parse(text));
        rec.status = 'ok';
        rec.dur = performance.now() - t1;
        pvCache.set('summary', k, { s: sum, bytes: rec.bytes });
        log(t('log.previewResponse', { http: rec.http, size: kb(rec.bytes), title: w.title, t: ms(rec.dur) }), 'ok');
        return done(sum);
      } catch (err) {
        rec.status = 'error';
        rec.dur = performance.now() - t1;
        rec.errorInfo = err.name === 'AbortError' ? { key: 'error.timeout', params: { s: timeoutMs / 1000 } }
          : err.info || (err.message === 'Failed to fetch' ? { key: 'error.network' } : { raw: err.message });
        log(t('log.previewError', { title: w.title, error: errText(rec.errorInfo) }), 'err');
        pvMemo.delete(k);   // asked again next time
        return done(null);
      } finally {
        clearTimeout(timer);
      }
    })();
    pvMemo.set(k, p);
    return p;
  }

  /** What a preview shows (panel and inside the result). sum: the Wikipedia summary, if any */
  function previewBody(x, inPanel) {
    const w = PV.wikiOf(x);
    const k = w && PV.cacheKey(w);
    const sum = w && pvDone.has(k) ? pvDone.get(k) : null;
    const loading = !!w && !pvDone.has(k);
    const meta = metaText(x);
    const label = (b) => (b.key ? t(b.key) : b.termKey ? t(b.termKey, { term: b.label }) : b.label);
    const parts = PV.topParts(x.breakdown, 3).map((b) => `${label(b)} ${T.fixed(b.value, 0)}`).join(' · ');
    const thumb = sum && sum.thumb ? sum.thumb : null;
    const th = thumb && thumb.width ? Math.round((72 * thumb.height) / thumb.width) : 72;
    return `
      ${inPanel ? `<div class="r-src"><i class="sw" style="background:${x.color}"></i><span class="r-src-name">${esc(x.sourceName)}</span><span class="r-dot" aria-hidden="true">·</span><span class="r-url">${esc(breadcrumb(x.url))}</span></div>
        <a class="pv-title" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(titleText(x))}</a>` : ''}
      ${sum ? `<div class="pv-wiki">${thumb ? `<img class="pv-thumb" src="${esc(thumb.src)}" alt="" width="72" height="${th}" loading="lazy" decoding="async">` : ''}<p class="pv-text">${esc(sum.text)}</p></div>
        <p class="pv-from">${esc(t('preview.fromWiki', { name: pvSrc(w.lang).name }))}</p>`
        : x.snippet ? `<p class="pv-text">${esc(snippetText(x))}</p>` : ''}
      ${loading ? `<p class="pv-loading">${esc(t('preview.loading'))}</p>` : ''}
      ${R.matchedNameOf(x) ? `<p class="pv-meta">${esc(t('results.matchedName'))} ${esc(x.matchedName)}</p>` : ''}
      <p class="pv-meta">${[t('results.sourceRank', { n: x.rank }), meta, x.alsoIn && x.alsoIn.length ? t('results.alsoIn', { list: x.alsoIn.join(', ') }) : ''].filter(Boolean).map(esc).join(' · ')}</p>
      <p class="pv-score">${esc(t('preview.score', { n: x.score, method: t('scoring.' + (x.method || 'classic')) }))}${parts ? ': ' + esc(parts) : ''}</p>`;
  }
  /** Fetches the summary (Wikipedia only) and redraws the previews of that result when it arrives */
  function loadSummary(x) {
    const w = PV.wikiOf(x);
    if (!w || pvDone.has(PV.cacheKey(w))) return;
    const key = keyOf(x);
    getSummary(w).then(() => {
      if (state.preview === key) renderPanel();
      if (state.inlineOpen.has(key)) {
        const li = [...$('#results').children].find((e) => e.dataset.key === key);
        const box = li && li.querySelector('.pv-inline');
        const y = itemByKey(key);
        if (box && y) box.innerHTML = previewBody(y, false);
      }
    });
  }

  // Panel (wide screens)
  const hover = PV.createHover({ setTimer: (f, d) => setTimeout(f, d), clearTimer: (id) => clearTimeout(id), show: (key) => { state.preview = key; renderPanel(); } });
  function renderPanel() {
    const box = $('#preview');
    const x = state.preview ? itemByKey(state.preview) : null;
    if (!x || !panelMode()) { box.hidden = true; box.innerHTML = ''; return; }
    box.innerHTML = `<div class="pv-head"><span class="pv-label" id="pvLabel">${esc(t('preview.label'))}</span>
      <button type="button" class="icon-btn pv-close" id="pvClose" aria-label="${esc(t('preview.close'))}" title="${esc(t('preview.close'))}">${ICON.x}</button></div>
      <div class="pv-body">${previewBody(x, true)}</div>`;
    box.hidden = false;
    loadSummary(x);
  }
  function closePanel() {
    hover.reset();
    state.preview = null;
    const box = $('#preview');
    box.hidden = true; box.innerHTML = '';
  }
  let hoverLi = null;
  $('#results').addEventListener('mouseover', (e) => {
    if (!panelMode()) return;
    const li = e.target.closest('li.result');
    if (li === hoverLi) return;
    hoverLi = li;
    if (li) hover.enter(li.dataset.key); else hover.leave();
  });
  $('#results').addEventListener('mouseleave', () => { hoverLi = null; hover.leave(); });
  $('#results').addEventListener('focusin', (e) => {
    if (!panelMode()) return;
    const li = e.target.closest('li.result');
    if (li && li.dataset.key) hover.focus(li.dataset.key);
  });
  $('#preview').addEventListener('click', (e) => { if (e.target.closest('#pvClose')) closePanel(); });
  // A picture that does not load is removed silently (the text stays)
  document.addEventListener('error', (e) => { if (e.target && e.target.classList && e.target.classList.contains('pv-thumb')) e.target.remove(); }, true);
  window.addEventListener('resize', () => { if (state.preview) renderPanel(); });
  $('#pinPanels').addEventListener('change', () => { if (state.preview) renderPanel(); });

  // Inside the result (narrow screens): the "Preview" button opens / closes it
  function inlineHtml(x, id) {
    const open = state.inlineOpen.has(keyOf(x));
    return `<div class="r-actions"><button type="button" class="pv-btn" aria-expanded="${open}" aria-controls="${id}-pv">${esc(t(open ? 'preview.hide' : 'preview.open'))}</button>${sayHtml(x)}</div>
        <div class="pv-inline" id="${id}-pv"${open ? '' : ' hidden'}>${open ? previewBody(x, false) : ''}</div>`;
  }
  $('#results').addEventListener('click', (e) => {
    const b = e.target.closest('.pv-btn');
    if (!b) return;
    const li = b.closest('li.result');
    const x = li && itemByKey(li.dataset.key);
    if (!x) return;
    const key = li.dataset.key;
    const open = !state.inlineOpen.has(key);
    if (open) state.inlineOpen.add(key); else state.inlineOpen.delete(key);
    const box = li.querySelector('.pv-inline');
    box.innerHTML = open ? previewBody(x, false) : '';
    box.hidden = !open;
    b.setAttribute('aria-expanded', String(open));
    b.textContent = t(open ? 'preview.hide' : 'preview.open');
    if (open) loadSummary(x);
  });

  // ---------- Phase 7b: reading a result aloud ----------
  // js/speak.js cleans the text, picks the language and talks to speechSynthesis.
  // One reading at a time; another card, a new search, the home page and a tab change stop it.
  const SAY = { key: '', session: null, on: !!(window.Speak && window.Speak.isSupported(window)) };
  const SAY_ICON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
  const STOP_ICON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.5"/></svg>';
  function sayInner(on) { return `${on ? STOP_ICON : SAY_ICON}<span>${esc(t(on ? 'say.stop' : 'say.read'))}</span>`; }
  function sayHtml(x) {
    if (!SAY.on) return '';
    const on = SAY.key === keyOf(x);
    return `<button type="button" class="say-btn" aria-pressed="${on}" title="${esc(t(on ? 'say.stopLabel' : 'say.readLabel'))}">${sayInner(on)}</button>`;
  }
  function sayMark(key, on) {
    const li = key && [...$('#results').children].find((n) => n.dataset.key === key);
    const b = li && li.querySelector('.say-btn');
    if (!b) return;
    b.setAttribute('aria-pressed', String(on));
    b.title = t(on ? 'say.stopLabel' : 'say.readLabel');
    b.innerHTML = sayInner(on);
  }
  function sayStop(quiet) {
    if (!SAY.key) return;
    const key = SAY.key;
    SAY.key = '';
    if (SAY.session) SAY.session.stop();
    SAY.session = null;
    sayMark(key, false);
    if (!quiet) log(t('log.sayStop'), 'dim');
  }
  function sayStart(x, key) {
    sayStop(true);
    const text = window.Speak.readText(titleText(x), snippetText(x));
    const lang = window.Speak.langOf(text, x.sourceId);
    SAY.key = key;
    sayMark(key, true);
    log(t('log.sayStart', { lang, title: titleText(x) }), 'req');
    SAY.session = window.Speak.say({
      win: window, text, lang,
      onEnd(reason) {
        if (SAY.key !== key) return;
        SAY.key = ''; SAY.session = null;
        sayMark(key, false);
        log(t(reason === 'error' ? 'log.sayError' : 'log.sayEnd'), reason === 'error' ? 'err' : 'ok');
      },
    });
  }
  $('#results').addEventListener('click', (e) => {
    const b = e.target.closest('.say-btn');
    if (!b) return;
    const li = b.closest('li.result');
    const x = li && itemByKey(li.dataset.key);
    if (!x) return;
    if (SAY.key === li.dataset.key) sayStop(); else sayStart(x, li.dataset.key);
  });
  // On a phone, focus inside a card opens its info line, which pushes the button down
  // between the finger going down and the click: the tap would be lost. The button
  // therefore does not take the focus from a finger or a mouse (the keyboard still reaches it).
  $('#results').addEventListener('mousedown', (e) => { if (e.target.closest('.say-btn')) e.preventDefault(); });
  window.addEventListener('pagehide', () => sayStop(true));

  // Behind the scenes: the preview requests, apart from the 8 sources (not scored, not counted)
  function pvRowHtml() {
    const L = state.pvLog;
    if (!L.length) return '';
    const net = L.filter((r) => !r.cached), cached = L.length - net.length, errs = L.filter((r) => r.status === 'error').length;
    const bytes = L.reduce((a, r) => a + (r.cached ? 0 : r.bytes || 0), 0);
    const durs = net.filter((r) => r.dur != null).map((r) => r.dur);
    const cell = (key, value) => `<div>${esc(t(key))}<b>${value}</b></div>`;
    return `<li class="src-item" id="row-preview">
      <div class="src-top">
        <i class="sw" style="background:${pvSrc('en').color}"></i>
        <span class="src-name">${esc(t('preview.srcName'))}<small>tr / en.wikipedia.org</small></span>
        ${durs.length ? `<span class="src-time">${ms(durs.reduce((a, v) => a + v, 0) / durs.length)}</span>` : ''}
      </div>
      <div class="src-note">${esc(t('preview.note'))}</div>
      <div class="src-grid">
        ${cell('preview.requests', net.length)}
        ${cell('preview.fromCache', cached)}
        ${cell('preview.errors', errs)}
        ${cell('src.size', kb(bytes))}
      </div></li>`;
  }
  function pvTimelineHtml() {
    const L = state.pvLog;
    if (!L.length) return '';
    return `<div class="pv-reqs"><p class="pv-reqs-title">${esc(t('preview.timelineTitle'))}</p><ul>${L.map((r) => `
      <li><span class="pv-req-name"><i class="sw" style="background:${pvSrc(r.lang).color}"></i>${esc(r.title)}</span>
        <span class="pv-req-val">${r.status === 'pending' ? '…' : r.cached ? esc(t('badge.cache')) : r.status === 'error' ? esc(t('badge.error')) : ms(r.dur)}</span></li>`).join('')}</ul></div>`;
  }
  function refreshPvBehind() {
    const L = state.last;
    if (!L || L.total == null || state.busy) return;
    renderSourceTable(withExtra(L));
    renderWaterfall(withExtra(L));
  }

  // ---------- Search box helpers ----------
  // ---------- Phase 4a: measurement lab (js/measure.js + js/stats.js) ----------
  // "Measure 5×" asks the sources of the search on the screen again, 5 rounds, without
  // the cache. Nothing of the search changes: state.last, the results, 👍 / 👎 and the
  // address are not touched; only the table in Sources and two log lines are new.
  const M = window.Measure;
  const meas = { running: false, ctrl: null, round: 0, more: false };
  const measStore = (() => { try { return window.sessionStorage; } catch (e) { return null; } })();
  const srcName = (id) => (SOURCES.find((s) => s.id === id) || { name: id }).name;

  function syncMeasure() {
    const ready = !!(state.last && state.last.total != null);
    $('#measureBtn').disabled = !ready || state.busy || meas.running;
    $('#measureStop').hidden = !meas.running;
    $('#measureProgress').textContent = meas.running ? t('measure.round', { n: meas.round, total: M.ROUNDS }) : ready ? '' : t('measure.noSearch');
    if (!meas.running && document.activeElement === $('#measureStop')) $('#measureBtn').focus();
  }

  function renderMeasure() {
    syncMeasure();
    const data = measStore && M.load(measStore);
    const out = $('#measureOut');
    if (!data) { out.innerHTML = ''; return; }
    if (!data.rounds.length) { out.innerHTML = `<p class="m-meta">${esc(t('measure.none'))}</p>`; return; }
    out.innerHTML = M.tableHtml(data, { t, esc, num, fixed: T.fixed, clock: T.clock, name: srcName, more: meas.more }) +
      `<p class="csv-row">${csvBtn('measureCsv', 'csv.download')}</p>`;   // Phase 4c
  }

  async function startMeasure() {
    const L = state.last;
    if (!L || L.total == null || state.busy || meas.running) return;
    const jobs = L.recs.map((r) => ({ src: r.src, raw: (r.qa || L.qa).raw }));   // 3b: a narrowed search asks each source its own query
    const data = { query: L.qa.raw, lang: T.getLang(), scoring: state.method, startedAt: new Date().toISOString(), rounds: [] };
    meas.running = true;
    meas.round = 0;
    meas.ctrl = new AbortController();
    log(t('log.measureStart', { q: data.query, n: jobs.length, rounds: M.ROUNDS }), 'req');
    syncMeasure();
    let res = { rounds: [], done: 0, stopped: true };
    try {
      res = await M.run({
        jobs, rounds: M.ROUNDS, gapMs: M.GAP_MS, timeoutMs: Number($('#timeout').value), ctx: { uiLang: T.getLang() },
        fetch: (u, o) => window.fetch(u, o), now: () => performance.now(), sleep: M.sleep, signal: meas.ctrl.signal,
        onRound: (i) => { meas.round = i; syncMeasure(); }
      });
    } finally {
      data.rounds = res.rounds;
      meas.running = false;
      meas.ctrl = null;
      if (measStore) M.save(measStore, data);
      log(t(res.stopped ? 'log.measureStopped' : 'log.measureEnd', { n: res.done, total: M.ROUNDS }), res.stopped ? 'dim' : 'ok');
      renderMeasure();
    }
  }
  const stopMeasure = () => { if (meas.ctrl) meas.ctrl.abort(); };

  $('#measureBtn').addEventListener('click', startMeasure);
  $('#measureStop').addEventListener('click', stopMeasure);
  $('#measureOut').addEventListener('click', (e) => {
    if (!e.target.closest('#measureMore')) return;
    meas.more = !meas.more;
    renderMeasure();
    $('#measureMore').focus();
  });
  // The link in "Details" opens Behind the scenes → Sources at the measurement
  $('#insBody').addEventListener('click', (e) => {
    if (!e.target.closest('[data-measure-link]')) return;
    drawer.open('sources');
    setTimeout(() => {   // after the drawer's 250 ms slide-in (it cannot take focus before)
      $('#measure').scrollIntoView({ block: 'nearest' });
      const b = $('#measureBtn');
      if (!b.disabled) b.focus();
    }, 300);
  });

  // ---------- Phase 4b: comparing two searches (js/compare.js) ----------
  // A finished search leaves a small record ("snapshot"); two records are drawn side by
  // side in History. Nothing is asked again and the search on the screen is not touched.
  const C = window.Compare;
  const cmp = { snaps: C.load(window.localStorage), sel: [], curId: null };

  /** Saves (or, with update, refreshes) the record of the search on the screen */
  function saveSnapshot(update) {
    const L = state.last;
    if (!L || L.total == null) return;
    const old = update ? cmp.snaps.find((s) => s.id === cmp.curId) : null;
    if (update && !old) return;
    const now = old ? new Date(old.time) : (L.doneAt || new Date());
    const marks = window.Judge.summary(window.Judge.marksOf(state.judge, L.qa.normalized));
    const snap = {
      id: old ? old.id : 's' + now.getTime().toString(36) + Math.random().toString(36).slice(2, 6),
      query: L.qa.raw,
      lang: old ? old.lang : T.getLang(),
      scoring: old ? old.scoring : state.method,
      sense: state.sense ? { id: state.sense.id || '', name: state.sense.name } : null,
      time: now.toISOString(),
      total: L.recs.reduce((a, r) => a + (r.items ? r.items.length : 0), 0),
      unique: L.unique.length,
      relevant: L.relevant,
      estPrecision: L.unique.length ? L.relevant / L.unique.length : null,
      realPrecision: marks.precision.n ? marks.precision.value : null,
      ms: L.total,
      fromCache: L.recs.some((r) => r.cached),
      perSource: L.recs.map((r) => ({ id: r.src.id, count: r.items ? r.items.length : 0, ms: r.end - r.start, ok: r.status === 'ok' })),
      top: L.unique.slice(0, C.TOP).map((x) => ({ url: R.normalizeUrl(x.url), title: titleText(x), score: x.score, sourceId: x.sourceId }))
    };
    cmp.snaps = old ? C.update(cmp.snaps, snap) : C.add(cmp.snaps, snap);
    cmp.curId = snap.id;
    cmp.sel = cmp.sel.filter((id) => cmp.snaps.some((s) => s.id === id));
    C.save(window.localStorage, cmp.snaps);
  }

  /** The record of a history row: same query, made at the same second */
  const snapOfRow = (h) => cmp.snaps.find((s) => !s.sense && s.query === h.q && T.clock(new Date(s.time), s.lang) === h.time)
    || cmp.snaps.find((s) => s.sense && s.query === h.q && T.clock(new Date(s.time), s.lang) === h.time) || null;

  function renderCompare() {
    const view = $('#compareView'), hint = $('#compareHint');
    const two = C.pair(cmp.snaps, cmp.sel);
    hint.textContent = cmp.sel.length === 1 ? t('compare.pick') : cmp.sel.length === 2 ? t('compare.max') : '';
    hint.hidden = !hint.textContent;
    if (!two) { view.hidden = true; view.innerHTML = ''; return; }
    view.hidden = false;
    view.innerHTML = C.tableHtml(two[0], two[1], {
      t, esc, num, pct, ms, clock: T.clock, langName: (c) => T.NAMES[c] || c, scoringName: (m) => t('scoring.' + (m === 'bm25' ? 'bm25' : 'classic')),
      srcName: (id) => (SOURCES.find((s) => s.id === id) || { name: id }).name, srcIds: SOURCES.map((s) => s.id), th: R.RELEVANT_THRESHOLD, norm: R.normalizeUrl
    }) + `<p class="csv-row">${csvBtn('cmpCsv', 'csv.download')}</p>`;   // Phase 4c
  }

  function closeCompare() {
    cmp.sel = [];
    renderHistory();
    const first = $('#historyBody button');
    if (first) first.focus();
  }

  /** Opens History with these two records side by side */
  function openCompare(ids) {
    cmp.sel = ids.slice(0, 2);
    drawer.open('history');
    renderHistory();
    setTimeout(() => { const h = $('#cmpTitle'); if (h) { h.scrollIntoView({ block: 'nearest' }); h.focus(); } }, 300);   // after the slide-in
  }

  $('#historyBody').addEventListener('change', (e) => {
    const box = e.target.closest('input[data-sid]');
    if (!box) return;
    const id = box.dataset.sid;
    cmp.sel = box.checked ? cmp.sel.filter((x) => x !== id).concat(id).slice(0, 2) : cmp.sel.filter((x) => x !== id);
    renderHistory();
    const again = document.querySelector(`#historyBody input[data-sid="${id}"]`);
    if (again) again.focus();
    if (cmp.sel.length === 2) { const v = $('#compareView'); if (v.scrollIntoView) v.scrollIntoView({ block: 'nearest' }); }
  });
  $('#compareView').addEventListener('click', (e) => { if (e.target.closest('#cmpClose')) closeCompare(); });
  $('#insBody').addEventListener('click', (e) => {
    if (!e.target.closest('[data-compare-link]')) return;
    const prev = C.previousOf(cmp.snaps, cmp.curId);
    if (prev) openCompare([prev.id, cmp.curId]);
  });

  // ---------- Phase 4c: CSV downloads (js/csv.js) ----------
  // The file is made from what is already in memory: no request, nothing on the screen changes.
  function downloadCsv(kind, query, rows) {
    const lang = T.getLang();
    const name = window.CSV.fileName(kind, query);
    const url = URL.createObjectURL(new Blob([window.CSV.build(rows, lang)], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.hidden = true;
    document.body.appendChild(a);
    try { a.click(); } catch (e) { /* some installed apps open a preview instead: fine */ }
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);   // a moment later: Safari still reads it after click()
    log(t('log.csv', { name, n: window.CSV.countRows(rows) }), 'ok');
  }
  const csvBtn = (id, key, attr = '') => `<button type="button" class="link-btn csv-btn" ${id ? `id="${id}"` : ''} ${attr}>${esc(t(key))}</button>`;

  function csvMeasure() {
    const data = measStore && M.load(measStore);
    if (!data || !data.rounds.length) return;
    downloadCsv('measure', data.query, window.CSV.measureRows(data, M.summarize(data.rounds), srcName));
  }
  function csvResults() {
    const L = state.last;
    if (!L || L.total == null) return;
    downloadCsv('results', L.qa.raw, window.CSV.resultRows(L.unique.map((x) => ({
      title: titleText(x), url: x.url, source: x.sourceName, score: x.score, method: x.method || 'classic',
      classic: x.classicScore, bm25: x.bm25Score, alsoIn: x.alsoIn, judgment: markOf(x)
    }))));
  }
  function csvCompare() {
    const two = C.pair(cmp.snaps, cmp.sel);
    if (!two) return;
    const [A, B] = two;
    downloadCsv('compare', A.query + ' ' + B.query, window.CSV.compareRows(A, B, C.overlap(A.top, B.top, R.normalizeUrl), srcName, SOURCES.map((s) => s.id)));
  }
  $('#measureOut').addEventListener('click', (e) => { if (e.target.closest('#measureCsv')) csvMeasure(); });
  $('#compareView').addEventListener('click', (e) => { if (e.target.closest('#cmpCsv')) csvCompare(); });
  $('#insBody').addEventListener('click', (e) => { if (e.target.closest('[data-csv-results]')) csvResults(); });

  // ---------- Phase 5a / 5b: the Images and Videos tabs (js/images.js, js/videos.js) ----------
  // "All · Images · Videos" above the results. A tab's search starts only when the tab is
  // opened (once per search; switching back and forth asks nothing again). Their sources live
  // apart from the 8 text sources: state.last, the figures, the summary line, Insights, the
  // measurement, the comparison and the CSV files never see them. Each kind has its own cache.
  const MEDIA = {
    images: { p: 'img', mod: window.Images, ids: { view: 'imagesView', stats: 'imgStats', grid: 'imgGrid', box: 'imgSources', body: 'imgSrcBody', line: 'imgTimeline' },
      cache: window.SourceCache.create({ storage: window.SourceCache.sessionStore(), storageKey: 'al.imageCache', max: 30 }) },
    videos: { p: 'vid', mod: window.Videos, ids: { view: 'videosView', stats: 'vidStats', grid: 'vidGrid', box: 'vidSources', body: 'vidSrcBody', line: 'vidTimeline' },
      cache: window.SourceCache.create({ storage: window.SourceCache.sessionStore(), storageKey: 'al.videoCache', max: 30 }) }
  };
  Object.values(MEDIA).forEach((m) => { m.run = null; m.seq = 0; m.broken = new Set(); });
  const media = { kind: 'all' };
  const byId = (id) => document.getElementById(id);
  // A text of this kind: the videos' own key when there is one, otherwise the images' (licences, placeholder, score)
  const mt = (m, key, params) => t(T.has && T.has(`${m.p}.${key}`) ? `${m.p}.${key}` : `img.${key}`, params);

  /** Shows a tab. opts.fromUrl: the address already says so (no new history entry); opts.noRun: do not search yet */
  function setKind(kind, opts = {}) {
    kind = MEDIA[kind] ? kind : 'all';
    const changed = media.kind !== kind;
    media.kind = kind;
    if (changed) sayStop();   // Phase 7b: another tab = another page
    Object.keys(MEDIA).forEach((k) => { document.body.classList.toggle('kind-' + k, kind === k); byId(MEDIA[k].ids.view).hidden = kind !== k; });
    document.querySelectorAll('#kindTabs .kind-tab').forEach((b) => {
      const on = b.dataset.kind === kind;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    if (changed && !opts.fromUrl) window.Share.pushTab(kind);
    const m = MEDIA[kind];
    if (m) {
      closePanel();
      if (!opts.noRun && state.mode === 'results' && state.query && !(m.run && m.run.raw === state.query)) runMedia(kind, state.query);
    } else if (changed && state.last) renderFilterChips();   // drawn while hidden: fit the tabs again
  }

  /** Forgets the pictures / videos of the previous search (a late answer of it is ignored) */
  function clearMedia() {
    Object.keys(MEDIA).forEach((k) => { const m = MEDIA[k]; m.seq++; m.run = null; m.broken = new Set(); renderMedia(k); renderMediaBehind(k); });
  }
  const renderAllMedia = () => Object.keys(MEDIA).forEach((k) => { renderMedia(k); renderMediaBehind(k); });

  async function runMedia(kind, raw, opts = {}) {
    const m = MEDIA[kind];
    const qa = R.analyzeQuery(raw);
    const run = { raw, qa, id: ++m.seq, t0: performance.now(), done: false, total: null,
      recs: m.mod.SOURCES.map((src) => ({ src, status: 'pending', start: 0, end: 0, items: [] })) };
    m.run = run;
    m.broken = new Set();
    log(t(`log.${m.p}Start`, { q: raw }), 'dim');
    renderMedia(kind);
    renderMediaBehind(kind);
    const timeoutMs = Number($('#timeout').value) || 8000;
    await Promise.all(run.recs.map((rec) => runMediaSource(kind, run, rec, timeoutMs, opts)));
    if (m.run !== run) return;
    run.done = true;
    run.total = performance.now() - run.t0;
    const ok = run.recs.filter((r) => r.status === 'ok').length;
    log(t(`log.${m.p}Done`, { n: mediaList(m, run).length, ok, all: run.recs.length, t: ms(run.total) }), ok ? 'ok' : 'err');
    renderMedia(kind);
    renderMediaBehind(kind);
  }

  /** One source of a tab: its cache (al.imageCache / al.videoCache) or one request */
  async function runMediaSource(kind, run, rec, timeoutMs, opts) {
    const m = MEDIA[kind];
    const src = rec.src, qa = run.qa;
    rec.url = src.buildUrl(qa.raw);
    rec.start = performance.now() - run.t0;
    const hit = opts.noCache ? null : m.cache.get(src.id, qa.normalized);
    if (hit) {
      Object.assign(rec, { cached: true, cachedAt: hit.t, items: hit.v.items || [], http: hit.v.http, bytes: hit.v.bytes, status: 'ok', end: performance.now() - run.t0 });
      log(t('log.cacheHit', { host: src.host, results: t('count.results', { n: rec.items.length }), age: cacheAge(hit.t) }), 'ok');
    } else {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      log(t('log.requestSent', { host: src.host }), 'req');
      try {
        const res = await fetch(rec.url, { signal: ctrl.signal });
        rec.headersAt = performance.now() - run.t0;
        rec.http = res.status;
        const text = await res.text();
        rec.bodyAt = performance.now() - run.t0;
        rec.bytes = new Blob([text]).size;
        if (!res.ok) {
          const e = new Error(`HTTP ${res.status}`);
          e.info = { key: 'error.http', params: { code: res.status }, rateLimit: res.status === 403 || res.status === 429 };
          throw e;
        }
        rec.items = src.parse(JSON.parse(text));
        rec.status = 'ok';
        rec.end = performance.now() - run.t0;
        if (m.run === run) m.cache.set(src.id, qa.normalized, { items: rec.items, http: rec.http, bytes: rec.bytes });
        log(t('log.response', { host: src.host, http: rec.http, size: kb(rec.bytes), results: t('count.results', { n: rec.items.length }), t: ms(rec.end - rec.start) }), 'ok');
      } catch (err) {
        rec.end = performance.now() - run.t0;
        rec.items = [];
        if (err.name === 'AbortError') {
          rec.status = 'timeout';
          rec.errorInfo = { key: 'error.timeout', params: { s: timeoutMs / 1000 } };
          log(t('log.timeout', { host: src.host, ms: timeoutMs }), 'err');
        } else {
          rec.status = 'error';
          rec.errorInfo = err.info || (err.message === 'Failed to fetch' ? { key: 'error.network' } : { raw: err.message });
          log(t('log.error', { host: src.host, error: errText(rec.errorInfo) }), 'err');
        }
      } finally {
        clearTimeout(timer);
      }
    }
    if (m.run === run) { renderMedia(kind); renderMediaBehind(kind); }
  }

  /** The cards of a run: every answer so far, scored with the text results' function, best first */
  const mediaList = (m, run) => m.mod.rank(run.recs.filter((r) => r.status === 'ok').map((r) => ({ sourceId: r.src.id, items: r.items })), run.qa, R.scoreResult);

  function mediaCardHtml(m, x) {
    const title = x.title || t('common.untitled');
    const src = m.mod.SOURCES.find((s) => s.id === x.sourceId);
    const dims = x.width && x.height ? ` width="${x.width}" height="${x.height}"` : '';
    const pic = m.broken.has(x.thumb)
      ? `<span class="img-broken">${esc(t('img.broken'))}</span>`
      : `<img src="${esc(x.thumb)}" alt="${esc(title)}" loading="lazy" decoding="async"${dims}>`;
    // Phase 5b: a video shows ▶ in the middle and its length in the corner (no player, nothing plays here)
    const dur = m.p === 'vid' && x.duration ? window.Videos.formatDuration(x.duration) : '';
    const extra = m.p === 'vid'
      ? `<span class="vid-play" aria-hidden="true">▶</span>${dur ? `<span class="vid-dur"><span class="sr-only">${esc(t('vid.length', { t: '' }))}</span>${esc(dur)}</span>` : ''}` : '';
    const lic = m.mod.licenseText(x, t);
    const licHtml = x.licenseUrl ? `<a class="img-licl" href="${esc(x.licenseUrl)}" target="_blank" rel="noopener license">${esc(lic)}</a>` : `<span>${esc(lic)}</span>`;
    return `<li class="img-card" data-src="${esc(x.sourceId)}">
      <a class="img-link" href="${esc(x.pageUrl)}" target="_blank" rel="noopener"><span class="img-box">${pic}${extra}</span><span class="img-title">${esc(title)}</span></a>
      <p class="img-meta"><span class="img-from">${esc(src ? src.name : x.sourceId)}</span><span class="img-score">${esc(t('img.score', { n: x.score }))}</span></p>
      <p class="img-lic">${x.author ? `<span class="img-author" title="${esc(x.author)}">${esc(x.author)}</span> · ` : ''}${licHtml}</p></li>`;   // 5c: at most 2 lines, the whole name in title
  }

  function renderMedia(kind) {
    const m = MEDIA[kind], run = m.run, grid = byId(m.ids.grid), stats = byId(m.ids.stats);
    if (!run) { grid.innerHTML = ''; stats.textContent = ''; return; }
    const list = mediaList(m, run);
    const failed = run.recs.filter((r) => r.status === 'error' || r.status === 'timeout');
    const cached = run.recs.filter((r) => r.cached).length;
    let line;
    if (!run.done) line = mt(m, 'loading');
    else if (!list.length) line = '';
    else line = cached === run.recs.length ? mt(m, 'statsCache', { n: list.length })
      : mt(m, 'stats', { n: list.length, t: ms(run.total) }) + (cached ? ' · ' + t('img.someCached', { n: cached }) : '');
    if (failed.length) line += (line ? ' · ' : '') + t('img.failed', { names: failed.map((r) => r.src.name).join(', ') });
    stats.textContent = line;
    grid.innerHTML = list.length ? list.map((x) => mediaCardHtml(m, x)).join('')
      : run.done ? `<li class="empty-msg">${esc(mt(m, failed.length === run.recs.length ? 'allFailed' : 'empty'))}</li>` : '';
  }

  /** Behind the scenes: "Image / Video sources" under the 8 sources, and their own rows in the timeline */
  function renderMediaBehind(kind) {
    const m = MEDIA[kind], run = m.run, p = m.p;
    byId(m.ids.box).hidden = !run;
    byId(m.ids.line).hidden = !run;
    if (!run) { byId(m.ids.body).innerHTML = ''; byId(m.ids.line).innerHTML = ''; return; }
    const cell = (key, value) => `<div>${esc(t(key))}<b>${value}</b></div>`;
    const dur = (r) => (r.status === 'pending' ? null : r.end - r.start);
    byId(m.ids.body).innerHTML = run.recs.map((r) => `
      <li class="src-item" id="${p}-row-${r.src.id}">
        <div class="src-top">
          <i class="sw" style="background:${r.src.color}"></i>
          <span class="src-name">${esc(r.src.name)}<small>${esc(r.src.host)}</small></span>
          ${dur(r) == null ? '' : `<span class="src-time">${ms(dur(r))}</span>`}
          ${statusBadge(r)}
        </div>
        ${r.cached ? `<div class="src-note">${esc(t('src.cachedNote', { age: cacheAge(r.cachedAt) }))}</div>` : ''}
        ${r.errorInfo ? `<div class="err-text">${esc(errText(r.errorInfo))}</div>` : ''}
        <div class="src-grid">
          ${cell('src.http', r.http ?? '—')}
          ${cell('src.firstByte', r.headersAt ? ms(r.headersAt - r.start) : '—')}
          ${cell('src.size', kb(r.bytes))}
          ${cell('src.results', r.status === 'pending' ? '—' : r.items.length)}
        </div></li>`).join('');
    const maxEnd = Math.max(1, ...run.recs.map((r) => r.end || 0));
    const sc = (v) => (v / maxEnd) * 100;
    const segs = (r) => {
      if (r.status === 'pending') return '';
      if (r.cached) return `<span class="seg seg-cache" style="left:${sc(r.start)}%"></span>`;
      if (r.status !== 'ok') return `<span class="seg seg-err" style="left:${sc(r.start)}%;width:${sc(r.end - r.start)}%"></span>`;
      return `<span class="seg seg-wait" style="left:${sc(r.start)}%;width:${sc(r.headersAt - r.start)}%"></span>` +
        `<span class="seg seg-dl" style="left:${sc(r.headersAt)}%;width:${sc(r.bodyAt - r.headersAt)}%"></span>` +
        `<span class="seg seg-proc" style="left:${sc(r.bodyAt)}%;width:${sc(r.end - r.bodyAt)}%"></span>`;
    };
    byId(m.ids.line).innerHTML = `<p class="pv-reqs-title">${esc(mt(m, 'timelineTitle'))}</p>` + run.recs.map((r) => `
      <div class="wf-row img-wf" id="${p}-wf-${r.src.id}">
        <div class="wf-label"><i class="sw" style="background:${r.src.color}"></i>${esc(r.src.name)}</div>
        <div class="wf-track">${segs(r)}</div>
        <div class="wf-val">${r.status === 'pending' ? '…' : r.cached ? `<span class="wf-cache">${esc(t('badge.cache'))}</span>` : r.status === 'ok' ? ms(r.end - r.start) : esc(t('badge.error'))}</div>
      </div>`).join('');
  }

  $('#kindTabs').addEventListener('click', (e) => { const b = e.target.closest('.kind-tab'); if (b) setKind(b.dataset.kind); });
  $('#kindTabs').addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const tabs = Array.from(document.querySelectorAll('#kindTabs .kind-tab'));
    const i = Math.max(0, tabs.indexOf(document.activeElement));
    const j = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    tabs[j].focus();
    setKind(tabs[j].dataset.kind);
  });
  // A picture that does not load: a plain placeholder of the same size (remembered while redrawing)
  Object.values(MEDIA).forEach((m) => byId(m.ids.grid).addEventListener('error', (e) => {
    const el = e.target;
    if (!el || el.tagName !== 'IMG') return;
    m.broken.add(el.getAttribute('src'));
    el.replaceWith(Object.assign(document.createElement('span'), { className: 'img-broken', textContent: t('img.broken') }));
  }, true));

  function syncClear() { $('#clearQ').hidden = !$('#q').value; }

  // opts.fromUrl: came from the back / forward button, so the address is not written again
  function goHome(opts) {
    if (state.busy) return;
    if (!(opts && opts.fromUrl)) window.Share.push('');   // Phase 2c: address without ?q= (and without tab)
    setKind('all', { fromUrl: true });   // Phase 5a
    clearMedia();
    voiceStop(); voiceHide();   // Phase 7a
    sayStop();                  // Phase 7b
    drawer.close();
    window.Menu.closeAll();
    setMode('home');
    updateTitle();
    $('#q').value = '';
    syncClear();
    $('#q').focus();
  }

  // ---------- Event listeners ----------
  $('#searchForm').addEventListener('submit', (e) => { e.preventDefault(); search($('#q').value); });
  $('#q').addEventListener('input', syncClear);
  $('#clearQ').addEventListener('click', () => { $('#q').value = ''; syncClear(); $('#q').focus(); });

  // ---------- Phase 7a: voice search ----------
  // js/voice.js talks to the browser's speech recognition; here only the button,
  // the small status bubble under the search box and the log lines.
  const VOICE = { session: null, hideTimer: 0, msgTimer: 0, key: '', code: '' };
  const NOTE_KEY = 'searchlens.voiceNote';
  const micBtn = $('#micBtn');
  function voiceShow(key, opts) {
    const o = opts || {};
    const box = $('#voiceStatus');
    clearTimeout(VOICE.hideTimer); clearTimeout(VOICE.msgTimer);
    VOICE.key = key;
    box.classList.toggle('is-error', !!o.error);
    box.classList.toggle('is-listening', !o.error);
    $('#voiceNote').hidden = !o.note;
    const wasHidden = box.hidden;
    box.hidden = false;
    // A live region that has just appeared may not be read out: write the text a moment later
    const write = () => { $('#voiceMsg').textContent = t(key); };
    if (wasHidden) { $('#voiceMsg').textContent = ''; VOICE.msgTimer = setTimeout(write, 60); } else write();
    if (o.error) VOICE.hideTimer = setTimeout(voiceHide, 8000);
  }
  function voiceHide() {
    clearTimeout(VOICE.hideTimer); clearTimeout(VOICE.msgTimer);
    VOICE.key = '';
    $('#voiceStatus').hidden = true;
    $('#voiceMsg').textContent = '';
  }
  function voiceStop() { if (VOICE.session) VOICE.session.stop(); }
  function voiceStart() {
    voiceHide();
    const lang = window.Voice.langFor(T.getLang());
    let firstNote = false;
    try { firstNote = !localStorage.getItem(NOTE_KEY); localStorage.setItem(NOTE_KEY, '1'); } catch (e) { firstNote = false; }
    VOICE.session = window.Voice.listen({
      win: window,
      lang,
      onState(on) {
        micBtn.setAttribute('aria-pressed', String(on));
        micBtn.classList.toggle('is-listening', on);
        if (on) { voiceShow('voice.listening', { note: firstNote }); log(t('log.voiceStart', { lang }), 'req'); }
      },
      onInterim(text) { $('#q').value = text; syncClear(); },
      onFinal(text) {
        $('#q').value = text; syncClear();
        voiceHide();
        search(text);
      },
      onError(code) {
        log(t('log.voiceError', { msg: t(window.Voice.errorKey(code)), code }), 'err');
        voiceShow(window.Voice.errorKey(code), { error: true });
      },
      onEnd(text, searched) {
        VOICE.session = null;
        if (text) log(t('log.voiceEnd', { q: text }), 'ok'); else log(t('log.voiceEmpty'), 'dim');
        if (!searched && VOICE.key === 'voice.listening') voiceHide();
      },
    });
  }
  if (window.Voice && window.Voice.isSupported(window)) {
    micBtn.hidden = false;
    $('#searchForm').classList.add('has-mic');
    micBtn.addEventListener('click', () => { if (VOICE.session && VOICE.session.active()) voiceStop(); else voiceStart(); });
    $('#voiceClose').addEventListener('click', () => { voiceStop(); voiceHide(); $('#q').focus(); });
    // Esc stops listening wherever the focus is (before the other Esc handlers)
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (VOICE.session && VOICE.session.active()) { e.preventDefault(); e.stopPropagation(); voiceStop(); }
      else if (!$('#voiceStatus').hidden) voiceHide();
    }, true);
    $('#q').addEventListener('input', () => { if (VOICE.key && VOICE.key !== 'voice.listening') voiceHide(); });
  }
  $('#surpriseBtn').addEventListener('click', () => {
    const list = examples();
    const q = list[Math.floor(Math.random() * list.length)];
    $('#q').value = q; syncClear(); search(q);
  });
  $('#homeBtn').addEventListener('click', () => goHome());
  $('#timeout').addEventListener('change', updateSettingsSummary);
  $('#sortBy').addEventListener('change', () => { syncFilterDot(); renderResults(); });
  $('#onlyRelevant').addEventListener('change', () => { syncFilterDot(); renderResults(); });

  // Phase 2e: scoring method (Classic / BM25). The results of the last search get the new
  // scores and order at once, without searching again.
  $('#scoring').value = state.method;
  $('#scoring').addEventListener('change', () => {
    state.method = $('#scoring').value === 'bm25' ? 'bm25' : 'classic';
    store.set('al.scoring', state.method);
    syncFilterDot();
    log(t('log.scoring', { name: t('scoring.' + state.method) }), 'dim');
    const L = state.last;
    if (!L || L.live || state.busy) return;   // a running search uses the new method for what is still to come
    applyScoring(L.recs, L.qa);
    const c = window.Retry.combine(L.recs, R);
    Object.assign(L, { unique: c.unique, removed: c.removed, relevant: c.relevant });
    $('#tooltip').hidden = true;
    renderResults();
    renderSourceTable(withExtra(L));
    renderKpis();
    renderResultStats();
    renderInsights();
  });

  // ---------- Phase 2b: drop-down panels (js/menu.js) ----------
  const moreMenu = window.Menu.create({ button: $('#moreBtn'), panel: $('#moreMenu') });           // ⋯
  const moreSrcMenu = window.Menu.create({ button: $('#moreSrcBtn'), panel: $('#moreSrc') });     // More ▾ (sources)
  window.Menu.create({ button: $('#filterBtn'), panel: $('#filterPanel') });                      // Filter

  // Source tabs and the "More" list: one listener each (the buttons are redrawn often)
  const pickFilter = (e) => {
    const b = e.target.closest('[data-filter]');
    if (!b) return false;
    state.filter = b.dataset.filter;
    renderResults();
    return true;
  };
  $('#filterChips').addEventListener('click', pickFilter);
  $('#moreSrc').addEventListener('click', (e) => { if (pickFilter(e)) moreSrcMenu.close(); });

  // The score of a result opens / closes its "Why N points?" table
  $('#results').addEventListener('click', (e) => {
    const jb = e.target.closest('.jbtn');
    if (jb) { judgeResult(jb.closest('.result'), +jb.dataset.vote); return; }
    const b = e.target.closest('.score');
    if (!b) return;
    const open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(open));
    $('#' + b.getAttribute('aria-controls')).hidden = !open;
    b.closest('.result').classList.toggle('why-open', open);
    if (!open) maybeSort();
  });
  // ---------- Phase 2c: "Retry" and "Copy link" ----------
  $('#retryBtn').addEventListener('click', () => {
    if (state.last) retry(window.Retry.plan(state.last.recs, {}).ids);
  });
  $('#srcBody').addEventListener('click', (e) => {
    const b = e.target.closest('[data-retry]');
    if (b && !b.disabled) retry([b.dataset.retry]);
  });

  // ---------- PWA: "No internet connection" and "New version ready · Reload" ----------
  let offlineTimer = null;
  function showOffline() {
    log(t('log.offline'), 'err');
    $('#offlineMsg').hidden = false;
    clearTimeout(offlineTimer);
    offlineTimer = setTimeout(hideOffline, 8000);
  }
  function hideOffline() { clearTimeout(offlineTimer); $('#offlineMsg').hidden = true; }
  window.addEventListener('online', hideOffline);
  window.PWA.register({
    onUpdate: (apply) => {
      $('#updateBar').hidden = false;
      $('#updateBtn').onclick = () => { $('#updateBtn').disabled = true; apply(); };
    }
  });

  let toastTimer = null;
  /** Short notice at the bottom of the screen; read by screen readers too */
  function toast(text) {
    const el = $('#toast');
    el.textContent = text;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
  }
  $('#copyLink').addEventListener('click', async () => {
    moreMenu.close(true);
    const url = window.Share.shareUrl(location.href, state.query, state.sense, media.kind);   // Phase 5a/5b: &tab=images / videos
    const ok = url ? await window.Share.copyText(url) : false;
    $('#moreBtn').focus();
    toast(t(ok ? 'share.copied' : 'share.failed'));
  });

  // Phase 2d: "Search again (no cache)": every source is asked again over the network
  $('#freshSearch').addEventListener('click', () => {
    moreMenu.close();
    if (state.query) search(state.query, { noCache: true, sense: state.sense });
  });
  // The full sort that waited for the reader: done when they are back at the top
  window.addEventListener('scroll', () => { if (state.sortPending) maybeSort(); }, { passive: true });
  $('#results').addEventListener('focusout', () => setTimeout(maybeSort, 0));
  // v1.2: when the screen width changes (e.g. the phone is turned), the source tabs are fitted again
  // and again when the web fonts arrive (the text gets a little wider then)
  let fitTimer = null;
  const refitTabs = () => {
    clearTimeout(fitTimer);
    fitTimer = setTimeout(() => { if (state.last && state.mode === 'results') renderFilterChips(); }, 150);
  };
  window.addEventListener('resize', refitTabs);
  try {
    document.fonts.addEventListener('loadingdone', refitTabs);
    document.fonts.ready.then(refitTabs);
  } catch (e) { /* old browser: the resize listener is enough */ }

  // Back / forward: go to the search in the address, or to the home page.
  // Nothing new is written to the history here.
  window.addEventListener('popstate', () => {
    const go = () => {
      const q = window.Share.readQuery(location.search);
      const tab = window.Share.readTab(location.search);   // Phase 5a
      if (q) {
        if (q === state.query && state.mode === 'results') { setKind(tab, { fromUrl: true }); return; }
        setKind(tab, { fromUrl: true, noRun: true });
        $('#q').value = q; syncClear(); search(q, { fromUrl: true, sense: window.Share.readSense(location.search) });
      } else if (state.mode !== 'home') {
        goHome({ fromUrl: true });
      }
    };
    if (state.busy) state.afterBusy = go; else go();
  });

  $('#clearLog').addEventListener('click', () => (logEl.innerHTML = ''));
  $('#insToggle').addEventListener('click', () => {
    state.insightsOpen = !state.insightsOpen;
    window.Drawer.writeBool(window.Drawer.DETAILS_KEY, state.insightsOpen);
    renderInsights();
  });
  $('#clearHistory').addEventListener('click', () => {
    state.history = []; store.set('al.history', []);
    cmp.snaps = []; cmp.sel = []; cmp.curId = null; C.save(window.localStorage, []);   // Phase 4b: the records go too
    renderHistory();
    if (state.last && state.last.total != null) renderInsights();
  });
  // Phase 3a: "Clear marks" asks first
  $('#clearJudge').addEventListener('click', () => {
    if (!window.confirm(t('judge.confirmClear'))) return;
    state.judge = {};
    window.Judge.save(window.localStorage, state.judge);
    log(t('log.judgeCleared'), 'dim');
    if (state.last && state.last.total != null) { renderResults(); renderInsights(); }
    renderJudge();
  });

  const dlg = $('#howDialog');
  const openHow = () => { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); };
  // From the ⋯ menu: the menu closes first, so the focus comes back to ⋯ when the window closes
  $('#openHow').addEventListener('click', () => { moreMenu.close(); openHow(); });
  $('#openHow2').addEventListener('click', openHow);
  $('#closeHow').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // click on backdrop closes

  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== $('#q') && !dlg.open && !drawer.isOpen()) { e.preventDefault(); $('#q').focus(); }
    // Phase 3c: Esc closes the preview panel (menus and the drawer stop their own Esc before it gets here)
    if (e.key === 'Escape' && !$('#preview').hidden && !dlg.open && !drawer.isOpen()) {
      const back = $('#preview').contains(document.activeElement) && state.preview;
      closePanel();
      if (back) { const li = [...$('#results').children].find((x) => x.dataset.key === back); const a = li && li.querySelector('.r-title'); if (a) a.focus(); }
    }
  });

  // ---------- Language change ----------
  // Redraws every text that JavaScript wrote, from the data already in memory.
  // The search is not repeated and the results themselves are not touched.
  T.onChange((lang) => {
    if (VOICE.key && !$('#voiceStatus').hidden) $('#voiceMsg').textContent = t(VOICE.key);   // Phase 7a
    renderSourceChips();          // also refreshes the settings summary
    renderExamples();
    renderHistory();
    renderJudge();
    renderStatus();
    updateTitle();
    if (state.busy && state.pending) {
      // A search is still running: redraw the source rows and the waiting texts
      const { active, done } = state.pending;
      renderPendingRows(active);
      Object.values(done).forEach(updateRow);
      if (state.last && state.last.live) renderResults({ live: true });   // Phase 2d: the cards that already arrived
      renderLiveStats();
      const inFlight = $('#waterfall .muted');
      if (inFlight) inFlight.textContent = t('timeline.inFlight');
    } else if (state.last && state.last.total != null) {
      $('#tooltip').hidden = true;
      renderResults();
      renderWaterfall(withExtra(state.last));
      renderSourceTable(withExtra(state.last));
      renderKpis();
      renderPipeline();
      renderResultStats();
      renderInsights();
      renderSenses();
      renderPanel();
    }
    renderMeasure();              // Phase 4a
    renderAllMedia();             // Phase 5a/5b
    log(t('lang.changed', { name: T.NAMES[lang] }), 'dim');
  });

  // ---------- Start ----------
  renderSourceChips();
  renderExamples();
  renderHistory();
  renderJudge();
  renderMeasure();
  setMode('home');
  updateTitle();
  log(t('log.started', { n: SOURCES.length, p: navigator.userAgent.split(') ')[0].split(' (')[1] || t('common.unknown') }));
  log(t('log.clock', { p: t(performance.now() % 1 ? 'log.clockMicro' : 'log.clockMilli') }), 'dim');
  $('#q').focus();

  // Phase 2c: a page opened with ?q=... starts that search by itself
  const startQuery = window.Share.readQuery(location.search);
  if (startQuery) setKind(window.Share.readTab(location.search), { fromUrl: true, noRun: true });   // Phase 5a: ?tab=images
  if (startQuery) { $('#q').value = startQuery; syncClear(); search(startQuery, { fromUrl: true, sense: window.Share.readSense(location.search) }); }
})();
