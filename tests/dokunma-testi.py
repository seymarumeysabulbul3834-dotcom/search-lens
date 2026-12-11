# -*- coding: utf-8 -*-
"""
dokunma-testi.py — SearchLens touch test (phones)
==================================================
Opens index.html in Chrome as a phone (DevTools protocol: mobile: true +
touch emulation) and TAPS the buttons with real touch events
(Input.dispatchTouchEvent), not with clicks.

For each button it checks that:
  1. document.elementFromPoint at the centre of the button is the button itself
     (no other layer covers it, and its icon does not take the tap),
  2. the top buttons are at least 44 x 44 px,
  3. a tap opens what it should open.

Buttons: "⋯" (home and results), "Behind the scenes", "Filter", "More ▾",
the score of the first result, and 👍 / 👎 of the second result (Phase 3a:
always visible on a phone, 44 px tap area, a second tap takes the mark away,
the scores do not change), and the "Did you mean?" line (Phase 3b: a
meaning, the back and forward buttons, ✕; 44 px tap area), and the "Preview"
button (Phase 3c: opens and closes inside the result). Widths 320, 360 and 390 px, Turkish + light
theme and English + dark theme.

The page does NOT go to the internet: the sources get fixed sample answers,
so the result is the same every time.

Run (Windows, Python 3, Google Chrome installed):
    python tests/dokunma-testi.py
Exit code 0 = all passed. Another Chrome path: set the CHROME variable.
"""
import base64, itertools, json, os, pathlib, shutil, socket, struct, subprocess, sys, tempfile, time, urllib.request

CHROME = os.environ.get('CHROME', r'C:\Program Files\Google\Chrome\Application\chrome.exe')
PAGE = (pathlib.Path(__file__).resolve().parent.parent / 'index.html').as_uri()
CHROME_FLAGS = []  # extra Chrome flags (tests/e2e/ortak.py adds one that blocks the internet)


def free_port():
    with socket.socket() as so:
        so.bind(('127.0.0.1', 0))
        return so.getsockname()[1]


PORT = free_port()

