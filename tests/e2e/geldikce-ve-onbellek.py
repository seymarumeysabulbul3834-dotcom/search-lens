# -*- coding: utf-8 -*-
"""geldikce-ve-onbellek.py — Phase 2d: results as they arrive without jumping, and the cache.
No internet: sample answers (ortak.MOCK) and a local web server. Run: python tests/e2e/geldikce-ve-onbellek.py
"""
import os, time, json
import ortak
check = ortak.check
# hold=host,... keeps a source's answer back until the test calls __release() (no wall-clock race);
# fail=host:n fails it n times; counts requests per host.
# Fixed: the "live" checks used fixed delays (slow=host:1500 …) and lost the race on a busy machine
# (reproduced with CPU throttling ×4: "live summary in English" saw the finished search); and a
# "Search again" click could land while the page's own start search was still running (ignored).
EXTRA = r"""
(() => {
  const P = new URLSearchParams(location.hash.slice(1));
  window.__calls = {};
  const hold = new Set((P.get('hold') || '').split(',').filter(Boolean));
  let open = null; const gate = new Promise((r) => { open = r; });
  window.__release = () => open();
  const left = {}; (P.get('fail') || '').split(',').filter(Boolean).forEach((x) => { const [h, n] = x.split(':'); left[h] = +n; });
  const inner = window.fetch;
  window.__errs = []; addEventListener('error', (e) => __errs.push(e.message));
  window.fetch = (url, opts) => {
    const h = new URL(url).hostname;
    window.__calls[h] = (window.__calls[h] || 0) + 1;
    if (left[h] > 0) { left[h]--; return Promise.reject(new TypeError('Failed to fetch')); }
    return (hold.has(h) ? gate : Promise.resolve()).then(() => inner(url, opts));
  };
})();
"""
srv, port = ortak.serve()
BASE = f'http://127.0.0.1:{port}/index.html'
c = ortak.Chrome(); J = c.js
done = lambda cond='true', n=80: ortak.done(c, cond, n)
wait_js = lambda cond, n=100: ortak.wait(c, cond, n)
nav_n = [0]
def nav(q, hash_):
    nav_n[0] += 1
    c.call('Page.navigate', url=f"{BASE}?q={q}&n={nav_n[0]}#{hash_}")
    for _ in range(50):
        time.sleep(0.1)
        if J("document.readyState === 'complete' && !!window.Stream"): break
def submit(q):
    J(f"document.getElementById('q').value = {json.dumps(q)}; document.getElementById('searchForm').requestSubmit()")
