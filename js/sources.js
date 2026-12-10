/* =========================================================================
   sources.js — The sources being searched (data providers)
   -------------------------------------------------------------------------
   Every source is an object with the same "shape":
     id        : short identifier
     name      : name shown on screen
     host      : server the request goes to
     color     : its colour in charts
     note      : short description
     buildUrl  : (query, ctx) → request URL   (ctx = { uiLang }; only Wikidata uses it)
     cacheVariant (optional): (query, ctx) → a word added to the cache key
                 (Wikidata: the language it was asked in, so "tr" and "en" answers are kept apart)
     parse     : (JSON response) → { items: [...], totalHits, serverMs }

   All of them are free, need no API key and can be called straight from
   the browser (CORS enabled). To add a new source, append another object
   of the same shape to the list.
   ========================================================================= */

(function (global) {
  'use strict';

  /** Strips HTML tags and turns codes like &amp; back into normal characters */
  function cleanText(s) {
    const noTags = String(s || '').replace(/<[^>]*>/g, '');
    return noTags
      .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
      .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'")
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const enc = encodeURIComponent;

  /**
   * Phase 2e: the language Wikidata is asked in.
   *   Turkish interface, or a Turkish letter in the query (ç ğ ı ö ş ü, also capital) → 'tr'
   *   otherwise → 'en'
   * In Turkish, Wikidata searches Turkish labels and aliases first and writes the
   * descriptions in Turkish; without a Turkish label it falls back to other languages.
   */
  function wikidataLang(query, uiLang) {
    return uiLang === 'tr' || /[çğıöşüÇĞİÖŞÜ]/.test(String(query || '')) ? 'tr' : 'en';
  }
  const fmtNum = (n) => (typeof n === 'number' ? n.toLocaleString('en-US') : n);
  /** English fallback text with correct singular/plural: plural(1, 'answer') → "1 answer" */
  const plural = (n, word) => `${fmtNum(n)} ${word}${n === 1 ? '' : 's'}`;

  /*
   * Language support (display only):
   *   title, snippet and meta stay as plain English text. The relevance score
   *   is calculated from title + snippet, so they must not depend on the
   *   selected language.
   *   Next to them, the labels written by SearchLens itself are also stored as
   *   dictionary keys, so the screen can show them in Turkish or English:
   *     titleKey   : { key }              → when the source gave no title
   *     snippetKey : { key, params }      → "Author: …", "Tags: …", "No description" …
   *     metaParts  : [ { key, params } | { text } ]  → joined with " · "
   *     noteKey / noteParams (on the source) → tooltip of the source button
   *   The real content (titles, descriptions, names, tags, dates) is never translated.
   */

  function wikipedia(lang, id, name, color) {
    return {
      id, name, color,
      host: `${lang}.wikipedia.org`,
      note: `Wikipedia (${lang.toUpperCase()}) full-text search API`,
      noteKey: 'source.wikiNote', noteParams: { lang: lang.toUpperCase() },
      buildUrl: (q) =>
        `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${enc(q)}` +
        `&srlimit=10&srprop=snippet|wordcount|timestamp&format=json&origin=*`,
      parse: (d) => ({
        totalHits: d?.query?.searchinfo?.totalhits ?? null,
        items: (d?.query?.search || []).map((r) => ({
          title: r.title,
          url: `https://${lang}.wikipedia.org/wiki/${enc(r.title.replace(/ /g, '_'))}`,
          snippet: cleanText(r.snippet),
          meta: `${plural(r.wordcount, 'word')} · last edited ${String(r.timestamp || '').slice(0, 10)}`,
          metaParts: [
            { key: 'count.words', params: { n: r.wordcount } },
            { key: 'meta.lastEdited', params: { date: String(r.timestamp || '').slice(0, 10) } }
          ]
        }))
      })
    };
  }

  const SOURCES = [
    wikipedia('tr', 'wiki-tr', 'Wikipedia (TR)', '#9A3D62'),
    wikipedia('en', 'wiki-en', 'Wikipedia (EN)', '#D0683A'),
    {
      id: 'wikidata', name: 'Wikidata', host: 'www.wikidata.org', color: '#00927F',
      note: 'Knowledge base of concepts/entities (wbsearchentities)', noteKey: 'source.wikidataNote',
      buildUrl: (q, ctx) => {
        const lang = wikidataLang(q, ctx && ctx.uiLang);
        return `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${enc(q)}` +
          `&language=${lang}&uselang=${lang}&limit=10&format=json&origin=*`;
      },
      cacheVariant: (q, ctx) => wikidataLang(q, ctx && ctx.uiLang),
      parse: (d) => ({
        totalHits: null,
        items: (d?.search || []).map((r) => ({
          title: r.label || r.id,
          url: r.concepturi || `https://www.wikidata.org/wiki/${r.id}`,
          snippet: cleanText(r.description || ''),
          meta: `ID: ${r.id}`,
          metaParts: [{ key: 'meta.id', params: { id: r.id } }],
          // Phase 3b: which name matched and how (label / alias), for "Did you mean?" (js/senses.js)
          matchText: r.match && r.match.text ? String(r.match.text) : '',
          matchType: r.match && r.match.type ? String(r.match.type) : '',
          // The name that actually matched the search (e.g. the English label
          // "Turing machine" while the title is the Turkish "Turing makinesi")
          ...(r.match && r.match.text && r.match.text !== (r.label || r.id)
            ? { matchedName: cleanText(r.match.text), matchedLang: r.match.language || '' } : {})
        }))
      })
    },
    {
      id: 'hn', name: 'Hacker News', host: 'hn.algolia.com', color: '#C08A12',
      note: 'Tech news (Algolia search engine)', noteKey: 'source.hnNote',
      buildUrl: (q) => `https://hn.algolia.com/api/v1/search?query=${enc(q)}&tags=story&hitsPerPage=10`,
      parse: (d) => ({
        totalHits: d?.nbHits ?? null,
        serverMs: d?.processingTimeMS ?? null,
        items: (d?.hits || []).map((h) => ({
          title: cleanText(h.title || h.story_title || '(untitled)'),
          titleKey: h.title || h.story_title ? undefined : { key: 'common.untitled' },
          url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
          snippet: h.url ? `Link: ${h.url}` : 'Hacker News discussion',
          snippetKey: h.url ? { key: 'snippet.link', params: { url: h.url } } : { key: 'snippet.hnDiscussion' },
          meta: `${plural(h.points || 0, 'point')} · ${plural(h.num_comments || 0, 'comment')} · ${String(h.created_at || '').slice(0, 10)}`,
          metaParts: [
            { key: 'count.points', params: { n: h.points || 0 } },
            { key: 'count.comments', params: { n: h.num_comments || 0 } },
            { text: String(h.created_at || '').slice(0, 10) }
          ]
        }))
      })
    },
    {
      id: 'openlibrary', name: 'Open Library', host: 'openlibrary.org', color: '#3F72B5',
      note: 'Book catalogue', noteKey: 'source.openlibraryNote',
      buildUrl: (q) =>
        `https://openlibrary.org/search.json?q=${enc(q)}&limit=10` +
        `&fields=key,title,author_name,first_publish_year,edition_count`,
      parse: (d) => ({
        totalHits: d?.numFound ?? null,
        items: (d?.docs || []).map((b) => ({
          title: b.title,
          url: `https://openlibrary.org${b.key}`,
          snippet: `Author: ${(b.author_name || ['unknown']).slice(0, 3).join(', ')}`,
          snippetKey: { key: 'snippet.author', params: { list: b.author_name ? b.author_name.slice(0, 3).join(', ') : { key: 'common.unknown' } } },
          meta: `First published: ${b.first_publish_year || '?'} · ${plural(b.edition_count || 0, 'edition')}`,
          metaParts: [
            { key: 'meta.firstPublished', params: { year: b.first_publish_year || '?' } },
            { key: 'count.editions', params: { n: b.edition_count || 0 } }
          ]
        }))
      })
    },
    {
      id: 'github', name: 'GitHub', host: 'api.github.com', color: '#B5646A',
      note: 'Code repositories (limit: ~10 requests per minute)', noteKey: 'source.githubNote',
      buildUrl: (q) => `https://api.github.com/search/repositories?q=${enc(q)}&per_page=10`,
      parse: (d) => ({
        totalHits: d?.total_count ?? null,
        items: (d?.items || []).map((r) => ({
          title: r.full_name,
          url: r.html_url,
          snippet: cleanText(r.description || 'No description'),
          snippetKey: r.description ? undefined : { key: 'snippet.noDescription' },
          meta: `★ ${fmtNum(r.stargazers_count)} · ${r.language || 'language not set'}`,
          metaParts: [
            { key: 'meta.stars', params: { n: r.stargazers_count } },
            r.language ? { text: r.language } : { key: 'meta.languageNotSet' }
          ]
        }))
      })
    },
    {
      id: 'stackoverflow', name: 'Stack Overflow', host: 'api.stackexchange.com', color: '#7B5BB8',
      note: 'Programming Q&A', noteKey: 'source.stackoverflowNote',
      buildUrl: (q) =>
        `https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=relevance` +
        `&q=${enc(q)}&site=stackoverflow&pagesize=10`,
      parse: (d) => ({
        totalHits: null,
        items: (d?.items || []).map((r) => ({
          title: cleanText(r.title),
          url: r.link,
          snippet: `Tags: ${(r.tags || []).join(', ')}`,
          snippetKey: { key: 'snippet.tags', params: { list: (r.tags || []).join(', ') } },
          meta: `${plural(r.score, 'vote')} · ${plural(r.answer_count, 'answer')}${r.is_answered ? ' · ✓ answered' : ''}`,
          metaParts: [
            { key: 'count.votes', params: { n: r.score } },
            { key: 'count.answers', params: { n: r.answer_count } }
          ].concat(r.is_answered ? [{ key: 'meta.answered' }] : [])
        }))
      })
    },
    {
      id: 'crossref', name: 'Crossref', host: 'api.crossref.org', color: '#5E8A28',
      note: 'Academic papers (DOI records)', noteKey: 'source.crossrefNote',
      buildUrl: (q) =>
        `https://api.crossref.org/works?query=${enc(q)}&rows=10` +
        `&select=DOI,title,URL,author,published,container-title`,
      parse: (d) => ({
        totalHits: d?.message?.['total-results'] ?? null,
        items: (d?.message?.items || []).map((w) => {
          const authors = (w.author || []).slice(0, 3).map((a) => a.family || a.name).filter(Boolean);
          const year = w.published?.['date-parts']?.[0]?.[0];
          const title = cleanText((w.title || ['(untitled)'])[0]);
          const container = cleanText((w['container-title'] || [''])[0]);
          return {
            title,
            titleKey: w.title && w.title[0] ? undefined : { key: 'common.untitled' },
            url: w.URL || `https://doi.org/${w.DOI}`,
            snippet: container || 'Academic publication',
            snippetKey: container ? undefined : { key: 'snippet.academic' },
            meta: `${authors.length ? authors.join(', ') : 'no authors'}${year ? ' · ' + year : ''}`,
            metaParts: [authors.length ? { text: authors.join(', ') } : { key: 'meta.noAuthors' }].concat(year ? [{ text: String(year) }] : [])
          };
        })
      })
    }
  ];

  const api = { SOURCES, cleanText, wikidataLang };
  global.Sources = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
