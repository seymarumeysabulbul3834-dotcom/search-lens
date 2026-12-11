# -*- coding: utf-8 -*-
"""videolar.py — Phase 5b: the "Videos" tab (next to All and Images).
No internet: sample answers (ortak.MOCK_API, also for the video searches) and a local web server.
Run: python tests/e2e/videolar.py
"""
import json, re, time
import ortak
check = ortak.check
VID_HOSTS = ['commons.wikimedia.org', 'images-api.nasa.gov']
EXTRA = r"""
(() => {
  window.__errs = []; window.__req = {};
  addEventListener('error', (e) => { if (e.message) __errs.push(String(e.message)); });   // (a picture that does not load has no message)
  addEventListener('unhandledrejection', (e) => __errs.push(String(e.reason)));
  const inner = window.fetch;
  window.fetch = (url, opts) => {
    const u = new URL(url, location.href);
    if (u.origin !== location.origin) {
      const kind = /filetype:video/.test(u.searchParams.get('gsrsearch') || '') || u.searchParams.get('media_type') === 'video' ? 'video' : 'other';
      const k = kind + '|' + u.hostname; __req[k] = (__req[k] || 0) + 1;
      if (window.__nasaFail && kind === 'video' && u.hostname === 'images-api.nasa.gov') return new Promise((ok) => setTimeout(() => ok(new Response('{"reason":"boom"}', { status: 503 })), 50));
    }
    return inner(url, opts);
  };
})();
"""
srv, port = ortak.serve()
BASE = f'http://127.0.0.1:{port}/index.html'
c = ortak.Chrome(); J = c.js
done = lambda: ortak.done(c)
wait = lambda cond, n=80: ortak.wait(c, cond, n)
req = lambda kind, host: J(f"__req[{json.dumps(kind + '|' + host)}] || 0")
vid_req = lambda: [req('video', h) for h in VID_HOSTS]
img_req = lambda: sum(req('other', h) for h in ['commons.wikimedia.org', 'images-api.nasa.gov', 'api.openverse.org'])
def search(q):
    J(f"document.getElementById('q').value = {json.dumps(q)}; document.getElementById('searchForm').requestSubmit()"); time.sleep(0.3); done(); time.sleep(0.3)
def wait_grid(g):
    return wait(f"(() => {{ const s = document.getElementById({json.dumps(g[0])}).textContent, grid = document.getElementById({json.dumps(g[1])}); return !/aranıyor|Searching/.test(s) && grid.children.length > 0; }})()")
