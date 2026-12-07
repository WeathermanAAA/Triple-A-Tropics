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
    for (const char of 'voting-order-v2:' + String(seed)) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
    return () => {
      state = (state + 0x6D2B79F5) | 0;
      let value = Math.imul(state ^ state >>> 15, 1 | state);
      value ^= value + Math.imul(value ^ value >>> 7, 61 | value);
      return ((value ^ value >>> 14) >>> 0) / 4294967296;
    };
  }

  function prepare(ballots, finalistIds, voterIds, winnerId) {
    const indices = new Map(finalistIds.map((id, i) => [id, i]));
    if (indices.size !== finalistIds.length || new Set(voterIds).size !== voterIds.length) throw new Error('Duplicate voting-order country.');
    const vectors = voterIds.map(id => {
      if (!ballots[id]) throw new Error('Missing voting-order ballot: ' + id);
      return Object.entries(ballots[id]).map(([recipient, points]) => {
        if (!indices.has(recipient) || !Number.isFinite(points) || points < 0) throw new Error('Invalid voting-order award.');
        return [indices.get(recipient), points];
      });
    });
    const totals = new Float64Array(finalistIds.length);
    for (const ballot of vectors) for (const [recipient, points] of ballot) totals[recipient] += points;
    let winner = 0;
    for (let i = 1; i < totals.length; i++) if (totals[i] > totals[winner]) winner = i;
    // The engine supplies its jury winner after year-specific countback. The
    // standalone helper falls back to the first country at the highest total.
    if (winnerId !== undefined) {
      if (!indices.has(winnerId) || totals[indices.get(winnerId)] !== totals[winner]) throw new Error('Invalid jury winner for voting order.');
      winner = indices.get(winnerId);
    }
    const awards = vectors.map(ballot => {
      const values = new Float64Array(finalistIds.length);
      for (const [recipient, points] of ballot) values[recipient] = points;
      return values;
    });
    const rivalOrders = [], original = voterIds.map((_, i) => i);
    let latestFirstAtFront = voterIds.length ? 1 : 0;
    for (let rival = 0; rival < finalistIds.length; rival++) if (rival !== winner) {
      const difference = index => awards[index][winner] - awards[index][rival];
      const order = [...original].sort((a, b) => difference(a) - difference(b) || a - b);
      rivalOrders.push(order);
      let margin = 0;
      for (let i = 0; i < order.length; i++) {
        margin += difference(order[i]);
        if (margin < 0) latestFirstAtFront = Math.max(latestFirstAtFront, Math.min(voterIds.length, i + 2));
      }
    }
    // The k smallest differences are this rival's strongest possible k-ballot
    // advantage. If even those sum to >=0, no k-ballot subset keeps the winner
    // behind that rival. A negative sorted prefix also has all earlier prefixes
    // negative. Considering every rival therefore attains the latest possible
    // first shared/outright lead at completed-ballot checkpoints.
    return {vectors, awards, rivalOrders, latestFirstAtFront, winner, count: finalistIds.length};
  }

  function podium(scores) {
    let first = -1, second = -1, third = -1, leader = -1;
    for (let i = 0; i < scores.length; i++) {
      const value = scores[i];
      if (value > first) { third = second; second = first; first = value; leader = i; }
      else if (value > second) { third = second; second = value; }
      else if (value > third) third = value;
    }
    return {first, gap: Math.max(0, first - second), spread: Math.max(0, first - Math.max(0, third)), leader: first === second ? -1 : leader};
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
    let winnerFirstAtFront = order.length, winnerFirstLead = null, winnerLeadingBallots = 0, winnerTakeoverAt = 1;
    for (let step = 0; step < order.length; step++) {
      for (const [recipient, points] of prepared.vectors[order[step]]) scores[recipient] += points;
      const top = podium(scores), remaining = order.length - step - 1;
      const progress = (step + 1) / order.length;
      // Joint first place already reveals the winner as a frontrunner. Keep
      // them below even a shared lead, not just out of the outright lead.
      const atFront = scores[prepared.winner] === top.first;
      if (atFront) winnerFirstAtFront = Math.min(winnerFirstAtFront, step + 1);
      if (top.leader === prepared.winner) winnerFirstLead = Math.min(winnerFirstLead ?? Infinity, step + 1);
      if (remaining) {
        if (atFront) winnerLeadingBallots++;
        else winnerTakeoverAt = step + 2;
      }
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
    // Lexicographic priorities encoded with bounded weights: delaying the
    // first appearance at the top outranks every possible secondary gain;
    // then minimize time at the top. Close gaps/lead changes break ties.
    const n = order.length;
    const score = winnerFirstAtFront * 100 * n * n - winnerLeadingBallots * 20 * n + winnerTakeoverAt * 10 + value;
    return {score, latestFirstAtFront:prepared.latestFirstAtFront, winnerFirstAtFront, winnerFirstLead, winnerLeadingBallots, winnerTakeoverAt,
      leadChanges, averageGap: gapSum / Math.max(1, n - 1), clinchedAt};
  }

  function evaluate(ballots, finalistIds, voterIds, winnerId) {
    return measure(voterIds.map((_, i) => i), prepare(ballots, finalistIds, voterIds, winnerId));
  }
  function optimize(ballots, finalistIds, voterIds, seed = '', winnerId) {
    const prepared = prepare(ballots, finalistIds, voterIds, winnerId), count = voterIds.length;
    if (count < 2 || finalistIds.length < 2) return [...voterIds];
    const random = randomFor(seed), original = voterIds.map((_, i) => i);
    let best = original, bestScore = measure(best, prepared).score;
    const consider = order => {
      const score = measure(order, prepared).score;
      if (score > bestScore + 1e-9) { best = [...order]; bestScore = score; }
      return score;
    };
    // Seed the search with each rival's strongest counter-story. A ballot's
    // winner-minus-rival difference places that rival's support first and
    // delays the winner's supportive delegations. The complete objective
    // chooses between these stories; no individual award moves delegations.
    for (const order of prepared.rivalOrders) consider(order);
    consider([...original].sort((a, b) => prepared.awards[a][prepared.winner] - prepared.awards[b][prepared.winner] || a - b));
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
          const concealment = top.first > scores[prepared.winner] ? 50 : -50;
          const value = concealment + tension(top, progress, unused.length - 1) + (change ? .75 + progress : 0) + random() * (attempt ? .35 : .00001);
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
  // Super suspense is deliberately strict: hold the fixed jury winner's
  // strongest ballots until last. Equal awards retain the original order.
  // No search, redraw, public-vote input or mutation is involved.
  function lowestFirst(ballots, voterIds, winnerId) {
    if (new Set(voterIds).size !== voterIds.length) throw new Error('Duplicate voting-order country.');
    return voterIds.map((id, index) => {
      if (!ballots[id]) throw new Error('Missing voting-order ballot: ' + id);
      const points = ballots[id][winnerId] ?? 0;
      if (!Number.isFinite(points) || points < 0) throw new Error('Invalid voting-order award.');
      return {id, index, points};
    }).sort((a, b) => a.points - b.points || a.index - b.index).map(item => item.id);
  }
  return Object.freeze({optimize, lowestFirst, evaluate});
});
