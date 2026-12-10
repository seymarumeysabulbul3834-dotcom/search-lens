/* =========================================================================
   senses.js — "Did you mean?" for searches with several meanings (Phase 3b)
   -------------------------------------------------------------------------
   "apple" can be the fruit, the technology company or the record label.
   Two steps:

   A) candidates(): from the Wikidata answer of the same search (no request)
   1) Candidates: Wikidata records whose name is the query itself, after
      lower case and Turkish letters are folded. "Name" = the record's label
      or the name Wikidata says it matched (match.text: "elma" was found by
      its English label "apple"). A company suffix is allowed after the query
      ("Apple Inc.", "Apple Records", "Jaguar Cars").
   2) Secondary records are left out: people's names (given / family name),
      disambiguation and list pages, records without a description, creative
      works (album, song, single, film, book, novel, board game, band,
      theatre play, webcomic…), small places (village, town, settlement…),
      ships, roller coasters, trademarks, and anything whose description starts
      with a year ("1978 air-to-air missile family", "2024 song by…").
   3) A record found by its own name beats one found only by an alias: when
      any candidate matched by name, the alias-only ones go ("Linux" found by
      its alias "Linux kernel" goes, "Linux çekirdeği" stays).
   Fewer than 2 candidates → no line and no extra request.

   B) rank(): after ONE extra Wikidata request (Phase 3b-2: wbgetentities for
      the candidates' ids, props=labels|descriptions|sitelinks, languages=tr|en)
   4) How well known a meaning is = how many Wikipedias have a page on it
      (its Wikipedia sitelinks; Commons, Wikispecies, Wikiquote… not counted).
      The English description is checked against 2) too.
   5) Too little known → left out: fewer than MIN_LINKS (10) Wikipedias, or
      fewer than SHARE (20 %) of the best known meaning's count. Tried on real
      data: jaguar's supercomputer (16 against 128), java's insect genus (3)
      and the Java software platform (28 against 149) go; the planet, the
      element and the Roman god of "mercury" (251, 178, 85) stay.
   6) The rest are sorted by that count (best known first). Animal and plant
      groups with the same name (species / genus / family of …) count as one
      meaning: the best known stays (python: the snake genus and the snake
      family → one).
   7) Each meaning gets a short name from its description in each language
      (2 words at most; "Çok uluslu Amerikan teknoloji şirketi" → "teknoloji
      şirketi", "species of big cat" → "big cat"). Without a Turkish
      description the Turkish name is the bracket of the Turkish Wikipedia
      page's title ("Merkür (mitoloji)" → "mitoloji"); without that, the
      English name. Meanings whose names
      share a word are merged (the better known stays); at most 4.
   8) The line is shown only when at least 2 meanings are left. One clear
      meaning ("Turing machine") → no line.

   Wikipedia's disambiguation pages are NOT used as a signal: in the tests
   Turkish Wikipedia almost never returned one, English Wikipedia returned
   "Yuz can refer to…" for "yüz" (another word), and Wikidata even has a
   disambiguation record for "Turing machine".

   Choosing a meaning: queries() gives the narrowed search in both languages
   ("apple" + "meyve" for Turkish Wikipedia, "apple" + "edible fruit" for the
   English sources), page() the meaning's own Wikipedia page.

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
    'commune', 'komün', 'village', '\\bköy', 'hamlet', '\\btown\\b', 'kasaba', 'human settlement', 'yerleşim', 'unincorporated community', 'census-designated', 'neighborhood', 'mahalle',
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

  const MAX_IDS = 8;        // at most this many candidates go into the extra request
  const MIN_LINKS = 10;     // 5) a meaning needs a page in at least 10 Wikipedias…
  const SHARE = 0.2;        //    …and at least 20 % of the best known meaning's count

  /** The Wikidata id of a result (from its address): "https://www.wikidata.org/wiki/Q89" → "Q89" */
  const idOf = (it) => { const m = String((it && it.url) || '').match(/\/(Q\d+)$/); return m ? m[1] : ''; };

  /**
   * A) candidates(items, query, R) → [{ id, label, desc }]   (steps 1–3, at most MAX_IDS)
   *   items : Wikidata results as sources.js reads them: { title, url, snippet, matchText, matchType }
   */
  function candidates(items, query, R) {
    const q = fold(query, R);
    if (!q) return [];
    let cands = (items || []).map((it) => {
      const byLabel = nameMatches(it.title, q, R);
      const byMatch = !!it.matchText && nameMatches(it.matchText, q, R);
      return { it, byName: byLabel || (byMatch && it.matchType !== 'alias'), ok: byLabel || byMatch };
    }).filter((c) => c.ok && idOf(c.it) && !isSecondary(c.it.snippet));
    if (cands.some((c) => c.byName)) cands = cands.filter((c) => c.byName);
    const seen = new Set();
    return cands.filter((c) => !seen.has(idOf(c.it)) && seen.add(idOf(c.it)))
      .slice(0, MAX_IDS).map((c) => ({ id: idOf(c.it), label: c.it.title, desc: c.it.snippet }));
  }

  /** The address of the extra request (one request for all the candidates) */
  const entitiesUrl = (ids) => 'https://www.wikidata.org/w/api.php?action=wbgetentities&ids=' + ids.map(encodeURIComponent).join('|') +
    '&props=labels|descriptions|sitelinks&languages=tr|en&format=json&origin=*';

  // Sitelinks that are not a Wikipedia
  const NOT_WIKIPEDIA = new Set(['commonswiki', 'specieswiki', 'metawiki', 'mediawikiwiki', 'wikidatawiki', 'sourceswiki', 'wikimaniawiki', 'outreachwiki', 'foundationwiki', 'incubatorwiki', 'wikifunctionswiki']);
  const isWikipedia = (site) => /^[a-z_]+wiki$/.test(site) && !NOT_WIKIPEDIA.has(site);

  /** What is kept from one record of the answer: { id, label, desc, links, page } (small, so it can be cached) */
  function entityInfo(e) {
    if (!e || !e.id || e.missing !== undefined) return null;
    const val = (o, l) => (o && o[l] && o[l].value ? String(o[l].value) : '');
    const sl = e.sitelinks || {};
    const title = (site) => (sl[site] && sl[site].title ? String(sl[site].title) : '');
    return {
      id: String(e.id),
      label: { tr: val(e.labels, 'tr'), en: val(e.labels, 'en') },
      desc: { tr: val(e.descriptions, 'tr'), en: val(e.descriptions, 'en') },
      links: Object.keys(sl).filter(isWikipedia).length,
      page: { tr: title('trwiki'), en: title('enwiki') }
    };
  }
  /** All the records of a wbgetentities answer → { id: info } */
  function parseEntities(data) {
    const out = {};
    Object.values((data && data.entities) || {}).forEach((e) => { const i = entityInfo(e); if (i) out[i.id] = i; });
    return out;
  }

  const TAXON = /^\s*(species|subspecies|genus|subgenus|family|subfamily|superfamily|order|suborder|class|tribe)\s+of\b/i;

  /** One meaning from a candidate and its record: names and descriptions in both languages */
  /** The part in brackets at the end of a Wikipedia page title: "Merkür (mitoloji)" → "mitoloji" ('' when none) */
  const titleHint = (title) => { const m = String(title || '').match(/\(([^()]+)\)\s*$/); return m ? m[1].trim() : ''; };

  function meaning(c, info) {
    const en = info.desc.en || (TR_HINT.test(c.desc) ? '' : c.desc);
    const tr = info.desc.tr || (TR_HINT.test(c.desc) ? c.desc : '');
    // Turkish name: the Turkish description; without one, the bracket of the Turkish Wikipedia
    // page's title ("Merkür (mitoloji)" → "mitoloji"); without that, the English name
    const nameEn = shortName(en || tr), nameTr = tr ? shortName(tr) : titleHint(info.page && info.page.tr) || nameEn;
    return { id: info.id, links: info.links, name: { tr: nameTr, en: nameEn }, desc: { tr: tr || en, en: en || tr },
      label: { tr: info.label.tr || c.label, en: info.label.en || c.label }, page: info.page, taxon: TAXON.test(en) };
  }

  /** A meaning from its record alone (a link opened with ?sid=: no search answer around it) */
  const meaningOf = (info) => meaning({ label: '', desc: '' }, info);

  /**
   * B) rank(cands, infos, R) → [{ id, links, name: {tr, en}, desc: {tr, en}, label, page: {tr, en} }]
   *    0, or 2 to MAX meanings, best known first (steps 4–8)
   */
  function rank(cands, infos, R) {
    let list = (cands || []).map((c) => (infos && infos[c.id] ? meaning(c, infos[c.id]) : null))
      .filter((m) => m && !isSecondary(m.desc.en) && m.links >= MIN_LINKS);
    list.sort((a, b) => b.links - a.links);
    const top = list.length ? list[0].links : 0;
    list = list.filter((m) => m.links >= SHARE * top);
    const out = [];
    let taxon = false;
    const wordsOf = (m) => new Set([m.name.tr, m.name.en].join(' ').split(' ').map((w) => fold(w, R)).filter((w) => w.length >= 3));
    for (const m of list) {
      if (!m.name.en && !m.name.tr) continue;
      if (m.taxon && taxon) continue;
      const w = wordsOf(m);
      if (out.some((o) => [...wordsOf(o)].some((x) => w.has(x)))) continue;
      if (m.taxon) taxon = true;
      out.push(m);
      if (out.length === MAX) break;
    }
    return out.length >= 2 ? out : [];
  }

  /** The name / description in the interface language */
  const nameIn = (m, lang) => (m && m.name ? (lang === 'tr' ? m.name.tr : m.name.en) || m.name.en || m.name.tr : '');
  const descIn = (m, lang) => (m && m.desc ? (lang === 'tr' ? m.desc.tr : m.desc.en) || m.desc.en || m.desc.tr : '');

  /** The meaning's own Wikipedia page: the interface language's, else the other → { lang, title, url } or null */
  function page(m, lang) {
    const p = (m && m.page) || {};
    const l = p[lang] ? lang : p[lang === 'tr' ? 'en' : 'tr'] ? (lang === 'tr' ? 'en' : 'tr') : '';
    return l ? { lang: l, title: p[l], url: `https://${l}.wikipedia.org/wiki/${encodeURIComponent(p[l].replace(/ /g, '_'))}` } : null;
  }

  /** The narrowed search in both languages: { tr: "apple meyve", en: "apple edible fruit" } */
  const queries = (from, m, R) => ({ tr: refine(from, nameIn(m, 'tr'), R), en: refine(from, nameIn(m, 'en'), R) });

  /** The narrowed search: "apple" + "meyve" → "apple meyve" (words already in the query are not repeated) */
  function refine(query, name, R) {
    const have = new Set(R.tokenize(query));
    const extra = String(name || '').split(/\s+/).filter((w) => w && !have.has(fold(w, R)));
    return [String(query || '').trim()].concat(extra).join(' ').trim();
  }

  const api = { MAX, MAX_IDS, MIN_LINKS, SHARE, candidates, entitiesUrl, entityInfo, parseEntities, rank, meaningOf, nameIn, descIn, page, queries, refine, shortName, titleHint, isSecondary, nameMatches, idOf };
  global.Senses = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
