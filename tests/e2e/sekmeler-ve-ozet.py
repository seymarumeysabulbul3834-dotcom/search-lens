# -*- coding: utf-8 -*-
"""sekmeler-ve-ozet.py — Source tabs on phones fit (320–1280 px, turning the phone) and the summary line from the cache.
No internet: sample answers (ortak.MOCK) and a local web server. Run: python tests/e2e/sekmeler-ve-ozet.py
"""
import time, json
import ortak
check = ortak.check
EXTRA = r"""(() => { const P = new URLSearchParams(location.hash.slice(1)); const left = {}; (P.get('fail') || '').split(',').filter(Boolean).forEach((x) => { const [h, n] = x.split(':'); left[h] = +n; });
  if (P.get('clear')) try { sessionStorage.clear(); } catch (e) {}
  const inner = window.fetch; window.fetch = (u, o) => { const h = new URL(u).hostname; if (left[h] > 0) { left[h]--; return Promise.reject(new TypeError('Failed to fetch')); } return inner(u, o); }; })();"""
c = ortak.Chrome(); J = c.js
done = lambda n=80: ortak.done(c, 'true', n)
N = [0]
def go(w, h):
    N[0] += 1
    c.call('Emulation.setDeviceMetricsOverride', width=w, height=780, deviceScaleFactor=2, mobile=w < 600)
    c.call('Page.navigate', url=ortak.PAGE + f'?q=Turing%20machine&n={N[0]}#' + h)
    time.sleep(0.6); done(); time.sleep(0.2)
TABS = r"""(() => { const box = document.getElementById('filterChips'); const br = box.getBoundingClientRect();
  const tabs = [...box.querySelectorAll('.tab')]; const cut = tabs.filter(t => { const r = t.getBoundingClientRect(); return r.right > br.right + 0.5 || r.left < br.left - 0.5; }).map(t => t.textContent.trim());
  const more = [...document.querySelectorAll('#moreSrc [data-filter]')].length;
  const row = document.querySelector('.tabs-row').getBoundingClientRect(); const mw = document.getElementById('moreSrcWrap'); const fb = document.getElementById('filterBtn').getBoundingClientRect();
  return { shown: tabs.length - 1, more, cut, scroll: box.scrollWidth > box.clientWidth + 1, total: new Set([...document.querySelectorAll('#results > li.result')].map(li => li.querySelector('.r-src-name').textContent)).size, filterInside: fb.right <= innerWidth + 0.5, labels: tabs.map(t => t.textContent.trim().replace(/\s+/g, ' ')) }; })()"""
try:
    c.call('Page.enable'); c.call('Page.addScriptToEvaluateOnNewDocument', source=ortak.MOCK + EXTRA)
    print('\n2. Source tabs on phones')
    for lang, theme in [('tr', 'light'), ('en', 'dark')]:
        for w in [320, 340, 360, 375, 390, 414, 768, 1280]:
            go(w, f'lang={lang}&theme={theme}')
            r = J(TABS)
            check(f'{w} {lang}: no cut tab, no sideways scroll; {r["shown"]} tabs + {r["more"]} in More = {r["total"]} sources; Filter on screen  {r["labels"]}',
                  not r['cut'] and not r['scroll'] and r['shown'] + r['more'] == r['total'] and r['filterInside'], r)
    # a source picked from "More" (its name on the button) still fits
    go(360, 'lang=tr&theme=light')
    J("document.getElementById('moreSrcBtn').click()"); time.sleep(0.2)
    J("document.querySelectorAll('#moreSrc [data-filter]')[document.querySelectorAll('#moreSrc [data-filter]').length - 1].click()"); time.sleep(0.3)
    r = J(TABS)
    check('360 tr: a source picked from More, row still fits', not r['cut'] and not r['scroll'], r)
    # turning the phone: 390 → 740 → 390
    go(390, 'lang=tr&theme=light'); a = J(TABS)['shown']
    c.call('Emulation.setDeviceMetricsOverride', width=740, height=390, deviceScaleFactor=2, mobile=True); time.sleep(0.5)
    b = J(TABS)
    c.call('Emulation.setDeviceMetricsOverride', width=390, height=780, deviceScaleFactor=2, mobile=True); time.sleep(0.5)
    r = J(TABS)
    check(f'phone turned 390→740→390: tabs fitted again ({a} → {b["shown"]} → {r["shown"]})', b['shown'] >= a and not b['cut'] and r['shown'] == a and not r['cut'], (a, b, r))

    print('\n1. Summary line from the cache')
    c.call('Emulation.setDeviceMetricsOverride', width=1280, height=800, deviceScaleFactor=1, mobile=False)
    c.call('Page.navigate', url=ortak.PAGE + '?q=kedi#lang=tr&theme=light&clear=1&fail=api.crossref.org:1'); time.sleep(0.6); done()
    s1 = J("document.getElementById('resultStats').textContent")
    check('network search: time shown', s1.endswith(' sn') and 'önbellek' not in s1, s1)
    J("document.getElementById('q').value='kedi'; document.getElementById('searchForm').requestSubmit()"); time.sleep(0.4); done()
    s2 = J("document.getElementById('resultStats').textContent")
    check(f'7 from the cache + 1 over the network: time shown ("{s2}")', s2.endswith(' sn') and J("document.querySelectorAll('#srcBody .badge.cache').length") == 7, s2)
    J("document.getElementById('q').value='KEDİ'; document.getElementById('searchForm').requestSubmit()"); time.sleep(0.4); done()
    s3 = J("document.getElementById('resultStats').textContent")
    check(f'all 8 from the cache: "{s3}"', s3.endswith(' sonuç · önbellekten'), s3)
    J("document.querySelector('[data-set-lang=\"en\"]').click()"); time.sleep(0.3)
    s4 = J("document.getElementById('resultStats').textContent")
    check(f'English: "{s4}"', s4.endswith(' results · from cache'), s4)
finally:
    c.close()
ortak.finish()