# Sample answers for the 8 sources (same shapes as the real APIs) + language / theme from the URL hash
# Phase 5a: + the 3 image sources (Commons: 4 shown, a video, a pdf and one without a licence left out, one picture
# that does not load; NASA: 3; Openverse: 3 shown, one from Wikimedia and one unknown licence left out).
# A query with "zzgorselyok" gets no images.
# Phase 5b: videos ("<q> filetype:video" / media_type=video). Commons: 4 shown (0:07, 3:25 as .ogv, 1:02:03, one picture
# that does not load), a sound file (Ogg AUDIO), a picture and one without a licence left out; NASA: 2 (no length), one
# without a preview left out. "zzvideoyok" gets no videos.
MOCK = r"""
(() => {
  const P = new URLSearchParams(location.hash.slice(1));
  try { localStorage.clear(); localStorage.setItem('al.lang', P.get('lang') || 'en'); localStorage.setItem('al.theme', P.get('theme') || 'light'); } catch (e) {}
  const q = 'Turing machine';
  const PIC = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='240'%3E%3Crect width='320' height='240' fill='%23b8b0a8'/%3E%3C/svg%3E";   // a picture that loads offline
  const T = [q, q + ' (disambiguation)', 'History of ' + q, 'Universal ' + q, 'Alan Turing', 'Halting problem', 'Lambda calculus', 'Automata theory'];
  const body = (host, url) => {
    switch (host) {
      case 'tr.wikipedia.org': case 'en.wikipedia.org':
        if (url.pathname.includes('/api/rest_v1/page/summary/'))   // Phase 3c: the preview's page summary
          return { title: decodeURIComponent(url.pathname.split('/').pop()).replace(/_/g, ' '), description: 'model of computation',
            extract: 'A Turing machine is a mathematical model of computation describing an abstract machine that manipulates symbols on a strip of tape according to a table of rules.',
            thumbnail: { source: 'https://example.invalid/turing.png', width: 320, height: 240 } };
        return { query: { searchinfo: { totalhits: 2345 }, search: T.map((t, i) => ({ title: t, snippet: 'The ' + q + ' is a model of computation ' + i, wordcount: 9000 - i * 700, timestamp: '2026-12-01T10:00:00Z' })) } };
      case 'www.wikidata.org':
        if (url.searchParams.get('action') === 'wbgetentities')   // Phase 3b-2: the extra request (how well known, Wikipedia pages)
          return { entities: Object.fromEntries(url.searchParams.get('ids').split('|').map((id, i) => [id, { id, labels: {}, descriptions: { en: { value: ['planet', 'chemical element', 'Roman god'][i] || 'x' } },
            sitelinks: Object.fromEntries(Array.from({ length: 90 - i * 20 }, (_, k) => ['w' + 'abcdefghijklmnopqrstuvwxyz'[k % 26] + 'abcdefghijklmnopqrstuvwxyz'[Math.floor(k / 26)] + 'wiki', { title: 'T' }]).concat([['enwiki', { title: 'Mercury ' + i }]])) }])) };
        if (url.searchParams.get('search') === 'mercury')   // Phase 3b: several meanings → "Did you mean?"
          return { search: ['planet', 'chemical element', 'Roman god'].map((d, i) => ({ id: 'Q' + (300 + i), label: 'Mercury', description: d, concepturi: 'https://www.wikidata.org/wiki/Q' + (300 + i) })) };
        return { search: T.slice(0, 6).map((t, i) => ({ id: 'Q' + (100 + i), label: t, description: 'concept related to ' + q, concepturi: 'https://www.wikidata.org/wiki/Q' + (100 + i) })) };
      case 'hn.algolia.com':
        return { nbHits: 812, hits: T.slice(0, 6).map((t, i) => ({ objectID: String(i), title: t, url: 'https://blog.example.org/' + i, points: 100 + i, num_comments: 4 + i, created_at: '2024-02-01T00:00:00Z' })) };
      case 'openlibrary.org':
        return { numFound: 57, docs: T.slice(0, 5).map((t, i) => ({ key: '/works/OL' + i + 'W', title: t, author_name: ['Ada Lovelace'], first_publish_year: 1950 + i, edition_count: 3 + i })) };
      case 'api.github.com':
        return { total_count: 1234, items: T.slice(0, 7).map((t, i) => ({ full_name: 'user' + i + '/repo' + i, html_url: 'https://github.com/user' + i + '/repo' + i, description: 'Simulator for ' + q, stargazers_count: 99 + i, language: 'Go' })) };
      case 'api.stackexchange.com':
        return { items: T.slice(0, 4).map((t, i) => ({ title: 'How do I build a ' + t + '?', link: 'https://stackoverflow.com/q/' + i, tags: ['turing-machines'], score: 10 + i, answer_count: 2 + i, is_answered: true })) };
      case 'api.crossref.org':
        return { message: { 'total-results': 9876, items: T.slice(0, 3).map((t, i) => ({ DOI: '10.1000/' + i, title: [t], URL: 'https://doi.org/10.1000/' + i, author: [{ family: 'Turing' }], published: { 'date-parts': [[1990 + i]] }, 'container-title': ['Journal of Computation'] })) } };
      case 'commons.wikimedia.org': {
        if (/zzgorselyok|zzvideoyok/.test(url.searchParams.get('gsrsearch'))) return { batchcomplete: '' };
        if (/filetype:video/.test(url.searchParams.get('gsrsearch'))) {
          const v = (i, title, mime, mediatype, duration, lic, thumb) => [String(800 + i), { pageid: 800 + i, ns: 6, title: 'File:' + title, index: i + 1, imageinfo: [{ mime, mediatype, duration,
            thumburl: thumb || PIC, thumbwidth: 320, thumbheight: 180, url: 'https://upload.wikimedia.org/' + i, descriptionurl: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(title.replace(/ /g, '_')),
            extmetadata: Object.assign({ ImageDescription: { value: 'A film about a ' + q } }, lic ? { LicenseShortName: { value: lic }, LicenseUrl: { value: 'https://creativecommons.org/licenses/by-sa/3.0' }, Artist: { value: '<a href="//x">Grace</a>' } } : {}) }] }];
          return { query: { pages: Object.fromEntries([v(0, q + ' animation.webm', 'video/webm', 'VIDEO', 7.4, 'CC BY-SA 3.0'), v(1, 'Building a ' + q + '.ogv', 'application/ogg', 'VIDEO', 205.2, 'CC BY 4.0'),
            v(2, q + ' lecture.webm', 'video/webm', 'VIDEO', 3723, 'CC0'), v(3, 'Broken ' + q + ' clip.webm', 'video/webm', 'VIDEO', 30, 'CC BY-SA 3.0', 'https://example.invalid/broken.jpg'),
            v(4, q + ' sound.ogg', 'application/ogg', 'AUDIO', 12, 'CC BY 3.0'), v(5, q + ' still.jpg', 'image/jpeg', 'BITMAP', 0, 'CC BY 3.0'), v(6, q + ' no licence.webm', 'video/webm', 'VIDEO', 9, '')]) } };
        }
        const f = (i, title, mime, lic, artist, thumb) => ({ pageid: 900 + i, ns: 6, title: 'File:' + title, index: i + 1, imageinfo: [{ mime, thumburl: thumb || PIC, thumbwidth: 320, thumbheight: 240, url: PIC,
          descriptionurl: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(title.replace(/ /g, '_')),
          extmetadata: Object.assign({ ImageDescription: { value: 'A drawing of a <b>' + q + '</b> tape ' + i } }, lic ? { LicenseShortName: { value: lic }, LicenseUrl: { value: lic === 'Public domain' ? '' : 'https://creativecommons.org/licenses/by-sa/4.0' } } : {}, artist ? { Artist: { value: artist } } : {}) }] });
        return { query: { pages: Object.fromEntries([
          f(0, q + ' diagram.svg', 'image/svg+xml', 'CC BY-SA 4.0', '<a href="//commons.wikimedia.org/wiki/User:Ada">Ada &amp; Bob</a>'),
          f(1, 'Model of a ' + q + '.jpg', 'image/jpeg', 'Public domain', 'No machine-readable author provided. Someone assumed.'),
          f(2, q + ' video.webm', 'video/webm', 'CC BY 3.0', 'X'),
          f(3, q + ' paper.pdf', 'application/pdf', 'CC BY 3.0', 'X'),
          f(4, q + ' no licence.png', 'image/png', '', 'X'),
          f(5, 'Broken ' + q + '.png', 'image/png', 'CC BY-SA 4.0', 'Carol', 'https://example.invalid/broken.png'),
          f(6, 'Lego ' + q + '.jpg', 'image/jpeg', 'CC BY 2.0', 'Dan')].map((p) => [String(p.pageid), p])) } };
      }
      case 'images-api.nasa.gov':
        if (/zzgorselyok|zzvideoyok/.test(url.searchParams.get('q'))) return { collection: { items: [], metadata: { total_hits: 0 } } };
        if (url.searchParams.get('media_type') === 'video')
          return { collection: { metadata: { total_hits: 3 }, items: [q + ' launch film', 'Orion ' + q, 'No preview'].map((t, i) => ({ href: 'https://images-assets.nasa.gov/video/V' + i + '/collection.json',
            data: [{ nasa_id: 'V' + i, title: t, media_type: 'video', center: 'JSC', description: 'NASA video of a ' + q, secondary_creator: i === 1 ? 'NASA / Liam' : undefined }],
            links: i === 2 ? [{ href: 'https://images-assets.nasa.gov/video/V2/V2.srt', rel: 'captions' }] : [{ href: PIC, rel: 'preview', render: 'image', width: 300, height: 168 }] })) } };
        return { collection: { metadata: { total_hits: 3 }, items: ['Apollo ' + q, q + ' at JPL', 'Moon'].map((t, i) => ({ href: 'https://images-assets.nasa.gov/image/N' + i + '/collection.json',
          data: [Object.assign({ nasa_id: 'N' + i, title: t, media_type: 'image', center: 'JPL', description: 'NASA picture of a ' + q + ' ' + i }, i === 0 ? { photographer: 'Neil A.' } : {})],
          links: [{ href: PIC, rel: 'preview', render: 'image', width: 640, height: 480 }] })) } };
      case 'api.openverse.org': {
        if (/zzgorselyok/.test(url.searchParams.get('q'))) return { result_count: 0, results: [] };
        const r = (i, title, license, license_version, source) => ({ id: 'ov' + i, title, creator: 'creator' + i, license, license_version, license_url: 'https://creativecommons.org/licenses/' + license + '/' + license_version + '/',
          thumbnail: PIC, foreign_landing_url: 'https://www.flickr.com/photos/x/' + i, width: 1024, height: 683, source, provider: source, mature: false, tags: [{ name: 'computer' }, { name: 'machine' }] });
        return { result_count: 5, results: [r(0, q + ' replica', 'by-sa', '2.0', 'flickr'), r(1, 'Old ' + q, 'cc0', '1.0', 'flickr'), r(2, 'From Commons ' + q, 'by', '3.0', 'wikimedia'),
          r(3, 'Toy ' + q, 'pdm', '', 'flickr'), r(4, 'Odd licence ' + q, 'xyz', '1.0', 'flickr')] };
      }
    }
    return {};
  };
  window.fetch = (url, opts) => new Promise((resolve, reject) => {
    const u = new URL(url), d = body(u.hostname, u);
    const tm = setTimeout(() => resolve(new Response(JSON.stringify(d), { status: 200, headers: { 'content-type': 'application/json' } })), 120);
    if (opts && opts.signal) opts.signal.addEventListener('abort', () => { clearTimeout(tm); reject(new DOMException('Aborted', 'AbortError')); });
  });
})();
"""


