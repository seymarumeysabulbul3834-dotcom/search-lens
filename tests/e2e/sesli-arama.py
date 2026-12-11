# -*- coding: utf-8 -*-
"""sesli-arama.py — Phase 7a: voice search with the browser's speech recognition.
No microphone and no internet: a fake SpeechRecognition (the test says what was "heard")
and sample answers (ortak.MOCK_API).
Run: python tests/e2e/sesli-arama.py
"""
import json, time
import ortak
check = ortak.check
FAKE = r"""
(() => {
  window.__errs = []; window.__recs = [];
  addEventListener('error', (e) => { if (e.message) __errs.push(String(e.message)); });
  addEventListener('unhandledrejection', (e) => __errs.push(String(e.reason)));
  // Chrome has its own (webkit)SpeechRecognition: it is removed, or replaced by the fake one
  if (location.hash === '#nospeech') { window.SpeechRecognition = undefined; window.webkitSpeechRecognition = undefined; return; }
  class FakeRec {
    constructor() { this.calls = []; __recs.push(this); }
    start() { this.calls.push('start'); }
    stop() { this.calls.push('stop'); setTimeout(() => this.onend && this.onend(), 10); }
    abort() { this.calls.push('abort'); setTimeout(() => { this.onerror && this.onerror({ error: 'aborted' }); this.onend && this.onend(); }, 10); }
  }
  window.SpeechRecognition = FakeRec; window.webkitSpeechRecognition = FakeRec;
  // The test "speaks": results like the browser's, the last one final or not
  window.__say = (parts, fin) => {
    const r = __recs[__recs.length - 1];
    const results = parts.map((p, i) => Object.assign([{ transcript: p }], { isFinal: i < parts.length - 1 || !!fin }));
    r.onresult({ results });
  };
  window.__fail = (code) => { const r = __recs[__recs.length - 1]; r.onerror({ error: code }); r.onend(); };
})();
"""
srv, port = ortak.serve()
BASE = f'http://127.0.0.1:{port}/index.html'
c = ortak.Chrome(); J = c.js
done = lambda: ortak.done(c)
wait = lambda cond, n=80: ortak.wait(c, cond, n)
rec = lambda: J("JSON.stringify(__recs.length ? (({ lang, interimResults, continuous, calls }) => ({ lang, interimResults, continuous, calls }))(__recs[__recs.length - 1]) : null)")
pressed = lambda: J("document.getElementById('micBtn').getAttribute('aria-pressed')")
bubble = lambda: J("document.getElementById('voiceStatus').hidden ? '' : document.getElementById('voiceMsg').textContent")
logtxt = lambda: J("document.getElementById('log').textContent")
def esc():
    for t in ('keyDown', 'keyUp'):
        c.call('Input.dispatchKeyEvent', type=t, key='Escape', code='Escape', windowsVirtualKeyCode=27)
def start():
    J("document.getElementById('micBtn').click()"); wait("document.getElementById('voiceMsg').textContent !== ''")
def load(lang='tr', hash=''):
    c.call('Page.navigate', url=BASE + hash); wait("!!window.Voice && document.readyState === 'complete'")
    J(f"document.querySelector('[data-set-lang=\"{lang}\"]').click()"); time.sleep(0.2)
