/* =========================================================================
   images.js — Phase 5a: the image sources of the "Images" tab
   -------------------------------------------------------------------------
   Three free sources that need no API key and allow requests from the browser
   (CORS), checked on the real internet before this file was written:
     Wikimedia Commons  commons.wikimedia.org   (files of the File: namespace)
     NASA               images-api.nasa.gov     (NASA Image and Video Library)
     Openverse          api.openverse.org       (openly licensed images; mature off by default;
                                                  without a key: 100 requests a minute, 1000 a day)

   Every source has the same shape as the text sources (js/sources.js):
     id, name, host, color, buildUrl(query) → URL, parse(JSON) → [result]
   and every result the same shape:
     { title, pageUrl (the page at the source), thumb (small picture, ~320 px),
       width, height (of the small picture, or null), author (plain text, may be ''),
       license (short name, e.g. "CC BY-SA 4.0"), licenseKey (a dictionary key
       instead, for texts SearchLens writes itself: public domain, NASA),
       licenseUrl (or ''), snippet (description / tags: only for the score), sourceId }

   A result whose licence is not known is left out (NASA is the exception: it
   gives no licence field, its card says "NASA — generally public domain").
   Commons: only image/* files (svg too; no video or pdf). Openverse: results
   that come from Wikimedia are left out (they are already in Commons).

   Everything here is pure (text in, objects out), so tests/index.html checks
   it with sample answers. The requests themselves are made by app.js.
   ========================================================================= */

