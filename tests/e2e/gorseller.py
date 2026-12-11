# -*- coding: utf-8 -*-
"""gorseller.py — Phase 5a: the "All · Images" tabs.
No internet: sample answers (ortak.MOCK_API, also for the 3 image sources) and a local web server.
Run: python tests/e2e/gorseller.py
"""
import json, re, time
import ortak
check = ortak.check
IMG_HOSTS = ['commons.wikimedia.org', 'images-api.nasa.gov', 'api.openverse.org']
EXTRA = r"""
(() => {
  window.__errs = []; window.__req = {};
  addEventListener('error', (e) => { if (e.message) __errs.push(String(e.message)); });   // (a picture that does not load has no message)
  addEventListener('unhandledrejection', (e) => __errs.push(String(e.reason)));
  const inner = window.fetch;
  window.fetch = (url, opts) => {
    const u = new URL(url, location.href);
    if (u.origin !== location.origin) __req[u.hostname] = (__req[u.hostname] || 0) + 1;
    if (window.__ovFail && u.hostname === 'api.openverse.org') return new Promise((ok) => setTimeout(() => ok(new Response('{"detail":"boom"}', { status: 500 })), 50));
    return inner(url, opts);
  };
})();
"""
srv, port = ortak.serve()
BASE = f'http://127.0.0.1:{port}/index.html'
c = ortak.Chrome(); J = c.js
done = lambda: ortak.done(c)
wait = lambda cond, n=80: ortak.wait(c, cond, n)
img_req = lambda: sum(J(f"__req[{json.dumps(h)}] || 0") for h in IMG_HOSTS)
per_host = lambda: [J(f"__req[{json.dumps(h)}] || 0") for h in IMG_HOSTS]
def search(q):
    J(f"document.getElementById('q').value = {json.dumps(q)}; document.getElementById('searchForm').requestSubmit()"); time.sleep(0.3); done(); time.sleep(0.3)
def wait_imgs():
    return wait("(() => { const s = document.getElementById('imgStats').textContent; const g = document.getElementById('imgGrid'); return !/aranıyor|Searching/.test(s) && g.children.length > 0; })()")
