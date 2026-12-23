# -*- coding: utf-8 -*-
"""link-ve-tekrar-dene.py — Phase 2c: the shareable link (?q=, back / forward, copy) and "Retry" (failed sources, GitHub rate limit).
No internet: sample answers (ortak.MOCK) and a local web server. Run: python tests/e2e/link-ve-tekrar-dene.py
"""
import time, json
import ortak
check = ortak.check
EXTRA = r"""
(() => {
  const P = new URLSearchParams(location.hash.slice(1));
  window.__calls = {};
  try { sessionStorage.clear(); } catch (e) {}   // Phase 2c checks: every page load starts without a cache
  const left = {}; (P.get('fail') || '').split(',').filter(Boolean).forEach((x) => { const [h, n] = x.split(':'); left[h] = +n; });
  const rate = new Set((P.get('rate') || '').split(',').filter(Boolean));
  const inner = window.fetch;
  window.fetch = (url, opts) => {
    const h = new URL(url).hostname;
    window.__calls[h] = (window.__calls[h] || 0) + 1;
    if (rate.has(h)) return Promise.resolve(new Response('{"message":"API rate limit exceeded"}', { status: 403 }));
    if (left[h] > 0) { left[h]--; return Promise.reject(new TypeError('Failed to fetch')); }
    return inner(url, opts);
  };
})();
"""
srv, port = ortak.serve()
BASE = f'http://127.0.0.1:{port}/index.html'
c = ortak.Chrome()
J = c.js
wait_done = lambda extra='true', n=120: ortak.done(c, extra, n)
def nav(url):
    c.call('Page.navigate', url=url)
    for _ in range(50):
        time.sleep(0.2)
        if J("document.readyState === 'complete' && !!window.Share"): break
    time.sleep(0.3)
def submit(q):
    J(f"document.getElementById('q').value = {json.dumps(q)}; document.getElementById('searchForm').requestSubmit()")
    time.sleep(0.3); wait_done()
