# -*- coding: utf-8 -*-
"""
duzen-testi.py — SearchLens layout test (screen widths, overflow, overlap, contrast)
====================================================================================
Opens index.html in Chrome at 21 screen widths (320 → 1920 px), in Turkish + dark
theme and English + light theme, in every state of the page (home, results, open
score, BM25, drawer tabs, the "Evaluation" tab with 👍 / 👎 marks, pinned
panels, menus, settings, failed source, "no internet" and "new version"
notices, the preview, the measurement table of Phase 4a with all its rows open,
and an open comparison of two searches with long names, Phase 4b). In each one it checks that:

  1. nothing sticks out sideways (no horizontal scroll, no element past the edge),
  2. the top-menu buttons do not overlap the logo, the search box or the status,
  3. the drawer fits the screen when open; pinned panels stay on the screen,
  4. every visible text has enough contrast with what is behind it
     (WCAG AA: 4.5:1, large text 3:1).

The page does NOT go to the internet: the sources get fixed sample answers
(with long titles and addresses, to test wrapping), so the result is the same
every time. Uses the small Chrome client of tests/dokunma-testi.py.

Run (Windows, Python 3, Google Chrome installed):
    python tests/duzen-testi.py            all states
    python tests/duzen-testi.py home,why   only these states
Exit code 0 = all passed. Another Chrome path: set the CHROME variable.
"""
import importlib.util, json, pathlib, sys, tempfile, time, shutil

HERE = pathlib.Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location('dokunma', HERE / 'dokunma-testi.py')
_dk = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_dk)
Chrome, PAGE = _dk.Chrome, _dk.PAGE

WIDTHS = [320, 360, 375, 390, 414, 600, 720, 721, 768, 820, 1024, 1080, 1081, 1100, 1200, 1280, 1281, 1366, 1440, 1600, 1920]
LOOKS = [('tr', 'dark'), ('en', 'light')]

# State → what the page does after loading (read by the script below from the address)
STATES = {
    'home':     'mode=home&hist=1',
    'results':  'mode=results',
    'why':      'mode=results&why=1&details=1&marks=1',
    'bm25':     'mode=results&bm25=1&why=1',
    'drawer':   'mode=results&drawer=1&tab=sources',
    'overview': 'mode=results&drawer=1&tab=overview',
    'timeline': 'mode=results&drawer=1&tab=timeline',
    'judge':    'mode=results&drawer=1&tab=judge&marks=1',
    'pin':      'mode=results&pin=1&marks=1',
    'retry':    'mode=results&fail=1',
    'more':     'mode=results&menu=moreBtn',
    'sources':  'mode=results&menu=moreSrcBtn',
    'filter':   'mode=results&menu=filterBtn',
    'homemore': 'mode=home&menu=moreBtn',
    'settings': 'mode=home&hist=1&set=1',
    'notices':  'mode=results&offline=1&update=1',
    'senses':   'mode=results&senses=1',
    'sense':    'mode=results&senses=1&pick=1',
    'sensesrc': 'mode=results&senses=1&drawer=1&tab=sources',
    'preview':  'mode=results&pv=1',
    'measure':  'mode=results&drawer=1&tab=sources&measure=1',
    'compare':  'mode=results&cmp=1&drawer=1&tab=history',
    'images':   'mode=results&images=1',
    'videos':   'mode=results&videos=1',
    'listen':   'mode=results&voice=listen',      # Phase 7a: 🎤 listening (with the one-time note and a long text in the box)
    'voiceerr': 'mode=home&voice=network',        # Phase 7a: a voice search error message on the home page
    'say':      'mode=results&say=1',             # Phase 7b: 🔊 "Oku" on every result, the first one reading ("Durdur")
}

