# -*- coding: utf-8 -*-
"""sesli-okuma.py — Phase 7b: reading a result aloud with the browser's speech synthesis.
No speakers and no internet: a fake speechSynthesis (it records what would be read)
and sample answers (ortak.MOCK_API).
Run: python tests/e2e/sesli-okuma.py
"""
import json, time
import ortak
check = ortak.check
FAKE = r"""
(() => {
  window.__errs = []; window.__said = []; window.__cancels = 0; window.__queue = [];
  addEventListener('error', (e) => { if (e.message) __errs.push(String(e.message)); });
  addEventListener('unhandledrejection', (e) => __errs.push(String(e.reason)));
  // (the cache keeps answers between page loads, so this is set up before anything else)
  // A GitHub description with Turkish letters, HTML and "…" (the other answers stay as they are)
  const inner = window.fetch;
  window.fetch = (url, opts) => {
    const u = new URL(url, location.href);
    if (u.hostname !== 'api.github.com') return inner(url, opts);
    return inner(url, opts).then((r) => r.json()).then((d) => {
      (d.items || []).forEach((it) => { it.description = 'Türkçe <b>açıklama</b> … ve fazlası...'; });
      return new Response(JSON.stringify(d), { status: 200, headers: { 'content-type': 'application/json' } });
    });
  };
  // Chrome has its own speechSynthesis: it is removed, or replaced by the fake one
  if (location.hash === '#nosynth') { Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true }); return; }
  window.__voices = [{ name: 'Yelda', lang: 'tr-TR' }, { name: 'Samantha', lang: 'en-US' }];
  window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
    speak(u) { __said.push({ text: u.text, lang: u.lang, voice: u.voice ? u.voice.name : null }); __queue.push(u); },
    cancel() { __cancels++; const q = __queue; __queue = []; q.forEach((u) => u.onerror && u.onerror({ error: 'interrupted' })); },
    getVoices() { return __voices; },
  } });
  window.__finish = () => { const q = __queue; __queue = []; q.forEach((u) => u.onend && u.onend()); };
})();
"""
srv, port = ortak.serve()
BASE = f'http://127.0.0.1:{port}/index.html'
c = ortak.Chrome(); J = c.js
done = lambda: ortak.done(c)
wait = lambda cond, n=80: ortak.wait(c, cond, n)
said = lambda: json.loads(J("JSON.stringify(__said)"))
cancels = lambda: J("__cancels")
logtxt = lambda: J("document.getElementById('log').textContent")
SEL = lambda src, n=0: f"[...document.querySelectorAll('#results > li.result')].filter(li => li.querySelector('.r-src') && li.querySelector('.r-src').textContent.includes({json.dumps(src)}))[{n}]"
def btn(src, n=0): return f"{SEL(src, n)}.querySelector('.say-btn')"
def state(src, n=0): return J(f"(() => {{ const b = {btn(src, n)}; return b.getAttribute('aria-pressed') + '|' + b.textContent.trim(); }})()")
pressed_all = lambda: J("document.querySelectorAll('#results .say-btn[aria-pressed=\"true\"]').length")
def search(q):
    J(f"document.getElementById('q').value = {json.dumps(q)}; document.getElementById('searchForm').requestSubmit()"); time.sleep(0.3); done(); time.sleep(0.3)
def load(lang, hash=''):
    c.call('Page.navigate', url=BASE + hash); wait("document.readyState === 'complete' && !!window.Speak")
    J(f"document.querySelector('[data-set-lang=\"{lang}\"]').click()"); time.sleep(0.2)