sel = lambda: J("[...document.querySelectorAll('#kindTabs .kind-tab')].filter(b => b.getAttribute('aria-selected') === 'true').map(b => b.dataset.kind).join(',')")
cards = lambda: J("[...document.querySelectorAll('#imgGrid .img-card')].map(li => ({ title: li.querySelector('.img-title').textContent, from: li.querySelector('.img-from').textContent, lic: li.querySelector('.img-lic').textContent, licHref: (li.querySelector('.img-lic a') || {}).href || '', score: +li.querySelector('.img-score').textContent.replace(/\\D/g, '') }))")
text_figures = lambda: J("JSON.stringify({ kpis: document.getElementById('kpis').textContent, stats: document.getElementById('resultStats').textContent, chips: document.getElementById('filterChips').textContent, src: document.getElementById('srcBody').textContent, n: document.querySelectorAll('#results > li.result').length, hist: localStorage.getItem('al.history'), snaps: (JSON.parse(localStorage.getItem('al.snapshots') || '[]')).length })")
try:
    c.call('Page.enable'); c.call('Page.addScriptToEvaluateOnNewDocument', source=ortak.MOCK_API + EXTRA)
    c.call('Emulation.setDeviceMetricsOverride', width=1280, height=900, deviceScaleFactor=1, mobile=False)
    c.call('Page.navigate', url=BASE); wait("!!window.Images && document.readyState === 'complete'")
    J("document.querySelector('[data-set-lang=\"tr\"]').click()"); time.sleep(0.2)

    print('\n1. "Tümü": the text search, no image request')
    search('Turing machine')
    check('"Tümü · Görseller · Videolar" tabs (tablist, Tümü selected; Videolar since 5b)', J("document.getElementById('kindTabs').getAttribute('role')") == 'tablist' and sel() == 'all'
          and J("[...document.querySelectorAll('#kindTabs [role=tab]')].map(b => b.textContent).join('|')") == 'Tümü|Görseller|Videolar')
    check('no image request in Tümü', img_req() == 0, J("JSON.stringify(__req)"))
    check('the source filter tabs are there in Tümü', J("document.querySelectorAll('#filterChips .tab').length") >= 2 and J("getComputedStyle(document.querySelector('.tabs-row')).display") != 'none')
    before = text_figures()

    print('\n2. "Görseller": one round, 3 requests')
    J("document.getElementById('k-images').click()")
    wait_imgs()
    check('exactly 1 request per image source (3)', per_host() == [1, 1, 1], per_host())
    check('address ?q=…&tab=images', J("location.search") == '?q=Turing+machine&tab=images', J("location.search"))
    check('Görseller selected; text results, filter tabs and summary hidden', sel() == 'images' and J("['#results', '.tabs-row', '#insights'].every(s => getComputedStyle(document.querySelector(s)).display === 'none')") and not J("document.getElementById('imagesView').hidden"))
    cs = cards()
    print('      ', ' / '.join(f"{x['title']} ({x['from']}, {x['score']})" for x in cs[:4]))
    check('10 cards (video, pdf, no licence, Wikimedia from Openverse, unknown licence left out)', len(cs) == 10 and not any(re.search(r'video|paper|no licence|From Commons|Odd licence', x['title']) for x in cs), [x['title'] for x in cs])
    check('cards by score, high → low; the score on the card', all(cs[i - 1]['score'] >= cs[i]['score'] for i in range(1, len(cs))) and cs[0]['score'] > 0)
    by = {x['title']: x for x in cs}
    check('licence line: "Ada & Bob · CC BY-SA 4.0" with a link to the licence', by['Turing machine diagram']['lic'] == 'Ada & Bob · CC BY-SA 4.0' and by['Turing machine diagram']['licHref'] == 'https://creativecommons.org/licenses/by-sa/4.0', by.get('Turing machine diagram'))
    check('"No machine-readable author" → only "Kamu malı" (no link)', by['Model of a Turing machine']['lic'] == 'Kamu malı' and by['Model of a Turing machine']['licHref'] == '')
    check('NASA: "Neil A. · NASA — genelde kamu malı"; Openverse "creator1 · CC0 1.0"', by['Apollo Turing machine']['lic'] == 'Neil A. · NASA — genelde kamu malı' and by['Old Turing machine']['lic'] == 'creator1 · CC0 1.0')
    check('picture: lazy, async, width/height, alt = title; card opens the source page in a new tab (noopener)', J("""(() => { const li = [...document.querySelectorAll('#imgGrid .img-card')].find(l => l.querySelector('.img-title').textContent === 'Turing machine diagram');
        const im = li.querySelector('img'), a = li.querySelector('.img-link');
        return im.loading === 'lazy' && im.decoding === 'async' && im.getAttribute('width') === '320' && im.getAttribute('height') === '240' && im.alt === 'Turing machine diagram'
          && a.target === '_blank' && a.rel === 'noopener' && a.href === 'https://commons.wikimedia.org/wiki/File:Turing_machine_diagram.svg'; })()"""))
    wait("document.querySelectorAll('#imgGrid .img-broken').length === 1")
    check('a picture that does not load → "Görsel yüklenemedi", same box size', J("""(() => { const b = document.querySelector('#imgGrid .img-broken'); if (!b) return false;
        const box = b.closest('.img-box'), other = document.querySelector('#imgGrid .img-box img').closest('.img-box');
        return b.textContent === 'Görsel yüklenemedi' && b.closest('.img-card').querySelector('.img-title').textContent === 'Broken Turing machine'
          && Math.abs(box.getBoundingClientRect().height - other.getBoundingClientRect().height) < 1; })()"""))
    check('note under the tab', J("document.querySelector('#imagesView .img-note').textContent") == "Görseller Wikimedia Commons, NASA ve Openverse'ten gelir; her birinin lisansı kartında yazar. Commons'ta güvenli arama filtresi yoktur.")
    check('the line above the grid: "10 görsel · …"', J("/^10 görsel · /.test(document.getElementById('imgStats').textContent)"), J("document.getElementById('imgStats').textContent"))
    check('4 columns on a wide screen, no sideways scroll', J("getComputedStyle(document.getElementById('imgGrid')).gridTemplateColumns.split(' ').length") == 4 and J("document.documentElement.scrollWidth <= document.documentElement.clientWidth"))

    print('\n3. The 8 text sources do not change; Behind the scenes')
    check('figures, summary line, filter tabs, sources, history: the same as before', text_figures() == before)
    check('Sources: the 8 rows stay 8; "Görsel kaynakları" with 3 rows (time, status, count, size)', J("document.querySelectorAll('#srcBody .src-item').length") == 8 and not J("document.getElementById('imgSources').hidden")
          and J("[...document.querySelectorAll('#imgSrcBody .src-item')].map(li => li.querySelector('.src-name').firstChild.textContent + ':' + li.querySelector('.badge').textContent.trim() + ':' + li.querySelectorAll('.src-grid b')[3].textContent).join('|')") == 'Wikimedia Commons:başarılı:4|NASA:başarılı:3|Openverse:başarılı:3'
          and J("[...document.querySelectorAll('#imgSrcBody .src-time')].length") == 3, J("document.getElementById('imgSrcBody').innerText.slice(0, 200)"))
    check('Timeline: the 8 rows stay 8; 3 separate image rows', J("document.querySelectorAll('#waterfall .wf-row').length") == 8 and J("document.querySelectorAll('#imgTimeline .img-wf').length") == 3 and J("document.querySelector('#imgTimeline .pv-reqs-title').textContent") == 'Görsel istekleri')
    log = J("document.getElementById('log').textContent")
    check('System log: request and answer of each image source', 'Görsel araması: “Turing machine” (3 kaynak)' in log and all(f'GET {h} → istek gönderildi' in log and re.search(re.escape(h) + r' ← 200', log) for h in IMG_HOSTS) and 'Görseller hazır: 10 görsel, 3/3 kaynak' in log)

    print('\n4. Back and forth: no new request; address; back button; keyboard')
    J("document.getElementById('k-all').click()"); time.sleep(0.2)
    check('Tümü: results back, address without tab', sel() == 'all' and J("location.search") == '?q=Turing+machine' and J("getComputedStyle(document.getElementById('results')).display") != 'none' and J("document.getElementById('imagesView').hidden"))
    J("document.getElementById('k-images').click()"); time.sleep(0.3)
    check('Tümü → Görseller: no new request, the same 10 cards', per_host() == [1, 1, 1] and len(cards()) == 10)
    J("history.back()"); time.sleep(0.4)
    check('back button → Tümü (address without tab)', sel() == 'all' and J("location.search") == '?q=Turing+machine')
    J("history.forward()"); time.sleep(0.4)
    check('forward → Görseller again, no request, no new search', sel() == 'images' and J("location.search").endswith('&tab=images') and per_host() == [1, 1, 1] and text_figures() == before)
    J("document.getElementById('k-images').focus(); document.getElementById('k-images').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))"); time.sleep(0.2)
    check('keyboard ← moves to Tümü (and focus with it)', sel() == 'all' and J("document.activeElement.id") == 'k-all' and J("document.getElementById('k-all').tabIndex") == 0 and J("document.getElementById('k-images').tabIndex") == -1)
    J("document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))"); time.sleep(0.3)
    check('keyboard → back to Görseller, still no request', sel() == 'images' and J("document.activeElement.id") == 'k-images' and per_host() == [1, 1, 1])

    print('\n5. Cache, a failing source, no images')
    search('Turing machine'); wait_imgs()
    check('the same search again in Görseller: from the cache, no request ("önbellekten")', per_host() == [1, 1, 1] and J("document.getElementById('imgStats').textContent") == '10 görsel · önbellekten'
          and J("[...document.querySelectorAll('#imgSrcBody .badge')].every(b => b.classList.contains('cache'))"), J("document.getElementById('imgStats').textContent"))
    J("window.__ovFail = true")
    search('kedi'); wait_imgs()
    cs = cards()
    check('Openverse fails → Commons and NASA still shown (7 cards), the failure named', len(cs) == 7 and {x['from'] for x in cs} == {'Wikimedia Commons', 'NASA'}
          and 'Yanıt vermeyen: Openverse' in J("document.getElementById('imgStats').textContent") and J("document.querySelector('#img-row-openverse .badge').classList.contains('err')"), (len(cs), J("document.getElementById('imgStats').textContent")))
    J("window.__ovFail = false")
    search('zzgorselyok'); wait("document.querySelector('#imgGrid .empty-msg') !== null")
    check('no images: "Bu arama için görsel bulunamadı."', J("document.querySelector('#imgGrid .empty-msg').textContent") == 'Bu arama için görsel bulunamadı.' and J("document.querySelectorAll('#imgGrid .img-card').length") == 0)
    J("document.getElementById('k-all').click()"); time.sleep(0.2)
    n0 = img_req()
    search('kedi köpek')
    check('a new search in Tümü asks no image source', img_req() == n0 and J("document.getElementById('imgSources').hidden") and J("document.getElementById('imgGrid').children.length") == 0)

    print('\n6. A shared link with ?tab=images; English')
    c.call('Page.navigate', url=BASE + '?q=moon&tab=images'); wait("!!window.Images && document.readyState === 'complete'"); done(); wait_imgs()
    check('?q=moon&tab=images opens Görseller with its cards (3 requests)', sel() == 'images' and len(cards()) == 10 and per_host() == [1, 1, 1], (sel(), per_host()))
    J("document.querySelector('[data-set-lang=\"en\"]').click()"); time.sleep(0.3)
    by = {x['title']: x for x in cards()}
    check('EN: "All|Images|Videos", note, licences and placeholder in English', J("[...document.querySelectorAll('#kindTabs [role=tab]')].map(b => b.textContent).join('|')") == 'All|Images|Videos'
          and J("document.querySelector('#imagesView .img-note').textContent").startswith('Images come from Wikimedia Commons, NASA and Openverse')
          and by['Apollo Turing machine']['lic'] == 'Neil A. · NASA — generally public domain' and by['Model of a Turing machine']['lic'] == 'Public domain'
          and J("document.querySelector('#imgGrid .img-broken').textContent") == 'Image could not be loaded' and J("/^10 images · /.test(document.getElementById('imgStats').textContent)"), J("document.getElementById('imgStats').textContent"))
    check('EN: Behind the scenes "Image sources"', J("document.getElementById('imgSrcTitle').textContent") == 'Image sources' and J("document.querySelector('#imgTimeline .pv-reqs-title').textContent") == 'Image requests')
    J("window.__ovFail = false; document.getElementById('q').value = 'zzgorselyok'; document.getElementById('searchForm').requestSubmit()"); time.sleep(0.3); done()
    wait("document.querySelector('#imgGrid .empty-msg') !== null")
    check('EN: "No images found for this search."', J("document.querySelector('#imgGrid .empty-msg').textContent") == 'No images found for this search.')
    check('no page errors', J("JSON.stringify(__errs)") == '[]', J("JSON.stringify(__errs)"))
finally:
    c.close(); srv.terminate()
ortak.finish()
