(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./odds-archive.js'), require('./replay-archive.js'), require('./voting-order.js'), require('./asc-import.js'));
  else root.ESC2016Engine = factory(root.ESCOddsArchive, root.ESCReplayArchive, root.ESCVotingOrder, root.ASCImport);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (oddsArchives, replayArchives, votingOrder, ascImport) {
  'use strict';

  const POINTS = Object.freeze([12, 10, 8, 7, 6, 5, 4, 3, 2, 1]);
  // States and D.C. use subdivision IDs. The five territories already have
  // entries in the worldwide catalog, shared by both contest pools.
  const ASC_STATES = Object.freeze(Object.entries({
    al:'Alabama', ak:'Alaska', az:'Arizona', ar:'Arkansas', ca:'California', co:'Colorado',
    ct:'Connecticut', de:'Delaware', fl:'Florida', ga:'Georgia', hi:'Hawaii', id:'Idaho',
    il:'Illinois', in:'Indiana', ia:'Iowa', ks:'Kansas', ky:'Kentucky', la:'Louisiana',
    me:'Maine', md:'Maryland', ma:'Massachusetts', mi:'Michigan', mn:'Minnesota',
    ms:'Mississippi', mo:'Missouri', mt:'Montana', ne:'Nebraska', nv:'Nevada',
    nh:'New Hampshire', nj:'New Jersey', nm:'New Mexico', ny:'New York',
    nc:'North Carolina', nd:'North Dakota', oh:'Ohio', ok:'Oklahoma', or:'Oregon',
    pa:'Pennsylvania', ri:'Rhode Island', sc:'South Carolina', sd:'South Dakota',
    tn:'Tennessee', tx:'Texas', ut:'Utah', vt:'Vermont', va:'Virginia', wa:'Washington',
    dc:'Washington, D.C.', wv:'West Virginia', wi:'Wisconsin', wy:'Wyoming'
  }).map(([code, name]) => Object.freeze({id:'us-' + code, name})));
  const ASC_IDS = [...ASC_STATES.map(state => state.id), 'as', 'gu', 'mp', 'pr', 'vi'];
  const copy = value => JSON.parse(JSON.stringify(value));

  function countryRegistry(data) {
    const original = new Map([...data.voters, ...data.contestants].map(country => [country.id, country]));
    const catalog = data.catalog === undefined ? [...original.values()] : data.catalog;
    if (!Array.isArray(catalog) || !catalog.length) throw new Error('A nonempty country catalog is required.');
    const registry = new Map();
    for (const country of catalog) {
      if (!country || !/^[a-z]{2}(?:-[a-z0-9]+)?$/.test(country.id) || typeof country.name !== 'string' || !country.name.trim()) {
        throw new Error('Invalid country catalog record.');
      }
      if (registry.has(country.id)) throw new Error('Duplicate country catalog ID: ' + country.id);
      registry.set(country.id, {...country, ...original.get(country.id)});
    }
    return registry;
  }

  function selectCountries(data, ids, label, minimum) {
    if (!Array.isArray(ids)) throw new Error(label + ' IDs must be an array.');
    const registry = countryRegistry(data);
    if (ids.length < minimum) throw new Error('At least ' + minimum + ' ' + label.toLowerCase() + (minimum === 1 ? ' is' : 's are') + ' required.');
    if (ids.length > registry.size) throw new Error('Too many ' + label.toLowerCase() + 's for this country catalog.');
    const seen = new Set();
    return ids.map(id => {
      if (!registry.has(id)) throw new Error('Unknown ' + label.toLowerCase() + ' country: ' + id);
      if (seen.has(id)) throw new Error('Duplicate ' + label.toLowerCase() + ' country: ' + id);
      seen.add(id);
      return copy(registry.get(id));
    });
  }

  function seededRandom(seed) {
    let state = 2166136261;
    for (const character of String(seed)) {
      state ^= character.charCodeAt(0);
      state = Math.imul(state, 16777619);
    }
    return function () {
      state = (state + 0x6D2B79F5) | 0;
      let value = Math.imul(state ^ state >>> 15, 1 | state);
      value ^= value + Math.imul(value ^ value >>> 7, 61 | value);
      return ((value ^ value >>> 14) >>> 0) / 4294967296;
    };
  }

  function contestPool(data, pool = 'eurovision') {
    const registry=countryRegistry(data);
    if(pool==='world')return [...registry.keys()].filter(id=>!id.startsWith('us-'));
    if(pool==='asc')return ASC_IDS.filter(id=>registry.has(id));
    if(pool!=='eurovision')throw new Error('Unknown country pool: '+pool);
    return [...new Set([...data.voters.map(c=>c.id),'ad','lu','mc','ma','ro','sk','tr'])].filter(id=>registry.has(id));
  }
  function drawLineup(data, {pool='eurovision',count=26,seed='new-contest'}={}) {
    const ids=contestPool(data,pool),random=seededRandom(JSON.stringify([seed,'lineup']));
    if(!Number.isInteger(count)||count<11||count>ids.length)throw new Error('Choose between 11 and '+ids.length+' finalists for this pool.');
    for(let i=ids.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}
    const finalistIds=ids.slice(0,count);
    return {finalistIds,voterIds:pool==='world'?[...finalistIds]:contestPool(data,pool)};
  }
  const TIERS=Object.freeze([
    Object.freeze({id:'favourite',label:'Favourite',factor:.2,max:.5}),
    Object.freeze({id:'contender',label:'Contender',factor:.65,max:.85}),
    Object.freeze({id:'mix',label:'In the mix',factor:1.75,max:2.8}),
    Object.freeze({id:'outsider',label:'Outsider',factor:5,max:8}),
    Object.freeze({id:'longshot',label:'Long shot',factor:15,max:Infinity})
  ]);
  function oddsTier(odds,count){return TIERS.find(t=>Number(odds)/Math.max(1,count)<=t.max).id;}
  function tierOdds(tier,count){const item=TIERS.find(t=>t.id===tier);if(!item)throw new Error('Unknown favourite level');return Math.max(1.01,Math.round(item.factor*Math.max(1,count)*100)/100);}
  function oddsShares(odds,ids=Object.keys(odds)){
    const weights=ids.map(id=>Number.isFinite(Number(odds[id]))&&Number(odds[id])>=1.01?1/Number(odds[id]):0),sum=weights.reduce((a,b)=>a+b,0);
    return Object.fromEntries(ids.map((id,i)=>[id,sum?weights[i]/sum:0]));
  }

  // These are simulation weights written as decimal odds, not a calibrated
  // forecast. The result-inspired preset and archived bookmaker inputs stay
  // separate; archived prices never import historical results or votes.
  function getOddsArchive(key){return oddsArchives?.[String(key).replace(/^eurovisionworld-/, '')]||null;}
  function getArchiveLineup(key, seed = 'new-contest') {
    const archive=getOddsArchive(key);
    if(!archive)throw new Error('Unknown odds archive: '+key);
    // The source table is ranked by market strength. Start from country IDs,
    // then draw a separate running order without consulting prices or results.
    const ids=[...archive.finalistIds].sort();
    const random=seededRandom(JSON.stringify([seed,'archive-running-order',archive.year]));
    for(let i=ids.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}
    return ids;
  }
  function isOddsPreset(key){return ['random','open','frontrunner','even','custom','2016-inspired','reverse'].includes(key)||/^eurovisionworld-/.test(key)&&Boolean(getOddsArchive(key));}
  function getOddsProfile(data,key,seed,finalistIds){
    const odds=getOddsPreset(data,key,seed,finalistIds),archive=getOddsArchive(key);
    const market=kind=>Object.fromEntries(Object.keys(odds).filter(id=>archive?.markets?.[kind]?.odds[id]!==undefined).map(id=>[id,archive.markets[kind].odds[id]]));
    return {odds,juryOdds:market('jury'),televoteOdds:market('televote')};
  }
  function getOddsPreset(data, key, seed = 'Stockholm odds', finalistIds) {
    const countries = finalistIds === undefined ? data.contestants : selectCountries(data, finalistIds, 'Finalist', 0);
    if (!countries.length) return {};
    const archive=getOddsArchive(key);
    if(archive)return Object.fromEntries(countries.map(country=>[country.id,archive.odds[country.id]??archive.neutralOdds]));
    if (key === 'even') return Object.fromEntries(countries.map(country => [country.id, Math.max(1.01, countries.length)]));
    if (!['2016-inspired', 'reverse', 'random', 'open', 'frontrunner'].includes(key)) throw new Error('Unknown odds preset: ' + key);
    const knownTotals = data.contestants.map(country => country.total).filter(Number.isFinite).sort((a, b) => a - b);
    const middle = Math.floor(knownTotals.length / 2);
    // New countries have no 2016 result. Give them a neutral historical-median
    // weight, without inventing a score or treating missing history as failure.
    const neutral = knownTotals.length ? (knownTotals[middle] + knownTotals[Math.max(0, Math.ceil(knownTotals.length / 2) - 1)]) / 2 : 100;
    const draw = countries.map(({id}) => ({id, value: seededRandom(JSON.stringify([seed, 'odds', id]))()}));
    let weights;
    if (key === 'frontrunner') {
      // Keep the same favourite. A wider field plus a taper for its nearest
      // rivals prevents the remaining support from being spread almost evenly.
      // Size the draw for at least a legal final while the lineup is edited.
      const size = Math.max(11, countries.length);
      const ranked = draw.sort((a, b) => b.value - a.value || a.id.localeCompare(b.id));
      const byId = new Map(ranked.map(({id, value}, rank) => [
        id, rank === 0 ? size * 1.85 : 0.2 * Math.exp(4 * value) + size * 0.3 * Math.pow(0.7, rank - 1)
      ]));
      weights = countries.map(({id}) => byId.get(id));
    } else if (key === 'random' || key === 'open') {
      weights = draw.map(({value}) => Math.exp(value * (key === 'random' ? 3.8 : 1.1)));
    } else {
      weights = countries.map(country =>
        Math.pow(Math.max(0, Number.isFinite(country.total) ? country.total : neutral) + 20, 1.75));
    }
    const sum = weights.reduce((a, b) => a + b, 0);
    const decimalOdds = weights.map(weight => Math.max(1.01, Math.round(sum / weight * 100) / 100));
    if (key === 'reverse') {
      const historicalOrder = countries.map((country, index) => index)
        .sort((a, b) => decimalOdds[a] - decimalOdds[b] || a - b);
      const reversedOdds = historicalOrder.map(index => decimalOdds[index]).reverse();
      return Object.fromEntries(historicalOrder.map((index, rank) => [countries[index].id, reversedOdds[rank]]));
    }
    return Object.fromEntries(countries.map((country, index) => [country.id, decimalOdds[index]]));
  }

  function normalizedSettings(contestants, voters, options, mode, seed) {
    const juryOrder = options.juryOrder ?? 'original';
    if (!['original', 'suspense', 'super-suspense'].includes(juryOrder)) throw new Error('Unknown jury voting order: ' + juryOrder);
    const clampPercent = (value, fallback) => value === undefined || value === null || !Number.isFinite(Number(value)) ?
      fallback : Math.min(100, Math.max(0, Number(value)));
    const odds = Object.fromEntries(contestants.map(country => {
      const supplied = Number(options.odds && options.odds[country.id]);
      return [country.id, Number.isFinite(supplied) && supplied >= 1.01 ? supplied : contestants.length];
    }));
    const appeal=Object.fromEntries(contestants.map(country=>{const value=Number(options.appeal?.[country.id]);return [country.id,Number.isFinite(value)?Math.min(100,Math.max(-100,value)):0];}));
    const stageOdds=key=>Object.fromEntries(contestants.filter(c=>Number.isFinite(Number(options[key]?.[c.id]))&&Number(options[key][c.id])>=1.01).map(c=>[c.id,Number(options[key][c.id])]));
    return {mode, seed, juryOrder, odds, juryOdds:stageOdds('juryOdds'),televoteOdds:stageOdds('televoteOdds'),appeal, surprise: clampPercent(options.surprise, 45), split: clampPercent(options.split, 35),
      finalistIds: contestants.map(country => country.id), voterIds: voters.map(country => country.id)};
  }

  function totals(contestants, ballots) {
    const scores = Object.fromEntries(contestants.map(country => [country.id, 0]));
    for (const ballot of Object.values(ballots)) {
      for (const [id, points] of Object.entries(ballot)) {
        if (!Object.prototype.hasOwnProperty.call(scores, id)) throw new Error('Unknown recipient: ' + id);
        scores[id] += points;
      }
    }
    return scores;
  }

  function awards(order) {
    return Object.fromEntries(order.slice(0, 10).map((id, index) => [id, POINTS[index]]));
  }

  function compareCountback(ballots, a, b) {
    const votes = Object.values(ballots);
    const support = id => votes.reduce((sum, ballot) => sum + Number((ballot[id] || 0) > 0), 0);
    const countries = support(b) - support(a);
    if (countries) return countries;
    for (const points of POINTS) {
      const count = id => votes.reduce((sum, ballot) => sum + Number(ballot[id] === points), 0);
      const difference = count(b) - count(a);
      if (difference) return difference;
    }
    return 0;
  }

  function getReplayArchive(data, year = 2016) {
    const archive = replayArchives?.[String(year)];
    if (!archive) throw new Error('No verified replay is available for ' + year + '.');
    // Preserve the established 2016 record byte-for-byte, including its tie order.
    return Number(year) === 2016 ? {...archive, ...data, sources:archive.sources, year:2016} : archive;
  }

  function createReplay(data, options) {
    const source = getReplayArchive(data, options.replayYear ?? 2016);
    const omitted = options.omittedIds ?? [];
    const known = new Set(source.contestants.map(c => c.id));
    if (!Array.isArray(omitted) || new Set(omitted).size !== omitted.length || omitted.some(id => !known.has(id))) {
      throw new Error('Choose omitted countries from this year’s finalists.');
    }
    const omittedIds = [...omitted].sort(), absent = new Set(omittedIds);
    const contestants = copy(source.contestants.filter(c => !absent.has(c.id)));
    if (contestants.length < 11) throw new Error('Keep at least 11 finalists so every delegation can award a full ballot without self-voting.');
    const voters = copy(source.voters), seed = String(options.seed ?? 'replay-' + source.year);
    const archive = getOddsArchive(source.year);
    if (omittedIds.length && !archive) throw new Error('Archived odds are required to redistribute this year’s points.');
    const reallocation = [];
    const redistribute = (ballots, stage) => Object.fromEntries(Object.entries(ballots).map(([voter, original]) => {
      const ballot = Object.fromEntries(Object.entries(original).filter(([id]) => !absent.has(id)));
      const freed = Object.entries(original).filter(([id]) => absent.has(id)).sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0]));
      for (const [omitted, points] of freed) {
        const market = stage === 'public' ? 'televote' : 'jury';
        const eligible = contestants.filter(c => c.id !== voter && !Object.hasOwn(ballot,c.id));
        const candidates = eligible.map(c => {
          const overall = archive.odds[c.id] ?? archive.neutralOdds;
          const stagePrice = source.format === 'combined' ? overall : archive.markets?.[market]?.odds[c.id] ?? overall;
          const random = seededRandom(JSON.stringify([seed,'replay',source.year,stage,voter,omitted,c.id]))();
          // Existing awards never move. Only a vacant award is drawn, using
          // the same 95/5 stage/overall log blend as the contest odds model.
          return {id:c.id, score:-.05*Math.log(overall)-.95*Math.log(stagePrice)-Math.log(-Math.log(Math.max(1e-9,random)))};
        }).sort((a,b) => b.score-a.score || a.id.localeCompare(b.id));
        if (!candidates.length) throw new Error('Not enough eligible finalists to redistribute an award.');
        const recipient = candidates[0].id;
        ballot[recipient] = points;
        reallocation.push({stage,voter,omitted,recipient,points});
      }
      return [voter,ballot];
    }));
    const juryVotes = redistribute(source.juryVotes,'jury'), televoteVotes = redistribute(source.televoteVotes,'public');
    const juryTotals = totals(contestants,juryVotes), televoteTotals = totals(contestants,televoteVotes);
    const settings = {...normalizedSettings(contestants,voters,{juryOrder:options.juryOrder},'historical',seed),replayYear:source.year,omittedIds};
    const contest = {mode:'historical',seed,settings,year:source.year,city:source.city,format:source.format,
      modified:omittedIds.length>0,publicOrderRule:source.publicOrderRule,contestants,voters,juryVotes,televoteVotes,
      combinedVotes:source.format==='combined'?juryVotes:null,juryTotals,televoteTotals,reallocation};
    if (!contest.modified) contest.televoteOrder = [...source.televoteOrder];
    else if (source.format === 'combined') contest.televoteOrder = [];
    else if (source.publicOrderRule === 'jury-ascending') contest.televoteOrder = rank(contest,juryTotals,{phase:'jury'}).reverse().map(c=>c.id);
    else contest.televoteOrder = [...contestants].sort((a,b)=>televoteTotals[a.id]-televoteTotals[b.id] ||
      -compareCountback(televoteVotes,a.id,b.id) || b.runningOrder-a.runningOrder).map(c=>c.id);
    return arrangeBallots(contest);
  }

  function createContest(data, options = {}) {
    const mode = options.mode || 'historical';
    if(mode==='upload'){
      const contest=ascImport.create(data,options);
      contest.televoteOrder=rank(contest,contest.juryTotals,{phase:'jury'}).reverse().map(c=>c.id);
      return arrangeBallots(contest);
    }
    if (!['historical', 'random'].includes(mode)) throw new Error('Unknown contest mode: ' + mode);
    if (mode === 'historical') return createReplay(data,options);
    // The country registry includes Stockholm 2016 results and credits. Only
    // an explicit year market identifies the entries in a simulated contest.
    const archive = getOddsArchive(options.preset);
    const entries = archive && replayArchives?.[archive.year]?.contestants;
    const finalistIds = options.finalistIds === undefined ? data.contestants.map(country => country.id) : options.finalistIds;
    const contestants = selectCountries(data, finalistIds, 'Finalist', 11).map(({id, name}, index) => {
      const entry = entries?.find(country => country.id === id);
      return {id, name, artist: entry?.artist ?? '', song: entry?.song ?? '', runningOrder: index + 1};
    });
    const voters = mode === 'historical' ? copy(data.voters) :
      selectCountries(data, options.voterIds === undefined ? data.voters.map(country => country.id) : options.voterIds, 'Voter', 1)
        .map(country => ({id: country.id, name: country.name}));
    if (contestants.length < 11) throw new Error('At least eleven finalists are required.');
    let juryVotes;
    let televoteVotes;
    let combinedVotes = null;
    const seed = String(options.seed === undefined ? 'Stockholm 2016' : options.seed);
    const settings = normalizedSettings(contestants, voters, options, mode, seed);
    if (archive) settings.preset = options.preset; // Keep the entry credits on restart.

    if (mode === 'historical') {
      juryVotes = copy(data.juryVotes);
      televoteVotes = copy(data.televoteVotes);
    } else {
      // Separate streams keep existing voters/countries stable when the user
      // reorders a lineup or adds a voter. Editing odds never rerolls the draw.
      const stream=(...parts)=>seededRandom(JSON.stringify([seed,...parts]));
      const normal = random => Math.sqrt(-2 * Math.log(Math.max(1e-9, random()))) * Math.cos(2 * Math.PI * random());
      const surprise = settings.surprise / 100, split = settings.split / 100;
      const juryStrength = {}, publicStrength = {};
      // Winner odds describe a whole contest, not unanimous national ballots.
      // Temper their log-strength and the shared song shock; ballot variation
      // remains substantial even when surprises are low. A separate seeded
      // agreement draw permits both divided fields and occasional landslides.
      const oddsInfluence = 0.9 - 0.15 * surprise;
      const breakthroughScale = 0.05 + 2 * Math.pow(surprise, 1.6);
      const ballotNoise = (1.15 + 0.65 * surprise) * (0.85 + 0.35 * stream('agreement')());
      for (const country of contestants) {
        // A contest-wide shock persists across the voters: a surprise song
        // can break through instead of independent ballot noise averaging out.
        const common = -Math.log(settings.odds[country.id]) * oddsInfluence + normal(stream('song',country.id)) * breakthroughScale;
        const taste = normal(stream('taste',country.id)) * Math.pow(split, 1.25) * 1.8 + settings.appeal[country.id]/100*1.5;
        // Each stage market supplies its own signal; overall odds retain a
        // smaller shared baseline. Missing stage quotes inherit overall odds.
        // The 95/5 log blend is a simulation model, not implied point shares.
        const stageBias=key=>settings[key][country.id]===undefined?0:
          oddsInfluence*.95*Math.log(settings.odds[country.id]/settings[key][country.id]);
        juryStrength[country.id] = common + stageBias('juryOdds') + taste;
        publicStrength[country.id] = common + stageBias('televoteOdds') - taste;
      }
      juryVotes = {};
      televoteVotes = {};
      combinedVotes = {};
      const orderFor = (voter, strength, stage) => contestants
        .filter(country => country.id !== voter.id)
        .map(country => ({id: country.id, score: strength[country.id] - Math.log(-Math.log(Math.max(1e-9, stream(stage,voter.id,country.id)()))) * ballotNoise}))
        .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
        .map(country => country.id);

      for (const voter of voters) {
        const juryOrder = orderFor(voter, juryStrength, 'jury');
        const publicOrder = orderFor(voter, publicStrength, 'public');
        juryVotes[voter.id] = awards(juryOrder);
        televoteVotes[voter.id] = awards(publicOrder);
        // Simulation countback follows the contemporaneous combined-national
        // principle. Full generated rankings allow a national 50/50 ranking;
        // public preference resolves equal combined ranks.
        const juryRanks = new Map(juryOrder.map((id, index) => [id, index]));
        const publicRanks = new Map(publicOrder.map((id, index) => [id, index]));
        const combinedOrder = [...juryOrder].sort((a, b) =>
          (juryRanks.get(a) + publicRanks.get(a)) - (juryRanks.get(b) + publicRanks.get(b)) ||
          publicRanks.get(a) - publicRanks.get(b));
        combinedVotes[voter.id] = awards(combinedOrder);
      }
    }

    const juryTotals = totals(contestants, juryVotes);
    const televoteTotals = totals(contestants, televoteVotes);
    const contest = {mode, seed, settings, contestants, voters, juryVotes, televoteVotes, combinedVotes, juryTotals, televoteTotals};
    contest.televoteOrder = mode === 'historical' ? [...data.televoteOrder] : [...contestants]
      .sort((a, b) => televoteTotals[a.id] - televoteTotals[b.id] ||
        -compareCountback(televoteVotes, a.id, b.id) || b.runningOrder - a.runningOrder)
      .map(country => country.id);
    return arrangeBallots(contest);
  }

  function arrangeBallots(contest) {
    if (contest.settings.juryOrder === 'original') return contest;
    // Run only after all awards, countback and public order are fixed. Keep
    // settings.voterIds in its original order so turning this off restores it.
    const winnerId = rank(contest, contest.juryTotals, {phase:'jury'})[0].id;
    const voters = new Map(contest.voters.map(voter => [voter.id, voter]));
    const ids = [...voters.keys()];
    const arranged = contest.settings.juryOrder === 'super-suspense'
      ? votingOrder.lowestFirst(contest.juryVotes, ids, winnerId)
      : votingOrder.optimize(contest.juryVotes, contest.contestants.map(c => c.id), ids, contest.seed, winnerId);
    contest.voters = arranged.map(id => voters.get(id));
    return contest;
  }

  // Returns a sorted array of contestant objects; never mutates the input.
  // previousOrder may be country IDs or contestant objects. Incomplete stages
  // use that order for ties and cannot leak any unannounced ballot or total.
  function rank(contest, scores, options = {}) {
    const phase = options.phase || 'jury';
    const score = id => Number(scores instanceof Map ? scores.get(id) || 0 : scores[id] || 0);
    const previous = options.previousOrder || contest.contestants;
    const positions = new Map(previous.map((country, index) => [typeof country === 'string' ? country : country.id, index]));
    const complete = contest.contestants.every(country => score(country.id) ===
      contest.juryTotals[country.id] + (phase === 'final' ? contest.televoteTotals[country.id] : 0));
    const juryComplete = phase === 'jury' && complete &&
      (options.juryCount === undefined || options.juryCount >= contest.voters.length);
    const finalComplete = phase === 'final' && complete;
    return [...contest.contestants].sort((a, b) => {
      const difference = score(b.id) - score(a.id);
      if (difference) return difference;
      if (juryComplete || finalComplete) {
        // Generated state reveals must never break ties in an uploaded result.
        if(contest.mode==='upload'){
          const publicMargin=finalComplete?contest.televoteTotals[b.id]-contest.televoteTotals[a.id]:0;
          return publicMargin || a.runningOrder-b.runningOrder;
        }
        if (contest.mode === 'historical' && !contest.modified) {
          const key = finalComplete ? 'finalPlace' : 'juryPlace';
          return a[key] - b[key];
        }
        if (contest.mode === 'historical' && finalComplete && contest.format !== 'combined') {
          const publicDifference = contest.televoteTotals[b.id] - contest.televoteTotals[a.id];
          if (publicDifference) return publicDifference;
        }
        const tie = compareCountback(finalComplete ? contest.combinedVotes || contest.televoteVotes : contest.juryVotes, a.id, b.id);
        if (tie) return tie;
        return a.runningOrder - b.runningOrder;
      }
      return (positions.get(a.id) ?? a.runningOrder) - (positions.get(b.id) ?? b.runningOrder);
    });
  }

  return Object.freeze({POINTS, TIERS, ASC_STATES, votingOrder, oddsArchives, replayArchives, getReplayArchive, getOddsArchive, getArchiveLineup, getOddsProfile, isOddsPreset, contestPool, drawLineup, oddsTier, tierOdds, oddsShares, seededRandom, getOddsPreset, totals, createContest, rank});
});