# Runs in every frame before the page's own scripts: sample answers + the measurement
SCRIPT = r"""
(() => {
  if (window.top === window) return;                     // the frame holder itself
  const P = new URLSearchParams(location.hash.slice(1));
  const q = 'Turing machine';
  if (P.get('say')) {            // Phase 7b: speech synthesis that stays silent
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { speak() {}, cancel() {}, getVoices() { return []; } } });
  }
  if (P.get('voice')) {          // Phase 7a: speech recognition without a microphone
    window.__recs = [];
    window.SpeechRecognition = window.webkitSpeechRecognition = class { constructor() { __recs.push(this); } start() {} stop() {} abort() {} };
  }
  const PIC = (i) => "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='" + (180 + i * 20) + "'%3E%3Crect width='320' height='" + (180 + i * 20) + "' fill='%23a9a29a'/%3E%3C/svg%3E";   // Phase 5a: pictures that load offline
  const LONG = 'https://example.com/really/long/path/that/does/not/break/easily/one-very-long-identifier-without-any-spaces-1234567890';
  const T = [q, q + ' (disambiguation)', 'History of ' + q, 'Universal ' + q,
    'A very long title about ' + q + ' that keeps going to test wrapping on narrow phone screens with Supercalifragilisticexpialidocious words',
    'Alan Turing', 'Halting problem', 'Lambda calculus', 'Automata theory', 'Busy beaver'];
  const body = (host, url) => {
    switch (host) {
      case 'tr.wikipedia.org': case 'en.wikipedia.org':
        if (new URL(url).pathname.includes('/api/rest_v1/page/summary/'))   // Phase 3c: preview (long text, one very long word, a picture)
          return { title: q, description: 'model of computation', thumbnail: { source: 'https://example.invalid/t.png', width: 320, height: 400 },
            extract: 'A Turing machine is a mathematical model of computation describing an abstract machine Supercalifragilisticexpialidocious that manipulates symbols on a strip of tape according to a table of rules. '.repeat(3) };
        return { query: { searchinfo: { totalhits: 2345 }, search: T.map((t, i) => ({ title: t, snippet: 'The <span class="searchmatch">' + q + '</span> is a model of computation ' + i, wordcount: 9000 - i * 700, timestamp: '2026-12-01T10:00:00Z' })) } };
      case 'www.wikidata.org':   // the first one was found by another name (grey "matched name" line)
        if (P.get('senses') && new URL(url).searchParams.get('action') === 'wbgetentities')   // Phase 3b-2: the extra request
          return { entities: Object.fromEntries(new URL(url).searchParams.get('ids').split('|').map((id, i) => [id, { id, labels: {}, descriptions: {},
            sitelinks: Object.fromEntries(Array.from({ length: 80 - i * 10 }, (_, k) => ['w' + 'abcdefghijklmnopqrstuvwxyz'[k % 26] + 'abcdefghijklmnopqrstuvwxyz'[Math.floor(k / 26)] + 'wiki', { title: 'T' }])
              .concat([['enwiki', { title: 'A very long Wikipedia page title for the meaning Supercalifragilisticexpialidocious ' + i }]])) }])) };
        if (P.get('senses'))     // several records named like the query → the "Did you mean?" line (one very long word)
          return { search: ['Supercalifragilisticexpialidocious computation model', 'electromechanical cipher machine', 'programming language', 'chemical element', 'board game']
            .map((d, i) => ({ id: 'Q' + (200 + i), label: q, description: d, concepturi: 'https://www.wikidata.org/wiki/Q' + (200 + i) })) };
        return { search: T.slice(0, 6).map((t, i) => ({ id: 'Q' + (100 + i), label: i ? t : 'Turing makinesi', description: i % 2 ? 'concept related to ' + q : '', concepturi: 'https://www.wikidata.org/wiki/Q' + (100 + i), match: { type: 'alias', language: 'en', text: t } })) };
      case 'hn.algolia.com':
        return { nbHits: 812, processingTimeMS: 3, hits: T.slice(0, 8).map((t, i) => ({ objectID: String(i), title: t, url: i === 0 ? LONG : i % 3 ? 'https://blog.example.org/' + i : null, points: 1200 - i * 100, num_comments: 40 + i, created_at: '2024-02-01T00:00:00Z' })) };
      case 'openlibrary.org':
        return { numFound: 57, docs: T.slice(0, 7).map((t, i) => ({ key: '/works/OL' + i + 'W', title: t, author_name: i === 2 ? undefined : ['Ada Lovelace', 'Charles Babbage'].slice(0, 1 + (i % 2)), first_publish_year: 1950 + i, edition_count: 3 + i })) };
      case 'api.github.com':
        if (P.get('fail') === '1') return { __status: 403, message: 'API rate limit exceeded' };
        return { total_count: 1234, items: T.slice(0, 9).map((t, i) => ({ full_name: 'user' + i + '/' + t.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60), html_url: 'https://github.com/user' + i + '/repo' + i, description: i % 4 ? 'Simulator for ' + q : null, stargazers_count: 1234 - i * 90, language: i % 4 ? 'JavaScript' : null })) };
      case 'api.stackexchange.com':
        return { quota_remaining: 290, items: T.slice(0, 7).map((t, i) => ({ title: 'How do I build a ' + t + '?', link: 'https://stackoverflow.com/q/' + i, tags: ['computer-science', 'turing-machines', 'automata'], score: 10 + i, answer_count: 2 + i, is_answered: i % 2 === 0 })) };
      // Phase 5a: image sources (long titles, one very long word, a long author, one picture that does not load)
      case 'commons.wikimedia.org':
        if (/filetype:video/.test(new URL(url).searchParams.get('gsrsearch')))   // Phase 5b: videos (one long, one without a length, one picture that does not load)
          return { query: { pages: Object.fromEntries(T.slice(0, 6).map((t, i) => [String(i), { pageid: i, ns: 6, index: i, title: 'File:' + t + (i === 4 ? ' Supercalifragilisticexpialidocious_Supercalifragilisticexpialidocious' : '') + '.webm',
            imageinfo: [{ mime: 'video/webm', mediatype: 'VIDEO', duration: [7.4, 205, 3723.4, 0, 42, 59.6][i], thumburl: i === 2 ? 'https://example.invalid/broken.jpg' : PIC(i), thumbwidth: 320, thumbheight: i % 2 ? 480 : 180,
              descriptionurl: 'https://commons.wikimedia.org/wiki/File:' + i, extmetadata: { LicenseShortName: { value: 'CC BY-SA 4.0' }, LicenseUrl: { value: 'https://creativecommons.org/licenses/by-sa/4.0' },
              Artist: { value: i === 3 ? 'Supercalifragilisticexpialidocious Filmmaker With A Very Long Name, Camera Operator, Sound Recordist and the Whole Editing Team (Diskussion)' : 'Ada Lovelace' } } }] }])) } };
        return { query: { pages: Object.fromEntries(T.slice(0, 6).map((t, i) => [String(i), { pageid: i, ns: 6, index: i, title: 'File:' + t + (i === 4 ? ' Supercalifragilisticexpialidocious_Supercalifragilisticexpialidocious' : '') + '.jpg',
          imageinfo: [{ mime: 'image/jpeg', thumburl: i === 2 ? 'https://example.invalid/broken.jpg' : PIC(i), thumbwidth: 320, thumbheight: i % 2 ? 480 : 180, url: PIC(i), descriptionurl: 'https://commons.wikimedia.org/wiki/File:' + i,
            extmetadata: { LicenseShortName: { value: i === 1 ? 'Public domain' : 'CC BY-SA 4.0' }, LicenseUrl: { value: 'https://creativecommons.org/licenses/by-sa/4.0' },
              Artist: { value: i === 3 ? '<a href="//x">Supercalifragilisticexpialidocious Photographer With A Very Long Name And Studio, Assistant Photographer, Lighting Crew and the Whole Archive Team</a> ( talk )' : 'Ada Lovelace' } } }] }])) } };
      case 'images-api.nasa.gov':
        if (new URL(url).searchParams.get('media_type') === 'video')
          return { collection: { items: T.slice(0, 3).map((t, i) => ({ data: [{ nasa_id: 'V' + i, title: 'NASA video ' + t, media_type: 'video', center: 'JSC', description: t }], links: [{ href: PIC(i + 6), rel: 'preview', render: 'image', width: 300, height: 168 }] })) } };
        return { collection: { items: T.slice(0, 3).map((t, i) => ({ data: [{ nasa_id: 'N' + i, title: 'NASA ' + t, media_type: 'image', center: 'JPL', description: t }], links: [{ href: PIC(i + 6), rel: 'preview', render: 'image', width: 640, height: 400 }] })) } };
      case 'api.openverse.org':
        return { results: T.slice(0, 4).map((t, i) => ({ title: 'Openverse ' + t, creator: 'creator ' + i, license: ['by-nc-sa', 'cc0', 'pdm', 'by-nc-nd'][i], license_version: i === 2 ? '' : '4.0', license_url: 'https://creativecommons.org/licenses/x/',
          thumbnail: PIC(i + 9), foreign_landing_url: 'https://www.flickr.com/photos/x/' + i, width: 1000, height: 600 + i * 200, source: 'flickr', mature: false, tags: [] })) };
      case 'api.crossref.org':
        return { message: { 'total-results': 9876, items: T.slice(0, 8).map((t, i) => ({ DOI: '10.1000/' + i, title: [t], URL: 'https://doi.org/10.1000/' + i, author: [{ family: 'Turing' }, { family: 'Church' }], published: { 'date-parts': [[1990 + i]] }, 'container-title': i % 3 ? ['Journal of Computation'] : [] })) } };
    }
    return {};
  };
  const delay = { 'www.wikidata.org': 260, 'openlibrary.org': 620, 'api.github.com': 410, 'api.crossref.org': 900 };
  window.fetch = (url, opts) => new Promise((resolve, reject) => {
    const host = new URL(url).hostname, d = body(host, url);
    const tm = setTimeout(() => resolve(new Response(JSON.stringify(d), { status: d.__status || 200, headers: { 'content-type': 'application/json' } })), delay[host] || 120);
    if (opts && opts.signal) opts.signal.addEventListener('abort', () => { clearTimeout(tm); reject(new DOMException('Aborted', 'AbortError')); });
  });
  if (P.get('offline')) Object.defineProperty(navigator, 'onLine', { get: () => false });
  // The frames share storage: each one sets its own language, theme and choices again when it starts
  try {
    localStorage.setItem('al.lang', P.get('lang')); localStorage.setItem('al.theme', P.get('theme'));
    localStorage.setItem('al.scoring', JSON.stringify(P.get('bm25') ? 'bm25' : 'classic'));
    // (the comparison frames write their own history below in one go: emptying it first could be read
    //  in between by another frame, which then had no history rows to tick: a rare red "compare" screen)
    if (!P.get('cmp')) localStorage.setItem('al.history', JSON.stringify(P.get('hist') ? [{ time: '10:01:02', q, total: 812, unique: 79, precision: 0.68, ok: '8/8' }, { time: '09:55:10', q: 'yapay zekâ', total: 640, unique: 65, precision: 0.65, ok: '8/8' }] : []));
    localStorage.setItem('al.judgments', '{}');
    sessionStorage.clear();
    if (P.get('cmp')) {       // Phase 4b: two saved searches with long names, their history rows (same time) and a meaning
      const at = (h, m, s) => new Date(2026, 11, 10, h, m, s);
      const ids = ['wiki-tr', 'wiki-en', 'wikidata', 'hn', 'openlibrary', 'github', 'stackoverflow', 'crossref'];
      const top = (p) => Array.from({ length: 10 }, (_, i) => ({ url: 'https://example.org/' + (i % 3 ? p : 'shared') + '/' + i, title: (i % 3 ? p : 'Shared') + ' result with a very long title Supercalifragilisticexpialidocious ' + i, score: 95 - i * 4, sourceId: ids[i % 8] }));
      const snap = (id, query, d, lang, scoring, extra) => Object.assign({ id, query, lang, scoring, sense: null, time: d.toISOString(), total: 12345, unique: 1234, relevant: 987, estPrecision: 0.684, realPrecision: null,
        ms: 1834.5, fromCache: false, perSource: ids.map((x, i) => ({ id: x, count: (i * 7) % 11, ms: 300 + i * 90, ok: x !== 'github' })), top: top(id) }, extra);
      const qa = 'Turing machine Supercalifragilisticexpialidocious halting problem', qb = 'Turing makinesi ve durma problemi üzerine çok uzun bir arama cümlesi';
      localStorage.setItem('al.snapshots', JSON.stringify([
        snap('fxB', qb, at(10, 5, 6), P.get('lang'), 'bm25', { sense: { id: 'Q1', name: 'hesaplama modeli' }, fromCache: true, realPrecision: 0.75, ms: 14.2 }),
        snap('fxA', qa, at(10, 1, 2), P.get('lang'), 'classic')]));
      localStorage.setItem('al.history', JSON.stringify([{ time: '10:05:06', q: qb, total: 14.2, unique: 1234, precision: 0.68, ok: '8/8' }, { time: '10:01:02', q: qa, total: 1834.5, unique: 1234, precision: 0.68, ok: '7/8' }]));
      // The 42 frames share this storage: each one's own search would add a history row and push the two rows
      // above out of the 15-row list of a frame that starts later. So these two keys stay as written here.
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) { if (k === 'al.history' || k === 'al.snapshots') return; return set.call(this, k, v); };
    }
    if (P.get('measure')) {   // Phase 4a: a finished measurement (8 sources × 5 rounds, one limit, one error, large values)
      const ids = ['wiki-tr', 'wiki-en', 'wikidata', 'hn', 'openlibrary', 'github', 'stackoverflow', 'crossref'], rounds = [];
      for (let r = 1; r <= 5; r++) ids.forEach((id, i) => {
        const status = id === 'github' && r === 2 ? 'limit' : id === 'crossref' && r === 4 ? 'error' : 'ok';
        rounds.push({ round: r, source: id, ms: 180 + i * 1530.37 + r * 211.9, ok: status === 'ok', count: status === 'ok' ? 10 : 0, status });
      });
      sessionStorage.setItem('al.measure', JSON.stringify({ query: q + ' ' + 'Supercalifragilisticexpialidocious', lang: P.get('lang'), scoring: 'classic', startedAt: '2026-12-10T11:02:03Z', rounds }));
    }
  } catch (e) {}
  addEventListener('DOMContentLoaded', () => {
    // Measure the final look, not the middle of a colour / position change
    document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '*, *::before, *::after { transition: none !important; animation: none !important; }' }));
    if (window.I18n) window.I18n.setLang(P.get('lang'));
    if (window.Theme) window.Theme.apply(P.get('theme'));
    const pin = document.getElementById('pinPanels');
    if (pin && pin.checked !== (P.get('pin') === '1')) { pin.checked = P.get('pin') === '1'; pin.dispatchEvent(new Event('change')); }
    const sc = document.getElementById('scoring');
    if (sc && P.get('bm25')) { sc.value = 'bm25'; sc.dispatchEvent(new Event('change')); }
  });

  const name = (el) => el.id ? '#' + el.id : el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.split(' ')[0] : '');
  // Contrast of every visible text against the colour behind it
  function contrast() {
    const W = document.documentElement.clientWidth;
    const parse = (c) => { const m = c.match(/[\d.]+/g); return m ? m.map(Number).concat(m.length === 3 ? [1] : []) : [0, 0, 0, 0]; };
    const lum = (r, g, b) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
    const blend = (top, under) => [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3])).concat([1]);
    const bgOf = (el) => {
      const layers = [];
      for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c[3] > 0) { layers.push(c); if (c[3] >= 1) break; } }
      let base = parse(getComputedStyle(document.body).backgroundColor); if (base[3] < 1) base = [255, 255, 255, 1];
      for (let i = layers.length - 1; i >= 0; i--) base = layers[i][3] >= 1 ? layers[i] : blend(layers[i], base);
      return base;
    };
    const bad = []; let min = 99;
    document.querySelectorAll('body *').forEach((el) => {
      if (el.closest('.brand, script, style, [hidden], [aria-hidden="true"], .sr-only, .skip-link, dialog:not([open])') || !el.getClientRects().length) return;
      if (!Array.prototype.some.call(el.childNodes, (n) => n.nodeType === 3 && n.textContent.trim())) return;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || el.disabled) return;
      let op = 1; for (let e = el; e; e = e.parentElement) op *= +getComputedStyle(e).opacity;
      if (op < 0.99) return;
      const r = el.getBoundingClientRect(); if (r.right < 0 || r.left > W || r.width < 1) return;
      const fg = parse(cs.color), bg = bgOf(el), f = fg[3] < 1 ? blend(fg, bg) : fg;
      const L1 = lum(f[0], f[1], f[2]), L2 = lum(bg[0], bg[1], bg[2]);
      const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
      const size = parseFloat(cs.fontSize), large = size >= 24 || (size >= 18.6 && +cs.fontWeight >= 700);
      min = Math.min(min, ratio);
      if (ratio < (large ? 3 : 4.5) - 0.01) bad.push(name(el) + ' ' + ratio.toFixed(2) + ' "' + el.textContent.trim().slice(0, 18) + '"');
    });
    return { min: +min.toFixed(2), bad: bad.slice(0, 6) };
  }
  function report() {
    const $ = (s) => document.querySelector(s);
    const W = document.documentElement.clientWidth;
    const wide = [];
    document.querySelectorAll('body *').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (!r.width || el.classList.contains('skip-link') || el.closest('.sr-only') || el.closest('details:not([open]) > :not(summary)') || el.closest('[hidden]') || getComputedStyle(el).visibility === 'hidden' || (el.closest('.tabs') && el !== $('.tabs'))) return;
      if (r.right > W + 1 || r.left < -1) {
        let p = el.parentElement, parentWide = false;
        while (p && p !== document.body) { const pr = p.getBoundingClientRect(); if (pr.right > W + 1 || pr.left < -1) { parentWide = true; break; } p = p.parentElement; }
        if (!parentWide) wide.push(name(el) + ' ' + Math.round(r.left) + '..' + Math.round(r.right));
      }
    });
    const hit = (a, b) => a.width && b.width && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
    const others = ['.brand', '.search-box', '.sys-status', '.settings summary'].map((s) => $(s)).filter((e) => e && e.offsetParent !== null);
    document.querySelectorAll('.topnav > *').forEach((c) => others.forEach((o) => { if (hit(c.getBoundingClientRect(), o.getBoundingClientRect())) wide.push('OVERLAP ' + name(c) + ' x ' + name(o)); }));
    // The two notices must not cover each other
    const n1 = $('#offlineMsg'), n2 = $('#updateBar');
    if (n1 && n2 && !n1.hidden && !n2.hidden && hit(n1.getBoundingClientRect(), n2.getBoundingClientRect())) wide.push('OVERLAP #offlineMsg x #updateBar');
    const d = $('#drawer'), dr = d && d.getBoundingClientRect();
    const out = { k: P.get('k'), w: innerWidth, lang: document.documentElement.lang, theme: document.documentElement.dataset.theme || 'light',
      overflowPx: document.documentElement.scrollWidth - W, offenders: wide.slice(0, 6), contrast: contrast(),
      drawer: d ? { open: d.classList.contains('open'), pinned: document.body.classList.contains('is-pinned'),
        fits: dr.left >= -1 && dr.right <= W + 1 && dr.top >= -1 && dr.bottom <= innerHeight + 1, left: Math.round(dr.left), right: Math.round(dr.right) } : null,
      notices: [n1 && !n1.hidden, n2 && !n2.hidden], judgeTables: document.querySelectorAll('#tab-judge table.conf').length,
      senses: document.querySelectorAll('#senses:not([hidden]) .sense-btn').length, senseOn: !!document.querySelector('#senses:not([hidden]) #senseClear'), senseCard: !!document.querySelector('#senseCard:not([hidden]) .sc-title'), extraRow: !!document.getElementById('row-wd-senses'),
      pvPanel: (() => { const p = $('#preview'); return !!p && !p.hidden && getComputedStyle(p).display !== 'none'; })(),
      pvInline: !!document.querySelector('#results .pv-inline:not([hidden]) .pv-wiki'),
      pvOverlap: (() => { const p = $('#preview'), m = $('#main'); return !!p && !p.hidden && getComputedStyle(p).display !== 'none' && hit(p.getBoundingClientRect(), m.getBoundingClientRect()); })(),
      panelWide: matchMedia(window.Preview.PANEL_MEDIA).matches,
      cmpOn: !!document.querySelector('#compareView:not([hidden]) .cmp-table'), cmpFits: (() => { const v = $('#compareView'), b = $('#drawerBody'); if (!v || v.hidden || !b) return null; const r = v.getBoundingClientRect(), br = b.getBoundingClientRect(); return r.left >= br.left - 1 && r.right <= br.right + 1 && v.scrollWidth <= v.clientWidth + 1; })(),
      mRows: document.querySelectorAll('#measureOut tr.m-row').length, mMore: document.querySelectorAll('#measureOut tr.m-more:not([hidden])').length,
      mFits: (() => { const t = $('#measureOut table'), b = $('#drawerBody'); if (!t || !b) return null; const r = t.getBoundingClientRect(), br = b.getBoundingClientRect(); return r.width > 0 && r.left >= br.left - 1 && r.right <= br.right + 1; })(),
      // Phase 5a: the Images tab: cards, columns, inside the column, the placeholder, the tabs' height
      img: (() => { const v = P.get('videos') ? 'vid' : 'img', g = $('#' + v + 'Grid'), m = $('#main'); if (!g || $(v === 'vid' ? '#videosView' : '#imagesView').hidden) return null; const gr = g.getBoundingClientRect(), mr = m.getBoundingClientRect();
        const cards = [...g.querySelectorAll('.img-card')];
        // Phase 5c: the author line: at most 2 lines (the long one really is cut), whole text in title
        const auth = [...g.querySelectorAll('.img-author')].map((a) => { const lh = parseFloat(getComputedStyle(a).lineHeight); return { lines: Math.round(a.getBoundingClientRect().height / lh), cut: a.scrollHeight > a.clientHeight + 1, full: a.title === a.textContent }; });
        return { authMax: Math.max(0, ...auth.map((a) => a.lines)), authCut: auth.some((a) => a.cut), authTitle: auth.every((a) => a.full), cards: cards.length, durs: g.querySelectorAll('.vid-dur').length, videoTags: document.querySelectorAll('video').length, cols: getComputedStyle(g).gridTemplateColumns.split(' ').length, broken: g.querySelectorAll('.img-broken').length,
          fits: gr.left >= mr.left - 1 && gr.right <= mr.right + 1 && cards.every((c) => { const r = c.getBoundingClientRect(); return r.left >= gr.left - 1 && r.right <= gr.right + 1 && c.scrollWidth <= c.clientWidth + 1; }),
          tabH: Math.min(...[...document.querySelectorAll('#kindTabs .kind-tab')].map((b) => b.getBoundingClientRect().height)) }; })(),
      // Phase 7a: the 🎤 button and the message under the search box
      voice: (() => { const b = $('#micBtn'), s = $('#voiceStatus'); if (!b) return null; const br = b.getBoundingClientRect(), sr = s.getBoundingClientRect(), q = $('#q').getBoundingClientRect();
        return { btn: !b.hidden && br.width > 0, w: Math.round(br.width), h: Math.round(br.height), inBox: br.right <= $('#searchForm').getBoundingClientRect().right + 1, pressed: b.getAttribute('aria-pressed'), shown: !s.hidden, msg: $('#voiceMsg').textContent,
          note: !$('#voiceNote').hidden, fits: sr.left >= -1 && sr.right <= W + 1 && s.scrollWidth <= s.clientWidth + 1, qW: Math.round(q.width) }; })(),
      // Phase 7b: the 🔊 buttons: one per result, inside its card, the first one reading
      say: (() => { const bs = [...document.querySelectorAll('#results > li.result .say-btn')]; if (!bs.length) return null;
        return { n: bs.length, cards: document.querySelectorAll('#results > li.result').length, on: bs.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent.trim()),
          shown: bs.every((b) => b.getBoundingClientRect().width > 0), fits: bs.every((b) => { const r = b.getBoundingClientRect(), c = b.closest('li.result').getBoundingClientRect(); return r.left >= c.left - 1 && r.right <= c.right + 1; }),
          h: Math.round(Math.min(...bs.map((b) => b.getBoundingClientRect().height))) }; })(),
      // Phase 4c: the "CSV indir" buttons: shown, inside the drawer, 44 px tall on phones
      csv: ['#measureCsv', '#cmpCsv'].map((id) => { const e = $(id), b = $('#drawerBody'); if (!e || !e.offsetParent || !b) return null;
        const r = e.getBoundingClientRect(), br = b.getBoundingClientRect();
        return { id, fits: r.left >= br.left - 1 && r.right <= br.right + 1, h: Math.round(r.height) }; }).filter(Boolean) };
    parent.postMessage(out, '*');
  }
  addEventListener('load', () => {
    const $ = (s) => document.querySelector(s);
    const after = () => {
      // 👍 / 👎 on the first three results (the "Evaluation" tab then has numbers and tables)
      if (P.get('marks')) document.querySelectorAll('#results .result').forEach((li, i) => { if (i < 3) li.querySelector(i === 1 ? '.jbtn.down' : '.jbtn.up').click(); });
      if (P.get('say')) $('#results .say-btn').click();
      if (P.get('why')) { const b = $('.score'); if (b) b.click(); }
      if (P.get('set')) $('#settings').open = true;
      if (P.get('drawer')) $('#openDrawer').click();
      if (P.get('tab')) $('#t-' + P.get('tab')).click();
      if (P.get('details')) $('#insToggle').click();
      if (P.get('menu')) $('#' + P.get('menu')).click();
      if (P.get('update')) $('#updateBar').hidden = false;
      if (P.get('cmp')) ['fxA', 'fxB'].forEach((id) => { const b = document.querySelector(`#historyBody input[data-sid="${id}"]`); if (b) b.click(); });   // Phase 4b: the comparison open
      if (P.get('measure') && $('#measureMore')) $('#measureMore').click();   // Phase 4a: Median / Fastest / Slowest open too
      if (P.get('pv')) {             // Phase 3c: the panel (wide screen: keyboard on the first result) or the button inside it
        // (a frame without focus gets no focus events, so the wide screen uses the mouse: rests on the first result)
        if (matchMedia(window.Preview.PANEL_MEDIA).matches) $('#results .r-snippet').dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); else $('#results .pv-btn').click();
        const iv = setInterval(() => { if (document.querySelector('.pv-wiki')) { clearInterval(iv); setTimeout(report, 300); } }, 100);
        return;
      }
      if (P.get('images') || P.get('videos')) {   // Phase 5a / 5b: the Images / Videos tab with its cards (and the placeholder of the picture that does not load)
        $(P.get('videos') ? '#k-videos' : '#k-images').click();
        const gridId = P.get('videos') ? '#vidGrid' : '#imgGrid';
        let n = 0;
        const iv = setInterval(() => {
          const lazy = document.querySelector(gridId + ' img[src^="https://example.invalid"][loading="lazy"]');
          if (lazy) lazy.loading = 'eager';          // below the fold of a small frame a lazy picture is never asked for
          if ((document.querySelectorAll(gridId + ' .img-card').length && $(gridId + ' .img-broken')) || ++n > 80) { clearInterval(iv); setTimeout(report, 300); }
        }, 100);
        return;
      }
      if (P.get('voice')) {          // Phase 7a: 🎤 on, then a long interim text or an error
        localStorage.removeItem('searchlens.voiceNote');
        $('#micBtn').click();
        const r = __recs[__recs.length - 1];
        if (P.get('voice') === 'listen') r.onresult({ results: [Object.assign([{ transcript: 'Supercalifragilisticexpialidocious Turing machine halting problem' }], { isFinal: false })] });
        else { r.onerror({ error: P.get('voice') }); r.onend(); }
        setTimeout(report, 400);
        return;
      }
      if (P.get('pick')) {           // choose the first meaning, wait for the narrowed search
        $('.sense-btn').click();
        const iv = setInterval(() => { if ($('#senseClear') && !$('#searchBtn').disabled && $('#results').children.length) { clearInterval(iv); setTimeout(report, 300); } }, 100);
        return;
      }
      setTimeout(report, 300);
    };
    setTimeout(() => {
      if (P.get('mode') !== 'results') return after();
      $('#q').value = q; $('#searchForm').requestSubmit();
      if (P.get('offline')) return after();         // "No internet connection": the results stay empty
      const iv = setInterval(() => {
        if (!$('#searchBtn').disabled && document.body.classList.contains('is-results') && $('#results').children.length) { clearInterval(iv); after(); }
      }, 100);
    }, 200);
  });
})();
"""


