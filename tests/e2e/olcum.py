# -*- coding: utf-8 -*-
"""olcum.py — Phase 4a: the measurement lab ("Measure 5×" in Behind the scenes → Sources).
No internet: sample answers (ortak.MOCK) and a local web server. Run: python tests/e2e/olcum.py

The sample answers below know the measurement's requests (they ask with cache "no-store";
a search does not) and give them fixed delays:
  base=ms                 extra delay for every measurement request
  delay=host:a/b/c/d/e    the 1st, 2nd … measurement request to that host waits a, b, c … ms
  limit=host:k            the k-th measurement request to that host answers 429 (after 1 s)
(the sample answers themselves always add 120 ms)
"""
import time, json
import ortak
check = ortak.check
EXTRA = r"""
(() => {
  const P = new URLSearchParams(location.hash.slice(1));
  const base = +(P.get('base') || 0);
  const delays = {}; (P.get('delay') || '').split(',').filter(Boolean).forEach((x) => { const [h, v] = x.split(':'); delays[h] = v.split('/').map(Number); });
  const limit = {}; (P.get('limit') || '').split(',').filter(Boolean).forEach((x) => { const [h, k] = x.split(':'); limit[h] = +k; });
  window.__m = {}; window.__search = 0; window.__errs = [];
  addEventListener('error', (e) => __errs.push(String(e.message)));
  addEventListener('unhandledrejection', (e) => __errs.push(String(e.reason)));
  const inner = window.fetch;
  window.fetch = (url, opts) => {
    const u = new URL(url, location.href);
    if (u.origin === location.origin) return inner(url, opts);
    if (!(opts && opts.cache === 'no-store')) { __search++; return inner(url, opts); }
    const h = u.hostname, k = (__m[h] = (__m[h] || 0) + 1);
    const wait = (ms) => new Promise((ok, no) => { const id = setTimeout(ok, ms);
      if (opts.signal) opts.signal.addEventListener('abort', () => { clearTimeout(id); no(new DOMException('Aborted', 'AbortError')); }); });
    if (limit[h] === k) return wait(1000).then(() => new Response('{"message":"Too Many Requests"}', { status: 429 }));
    const d = delays[h] ? delays[h][(k - 1) % delays[h].length] : base;
    return wait(d).then(() => inner(url, opts));
  };
})();
"""
srv, port = ortak.serve()
BASE = f'http://127.0.0.1:{port}/index.html'
c = ortak.Chrome(); J = c.js
done = lambda: ortak.done(c)
wait = lambda cond, n=80: ortak.wait(c, cond, n)
running = "!document.getElementById('measureStop').hidden"
m_total = lambda: J("Object.values(__m).reduce((a, b) => a + b, 0)")
row = lambda sid: J(f"(() => {{ const r = document.querySelector('#measureOut tr.m-row[data-src=\"{sid}\"]'); if (!r) return null; const c = r.querySelectorAll('td'); "
                   "return { mean: c[0].textContent, sd: c[1].textContent, ok: c[2].textContent, fast: r.classList.contains('m-fast') }; })()")
