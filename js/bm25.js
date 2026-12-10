/* =========================================================================
   bm25.js — BM25 scoring (an option; the default is the classic score)
   -------------------------------------------------------------------------
   BM25 is the scoring used by most search engines (Lucene, Elasticsearch).
   Here the "collection" is every result that came back in this search
   (title + snippet). For each query term it asks three questions:

     1) How often does the term appear in this result?   (tf, "frequency")
        More is better, but with diminishing returns: the 5th time adds far
        less than the 1st (saturation, k1 = 1.2).
     2) How rare is the term among this search's results? (idf, "rarity")
        A word that appears in almost every result says little; a rare one
        says a lot.
     3) How long is the text? (length normalisation, b = 0.75)
        One hit in a short title counts more than one hit in a long one.

   Two fields, BM25F style: a hit in the title weighs 3 times a hit in the
   snippet; each field is normalised by its own average length.

   Matching is the same as the classic score (js/ranking.js): lower case,
   Turkish letters folded, a word with a suffix counts 0.75 (kedi → kediler),
   a one-letter typo 0.5. So "frequency" can be a fraction.

   From raw BM25 to 0–100: a result whose (average-length) title contains
   every query term once gets 100. Each term's share of those 100 points is
   its rarity, so 50 means "the result carries at least half of what the
   query asks for". That keeps the "relevant ≥ 50" threshold meaningful.
   More than 100 is counted as 100.

   Pure functions: no page, no network. tests/index.html checks them.
   ========================================================================= */

(function (global) {
  'use strict';

  const K1 = 1.2;          // saturation: how fast extra repeats stop adding points
  const B = 0.75;          // length normalisation: 0 = none, 1 = full
  const W_TITLE = 3;       // weight of a hit in the title (BM25F)
  const W_SNIPPET = 1;     // weight of a hit in the snippet

  /** Rarity of a term: N results, n of them contain it (always above 0) */
  const idf = (N, n) => Math.log(1 + (N - n + 0.5) / (n + 0.5));

  /** Saturation: 1 hit → 1.0; more hits approach k1 + 1 = 2.2 but never reach it */
  const sat = (tf, k1 = K1) => (tf > 0 ? (tf * (k1 + 1)) / (tf + k1) : 0);

  /** How many times a term appears in a list of words (a suffix or typo counts as a fraction) */
  function freq(term, words, R) {
    let s = 0;
    for (const w of words) s += R.termMatch(term, [w]);
    return s;
  }

  /** Length factor of a field: shorter than average → above 1, longer → below 1 */
  const lengthFactor = (len, avg, b = B) => 1 / (1 - b + b * (avg > 0 ? len / avg : 1));

  /**
   * scoreAll(items, qa, R) → one { score, raw, breakdown } per item (same order)
   *   items : [{ title, snippet }]   (not changed)
   *   qa    : Ranking.analyzeQuery(...)
   *   R     : window.Ranking (tokenize, termMatch)
   */
  function scoreAll(items, qa, R) {
    const terms = Array.from(new Set(qa.terms || []));
    // Title field: the title, or the matched name (Wikidata) when that carries more query terms
    const docs = (items || []).map((it) => {
      const d = { t: R.tokenize(it.title), s: R.tokenize(it.snippet), m: null };
      const m = R.matchedNameOf ? R.matchedNameOf(it) : null;
      if (m) {
        const mt = R.tokenize(m);
        const hits = (ws) => terms.reduce((a, term) => a + freq(term, ws, R), 0);
        if (hits(mt) > hits(d.t)) { d.t = mt; d.m = m; }
      }
      return d;
    });
    const N = docs.length;
    if (!N) return [];
    const avgT = docs.reduce((a, d) => a + d.t.length, 0) / N || 1;
    const avgS = docs.reduce((a, d) => a + d.s.length, 0) / N || 1;

    // Frequencies, then the rarity of each term in this search's results
    const f = docs.map((d) => terms.map((term) => ({ inTitle: freq(term, d.t, R), inSnippet: freq(term, d.s, R) })));
    const idfs = terms.map((_, j) => idf(N, f.filter((row) => row[j].inTitle + row[j].inSnippet > 0).length));

    // 100 points = every term once in an average-length title
    const full = idfs.map((v) => v * sat(W_TITLE));
    const ref = full.reduce((a, v) => a + v, 0);

    return docs.map((d, i) => {
      const lenT = lengthFactor(d.t.length, avgT);
      const lenS = lengthFactor(d.s.length, avgS);
      let raw = 0;
      const breakdown = terms.map((term, j) => {
        const { inTitle, inSnippet } = f[i][j];
        const tfw = W_TITLE * inTitle * lenT + W_SNIPPET * inSnippet * lenS;
        const part = idfs[j] * sat(tfw);
        raw += part;
        return {
          label: term, value: ref ? (100 * part) / ref : 0, max: ref ? (100 * full[j]) / ref : 0,
          key: null, termKey: 'bm25.term', detailKey: 'bm25.detail', numParams: true,
          params: { title: round2(inTitle), snippet: round2(inSnippet), idf: round2(idfs[j]), len: round2(lenT) }
        };
      });
      const score = ref ? Math.round(Math.min(100, (100 * raw) / ref)) : 0;
      return d.m ? { score, raw, breakdown, matchedUsed: d.m } : { score, raw, breakdown };
    });
  }

  const round2 = (v) => Math.round(v * 100) / 100;

  const api = { scoreAll, idf, sat, freq, lengthFactor, K1, B, W_TITLE, W_SNIPPET };
  global.BM25 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
