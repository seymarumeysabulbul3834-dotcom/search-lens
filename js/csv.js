/* =========================================================================
   csv.js — CSV files for the measurement, the results and the comparison (Phase 4c)
   -------------------------------------------------------------------------
   Pure functions (no page): app.js turns the text into a file (Blob + <a download>).

   The format follows the interface language, so that Excel opens it in columns:
     Turkish : separator ";"  decimal comma  (0,5)
     English : separator ","  decimal point  (0.5)
   No thousands separator ever (1234,5 — never 1.234,5). Lines end with \r\n and the
   file starts with a UTF-8 BOM (﻿), so Excel shows ç ğ ı ö ş ü correctly.

   Cells:
     - numbers stay numbers (−12 is written as -12)
     - text that starts with = + - @ (or a tab / carriage return) gets a ' in front,
       so a spreadsheet does not run it as a formula ("=1+1" → "'=1+1")
     - a cell with the separator, " or a line break is put in "…" (" → "")
   ========================================================================= */

(function (global) {
  'use strict';

  const FORMAT = { tr: { sep: ';', dec: ',' }, en: { sep: ',', dec: '.' } };
  const fmt = (lang) => FORMAT[lang] || FORMAT.en;

  /** A number in the language's form, without thousands separators; digits = fixed decimals (optional) */
  function number(v, lang, digits) {
    if (typeof v !== 'number' || !isFinite(v)) return '';
    let s = digits == null ? String(v) : v.toFixed(digits);
    if (/e/i.test(s)) s = v.toFixed(10).replace(/0+$/, '').replace(/\.$/, '');   // no 1e-7
    if (s === '-0') s = '0';
    return s.replace('.', fmt(lang).dec);
  }

  /** One cell: a number, or text made safe (formula guard) and quoted when needed */
  function cell(v, lang) {
    if (v == null) return '';
    if (typeof v === 'number') return number(v, lang);
    let s = String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    if (s.includes(fmt(lang).sep) || /["\r\n]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  const row = (cells, lang) => (cells || []).map((c) => cell(c, lang)).join(fmt(lang).sep);

  /** Rows (arrays of cells; [] = an empty line) → the file's text: BOM + lines ending with \r\n */
  function build(rows, lang) {
    return '﻿' + (rows || []).map((r) => row(r, lang)).join('\r\n') + '\r\n';
  }

  /** "Turing makinesi şğü" → "turing-makinesi-sgu": a-z 0-9 and -, at most 40 characters */
  function slug(text) {
    const s = String(text || '')
      .replace(/İ/g, 'i').replace(/I/g, 'i').replace(/ı/g, 'i')
      .toLowerCase()
      .replace(/[çğöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ö: 'o', ş: 's', ü: 'u' }[c]))
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
      .slice(0, 40).replace(/-+$/, '');
    return s || 'query';
  }

  const pad = (n) => String(n).padStart(2, '0');
  /** searchlens-<kind>-<slug>-<YYYY-MM-DD-HHMM>.csv (local time) */
  function fileName(kind, query, date = new Date()) {
    const d = date;
    return `searchlens-${kind}-${slug(query)}-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.csv`;
  }

  const r1 = (v) => (typeof v === 'number' && isFinite(v) ? Math.round(v * 10) / 10 : null);
  const r4 = (v) => (typeof v === 'number' && isFinite(v) ? Math.round(v * 10000) / 10000 : null);

  /**
   * a) Measurement: key / value lines, the raw requests, then the summary per source.
   * data: the saved measurement { query, lang, scoring, startedAt, rounds }; summary: Measure.summarize(rounds);
   * name(id): the source's name
   */
  function measureRows(data, summary, name) {
    const out = [['query', data.query], ['lang', data.lang], ['scoring', data.scoring], ['startedAt', data.startedAt], []];
    out.push(['round', 'source', 'ms', 'status', 'count']);
    (data.rounds || []).forEach((r) => out.push([r.round, name(r.source), r1(r.ms), r.status, r.count]));
    out.push([]);
    out.push(['source', 'mean', 'sd', 'median', 'min', 'max', 'ok', 'total', 'limit', 'errors']);
    (summary.rows || []).forEach((r) => out.push([name(r.id), r1(r.stats.mean), r1(r.stats.sd), r1(r.stats.median), r1(r.stats.min), r1(r.stats.max), r.ok, r.total, r.limit, r.errors]));
    return out;
  }

  /**
   * b) Results: every unique result in score order (whatever the filter on the screen).
   * list: [{ title, url, source, score, method, classic, bm25, alsoIn: [names], judgment: 1 | -1 | 0 }]
   */
  function resultRows(list) {
    const out = [['rank', 'title', 'url', 'source', 'score', 'method', 'classic', 'bm25', 'alsoIn', 'judgment']];
    (list || []).forEach((x, i) => out.push([i + 1, x.title, x.url, x.source, x.score, x.method, x.classic, x.bm25,
      (x.alsoIn || []).join('|'), x.judgment === 1 ? 1 : x.judgment === -1 ? -1 : null]));
    return out;
  }

  /**
   * c) Comparison: the summary rows (numbers as numbers), results per source, the shared
   * results and, last, the Jaccard similarity. A, B: saved records; o: Compare.overlap(…);
   * name(id): a source's name; ids: the order of the sources
   */
  function compareRows(A, B, o, name, ids) {
    const out = [['metric', 'A', 'B'], ['query', A.query, B.query], ['time', A.time, B.time],
      ['total', A.total, B.total], ['unique', A.unique, B.unique], ['relevant', A.relevant, B.relevant],
      ['estPrecision', r4(A.estPrecision), r4(B.estPrecision)], ['realPrecision', r4(A.realPrecision), r4(B.realPrecision)],
      ['ms', r1(A.ms), r1(B.ms)], ['scoring', A.scoring, B.scoring], ['lang', A.lang, B.lang], []];
    const count = (s, id) => { const p = (s.perSource || []).find((x) => x.id === id); return p && p.ok ? p.count : null; };
    out.push(['source', 'A', 'B']);
    (ids || []).filter((id) => (A.perSource || []).some((x) => x.id === id) || (B.perSource || []).some((x) => x.id === id))
      .forEach((id) => out.push([name(id), count(A, id), count(B, id)]));
    out.push([]);
    out.push(['title', 'url', 'rankA', 'rankB']);
    (o.common || []).forEach((c) => out.push([c.title, c.url, c.rankA, c.rankB]));
    out.push([]);
    out.push(['jaccard', r4(o.jaccard)]);
    return out;
  }

  /** Lines with something in them (the number written in the log) */
  const countRows = (rows) => (rows || []).filter((r) => r && r.length).length;

  global.CSV = { FORMAT, number, cell, row, build, slug, fileName, measureRows, resultRows, compareRows, countRows };
})(typeof window !== 'undefined' ? window : globalThis);