def frames_page(folder, state):
    """A page holding one frame per width and look for one state; it collects their reports."""
    cases = [(w, f'lang={l}&theme={t}&{STATES[state]}&k={state}') for w in WIDTHS for l, t in LOOKS]
    frames = ''.join(f'<iframe style="width:{w}px" src="{PAGE}#{h}"></iframe>' for w, h in cases)
    path = pathlib.Path(folder) / f'frames-{state}.html'
    path.write_text(f'''<!DOCTYPE html><html><head><meta charset="UTF-8"><title>layout</title>
<style>body{{margin:0;display:flex;flex-wrap:wrap;gap:4px;align-items:flex-start}} iframe{{flex:none;border:0;height:800px}}</style></head>
<body>{frames}<script>window.got = []; addEventListener('message', (e) => window.got.push(e.data));</script></body></html>''', encoding='utf-8')
    return path.as_uri(), len(cases)


def problems(r):
    """What is wrong in one report (empty list = fine)"""
    out = []
    if r['overflowPx'] > 0: out.append(f"scrolls sideways by {r['overflowPx']} px")
    out += r['offenders']
    dr = r['drawer'] or {}
    if r['k'] == 'judge' and not r.get('judgeTables'): out.append('Evaluation tab has no tables')
    if r['k'] == 'senses' and r.get('senses') != 4: out.append(f"\"Did you mean?\" line has {r.get('senses')} meanings, not 4")
    if r['k'] == 'sense' and not r.get('senseOn'): out.append('"Meaning: … ✕" is missing')
    if r['k'] == 'sense' and not r.get('senseCard'): out.append('the meaning\'s main page card is missing')
    if r['k'] == 'sensesrc' and not r.get('extraRow'): out.append('the extra request is missing from Sources')
    if r['k'] == 'preview':
        if r.get('panelWide') != (r['w'] >= 1360): out.append(f"panel mode at {r['w']} px is {r.get('panelWide')}")
        if r['w'] >= 1360 and not r.get('pvPanel'): out.append('the preview panel is missing')
        if r['w'] < 1360 and not r.get('pvInline'): out.append('the preview inside the result is missing')
        if r.get('pvOverlap'): out.append('the preview panel covers the results')
    if r['k'] not in ('senses', 'sense', 'sensesrc') and (r.get('senses') or r.get('senseOn')): out.append('meaning line shown where it should not be')
    if r['k'] == 'compare' and not (r.get('cmpOn') and r.get('cmpFits')): out.append(f"comparison: shown {r.get('cmpOn')}, fits {r.get('cmpFits')}")
    for k, want in (('measure', '#measureCsv'), ('compare', '#cmpCsv')):
        if r['k'] == k:
            e = next((x for x in r.get('csv', []) if x['id'] == want), None)
            if not e or not e['fits'] or (r['w'] <= 720 and e['h'] < 44): out.append(f"CSV button {want}: {e}")
    if r['k'] in ('images', 'videos'):
        im = r.get('img') or {}
        if not (im.get('authMax', 9) <= 2 and im.get('authCut') and im.get('authTitle')):
            out.append(f"author line: {im.get('authMax')} lines, cut {im.get('authCut')}, title {im.get('authTitle')} (want ≤ 2 lines, the long one cut, whole text in title)")
    if r['k'] == 'videos':
        im = r.get('img') or {}
        want = 2 if r['w'] <= 600 else 3 if r['w'] <= 1080 else 4
        if not (im.get('cards') == 9 and im.get('durs') == 5 and im.get('videoTags') == 0 and im.get('cols') == want and im.get('broken') == 1 and im.get('fits')) or (r['w'] <= 720 and im.get('tabH', 0) < 44):
            out.append(f'videos: {im} (want 9 cards, 5 length badges, no <video>, {want} columns, 1 placeholder, fits; tabs 44 px on phones)')
    if r['k'] == 'images':
        im = r.get('img') or {}
        want = 2 if r['w'] <= 600 else 3 if r['w'] <= 1080 else 4
        if not (im.get('cards') == 13 and im.get('cols') == want and im.get('broken') == 1 and im.get('fits')) or (r['w'] <= 720 and im.get('tabH', 0) < 44):
            out.append(f'images: {im} (want 13 cards, {want} columns, 1 placeholder, fits; tabs 44 px on phones)')
    if r['k'] == 'measure' and not (r.get('mRows') == 8 and r.get('mMore') == 8 and r.get('mFits')): out.append(f"measurement table: rows {r.get('mRows')}, open {r.get('mMore')}, fits {r.get('mFits')}")
    if r['k'] in ('drawer', 'overview', 'timeline', 'judge', 'measure', 'compare') and not (dr.get('open') and dr.get('fits')): out.append(f'drawer does not fit: {dr}')
    if r['k'] == 'pin' and r['w'] > 1080 and not (dr.get('pinned') and dr['left'] >= 0 and dr['right'] <= r['w']): out.append(f'pinned panel off screen: {dr}')
    if r['k'] == 'notices' and r['notices'] != [True, True]: out.append(f"notices not shown: {r['notices']}")
    if r['k'] == 'say':
        s = r.get('say') or {}
        want = {'tr': 'Durdur', 'en': 'Stop'}[r['lang']]
        if not (s.get('n') == s.get('cards') and s.get('n', 0) > 0 and s.get('on') == [want] and s.get('shown') and s.get('fits') and s.get('h', 0) >= 28):
            out.append(f'read aloud: {s} (want a button on every card, the first "{want}", inside the card, 28 px line + 46 px tap area)')
    if r['k'] in ('listen', 'voiceerr'):
        v = r.get('voice') or {}
        want = {'listen': {'tr': 'Dinleniyor…', 'en': 'Listening…'}, 'voiceerr': {'tr': 'Ses tanıma için internet gerekli', 'en': 'Speech recognition needs an internet connection'}}[r['k']][r['lang']]
        ok = v.get('btn') and v.get('inBox') and v.get('w', 0) >= 44 and v.get('h', 0) >= 44 and v.get('shown') and v.get('fits') and v.get('msg') == want and v.get('qW', 0) >= 60
        ok = ok and (v.get('pressed') == 'true' and v.get('note') if r['k'] == 'listen' else v.get('pressed') == 'false')
        if not ok: out.append(f'voice: {v} (want 🎤 44 px inside the box, "{want}", the message on screen, the box ≥ 60 px)')
    out += ['low contrast ' + b for b in r['contrast']['bad']]
    return out


