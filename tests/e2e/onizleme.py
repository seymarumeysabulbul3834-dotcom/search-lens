# -*- coding: utf-8 -*-
"""onizleme.py — Phase 3c: the preview panel with real mouse / keyboard events, Behind the scenes, cache, errors.
No internet: sample answers (ortak.MOCK) and a local web server. Run: python tests/e2e/onizleme.py
"""
import time, json
import ortak
check = ortak.check
EXTRA = r"""
(() => {
  const P = new URLSearchParams(location.hash.slice(1));
  window.__calls = []; window.__errs = []; addEventListener('error', (e) => { if (!(e.target && e.target.tagName === 'IMG')) __errs.push(e.message); });
  const inner = window.fetch;
  window.fetch = (url, opts) => {
    window.__calls.push(String(url));
    if (P.get('pvfail') && String(url).includes('/rest_v1/')) return Promise.reject(new TypeError('Failed to fetch'));
    return inner(url, opts);
  };
})();
"""
srv, port = ortak.serve()
BASE = f'http://127.0.0.1:{port}/index.html'
c = ortak.Chrome(); J = c.js
done = lambda n=80: ortak.done(c, 'true', n)
wait = lambda cond, n=40: ortak.wait(c, cond, n)
nav_n = [0]
def nav(hash_, w=1440):   # a new address each time (&n=…): only the #hash changing would not load the page again
    nav_n[0] += 1
    c.call('Emulation.setDeviceMetricsOverride', width=w, height=900, deviceScaleFactor=1, mobile=False)
    c.call('Page.navigate', url=f"{BASE}?q=Turing%20machine&n={nav_n[0]}#{hash_}"); time.sleep(0.6); done(); time.sleep(0.3)
def at(i, scroll=True):   # centre-left of the i-th result's snippet
    return J(f"(() => {{ const li = document.querySelectorAll('#results > li.result')[{i}]; if ({'true' if scroll else 'false'}) li.scrollIntoView({{ block: 'center' }}); const r = li.querySelector('.r-snippet').getBoundingClientRect(); return [r.left + 40, r.top + r.height / 2]; }})()")
