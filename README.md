# SearchLens: behind the scenes of a search

### 🌐 [**Try it live →**](https://seymarumeysabulbul3834-dotcom.github.io/search-lens/)

No installation needed: open the link, type a query and press Enter.

SearchLens is a transparent **meta-search engine**. When you type a query and press Enter, it searches 8 public sources in parallel. Besides the results, it shows what happened behind the scenes:

- **Which sites** were queried (Wikipedia, Wikidata, GitHub, Stack Overflow, ...)
- **How many milliseconds** each one took, split into waiting, download and processing time
- **How many results** each source returned, and how many total matches it has
- A **match rating (0–100%)** for every result, with a breakdown of how it was calculated
- An **estimated precision** (the share of relevant results)
- The duration of every **pipeline stage**
- A live **system log** in a terminal-style panel
- **Search history**, so you can compare searches

The home page is a clean, centered search page. After a search, results sit in the middle column, the overview and pipeline sit on the left, and the timeline, source report and system log sit in a tabbed panel on the right.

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
├── js/ranking.js     → Query analysis, relevance scoring, deduplication
├── js/sources.js     → Definitions of the 8 sources
├── js/app.js         → Main logic: send requests, measure, render
├── docs/             → Turkish guides (project explanation, GitHub guide)
└── LICENSE           → MIT
```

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

> Without logging in, GitHub accepts about **10 searches per minute**. If you search faster than that you will see a "rate limit" error. This is expected behavior, not a bug.

## How the metrics are calculated

**Timing** uses `performance.now()`. Each request is split into:
1. *Waiting + first byte*: request sent → first response headers received
2. *Download*: full response body received
3. *Processing*: JSON parsed and normalized into a common result format

**Parallel speed-up** = (sum of all source durations) ÷ (actual elapsed time)

**Match (0–100%):**

| Component | Max |
|---|---|
| Query terms in the title | 45 |
| Query terms in the snippet | 20 |
| Exact phrase match | 15 |
| Title starts with the query | 10 |
| Position in the source's own ranking | 10 |

Words with suffixes (*cat → cats*) get 0.75 credit and one-letter typos get 0.5. Turkish characters are folded (ç→c, ş→s, ı→i), so Turkish queries work as well.

**Estimated precision** = share of results with a match of ≥ 50%. This is an **estimate**: true accuracy would require humans to label each result.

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

## Design

- Style: minimal / Swiss, light theme
- Palette: Gemini-inspired, a `#4285F4` → `#9B72CB` → `#D96570` gradient with `#0B57D0` primary blue on light `#F8FAFD` / `#F0F4F9` surfaces
- Fonts: IBM Plex Sans + JetBrains Mono
- Accessible: 4.5:1 text contrast, visible focus rings, keyboard shortcut `/`, reduced-motion support

## License

MIT
