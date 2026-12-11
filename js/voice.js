/* =========================================================================
   voice.js — Voice search (Phase 7a)
   -------------------------------------------------------------------------
   - Uses the browser's own speech recognition (window.SpeechRecognition or
     window.webkitSpeechRecognition). No library, no key, no server of ours.
     In Chrome the sound is sent to Google for recognition; the page says so.
   - Without that support the 🎤 button is not shown at all (app.js).
   - The language follows the interface: TR → 'tr-TR', EN → 'en-US'.
   - While speaking, the words are written into the search box (interim
     results); when the result is final, app.js starts the search.
   - Stops by tapping 🎤 again, by Esc, or by itself after 8 s of silence.

   langFor, errorKey, ctorOf, isSupported and transcriptOf are pure, so
   tests/index.html can check them. listen() drives one recognition session;
   the e2e test gives it a fake SpeechRecognition.
   ========================================================================= */
(function (global) {
  'use strict';

  const SILENCE_MS = 8000;
  const LANGS = { tr: 'tr-TR', en: 'en-US' };

  /** Interface language ('tr' / 'en') → recognition language. */
  function langFor(uiLang) {
    return LANGS[String(uiLang || '').slice(0, 2).toLowerCase()] || 'en-US';
  }

  // Error code of the browser → text key in js/lang/*.js
  const ERRORS = {
    'not-allowed': 'voice.err.denied',
    'service-not-allowed': 'voice.err.denied',
    'no-speech': 'voice.err.noSpeech',
    'network': 'voice.err.network',
    'audio-capture': 'voice.err.noMic',
  };
  function errorKey(code) { return ERRORS[code] || 'voice.err.other'; }

  /** The recognition constructor of a window, or null. */
  function ctorOf(win) {
    if (!win) return null;
    const C = win.SpeechRecognition || win.webkitSpeechRecognition;
    return typeof C === 'function' ? C : null;
  }
  function isSupported(win) { return !!ctorOf(win); }

  /** Event results → { text, final }. Joins every result; final when the last one is final. */
  function transcriptOf(results) {
    const list = Array.from(results || []);
    const text = list.map((r) => (r && r[0] && r[0].transcript) || '').join('').replace(/\s+/g, ' ').trim();
    const last = list[list.length - 1];
    return { text, final: !!(last && last.isFinal) };
  }

  /**
   * Starts one listening session. Returns { stop(), active() } or null.
   * opts: win, lang, silenceMs,
   *       onState(listening), onInterim(text), onFinal(text), onError(code), onEnd(text)
   */
  function listen(opts) {
    const o = opts || {};
    const C = ctorOf(o.win || global);
    if (!C) return null;
    const call = (name, ...a) => { try { if (typeof o[name] === 'function') o[name](...a); } catch (e) { /* the page must not freeze */ } };
    let rec, on = true, heard = '', finalSent = false, errored = false, timer = 0;
    const silence = o.silenceMs || api.SILENCE_MS;   // (the e2e test makes it shorter)

    function finish() {
      if (!on) return;
      on = false;
      clearTimeout(timer);
      call('onState', false);
      call('onEnd', heard, finalSent);
    }
    function fail(code) {
      if (errored || !on) return;
      errored = true;
      call('onError', code);
    }
    function arm() {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!on) return;
        // Nothing said for 8 s: stop. With some words already heard, stop() lets the browser finish them.
        if (heard) { try { rec.stop(); } catch (e) { finish(); } }
        else { fail('no-speech'); try { rec.abort(); } catch (e) { /* ignore */ } finish(); }
      }, silence);
    }

    try {
      rec = new C();
      rec.lang = o.lang || 'en-US';
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;
      rec.onresult = (e) => {
        if (!on) return;
        const r = transcriptOf(e && e.results);
        if (r.text) heard = r.text;
        arm();
        if (r.final && r.text && !finalSent) {
          finalSent = true;
          call('onFinal', r.text);
          try { rec.stop(); } catch (err) { /* ignore */ }
          finish();
        } else if (r.text) {
          call('onInterim', r.text);
        }
      };
      rec.onerror = (e) => {
        const code = (e && e.error) || 'other';
        if (code === 'aborted') return; // our own stop
        fail(code);
        finish();
      };
      rec.onend = () => finish();
      rec.start();
    } catch (e) {
      fail('other');
      finish();
      return { stop() {}, active: () => false };
    }
    if (on) { call('onState', true); arm(); }

    return {
      stop() {
        if (!on) return;
        try { rec.abort(); } catch (e) { /* ignore */ }
        finish();
      },
      active: () => on,
    };
  }

  const api = { langFor, errorKey, ctorOf, isSupported, transcriptOf, listen, SILENCE_MS };
  global.Voice = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
