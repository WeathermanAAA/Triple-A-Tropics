(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ASCBallots = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // These are presentation ballots, not individual jurors' rankings. Every
  // row has one 12. Twelve further awards fit on the two compact panels.
  function scale(budget, eligible) {
    const slots = Math.min(12, eligible - 1);
    if (slots < 1 || budget < 13 || budget > 12 + 11 * slots) {
      throw new Error('These totals do not fit the available juries and finalists. Each jury needs one 12 and up to twelve smaller awards.');
    }
    const lower = [];
    let rest = budget - 12;
    // Use the longest distinct staircase possible. For 70 that gives
    // 1–7, 9–12. For 86/87 use 1–12 plus a second 8/9.
    for (let i = 1; i <= Math.min(11, slots) && rest > 0; i++) {
      lower.push(i);
      rest -= i;
    }
    if (rest < 0) lower.splice(-rest - 1, 1);
    if (rest > 0 && lower.length < slots) {
      lower.push(Math.min(rest, 11));
      rest -= lower.at(-1);
    }
    for (let i = 0; rest > 0; i++) {
      const extra = Math.min(rest, 11 - lower[i]);
      lower[i] += extra;
      rest -= extra;
    }
    return lower.sort((a,b) => b-a);
  }

  // Transfer one point between finalists via swaps of consecutive awards.
  // A path through an intermediate finalist leaves their total intact.
  // On the last attempt, also allow redistributing single points between
  // lower awards where a common staircase cannot match a skewed result.
  function transfer(rows, left, relax) {
    const queue = [], via = [], from = [];
    left.forEach((value,i) => {
      if (value < 0) {
        queue.push(i);
        from[i] = -1;
      }
    });
    for (let k = 0; k < queue.length; k++) {
      const a = queue[k];
      for (const row of rows) {
        const p = row.awards[a];
        if (!p || via[a] === row) continue;
        // At most one new slot on a ballot per path.
        const room = relax && !via.includes(row) && row.awards.filter(Boolean).length < 13;
        for (let b = 0; b < left.length; b++) {
          if (b === row.self || from[b] !== undefined) continue;
          const q = row.awards[b];
          if (p !== q + 1 && !(relax && p < 12 && (q || room) && q < 11)) continue;
          via[b] = row;
          from[b] = a;
          if (left[b] > 0) {
            left[b]--;
            while (from[b] !== -1) {
              const awards = via[b].awards;
              awards[b]++;
              b = from[b];
              awards[b]--;
            }
            left[b]++;
            return true;
          }
          queue.push(b);
        }
      }
    }
    return false;
  }

  // Reserve the headline awards first. A small grant to an entry with
  // exactly 12 left would otherwise consume its last available twelve.
  function deal(rows, left, draw, attempt) {
    const shuffled = rows.map(row => ({row, key:draw()})).sort((a,b) => a.key-b.key);
    for (const {row} of shuffled) {
      row.awards.fill(0);
      const priority = left.map(n => n * (attempt ? draw() + .25*attempt : draw()**2));
      const pick = row.eligible.filter(i => left[i] >= 12).sort((a,b) => priority[b]-priority[a])[0];
      if (pick === undefined) return false;
      row.awards[pick] = 12;
      left[pick] -= 12;
    }
    for (const {row} of shuffled) {
      const priority = left.map(n => n * (.12 + draw()));
      const order = row.eligible.filter(i => !row.awards[i]).sort((a,b) => priority[b]-priority[a]);
      row.values.forEach((value,i) => {
        row.awards[order[i]] = value;
        left[order[i]] -= value;
      });
    }
    return true;
  }

  function allocate(totals, voterIds) {
    const ids = Object.keys(totals).sort();
    const count = voterIds.length;
    if (!count || new Set(voterIds).size !== count) throw new Error('Choose distinct voting delegations.');
    const targets = ids.map(id => {
      const points = totals[id];
      if (!Number.isSafeInteger(points) || points < 0) throw new Error('Jury totals must be nonnegative whole numbers.');
      if (points > 12 * (count - Number(voterIds.includes(id)))) {
        throw new Error('A jury total exceeds the maximum available without self-voting.');
      }
      return points;
    });
    const total = targets.reduce((a,b) => a+b, 0);
    if (targets.reduce((n,t) => n + Math.floor(t/12), 0) < count) {
      throw new Error('The uploaded jury totals cannot provide one 12 per delegation.');
    }
    const candidates = ids.map((id,i) => i).filter(i => targets[i] > 0);
    const rows = voterIds.map((id,i) => {
      const self = ids.indexOf(id);
      const eligible = candidates.filter(j => j !== self);
      const budget = Math.floor((i+1)*total/count) - Math.floor(i*total/count);
      return {id,self,eligible,values:scale(budget,eligible.length),awards:new Uint8Array(ids.length)};
    });

    // Use an isolated repeatable draw for variety. Sample from outstanding
    // totals, then reconcile the last few points without altering the file.
    let state = 171;
    const draw = () => (state = Math.imul(1664525, state) + 1013904223 >>> 0) / 4294967296;
    const attempts = 6;
    for (let attempt = 0; attempt < attempts; attempt++) {
      const left = targets.slice();
      if (!deal(rows,left,draw,attempt)) continue;
      while (left.some(n => n > 0)) {
        if (!transfer(rows,left,attempt === attempts-1)) break;
      }
      if (left.every(n => n === 0)) {
        return Object.fromEntries(rows.map(({id,awards}) => [id,
          Object.fromEntries(candidates.filter(i => awards[i]).map(i => [ids[i],awards[i]]))]));
      }
    }
    throw new Error('Cannot split these totals into balanced jury ballots while preserving every score and preventing self-votes.');
  }

  return Object.freeze({allocate});
});
