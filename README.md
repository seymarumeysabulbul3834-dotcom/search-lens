# SearchLens: behind the scenes of a search

### 🌐 [**Try it live →**](https://seymarumeysabulbul3834-dotcom.github.io/search-lens/)

No installation needed: open the link, type a query and press Enter.

SearchLens is a transparent **meta-search engine**. When you type a query and press Enter, it searches 8 public sources in parallel. Besides the results, it shows what happened behind the scenes:

- **Which sites** were queried (Wikipedia, Wikidata, GitHub, Stack Overflow, ...)
- **How many milliseconds** each one took, split into waiting, download and processing time
- **How many results** each source returned, and how many total matches it has
- A **relevance score (0–100)** for every result, with a breakdown of how it was calculated
- An **estimated precision** (the share of relevant results), and a **real precision** from your own 👍 / 👎 marks
- The duration of every **pipeline stage**
- A live **system log** in a terminal-style panel
- **Search history**, so you can compare searches
- **Search Insights**: a plain-language summary above the results (how good the results look, the score distribution, which sources brought the relevant results, suggestions)
- A **Turkish / English interface** (TR | EN switch at the top right; the choice is remembered)
- A **light and dark theme** (moon / sun button; follows the system setting until you choose)
- A layout that works on **phones, tablets and desktops** without sideways scrolling
- A **shareable link**: after a search the address becomes `?q=...`; opening such a link runs the search, and the browser's back / forward buttons move between searches. **Copy link** is in the **⋯** menu
- **Results as they arrive**: every source's results appear as soon as it answers ("23 results · waiting for 3 sources"); the list does not jump while you read (scrolled down or a result in focus), and the full sort is done when it will not move what you look at. *Time to first result* is in the Overview
- A short **cache** (10 minutes, at most 30 answers, kept per source): repeating a search or going back is instant. Answers from the cache are marked "cache" in Behind the scenes and are not counted as network time. **Search again (no cache)** is in the **⋯** menu
- **Retry** for sources that failed: only the sources that gave an error or ran out of time are asked again, and their results are merged into the list (after GitHub's rate limit it waits 60 seconds and shows the seconds left)
- **👍 / 👎 on every result**: mark a result relevant or not. The marks are remembered per search, never change the scores or the order, and give the *real precision* and how often each scoring method (Classic and BM25) guessed the same as you. **Details** shows it for the current search; **Behind the scenes → Evaluation** shows the totals, a 2 × 2 table for each method, the marked searches and **Clear marks**
- **Installable on phones** (PWA): "Add to Home screen" gives SearchLens its own icon and a full-screen window. The site's own files are kept for offline opening (network first, so nobody is stuck on an old version); a search without internet shows a plain "No internet connection" notice, and a new release shows "New version ready · Reload"
- **Images tab** (**All · Images** above the results): pictures from Wikimedia Commons, NASA and Openverse in a grid (2 columns on phones, 3 on tablets, 4 on computers). Every card shows its source, author and licence (licence linked when there is a link); a picture without a known licence is not shown. The image search starts only when the tab is opened, is cached separately, has its own rows in Behind the scenes, and never changes the 8 sources' figures. `?tab=images` makes the tab part of the shared link
- **Videos tab** (**All · Images · Videos**): videos from Wikimedia Commons and NASA in the same grid, with ▶ and the length in the corner (e.g. 3:25; Commons only, NASA gives no length). Nothing plays on the page (no player, no autoplay): a card opens the video's page at the source in a new tab. Same rules as the Images tab: searched only when opened, its own cache (`al.videoCache`), its own rows in Behind the scenes, `?tab=videos`
- **Voice search** (🎤 in the search box): the browser's own speech recognition, in the interface language (tr-TR / en-US). Words appear in the box while you speak and the search starts when the sentence is final; tap again, Esc or 8 s of silence stops it. Plain error messages (no microphone permission, nothing heard, no internet, no microphone). The button is shown only where the browser supports it; in Chrome the audio is sent to Google for recognition, and the page says so once
- **Read aloud** (🔊 "Read" under every result): the browser's own voice reads the title and the description, in the language of the text (Turkish Wikipedia or Turkish letters → Turkish, otherwise English; the default voice when there is none for that language). One reading at a time; another result, a new search, another tab or the home page stops it
- Two **scoring methods** under **Filter → Scoring**: *Classic* (the default) and *BM25*, a standard information-retrieval formula. Switching re-scores the same results without a new search, and the score breakdown explains BM25 term by term. A comparison on real searches is in `docs/PUANLAMA_KARSILASTIRMA.md` (Turkish)

The home page is a clean, centered search page. After a search, the results page is a single, calm column: the source tabs, a one-line summary (Strong / Mixed / Weak results, result count, time, estimated precision) and the results. Everything else (overview, processing pipeline, timeline, source report, system log, evaluation, history) lives in a **Behind the scenes** drawer that slides in from the right (from the bottom on phones). **Pin panels to the sides** brings back the detailed three-column layout.

The design is calm on purpose: an off-white page, grey text and one soft accent colour (light and dark themes, every text at least 4.5:1 contrast). A result shows its source and address, title and a two-line snippet; the score is a small number that opens the score breakdown. Sort and "Relevant only" are behind **Filter**, less common sources behind **More**, and language, theme and help behind the **⋯** menu.

![screenshot](screenshot.png)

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
├── js/ranking.js     → Query analysis, relevance scoring, deduplication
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

- Every text written by SearchLens changes language: buttons, panels, the score breakdown, result labels (author, tags, word count …), tooltips and the system log. Numbers follow the language too (`1,234` / `1.234`, `68%` / `%68`).
- Switching language redraws the current page from memory. The search is **not** repeated.
- Search results themselves (titles, snippets, source names) are **never translated**; they stay in their original language.
- Relevance scores do not depend on the selected language.

Texts live in `js/lang/en.js` and `js/lang/tr.js`. To change a text, edit it there; both files must have the same keys.

## Tests

Open `tests/index.html` in a browser (double-click). No installation or internet connection is needed. It checks the query analysis, the relevance score, deduplication, reading the 8 sources' responses, the language system, the shareable link, the merging of retried sources, the cache and the placing of results as they arrive.

Current status: **301 / 301 tests pass.**

Touch test for phones: `python tests/dokunma-testi.py` (needs Python 3 and Google Chrome). It opens the page as a phone (320, 360 and 390 px, touch emulation), taps "⋯", "Behind the scenes", "Filter", "More ▾", a score, 👍 / 👎 and the "Did you mean?" line (a meaning, its main page card, back / forward, ✕, a shared link with a meaning) the "Preview" button, the "All · Images · Videos" tabs, 🎤 and 🔊 "Read" with real touch events, and checks that each one opens, is at least 44 × 44 px (or has a 44 px tap area), and is not covered by another layer. Current status: **395 / 395 checks pass.**

Layout test: `python tests/duzen-testi.py` (Python 3 and Google Chrome, no internet). It opens the page at 21 widths from 320 to 1920 px, in Turkish + dark and English + light, in 27 states (home, results, open score, BM25, the drawer's tabs, the Evaluation tab with marks, pinned panels, menus, settings, a failed source, the notices, the "Did you mean?" line, a chosen meaning with its main page card, the extra request in Sources, and the preview: the side panel on wide screens, inside the result on narrow ones, the measurement table with all its rows open, an open comparison of two searches with long names, the Images and Videos tabs with long titles and a picture that does not load, 🎤 listening, a voice search error and 🔊 reading) and checks that nothing sticks out sideways, the top buttons do not overlap the logo or the search box, the drawer fits, and every text has at least 4.5:1 contrast. Current status: **1134 / 1134 screens pass** (takes about 8 minutes).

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

Video sources (Videos tab only): Wikimedia Commons (`<query> filetype:video`; video files and Ogg videos, length included) and NASA (`media_type=video`; no length). Internet Archive is not used (no content filter).

> Openverse without a key: 100 requests a minute and 1000 a day per user.

> Without logging in, GitHub accepts about **10 searches per minute**. If you search faster than that you will see a "rate limit" error. This is expected behavior, not a bug.

## How the metrics are calculated

**Timing** uses `performance.now()`. Each request is split into:
1. *Waiting + first byte*: request sent → first response headers received
2. *Download*: full response body received
3. *Processing*: JSON parsed and normalized into a common result format

**Parallel speed-up** = (sum of all source durations) ÷ (actual elapsed time)

**Relevance score (0–100):**

| Component | Max |
|---|---|
| Query terms in the title | 45 |
| Query terms in the snippet | 20 |
| Exact phrase match | 15 |
| Title starts with the query | 10 |
| Position in the source's own ranking | 10 |

Words with suffixes (*cat → cats*) get 0.75 credit and one-letter typos get 0.5. Turkish characters are folded (ç→c, ş→s, ı→i), so Turkish queries work as well.

**Estimated precision** = share of results scoring ≥ 50. This is an **estimate**: true accuracy would require humans to label each result. That is what 👍 / 👎 does: **real precision** = 👍 / (👍 + 👎) among the marked results, shown next to the estimate. Each mark is also compared with the score's guess (score ≥ 50 → relevant) for both methods: true / false positives and negatives and the agreement rate.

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

## Status and roadmap

- **Phase 1 (interface) is complete:** 1a bilingual interface, 1b Search Insights, 1c simpler home page and dark theme, 1d phones and tablets.
- It is on the `asama-1` branch and not yet merged into `main`, so the live site does not have it yet.
- Next: Phase 2 (speed and accuracy).

The full roadmap (in Turkish) is in [docs/YOL_HARITASI.md](docs/YOL_HARITASI.md).

## Design

- Style: minimal / Swiss, light and dark theme (every colour is a CSS token; the dark theme only changes the tokens)
- Palette: `#CEBEBE` `#ECE2D0` `#D5B9B2` `#A26769` `#6D2E46`
- Fonts: IBM Plex Sans + JetBrains Mono
- Accessible: 4.5:1 text contrast in both themes, visible focus rings, keyboard shortcut `/`, reduced-motion support
- Responsive: checked from 320 px to 1920 px with no sideways scrolling

## License

MIT
