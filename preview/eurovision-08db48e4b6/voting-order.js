(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ESCVotingOrder = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // Presentation only. Never edit an award, use public votes, or consume the
  // random stream that generates a contest. All search budgets are fixed so
  // the same completed ballots and seed reproduce the same running order.
  function randomFor(seed) {
    let state = 2166136261;
    for (const char of 'voting-order-v1:' + String(seed)) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
    return () => {
      state = (state + 0x6D2B79F5) | 0;
      let value = Math.imul(state ^ state >>> 15, 1 | state);
      value ^= value + Math.imul(value ^ value >>> 7, 61 | value);
      return ((value ^ value >>> 14) >>> 0) / 4294967296;
    };
  }

  function prepare(ballots, finalistIds, voterIds) {
    const indices = new Map(finalistIds.map((id, i) => [id, i]));
    if (indices.size !== finalistIds.length || new Set(voterIds).size !== voterIds.length) throw new Error('Duplicate voting-order country.');
    const vectors = voterIds.map(id => {
      if (!ballots[id]) throw new Error('Missing voting-order ballot: ' + id);
      return Object.entries(ballots[id]).map(([recipient, points]) => {
        if (!indices.has(recipient) || !Number.isFinite(points) || points < 0) throw new Error('Invalid voting-order award.');
        return [indices.get(recipient), points];
      });
    });
    return {vectors, count: finalistIds.length};
  }

  function podium(scores) {
    let first = -1, second = -1, third = -1, leader = -1;
    for (let i = 0; i < scores.length; i++) {
      const value = scores[i];
      if (value > first) { third = second; second = first; first = value; leader = i; }
      else if (value > second) { third = second; second = value; }
      else if (value > third) third = value;
    }
    return {gap: Math.max(0, first - second), spread: Math.max(0, first - Math.max(0, third)), leader: first === second ? -1 : leader};
  }
  function tension(top, progress, remaining) {
    // A close podium throughout, with greater weight on the latter half.
    // A tie is close, but is not counted as a new leader. A clinched race
    // cannot be made uncertain by rearranging graphics or inventing points.
    return (.6 + progress) * (1.3 / (1 + top.gap / 10) + .45 / (1 + top.spread / 24))
      - (top.gap > remaining * 12 ? .8 : 0);
  }
  function measure(order, prepared) {
    const scores = new Float64Array(prepared.count);
    let value = 0, lastLeader = -1, leadChanges = 0, gapSum = 0, clinchedAt = order.length;
    for (let step = 0; step < order.length; step++) {
      for (const [recipient, points] of prepared.vectors[order[step]]) scores[recipient] += points;
      const top = podium(scores), remaining = order.length - step - 1;
      const progress = (step + 1) / order.length;
      if (remaining) {
        value += tension(top, progress, remaining);
        gapSum += top.gap;
        if (top.gap > remaining * 12) clinchedAt = Math.min(clinchedAt, step + 1);
      }
      if (top.leader >= 0) {
        if (lastLeader >= 0 && top.leader !== lastLeader) { value += .75 + progress; leadChanges++; }
        lastLeader = top.leader;
      }
    }
    return {score: value, leadChanges, averageGap: gapSum / Math.max(1, order.length - 1), clinchedAt};
  }

  function evaluate(ballots, finalistIds, voterIds) {
    return measure(voterIds.map((_, i) => i), prepare(ballots, finalistIds, voterIds));
  }
  function optimize(ballots, finalistIds, voterIds, seed = '') {
    const prepared = prepare(ballots, finalistIds, voterIds), count = voterIds.length;
    if (count < 3 || finalistIds.length < 2) return [...voterIds];
    const random = randomFor(seed), original = voterIds.map((_, i) => i);
    let best = original, bestScore = measure(best, prepared).score;
    const consider = order => {
      const score = measure(order, prepared).score;
      if (score > bestScore + 1e-9) { best = [...order]; bestScore = score; }
      return score;
    };
    // Diversified greedy starts, followed by whole-sequence improvements.
    // Small rosters get more attempts; 250-delegation contests stay bounded.
    const starts = count > 100 ? 2 : 6;
    for (let attempt = 0; attempt < starts; attempt++) {
      const scores = new Float64Array(prepared.count), unused = [...original], order = [];
      let lastLeader = -1;
      while (unused.length) {
        let selected = 0, highest = -Infinity;
        for (let i = 0; i < unused.length; i++) {
          const ballot = prepared.vectors[unused[i]];
          for (const [recipient, points] of ballot) scores[recipient] += points;
          const top = podium(scores), progress = (order.length + 1) / count;
          const change = top.leader >= 0 && lastLeader >= 0 && top.leader !== lastLeader;
          const value = tension(top, progress, unused.length - 1) + (change ? .75 + progress : 0) + random() * (attempt ? .35 : .00001);
          for (const [recipient, points] of ballot) scores[recipient] -= points;
          if (value > highest) { highest = value; selected = i; }
        }
        const [next] = unused.splice(selected, 1); order.push(next);
        for (const [recipient, points] of prepared.vectors[next]) scores[recipient] += points;
        const leader = podium(scores).leader;
        if (leader >= 0) lastLeader = leader;
      }
      consider(order);
    }
    // Swaps and relocations can improve several later checkpoints at once.
    // Annealing explores past local optima; only the best order is returned,
    // so it can never score worse than the original under this objective.
    const trials = Math.max(180, Math.min(2200, Math.floor(2600000 / (count * prepared.count))));
    let current = [...best], currentScore = bestScore;
    for (let trial = 0; trial < trials; trial++) {
      const candidate = [...current], a = Math.floor(random() * count), b = Math.floor(random() * count);
      if (trial % 2) { const [item] = candidate.splice(a, 1); candidate.splice(b, 0, item); }
      else [candidate[a], candidate[b]] = [candidate[b], candidate[a]];
      const score = consider(candidate), temperature = .45 * Math.pow(1 - trial / trials, 2);
      if (score > currentScore || random() < Math.exp((score - currentScore) / Math.max(.001, temperature))) {
        current = candidate; currentScore = score;
      }
      if (trial % 300 === 299) { current = [...best]; currentScore = bestScore; }
    }
    return best.map(index => voterIds[index]);
  }
  return Object.freeze({optimize, evaluate});
});
