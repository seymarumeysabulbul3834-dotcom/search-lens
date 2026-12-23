# -*- coding: utf-8 -*-
"""karsilastirma.py — Phase 4b: two searches side by side (Behind the scenes → History).
No internet: sample answers (ortak.MOCK) and a local web server. Run: python tests/e2e/karsilastirma.py

The sample answers give the same results for every query, so here a search with "makinesi"
in it gets other Wikipedia pages (other titles → other addresses) and no Crossref: its top 10
shares only part of the first search's. The expected shared count and Jaccard are worked out
here from the two lists on the screen.
"""
import json, time
import ortak
check = ortak.check
EXTRA = r"""
(() => {
  window.__api = 0; window.__errs = [];
  addEventListener('error', (e) => __errs.push(String(e.message)));
  addEventListener('unhandledrejection', (e) => __errs.push(String(e.reason)));
  const inner = window.fetch;
  window.fetch = (url, opts) => {
    const u = new URL(url, location.href);
    if (u.origin === location.origin) return inner(url, opts);
    __api++;
    const q = (u.searchParams.get('srsearch') || u.searchParams.get('search') || u.searchParams.get('query') || u.searchParams.get('q') || u.searchParams.get('intitle') || '').toLowerCase();
    if (!q.includes('makinesi')) return inner(url, opts);
    if (u.hostname === 'api.crossref.org') return Promise.resolve(new Response('{"message":{"total-results":0,"items":[]}}', { status: 200 }));
    if (!u.hostname.endsWith('wikipedia.org')) return inner(url, opts);
    return inner(url, opts).then((r) => r.json()).then((d) => {
      (d.query && d.query.search || []).forEach((x, i) => { if (i % 2 === 0) x.title = 'Makine ' + x.title; });
      return new Response(JSON.stringify(d), { status: 200 });
    });
  };
})();
"""
srv, port = ortak.serve()
BASE = f'http://127.0.0.1:{port}/index.html'
c = ortak.Chrome(); J = c.js
done = lambda: ortak.done(c)
wait = lambda cond, n=60: ortak.wait(c, cond, n)
top10 = lambda: J("[...document.querySelectorAll('#results > li.result')].slice(0, 10).map(li => li.dataset.key)")
def search(q):
    J(f"document.getElementById('q').value = {json.dumps(q)}; document.getElementById('searchForm').requestSubmit()")
    time.sleep(0.3); done(); time.sleep(0.3)
def open_history():
    if not J("document.getElementById('drawer').classList.contains('open')"): J("document.getElementById('openDrawer').click()"); time.sleep(0.4)
    J("document.getElementById('t-history').click()"); time.sleep(0.2)
def box(i):   # the "Compare" box of the i-th history row (None if the row has none)
    return J(f"(() => {{ const b = document.querySelectorAll('#historyBody > li')[{i}].querySelector('input[data-sid]'); return b ? {{ checked: b.checked, disabled: b.disabled }} : null; }})()")
