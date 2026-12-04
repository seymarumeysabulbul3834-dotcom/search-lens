/* =========================================================================
   sources.js — The sources being searched (data providers)
   -------------------------------------------------------------------------
   Every source is an object with the same "shape":
     id        : short identifier
     name      : name shown on screen
     host      : server the request goes to
     color     : its colour in charts
     note      : short description
     buildUrl  : (query) → request URL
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
  const fmtNum = (n) => (typeof n === 'number' ? n.toLocaleString('en-US') : n);

  function wikipedia(lang, id, name, color) {
    return {
      id, name, color,
      host: `${lang}.wikipedia.org`,
      note: `Wikipedia (${lang.toUpperCase()}) full-text search API`,
      buildUrl: (q) =>
        `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${enc(q)}` +
        `&srlimit=10&srprop=snippet|wordcount|timestamp&format=json&origin=*`,
      parse: (d) => ({
        totalHits: d?.query?.searchinfo?.totalhits ?? null,
        items: (d?.query?.search || []).map((r) => ({
          title: r.title,
          url: `https://${lang}.wikipedia.org/wiki/${enc(r.title.replace(/ /g, '_'))}`,
          snippet: cleanText(r.snippet),
          meta: `${fmtNum(r.wordcount)} words · last edited ${String(r.timestamp || '').slice(0, 10)}`
        }))
      })
    };
  }

  const SOURCES = [
    wikipedia('tr', 'wiki-tr', 'Wikipedia (TR)', '#9A3D62'),
    wikipedia('en', 'wiki-en', 'Wikipedia (EN)', '#D0683A'),
    {
      id: 'wikidata', name: 'Wikidata', host: 'www.wikidata.org', color: '#00927F',
      note: 'Knowledge base of concepts/entities (wbsearchentities)',
      buildUrl: (q) =>
        `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${enc(q)}` +
        `&language=en&uselang=en&limit=10&format=json&origin=*`,
      parse: (d) => ({
        totalHits: null,
        items: (d?.search || []).map((r) => ({
          title: r.label || r.id,
          url: r.concepturi || `https://www.wikidata.org/wiki/${r.id}`,
          snippet: cleanText(r.description || ''),
          meta: `ID: ${r.id}`
        }))
      })
    },
    {
      id: 'hn', name: 'Hacker News', host: 'hn.algolia.com', color: '#C08A12',
      note: 'Tech news (Algolia search engine)',
      buildUrl: (q) => `https://hn.algolia.com/api/v1/search?query=${enc(q)}&tags=story&hitsPerPage=10`,
      parse: (d) => ({
        totalHits: d?.nbHits ?? null,
        serverMs: d?.processingTimeMS ?? null,
        items: (d?.hits || []).map((h) => ({
          title: cleanText(h.title || h.story_title || '(untitled)'),
          url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
          snippet: h.url ? `Link: ${h.url}` : 'Hacker News discussion',
          meta: `${fmtNum(h.points || 0)} points · ${fmtNum(h.num_comments || 0)} comments · ${String(h.created_at || '').slice(0, 10)}`
        }))
      })
    },
    {
      id: 'openlibrary', name: 'Open Library', host: 'openlibrary.org', color: '#3F72B5',
      note: 'Book catalogue',
      buildUrl: (q) =>
        `https://openlibrary.org/search.json?q=${enc(q)}&limit=10` +
        `&fields=key,title,author_name,first_publish_year,edition_count`,
      parse: (d) => ({
        totalHits: d?.numFound ?? null,
        items: (d?.docs || []).map((b) => ({
          title: b.title,
          url: `https://openlibrary.org${b.key}`,
          snippet: `Author: ${(b.author_name || ['unknown']).slice(0, 3).join(', ')}`,
          meta: `First published: ${b.first_publish_year || '?'} · ${fmtNum(b.edition_count || 0)} editions`
        }))
      })
    },
    {
      id: 'github', name: 'GitHub', host: 'api.github.com', color: '#B5646A',
      note: 'Code repositories (limit: ~10 requests per minute)',
      buildUrl: (q) => `https://api.github.com/search/repositories?q=${enc(q)}&per_page=10`,
      parse: (d) => ({
        totalHits: d?.total_count ?? null,
        items: (d?.items || []).map((r) => ({
          title: r.full_name,
          url: r.html_url,
          snippet: cleanText(r.description || 'No description'),
          meta: `★ ${fmtNum(r.stargazers_count)} · ${r.language || 'language not set'}`
        }))
      })
    },
    {
      id: 'stackoverflow', name: 'Stack Overflow', host: 'api.stackexchange.com', color: '#7B5BB8',
      note: 'Programming Q&A',
      buildUrl: (q) =>
        `https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=relevance` +
        `&q=${enc(q)}&site=stackoverflow&pagesize=10`,
      parse: (d) => ({
        totalHits: null,
        items: (d?.items || []).map((r) => ({
          title: cleanText(r.title),
          url: r.link,
          snippet: `Tags: ${(r.tags || []).join(', ')}`,
          meta: `${fmtNum(r.score)} votes · ${fmtNum(r.answer_count)} answers${r.is_answered ? ' · ✓ answered' : ''}`
        }))
      })
    },
    {
      id: 'crossref', name: 'Crossref', host: 'api.crossref.org', color: '#5E8A28',
      note: 'Academic papers (DOI records)',
      buildUrl: (q) =>
        `https://api.crossref.org/works?query=${enc(q)}&rows=10` +
        `&select=DOI,title,URL,author,published,container-title`,
      parse: (d) => ({
        totalHits: d?.message?.['total-results'] ?? null,
        items: (d?.message?.items || []).map((w) => {
          const authors = (w.author || []).slice(0, 3).map((a) => a.family || a.name).filter(Boolean);
          const year = w.published?.['date-parts']?.[0]?.[0];
          return {
            title: cleanText((w.title || ['(untitled)'])[0]),
            url: w.URL || `https://doi.org/${w.DOI}`,
            snippet: cleanText((w['container-title'] || [''])[0]) || 'Academic publication',
            meta: `${authors.length ? authors.join(', ') : 'no authors'}${year ? ' · ' + year : ''}`
          };
        })
      })
    }
  ];

  const api = { SOURCES, cleanText };
  global.Sources = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