calls = lambda: json.loads(J("JSON.stringify(window.__calls)"))
diff = lambda a, b: {h: b[h] - a.get(h, 0) for h in b if b[h] != a.get(h, 0)}
order = lambda: J("[...document.querySelectorAll('#results > li.result')].map(li => li.dataset.key)")
scores = lambda: J("[...document.querySelectorAll('#results .score')].map(b => +b.textContent.replace(/\\D/g, ''))")
sorted_ok = lambda: (lambda s: all(s[i-1] >= s[i] for i in range(1, len(s))))(scores())
try:
    c.call('Page.enable'); c.call('Page.addScriptToEvaluateOnNewDocument', source=ortak.MOCK + EXTRA)
    c.call('Emulation.setDeviceMetricsOverride', width=1280, height=800, deviceScaleFactor=1, mobile=False)
    c.call('Emulation.setFocusEmulationEnabled', enabled=True)
    # THROTTLE=4 → the page runs 4× slower (the condition that exposed the old race)
    if os.environ.get('THROTTLE'): c.call('Emulation.setCPUThrottlingRate', rate=float(os.environ['THROTTLE']))

    print('\n1. Results as they arrive')
    nav('turing', 'lang=tr&theme=light&hold=api.crossref.org,api.github.com')
    J("sessionStorage.clear()")
    wait_js("document.querySelectorAll('#results > li.result').length > 0 && /2 kaynak bekleniyor/.test(document.getElementById('resultStats').textContent)")
    st = J("document.getElementById('resultStats').textContent")
    n_mid = J("document.querySelectorAll('#results > li.result').length")
    check('results on screen before the slow sources answer', n_mid > 0 and not J("!!document.querySelector('#sysStatus.done')"), (n_mid, st))
    check('live summary "N sonuç · 2 kaynak bekleniyor"', st == f'{n_mid} sonuç · 2 kaynak bekleniyor', st)
    check('no "Tekrar dene" and no "no results" text while waiting', J("document.getElementById('retryBtn').hidden && !document.querySelector('#results .empty-msg')"))
    check('list sorted by score while nobody reads', sorted_ok(), scores()[:10])
    J("__release()")
    done()
    check('done: sorted, summary normal', sorted_ok() and J("/^\\d+ sonuç · [\\d,]+ sn$/.test(document.getElementById('resultStats').textContent)"), J("document.getElementById('resultStats').textContent"))
    kp = J("[...document.querySelectorAll('#kpis .stat')].map(s => s.querySelector('dt').textContent.trim() + '=' + s.querySelector('.stat-v').textContent)")
    first = [x for x in kp if x.startswith('İlk sonuç süresi')]
    check('Overview: "İlk sonuç süresi" card', len(first) == 1 and 'ms' in first[0], kp)
    print('     ', first, [x for x in kp if x.startswith('Toplam')])
    net_order = order(); net_scores = scores()

    print('\n2. No jumping while reading (scrolled down)')
    nav('turing', 'lang=tr&theme=light&hold=api.crossref.org')
    done()                                 # the page's own start search first (a click during it is ignored)
    J("sessionStorage.clear()")
    J("document.getElementById('freshSearch').click()") ; time.sleep(0.1)
    for _ in range(30):
        if J("document.querySelectorAll('#results > li.result').length > 12"): break
        time.sleep(0.1)
    J("window.scrollTo(0, 400)"); time.sleep(0.2)
    seen = J("(() => { const out = []; for (const li of document.querySelectorAll('#results > li.result')) { const r = li.getBoundingClientRect(); if (r.top < innerHeight) out.push([li.dataset.key, Math.round(r.top)]); } return out; })()")
    J("__release()")
    done()
    time.sleep(0.2)
    now = J("(() => { const m = {}; for (const li of document.querySelectorAll('#results > li.result')) m[li.dataset.key] = Math.round(li.getBoundingClientRect().top); return m; })()")
    moved = [(k, t, now.get(k)) for k, t in seen if now.get(k) != t]
    check('cards seen while scrolled did not move', not moved and len(seen) > 3, moved[:5])
    o = order()
    check('seen part kept its order', o[:len(seen)] == [k for k, _ in seen])
    late = J("[...document.querySelectorAll('#results > li.result')].map((li, i) => li.dataset.key.includes('doi.org') ? i : -1).filter(i => i >= 0)")
    check('late results (Crossref) were put below the seen part', late and min(late) >= len(seen), (late, len(seen)))
    J("window.scrollTo(0, 0)"); time.sleep(0.4)
    check('back at the top → full sort is applied', sorted_ok(), scores()[:12])
    check('same list as a normal search (order and scores)', order() == net_order and scores() == net_scores)

    print('\n3. No jumping while a result has focus')
    nav('turing', 'lang=en&theme=dark&hold=api.crossref.org')
    done()
    J("document.getElementById('freshSearch').click()"); time.sleep(0.1)
    for _ in range(30):
        if J("document.querySelectorAll('#results > li.result').length > 3"): break
        time.sleep(0.1)
    J("document.querySelector('#results > li.result .r-title').focus({preventScroll: true})")
    k0 = J("document.querySelector('#results > li.result').dataset.key")
    J("__release()")
    done(); time.sleep(0.2)
    check('focused first result stays first, focus kept', J("document.querySelector('#results > li.result').dataset.key") == k0 and J("document.activeElement.classList.contains('r-title')"))
    J("document.activeElement.blur()"); time.sleep(0.3)
    check('focus leaves → full sort', sorted_ok())

    print('\n4. Cache')
    nav('turing', 'lang=tr&theme=light')
    done()
    J("sessionStorage.clear()")
    J("document.getElementById('freshSearch').click()"); time.sleep(0.2); done("true")
    time.sleep(0.3)
    a = calls()
    t0 = time.time(); submit('Turing'); done("document.getElementById('q').value === 'Turing'"); t_cache = time.time() - t0
    check('same search again (other case): no request at all', diff(a, calls()) == {}, diff(a, calls()))
    check('8 sources marked "önbellek" in Sources', J("document.querySelectorAll('#srcBody .badge.cache').length") == 8)
    check('Timeline: 8 cache marks, value "önbellek"', J("document.querySelectorAll('#waterfall .seg-cache').length === 8 && document.querySelector('#waterfall .wf-cache').textContent === 'önbellek'"))
    kp = J("Object.fromEntries([...document.querySelectorAll('#kpis .stat')].map(s => [s.querySelector('dt').textContent.trim(), s.querySelector('.stat-v').textContent + ' | ' + s.querySelector('.stat-s').textContent]))")
    check('parallel speed-up "—", fastest source "—" (no network)', kp.get('Paralel hızlanma', '').startswith('—') and kp.get('En hızlı kaynak', '').startswith('—'), kp)
    check('Sources card says "8 tanesi önbellekten"', any(k.startswith('Başarılı kaynak') and '8 tanesi önbellekten' in v for k, v in kp.items()), kp)
    check('Sources row note "Önbellekten (az önce alındı)"', J("document.querySelector('#srcBody .src-note').textContent").startswith('Önbellekten (az önce alındı)'))
    check('log line "önbellekten … istek gönderilmedi"', J("document.getElementById('log').textContent.includes('önbellekten')"))
    check('cached results identical to the network ones', order() == net_order and scores() == net_scores)
    stat_cached = J("document.getElementById('resultStats').textContent")
    print('      cached repeat:', stat_cached)
    submit('kedi'); done("document.getElementById('q').value === 'kedi'")
    b = calls()
    J("history.back()"); time.sleep(0.2); done("document.getElementById('q').value === 'Turing'")
    check('back → from the cache, no request', diff(b, calls()) == {} and J("document.querySelectorAll('#srcBody .badge.cache').length") == 8, diff(b, calls()))
    b = calls()
    J("document.getElementById('moreBtn').click()"); time.sleep(0.2)
    check('"Yeniden ara (önbelleksiz)" in the ⋯ menu', J("!document.getElementById('freshSearch').hidden && document.getElementById('freshSearch').textContent.trim() === 'Yeniden ara (önbelleksiz)'"))
    J("document.getElementById('freshSearch').click()"); time.sleep(0.2); done()
    check('no-cache search asks all 8 sources', sum(diff(b, calls()).values()) == 8, diff(b, calls()))
    check('no "önbellek" badges after it', J("document.querySelectorAll('#srcBody .badge.cache').length") == 0)
    c.call('Page.reload'); time.sleep(0.8); done()
    check('page reload (sessionStorage): from the cache', J("document.querySelectorAll('#srcBody .badge.cache').length") == 8 and calls() == {}, calls())
    J("document.getElementById('homeBtn').click()"); time.sleep(0.2); J("document.getElementById('moreBtn').click()"); time.sleep(0.2)
    check('no "Yeniden ara" on the home page', J("document.getElementById('freshSearch').hidden"))
    J("document.getElementById('moreBtn').click()")

    print('\n5. Failed sources are not cached; retry answers are')
    nav('m%C3%BChendis', 'lang=tr&theme=light&fail=api.crossref.org:2')
    done()
    check('crossref failed', J("!!document.querySelector('#row-crossref .badge.err')"))
    a = calls()
    submit('mühendis'); time.sleep(0.2); done()
    check('same search: only the failed source is asked again', diff(a, calls()) == {'api.crossref.org': 1}, diff(a, calls()))
    a = calls()
    J("document.getElementById('retryBtn').click()"); time.sleep(0.2); done("document.getElementById('retryBtn').hidden")
    check('retry asks it (network)', diff(a, calls()) == {'api.crossref.org': 1}, diff(a, calls()))
    a = calls()
    submit('Mühendis'); time.sleep(0.2); done()
    check('after a successful retry it comes from the cache too', diff(a, calls()) == {} and J("document.querySelectorAll('#srcBody .badge.cache').length") == 8, diff(a, calls()))

    print('\n6. Language change during a live search')
    nav('turing', 'lang=tr&theme=light&hold=api.crossref.org')
    done()
    J("document.getElementById('freshSearch').click()")
    wait_js("document.querySelectorAll('#results > li.result').length > 0 && /1 kaynak bekleniyor/.test(document.getElementById('resultStats').textContent)")
    J("document.querySelector('[data-set-lang=\"en\"]').click()"); time.sleep(0.2)
    check('live summary in English', J("/^\\d+ results? · waiting for \\d+ sources?$/.test(document.getElementById('resultStats').textContent)"), J("document.getElementById('resultStats').textContent"))
    check('cards in English', J("document.querySelector('#results .score').getAttribute('aria-label').startsWith('Why')"))
    J("__release()")
    done()
    check('no page errors', J("JSON.stringify(__errs)") == '[]', J("JSON.stringify(__errs)"))
finally:
    c.close(); srv.terminate()
ortak.finish()