def tick(i): J(f"document.querySelectorAll('#historyBody > li')[{i}].querySelector('input[data-sid]').click()"); time.sleep(0.2)
view = lambda: J("document.getElementById('compareView').hidden ? null : document.getElementById('compareView').innerText")
cell = lambda row, col: J(f"(() => {{ const r = [...document.querySelectorAll('#compareView .cmp-table tbody tr')].find(t => t.querySelector('th').textContent.startsWith({json.dumps(row)})); return r ? r.querySelectorAll('td')[{col}].textContent.trim() : null; }})()")
snap = lambda: J("JSON.stringify({ list: document.getElementById('results').innerHTML, href: location.href, hist: history.length, judge: localStorage.getItem('al.judgments'), cache: sessionStorage.getItem('al.cache') })")
try:
    c.call('Page.enable'); c.call('Page.addScriptToEvaluateOnNewDocument', source=ortak.MOCK + EXTRA)
    c.call('Emulation.setDeviceMetricsOverride', width=1280, height=900, deviceScaleFactor=1, mobile=False)
    c.call('Emulation.setFocusEmulationEnabled', enabled=True)
    c.call('Page.navigate', url=BASE + '#lang=tr&theme=light'); wait("!!window.Compare && document.readyState === 'complete'")

    print('\n1. Two different searches leave two records')
    search('Turing machine'); A = top10()
    J("document.getElementById('insToggle').getAttribute('aria-expanded') === 'false' && document.getElementById('insToggle').click()"); time.sleep(0.2)
    search('Turing makinesi'); B = top10()
    snaps = J("JSON.parse(localStorage.getItem('al.snapshots'))")
    check('two records in al.snapshots, newest first', len(snaps) == 2 and snaps[0]['query'] == 'Turing makinesi' and snaps[1]['query'] == 'Turing machine', [s['query'] for s in snaps])
    s0 = snaps[0]
    check('record fields', sorted(s0.keys()) == sorted(['id', 'query', 'lang', 'scoring', 'sense', 'time', 'total', 'unique', 'relevant', 'estPrecision', 'realPrecision', 'ms', 'fromCache', 'perSource', 'top'])
          and s0['lang'] == 'tr' and s0['scoring'] == 'classic' and s0['fromCache'] is False and len(s0['perSource']) == 8 and len(s0['top']) == 10, sorted(s0.keys()))
    check('top 10 of the record = the first 10 results on the screen (normalised addresses)', [x['url'] for x in snaps[0]['top']] == B and [x['url'] for x in snaps[1]['top']] == A)
    check('al.history keeps its old shape', sorted(J("JSON.parse(localStorage.getItem('al.history'))[0]").keys()) == ['ok', 'precision', 'q', 'time', 'total', 'unique'])
    # 4b fix (regression): Details was drawn before the record was saved, so the link only came after a 👍
    # (Details is already open from before the 2nd search: opening it now would draw it again and hide the bug)
    check('without a 👍: "Öncekiyle karşılaştır" is there right after the 2nd search', J("!!document.querySelector('#insBody .ins-links [data-compare-link]')"))
    J("document.querySelector('#results .result .jbtn.up').click()"); time.sleep(0.2)   # 👍 → real precision of B
    before = snap(); api0 = J("__api")
    common = [u for u in A if u in B]
    union = len(set(A) | set(B))
    print(f'      expected: shared {len(common)}, only A {len(set(A) - set(B))}, only B {len(set(B) - set(A))}, Jaccard {len(common)}/{union}')
    check('the sample data gives a partial overlap', 0 < len(common) < 10, len(common))

    print('\n2. "Öncekiyle karşılaştır" in Details')
    J("document.getElementById('insToggle').getAttribute('aria-expanded') === 'false' && document.getElementById('insToggle').click()"); time.sleep(0.2)
    check('link next to the measurement link', J("!!document.querySelector('#insBody .ins-links [data-measure-link] + [data-compare-link]')") and J("document.querySelector('#insBody [data-compare-link]').textContent") == 'Öncekiyle karşılaştır')
    J("document.querySelector('#insBody [data-compare-link]').click()"); time.sleep(0.7)
    check('History opens with the comparison, title “A” ile “B” (focused)', view() is not None and J("document.getElementById('cmpTitle').textContent") == '“Turing machine” ile “Turing makinesi”'
          and not J("document.getElementById('tab-history').hidden") and J("document.activeElement.id") == 'cmpTitle', (J("document.activeElement.id"), view() and view()[:80]))
    counts = J("document.querySelector('#compareView .cmp-counts').textContent")
    check(f'"{counts}" matches the two lists', counts == f"Ortak: {len(common)} · Sadece A’da: {len(set(A) - set(B))} · Sadece B’de: {len(set(B) - set(A))}", counts)
    jac = J("document.querySelector('#compareView .cmp-jac b').textContent")
    check(f'Jaccard "{jac}" = shared / union', jac == f'Benzerlik (Jaccard): %{round(len(common) / union * 100)}', jac)
    ranks = J("[...document.querySelectorAll('#compareView .cmp-common li .cmp-rank')].map(e => e.textContent)")
    check('shared list with "A rank. → B rank."', ranks == [f'{A.index(u) + 1}. → {B.index(u) + 1}.' for u in common], ranks)
    check('rows: Sonuç sayısı … Dil; real precision "—" for A, %100 for B', [J(f"document.querySelectorAll('#compareView .cmp-table tbody th')[{i}].textContent") for i in range(8)]
          == ['Sonuç sayısı', 'Tekil sonuç', 'Güçlü eşleşme (≥ %50)', 'Tahmini isabet', 'Gerçek isabet', 'Süre', 'Puanlama', 'Dil'] and cell('Gerçek isabet', 0) == '—' and cell('Gerçek isabet', 1).startswith('%100'), cell('Gerçek isabet', 1))
    ups = J("""[...document.querySelectorAll('#compareView .cmp-table tbody tr')].slice(0, 5).map(r => [...r.querySelectorAll('td')].map(td =>
      [td.textContent.replace(/[▲(].*$/, '').trim(), !!td.querySelector('b + .cmp-up')]))""")
    val = lambda t: None if t == '—' else float(t.replace('%', '').replace('.', '').replace(',', '.'))
    def rule(a, b):   # higher is better; equal or "—" → no mark
        (ta, ua), (tb, ub) = a, b
        va, vb = val(ta), val(tb)
        if va is None or vb is None or va == vb: return not ua and not ub
        return (ua, ub) == ((True, False) if va > vb else (False, True))
    check('▲ (bold) only on the better value; none when equal or "—" (real precision: A "—")', all(rule(*r) for r in ups) and ups[4][1][1] is False, ups)
    check('Crossref: A 3 / B 0 written next to the bars', J("[...document.querySelectorAll('#compareView .cmp-src-row')].find(l => l.textContent.includes('Crossref')).getAttribute('aria-label')") == 'Crossref: A 3, B 0')
    check('no new request, nothing of the search changed', J("__api") == api0 and snap() == before)

    print('\n3. Choosing in History: two boxes, a third is not allowed')
    J("document.getElementById('cmpClose').click()"); time.sleep(0.2)
    check('Kapat ✕ → comparison closed, no box ticked', view() is None and box(0) == {'checked': False, 'disabled': False} and box(1) == {'checked': False, 'disabled': False})
    r = J("(() => { const l = document.querySelector('#historyBody .h-cmp').getBoundingClientRect(); return [l.width, l.height]; })()")
    check(f'"Karşılaştır" tap area ≥ 44 px ({r[0]:.0f}×{r[1]:.0f})', r[0] >= 44 and r[1] >= 44, r)
    check('box label in Turkish', J("document.querySelector('#historyBody .h-cmp span').textContent") == 'Karşılaştır' and J("document.querySelector('#historyBody .h-cmp input').getAttribute('aria-label')") == '“Turing makinesi” aramasını karşılaştır')
    tick(0)
    check('one box: "Karşılaştırmak için bir arama daha seç."', view() is None and J("document.getElementById('compareHint').textContent") == 'Karşılaştırmak için bir arama daha seç.')
    tick(1)
    check('second box → comparison opens (older one as A)', view() is not None and J("document.getElementById('cmpTitle').textContent") == '“Turing machine” ile “Turing makinesi”')
    J("document.getElementById('closeDrawer').click()"); time.sleep(0.3)
    search('kedi')
    open_history()
    check('a third search: its box is off while two are chosen, with a hint', box(0) == {'checked': False, 'disabled': True} and box(1)['checked'] and box(2)['checked']
          and J("document.getElementById('compareHint').textContent") == 'En fazla iki arama seçilebilir. Başkasını seçmek için bir işareti kaldır.', [box(0), box(1), box(2)])
    tick(1)
    check('clearing one box frees the others', box(0) == {'checked': False, 'disabled': False} and view() is None)
    tick(0)
    check('kedi + Turing machine compared', J("document.getElementById('cmpTitle').textContent") == '“Turing machine” ile “kedi”')
    J("document.getElementById('cmpClose').click()"); time.sleep(0.2)

    print('\n4. A search from the cache')
    J("document.getElementById('closeDrawer').click()"); time.sleep(0.3)
    search('Turing machine')
    check('the same search again came from the cache', J("document.querySelectorAll('#srcBody .badge.cache').length") == 8)
    check('its record replaced the old one (3 records), the old history row has no box', len(J("JSON.parse(localStorage.getItem('al.snapshots'))")) == 3
          and J("document.querySelectorAll('#historyBody > li').length") == 4 and box(3) is None and box(0) is not None)
    open_history(); tick(0); tick(2)
    check('"önbellekten" under its time and the warning "adil değil"; no ▲ on the time', 'önbellekten' in cell('Süre', 1) and 'süre karşılaştırması adil değil' in view()
          and J("!document.querySelectorAll('#compareView .cmp-table tbody tr')[5].querySelector('.cmp-up')"), cell('Süre', 1))

    print('\n5. English')
    J("document.querySelector('[data-set-lang=\"en\"]').click()"); time.sleep(0.3)
    check('EN: “A” vs “B”, rows, Jaccard with 68% style, note', J("document.getElementById('cmpTitle').textContent") == '“Turing makinesi” vs “Turing machine”'
          and J("document.querySelector('#compareView .cmp-table tbody th').textContent") == 'Results' and J("/^Similarity \\(Jaccard\\): \\d+%$/.test(document.querySelector('#compareView .cmp-jac b').textContent)")
          and 'The time comparison is not fair' not in view() and 'the time comparison is not fair' in view() and 'from cache' in cell('Time', 1)
          and J("document.querySelector('#historyBody .h-cmp span').textContent") == 'Compare', view()[:120])
    J("document.querySelector('[data-set-lang=\"tr\"]').click()"); time.sleep(0.2)

    print('\n6. Clearing the history clears the records')
    J("document.getElementById('clearHistory').click()"); time.sleep(0.2)
    check('records gone, comparison closed', J("localStorage.getItem('al.snapshots')") == '[]' and view() is None and J("document.querySelectorAll('#historyBody input[data-sid]').length") == 0)
    check('no page errors', J("JSON.stringify(__errs)") == '[]', J("JSON.stringify(__errs)"))
finally:
    c.close(); srv.terminate()
ortak.finish()
