/* =========================================================================
   videos.js — Phase 5b: the video sources of the "Videos" tab
   -------------------------------------------------------------------------
   Two free sources without an API key that allow requests from the browser
   (CORS), checked on the real internet before this file was written:
     Wikimedia Commons  commons.wikimedia.org  search "<query> filetype:video";
                        the length comes with iiprop=size ("duration", seconds)
     NASA               images-api.nasa.gov    media_type=video; no length in the answer
   (Internet Archive is not used: it has no content filter.)

   Same result shape as js/images.js, plus duration (seconds, or null):
     { title, pageUrl, thumb, width, height, duration, author, license, licenseKey,
       licenseUrl, snippet, sourceId }
   Licence rules as in 5a: Commons without a licence → left out; NASA → the fixed
   "NASA — generally public domain". Commons: only videos — a video/* type, or
   application/ogg that Commons marks as VIDEO (.ogv files; .ogg sound files are AUDIO).

   Pure functions; uses the helpers of js/images.js (loaded before this file).
   ========================================================================= */

(function (global) {
  'use strict';

  const I = global.Images;
  const enc = encodeURIComponent;
  const LIMIT = 20;

  /** Seconds → "0:07", "3:25", "1:02:03"; '' when unknown */
  function formatDuration(sec) {
    sec = Number(sec);
    if (!(sec > 0) || !isFinite(sec)) return '';
    const s = Math.max(1, Math.round(sec));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    const two = (n) => String(n).padStart(2, '0');
    return h ? `${h}:${two(m)}:${two(r)}` : `${m}:${two(r)}`;
  }

  /** Is this Commons file a video? video/*, or Ogg that Commons calls VIDEO */
  const isVideo = (ii) => /^video\//.test(ii.mime || '') || (ii.mime === 'application/ogg' && ii.mediatype === 'VIDEO');

  const SOURCES = [
    {
      id: 'commons', name: 'Wikimedia Commons', host: 'commons.wikimedia.org', color: '#3366CC',
      buildUrl: (q) =>
        `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${enc(q + ' filetype:video')}` +
        `&gsrlimit=${LIMIT}&prop=imageinfo&iiprop=url|size|mime|mediatype|extmetadata&iiurlwidth=${I.THUMB}&format=json&origin=*`,
      parse: (d) => {
        const pages = Object.values((d && d.query && d.query.pages) || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
        const out = [];
        pages.forEach((p) => {
          const ii = p.imageinfo && p.imageinfo[0];
          if (!ii || !isVideo(ii) || !ii.thumburl) return;
          const m = ii.extmetadata || {};
          const v = (k) => (m[k] && m[k].value != null ? String(m[k].value) : '');
          const lic = I.plainText(v('LicenseShortName'));
          if (!lic) return;
          const pd = /^public domain$/i.test(lic);
          out.push({
            title: I.fileTitle(p.title),
            pageUrl: ii.descriptionurl || `https://commons.wikimedia.org/wiki/${enc(String(p.title || '').replace(/ /g, '_'))}`,
            thumb: ii.thumburl,
            width: ii.thumbwidth || null, height: ii.thumbheight || null,
            duration: ii.duration > 0 ? +ii.duration : null,
            author: I.authorText(v('Artist')),
            license: pd ? 'Public domain' : lic, licenseKey: pd ? 'img.licPd' : undefined,
            licenseUrl: /^https?:\/\//.test(v('LicenseUrl')) ? v('LicenseUrl') : '',
            snippet: I.plainText(v('ImageDescription')).slice(0, 300),
            sourceId: 'commons'
          });
        });
        return out.slice(0, LIMIT);
      }
    },
    {
      id: 'nasa', name: 'NASA', host: 'images-api.nasa.gov', color: '#0B3D91',
      buildUrl: (q) => `https://images-api.nasa.gov/search?q=${enc(q)}&media_type=video`,
      parse: (d) => {
        const out = [];
        ((d && d.collection && d.collection.items) || []).forEach((it) => {
          const x = (it.data || [])[0] || {};
          const prev = (it.links || []).find((l) => l.rel === 'preview' && l.render === 'image') || null;
          if (!x.nasa_id || !prev || !prev.href || (x.media_type && x.media_type !== 'video')) return;
          const size = I.thumbSize(prev.width, prev.height);
          out.push({
            title: I.plainText(x.title) || x.nasa_id,
            pageUrl: `https://images.nasa.gov/details/${enc(x.nasa_id)}`,
            thumb: prev.href,
            width: size.width, height: size.height,
            duration: null,                                   // NASA's search answer has no length
            author: I.plainText(x.photographer || x.secondary_creator || x.center || '').slice(0, 120),
            license: 'NASA — generally public domain', licenseKey: 'img.licNasa', licenseUrl: '',
            snippet: I.plainText(x.description).slice(0, 300),
            sourceId: 'nasa'
          });
        });
        return out.slice(0, LIMIT);
      }
    }
  ];

  const api = { SOURCES, LIMIT, formatDuration, isVideo, rank: I.rank, licenseText: I.licenseText };
  global.Videos = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
