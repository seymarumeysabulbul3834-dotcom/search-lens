/* =========================================================================
   senses.js — "Did you mean?" for searches with several meanings (Phase 3b)
   -------------------------------------------------------------------------
   "apple" can be the fruit, the technology company or the record label.
   The meanings come from the Wikidata answer of the same search (no extra
   request). The rule, step by step:

   1) Candidates: Wikidata records whose name is the query itself, after
      lower case and Turkish letters are folded. "Name" = the record's label
      or the name Wikidata says it matched (match.text: "elma" was found by
      its English label "apple"). A company suffix is allowed after the query
      ("Apple Inc.", "Apple Records", "Jaguar Cars").
   2) Secondary records are left out: people's names (given / family name),
      disambiguation and list pages, records without a description, creative
      works (album, song, single, film, book, novel, board game, band,
      theatre play, webcomic…), small places (village, town, commune…),
      ships, roller coasters, trademarks, and anything whose description starts
      with a year ("1978 air-to-air missile family", "2024 song by…").
   3) A record found by its own name beats one found only by an alias: when
      any candidate matched by name, the alias-only ones go ("Linux" found by
      its alias "Linux kernel" goes, "Linux çekirdeği" stays).
   4) Each meaning gets a short name from its description (2 words at most;
      "Çok uluslu Amerikan teknoloji şirketi" → "teknoloji şirketi",
      "American record label" → "record label"). Meanings whose short names
      share a word are merged (the first one stays), at most 4 are kept.
   5) The line is shown only when at least 2 meanings are left. One clear
      meaning ("Turing machine": the computation model; the board game, the
      band and the play are creative works) → no line.

   Wikipedia's disambiguation pages are NOT used as a signal: in the tests
   Turkish Wikipedia almost never returned one, English Wikipedia returned
   "Yuz can refer to…" for "yüz" (another word), and Wikidata even has a
   disambiguation record for "Turing machine".

   Choosing a meaning searches again for "query + short name"
   ("apple teknoloji şirketi"); refine() builds that text.

   Pure functions; tests/index.html checks them.
   ========================================================================= */