VID, IMG = ('vidStats', 'vidGrid'), ('imgStats', 'imgGrid')
sel = lambda: J("[...document.querySelectorAll('#kindTabs .kind-tab')].filter(b => b.getAttribute('aria-selected') === 'true').map(b => b.dataset.kind).join(',')")
cards = lambda: J("[...document.querySelectorAll('#vidGrid .img-card')].map(li => ({ title: li.querySelector('.img-title').textContent, from: li.querySelector('.img-from').textContent, lic: li.querySelector('.img-lic').textContent, dur: (li.querySelector('.vid-dur') || { textContent: '' }).textContent, play: !!li.querySelector('.vid-play[aria-hidden=\"true\"]'), href: li.querySelector('.img-link').href, score: +li.querySelector('.img-score').textContent.replace(/\\D/g, '') }))")
text_figures = lambda: J("JSON.stringify({ kpis: document.getElementById('kpis').textContent, stats: document.getElementById('resultStats').textContent, chips: document.getElementById('filterChips').textContent, src: document.getElementById('srcBody').textContent, n: document.querySelectorAll('#results > li.result').length, hist: localStorage.getItem('al.history') })")
img_cards = lambda: J("[...document.querySelectorAll('#imgGrid .img-card .img-title')].map(e => e.textContent).join('|')")
try:
    c.call('Page.enable'); c.call('Page.addScriptToEvaluateOnNewDocument', source=ortak.MOCK_API + EXTRA)
    c.call('Emulation.setDeviceMetricsOverride', width=1280, height=900, deviceScaleFactor=1, mobile=False)
    c.call('Page.navigate', url=BASE); wait("!!window.Videos && document.readyState === 'complete'")
    J("document.querySelector('[data-set-lang=\"tr\"]').click()"); time.sleep(0.2)

    print('\n1. Three tabs; nothing asked before Videolar opens')
    search('Turing machine')
    check('"Tümü · Görseller · Videolar" (tablist, Tümü selected)', J("[...document.querySelectorAll('#kindTabs [role=tab]')].map(b => b.textContent).join('|')") == 'Tümü|Görseller|Videolar' and sel() == 'all')
    check('no video (or image) request in Tümü', vid_req() == [0, 0] and img_req() == 0, J("JSON.stringify(__req)"))
    before = text_figures()

    print('\n2. Videolar: one round, 2 requests')
    J("document.getElementById('k-videos').click()"); wait_grid(VID)
    check('exactly 1 request per video source (2), no image request', vid_req() == [1, 1] and img_req() == 0, J("JSON.stringify(__req)"))
    check('address ?q=…&tab=videos; text results hidden', J("location.search") == '?q=Turing+machine&tab=videos' and sel() == 'videos'
          and J("['#results', '.tabs-row', '#insights'].every(s => getComputedStyle(document.querySelector(s)).display === 'none')") and J("document.getElementById('imagesView').hidden"), J("location.search"))
    cs = cards()
    print('      ', ' / '.join(f"{x['title']} ({x['from']}, {x['dur'] or '—'})" for x in cs))
    check('6 cards (sound file, picture, no licence, NASA without preview left out)', len(cs) == 6 and not any(re.search(r'sound|still|no licence|No preview', x['title']) for x in cs), [x['title'] for x in cs])
    by = {x['title']: x for x in cs}
    check('length badge: 0:07, 3:25 (.ogv), 1:02:03; NASA: no badge', by['Turing machine animation']['dur'].endswith('0:07') and by['Building a Turing machine']['dur'].endswith('3:25')
          and by['Turing machine lecture']['dur'].endswith('1:02:03') and by['Turing machine launch film']['dur'] == '' and by['Orion Turing machine']['dur'] == '', {k: v['dur'] for k, v in by.items()})
    check('badge reads "Süre 3:25" for a screen reader, shows only "3:25"', J("(() => { const b = [...document.querySelectorAll('#vidGrid .vid-dur')].find(x => x.textContent.endsWith('3:25')); const sr = b.querySelector('.sr-only'); return b.textContent.trim() === 'Süre 3:25' && !!sr && sr.textContent.trim() === 'Süre' && b.lastChild.nodeType === 3 && b.lastChild.textContent === '3:25' && sr.getBoundingClientRect().width <= 1; })()"))
    check('▶ on every card (aria-hidden); no <video>, nothing plays', all(x['play'] for x in cs) and J("document.querySelectorAll('video, audio, iframe[src*=\"youtube\"]').length") == 0)
    check('a card opens the source page in a new tab (noopener)', by['Turing machine animation']['href'] == 'https://commons.wikimedia.org/wiki/File:Turing_machine_animation.webm'
          and J("[...document.querySelectorAll('#vidGrid .img-link')].every(a => a.target === '_blank' && a.rel === 'noopener')") and by['Orion Turing machine']['href'] == 'https://images.nasa.gov/details/V1')
    check('licence lines: "Grace · CC BY-SA 3.0", NASA "NASA / Liam · NASA — genelde kamu malı"', by['Turing machine animation']['lic'] == 'Grace · CC BY-SA 3.0' and by['Orion Turing machine']['lic'] == 'NASA / Liam · NASA — genelde kamu malı'
          and by['Turing machine launch film']['lic'] == 'JSC · NASA — genelde kamu malı')
    check('cards by score, high → low', all(cs[i - 1]['score'] >= cs[i]['score'] for i in range(1, len(cs))))
    wait("document.querySelectorAll('#vidGrid .img-broken').length === 1")
    check('a thumbnail that does not load → "Görsel yüklenemedi" (the length badge stays)', J("(() => { const b = document.querySelector('#vidGrid .img-broken'); return !!b && b.textContent === 'Görsel yüklenemedi' && b.closest('.img-card').querySelector('.img-title').textContent === 'Broken Turing machine clip' && b.closest('.img-box').querySelector('.vid-dur').textContent.endsWith('0:30'); })()"))
    check('note and line', J("document.querySelector('#videosView .img-note').textContent") == "Videolar Wikimedia Commons ve NASA'dan gelir; her birinin lisansı kartında yazar. Commons'ta güvenli arama filtresi yoktur."
          and J("/^6 video · /.test(document.getElementById('vidStats').textContent)"), J("document.getElementById('vidStats').textContent"))
    check('4 columns, no sideways scroll', J("getComputedStyle(document.getElementById('vidGrid')).gridTemplateColumns.split(' ').length") == 4 and J("document.documentElement.scrollWidth <= document.documentElement.clientWidth"))

    print('\n3. Behind the scenes; the 8 sources and the pictures do not change')
    check('text figures, summary line, filter tabs, sources, history: the same', text_figures() == before)
    check('Sources: 8 rows; "Video kaynakları" with 2 rows; no image section', J("document.querySelectorAll('#srcBody .src-item').length") == 8 and not J("document.getElementById('vidSources').hidden") and J("document.getElementById('imgSources').hidden")
          and J("[...document.querySelectorAll('#vidSrcBody .src-item')].map(li => li.querySelector('.src-name').firstChild.textContent + ':' + li.querySelector('.badge').textContent.trim() + ':' + li.querySelectorAll('.src-grid b')[3].textContent).join('|')") == 'Wikimedia Commons:başarılı:4|NASA:başarılı:2')
    check('Timeline: 8 rows + 2 "Video istekleri" rows', J("document.querySelectorAll('#waterfall .wf-row').length") == 8 and J("document.querySelectorAll('#vidTimeline .img-wf').length") == 2 and J("document.querySelector('#vidTimeline .pv-reqs-title').textContent") == 'Video istekleri')
    log = J("document.getElementById('log').textContent")
    check('System log: "Video araması", requests and answers, "Videolar hazır: 6 video, 2/2 kaynak"', 'Video araması: “Turing machine” (2 kaynak)' in log and all(f'GET {h} → istek gönderildi' in log for h in VID_HOSTS) and 'Videolar hazır: 6 video, 2/2 kaynak' in log)

    print('\n4. Görseller ↔ Videolar: separate searches and caches; back / forward; keyboard')
    J("document.getElementById('k-images').click()"); wait_grid(IMG)
    imgs = img_cards()
    check('Görseller: its own round (3 requests), its own 10 cards; videos not asked again', img_req() == 3 and len(imgs.split('|')) == 10 and vid_req() == [1, 1] and J("location.search").endswith('&tab=images'))
    J("document.getElementById('k-videos').click()"); time.sleep(0.3)
    check('back to Videolar: no request, same 6 cards; pictures kept', vid_req() == [1, 1] and img_req() == 3 and len(cards()) == 6 and img_cards() == imgs)
    caches = J("JSON.stringify([JSON.parse(sessionStorage.getItem('al.videoCache') || '[]').map(e => e.k), JSON.parse(sessionStorage.getItem('al.imageCache') || '[]').map(e => e.k)])")
    check('two caches: al.videoCache (2 entries) and al.imageCache (3 entries)', json.loads(caches) == [['commons|turing machine', 'nasa|turing machine'], ['commons|turing machine', 'nasa|turing machine', 'openverse|turing machine']], caches)
    J("history.back()"); time.sleep(0.4)
    check('back button → Görseller', sel() == 'images' and J("location.search").endswith('&tab=images'))
    J("history.back()"); time.sleep(0.4)
    check('back again → Videolar (no request)', sel() == 'videos' and J("location.search").endswith('&tab=videos') and vid_req() == [1, 1] and img_req() == 3)
    J("history.forward()"); time.sleep(0.4)
    check('forward → Görseller, no new search', sel() == 'images' and text_figures() == before and vid_req() == [1, 1] and img_req() == 3)
    J("document.getElementById('k-images').focus(); document.getElementById('k-images').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))"); time.sleep(0.2)
    check('keyboard → from Görseller to Videolar; End / Home', sel() == 'videos' and J("document.activeElement.id") == 'k-videos')
    J("document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }))"); time.sleep(0.2)
    home = sel()
    J("document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))"); time.sleep(0.2)
    check('Home → Tümü, End → Videolar', home == 'all' and sel() == 'videos' and vid_req() == [1, 1])

    print('\n5. Cache, a failing source, no videos')
    search('Turing machine'); wait_grid(VID)
    check('the same search again in Videolar: from the cache ("6 video · önbellekten"), no request', vid_req() == [1, 1] and J("document.getElementById('vidStats').textContent") == '6 video · önbellekten', J("document.getElementById('vidStats').textContent"))
    J("window.__nasaFail = true")
    search('kedi'); wait_grid(VID)
    cs = cards()
    check('NASA fails → Commons videos still shown (4), the failure named', len(cs) == 4 and {x['from'] for x in cs} == {'Wikimedia Commons'} and 'Yanıt vermeyen: NASA' in J("document.getElementById('vidStats').textContent")
          and J("document.querySelector('#vid-row-nasa .badge').classList.contains('err')"), J("document.getElementById('vidStats').textContent"))
    J("window.__nasaFail = false")
    check('a new search in Videolar asks no image source', img_req() == 3)
    search('zzvideoyok'); wait("document.querySelector('#vidGrid .empty-msg') !== null")
    check('no videos: "Bu arama için video bulunamadı."', J("document.querySelector('#vidGrid .empty-msg').textContent") == 'Bu arama için video bulunamadı.')

    print('\n6. A shared link with ?tab=videos; English')
    c.call('Page.navigate', url=BASE + '?q=moon&tab=videos'); wait("!!window.Videos && document.readyState === 'complete'"); done(); wait_grid(VID)
    check('?q=moon&tab=videos opens Videolar with its cards (2 requests, no image request)', sel() == 'videos' and len(cards()) == 6 and vid_req() == [1, 1] and img_req() == 0, (sel(), J("JSON.stringify(__req)")))
    J("document.querySelector('[data-set-lang=\"en\"]').click()"); time.sleep(0.3)
    by = {x['title']: x for x in cards()}
    check('EN: "All|Images|Videos", note, line, licences, badge "Length 3:25"', J("[...document.querySelectorAll('#kindTabs [role=tab]')].map(b => b.textContent).join('|')") == 'All|Images|Videos'
          and J("document.querySelector('#videosView .img-note').textContent").startswith('Videos come from Wikimedia Commons and NASA') and J("/^6 videos · /.test(document.getElementById('vidStats').textContent)")
          and by['Orion Turing machine']['lic'] == 'NASA / Liam · NASA — generally public domain' and by['Building a Turing machine']['dur'] == 'Length 3:25'
          and J("document.getElementById('vidSrcTitle').textContent") == 'Video sources', J("document.getElementById('vidStats').textContent"))
    J("document.getElementById('q').value = 'zzvideoyok'; document.getElementById('searchForm').requestSubmit()"); time.sleep(0.3); done()
    wait("document.querySelector('#vidGrid .empty-msg') !== null")
    check('EN: "No videos found for this search."', J("document.querySelector('#vidGrid .empty-msg').textContent") == 'No videos found for this search.')
    check('no <video> on the page at the end either; no page errors', J("document.querySelectorAll('video').length") == 0 and J("JSON.stringify(__errs)") == '[]', J("JSON.stringify(__errs)"))
finally:
    c.close(); srv.terminate()
ortak.finish()