class Chrome:
    """A very small DevTools-protocol client (WebSocket by hand, no extra libraries)."""

    def __init__(self):
        self.prof = tempfile.mkdtemp(prefix='searchlens-touch-')
        self.p = subprocess.Popen([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-prefers-reduced-motion',
                                   f'--remote-debugging-port={PORT}', '--remote-allow-origins=*', f'--user-data-dir={self.prof}', *CHROME_FLAGS, 'about:blank'],
                                  stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(100):
            try:
                pages = json.load(urllib.request.urlopen(f'http://127.0.0.1:{PORT}/json/list'))
                break
            except Exception:
                time.sleep(0.1)
        else:
            raise RuntimeError('Chrome did not start: ' + CHROME)
        ws = [x for x in pages if x['type'] == 'page'][0]['webSocketDebuggerUrl']
        self.s = socket.create_connection(('127.0.0.1', PORT), timeout=30)  # never hang forever
        self.buf = b''
        self.ids = itertools.count(1)
        self.s.send((f'GET {ws.split(str(PORT), 1)[1]} HTTP/1.1\r\nHost: 127.0.0.1:{PORT}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n'
                     'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n').encode())
        while b'\r\n\r\n' not in self.buf:
            self.buf += self.s.recv(4096)
        self.buf = self.buf.split(b'\r\n\r\n', 1)[1]

    def _send(self, obj):
        d = json.dumps(obj).encode()
        m = os.urandom(4)
        if len(d) < 126:
            hdr = bytes([0x81, 0x80 | len(d)])
        elif len(d) < 65536:
            hdr = bytes([0x81, 0x80 | 126]) + struct.pack('>H', len(d))
        else:
            hdr = bytes([0x81, 0x80 | 127]) + struct.pack('>Q', len(d))
        self.s.send(hdr + m + bytes(b ^ m[i % 4] for i, b in enumerate(d)))

    def _need(self, n):
        while len(self.buf) < n:
            self.buf += self.s.recv(1 << 20)

    def _recv(self):
        self._need(2)
        n, off = self.buf[1] & 0x7f, 2
        if n == 126:
            self._need(4); n = struct.unpack('>H', self.buf[2:4])[0]; off = 4
        elif n == 127:
            self._need(10); n = struct.unpack('>Q', self.buf[2:10])[0]; off = 10
        self._need(off + n)
        data, self.buf = self.buf[off:off + n], self.buf[off + n:]
        return json.loads(data)

    def call(self, method, **params):
        i = next(self.ids)
        self._send({'id': i, 'method': method, 'params': params})
        while True:
            r = self._recv()
            if r.get('id') == i:
                if 'error' in r:
                    raise RuntimeError(method + ': ' + json.dumps(r['error']))
                return r.get('result', {})

    def js(self, expr):
        r = self.call('Runtime.evaluate', expression=expr, returnByValue=True, awaitPromise=True)
        if 'exceptionDetails' in r:
            raise RuntimeError('JS: ' + json.dumps(r['exceptionDetails'])[:300])
        return r['result'].get('value')

    def tap(self, x, y):
        pt = [{'x': x, 'y': y, 'radiusX': 3, 'radiusY': 3, 'force': 1, 'id': 1}]
        self.call('Input.dispatchTouchEvent', type='touchStart', touchPoints=pt)
        time.sleep(0.05)
        self.call('Input.dispatchTouchEvent', type='touchEnd', touchPoints=[])
        time.sleep(0.35)

    def key(self, name, code):
        extra = {'text': '\r'} if name == 'Enter' else {}  # Enter needs text to submit the form
        self.call('Input.dispatchKeyEvent', type='keyDown', key=name, code=name, windowsVirtualKeyCode=code, **extra)
        self.call('Input.dispatchKeyEvent', type='keyUp', key=name, code=name, windowsVirtualKeyCode=code)
        time.sleep(0.2)

    def close(self):
        try:
            self.s.close()
            if os.name == 'nt':  # also close Chrome's child processes
                subprocess.run(['taskkill', '/F', '/T', '/PID', str(self.p.pid)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            else:
                self.p.terminate()
            self.p.wait(10)
        finally:
            shutil.rmtree(self.prof, ignore_errors=True)


# Where a button is and what the topmost element at its centre is
PROBE = r"""(sel => {
  const b = document.querySelector(sel);
  if (!b) return null;
  const r = b.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  const top = document.elementFromPoint(x, y);
  const name = (e) => e ? (e.id ? '#' + e.id : e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.split(' ')[0] : '')) : 'nothing';
  const hit = (yy) => document.elementFromPoint(x, yy) === b;
  return { x, y, w: r.width, h: r.height, self: top === b, top: name(top), hitAbove: hit(r.top - 8), hitBelow: hit(r.bottom + 8) };
})"""

results = []


def check(name, cond, detail=''):
    results.append((bool(cond), name, detail))
    print(('  OK   ' if cond else '  FAIL ') + name + ('' if cond else '  → ' + detail))


# Phase 7a: speech recognition without a microphone (Chrome's own one would ask for one)
FAKE_SPEECH = r"""
(() => {
  class FakeRec {
    start() {}
    stop() { setTimeout(() => this.onend && this.onend(), 10); }
    abort() { setTimeout(() => { this.onerror && this.onerror({ error: 'aborted' }); this.onend && this.onend(); }, 10); }
  }
  window.SpeechRecognition = FakeRec; window.webkitSpeechRecognition = FakeRec;
  // Phase 7b: speech synthesis that stays silent
  window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { speak() {}, cancel() {}, getVoices() { return []; } } });
})();
"""


def probe_and_tap(c, label, sel, opened_js, min_size=44, area44=False):
    p = c.js(PROBE + f'({json.dumps(sel)})')
    if not p:
        check(label + ': on the page', False, sel + ' not found')
        return
    check(label + ': elementFromPoint at the centre is the button', p['self'], 'topmost element: ' + p['top'])
    if min_size:
        check(label + f': at least {min_size} x {min_size} px', p['w'] >= min_size - 0.5 and p['h'] >= min_size - 0.5, f"{p['w']:.0f} x {p['h']:.0f}")
    if area44:
        check(label + ': tap area 44 px high (8 px above and below the pill still hit it)', p['hitAbove'] and p['hitBelow'], f"above {p['hitAbove']}, below {p['hitBelow']}")
    c.tap(p['x'], p['y'])
    check(label + ': a tap opens it', c.js(opened_js), 'nothing opened')


def wait(c, cond, tries=60):
    for _ in range(tries):
        if c.js(cond):
            return
        time.sleep(0.2)


def run_case(c, w, lang, theme):
    print(f'\n{w} px · {lang.upper()} · {theme}')
    c.call('Emulation.setDeviceMetricsOverride', width=w, height=780, deviceScaleFactor=2, mobile=True)
    c.call('Emulation.setTouchEmulationEnabled', enabled=True, maxTouchPoints=5)
    c.call('Page.navigate', url=PAGE + f'#lang={lang}&theme={theme}')
    for _ in range(50):
        time.sleep(0.2)
        if c.js("document.readyState === 'complete' && !!window.Menu"):
            break
    time.sleep(0.4)

    # Home page: ⋯
    probe_and_tap(c, 'Home ⋯', '#moreBtn', "!document.getElementById('moreMenu').hidden")
    # an empty spot below the open panel, near the left edge
    t = c.js("(() => { const r = document.getElementById('moreMenu').getBoundingClientRect(); return [8, Math.min(r.bottom + 40, innerHeight - 8)]; })()")
    c.tap(*t)
    check('Home ⋯: a tap outside closes it', c.js("document.getElementById('moreMenu').hidden"), 'still open')

    # Search like a user: tap the box, type, Enter
    q = c.js("(() => { const r = document.getElementById('q').getBoundingClientRect(); return [r.left + 60, r.top + r.height / 2]; })()")
    c.tap(*q)
    c.call('Input.insertText', text='Turing machine')
    c.key('Enter', 13)
    for _ in range(60):
        if c.js("!!document.querySelector('#sysStatus.done') && document.querySelectorAll('#results .score').length > 0"):
            break
        time.sleep(0.2)
    check('Search finished, results on screen', c.js("document.querySelectorAll('#results .score').length > 0"), 'no results')

    # Phase 7a: 🎤 in the search box (a fake SpeechRecognition, no microphone): a tap starts listening, a second tap stops
    probe_and_tap(c, '🎤 voice search', '#micBtn', "document.getElementById('micBtn').getAttribute('aria-pressed') === 'true' && !document.getElementById('voiceStatus').hidden")
    check('🎤: the box has room to type (input ≥ 60 px), no sideways scroll', c.js("document.getElementById('q').getBoundingClientRect().width >= 60 && document.documentElement.scrollWidth <= document.documentElement.clientWidth"),
          str(c.js("document.getElementById('q').getBoundingClientRect().width")))
    probe_and_tap(c, '🎤 second tap', '#micBtn', "document.getElementById('micBtn').getAttribute('aria-pressed') === 'false'")
    time.sleep(0.1)

    # Phase 5a: "All · Images" with a finger: Images shows the grid, All brings the results back
    probe_and_tap(c, 'Images tab', '#k-images', "document.getElementById('k-images').getAttribute('aria-selected') === 'true' && !document.getElementById('imagesView').hidden")
    wait(c, "document.querySelectorAll('#imgGrid .img-card').length === 10")
    check('Images: 10 cards in 2 columns, no sideways scroll', c.js("document.querySelectorAll('#imgGrid .img-card').length === 10 && getComputedStyle(document.getElementById('imgGrid')).gridTemplateColumns.split(' ').length === 2 && document.documentElement.scrollWidth <= document.documentElement.clientWidth"),
          c.js("getComputedStyle(document.getElementById('imgGrid')).gridTemplateColumns"))
    # Phase 5b: the third tab, Videos: cards with ▶, no <video>; then All again
    probe_and_tap(c, 'Videos tab', '#k-videos', "document.getElementById('k-videos').getAttribute('aria-selected') === 'true' && !document.getElementById('videosView').hidden && document.getElementById('imagesView').hidden")
    wait(c, "document.querySelectorAll('#vidGrid .img-card').length === 6")
    check('Videos: 6 cards in 2 columns with ▶, no <video>, no sideways scroll', c.js("document.querySelectorAll('#vidGrid .img-card .vid-play').length === 6 && getComputedStyle(document.getElementById('vidGrid')).gridTemplateColumns.split(' ').length === 2 && !document.querySelector('video') && document.documentElement.scrollWidth <= document.documentElement.clientWidth"),
          c.js("document.querySelectorAll('#vidGrid .img-card').length"))
    probe_and_tap(c, 'All tab', '#k-all', "document.getElementById('k-all').getAttribute('aria-selected') === 'true' && document.getElementById('imagesView').hidden && document.getElementById('videosView').hidden && getComputedStyle(document.getElementById('results')).display !== 'none'")

    probe_and_tap(c, 'Results ⋯', '#moreBtn', "!document.getElementById('moreMenu').hidden")
    c.key('Escape', 27)
    check('Results ⋯: Esc closes it', c.js("document.getElementById('moreMenu').hidden"), 'still open')

    probe_and_tap(c, 'Behind the scenes', '#openDrawer', "document.getElementById('drawer').classList.contains('open')")
    cl = c.js("(() => { const r = document.getElementById('closeDrawer').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
    c.tap(*cl)
    check('Behind the scenes: a tap on ✕ closes it', c.js("!document.getElementById('drawer').classList.contains('open')"), 'still open')

    probe_and_tap(c, 'Filter', '#filterBtn', "!document.getElementById('filterPanel').hidden")
    c.key('Escape', 27)
    probe_and_tap(c, 'More ▾', '#moreSrcBtn', "!document.getElementById('moreSrc').hidden")
    c.key('Escape', 27)
    probe_and_tap(c, 'Score of the first result', '#results .score', "document.querySelector('#results .score').getAttribute('aria-expanded') === 'true' && !document.querySelector('#results .why').hidden",
                  min_size=0, area44=True)

    # Phase 3a: 👍 / 👎 on the second result
    scores = "[...document.querySelectorAll('#results .score')].map(b => b.textContent).join(',')"
    before = c.js(scores)
    up, down = '#results .result:nth-child(2) .jbtn.up', '#results .result:nth-child(2) .jbtn.down'
    c.js(f"document.querySelector({json.dumps(up)}).scrollIntoView({{ block: 'center' }})")   # the open score above can push it down
    time.sleep(0.3)
    check('👍 / 👎 always visible on a phone', c.js(f"getComputedStyle(document.querySelector({json.dumps(up)}).parentElement).opacity") == '1', 'faint')
    pressed = lambda sel: f"document.querySelector({json.dumps(sel)}).getAttribute('aria-pressed') === 'true'"
    probe_and_tap(c, '👍 of the second result', up, pressed(up), min_size=0, area44=True)
    p = c.js(PROBE + f'({json.dumps(up)})')
    c.tap(p['x'], p['y'])
    check('👍: a second tap takes the mark away', c.js(f"!({pressed(up)})"), 'still marked')
    probe_and_tap(c, '👎 of the second result', down, f"{pressed(down)} && !({pressed(up)})", min_size=0, area44=True)
    check('👍 / 👎: the scores and their order did not change', c.js(scores) == before, 'scores changed')

    # Phase 3c: "Preview" under a result (phones): opens inside the result, a second tap closes it
    pv = '#results .result:nth-child(1) .pv-btn'
    c.js(f"document.querySelector({json.dumps(pv)}).scrollIntoView({{ block: 'center' }})")
    time.sleep(0.3)
    check('"Preview" button visible on a phone', c.js(f"getComputedStyle(document.querySelector({json.dumps(pv)})).display") != 'none', 'hidden')
    probe_and_tap(c, '"Preview" of the first result', pv, "!document.querySelector('#results .result:nth-child(1) .pv-inline').hidden", min_size=0, area44=True)
    wait(c, "!!document.querySelector('#results .result:nth-child(1) .pv-inline .pv-wiki')")
    check('Preview: the Wikipedia first paragraph inside the result, no panel on a phone',
          c.js("document.querySelector('#results .result:nth-child(1) .pv-inline .pv-text').textContent.startsWith('A Turing machine is a mathematical model') && document.getElementById('preview').hidden"), 'missing')
    check('Preview: no sideways scroll', c.js("document.documentElement.scrollWidth <= document.documentElement.clientWidth"), 'scrolls')
    check('Preview: the scores did not change', c.js(scores) == before, 'scores changed')
    # Phase 7b: 🔊 "Read" next to "Preview": a tap reads (button says Stop), a second tap stops
    say = '#results .result:nth-child(2) .say-btn'
    c.js(f"document.querySelector({json.dumps(say)}).scrollIntoView({{ block: 'center' }})")
    time.sleep(0.3)
    probe_and_tap(c, '🔊 "Read" of the second result', say, f"document.querySelector({json.dumps(say)}).getAttribute('aria-pressed') === 'true'", min_size=0, area44=True)
    probe_and_tap(c, '🔊 "Stop" (second tap)', say, f"document.querySelector({json.dumps(say)}).getAttribute('aria-pressed') === 'false'", min_size=0, area44=True)
    p = c.js(PROBE + f'({json.dumps(pv)})')
    c.tap(p['x'], p['y'])
    check('Preview: a second tap closes it', c.js("document.querySelector('#results .result:nth-child(1) .pv-inline').hidden"), 'still open')
    check('Preview: its request is in Behind the scenes apart from the 8 sources', c.js("!!document.getElementById('row-preview') && document.querySelectorAll('#srcBody .src-item').length === 9 && document.getElementById('kpis').textContent.includes('8/8')"), 'missing')

    # Phase 3b: a search with several meanings → "Did you mean? planet · chemical element · Roman god"
    c.js("document.getElementById('q').value = 'mercury'; document.getElementById('searchForm').requestSubmit()")
    wait(c, "!!document.querySelector('#sysStatus.done') && !document.getElementById('senses').hidden")
    check('"Did you mean?" line with 3 meanings', c.js("document.querySelectorAll('#senses .sense-btn').length") == 3, 'not 3')
    check('"Did you mean?": the extra request is in Behind the scenes, the 8 sources stay 8', c.js("!!document.getElementById('row-wd-senses') && document.querySelectorAll('#srcBody .src-item').length === 9 && document.getElementById('kpis').textContent.includes('8/8')"), c.js("document.getElementById('kpis').textContent.slice(0, 120)"))
    check('"Did you mean?" line: no sideways scroll', c.js("document.documentElement.scrollWidth <= document.documentElement.clientWidth"), 'scrolls')
    first = '#senses .sense-btn'
    c.js(f"document.querySelector({json.dumps(first)}).scrollIntoView({{ block: 'center' }})")
    time.sleep(0.3)
    probe_and_tap(c, 'Meaning "planet"', first, "document.getElementById('q').value === 'mercury planet'", min_size=0, area44=True)
    wait(c, "!!document.querySelector('#sysStatus.done') && !!document.getElementById('senseClear')")
    check('Meaning: "Meaning: planet ✕" on top, address has it', c.js("!!document.getElementById('senseClear') && /sense=planet/.test(location.search) && /from=mercury/.test(location.search) && /sid=Q300/.test(location.search)"), c.js("location.search"))
    check('Meaning: its main page card above the results', c.js("!document.getElementById('senseCard').hidden && document.querySelector('#senseCard .sc-title').href === 'https://en.wikipedia.org/wiki/Mercury_0'"), 'no card')
    c.js("history.back()")
    wait(c, "!!document.querySelector('#sysStatus.done') && document.getElementById('q').value === 'mercury' && document.querySelectorAll('#senses .sense-btn').length === 3")
    check('Meaning: the back button returns to "mercury" and its line', c.js("document.getElementById('q').value === 'mercury' && !document.getElementById('senseClear')"), c.js("document.getElementById('q').value"))
    c.js("history.forward()")
    wait(c, "!!document.querySelector('#sysStatus.done') && !!document.getElementById('senseClear')")
    check('Meaning: forward brings "Meaning: planet ✕" back', c.js("!!document.getElementById('senseClear') && document.getElementById('q').value === 'mercury planet'"), 'missing')
    c.js("document.getElementById('senseClear').scrollIntoView({ block: 'center' })")
    time.sleep(0.3)
    probe_and_tap(c, 'Meaning ✕', '#senseClear', "document.getElementById('q').value === 'mercury'", min_size=0, area44=True)
    wait(c, "!!document.querySelector('#sysStatus.done') && document.querySelectorAll('#senses .sense-btn').length === 3")
    check('Meaning ✕: back to "mercury", the address has no meaning', c.js("!document.getElementById('senseClear') && !/sense=/.test(location.search)"), c.js("location.search"))

    # Phase 3b-2: a shared link with the meaning (?…&sid=) opens the same narrowed search, its card and the extra request
    c.call('Page.navigate', url=PAGE + f'?q=mercury+planet&from=mercury&sense=planet&sid=Q300#lang={lang}&theme={theme}')
    time.sleep(0.5)
    wait(c, "!!document.querySelector('#sysStatus.done') && !!document.getElementById('senseClear')")
    check('Meaning from a link: chip, main page card, extra request in Behind the scenes (9 rows)', c.js(
        "!!document.getElementById('senseClear') && !document.getElementById('senseCard').hidden && !!document.getElementById('row-wd-senses') && document.querySelectorAll('#srcBody .src-item').length === 9"), 'missing')


def main():
    c = Chrome()
    try:
        c.call('Page.enable')
        c.call('Page.addScriptToEvaluateOnNewDocument', source=MOCK)
        c.call('Page.addScriptToEvaluateOnNewDocument', source=FAKE_SPEECH)
        for w, lang, theme in [(320, 'tr', 'light'), (360, 'tr', 'light'), (360, 'en', 'dark'), (390, 'en', 'dark'), (390, 'tr', 'dark')]:
            run_case(c, w, lang, theme)
    finally:
        c.close()
    failed = [r for r in results if not r[0]]
    print(f'\n{len(results) - len(failed)}/{len(results)} checks passed')
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