(function (global) {
  'use strict';

  const MAX = 4;
  const fold = (s, R) => R.tokenize(s).join(' ');

  // 1) Company suffixes allowed after the query
  const SUFFIX = new Set(['inc', 'corp', 'corporation', 'company', 'co', 'ltd', 'plc', 'ag', 'sa', 'records', 'cars', 'motors', 'group', 'holding']);

  // 2) Secondary records, by their description (English and Turkish)
  const SECONDARY = new RegExp([
    'given name', 'family name', 'surname', 'first name', 'male name', 'female name', '\\bname:', 'soyad', '\\bisim', '\\bismi\\b', 'ismidir', 'kadın adı', 'erkek adı',
    'disambiguation', 'anlam ayrımı', 'wikimedia', 'list of', 'liste maddesi',
    '\\balbum', '\\bsong\\b', '\\bsingle\\b', '\\bfilm\\b', '\\bmovie\\b', 'film directed', 'çıkışlı film', '\\bbook\\b', 'kitab', '\\bnovel', 'romanı', '\\broman$', 'board game',
    '\\bband\\b', 'theatrical', 'theatre', 'play by', 'webcomic', '\\bstrip\\b', 'episode', 'television series', 'tv series', 'video game', 'painting', 'sculpture', 'poem', 'stüdyo albüm',
    'commune', 'komün', 'village', '\\bköy', 'hamlet', '\\btown\\b', 'kasaba', 'unincorporated community', 'census-designated', 'neighborhood', 'mahalle',
    '\\bship\\b', 'torpedo boat', 'destroyer', 'submarine', 'roller coaster', 'trademark', 'ticari marka', 'scientific article', 'bilimsel makale', '\\barticle\\b'
  ].join('|'), 'i');

  /** Is the record's description of a secondary kind (see 2)? */
  const isSecondary = (desc) => !String(desc || '').trim() || SECONDARY.test(String(desc)) || /^\s*\d{4}\b/.test(String(desc));

  /** Does a name equal the query (or the query + a company suffix)? */
  function nameMatches(name, qFold, R) {
    const n = fold(name, R);
    if (!n || !qFold) return false;
    if (n === qFold) return true;
    const rest = n.startsWith(qFold + ' ') ? n.slice(qFold.length + 1) : '';
    return !!rest && rest.split(' ').length === 1 && SUFFIX.has(rest);
  }

  // 4) Short name from a description
  const TR_HINT = /[çğıöşüÇĞİÖŞÜ]|\b(bir|ve|olan|ile|için)\b/;
  const EN_CUT = /\s(of|by|used|based|that|which|who|whose|with|from|in|on|at|for|to|and|native|known|located|developed|founded|made|named|released|produced|written|designed|owned)\s/i;
  const GENERIC = new Set(['species', 'genus', 'family', 'set', 'type', 'kind', 'member', 'series', 'line', 'group', 'brand', 'form', 'class', 'part', 'piece', 'branch', 'field']);
  const DROP_EN = new Set(['a', 'an', 'the', 'former', 'first', 'major', 'main', 'famous', 'american', 'british', 'uk', 'us', 'french', 'german', 'international', 'multinational', 'several', 'large', 'small']);
  const DROP_TR = new Set(['bir', 'en', 'çok', 'uluslu', 'büyük', 'küçük', 'yakın', 'eski']);

  function shortName(desc) {
    let d = String(desc || '').replace(/\s+/g, ' ').trim();
    if (!d) return '';
    let words;
    if (TR_HINT.test(d)) {
      // Turkish puts the main word last: the last part after a comma, its last 2 words
      const parts = d.split(/[,;]/).map((s) => s.trim()).filter(Boolean);
      words = (parts[parts.length - 1] || d).split(' ');
      // fillers ("bir", "en", "büyük") and words with "-den / -dan" ("gülgillerden bir meyve" → "meyve") go
      words = words.slice(-3).filter((w) => !DROP_TR.has(w.toLocaleLowerCase('tr')) && !/(d|t)(e|a)n$/i.test(w));
      words = words.slice(-2);
    } else {
      // English puts it first: the first part, up to "of / by / that …"
      d = d.split(/[;,(]/)[0].trim();
      let m = d.match(EN_CUT);
      let head = m ? d.slice(0, m.index) : d;
      // "species of big cat" → "big cat"; "genus of reptiles" → "reptiles"
      if (m && m[1].toLowerCase() === 'of' && head.split(' ').length === 1 && GENERIC.has(head.toLowerCase())) {
        const rest = d.slice(m.index + m[0].length);
        const m2 = rest.match(EN_CUT);
        head = m2 ? rest.slice(0, m2.index) : rest;
      }
      words = head.split(' ').filter((w) => w && !/^\d/.test(w) && !DROP_EN.has(w.toLowerCase()));
      words = words.slice(-2);
    }
    return words.join(' ').replace(/[.:]+$/, '').trim();
  }

  /**
   * detect(items, query, R) → [{ name, desc, label }]   (0, or 2 to 4 meanings)
   *   items : Wikidata results as sources.js reads them: { title, snippet, matchText, matchType }
   *   query : what was typed
   *   R     : window.Ranking (tokenize)
   */
  function detect(items, query, R) {
    const q = fold(query, R);
    if (!q) return [];
    // 1) + 2)
    let cands = (items || []).map((it) => {
      const byLabel = nameMatches(it.title, q, R);
      const byMatch = !!it.matchText && nameMatches(it.matchText, q, R);
      return { it, byName: byLabel || (byMatch && it.matchType !== 'alias'), ok: byLabel || byMatch };
    }).filter((c) => c.ok && !isSecondary(c.it.snippet));
    // 3)
    if (cands.some((c) => c.byName)) cands = cands.filter((c) => c.byName);
    // 4)
    const out = [];
    for (const c of cands) {
      const name = shortName(c.it.snippet);
      if (!name) continue;
      const words = new Set(fold(name, R).split(' ').filter((w) => w.length >= 3));
      const dup = out.some((o) => fold(o.name, R).split(' ').some((w) => words.has(w)) || fold(o.name, R) === fold(name, R));
      if (!dup) out.push({ name, desc: c.it.snippet, label: c.it.title });
      if (out.length === MAX) break;
    }
    // 5)
    return out.length >= 2 ? out : [];
  }

  /** The narrowed search: "apple" + "meyve" → "apple meyve" (words already in the query are not repeated) */
  function refine(query, name, R) {
    const have = new Set(R.tokenize(query));
    const extra = String(name || '').split(/\s+/).filter((w) => w && !have.has(fold(w, R)));
    return [String(query || '').trim()].concat(extra).join(' ').trim();
  }

  const api = { MAX, detect, refine, shortName, isSecondary, nameMatches };
  global.Senses = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