tonum = lambda s: float(s.replace('.', '').replace(',', '.')) if s not in ('—', '') else None   # Turkish 1.234,5 → 1234.5
try:
    c.call('Page.enable'); c.call('Page.addScriptToEvaluateOnNewDocument', source=ortak.MOCK + EXTRA)
    c.call('Emulation.setDeviceMetricsOverride', width=1280, height=900, deviceScaleFactor=1, mobile=False)
    c.call('Emulation.setFocusEmulationEnabled', enabled=True)
    H = 'lang=tr&theme=light&base=100&delay=api.github.com:0/400/800/1200/1600,hn.algolia.com:0&limit=api.crossref.org:2'

    print('\n1. No search on the screen → the button is off')
    c.call('Page.navigate', url=BASE + '#' + H); wait("!!window.Measure && document.readyState === 'complete'")
    check('home page: "5 kez ölç" is off, with a hint', J("document.getElementById('measureBtn').disabled && document.getElementById('measureBtn').textContent === '5 kez ölç'")
          and J("document.getElementById('measureProgress').textContent") == 'Ölçmek için önce bir arama yap.', J("document.getElementById('measureProgress').textContent"))

    print('\n2. A search, a 👍, then the link in "Details"')
    J("document.getElementById('q').value = 'Turing machine'; document.getElementById('searchForm').requestSubmit()"); time.sleep(0.3); done(); time.sleep(0.3)
    J("document.querySelector('#results .result .jbtn.up').click()"); time.sleep(0.2)
    before = J("JSON.stringify({ list: document.getElementById('results').innerHTML, href: location.href, hist: history.length, judge: localStorage.getItem('al.judgments'), cache: sessionStorage.getItem('al.cache'), title: document.title })")
    s0 = J("__search")
    J("document.getElementById('insToggle').getAttribute('aria-expanded') === 'false' && document.getElementById('insToggle').click()"); time.sleep(0.2)
    J("document.querySelector('#insBody [data-measure-link]').click()"); time.sleep(0.7)
    check('"Kaynak hızlarını 5 kez ölç" in Details opens Behind the scenes → Sources at the measurement',
          J("document.getElementById('drawer').classList.contains('open') && !document.getElementById('tab-sources').hidden && document.activeElement.id === 'measureBtn'"),
          J("document.activeElement.id"))
    check('heading "Ölçüm", button on', J("document.getElementById('measureTitle').textContent") == 'Ölçüm' and not J("document.getElementById('measureBtn').disabled"))

    print('\n3. Measure 5×: progress, Stop, one measurement at a time')
    J("document.getElementById('measureBtn').click()"); time.sleep(0.15)
    check('"Tur 1/5" and "Durdur" while it runs; the button is off', J("document.getElementById('measureProgress').textContent") == 'Tur 1/5' and J(running)
          and J("document.getElementById('measureStop').textContent") == 'Durdur' and J("document.getElementById('measureBtn').disabled"), J("document.getElementById('measureProgress').textContent"))
    J("document.getElementById('measureBtn').disabled = false; document.getElementById('measureBtn').click(); document.getElementById('measureBtn').disabled = true")   # forced second start: ignored
    t0 = time.time()
    wait("/Tur 2\\/5/.test(document.getElementById('measureProgress').textContent)", 60)
    check('2 s pause between rounds (round 2 starts ≥ 2 s after round 1)', time.time() - t0 >= 2.0, round(time.time() - t0, 2))
    wait("!(" + running + ")", 300)
    check('finished: the Stop button is gone, the button is on again', not J(running) and not J("document.getElementById('measureBtn').disabled"))
    m = J("JSON.stringify(__m)")
    check('exactly 40 requests: 5 rounds × 8 sources, 5 to each source (the cache was skipped)', m_total() == 40 and all(v == 5 for v in json.loads(m).values()) and len(json.loads(m)) == 8, m)
    check('no search requests during the measurement', J("__search") == s0, (J("__search"), s0))

    print('\n4. The figures')
    rows = J("[...document.querySelectorAll('#measureOut tr.m-row')].map(r => r.dataset.src)")
    check('one row per source (8)', len(rows) == 8, rows)
    gh = row('github')
    mean, sd = tonum(gh['mean']), tonum(gh['sd'])
    print('      GitHub:', gh)
    check('GitHub (delays 0/400/800/1200/1600 + 120 ms): mean ≈ 920 ms', mean is not None and abs(mean - 920) <= 60, gh)
    check('GitHub: sample std dev ≈ 632,5 (n − 1; with n it would be 565,7)', sd is not None and abs(sd - 632.5) <= 40, gh)
    check('GitHub: success 5/5', gh['ok'] == '5/5', gh)
    cr = row('crossref')
    print('      Crossref:', cr)
    check('Crossref: the 429 counted as "1 sınır aşıldı", success 4/5', cr['ok'] == '4/51 sınır aşıldı', cr)
    check('…and left out of the mean (the 1 s answer would raise it above 400 ms)', tonum(cr['mean']) is not None and abs(tonum(cr['mean']) - 220) <= 40, cr)
    hn = row('hn')
    check('fastest mean (Hacker News, no extra delay): bold + ★, the only one', hn['fast'] and J("document.querySelectorAll('#measureOut .m-fast').length") == 1
          and J("!!document.querySelector('#measureOut tr.m-fast th b') && document.querySelector('#measureOut tr.m-fast .m-star').textContent === '★'"), hn)
    check('meta line "“Turing machine” · 5 tur · …" and the note', J("document.querySelector('#measureOut .m-meta').textContent.startsWith('“Turing machine” · 5 tur · ')")
          and 'İlk tur genelde daha yavaştır çünkü bağlantı ilk kez kurulur.' in J("document.querySelector('#measureOut .m-note').textContent"))
    check('Median / Fastest / Slowest hidden until "Daha fazla"', J("[...document.querySelectorAll('#measureOut tr.m-more')].every(r => r.hidden)"))
    J("document.getElementById('measureMore').click()"); time.sleep(0.2)
    check('"Daha fazla" → Medyan, En hızlı, En yavaş under each row; button "Daha az"', J("[...document.querySelectorAll('#measureOut tr.m-more')].every(r => !r.hidden)")
          and J("/Medyan .* · En hızlı .* · En yavaş /.test(document.querySelector('#measureOut tr.m-more').textContent)") and J("document.getElementById('measureMore').textContent") == 'Daha az')
    gm = J("document.querySelector('#measureOut tr.m-row[data-src=\"github\"]').nextElementSibling.textContent")
    import re
    med, lo, hi = [float(x) for x in re.findall(r'(\d+)', gm.replace('.', ''))[:3]]
    check('GitHub: median ≈ 920, fastest ≈ 120, slowest ≈ 1.720 ms', abs(med - 920) <= 60 and abs(lo - 120) <= 60 and abs(hi - 1720) <= 60, gm)

    print('\n5. Nothing of the search changed; raw data kept')
    after = J("JSON.stringify({ list: document.getElementById('results').innerHTML, href: location.href, hist: history.length, judge: localStorage.getItem('al.judgments'), cache: sessionStorage.getItem('al.cache'), title: document.title })")
    b, a = json.loads(before), json.loads(after)
    check('result list and scores unchanged', a['list'] == b['list'])
    check('address and history unchanged', a['href'] == b['href'] and a['hist'] == b['hist'], (a['href'], b['href']))
    check('👍 / 👎 marks (al.judgments) unchanged', a['judge'] == b['judge'] and b['judge'] and 'turing machine' in b['judge'])
    check('the cache (al.cache) was not written', a['cache'] == b['cache'])
    raw = J("JSON.parse(sessionStorage.getItem('al.measure'))")
    check('sessionStorage al.measure: {query, lang, scoring, startedAt, rounds}', sorted(raw.keys()) == ['lang', 'query', 'rounds', 'scoring', 'startedAt']
          and raw['query'] == 'Turing machine' and raw['lang'] == 'tr' and raw['scoring'] == 'classic', list(raw.keys()))
    check('40 records {round, source, ms, ok, count, status}', len(raw['rounds']) == 40 and all(sorted(r.keys()) == ['count', 'ms', 'ok', 'round', 'source', 'status'] for r in raw['rounds'])
          and sum(1 for r in raw['rounds'] if r['status'] == 'limit') == 1, raw['rounds'][:2])
    check('log: start and end lines', J("/Ölçüm başladı: “Turing machine”, 8 kaynak × 5 tur/.test(document.getElementById('log').textContent) && /Ölçüm bitti: 5\\/5 tur/.test(document.getElementById('log').textContent)"))

    print('\n6. English')
    J("document.querySelector('[data-set-lang=\"en\"]').click()"); time.sleep(0.3)
    check('EN: "Measure 5×", "Measurement", headers and note', J("document.getElementById('measureBtn').textContent") == 'Measure 5×' and J("document.getElementById('measureTitle').textContent") == 'Measurement'
          and J("[...document.querySelectorAll('#measureOut thead th')].map(t => t.textContent).join('|')") == 'Source|Mean (ms)|Std dev|Success'
          and 'The first round is usually slower' in J("document.querySelector('#measureOut .m-note').textContent")
          and J("document.querySelector('#measureOut tr.m-row[data-src=\"crossref\"] .m-ok').textContent") == '4/51 limit reached')

    print('\n7. Stop: the finished rounds are kept')
    n0 = m_total()
    J("document.getElementById('measureBtn').click()")
    wait(f"Object.values(__m).reduce((a, b) => a + b, 0) >= {n0 + 24}", 200); time.sleep(1.2)   # round 3 has answered: now in the pause
    check('"Round 3/5" while it runs', J("document.getElementById('measureProgress').textContent") == 'Round 3/5', J("document.getElementById('measureProgress').textContent"))
    J("document.getElementById('measureStop').click()"); time.sleep(0.3)
    check('Stop → ends at once', not J(running))
    time.sleep(2.5)
    check('no more requests after Stop', m_total() == n0 + 24, m_total() - n0)
    check('note "(stopped, 3/5 rounds)", the table from 3 rounds', '(stopped, 3/5 rounds)' in J("document.querySelector('#measureOut .m-meta').textContent")
          and J("document.querySelector('#measureOut tr.m-row[data-src=\"github\"] .m-ok').textContent") == '3/3', J("document.querySelector('#measureOut .m-meta').textContent"))
    check('saved: 24 records', len(J("JSON.parse(sessionStorage.getItem('al.measure')).rounds")) == 24)
    J("document.querySelector('[data-set-lang=\"tr\"]').click()"); time.sleep(0.3)
    check('TR: "(durduruldu, 3/5 tur)"', '(durduruldu, 3/5 tur)' in J("document.querySelector('#measureOut .m-meta').textContent"))
    check('result list still unchanged', J("document.getElementById('results').innerHTML") == b['list'])
    check('no page errors', J("JSON.stringify(__errs)") == '[]', J("JSON.stringify(__errs)"))
finally:
    c.close(); srv.terminate()
ortak.finish()
