/* =========================================================================
   insights.js — Search Insights (Arama İçgörüleri)
   -------------------------------------------------------------------------
   Turns the numbers of a finished search into a short, readable summary
   for the user: how good the results look, where the good results came
   from, what the query was understood as, and what to try next.

   Pure logic: it only READS the data of a search (it never changes the
   results, the scores or the order) and returns plain values + dictionary
   keys. js/app.js draws the panel in the selected language.

   The thresholds are the same ones used elsewhere on the page:
     score ≥ 70  → high   (green "good" score badge)
     score ≥ 50  → medium (Ranking.RELEVANT_THRESHOLD, "relevant")
     score < 50  → low
     estimated precision ≥ 60% → high, ≥ 30% → medium (Overview card)
   ========================================================================= */

(function (global) {
  'use strict';

  const HIGH = 70;
  const RELEVANT = 50;
  const LONG_QUERY_TERMS = 5;

  /**
   * compute({ unique, recs, qa }) → insights object
   *   unique : merged + scored results   ({ score, sourceId, sourceName, color, alsoIn })
   *   recs   : one record per source     ({ src: { id, name, color }, status, errorInfo })
   *   qa     : query analysis            ({ terms, removed })
   */
  function compute(input) {
    const unique = (input && input.unique) || [];
    const recs = (input && input.recs) || [];
    const qa = (input && input.qa) || { terms: [], removed: [] };

    const total = unique.length;
    const bands = { high: 0, mid: 0, low: 0 };
    let topScore = 0;
    unique.forEach((x) => {
      if (x.score >= HIGH) bands.high++;
      else if (x.score >= RELEVANT) bands.mid++;
      else bands.low++;
      if (x.score > topScore) topScore = x.score;
    });
    const relevant = bands.high + bands.mid;
    const precision = total ? relevant / total : null;

    // Overall verdict
    let verdict;
    if (!total) verdict = 'none';
    else if (precision >= 0.6 && topScore >= HIGH) verdict = 'strong';
    else if (precision < 0.3 || topScore < RELEVANT) verdict = 'weak';
    else verdict = 'mixed';

    // Sources that brought the most relevant results (top 3, at least 1 relevant)
    const per = new Map();
    unique.forEach((x) => {
      if (!per.has(x.sourceId)) per.set(x.sourceId, { id: x.sourceId, name: x.sourceName, color: x.color, relevant: 0, total: 0 });
      const p = per.get(x.sourceId);
      p.total++;
      if (x.score >= RELEVANT) p.relevant++;
    });
    const bestSources = [...per.values()]
      .filter((p) => p.relevant > 0)
      .sort((a, b) => b.relevant - a.relevant || b.relevant / b.total - a.relevant / a.total)
      .slice(0, 3);

    // Results that more than one source returned (merged duplicates)
    const confirmed = unique.filter((x) => x.alsoIn && x.alsoIn.length > 0).length;

    // Sources that did not answer
    const failed = recs.filter((r) => r.status === 'timeout' || r.status === 'error')
      .map((r) => ({ id: r.src.id, name: r.src.name, status: r.status, rateLimit: !!(r.errorInfo && r.errorInfo.rateLimit) }));

    // Suggestions (dictionary keys + values), most useful first, at most 3
    const tips = [];
    if (!total) tips.push({ key: 'insights.tip.none' });
    if (failed.some((f) => f.rateLimit)) tips.push({ key: 'insights.tip.rateLimit' });
    else if (failed.length) tips.push({ key: 'insights.tip.failed' });
    if (qa.terms && qa.terms.length >= LONG_QUERY_TERMS) tips.push({ key: 'insights.tip.long' });
    if (verdict === 'weak') tips.push({ key: 'insights.tip.weak' });
    if (verdict === 'mixed' && bands.low > 0) tips.push({ key: 'insights.tip.filter' });

    return {
      total, relevant, precision, bands, topScore, verdict, bestSources, confirmed, failed,
      okCount: recs.length - failed.length, sourceCount: recs.length,
      terms: (qa.terms || []).slice(), ignored: (qa.removed || []).slice(),
      tips: tips.slice(0, 3)
    };
  }

  const api = { compute, HIGH, RELEVANT };
  global.Insights = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