def move(x, y): c.call('Input.dispatchMouseEvent', type='mouseMoved', x=x, y=y)
panel = lambda: J("document.getElementById('preview').hidden ? null : (document.querySelector('#preview .pv-title') || {}).textContent")
rest = lambda: [u for u in J("window.__calls") if '/rest_v1/' in u]
try:
    c.call('Page.enable'); c.call('Page.addScriptToEvaluateOnNewDocument', source=ortak.MOCK + EXTRA)
    print('\n1. Mouse rests 400 ms → panel; another result → updated; no flicker')
    nav('lang=tr&theme=light')
    J("sessionStorage.clear()")
    scores0 = J("[...document.querySelectorAll('#results .score')].map(b => b.textContent).join()")
    x, y = at(0); move(x, y); time.sleep(0.2)
    check('after 200 ms: no panel yet', panel() is None, panel())
    time.sleep(0.4)
    check('after 600 ms: panel with the first result', panel() == J("document.querySelector('#results .r-title').textContent"), panel())
    wait("!!document.querySelector('#preview .pv-wiki')")
    check('Wikipedia result: first paragraph from page/summary (1 request)', J("document.querySelector('#preview .pv-text').textContent.startsWith('A Turing machine')") and len(rest()) == 1, rest())
    wait("(() => { const i = document.querySelector('#preview .pv-thumb'); return !i || i.complete; })()"); time.sleep(0.2)   # the test picture fails and is removed: not a redraw
    J("window.__mut = 0; new MutationObserver(() => window.__mut++).observe(document.getElementById('preview'), { childList: true, subtree: true, characterData: true, attributes: true })")
    for k in range(10): move(x + k * 7, y); time.sleep(0.08)
    time.sleep(0.5)
    check('moving inside the same result: the panel is not redrawn (no flicker)', J("window.__mut") == 0, J("window.__mut"))
    x3, y3 = at(2)
    t3 = J("document.querySelectorAll('#results > li.result')[2].querySelector('.r-title').textContent")
    src3 = J("document.querySelectorAll('#results > li.result')[2].querySelector('.r-src-name').textContent")
    move(x3, y3); time.sleep(0.7)
    check('another result → the panel follows', panel() == t3, (panel(), t3))
    check('non-Wikipedia result (' + src3 + '): no new request, its own information', len(rest()) == 1 and J("!!document.querySelector('#preview .pv-score') && !document.querySelector('#preview .pv-loading')"), rest())
    J("document.querySelectorAll('#results > li.result')[2].scrollIntoView({ block: 'start' })"); time.sleep(0.3)
    move(*at(2, False)); time.sleep(0.6)
    xs = [at(i, False) for i in (3, 4, 5)]   # all on screen: no scrolling under the mouse
    for (a, b) in xs: move(a, b); time.sleep(0.1)
    time.sleep(0.15)
    check('passing quickly over results: the panel does not jump', panel() == t3, panel())
    time.sleep(0.5)
    check('…and follows the one the mouse rests on', panel() == J("document.querySelectorAll('#results > li.result')[5].querySelector('.r-title').textContent"), panel())
    pr = J("(() => { const r = document.getElementById('preview').getBoundingClientRect(); return [r.left + 40, r.top + 60]; })()")
    move(*pr); time.sleep(0.6)
    check('mouse moves into the panel: it stays', panel() is not None)
    check('panel does not cover the results column', J("(() => { const p = document.getElementById('preview').getBoundingClientRect(), m = document.getElementById('main').getBoundingClientRect(); return p.left >= m.right; })()"))
    c.key('Escape', 27); time.sleep(0.2)
    check('Esc closes it', panel() is None)
    check('the scores did not change', J("[...document.querySelectorAll('#results .score')].map(b => b.textContent).join()") == scores0)

    print('\n2. Keyboard')
    J("document.getElementById('q').focus()")
    for _ in range(40):
        c.key('Tab', 9)
        if J("!!document.activeElement.closest('#results li.result')"): break
    time.sleep(0.15)
    check('Tab reaches a result → the panel opens at once', panel() == J("document.activeElement.closest('li.result').querySelector('.r-title').textContent"), (panel(), J("document.activeElement.outerHTML.slice(0, 80)")))
    c.key('Escape', 27); time.sleep(0.2)
    check('Esc closes it, the focus stays on the result', panel() is None and J("!!document.activeElement.closest('#results li.result')"))

    print('\n3. Behind the scenes (separate, not counted)')
    check('Sources: "Wikipedia · önizlemeler" row after the 8 sources, 1 request', J("(() => { const r = document.getElementById('row-preview'); return !!r && r.parentElement.lastElementChild === r && r.textContent.includes('Wikipedia · önizlemeler') && /İstek\\s*1/.test(r.textContent); })()"), J("(document.getElementById('row-preview')||{}).textContent"))
    check('8 source rows + 1, Overview still 8/8', J("document.querySelectorAll('#srcBody .src-item').length === 9 && document.getElementById('kpis').textContent.includes('8/8')"))
    check('Timeline: preview requests listed under the axis, not as bars', J("document.querySelectorAll('#waterfall .wf-row').length === 8 && document.querySelectorAll('#waterfall .pv-reqs li').length === 1"))
    check('System log: request and answer lines', J("/Önizleme: istek → tr\\.wikipedia\\.org/.test(document.getElementById('log').textContent) && /Önizleme ← HTTP 200/.test(document.getElementById('log').textContent)"))

    print('\n4. Cache')
    nav('lang=tr&theme=light')
    n0 = len(rest())
    x, y = at(0); move(x, y); time.sleep(0.8)
    check('after a reload the summary comes from the cache (no request)', len(rest()) == n0 == 0 and J("!!document.querySelector('#preview .pv-wiki')"), rest())
    check('Timeline / log say "önbellek"', J("document.querySelector('#waterfall .pv-reqs li').textContent.includes('önbellek') && /önizlemesi önbellekten/.test(document.getElementById('log').textContent)"))

    print('\n5. Error → silently what we have')
    J("sessionStorage.clear()")
    nav('lang=en&theme=dark&pvfail=1')
    J("sessionStorage.clear()")
    x, y = at(1); move(x, y); time.sleep(0.9)
    check('panel shows the result\'s own description, no error text', panel() is not None and J("!document.querySelector('#preview .pv-wiki') && !document.querySelector('#preview .pv-loading') && !/error|hata/i.test(document.getElementById('preview').textContent)"), J("document.getElementById('preview').textContent.slice(0, 200)"))
    check('the error is in the log and Sources', J("/Preview of .* could not be loaded/.test(document.getElementById('log').textContent) && /Errors\\s*1/.test(document.getElementById('row-preview').textContent)"))

    print('\n6. Narrow screen and pinned panels: no panel, the button instead')
    nav('lang=tr&theme=light', w=1280)
    x, y = at(0); move(x, y); time.sleep(0.7)
    check('1280 px: no panel on hover, "Önizle" button visible', panel() is None and J("getComputedStyle(document.querySelector('#results .pv-btn')).display !== 'none'"))
    nav('lang=tr&theme=light', w=1440)
    check('1440 px: the button is hidden (the panel is used)', J("getComputedStyle(document.querySelector('#results .pv-btn')).display === 'none'"))
    J("document.getElementById('openDrawer').click()"); time.sleep(0.3)
    J("{ const p = document.getElementById('pinPanels'); p.checked = true; p.dispatchEvent(new Event('change')); }"); time.sleep(0.4)
    x, y = at(0); move(x, y); time.sleep(0.7)
    check('pinned panels: no preview panel, the button is back', panel() is None and J("getComputedStyle(document.querySelector('#results .pv-btn')).display !== 'none'"))
    J("{ const p = document.getElementById('pinPanels'); p.checked = false; p.dispatchEvent(new Event('change')); }"); time.sleep(0.3)
    check('no page errors', J("JSON.stringify(__errs)") == '[]', J("JSON.stringify(__errs)"))
finally:
    c.close(); srv.terminate()
ortak.finish()