(function (global) {
  'use strict';

  const enc = encodeURIComponent;
  const LIMIT = 20;          // results asked of / kept from each source
  const THUMB = 320;         // width of the small pictures

  /** HTML → plain text: tags out, &amp; and the like back to characters, single spaces */
  function plainText(s) {
    return String(s || '').replace(/<[^>]*>/g, ' ')
      .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
      .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'")
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ').trim();
  }

  // Phase 5c: what is left of a user's talk-page link: "( talk )", "(Diskussion)", "(tartışma)" …
  const TALK = /\(\s*(?:talk|diskussion|tartışma|discussion|discussione|discusión|discussão|overleg|dyskusja|keskustelu|обсуждение)\s*\)/giu;
  const EDGE = /^[\s,;:·|/\-–—]+|[\s,;:·|/\-–—]+$/gu;   // spaces and punctuation left at the start / end (not emoji)

  /**
   * The author as plain text; Commons' "No machine-readable author provided…" means: unknown → ''.
   * Phase 5c: talk-page leftovers and stray punctuation at the ends go; the card shows at most
   * 2 lines (CSS), the whole text stays in the page (title, screen readers), up to 300 characters.
   */
  function authorText(html) {
    const s = plainText(html);
    if (/no machine-readable author/i.test(s)) return '';
    return s.replace(TALK, ' ').replace(/\s+/g, ' ').replace(EDGE, '').slice(0, 300);
  }

  /** "File:Turing Machine.png" → "Turing Machine" (Phase 5b: video files too, "Moon.webm" → "Moon") */
  function fileTitle(t) {
    return String(t || '').replace(/^File:/i, '').replace(/\.(jpe?g|png|gif|svg|tiff?|webp|bmp|xcf|webm|ogv|ogg|mpe?g|mp4)$/i, '').replace(/_/g, ' ').trim();
  }

  // Openverse licence codes → short names ("pdm" is written by SearchLens: a dictionary key)
  const CC = { 'by': 'CC BY', 'by-sa': 'CC BY-SA', 'by-nc': 'CC BY-NC', 'by-nd': 'CC BY-ND', 'by-nc-sa': 'CC BY-NC-SA', 'by-nc-nd': 'CC BY-NC-ND', 'cc0': 'CC0' };
  /**
   * licenseOf('by-nc', '2.0') → { license: 'CC BY-NC 2.0' }
   * licenseOf('pdm')          → { license: 'Public domain', licenseKey: 'img.licPd' }
   * an unknown code           → null (the result is not shown)
   */
  function licenseOf(code, version) {
    const c = String(code || '').toLowerCase();
    if (c === 'pdm') return { license: 'Public domain', licenseKey: 'img.licPd' };
    if (!CC[c]) return null;
    const v = String(version || '').trim();
    return { license: CC[c] + (v && v !== 'N/A' ? ' ' + v : '') };
  }

  /** Size of a picture drawn THUMB px wide, from the original's proportions (null when unknown) */
  function thumbSize(w, h) {
    w = +w; h = +h;
    if (!(w > 0 && h > 0)) return { width: null, height: null };
    return { width: THUMB, height: Math.max(1, Math.round(THUMB * h / w)) };
  }

  const SOURCES = [
    {
      id: 'commons', name: 'Wikimedia Commons', host: 'commons.wikimedia.org', color: '#3366CC',
      buildUrl: (q) =>
        `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${enc(q)}` +
        `&gsrlimit=${LIMIT}&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=${THUMB}&format=json&origin=*`,
      parse: (d) => {
        // generator=search gives the pages without order; "index" is the search's own order
        const pages = Object.values((d && d.query && d.query.pages) || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
        const out = [];
        pages.forEach((p) => {
          const ii = p.imageinfo && p.imageinfo[0];
          if (!ii || !/^image\//.test(ii.mime || '')) return;              // video, audio, pdf … out
          const m = ii.extmetadata || {};
          const v = (k) => (m[k] && m[k].value != null ? String(m[k].value) : '');
          const lic = plainText(v('LicenseShortName'));
          if (!lic) return;                                                 // licence unknown → not shown
          const pd = /^public domain$/i.test(lic);
          out.push({
            title: fileTitle(p.title),
            pageUrl: ii.descriptionurl || `https://commons.wikimedia.org/wiki/${enc(String(p.title || '').replace(/ /g, '_'))}`,
            thumb: ii.thumburl || ii.url,
            width: ii.thumbwidth || null, height: ii.thumbheight || null,
            author: authorText(v('Artist')),
            license: pd ? 'Public domain' : lic, licenseKey: pd ? 'img.licPd' : undefined,
            licenseUrl: /^https?:\/\//.test(v('LicenseUrl')) ? v('LicenseUrl') : '',
            snippet: plainText(v('ImageDescription')).slice(0, 300),
            sourceId: 'commons'
          });
        });
        return out.filter((x) => x.thumb && x.pageUrl).slice(0, LIMIT);
      }
    },
    {
      id: 'nasa', name: 'NASA', host: 'images-api.nasa.gov', color: '#0B3D91',
      buildUrl: (q) => `https://images-api.nasa.gov/search?q=${enc(q)}&media_type=image`,
      parse: (d) => {
        const items = (d && d.collection && d.collection.items) || [];
        const out = [];
        items.forEach((it) => {
          const x = (it.data || [])[0] || {};
          const prev = (it.links || []).find((l) => l.rel === 'preview' && l.render !== 'video') || null;
          if (!x.nasa_id || !prev || !prev.href || (x.media_type && x.media_type !== 'image')) return;
          const size = thumbSize(prev.width, prev.height);
          out.push({
            title: plainText(x.title) || x.nasa_id,
            pageUrl: `https://images.nasa.gov/details/${enc(x.nasa_id)}`,
            thumb: prev.href,
            width: size.width, height: size.height,
            author: plainText(x.photographer || x.secondary_creator || x.center || '').slice(0, 120),
            license: 'NASA — generally public domain', licenseKey: 'img.licNasa', licenseUrl: '',
            snippet: plainText(x.description).slice(0, 300),
            sourceId: 'nasa'
          });
        });
        return out.slice(0, LIMIT);
      }
    },
    {
      id: 'openverse', name: 'Openverse', host: 'api.openverse.org', color: '#C52B9B',
      buildUrl: (q) => `https://api.openverse.org/v1/images/?q=${enc(q)}&page_size=${LIMIT}`,
      parse: (d) => {
        const out = [];
        ((d && d.results) || []).forEach((r) => {
          if (r.source === 'wikimedia' || r.provider === 'wikimedia') return;   // already in Commons
          if (r.mature === true) return;
          const lic = licenseOf(r.license, r.license_version);
          if (!lic || !r.thumbnail || !r.foreign_landing_url) return;
          const size = thumbSize(r.width, r.height);
          out.push(Object.assign({
            title: plainText(r.title),
            pageUrl: r.foreign_landing_url,
            thumb: r.thumbnail,
            width: size.width, height: size.height,
            author: plainText(r.creator).slice(0, 120),
            licenseUrl: /^https?:\/\//.test(r.license_url || '') ? r.license_url : '',
            snippet: (r.tags || []).map((t) => t && t.name).filter(Boolean).join(' ').slice(0, 300),
            sourceId: 'openverse'
          }, lic));
        });
        return out.slice(0, LIMIT);
      }
    }
  ];

  /**
   * Scores and orders the answers of the image sources with the same scoring
   * function as the text results (title + description; ranking.js is not changed).
   *   lists     : [{ sourceId, items }] in source order
   *   qa        : Ranking.analyzeQuery(query)
   *   scoreFn   : Ranking.scoreResult
   * → one list, highest score first (same score: source order, then the source's own order);
   *   the same page twice is kept once.
   */
  function rank(lists, qa, scoreFn) {
    const all = [];
    lists.forEach((l, si) => {
      const items = l.items || [];
      items.forEach((it, i) => {
        all.push(Object.assign({}, it, { score: scoreFn({ title: it.title, snippet: it.snippet }, qa, i, items.length).score, si, pos: i }));
      });
    });
    all.sort((a, b) => b.score - a.score || a.si - b.si || a.pos - b.pos);
    const seen = new Set();
    return all.filter((x) => (seen.has(x.pageUrl) ? false : (seen.add(x.pageUrl), true)));
  }

  /** The licence as it is shown: the dictionary text when there is one, otherwise the source's short name */
  const licenseText = (x, t) => (x.licenseKey && t ? t(x.licenseKey) : x.license);

  const api = { SOURCES, LIMIT, THUMB, plainText, authorText, fileTitle, licenseOf, thumbSize, rank, licenseText };
  global.Images = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