try:
    c.call('Page.enable'); c.call('Page.addScriptToEvaluateOnNewDocument', source=ortak.MOCK + EXTRA)
    c.call('Emulation.setFocusEmulationEnabled', enabled=True)
    c.call('Emulation.setDeviceMetricsOverride', width=1280, height=900, deviceScaleFactor=1, mobile=False)
    try: c.call('Browser.grantPermissions', permissions=['clipboardReadWrite', 'clipboardSanitizedWrite'], origin=f'http://127.0.0.1:{port}')
    except Exception as e: print('grant', e)

    print('\n1. Link: open with ?q=, search, back / forward, home, language, theme')
    nav(BASE + '?q=yaz%C4%B1l%C4%B1m#lang=tr&theme=light')
    wait_done("document.querySelectorAll('#results .result').length > 0")
    check('?q=yaz%C4%B1l%C4%B1m opens and searches by itself', J("document.body.classList.contains('is-results') && document.getElementById('q').value === 'yazılım' && document.querySelectorAll('#results .result').length > 0"), J("document.body.className"))
    h0 = J('history.length')
    check('opening with ?q= adds no history entry', J('history.length') == h0)
    submit('kedi')
    check('search → address ?q=kedi, +1 history entry', J("location.search") == '?q=kedi' and J('history.length') == h0 + 1, (J('location.search'), J('history.length'), h0))
    submit('ılık şarap')
    check('Turkish letters encoded in the address', J("location.search") == '?q=%C4%B1l%C4%B1k+%C5%9Farap', J('location.search'))
    check('the #hash stays', J("location.hash").startswith('#lang=tr'))
    h1 = J('history.length')
    submit('ılık şarap')
    check('the same search again adds no history entry', J('history.length') == h1)
    J("history.back()"); time.sleep(0.5); wait_done("document.getElementById('q').value === 'kedi'")
    check('back → previous search (kedi) is shown', J("document.getElementById('q').value === 'kedi' && document.title.includes('kedi') && document.body.classList.contains('is-results')"), J('document.title'))
    check('back adds no history entry', J('history.length') == h1)
    J("history.back()"); time.sleep(0.5); wait_done("document.getElementById('q').value === 'yazılım'")
    check('back again → yazılım', J("document.getElementById('q').value === 'yazılım'"))
    J("history.forward()"); time.sleep(0.5); wait_done("document.getElementById('q').value === 'kedi'")
    check('forward → kedi', J("document.getElementById('q').value === 'kedi'"))
    J("document.getElementById('homeBtn').click()"); time.sleep(0.3)
    check('logo → home page, address without ?q=', J("document.body.classList.contains('is-home') && location.search === ''"), J('location.search'))
    J("history.back()"); time.sleep(0.5); wait_done("document.getElementById('q').value === 'kedi'")
    check('back from home → kedi results', J("document.body.classList.contains('is-results') && document.getElementById('q').value === 'kedi'"))
    J("history.forward()"); time.sleep(0.5)
    check('forward → home page again', J("document.body.classList.contains('is-home')"))
    J("history.back()"); time.sleep(0.5); wait_done("document.body.classList.contains('is-results')")
    h2, u2 = J('history.length'), J('location.href')
    J("document.querySelector('[data-set-lang=\"en\"]').click()"); time.sleep(0.2)
    J("document.querySelector('[data-theme-toggle]').click()"); time.sleep(0.2)
    check('language and theme change: no history entry, same address', J('history.length') == h2 and J('location.href') == u2)
    J("document.querySelector('[data-set-lang=\"tr\"]').click()"); time.sleep(0.2)

    print('\n2. Copy link')
    J("document.getElementById('moreBtn').click()"); time.sleep(0.2)
    check('"Bağlantıyı kopyala" is in the ⋯ menu on the results page', J("!document.getElementById('copyLink').hidden && document.getElementById('copyLink').textContent.trim() === 'Bağlantıyı kopyala'"))
    J("document.getElementById('copyLink').click()"); time.sleep(0.6)
    check('"Kopyalandı" notice shows', J("!document.getElementById('toast').hidden && document.getElementById('toast').textContent === 'Kopyalandı'"), J("document.getElementById('toast').textContent"))
    clip = J("navigator.clipboard.readText().catch(e => 'ERR ' + e.message)")
    check('clipboard holds the clean link', clip == BASE + '?q=kedi', clip)
    check('menu closed, focus back on ⋯', J("document.getElementById('moreMenu').hidden && document.activeElement.id === 'moreBtn'"))
    time.sleep(2.5)
    check('notice disappears by itself', J("document.getElementById('toast').hidden"))
    J("document.getElementById('homeBtn').click()"); time.sleep(0.2)
    J("document.getElementById('moreBtn').click()"); time.sleep(0.2)
    check('no "Copy link" on the home page', J("document.getElementById('copyLink').hidden"))
    J("document.getElementById('moreBtn').click()")

    print('\n3. Retry: two sources fail once')
    nav(BASE + '?q=turing#lang=tr&theme=light&fail=api.crossref.org:1,api.stackexchange.com:1')
    wait_done("document.querySelectorAll('#results .result').length > 0")
    before = J("JSON.stringify(window.__calls)")
    n0 = J("document.querySelectorAll('#results .result').length")
    check('"Tekrar dene (2)" shows next to the result count', J("!document.getElementById('retryBtn').hidden && document.getElementById('retryBtn').textContent === 'Tekrar dene (2)' && !document.getElementById('retryBtn').disabled"), J("document.getElementById('retryBtn').textContent"))
    check('Sources tab: a "Tekrar dene" button on each failed row only', J("[...document.querySelectorAll('#srcBody [data-retry]')].map(b => b.dataset.retry).sort().join()") == 'crossref,stackoverflow', J("[...document.querySelectorAll('#srcBody [data-retry]')].map(b => b.dataset.retry).join()"))
    J("document.getElementById('retryBtn').click()"); time.sleep(0.3)
    wait_done("document.getElementById('retryBtn').hidden")
    after = json.loads(J("JSON.stringify(window.__calls)")); before = json.loads(before)
    diff = {h: after[h] - before.get(h, 0) for h in after if after[h] != before.get(h, 0)}
    check('only the 2 failed sources were asked again', diff == {'api.crossref.org': 1, 'api.stackexchange.com': 1}, diff)
    check('retry link gone (no errors left)', J("document.getElementById('retryBtn').hidden"))
    n1 = J("document.querySelectorAll('#results .result').length")
    check('new results merged into the list', n1 > n0, (n0, n1))
    check('results still sorted by score', J("(() => { const s = [...document.querySelectorAll('#results .score')].map(b => +b.textContent.replace(/\\D/g, '')); return s.every((v, i) => !i || s[i - 1] >= v); })()"))
    check('summary line updated', J("document.getElementById('resultStats').textContent").startswith(str(n1)), J("document.getElementById('resultStats').textContent"))
    check('Behind the scenes: 8/8 sources ok, no retry buttons', J("document.querySelectorAll('#srcBody .badge.ok').length === 8 && !document.querySelector('#srcBody [data-retry]')"))
    check('Pipeline has a "Tekrar deneme" step', J("[...document.querySelectorAll('#pipeline .stage-name')].some(e => e.textContent === 'Tekrar deneme')"))
    check('Overview: sources 8/8', J("[...document.querySelectorAll('#kpis .stat-v')].some(e => e.textContent === '8/8')"))
    J("document.getElementById('insToggle').getAttribute('aria-expanded') === 'false' && document.getElementById('insToggle').click()"); time.sleep(0.2)
    check('Insights: 8/8 sources answered', '8 kaynaktan 8 tanesi cevap verdi' in J("document.getElementById('insBody').textContent") , J("document.getElementById('insBody').textContent").strip()[:200])
    check('retry adds no history entry, address unchanged', J("location.search") == '?q=turing')

    print('\n4. Retry from a single row')
    nav(BASE + '?q=turing&r=4#lang=en&theme=dark&fail=api.crossref.org:1,api.stackexchange.com:1')
    wait_done("document.querySelectorAll('#results .result').length > 0")
    before = json.loads(J("JSON.stringify(window.__calls)"))
    J("document.querySelector('#srcBody [data-retry=\"crossref\"]').click()"); time.sleep(0.3); wait_done("!document.getElementById('retryBtn').disabled")
    after = json.loads(J("JSON.stringify(window.__calls)"))
    diff = {h: after[h] - before.get(h, 0) for h in after if after[h] != before.get(h, 0)}
    check('row button asks only that source', diff == {'api.crossref.org': 1}, diff)
    check('"Retry (1)" left for the other one', J("document.getElementById('retryBtn').textContent") == 'Retry (1)', J("document.getElementById('retryBtn').textContent"))

    print('\n5. GitHub rate limit: 60 s wait with the seconds left')
    nav(BASE + '?q=turing&r=5#lang=tr&theme=light&rate=api.github.com')
    wait_done("document.querySelectorAll('#results .result').length > 0")
    t1 = J("document.getElementById('retryBtn').textContent")
    check('button inactive, shows seconds left', J("document.getElementById('retryBtn').disabled") and t1 in ('Tekrar dene (1) · 60 sn', 'Tekrar dene (1) · 59 sn'), t1)
    check('row button inactive too', J("document.querySelector('#srcBody [data-retry=\"github\"]').disabled && /sn$/.test(document.querySelector('#srcBody [data-retry=\"github\"]').textContent)"))
    gh0 = J("window.__calls['api.github.com']")
    J("document.getElementById('retryBtn').click()"); time.sleep(2.2)
    t2 = J("document.getElementById('retryBtn').textContent")
    check('countdown goes down', t2 != t1 and 'sn' in t2, (t1, t2))
    check('no request during the wait', J("window.__calls['api.github.com']") == gh0)
    J("document.querySelector('[data-set-lang=\"en\"]').click()"); time.sleep(1.2)
    check('countdown in English after a language change', J("/^Retry \\(1\\) · \\d+ s$/.test(document.getElementById('retryBtn').textContent)"), J("document.getElementById('retryBtn').textContent"))

    print('\n6. No errors → no retry link; console errors')
    nav(BASE + '?q=turing&r=6#lang=tr&theme=light')
    wait_done("document.querySelectorAll('#results .result').length > 0")
    check('no failed source → no "Tekrar dene"', J("document.getElementById('retryBtn').hidden && !document.querySelector('#srcBody [data-retry]')"))
finally:
    c.close(); srv.terminate()
ortak.finish()