try:
    c.call('Page.enable'); c.call('Page.addScriptToEvaluateOnNewDocument', source=ortak.MOCK_API + FAKE)
    c.call('Emulation.setDeviceMetricsOverride', width=1440, height=900, deviceScaleFactor=1, mobile=False)

    print('\n1. No speech synthesis → no 🔊 button')
    load('tr', '#nosynth'); search('Turing machine')
    check('results are there, but no "Oku" button on any card', J("document.querySelectorAll('#results > li.result').length") > 0 and J("document.querySelectorAll('.say-btn').length") == 0)

    print('\n2. TR: Oku → speak with the language of the text')
    load('tr'); search('Turing machine')
    n = J("document.querySelectorAll('#results > li.result').length")
    check('every card has a 🔊 "Oku" button (also on a wide screen, where "Önizle" is hidden)', n > 0 and J("document.querySelectorAll('#results > li.result .say-btn').length") == n
          and state('Wikipedia (TR)') == 'false|Oku' and J(f"getComputedStyle({btn('Wikipedia (TR)')}).display") != 'none', state('Wikipedia (TR)'))
    title = J(f"{SEL('Wikipedia (TR)')}.querySelector('.r-title').textContent")
    snip = J(f"{SEL('Wikipedia (TR)')}.querySelector('.r-snippet').textContent")
    J(f"{btn('Wikipedia (TR)')}.click()"); time.sleep(0.1)
    s = said()
    check('Wikipedia (TR) → speak(lang tr-TR, Turkish voice), title + description', len(s) == 1 and s[0]['lang'] == 'tr-TR' and s[0]['voice'] == 'Yelda' and s[0]['text'] == f'{title}. {snip}', s)
    check('while reading: "Durdur", aria-pressed=true; log "Sesli okuma başladı (tr-TR)"', state('Wikipedia (TR)') == 'true|Durdur' and f'Sesli okuma başladı (tr-TR): “{title}”' in logtxt())
    c0 = cancels(); J(f"{btn('Wikipedia (TR)')}.click()"); time.sleep(0.1)
    check('Durdur → cancel, back to "Oku"; log "Sesli okuma durduruldu"', cancels() > c0 and state('Wikipedia (TR)') == 'false|Oku' and 'Sesli okuma durduruldu' in logtxt())

    print('\n3. One reading at a time')
    J(f"{btn('Wikipedia (EN)')}.click()"); time.sleep(0.1)
    check('Wikipedia (EN) (English text) → en-US with the English voice', said()[-1]['lang'] == 'en-US' and said()[-1]['voice'] == 'Samantha', said()[-1])
    c0 = cancels(); J(f"{btn('GitHub')}.click()"); time.sleep(0.1)
    check('another card → the first stops (cancel), only the new one is "Durdur"', cancels() > c0 and state('Wikipedia (EN)') == 'false|Oku' and state('GitHub') == 'true|Durdur' and pressed_all() == 1)
    check('GitHub text with Turkish letters → tr-TR; HTML and "…" removed', said()[-1]['lang'] == 'tr-TR' and said()[-1]['text'].endswith('Türkçe açıklama ve fazlası') and '<' not in said()[-1]['text'] and '…' not in said()[-1]['text'], said()[-1])
    J("__finish()"); time.sleep(0.1)
    check('the end of the reading → back to "Oku"; log "Sesli okuma bitti"', state('GitHub') == 'false|Oku' and pressed_all() == 0 and 'Sesli okuma bitti' in logtxt())

    print('\n4. A new search, another tab, the home page stop it')
    J(f"{btn('GitHub')}.click()"); time.sleep(0.1); c0 = cancels()
    search('Alan Turing')
    check('new search → cancel, no "Durdur" left', cancels() > c0 and pressed_all() == 0)
    J(f"{btn('Wikipedia (TR)')}.click()"); time.sleep(0.1); c0 = cancels()
    J("document.getElementById('k-images').click()"); time.sleep(0.3)
    check('Görseller tab → cancel', cancels() > c0)
    J("document.getElementById('k-all').click()"); time.sleep(0.3)
    check('back on Tümü: nothing is "Durdur"', pressed_all() == 0)
    J(f"{btn('Wikipedia (TR)')}.click()"); time.sleep(0.1); c0 = cancels()
    J("document.querySelector('[data-set-lang=\"en\"]').click()"); time.sleep(0.3)
    check('language change while reading: the button says "Stop" (reading goes on)', state('Wikipedia (TR)') == 'true|Stop' and cancels() == c0)
    J("document.querySelector('.brand').click()"); time.sleep(0.3)
    check('home page → cancel', cancels() > c0)

    print('\n5. EN, no matching voice')
    J("__voices = []"); search('Turing machine')
    check('EN: "Read" with the title "Read this result aloud"', state('Wikipedia (EN)') == 'false|Read' and J(f"{btn('Wikipedia (EN)')}.title") == 'Read this result aloud')
    J(f"{btn('Wikipedia (EN)')}.click()"); time.sleep(0.1)
    check('no voice for the language → default voice (no voice set), no error', said()[-1]['voice'] is None and said()[-1]['lang'] == 'en-US' and state('Wikipedia (EN)') == 'true|Stop')
    J(f"{btn('Wikipedia (TR)')}.click()"); time.sleep(0.1)
    check('EN interface, Wikipedia (TR) card → still tr-TR (the text decides)', said()[-1]['lang'] == 'tr-TR' and 'Reading aloud started (tr-TR)' in logtxt())
    J("__finish()"); time.sleep(0.1)
    check('"Reading aloud finished"; no page errors', 'Reading aloud finished' in logtxt() and J("JSON.stringify(__errs)") == '[]', J("JSON.stringify(__errs)"))
finally:
    c.close(); srv.terminate()
ortak.finish()
