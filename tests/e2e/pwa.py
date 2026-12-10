# -*- coding: utf-8 -*-
"""pwa.py — Phase 2f: the installable app (service worker, manifest, icons, offline message, "New version ready").
The site is copied into a temporary /search-lens/ sub-folder (like GitHub Pages) and served locally.
No internet: the APIs get sample answers (ortak.MOCK_API), the site's own files come from the local server.
Run: python tests/e2e/pwa.py
"""
import sys, time, json, os, shutil, subprocess, tempfile, urllib.request
import ortak
check = ortak.check
REPO = str(ortak.REPO)
SITE = tempfile.mkdtemp(prefix='searchlens-pwa-')

def copy_site():
    shutil.rmtree(SITE, ignore_errors=True)
    dst = os.path.join(SITE, 'search-lens')
    for d in ['js', 'css', 'assets']: shutil.copytree(os.path.join(REPO, d), os.path.join(dst, d))
    for f in ['index.html', 'manifest.json', 'sw.js']: shutil.copy(os.path.join(REPO, f), dst)
    return dst
def serve(port):
    return subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1', '--directory', SITE],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
def wait_up(url):
    for _ in range(50):
        try: urllib.request.urlopen(url, timeout=1); return
        except Exception: time.sleep(0.1)

dst = copy_site(); port = ortak.free_port(); BASE = f'http://localhost:{port}/search-lens/'
srv = serve(port); wait_up(BASE)
c = ortak.Chrome(); J = c.js
try:
    c.call('Page.enable'); c.call('Network.enable')
    c.call('Page.addScriptToEvaluateOnNewDocument', source=ortak.MOCK_API)
    c.call('Page.addScriptToEvaluateOnNewDocument', source="window.__errs = []; addEventListener('error', e => __errs.push(String(e.message))); addEventListener('unhandledrejection', e => __errs.push(String(e.reason)));")
    c.call('Emulation.setDeviceMetricsOverride', width=390, height=844, deviceScaleFactor=1, mobile=True)
    c.call('Page.navigate', url=BASE); time.sleep(1.5)
    st = J("navigator.serviceWorker.ready.then(r => ({ scope: r.scope, state: r.active && r.active.state }))")
    check('service worker registered with scope /search-lens/ and active', st['scope'] == BASE and st['state'] == 'activated', st)
    man = J("fetch(document.querySelector('link[rel=manifest]').href).then(r => r.json())")
    check('manifest: name, short_name, standalone, start_url and scope "./"', man['short_name'] == 'SearchLens' and man['display'] == 'standalone' and man['start_url'] == './' and man['scope'] == './', man)
    check('manifest colours from the palette (#FAF9F6)', man['background_color'] == '#FAF9F6' and man['theme_color'] == '#FAF9F6')
    icons = J("""Promise.all([...%s.map(i => i.src), document.querySelector('link[rel=apple-touch-icon]').getAttribute('href')].map(src => new Promise(ok => {
        const im = new Image(); im.onload = () => ok([src, im.naturalWidth, im.naturalHeight]); im.onerror = () => ok([src, 0, 0]); im.src = src; })))""" % json.dumps(man['icons']))
    print('   icons:', icons)
    check('icons load: 192, 512, 512 maskable, 180 apple-touch', [i[1] for i in icons] == [192, 512, 512, 180] and all(i[1] == i[2] for i in icons), icons)
    check('a maskable icon is listed', any(i.get('purpose') == 'maskable' for i in man['icons']))
    check('apple meta tags', J("['apple-mobile-web-app-capable', 'apple-mobile-web-app-title', 'apple-mobile-web-app-status-bar-style'].every(n => document.querySelector(`meta[name=${n}]`))"))
    inst = J("""(async () => { const m = await fetch('manifest.json'); return { installable: m.ok, sw: !!navigator.serviceWorker.controller }; })()""")
    c.call('Page.reload'); time.sleep(1.5)
    check('page is controlled by the service worker after a reload', J("!!navigator.serviceWorker.controller"))
    try:
        errs = c.call('Page.getInstallabilityErrors')
        check('Chrome: no installability errors', not errs.get('installabilityErrors'), errs)
    except Exception as e:
        print('   (Page.getInstallabilityErrors not available:', e, ')')

    # A search (sample API answers): API answers must not go into the service worker's cache
    J("localStorage.setItem('al.lang', 'tr')"); c.call('Page.navigate', url=BASE + '?q=yapay%20zeka'); time.sleep(1)
    for _ in range(150):
        if J("!!document.querySelector('#sysStatus.done')"): break
        time.sleep(0.1)
    keys = J("caches.keys().then(ks => Promise.all(ks.map(k => caches.open(k).then(c => c.keys()).then(rs => rs.map(r => r.url))))).then(a => a.flat())")
    outside = [k for k in keys if not k.startswith(BASE)]
    check('SW cache holds only the site\'s own files (no API answers, no ?q=)', keys and not outside and not any('?' in k for k in keys), outside or keys)
    print('   SW cache:', len(keys), 'files')

    # No internet (browser offline): plain message, no request, the address does not change
    c.call('Network.emulateNetworkConditions', offline=True, latency=0, downloadThroughput=-1, uploadThroughput=-1)
    time.sleep(0.3)
    check('navigator.onLine is false', J("navigator.onLine") is False)
    J("window.__calls = 0; const f = window.fetch; window.fetch = (u, o) => { __calls++; return f(u, o); }")
    href0 = J("location.href")
    J("document.getElementById('q').value = 'kuantum fizik'; document.getElementById('searchForm').requestSubmit()"); time.sleep(0.5)
    msg = J("(() => { const m = document.getElementById('offlineMsg'); return m.hidden ? null : m.innerText; })()")
    check('TR: "İnternet bağlantısı yok · Bağlantı gelince yeniden ara."', msg == 'İnternet bağlantısı yok · Bağlantı gelince yeniden ara.', msg)
    check('no request was made and the address did not change', J("__calls") == 0 and J("location.href") == href0, (J("__calls"), J("location.href")))
    box = J("(() => { const r = document.getElementById('offlineMsg').getBoundingClientRect(); return [r.left, r.right, innerWidth]; })()")
    check('message fits the 390 px screen', box[0] >= 0 and box[1] <= box[2], box)
    J("document.querySelector('[data-set-lang=\"en\"]') && document.querySelector('[data-set-lang=\"en\"]').click()"); time.sleep(0.3)
    check('EN: "No internet connection · Search again when you are back online."', J("document.getElementById('offlineMsg').innerText") == 'No internet connection · Search again when you are back online.', J("document.getElementById('offlineMsg').innerText"))
    J("document.querySelector('[data-set-lang=\"tr\"]') && document.querySelector('[data-set-lang=\"tr\"]').click()"); time.sleep(0.2)
    # The same search that is in the app's own cache still works offline
    J("document.getElementById('q').value = 'yapay zeka'; document.getElementById('searchForm').requestSubmit()"); time.sleep(1)
    check('offline, a search that is fully in the app\'s cache still shows results', J("document.getElementById('offlineMsg').hidden") and J("document.querySelectorAll('#results .result').length") > 10, J("document.querySelectorAll('#results .result').length"))
    c.call('Network.emulateNetworkConditions', offline=False, latency=0, downloadThroughput=-1, uploadThroughput=-1)
    J("window.dispatchEvent(new Event('online'))")

    # Server gone (site files unreachable): the page still opens from the SW cache
    srv.terminate(); srv.wait(5); time.sleep(0.3)
    c.call('Page.navigate', url=BASE + '?q=Turing%20machine'); time.sleep(2)
    ok_off = J("!!(window.PWA && window.I18n && document.querySelector('#searchForm'))")
    check('site files unreachable: the page opens from the service worker\'s copy', ok_off, J("document.title"))
    check('…and runs the search from the address', J("document.querySelectorAll('#results .result').length") > 0 or J("!!document.querySelector('#sysStatus.busy, #sysStatus.done')"))

    # New version: sw.js changes on the server → "Yeni sürüm hazır · Yenile"
    srv = serve(port); wait_up(BASE)
    p = os.path.join(dst, 'sw.js'); s = open(p, encoding='utf-8').read()
    open(p, 'w', encoding='utf-8').write(s.replace("const VERSION = '", "const VERSION = 'test-next-", 1))
    c.call('Page.navigate', url=BASE); time.sleep(1.5)
    J("navigator.serviceWorker.getRegistration().then(r => r.update())"); time.sleep(2)
    bar = J("(() => { const b = document.getElementById('updateBar'); return b.hidden ? null : b.innerText; })()")
    check('"Yeni sürüm hazır · Yenile" appears', bar == 'Yeni sürüm hazır · Yenile', bar)
    J("sessionStorage.setItem('beforeReload', '1'); window.__marker = 1")
    J("document.getElementById('updateBtn').click()"); time.sleep(2.5)
    check('"Yenile" reloads once with the new version', J("window.__marker") is None and J("document.getElementById('updateBar').hidden"), J("window.__marker"))
    ver = J("caches.keys()")
    check('old version\'s copy removed, new one in use', ver == ['searchlens-site-test-next-' + s.split("const VERSION = '", 1)[1].split("'", 1)[0]], ver)
    check('no script errors', J("__errs") == [], J("__errs"))

    # file://: no registration, no error
    c.call('Log.enable'); logs = []
    c.call('Page.navigate', url=ortak.PAGE); time.sleep(1)
    check('file://: page works, no error, PWA.canRegister false', J("__errs") == [] and J("!!window.PWA && PWA.canRegister(location, navigator) === false && !!document.querySelector('#searchForm')"), J("__errs"))
finally:
    c.close(); srv.terminate(); shutil.rmtree(SITE, ignore_errors=True)
ortak.finish()
