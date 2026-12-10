# -*- coding: utf-8 -*-
"""
hepsini-calistir.py — runs every SearchLens test, one after another, and prints one summary
===========================================================================================
  1. Unit tests      tests/index.html in headless Chrome (reads the green / red box)
  2. Touch test      tests/dokunma-testi.py
  3. Layout test     tests/duzen-testi.py (the longest: about 8 minutes)
  4. End-to-end      every tests/e2e/*.py (except ortak.py, the shared helpers)

No internet is needed: every test uses sample answers.

Run (Windows, Python 3, Google Chrome installed):
    python tests/hepsini-calistir.py            all tests
    python tests/hepsini-calistir.py --hizli    without the layout test
Exit code 0 = everything passed. Another Chrome path: set the CHROME variable.
"""
import os, pathlib, re, shutil, subprocess, sys, tempfile, time

TESTS = pathlib.Path(__file__).resolve().parent
CHROME = os.environ.get('CHROME', r'C:\Program Files\Google\Chrome\Application\chrome.exe')
PY = [sys.executable, '-u', '-B']
ENV = dict(os.environ, PYTHONIOENCODING='utf-8')


def unit():
    prof = tempfile.mkdtemp(prefix='searchlens-unit-')
    try:
        out = subprocess.run([CHROME, '--headless=new', '--disable-gpu', f'--user-data-dir={prof}', '--virtual-time-budget=5000',
                              '--dump-dom', (TESTS / 'index.html').as_uri()], capture_output=True, timeout=180)
    finally:
        shutil.rmtree(prof, ignore_errors=True)
    html = out.stdout.decode('utf-8', 'replace')
    m = re.search(r'data-result="(\w+)" data-pass="(\d+)" data-fail="(\d+)"', html)
    if not m:
        return False, 'the test page did not finish', []
    ok, n, bad = int(m.group(2)), int(m.group(2)) + int(m.group(3)), int(m.group(3))
    fails = [re.sub(r'<[^>]+>', ' ', x).strip() for x in re.findall(r'<li class="bad">(.*?)</li>', html, re.S)]
    return bad == 0 and m.group(1) == 'pass', f'{ok}/{n} tests', fails


def script(path, *args):
    out = subprocess.run(PY + [str(path), *args], capture_output=True, env=ENV, timeout=1800, cwd=TESTS.parent)
    text = out.stdout.decode('utf-8', 'replace') + out.stderr.decode('utf-8', 'replace')
    last = [l.strip() for l in text.splitlines() if re.search(r'\d+/\d+ (checks|screens) passed', l)]
    fails = [l.strip() for l in text.splitlines() if 'FAIL' in l or 'Traceback' in l or 'Error' in l][:15]
    summary = last[-1].split(' · ')[0].replace(' passed', '') if last else 'no summary line'
    return out.returncode == 0 and bool(last), summary, fails


def main():
    quick = '--hizli' in sys.argv
    jobs = [('Birim testleri (tests/index.html)', unit),
            ('Dokunma testi', lambda: script(TESTS / 'dokunma-testi.py'))]
    if not quick:
        jobs.append(('Düzen testi', lambda: script(TESTS / 'duzen-testi.py')))
    for f in sorted((TESTS / 'e2e').glob('*.py')):
        if f.name != 'ortak.py':
            jobs.append((f'e2e/{f.name}', lambda f=f: script(f)))

    rows, t_all = [], time.time()
    for name, job in jobs:
        print(f'… {name}', flush=True)
        t0 = time.time()
        try:
            ok, summary, fails = job()
        except Exception as e:  # a test that hangs or cannot start counts as failed
            ok, summary, fails = False, type(e).__name__, [str(e)[:200]]
        rows.append((ok, name, summary, time.time() - t0))
        print(f'  {"OK  " if ok else "FAIL"} {summary}  ({time.time() - t0:.0f} s)', flush=True)
        for l in (fails if not ok else [])[:15]:
            print('       ' + l, flush=True)

    w = max(len(r[1]) for r in rows)
    print('\nÖzet')
    print('-' * (w + 34))
    for ok, name, summary, t in rows:
        print(f'{"OK  " if ok else "FAIL"}  {name.ljust(w)}  {summary.ljust(16)} {t:5.0f} s')
    print('-' * (w + 34))
    good = sum(r[0] for r in rows)
    print(f'{good}/{len(rows)} test dosyası geçti · {(time.time() - t_all) / 60:.1f} dakika'
          + ('' if not quick else ' · düzen testi atlandı (--hizli)'))
    sys.exit(0 if good == len(rows) else 1)


if __name__ == '__main__':
    main()
