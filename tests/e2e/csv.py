# -*- coding: utf-8 -*-
"""csv.py — Phase 4c: the three CSV downloads (measurement, results, comparison).
No internet: sample answers (ortak.MOCK) and a local web server. Run: python tests/e2e/csv.py

The download is caught in the page: URL.createObjectURL is wrapped to read the Blob's text,
and the <a download> click is recorded (Chrome itself is told not to save files).
"""
import json, re, time
import ortak
check = ortak.check
EXTRA = r"""
(() => {
  window.__api = 0; window.__errs = []; window.__files = []; const texts = {};
  addEventListener('error', (e) => __errs.push(String(e.message)));
  addEventListener('unhandledrejection', (e) => __errs.push(String(e.reason)));
  const inner = window.fetch;
  window.fetch = (url, opts) => { const u = new URL(url, location.href); if (u.origin !== location.origin) __api++;
    if (opts && opts.cache === 'no-store') return new Promise((ok) => setTimeout(ok, 30)).then(() => inner(url, opts));   // the measurement: quick
    return inner(url, opts); };
  const make = URL.createObjectURL;
  URL.createObjectURL = (b) => { const u = make(b); texts[u] = b.arrayBuffer().then((buf) => { const x = new Uint8Array(buf);   // Blob.text() would drop the BOM
    return { bom: x[0] === 0xEF && x[1] === 0xBB && x[2] === 0xBF, text: new TextDecoder('utf-8', { ignoreBOM: true }).decode(x) }; }); return u; };
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.download) { const f = { name: this.download, type: '' }; __files.push(f); texts[this.href].then((t) => { f.text = t.text; f.bom = t.bom; }); }
    return click.call(this);
  };
})();
"""
srv, port = ortak.serve()
BASE = f'http://127.0.0.1:{port}/index.html'
c = ortak.Chrome(); J = c.js
done = lambda: ortak.done(c)
wait = lambda cond, n=80: ortak.wait(c, cond, n)
NAME = re.compile(r'^searchlens-(measure|results|compare)-[a-z0-9-]{1,40}-\d{4}-\d{2}-\d{2}-\d{4}\.csv$')
def search(q):
    J(f"document.getElementById('q').value = {json.dumps(q)}; document.getElementById('searchForm').requestSubmit()"); time.sleep(0.3); done(); time.sleep(0.3)
def details():
    J("document.getElementById('insToggle').getAttribute('aria-expanded') === 'false' && document.getElementById('insToggle').click()"); time.sleep(0.2)
def grab(js_click):
    """Clicks, waits for the file; → (name, lines without the BOM, raw text, API requests made)"""
    n0, a0 = J("__files.length"), J("__api")
    J(js_click)
    wait(f"__files.length > {n0} && typeof __files[{n0}].text === 'string'")
    f = J(f"__files[{n0}]")
    return f['name'], f['text'].lstrip('\ufeff').split('\r\n'), f['text'], J("__api") - a0