def main():
    states = sys.argv[1].split(',') if len(sys.argv) > 1 else list(STATES)
    unknown = [s for s in states if s not in STATES]
    if unknown:
        print('Unknown state(s):', ', '.join(unknown), '| known:', ', '.join(STATES)); return 2
    folder = tempfile.mkdtemp(prefix='searchlens-layout-')
    c = Chrome()
    total = bad = 0
    lowest = {}
    try:
        c.call('Page.enable')
        c.call('Page.addScriptToEvaluateOnNewDocument', source=SCRIPT)
        c.call('Emulation.setDeviceMetricsOverride', width=1600, height=1200, deviceScaleFactor=1, mobile=False)
        for state in states:
            url, n = frames_page(folder, state)
            c.call('Page.navigate', url=url)
            got = []
            for _ in range(600):                      # at most 60 s per state
                time.sleep(0.1)
                got = c.js('window.got || []') or []
                if len(got) >= n: break
            fails = 0
            for r in sorted(got, key=lambda r: (r['w'], r['lang'])):
                total += 1
                lowest[r['theme']] = min(lowest.get(r['theme'], 99), r['contrast']['min'])
                p = problems(r)
                if p:
                    fails += 1
                    print(f"  FAIL {state:9} {r['w']:>4} px {r['lang']} {r['theme']:5} " + ' | '.join(p))
            missing = n - len(got)
            if missing:
                fails += missing
                print(f'  FAIL {state:9} {missing} of {n} screens did not report (timed out)')
            bad += fails
            total += missing
            print(f"  {'OK  ' if not fails else 'FAIL'} {state:9} {n - fails}/{n} screens", flush=True)
    finally:
        c.close()
        shutil.rmtree(folder, ignore_errors=True)
    print(f"\n{total - bad}/{total} screens passed · lowest text contrast: "
          + ', '.join(f'{k} {v}:1' for k, v in sorted(lowest.items())))
    return 0 if bad == 0 else 1


if __name__ == '__main__':
    sys.exit(main())
