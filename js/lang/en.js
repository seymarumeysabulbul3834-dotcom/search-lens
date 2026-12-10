/* =========================================================================
   lang/en.js — English dictionary (default language)
   -------------------------------------------------------------------------
   Every interface text has a key. The page and the code ask for a key,
   js/i18n.js returns the text in the selected language.

   Rules:
     - Keys are the same in en.js and tr.js (tests/index.html checks this).
     - {name} is a placeholder, filled in by the code: t('x', { name: 5 }).
     - { one: ..., other: ... } is a plural form, chosen by the number {n}.
       (Turkish does not pluralize after a number, so tr.js uses plain text.)
     - Keys ending in "Html" may contain markup. The code escapes every
       value it puts into the placeholders.
     - Results coming from the sources (titles, snippets) are NEVER
       translated. Only the interface around them is.
   ========================================================================= */

(function (global) {
  'use strict';

  const en = {
    // ---------- Page ----------
    'page.title': 'SearchLens: behind the scenes of a search',
    'page.titleSearch': '{q} – SearchLens',
    'page.description': 'A transparent meta-search engine that shows what happens behind the scenes of every search.',
    'a11y.skip': 'Skip to search',

    // ---------- Top navigation and language switch ----------
    'nav.label': 'Main',
    'nav.how': 'How it works',
    'nav.github': 'GitHub',
    'nav.more': 'More options',
    'nav.copyLink': 'Copy link',
    'nav.searchFresh': 'Search again (no cache)',
    'scoring.label': 'Scoring',
    'scoring.classic': 'Classic',
    'scoring.bm25': 'BM25',
    'log.scoring': 'Scoring method: {name}',
    'bm25.term': 'Term “{term}”',
    'bm25.detail': 'in title {title}×, in snippet {snippet}× · rarity (idf) {idf} · length effect ×{len}',
    'bm25.note': 'BM25: each term adds points by how often it appears (each repeat adds less), how rare it is among this search\'s results, and how long the text is. A term once in an average-length title gets its full share; the total is capped at 100, and results that tie are ordered by their raw BM25 value.',
    'share.copied': 'Copied',
    'net.offline': 'No internet connection',
    'net.offlineHint': 'Search again when you are back online.',
    'log.offline': 'No internet connection: the search was not started',
    'pwa.ready': 'New version ready',
    'pwa.reload': 'Reload',
    'share.failed': 'Could not copy the link',
    'lang.label': 'Language',
    'lang.changed': 'Language: {name}',
    'footer.tagline': 'SearchLens · a transparent meta-search engine',
    'dialog.title': 'How does it work?',

    // ---------- Search box and home page ----------
    'brand.home': 'SearchLens home',
    'search.label': 'Search query',
    'search.placeholder': 'Search Wikipedia, GitHub, papers, books…',
    'search.clear': 'Clear search',
    'search.submit': 'Search',
    'home.search': 'SearchLens Search',
    'home.go': 'Search',
    'home.surprise': 'Surprise me',
    'home.examplesLabel': 'Example searches',
    'home.try': 'Try:',
    'home.recent': 'Recent',
    'home.tagline': 'Search 8 open sources at once, and see how every result is ranked.',
    'theme.toDark': 'Switch to dark theme',
    'theme.toLight': 'Switch to light theme',
    'home.examples': ['Turing machine', 'operational amplifier', 'artificial intelligence', 'affine transformation', 'linux kernel', 'quantum computing', 'binary search tree'],

    // ---------- Settings ----------
    'settings.sources': 'Sources',
    'settings.timeout': 'Timeout',
    'settings.secondsOption': '{s} s',
    'settings.summary': { one: '{n} source · {s} s timeout', other: '{n} sources · {s} s timeout' },

    // ---------- Status light ----------
    'status.ready': 'System ready',
    'status.searching': 'Searching…',
    'status.searchingTime': 'Searching… {t}',
    'status.done': 'Last search took {t}',
    'status.retrying': 'Retrying…',
    'status.retried': 'Retry finished: {ok}/{n} sources answered',
    'retry.btn': 'Retry ({n})',
    'results.liveN': { one: '{n} result', other: '{n} results' },
    'results.liveWait': { one: 'waiting for {n} source', other: 'waiting for {n} sources' },
    'cache.ageNow': 'just now',
    'cache.ageMin': { one: '{n} min ago', other: '{n} min ago' },
    'badge.cache': 'cache',
    'legend.cache': 'From cache',
    'tip.cached': 'From the cache: saved {age}',
    'tip.cacheNote': 'No network request; not counted in the network times',
    'src.cachedNote': 'From the cache (saved {age}); no network request was made',
    'kpi.firstResult': 'Time to first result',
    'kpi.firstResultSub': 'until the first results were on screen',
    'kpi.fromCache': '{n} from the cache',
    'kpi.noNetwork': 'no network request (all from the cache)',
    'retry.wait': 'Retry ({n}) · {s} s',
    'retry.one': 'Retry',
    'retry.oneWait': 'Retry · {s} s',
    'retry.title': 'Ask only the sources that failed again',
    'retry.rateTitle': 'Rate limit: you can retry in {s} s',

    // ---------- Results page: toolbar ----------
    'results.tabsLabel': 'Filter results by source',
    'results.sortLabel': 'Sort by',
    'results.sortScore': 'Sort: relevance',
    'results.sortSource': 'Sort: source',
    'results.onlyRelevant': 'Relevant only (≥ {n})',
    'filter.all': 'All',
    'filter.more': 'More',
    'filter.moreLabel': 'More sources',

    // ---------- Results page: list ----------
    'results.searchingN': 'Searching {n} sources…',
    'results.statsHtml': '<b>{n}</b> results from <b>{ok} of {total}</b> sources (<span class="num">{sec}</span> seconds) · estimated precision <b>{prec}</b>',
    'results.emptyFilter': 'No results for this filter.',
    'results.empty': 'No results found. Try a shorter query or another language.',
    'results.alsoIn': 'also in: {list}',
    'results.matchedName': 'matched name:',
    'results.why': 'Why {n} points?',
    'results.score': 'score',
    'results.filterBtn': 'Filter',
    'results.statsShort': { one: '{n} result · {sec} s', other: '{n} results · {sec} s' },
    'results.statsCached': { one: '{n} result · from cache', other: '{n} results · from cache' },
    'results.sourceRank': 'Rank in source: #{n}',
    'results.scoreTitle': 'Relevance score (0–100)',

    // ---------- Panels ----------
    'side.overviewLabel': 'Search overview',
    'side.behindLabel': 'Behind the scenes',
    'panel.overview': 'Overview',
    'panel.pipeline': 'Processing pipeline',
    'panel.history': 'Search history',
    'insights.title': 'Search Insights',
    'drawer.pin': 'Pin panels to the sides',
    'tab.overview': 'Overview',
    'tab.pipeline': 'Pipeline',
    'tab.history': 'History',
    'history.empty': 'No searches yet.',
    'settings.open': 'Search settings',
    'insights.hide': 'Hide details',
    'insights.show': 'Details',
    'insights.verdict.strong': 'Strong results',
    'insights.verdict.mixed': 'Mixed results',
    'insights.verdict.weak': 'Weak results',
    'insights.verdict.none': 'No results',
    'insights.summary': { one: '{rel} of {n} result looks relevant (score ≥ {th}).', other: '{rel} of {n} results look relevant (score ≥ {th}).' },
    'insights.top': 'Best score: {s}',
    'insights.confirmed': { one: '{n} result was found by more than one source.', other: '{n} results were found by more than one source.' },
    'insights.dist': 'Score distribution',
    'insights.band.high': 'High (≥ 70)',
    'insights.band.mid': 'Medium (50–69)',
    'insights.band.low': 'Low (< 50)',
    'insights.bestSources': 'Most relevant sources',
    'insights.bestCount': '{n} relevant',
    'insights.showOnly': 'Show only {name} results',
    'insights.noBest': 'No source returned a relevant result.',
    'insights.query': 'Searched for',
    'insights.ignored': 'Ignored common words: {list}',
    'insights.sourcesLine': '{ok} of {total} sources answered',
    'insights.noAnswer': 'No answer: {list}',
    'insights.tips': 'Suggestions',
    'insights.tip.none': 'Try fewer words, check the spelling, or search in English.',
    'insights.tip.rateLimit': 'A source refused the request because of its rate limit. Wait a minute and search again for complete results.',
    'insights.tip.failed': 'Some sources did not answer, so the results may be incomplete. Searching again may help.',
    'insights.tip.long': 'Long queries match fewer titles. Try the 2–3 most important words.',
    'insights.tip.weak': 'Few results match well. Try more specific words or check the spelling.',
    'insights.tip.filter': 'Turn on “Relevant only” to hide the weaker results.',
    'common.clear': 'Clear',
    'common.close': 'Close',
    'common.yes': 'Yes',
    'common.no': 'No',
    'common.untitled': '(untitled)',
    'common.unknown': 'unknown',

    // ---------- Overview cards (KPIs) ----------
    'kpi.totalTime': 'Total time',
    'kpi.totalTimeSub': 'Network {net} · other {other}',
    'kpi.unique': 'Unique results',
    'kpi.uniqueSub': '{n} duplicates merged',
    'kpi.precision': 'Estimated precision',
    'kpi.precisionSub': '{n} results ≥ {th} points',
    'kpi.sources': 'Sources succeeded',
    'kpi.sourcesAll': 'All sources responded',
    'kpi.sourcesPartial': 'Some sources did not respond',
    'kpi.speedup': 'Parallel speed-up',
    'kpi.speedupSub': 'Sequentially ≈ {t}',
    'kpi.fastest': 'Fastest source',
    'kpi.fastestSub': '{t} · slowest: {name} ({t2})',
    'tone.high': 'high',
    'tone.medium': 'medium',
    'tone.low': 'low',
    'tone.all': 'all',
    'tone.partial': 'partial',

    // ---------- Processing pipeline ----------
    'stage.analysis': 'Query analysis',
    'stage.analysisDetail': '{words} words → {terms} terms',
    'stage.dispatch': 'Request dispatch',
    'stage.dispatchDetail': '{n} requests started at once',
    'stage.wait': 'Waiting for responses',
    'stage.waitDetail': 'set by the slowest source',
    'stage.merge': 'Merge + deduplicate',
    'stage.mergeDetail': '{raw} → {unique}',
    'stage.rank': 'Score + rank',
    'stage.rankDetail': '{n} results ranked',
    'stage.render': 'Render',
    'stage.renderDetail': 'tables, chart and results',
    'stage.retry': 'Retry',
    'stage.retryDetail': '{ok}/{n} sources answered',

    // ---------- Search history ----------
    'history.again': 'Run this search again',
    'history.line': '{n} results · precision {p} · {ok} sources · {time}',

    // ---------- Right panel tabs ----------
    'tab.timeline': 'Timeline',
    'tab.sources': 'Sources',
    'tab.log': 'System log',
    'legend.wait': 'Waiting + first byte',
    'legend.download': 'Download',
    'legend.processing': 'Processing',
    'legend.error': 'Error',
    'timeline.inFlight': 'Requests in flight…',

    // ---------- Timeline tooltip ----------
    'tip.started': 'Started at: +{t}',
    'tip.wait': 'Waiting + first byte: {t}',
    'tip.download': 'Download: {t} ({size})',
    'tip.processing': 'Processing: {t}',
    'tip.netHidden': 'DNS/TCP/TLS: hidden by the server',
    'tip.total': 'Total: {t}',

    // ---------- Sources tab ----------
    'badge.pending': 'pending',
    'badge.ok': 'success',
    'badge.timeout': 'timeout',
    'badge.error': 'error',
    'src.http': 'HTTP',
    'src.firstByte': '1st byte',
    'src.size': 'Size',
    'src.results': 'Results',
    'src.matches': 'Matches',
    'src.avgScore': 'Avg score',
    'src.relevant': 'Relevant',
    'src.server': 'Server',

    // ---------- Errors ----------
    'error.noSource': 'Select at least one source.',
    'error.timeout': 'No response within {s} s',
    'error.network': 'Network/CORS error (server unreachable)',
    'error.http': 'HTTP {code}',
    'error.rateLimit': '(rate limit hit, wait a bit and retry)',

    // ---------- System log ----------
    'log.started': 'System started · {n} sources loaded · platform: {p}',
    'log.clock': 'Clock source: performance.now() (precision ≈ {p})',
    'log.clockMicro': 'microseconds',
    'log.clockMilli': 'milliseconds',
    'log.newSearch': '──────── new search: "{q}" ────────',
    'log.queryAnalysis': 'Query analysis: normalized="{norm}" · terms=[{terms}]',
    'log.stopwordsRemoved': 'stopwords removed=[{list}]',
    'log.dispatch': 'Dispatching parallel requests to {n} sources (timeout {ms} ms)',
    'log.requestSent': 'GET {host} → request sent',
    'log.rateRemaining': '{host}: requests remaining = {n}',
    'log.quotaRemaining': '{host}: daily quota remaining = {n}',
    'log.response': '{host} ← {http} · {size} · {results} · {t}',
    'log.timeout': '{host} ✕ timeout ({ms} ms)',
    'log.error': '{host} ✕ {error}',
    'log.merge': 'Merge: {raw} raw results → {unique} unique ({removed} duplicates removed)',
    'log.ranking': 'Ranking: sorted by relevance score · {rel}/{n} results ≥ {th} points',
    'log.done': 'Done: total {t} · {ok}/{n} sources succeeded',
    'log.retry': 'Retry: only the sources that failed ({list})',
    'log.cacheHit': '{host}: from the cache ({results}, saved {age}), no request sent',

    // ---------- Score breakdown ("Why N points?") ----------
    'score.titleTerms': 'Term coverage in title',
    'score.titleTermsDetail': '{hits}/{n} terms in title',
    'score.snippetTerms': 'Term coverage in snippet',
    'score.snippetTermsDetail': '{hits}/{n} terms in snippet',
    'score.phrase': 'Exact phrase match',
    'score.phraseTitle': 'Exact phrase appears in title',
    'score.phraseSnippet': 'Exact phrase appears in snippet',
    'score.phraseNone': 'Exact phrase not found',
    'score.matchedUsed': 'Wikidata found this result by the name “{name}”, so it was scored with that name as its title.',
    'score.startsWith': 'Title starts with query',
    'score.rank': "Source's own ranking",
    'score.rankDetail': 'Ranked #{pos} of {n} by the source',

    // ---------- Source descriptions ----------
    'source.wikiNote': 'Wikipedia ({lang}) full-text search API',
    'source.wikidataNote': 'Knowledge base of concepts/entities (wbsearchentities)',
    'source.hnNote': 'Tech news (Algolia search engine)',
    'source.openlibraryNote': 'Book catalogue',
    'source.githubNote': 'Code repositories (limit: ~10 requests per minute)',
    'source.stackoverflowNote': 'Programming Q&A',
    'source.crossrefNote': 'Academic papers (DOI records)',

    // ---------- Info line under each result ----------
    'meta.lastEdited': 'last edited {date}',
    'meta.firstPublished': 'First published: {year}',
    'meta.answered': '✓ answered',
    'meta.languageNotSet': 'language not set',
    'meta.noAuthors': 'no authors',
    'meta.stars': '★ {n}',
    'meta.id': 'ID: {id}',

    // ---------- Labels we add in front of a snippet ----------
    'snippet.author': 'Author: {list}',
    'snippet.tags': 'Tags: {list}',
    'snippet.link': 'Link: {url}',
    'snippet.hnDiscussion': 'Hacker News discussion',
    'snippet.noDescription': 'No description',
    'snippet.academic': 'Academic publication',

    // ---------- Counted words (singular / plural) ----------
    'count.words': { one: '{n} word', other: '{n} words' },
    'count.points': { one: '{n} point', other: '{n} points' },
    'count.comments': { one: '{n} comment', other: '{n} comments' },
    'count.editions': { one: '{n} edition', other: '{n} editions' },
    'count.votes': { one: '{n} vote', other: '{n} votes' },
    'count.answers': { one: '{n} answer', other: '{n} answers' },
    'count.results': { one: '{n} result', other: '{n} results' },

    // ---------- Units and formats ----------
    'unit.ms': '{v} ms',
    'unit.s': '{v} s',
    'unit.B': '{v} B',
    'unit.KB': '{v} KB',
    'fmt.percent': '{v}%'
  };

  global.SearchLensLang = global.SearchLensLang || {};
  global.SearchLensLang.en = en;
  if (typeof module !== 'undefined' && module.exports) module.exports = en;
})(typeof window !== 'undefined' ? window : globalThis);
