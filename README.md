# SearchLens: behind the scenes of a search

### 🌐 [**Try it live →**](https://seymarumeysabulbul3834-dotcom.github.io/search-lens/)

**EN** · SearchLens is a transparent meta-search engine. One query goes to 8 free, open sources at once; you get one ranked list, and you can see everything that happened behind it: which source answered how fast, how well each result matches the query (0–100% match), and how good the results really are.

**TR** · SearchLens, şeffaf bir üst arama motorudur. Tek bir arama aynı anda 8 ücretsiz, açık kaynağa gider; tek bir sıralı liste gelir ve arkasında olan her şey görünür: hangi kaynak ne kadar hızlı cevap verdi, her sonucun aramayla ne kadar eşleştiği (%0–100 eşleşme), sonuçlar gerçekte ne kadar iyi.

No installation: open the link, type a query, press Enter. Turkish and English interface, light and dark theme, phones to wide screens, installable as an app.

**Why no server and no API key?** Everything runs in your browser: SearchLens asks only public APIs that allow browser requests (CORS) without a key, so there is no server of ours, no account, no secret in the code and nothing to pay; your searches, marks and history stay in your own browser.

| Results (desktop) | Results (phone, dark theme) |
|---|---|
| ![Results on a desktop](docs/img/desktop-results.png) | ![Results on a phone, dark theme](docs/img/phone-results.png) |
| **Behind the scenes → Timeline** | **Measurement (5 rounds, per source)** |
| ![Timeline of one search](docs/img/timeline.png) | ![Measurement table](docs/img/measurement.png) |
| **Two searches compared** | **Images tab** |
| ![Comparison of two searches](docs/img/compare.png) | ![Images tab](docs/img/images.png) |

<sub>Screenshots are taken with fixed sample answers (no internet), so titles and pictures are placeholders.</sub>

**Lighthouse** (v2.0, pagespeed.web.dev, 12 Dec 2026): mobile 99 · 98 · 100 · 100, desktop 100 · 100 · 100 · 100 (Performance · Accessibility · Best practices · SEO). Details: [docs/LIGHTHOUSE.md](docs/LIGHTHOUSE.md)

## Features

**Phase 1 · Interface**
- Turkish / English interface (TR | EN, remembered); every text written by the page is translated, the results themselves are not
- **Search Insights**: a plain-language summary above the results (strong / mixed / weak, match spread, which sources brought the relevant results, tips)
- Calm home page, light and dark theme (follows the system until you choose), every text at least 4.5:1 contrast
- Works from 320 px phones to 1920 px screens without sideways scrolling

**Phase 2 · Speed and ease of use**
- One calm results column; the details live in a **Behind the scenes** drawer: Overview, Pipeline, Timeline, Sources, System log, Evaluation, History (or pinned to the sides)
- **Shareable link** (`?q=…`), back / forward between searches, **Copy link**
- **Results as they arrive**, without the list jumping while you read; a 10-minute **cache**; **Retry** only the sources that failed
- Turkish Wikidata search, a second scoring method (**BM25**) next to *Classic*
- **Installable app** (PWA): own icon, opens offline, "New version ready · Reload"

**Phase 3 · Smarter search**
- **👍 / 👎** on every result: the *real precision* and how often each scoring method agreed with you
- **Did you mean?** for words with several meanings (planet / element / god…), with the meaning's main page
- **Preview**: the Wikipedia first paragraph and picture (side panel on wide screens, inside the result on phones)

**Phase 4 · Measurement lab**
- **Measure 5×**: the same search 5 times without the cache; mean, std dev, median, fastest and slowest per source
- **Compare two searches**: figures side by side, results per source, shared results and similarity (Jaccard)
- **Download CSV** (measurement, results, comparison), Excel-safe, `;` and decimal comma in Turkish

**Phase 5 · Images and videos**
- **All · Images · Videos** tabs: pictures from Wikimedia Commons, NASA and Openverse, videos from Commons and NASA; every card shows its source, author and licence; nothing plays on the page

