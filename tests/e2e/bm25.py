# -*- coding: utf-8 -*-
"""bm25.py — Phase 2e: the BM25 scoring choice (no new request, saved, back to Classic gives the same list).
No internet: sample answers (ortak.MOCK) and a local web server. Run: python tests/e2e/bm25.py
"""
import time, json
import ortak
check = ortak.check
EXTRA = r"""(() => { window.__calls = 0; const f = window.fetch; window.fetch = (u, o) => { __calls++; return f(u, o); }; window.__errs = []; addEventListener('error', e => __errs.push(e.message)); })();"""
c = ortak.Chrome(); J = c.js
done = lambda: ortak.done(c)
sc = lambda: J("[...document.querySelectorAll('#results .score')].map(b => +b.textContent.replace(/\\D/g, ''))")
setm = lambda m: J(f"(() => {{ const s = document.getElementById('scoring'); s.value = '{m}'; s.dispatchEvent(new Event('change')); }})()")
try:
    c.call('Page.enable'); c.call('Page.addScriptToEvaluateOnNewDocument', source=ortak.MOCK + EXTRA)
    c.call('Emulation.setDeviceMetricsOverride', width=1280, height=800, deviceScaleFactor=1, mobile=False)
    c.call('Page.navigate', url=ortak.PAGE + '?q=Turing%20machine#lang=tr&theme=light'); time.sleep(0.8); done(); time.sleep(0.3)
    check('default is Klasik', J("document.getElementById('scoring').value") == 'classic' and J("document.getElementById('filterDot').hidden"))
    classic = sc(); n0 = J("__calls"); stats0 = J("document.getElementById('resultStats').textContent")
    J("document.getElementById('filterBtn').click()"); time.sleep(0.2)
    check('Filtrele panel: "Puanlama" with Klasik / BM25', J("document.querySelector('label[for=scoring]').textContent") == 'Puanlama' and J("[...document.querySelectorAll('#scoring option')].map(o => o.textContent).join('/')") == 'Klasik/BM25')
    setm('bm25'); time.sleep(0.3)
    bm = sc()
    check('BM25: scores changed, list sorted, no new request', bm != classic and all(bm[i-1] >= bm[i] for i in range(1, len(bm))) and J("__calls") == n0, (bm[:8], J('__calls'), n0))
    check('same number of results', len(bm) == len(classic))
    check('filter dot shows a non-default choice', not J("document.getElementById('filterDot').hidden"))
    J("document.querySelector('#results .score').click()"); time.sleep(0.2)
    why = J("document.querySelector('#results .why:not([hidden])').innerText")
    check('"Neden N puan? · BM25" term by term, with idf and length effect, and a note', '· BM25' in why and '“turing” terimi' in why and 'nadirlik (idf)' in why and 'uzunluk etkisi' in why and 'BM25: her terim' in why, why[:300])
    J("document.querySelector('[data-set-lang=\"en\"]').click()"); time.sleep(0.3)
    why_en = J("document.querySelector('#results .why:not([hidden])').innerText")
    check('English: decimals with a point, "rarity (idf)"', 'Term “turing”' in why_en and 'rarity (idf)' in why_en and ',' not in why_en.split('rarity (idf) ')[1][:4], why_en[:300])
    check('Overview / Insights redrawn with BM25 (precision card present)', J("document.querySelectorAll('#kpis .stat').length") == 7)
    check('choice saved (localStorage al.scoring)', J("localStorage.getItem('al.scoring')") == '"bm25"', J("localStorage.getItem('al.scoring')"))
    sid = c.call('Page.addScriptToEvaluateOnNewDocument', source="localStorage.setItem('al.scoring', '\"bm25\"'); localStorage.setItem('al.lang', 'en');")['identifier']
    c.call('Page.reload'); time.sleep(0.8); done(); time.sleep(0.3)
    c.call('Page.removeScriptToEvaluateOnNewDocument', identifier=sid)
    check('saved choice is used when the page opens', J("document.getElementById('scoring').value") == 'bm25' and sc() == bm, (J("document.getElementById('scoring').value"), sc()[:6], bm[:6]))
    setm('classic'); time.sleep(0.3)
    check('back to Klasik: exactly the old scores and order', sc() == classic, (sc()[:8], classic[:8]))
    check('no page errors', J("JSON.stringify(__errs)") == '[]', J("JSON.stringify(__errs)"))
finally:
    c.close()
ortak.finish()
