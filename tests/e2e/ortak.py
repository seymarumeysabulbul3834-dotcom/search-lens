# -*- coding: utf-8 -*-
"""
ortak.py — shared helpers for the end-to-end tests in tests/e2e/
================================================================
Every e2e test opens the real page in headless Chrome (DevTools protocol)
and drives it like a user. None of them goes to the internet: the 8 sources
(and the Wikidata / Wikipedia extra requests) get fixed sample answers from
MOCK, and the site itself is served by a local Python web server.

What is here:
  Chrome, MOCK, PAGE, free_port   from tests/dokunma-testi.py (one copy only);
                                   Chrome here reaches no host but 127.0.0.1 / localhost
  MOCK_API                         MOCK for pages served over http: only the
                                   APIs are answered, the site's own files
                                   (manifest, sw.js…) and localStorage are left alone
  serve(folder)                    local web server → (process, port)
  check(name, cond, detail)        one check: prints OK / FAIL
  wait(c, cond) / done(c, cond)    wait for a JS condition / for the search to end
  finish()                         prints "N/M checks passed", exit code 0 = all passed

Run one test:   python tests/e2e/onizleme.py
Run them all:   python tests/hepsini-calistir.py
"""
import importlib.util, pathlib, socket, subprocess, sys, time, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
REPO = HERE.parent.parent

_spec = importlib.util.spec_from_file_location('dokunma_testi', REPO / 'tests' / 'dokunma-testi.py')
_dt = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_dt)
Chrome, MOCK, PAGE, free_port = _dt.Chrome, _dt.MOCK, _dt.PAGE, _dt.free_port
# No internet: Chrome finds no host except the local server (a request that escaped the sample
# answers would fail and the test would show it).
_dt.CHROME_FLAGS.append('--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1')

# The same sample answers, but only for the APIs (other hosts): a page served from
# 127.0.0.1 / localhost still loads its own files, and the saved settings stay.
_CLEAR = "try { localStorage.clear(); localStorage.setItem('al.lang', P.get('lang') || 'en'); localStorage.setItem('al.theme', P.get('theme') || 'light'); } catch (e) {}"
_FETCH = "window.fetch = (url, opts) => new Promise((resolve, reject) => {"
assert MOCK.count(_CLEAR) == 1 and MOCK.count(_FETCH) == 1, 'MOCK in dokunma-testi.py changed: update ortak.py'
MOCK_API = MOCK.replace(_CLEAR, '').replace(_FETCH, "const own = window.fetch;\n  window.fetch = (url, opts) => new URL(url, location.href).origin === location.origin ? own(url, opts) : new Promise((resolve, reject) => {")


def serve(folder=REPO):
    """Serve a folder over http on 127.0.0.1 (like GitHub Pages). Returns (process, port)."""
    port = free_port()
    p = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1', '--directory', str(folder)],
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(100):
        try:
            urllib.request.urlopen(f'http://127.0.0.1:{port}/', timeout=1)
            break
        except Exception:
            time.sleep(0.1)
    return p, port


_res = []


def check(name, cond, detail=''):
    _res.append(bool(cond))
    print(('  OK   ' if cond else '  FAIL ') + name + ('' if cond else '  -> ' + str(detail)[:400]), flush=True)


def wait(c, cond, n=80, step=0.1):
    """Wait until the JS condition is true (at most n × step seconds)."""
    for _ in range(n):
        if c.js(cond):
            return True
        time.sleep(step)
    return False


def done(c, cond='true', n=80):
    """Wait until the search has ended (and the extra condition is true)."""
    return wait(c, f"!!document.querySelector('#sysStatus.done') && ({cond})", n)


def finish():
    print(f'\n{sum(_res)}/{len(_res)} checks passed', flush=True)
    sys.exit(0 if _res and all(_res) else 1)