state = lambda: J("JSON.stringify({ list: document.getElementById('results').innerHTML, href: location.href, judge: localStorage.getItem('al.judgments') })")
log_has = lambda name, n: J(f"document.getElementById('log').textContent.includes({json.dumps(f'CSV indirildi: {name} ({n} satır)')})")
try:
    c.call('Page.enable'); c.call('Page.addScriptToEvaluateOnNewDocument', source=ortak.MOCK + EXTRA)
    c.call('Browser.setDownloadBehavior', behavior='deny')
    c.call('Emulation.setDeviceMetricsOverride', width=1280, height=900, deviceScaleFactor=1, mobile=False)
    c.call('Page.navigate', url=BASE + '#lang=tr&theme=light'); wait("!!window.CSV && document.readyState === 'complete'")

    print('\n1. Results CSV (with a filter on the screen)')
    search('Turing machine')
    n_all = J("document.querySelectorAll('#results > li.result').length")
    liked = J("(() => { const li = document.querySelectorAll('#results > li.result')[1]; li.querySelector('.jbtn.up').click(); return li.querySelector('.r-title').href; })()")
    J("document.querySelectorAll('#filterChips .tab')[1].click()"); time.sleep(0.3)
    n_shown = J("document.querySelectorAll('#results > li.result').length")
    check(f'a source filter is on ({n_shown} of {n_all} shown)', 0 < n_shown < n_all)
    details()
    check('"Sonuçları CSV indir" next to the other links in Details', J("document.querySelector('#insBody .ins-links [data-csv-results]').textContent") == 'Sonuçları CSV indir')
    before = state()
    name, lines, raw, api = grab("document.querySelector('#insBody [data-csv-results]').click()")
    print('      ', name, '|', lines[0], '|', lines[1][:90])
    check(f'file name {name}', NAME.match(name) and name.startswith('searchlens-results-turing-machine-'), name)
    check('BOM (bytes EF BB BF) at the start, lines end with \\r\\n', J("__files[__files.length - 1].bom") and raw.startswith('\ufeff') and raw.endswith('\r\n') and '\n' not in raw.replace('\r\n', ''))
    check('header rank;title;url;source;score;method;classic;bm25;alsoIn;judgment', lines[0] == 'rank;title;url;source;score;method;classic;bm25;alsoIn;judgment', lines[0])
    rows = [l.split(';') for l in lines[1:] if l]
    check(f'ALL {n_all} unique results, not the {n_shown} filtered ones', len(rows) == n_all, len(rows))
    check('ranks 1…n, scores high → low', [int(r[0]) for r in rows] == list(range(1, n_all + 1)) and all(int(rows[i - 1][4]) >= int(rows[i][4]) for i in range(1, len(rows))))
    lr = [r for r in rows if r[2] == liked]
    check('the 👍 result has judgment 1, the others are empty', len(lr) == 1 and lr[0][9] == '1' and sum(1 for r in rows if r[9]) == 1, (lr, liked))
    check('no request, results / address / 👍 unchanged', api == 0 and state() == before)
    check('log: "CSV indirildi: … (n satır)"', log_has(name, n_all + 1))

    print('\n2. Measurement CSV')
    J("document.getElementById('openDrawer').click()"); time.sleep(0.4); J("document.getElementById('t-sources').click()"); time.sleep(0.2)
    check('no measurement yet → no "CSV indir" button', not J("!!document.getElementById('measureCsv')"))
    J("document.getElementById('measureBtn').click()")
    wait("document.getElementById('measureStop').hidden && !!document.getElementById('measureCsv')", 300)
    check('after the measurement: "CSV indir" under the table', J("document.getElementById('measureCsv').textContent") == 'CSV indir')
    before = state()
    name, lines, raw, api = grab("document.getElementById('measureCsv').click()")
    print('      ', name, '|', ' / '.join(lines[:7]))
    check(f'file name {name}', NAME.match(name) and name.startswith('searchlens-measure-turing-machine-'), name)
    check('query;… lang;tr scoring;classic startedAt;… then an empty line', lines[0] == 'query;Turing machine' and lines[1] == 'lang;tr' and lines[2] == 'scoring;classic' and lines[3].startswith('startedAt;20') and lines[4] == '', lines[:5])
    check('raw header round;source;ms;status;count', lines[5] == 'round;source;ms;status;count')
    rawrows = lines[6:46]
    check('40 raw rows (5 rounds × 8 sources), ms with a decimal comma', len(rawrows) == 40 and all(re.match(r'^[1-5];[^;]+;\d+(,\d)?;ok;\d+$', r) for r in rawrows) and any(',' in r.split(';')[2] for r in rawrows), rawrows[:3])
    check('empty line, summary header, 8 source rows', lines[46] == '' and lines[47] == 'source;mean;sd;median;min;max;ok;total;limit;errors' and len([l for l in lines[48:] if l]) == 8, lines[46:49])
    NUM = re.compile(r'^(-?\d+(,\d+)?)?$')   # TR numbers: decimal comma, no point, no thousands separator
    nums = [r.split(';')[2] for r in rawrows] + [v for l in lines[48:] if l for v in l.split(';')[1:]]
    check('number columns (raw ms, summary): no thousands separator', all(NUM.match(v) for v in nums), [v for v in nums if not NUM.match(v)][:5])
    check('no request, nothing changed; log line', api == 0 and state() == before and log_has(name, 4 + 1 + 40 + 1 + 8))

    print('\n3. Comparison CSV')
    J("document.getElementById('closeDrawer').click()"); time.sleep(0.3)
    search('kedi'); details()
    J("document.querySelector('#insBody [data-compare-link]').click()"); time.sleep(0.7)
    check('"CSV indir" in the comparison', J("document.getElementById('cmpCsv').textContent") == 'CSV indir')
    before = state()
    name, lines, raw, api = grab("document.getElementById('cmpCsv').click()")
    print('      ', name, '|', ' / '.join(lines[:4]))
    check(f'file name {name}', NAME.match(name) and name.startswith('searchlens-compare-turing-machine-kedi-'), name)
    check('metric;A;B, query, time, then the 8 summary rows as numbers', lines[0] == 'metric;A;B' and lines[1] == 'query;Turing machine;kedi'
          and [l.split(';')[0] for l in lines[3:11]] == ['total', 'unique', 'relevant', 'estPrecision', 'realPrecision', 'ms', 'scoring', 'lang']
          and re.match(r'^unique;\d+;\d+$', lines[4]) and re.match(r'^estPrecision;0(,\d+)?;0(,\d+)?$', lines[6]), lines[:11])
    i = lines.index('source;A;B')
    check('per source: 8 rows after an empty line', lines[i - 1] == '' and len([l for l in lines[i + 1:lines.index('', i)]]) == 8)
    j = lines.index('title;url;rankA;rankB')
    shared = lines[j + 1:lines.index('', j)]
    check(f'shared results ({len(shared)}) after an empty line, last row jaccard', lines[j - 1] == '' and len(shared) == J("document.querySelectorAll('#compareView .cmp-common li').length")
          and [l for l in lines if l][-1].startswith('jaccard;'), [l for l in lines if l][-1])
    check('no request, nothing changed', api == 0 and state() == before)

    print('\n4. English: "," and a decimal point')
    J("document.querySelector('[data-set-lang=\"en\"]').click()"); time.sleep(0.3)
    check('EN button "Download CSV"', J("document.getElementById('cmpCsv').textContent") == 'Download CSV')
    J("document.getElementById('t-sources').click()"); time.sleep(0.2)
    name, lines, raw, api = grab("document.getElementById('measureCsv').click()")
    check('EN: query,… / round,source,ms,status,count, ms with a point', lines[0] == 'query,Turing machine' and lines[5] == 'round,source,ms,status,count'
          and all(re.match(r'^[1-5],[^,]+,\d+(\.\d)?,ok,\d+$', r) for r in lines[6:46]), lines[5:8])
    check('EN log line', J(f"document.getElementById('log').textContent.includes({json.dumps('CSV downloaded: ' + name + ' (54 rows)')})"))
    check('no page errors', J("JSON.stringify(__errs)") == '[]', J("JSON.stringify(__errs)"))
finally:
    c.close(); srv.terminate()
ortak.finish()