try:
    c.call('Page.enable'); c.call('Page.addScriptToEvaluateOnNewDocument', source=ortak.MOCK_API + FAKE)
    c.call('Emulation.setDeviceMetricsOverride', width=1280, height=900, deviceScaleFactor=1, mobile=False)

    print('\n1. No speech recognition in the browser → no 🎤 button')
    load('tr', '#nospeech')
    check('no SpeechRecognition → #micBtn hidden, nothing else changes', J("document.getElementById('micBtn').hidden && getComputedStyle(document.getElementById('micBtn')).display === 'none'")
          and J("!window.SpeechRecognition && !window.webkitSpeechRecognition") and J("!document.getElementById('searchForm').classList.contains('has-mic')"))

    print('\n2. TR: the button, listening, interim text, final text → search')
    J("localStorage.clear()"); load('tr')
    check('🎤 visible, 44×44, aria-label "Sesli ara", aria-pressed=false', J("(() => { const b = document.getElementById('micBtn'), r = b.getBoundingClientRect(); return !b.hidden && r.width >= 44 && r.height >= 44 && b.getAttribute('aria-label') === 'Sesli ara'; })()") and pressed() == 'false')
    start()
    check('lang tr-TR, interimResults on, one phrase (continuous off)', json.loads(rec()) == {'lang': 'tr-TR', 'interimResults': True, 'continuous': False, 'calls': ['start']}, rec())
    check('listening: aria-pressed=true, "Dinleniyor…" in a live region (not colour alone)', pressed() == 'true' and bubble() == 'Dinleniyor…'
          and J("document.getElementById('voiceMsg').getAttribute('aria-live') === 'polite' && document.getElementById('voiceMsg').getAttribute('role') === 'status'"))
    check('first time: the note "Ses tanımayı tarayıcın yapar; Chrome\'da ses Google\'a gönderilir."', J("!document.getElementById('voiceNote').hidden && document.getElementById('voiceNote').textContent") == "Ses tanımayı tarayıcın yapar; Chrome'da ses Google'a gönderilir.")
    check('log: "Sesli arama başladı (tr-TR)"', 'Sesli arama başladı (tr-TR)' in logtxt())
    J("__say(['yapay'], false)"); time.sleep(0.1)
    check('interim result is written into the box, no search yet', J("document.getElementById('q').value") == 'yapay' and J("document.body.classList.contains('is-home')") and pressed() == 'true')
    J("__say(['yapay ', 'zek'], false)"); time.sleep(0.1)
    check('the box follows the words ("yapay zek")', J("document.getElementById('q').value") == 'yapay zek')
    J("__say(['yapay zeka'], true)"); done()
    check('final result → the search starts by itself (?q=yapay+zeka, results shown)', J("location.search") == '?q=yapay+zeka' and J("document.querySelectorAll('#results > li.result').length") > 0
          and J("document.getElementById('q').value") == 'yapay zeka', J("location.search"))
    check('after the final: not listening, bubble gone, log "Sesli arama bitti: “yapay zeka”"', pressed() == 'false' and bubble() == '' and 'Sesli arama bitti: “yapay zeka”' in logtxt())

    print('\n3. Stopping: tap again, Esc, 8 s of silence')
    start()
    check('second time: no note any more (shown once)', J("document.getElementById('voiceNote').hidden"))
    J("__say(['merhaba'], false)"); time.sleep(0.05)
    J("document.getElementById('micBtn').click()"); time.sleep(0.2)
    check('tap again → stops (abort), not listening, no new search, the words stay in the box', pressed() == 'false' and 'abort' in json.loads(rec())['calls'] and bubble() == ''
          and J("location.search") == '?q=yapay+zeka' and J("document.getElementById('q').value") == 'merhaba')
    start(); J("document.getElementById('q').focus()")
    esc(); time.sleep(0.2)
    check('Esc → stops; the box is not emptied by Esc', pressed() == 'false' and 'abort' in json.loads(rec())['calls'] and J("document.getElementById('q').value") == 'merhaba')
    J("Voice.SILENCE_MS = 400"); start(); time.sleep(0.8)
    check('silence (8 s; shortened to 0.4 s here) → stops by itself with "Ses duyulmadı"', pressed() == 'false' and bubble() == 'Ses duyulmadı' and 'abort' in json.loads(rec())['calls'], (pressed(), bubble()))
    start(); J("__say(['kedi'], false)"); time.sleep(0.8)
    check('silence after some words → stop() lets the browser finish (no error)', 'stop' in json.loads(rec())['calls'] and pressed() == 'false' and bubble() == '', (rec(), bubble()))
    J("Voice.SILENCE_MS = 8000")

    print('\n4. Errors: friendly messages, the page does not freeze')
    msgs = {'not-allowed': 'Mikrofon izni verilmedi', 'service-not-allowed': 'Mikrofon izni verilmedi', 'no-speech': 'Ses duyulmadı',
            'network': 'Ses tanıma için internet gerekli', 'audio-capture': 'Mikrofon bulunamadı', 'bad-grammar': 'Sesli arama şu an çalışmadı, tekrar deneyin'}
    for code, m in msgs.items():
        start(); J(f"__fail({json.dumps(code)})"); wait(f"document.getElementById('voiceMsg').textContent === {json.dumps(m)}", 20)
        check(f'{code} → "{m}"', bubble() == m and pressed() == 'false' and J("document.getElementById('voiceStatus').classList.contains('is-error')"), bubble())
    check('log: "Sesli arama hatası: Mikrofon izni verilmedi (not-allowed)"', 'Sesli arama hatası: Mikrofon izni verilmedi (not-allowed)' in logtxt())
    J("document.getElementById('voiceClose').click()"); time.sleep(0.1)
    check('✕ closes the message', bubble() == '')
    start(); J("__fail('network')"); time.sleep(0.1); J("document.getElementById('q').value = 'abc'; document.getElementById('q').dispatchEvent(new Event('input'))"); time.sleep(0.1)
    check('typing in the box hides an error message', bubble() == '')
    J("document.getElementById('q').value = 'turing'; document.getElementById('searchForm').requestSubmit()"); time.sleep(0.2); done()
    check('the page still searches normally after the errors', J("location.search") == '?q=turing' and J("document.querySelectorAll('#results > li.result').length") > 0)
    start(); J("document.getElementById('q').value = 'moon'; document.getElementById('searchForm').requestSubmit()"); time.sleep(0.2); done()
    check('a search typed while listening ends the listening', pressed() == 'false' and bubble() == '' and 'abort' in json.loads(rec())['calls'])

    print('\n5. EN')
    J("document.querySelector('[data-set-lang=\"en\"]').click()"); time.sleep(0.2)
    start()
    check('lang en-US; "Listening…"; aria-label "Search by voice"', json.loads(rec())['lang'] == 'en-US' and bubble() == 'Listening…' and J("document.getElementById('micBtn').getAttribute('aria-label')") == 'Search by voice')
    J("document.querySelector('[data-set-lang=\"tr\"]').click()"); time.sleep(0.2)
    check('language change while listening rewrites the message (Dinleniyor…)', bubble() == 'Dinleniyor…')
    J("document.querySelector('[data-set-lang=\"en\"]').click()"); time.sleep(0.2)
    J("__fail('not-allowed')"); time.sleep(0.1)
    check('EN error: "Microphone permission was not given"', bubble() == 'Microphone permission was not given')
    for code, m in {'no-speech': 'No speech was heard', 'network': 'Speech recognition needs an internet connection', 'audio-capture': 'No microphone was found'}.items():
        start(); J(f"__fail({json.dumps(code)})"); time.sleep(0.1)
        check(f'EN {code} → "{m}"', bubble() == m, bubble())
    start(); J("__say(['quantum computer'], true)"); done()
    check('EN final result searches "quantum computer"; log "Voice search finished: “quantum computer”"', J("location.search") == '?q=quantum+computer' and 'Voice search finished: “quantum computer”' in logtxt())
    check('home page via the logo ends listening', (start(), J("document.querySelector('.brand').click()"), time.sleep(0.2), pressed() == 'false' and bubble() == '')[-1])
    check('no page errors', J("JSON.stringify(__errs)") == '[]', J("JSON.stringify(__errs)"))
finally:
    c.close(); srv.terminate()
ortak.finish()
