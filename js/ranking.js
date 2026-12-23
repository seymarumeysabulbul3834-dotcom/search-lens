/* =========================================================================
   ranking.js — Query analysis and relevance scoring
   -------------------------------------------------------------------------
   This file does not touch the page (no DOM), so it can also be tested
   with Node.js.

   Core idea:
     1) Lowercase the query and fold Turkish characters (ç→c, ş→s ...)
     2) Split into words (tokens), drop filler words ("the", "of", "ve", "ile")
     3) Check whether each result's title / snippet contains those terms
     4) Produce a 0–100 score and keep a breakdown of where it came from
   ========================================================================= */

(function (global) {
  'use strict';

  // Maps Turkish characters to their ASCII equivalents
  const TR_MAP = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' };

  // Common words that carry no meaning (stopwords)
  const STOPWORDS = new Set([
    // Turkish
    've', 'ile', 'bir', 'bu', 'su', 'o', 'da', 'de', 'ki', 'mi', 'mu', 'ne', 'icin', 'gibi', 'en', 'cok', 'daha', 'veya', 'ya',
    // English
    'the', 'a', 'an', 'of', 'and', 'or', 'in', 'on', 'for', 'to', 'is', 'are', 'what', 'how', 'with', 'by', 'at', 'from'
  ]);

  /** Makes text comparable: lowercase + Turkish folding + accent removal */
  function foldText(s) {
    return String(s || '')
      .toLocaleLowerCase('tr')
      .replace(/[çğıöşüâîû]/g, (c) => TR_MAP[c] || c)
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '');
  }

  /** Splits text into words (anything that is not a letter or digit is a separator) */
  function tokenize(s) {
    return foldText(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  }

  /** Query analysis: the first step of the search engine */
  function analyzeQuery(raw) {
    const normalized = foldText(raw).trim().replace(/\s+/g, ' ');
    const tokens = tokenize(raw);
    let terms = tokens.filter((t) => !STOPWORDS.has(t));
    const removed = tokens.filter((t) => STOPWORDS.has(t));
    if (terms.length === 0) terms = tokens.slice(); // if every word is a stopword, search anyway
    terms = [...new Set(terms)];
    return {
      raw: String(raw).trim(),
      normalized,
      tokens,
      terms,
      removed,
      phrase: tokens.join(' ')
    };
  }

  /** Edit (Levenshtein) distance between two words, computed only up to `max` */
  function editDistance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      let rowMin = i;
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        rowMin = Math.min(rowMin, cur[j]);
      }
      if (rowMin > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }

  /**
   * How well a term matches a list of words:
   *   1.00 → exact match               (cat = cat)
   *   0.75 → word has a suffix / stem   (cat → cats, kedi → kediler)
   *   0.50 → one-letter typo            (trasistor → transistor)
   *   0    → no match
   */
  function termMatch(term, words) {
    let best = 0;
    for (const w of words) {
      if (w === term) return 1;
      if (term.length >= 3 && w.length > term.length && w.startsWith(term)) best = Math.max(best, 0.75);
      else if (w.length >= 4 && term.length > w.length && term.startsWith(w)) best = Math.max(best, 0.6);
      else if (term.length >= 5 && editDistance(term, w, 1) <= 1) best = Math.max(best, 0.5);
    }
    return best;
  }

  /** Average match ratio of the terms (0–1) */
  function coverage(terms, words) {
    if (!terms.length) return { ratio: 0, hits: 0 };
    let sum = 0, hits = 0;
    for (const t of terms) {
      const m = termMatch(t, words);
      sum += m;
      if (m > 0) hits++;
    }
    return { ratio: sum / terms.length, hits };
  }

  /**
   * Scores one result. Components (max 100 in total):
   *   Term coverage in title    : 45
   *   Term coverage in snippet  : 20
   *   Exact phrase match        : 15
   *   Title starts with query   : 10
   *   Source's own ranking      : 10
   */
  function scoreResult(item, qa, positionInSource, sourceCount) {
    const titleWords = tokenize(item.title);
    const textWords = tokenize(item.snippet);
    const titleFold = titleWords.join(' ');
    const textFold = textWords.join(' ');
    const n = qa.terms.length;

    const cT = coverage(qa.terms, titleWords);
    const cS = coverage(qa.terms, textWords);

    let phraseScore = 0, phraseDetail = 'Exact phrase not found', phraseKey = 'score.phraseNone';
    if (qa.phrase && titleFold.includes(qa.phrase)) { phraseScore = 15; phraseDetail = 'Exact phrase appears in title'; phraseKey = 'score.phraseTitle'; }
    else if (qa.phrase && textFold.includes(qa.phrase)) { phraseScore = 7; phraseDetail = 'Exact phrase appears in snippet'; phraseKey = 'score.phraseSnippet'; }

    const startsWith = qa.phrase && titleFold.startsWith(qa.phrase) ? 10 : 0;
    const rankScore = sourceCount > 0 ? 10 * (1 - positionInSource / sourceCount) : 0;

    const breakdown = [
      // label/detail: English text (unchanged). key/detailKey/params: the same text as
      // dictionary keys, so the screen can show it in the selected language.
      // These extra fields are only for display; they do not affect the score.
      { label: 'Term coverage in title', value: 45 * cT.ratio, max: 45, detail: `${cT.hits}/${n} terms in title`,
        key: 'score.titleTerms', detailKey: 'score.titleTermsDetail', params: { hits: cT.hits, n } },
      { label: 'Term coverage in snippet', value: 20 * cS.ratio, max: 20, detail: `${cS.hits}/${n} terms in snippet`,
        key: 'score.snippetTerms', detailKey: 'score.snippetTermsDetail', params: { hits: cS.hits, n } },
      { label: 'Exact phrase match', value: phraseScore, max: 15, detail: phraseDetail,
        key: 'score.phrase', detailKey: phraseKey },
      { label: 'Title starts with query', value: startsWith, max: 10, detail: startsWith ? 'Yes' : 'No',
        key: 'score.startsWith', detailKey: startsWith ? 'common.yes' : 'common.no' },
      { label: "Source's own ranking", value: rankScore, max: 10, detail: `Ranked #${positionInSource + 1} of ${sourceCount} by the source`,
        key: 'score.rank', detailKey: 'score.rankDetail', params: { pos: positionInSource + 1, n: sourceCount } }
    ];
    const score = Math.round(Math.min(100, breakdown.reduce((a, b) => a + b.value, 0)));
    return { score, breakdown };
  }

  /**
   * Phase 2e: Wikidata tells which name matched the search ("match"). When it
   * differs from the title (more than letters / accents), it is returned here.
   */
  function matchedNameOf(item) {
    const m = item && item.matchedName;
    if (!m) return null;
    return tokenize(m).join(' ') === tokenize(item.title).join(' ') ? null : m;
  }

  /**
   * scoreResult, but a result with a different matched name is scored with that
   * name as its title too, and keeps the higher of the two scores.
   * Results without a matched name get exactly scoreResult's score.
   */
  function scoreWithMatch(item, qa, positionInSource, sourceCount) {
    const base = scoreResult(item, qa, positionInSource, sourceCount);
    const m = matchedNameOf(item);
    if (!m) return base;
    const alt = scoreResult({ ...item, title: m }, qa, positionInSource, sourceCount);
    return alt.score > base.score ? { ...alt, matchedUsed: m } : base;
  }

  /** Simplifies a URL so results pointing to the same page can be merged */
  function normalizeUrl(url) {
    try {
      const u = new URL(url);
      let host = u.hostname.toLowerCase().replace(/^www\./, '');
      let path = decodeURIComponent(u.pathname).replace(/\/+$/, '').toLowerCase();
      return host + path + (u.search || '');
    } catch (e) {
      return String(url || '').toLowerCase();
    }
  }

  /** Deduplication: among results with the same URL, keep the highest-scoring one */
  function dedupe(items) {
    const map = new Map();
    let removed = 0;
    for (const it of items) {
      const key = normalizeUrl(it.url);
      const prev = map.get(key);
      if (!prev) { map.set(key, { ...it, alsoIn: [] }); continue; }
      removed++;
      if (it.score > prev.score) {
        map.set(key, { ...it, alsoIn: [...prev.alsoIn, prev.sourceName] });
      } else {
        prev.alsoIn.push(it.sourceName);
      }
    }
    return { items: [...map.values()], removed };
  }

  const RELEVANT_THRESHOLD = 50;

  const api = { foldText, tokenize, analyzeQuery, editDistance, termMatch, scoreResult, matchedNameOf, scoreWithMatch, normalizeUrl, dedupe, RELEVANT_THRESHOLD };
  global.Ranking = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