**Phase 6 · Server and AI** · skipped on purpose (it would need a paid service and an account)

**Phase 7 · Voice**
- **Voice search** 🎤: the browser's speech recognition in the interface language; words appear while you speak, the search starts when you stop; plain error messages (in Chrome the audio goes to Google for recognition, and the page says so)
- **Read aloud** 🔊 under every result, in the language of the text, with the best voice on the device (Enhanced / Premium / Neural first)

## Running it

There is nothing to install. The project is plain HTML + CSS + JavaScript.

**Online:** just open the [live site](https://seymarumeysabulbul3834-dotcom.github.io/search-lens/).

**Locally:** click the green **Code** button → **Download ZIP**, extract it, and open `index.html` in a browser. There is nothing to install.

## Project structure

```
search-lens/
├── index.html        → Page skeleton (which box goes where)
├── css/style.css     → Look and layout (palette, fonts, responsive grid)
├── assets/           → Logo and favicon (SVG)
├── js/lang/en.js     → English interface texts (dictionary)
├── js/lang/tr.js     → Turkish interface texts (dictionary)
├── js/i18n.js        → Language engine: TR | EN switch, translation, number/time formats
├── js/theme.js       → Light / dark theme (loaded first, in <head>)
├── js/insights.js    → Search Insights: summary of a finished search (read-only)
├── js/ranking.js     → Query analysis, match calculation (0–100%), deduplication
├── js/bm25.js        → Optional BM25 scoring (Filter → Scoring)
├── js/sources.js     → Definitions of the 8 sources
├── js/app.js         → Main logic: send requests, measure, render
├── js/share.js       → Shareable link: read / write ?q= in the address, copy the link
├── js/retry.js       → "Retry": which sources to ask again, merging their answers
├── js/cache.js       → Cache of the sources' answers (10 minutes, 30 entries, memory + sessionStorage)
├── js/stream.js      → Results as they arrive: where a new result goes without moving the list
├── js/judge.js       → 👍 / 👎: real precision and how well each scoring method guessed
├── js/senses.js      → "Did you mean?": the meanings of a search with several meanings (Wikidata; how well known = number of Wikipedias)
├── js/preview.js     → Preview: the 400 ms hover rule, Wikipedia page summaries (first paragraph + small image)
├── js/stats.js       → Statistics for the measurement lab: mean, sample std dev, median, min, max
├── js/measure.js     → Measurement lab: the same search 5 times without the cache, speed per source
├── js/compare.js     → Two searches side by side: saved records, shared results (Jaccard), the comparison view
├── js/videos.js      → Videos tab: Commons and NASA video requests and answers (same shape + length), "3:25" length format
├── js/voice.js       → Voice search: language, error messages, one listening session (speech recognition)
├── js/speak.js       → Read aloud: text cleaning, language of the text, voice choice, one reading at a time (speech synthesis)
├── js/images.js      → Images tab: Commons, NASA and Openverse requests and answers in one shape (title, page, small picture, author, licence)
├── js/csv.js         → CSV downloads (measurement, results, comparison): Excel-safe cells, `;` + decimal comma in TR, `,` + point in EN
├── js/pwa.js         → Installable app: registers the service worker, "New version ready" notice
├── manifest.json     → App name, colours and icons (for installing on a phone)
├── sw.js             → Service worker: keeps the site's own files for offline opening (never the API answers)
├── assets/icons/     → App icons (PNG, made from the logo)
├── tests/index.html  → Automated tests (open in a browser)
├── tests/dokunma-testi.py → Touch test for phones (Python + Chrome)
├── tests/duzen-testi.py   → Layout test: widths, overflow, overlap, contrast (Python + Chrome)
├── tests/e2e/             → End-to-end tests (Python + Chrome); ortak.py = shared helpers
├── tests/hepsini-calistir.py → Runs every test above and prints one summary
├── docs/             → Turkish guides (project explanation, GitHub guide, checklist, roadmap)
└── LICENSE           → MIT
```

## Languages

The interface is available in **English** (default) and **Turkish**. Use the **TR | EN** switch at the top right; the choice is saved in the browser (`localStorage`).

- Every text written by SearchLens changes language: buttons, panels, the match breakdown ("Why a 100% match?"), result labels (author, tags, word count …), tooltips and the system log. Numbers follow the language too (`1,234` / `1.234`, `68%` / `%68`).
- Switching language redraws the current page from memory. The search is **not** repeated.
- Search results themselves (titles, snippets, source names) are **never translated**; they stay in their original language.
- Match percentages do not depend on the selected language.

Texts live in `js/lang/en.js` and `js/lang/tr.js`. To change a text, edit it there; both files must have the same keys.

## Tests

Open `tests/index.html` in a browser (double-click). No installation or internet connection is needed. It checks the query analysis, the match calculation, deduplication, reading the 8 sources' responses, the language system, the shareable link, the merging of retried sources, the cache and the placing of results as they arrive.

Current status: **303 / 303 tests pass.**

Touch test for phones: `python tests/dokunma-testi.py` (needs Python 3 and Google Chrome). It opens the page as a phone (320, 360 and 390 px, touch emulation), taps "⋯", "Behind the scenes", "Filter", "More ▾", a match badge, 👍 / 👎 and the "Did you mean?" line (a meaning, its main page card, back / forward, ✕, a shared link with a meaning) the "Preview" button, the "All · Images · Videos" tabs, 🎤 and 🔊 "Read" with real touch events, and checks that each one opens, is at least 44 × 44 px (or has a 44 px tap area), and is not covered by another layer. Current status: **395 / 395 checks pass.**

Layout test: `python tests/duzen-testi.py` (Python 3 and Google Chrome, no internet). It opens the page at 21 widths from 320 to 1920 px, in Turkish + dark and English + light, in 27 states (home, results, open match breakdown, BM25, the drawer's tabs, the Evaluation tab with marks, pinned panels, menus, settings, a failed source, the notices, the "Did you mean?" line, a chosen meaning with its main page card, the extra request in Sources, and the preview: the side panel on wide screens, inside the result on narrow ones, the measurement table with all its rows open, an open comparison of two searches with long names, the Images and Videos tabs with long titles and a picture that does not load, 🎤 listening, a voice search error and 🔊 reading) and checks that nothing sticks out sideways, the top buttons do not overlap the logo or the search box, the drawer fits, and every text has at least 4.5:1 contrast. Current status: **1134 / 1134 screens pass** (takes about 8 minutes).

End-to-end tests in `tests/e2e/` (Python 3 and Google Chrome, no internet: sample answers and a local web server; Chrome is also kept from reaching any other host). Each one drives the real page like a user:

| File | What it checks |
|---|---|
| `link-ve-tekrar-dene.py` | the shareable link (`?q=`, back / forward, copy link) and "Retry" (failed sources, GitHub rate limit countdown) |
| `geldikce-ve-onbellek.py` | results as they arrive without jumping (scrolled, focused), the cache, "Search again (no cache)" |
| `bm25.py` | the BM25 choice: no new request, saved, back to Classic gives exactly the same list |
| `sekmeler-ve-ozet.py` | source tabs fit on phones (also when the phone is turned), the summary line from the cache |
| `isabet.py` | 👍 / 👎, real precision, the Evaluation tab, clearing the marks |
| `pwa.py` | the installable app from a `/search-lens/` sub-folder: service worker, manifest, icons, offline message, "New version ready" |
| `onizleme.py` | the preview with real mouse / keyboard events: 400 ms, no flicker, Esc, Behind the scenes, cache, errors |
| `olcum.py` | the measurement lab: exactly 40 requests (cache skipped), mean and std dev with fixed delays, 429 counted as "limit reached" and left out, Stop keeps the finished rounds, nothing of the search changes, TR and EN |
| `karsilastirma.py` | two searches side by side: the records, the "Compare" boxes in History (a third one is off), shared results and Jaccard worked out from the two lists, "from cache" and "not fair", "Compare with the previous search", no new request, TR and EN; the link right after the 2nd search |
| `csv.py` | the three CSV downloads caught in the page: headers and row counts, 40 raw measurement rows, `;` + decimal comma in TR and `,` + point in EN, BOM, file names, every result even with a filter on, 👍 = 1, no new request, nothing on the screen changes, the log line |
| `gorseller.py` | the Images tab: no image request in All, exactly 3 requests when Images opens and none when coming back, 10 cards (video / pdf / unknown licence / Wikimedia-from-Openverse left out), licence lines, the placeholder of a broken picture, `?tab=images` and the back button, keyboard ← →, the cache, one failing source, no images, the 8 sources' figures unchanged, Behind the scenes rows, TR and EN |
| `videolar.py` | the Videos tab: 2 requests when it opens and none when coming back, separate searches and caches for Images and Videos, 6 cards (sound / picture / unknown licence / no preview left out), length badges 0:07, 3:25, 1:02:03 (none for NASA), ▶ and no `<video>`, broken thumbnail, one failing source, no videos, `?tab=videos`, back / forward, keyboard, TR and EN |
| `sesli-arama.py` | voice search with a fake speech recognition: no button without support, words written while speaking, the final result searches, tap again / Esc / silence stop it, every error code's message, tr-TR and en-US, the log lines |
| `sesli-okuma.py` | read aloud with a fake speech synthesis: no button without support, the language of the text (tr-TR / en-US) and the voice, Stop, one reading at a time, a new search / another tab / the home page stop it, the default voice, TR and EN |

Run one: `python tests/e2e/onizleme.py`. Current status: **386 / 386 checks pass** (40 + 34 + 12 + 22 + 15 + 22 + 26 + 35 + 29 + 29 + 35 + 34 + 35 + 18).

**Everything with one command:** `python tests/hepsini-calistir.py` runs the unit tests, the touch test, the layout test and every end-to-end test one after another and prints one summary (about 15 minutes; `--hizli` skips the layout test, about 3 minutes). Exit code 0 = everything passed.

## Sources (free, no API key required)

| Source | What it searches | Host |
|---|---|---|
| Wikipedia (TR) | Turkish encyclopedia | tr.wikipedia.org |
| Wikipedia (EN) | English encyclopedia | en.wikipedia.org |
| Wikidata | Concepts / entities | wikidata.org |
| Hacker News | Tech news | hn.algolia.com |
| Open Library | Books | openlibrary.org |
| GitHub | Code repositories | api.github.com |
| Stack Overflow | Programming Q&A | api.stackexchange.com |
| Crossref | Academic papers | api.crossref.org |

Image sources (Images tab only; also free, no key):

| Source | What it searches | Host |
|---|---|---|
| Wikimedia Commons | Freely licensed media files (pictures only; no safe-search filter) | commons.wikimedia.org |
| NASA | NASA Image and Video Library (pictures; "generally public domain") | images-api.nasa.gov |
| Openverse | Openly licensed pictures (mature content off; results from Wikimedia are left out) | api.openverse.org |

Video sources (Videos tab only; also free, no key):

| Source | What it searches | Host |
|---|---|---|
| Wikimedia Commons | `<query> filetype:video`: video files and Ogg videos, with their length | commons.wikimedia.org |
| NASA | NASA Image and Video Library, `media_type=video` (no length given) | images-api.nasa.gov |

Internet Archive is not used (no content filter).

> Openverse without a key: 100 requests a minute and 1000 a day per user.

> Without logging in, GitHub accepts about **10 searches per minute**. If you search faster than that you will see a "rate limit" error. This is expected behavior, not a bug.

## How the metrics are calculated

**Timing** uses `performance.now()`. Each request is split into:
1. *Waiting + first byte*: request sent → first response headers received
2. *Download*: full response body received
3. *Processing*: JSON parsed and normalized into a common result format

**Parallel speed-up** = (sum of all source durations) ÷ (actual elapsed time)

**Match (0–100%):** each result gets a match percentage; the parts below add up to it ("Why a 100% match?" on every result shows them). Results are sorted by **Best match**.

| Component | Max |
|---|---|
| Query terms in the title | 45 |
| Query terms in the snippet | 20 |
| Exact phrase match | 15 |
| Title starts with the query | 10 |
| Position in the source's own ranking | 10 |

Words with suffixes (*cat → cats*) get 0.75 credit and one-letter typos get 0.5. Turkish characters are folded (ç→c, ş→s, ı→i), so Turkish queries work as well.

**Estimated precision** = share of results with a match of 50% or more (**Strong matches only (≥ 50%)** shows just these). This is an **estimate**: true accuracy would require humans to label each result. That is what 👍 / 👎 does: **real precision** = 👍 / (👍 + 👎) among the marked results, shown next to the estimate. Each mark is also compared with the match's guess (match ≥ 50% → relevant) for both methods: true / false positives and negatives and the agreement rate.

## Adding a new source

Add an object with the same shape to the `SOURCES` list in `js/sources.js`:

```js
{
  id: 'example', name: 'Example', host: 'api.example.com', color: '#888888',
  note: 'Description',
  buildUrl: (q) => `https://api.example.com/search?q=${encodeURIComponent(q)}`,
  parse: (d) => ({
    totalHits: d.total,
    items: d.results.map((r) => ({ title: r.name, url: r.link, snippet: r.text, meta: '' }))
  })
}
```

The API must support **CORS**, otherwise the browser will block the request.

Optional, for the Turkish / English interface: `noteKey` on the source and `snippetKey` / `metaParts` on each result let labels written by SearchLens (e.g. "Author: …") be shown in the selected language. See the existing sources in `js/sources.js` for examples. Without them, the plain `note`, `snippet` and `meta` texts are shown.

## Version history

| Version | What came |
|---|---|
| v1.0 | Phase 1: Turkish / English interface, Search Insights, dark theme, phones and tablets |
| v1.1 | Calm single-column layout and the Behind the scenes drawer; calm design |
| v1.1.1 | Phone fix: taps on "⋯" and "Behind the scenes" |
| v1.2 | Shareable link, Retry, results as they arrive, cache |
| v1.3 | Turkish Wikidata, BM25, installable app (PWA) |
| v1.4 | 👍 / 👎 real precision, "Did you mean?", preview |
| v1.5 | Measurement lab, comparing two searches, CSV download |
| v1.6 | Images and Videos tabs |
| v1.7 | Voice search and read aloud |
| v2.0 | Final release: better voice choice, this README and new screenshots |
| v2.1 | Gemini-like colours (blue accent, purple icons, gradient logo, new app icons) and "match" instead of "score": "100% match", "Why a 100% match?", "Best match", "Strong matches only (≥ 50%)", "Avg match" (same calculation and threshold) |

The full roadmap (in Turkish) is in [docs/YOL_HARITASI.md](docs/YOL_HARITASI.md); the manual checklist in [docs/KONTROL_LISTESI.md](docs/KONTROL_LISTESI.md).

## Design

- Style: minimal / Swiss, light and dark theme (every colour is a CSS token; the dark theme only changes the tokens)
- Palette (v2.1, Gemini-like light theme): page `#F8FAFD`, cards `#FFFFFF`, search box / hover `#F0F4F9`, accent `#0B57D0` (hover `#0842A0`), purple `#9B72CB` (icons) / `#7248B9` (text), text `#1F1F1F` / `#444746`, borders `#E1E5EA` / `#C4C7C5`; dark theme `#131314` / `#1E1F20` / `#E3E3E3`
- Logo: the magnifier and the word "SearchLens" in the gradient `#4285F4 → #9B72CB → #D96570`
- Fonts: IBM Plex Sans + JetBrains Mono
- Accessible: 4.5:1 text contrast in both themes, visible focus rings, keyboard shortcut `/`, reduced-motion support
- Responsive: checked from 320 px to 1920 px with no sideways scrolling

## License

MIT
