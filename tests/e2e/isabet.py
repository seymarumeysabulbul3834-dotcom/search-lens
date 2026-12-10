# -*- coding: utf-8 -*-
"""isabet.py — Phase 3a: 👍 / 👎, real precision, the Evaluation tab, clearing the marks.
No internet: sample answers (ortak.MOCK) and a local web server. Run: python tests/e2e/isabet.py
"""
import time, json
import ortak
check = ortak.check
EXTRA = "window.__errs = []; addEventListener('error', e => __errs.push(e.message)); window.confirm = () => window.__confirm !== false;"
c = ortak.Chrome(); J = c.js
done = lambda: ortak.done(c)
order = lambda: J("[...document.querySelectorAll('#results .result')].map(l => l.dataset.key + '=' + l.querySelector('.score').textContent)")
try:
    c.call('Page.enable'); c.call('Page.addScriptToEvaluateOnNewDocument', source=ortak.MOCK + EXTRA)
    c.call('Emulation.setDeviceMetricsOverride', width=1280, height=900, deviceScaleFactor=1, mobile=False)
    c.call('Page.navigate', url=ortak.PAGE + '?q=Turing%20machine#lang=tr&theme=light'); time.sleep(0.8); done(); time.sleep(0.3)
    n = J("document.querySelectorAll('#results .result').length")
    check('every result has 👍 and 👎 (with Turkish names)', J("document.querySelectorAll('#results .jbtn.up').length") == n and J("document.querySelector('#results .jbtn.up').getAttribute('aria-label')") == 'İlgili' and J("document.querySelector('#results .jbtn.down').getAttribute('aria-label')") == 'İlgisiz', n)
    check('desktop: faint until hover', J("getComputedStyle(document.querySelector('#results .judge')).opacity") == '0.4')
    before = order()
    J("document.getElementById('insToggle').getAttribute('aria-expanded') === 'false' && document.getElementById('insToggle').click()")
    time.sleep(0.2)
    check('no marks: hint in Details', 'Sonuçları 👍/👎 ile işaretleyerek gerçek isabeti ölç.' in J("document.getElementById('insBody').innerText"))
    # mark 1st 👍, 2nd 👎, 3rd 👍
    J("const r = document.querySelectorAll('#results .result'); r[0].querySelector('.jbtn.up').click(); r[1].querySelector('.jbtn.down').click(); r[2].querySelector('.jbtn.up').click();")
    time.sleep(0.2)
    check('pressed state + accent colour', J("document.querySelectorAll('#results .jbtn[aria-pressed=true]').length") == 3 and J("document.querySelector('#results .jbtn.on').classList.contains('up')"))
    check('scores and order unchanged', order() == before)
    ins = J("document.getElementById('insBody').innerText")
    check('Details: "Tahmini isabet … · Gerçek isabet %67 (3 işaretli sonuçtan)" + Klasik / BM25 uyum', 'Gerçek isabet %67 (3 işaretli sonuçtan)' in ins and 'Klasik %' in ins and 'BM25 %' in ins and 'Tahmini isabet %' in ins, ins[-300:])
    J("document.querySelectorAll('#results .result')[2].querySelector('.jbtn.up').click()"); time.sleep(0.2)
    check('pressing again removes the mark', J("document.querySelectorAll('#results .jbtn[aria-pressed=true]').length") == 2 and 'Gerçek isabet %50 (2 işaretli sonuçtan)' in J("document.getElementById('insBody').innerText"))
    st = J("JSON.parse(localStorage.getItem('al.judgments'))")
    check('saved in localStorage under the simplified query + address', list(st.keys()) == ['turing machine'] and len(st['turing machine']['items']) == 2, st)
    # Evaluation tab
    J("document.getElementById('openDrawer').click()"); time.sleep(0.3); J("document.getElementById('t-judge').click()"); time.sleep(0.2)
    tab = J("document.getElementById('tab-judge').innerText")
    print(tab)
    check('Değerlendirme tab: this search, all searches, two 2×2 tables each, list, clear button', 'Bu arama: “Turing machine”' in tab and 'Bütün işaretli aramalar' in tab and J("document.querySelectorAll('#tab-judge table.conf').length") == 4 and 'İşaretli aramalar' in tab and not J("document.getElementById('clearJudge').hidden"), tab[:400])
    # language
    J("document.querySelector('[data-set-lang=\"en\"]').click()"); time.sleep(0.3)
    tab_en = J("document.getElementById('tab-judge').innerText")
    check('English: Evaluation tab redrawn', 'This search: “Turing machine”' in tab_en and 'All marked searches' in tab_en and 'Real precision 50%' in tab_en, tab_en[:300])
    J("document.querySelector('[data-set-lang=\"tr\"]').click()"); time.sleep(0.2)
    J("document.getElementById('closeDrawer').click()"); time.sleep(0.2)
    # same search again → marks stay
    sid = c.call('Page.addScriptToEvaluateOnNewDocument', source="localStorage.setItem('al.judgments', " + json.dumps(json.dumps(st)) + "); localStorage.setItem('al.lang', 'tr');")['identifier']
    c.call('Page.navigate', url=ortak.PAGE + '?q=turing%20MACHINE&x=2'); time.sleep(0.8); done(); time.sleep(0.3)
    c.call('Page.removeScriptToEvaluateOnNewDocument', identifier=sid)
    check('same search again (other spelling): marks are back in place', J("document.querySelectorAll('#results .jbtn[aria-pressed=true]').length") == 2 and J("document.querySelectorAll('#results .result')[0].querySelector('.jbtn.up').getAttribute('aria-pressed')") == 'true')
    # BM25 switch does not change marks
    J("(() => { const s = document.getElementById('scoring'); s.value = 'bm25'; s.dispatchEvent(new Event('change')); })()"); time.sleep(0.3)
    check('switching to BM25 keeps the marks', J("document.querySelectorAll('#results .jbtn[aria-pressed=true]').length") == 2)
    J("(() => { const s = document.getElementById('scoring'); s.value = 'classic'; s.dispatchEvent(new Event('change')); })()"); time.sleep(0.3)
    # clear with confirm: first "cancel", then "ok"
    J("document.getElementById('openDrawer').click()"); time.sleep(0.3); J("document.getElementById('t-judge').click()")
    J("window.__confirm = false; document.getElementById('clearJudge').click()"); time.sleep(0.2)
    check('"İşaretleri temizle" → cancel keeps them', J("Object.keys(JSON.parse(localStorage.getItem('al.judgments'))).length") == 1)
    J("window.__confirm = true; document.getElementById('clearJudge').click()"); time.sleep(0.3)
    check('→ OK clears all marks, buttons back to normal, empty text shown', J("localStorage.getItem('al.judgments')") == '{}' and J("document.querySelectorAll('#results .jbtn[aria-pressed=true]').length") == 0 and not J("document.getElementById('judgeEmpty').hidden"))
    check('no script errors', J("__errs") == [], J("__errs"))
finally:
    c.close()
ortak.finish()
