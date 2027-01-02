(() => {
  'use strict';
  window.ESCRosterEditor={create({catalog,defaults,onChange,flag,eurovisionIds,ascIds}) {
    const $=id=>document.getElementById(id),nodes=new Map();
    const eurovision=new Set(eurovisionIds||[...defaults.voters,'ad','lu','mc','ma','ro','sk','tr']);
    const isState=id=>id.startsWith('us-');
    const world=new Set(catalog.map(c=>c.id).filter(id=>!isState(id))),asc=new Set(ascIds);
    let finalists=new Set(),voters=new Set(),policy='finalists',scope='all';
    $('countryScope').value=scope;$('voterPolicy').value=policy;
    const fold=text=>String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase();
    const aliases={us:'usa america united states',gb:'uk britain united kingdom',cz:'czechia',kr:'south korea',kp:'north korea',
      'us-dc':'district of columbia washington dc washington d.c.',vi:'us virgin islands usvi',mp:'cnmi'};
    function selected(){return {finalistIds:[...finalists],voterIds:[...voters],voterMode:policy};}
    function switchPool(next){
      if(scope!==next)$('countrySearch').value='';
      scope=next;
    }
    function setScope(next){switchPool(next);refresh();}
    const usesDelegations=()=>scope==='asc'||policy==='asc'||[...finalists,...voters].some(isState);
    const delegationList=()=>scope==='asc'||scope==='selected'&&usesDelegations();
    function filter(){
      const listDelegations=delegationList();
      const query=fold($('countrySearch').value).trim();let matches=0;
      // Preserve worldwide search in the original country views. In ASC
      // and mixed lineups, search only the delegations in the active list.
      const visible=scope==='asc'?asc:query&&!listDelegations?world:
        scope==='selected'?finalists:scope==='eurovision'?eurovision:world;
      nodes.forEach((row,id)=>{
        row.tr.hidden=!visible.has(id)||!row.search.includes(query);
        if(!row.tr.hidden)matches++;
      });
      const listName=listDelegations?'delegations':'countries';
      $('countryMatches').textContent=`${matches} ${matches===1?(listDelegations?'delegation':'country'):listName}`;
      $('countryNoMatches').textContent=`No ${listName} match that search.`;
      $('countryNoMatches').hidden=matches>0;
    }
    function refresh(){
      const delegations=usesDelegations();
      const noun=delegations?'delegation':'country',plural=delegations?'delegations':'countries';
      $('countryScope').value=scope;
      $('countrySearch').placeholder=scope==='asc'?'Search states, D.C. & territories':delegationList()?'Search finalists':`Search ${world.size} countries & territories`;
      $('countrySearch').setAttribute('aria-label',delegationList()?'Search delegations':'Search countries');
      $('lineupEmpty').textContent=`Your lineup starts here. Tick Competes to add a ${noun}.`;
      $('rosterCount').textContent=`${finalists.size} finalists · ${voters.size} voting ${plural}`;
      $('rosterValidation').textContent=finalists.size<11?`Choose at least 11 finalists (${11-finalists.size} more to go). Each voter awards points to ten other finalists.`:!voters.size?`Choose at least one voting ${noun}.`:'';
      $('voterPolicyNote').textContent=policy==='finalists'?`Voting follows your lineup. No ${noun} can vote for itself.`:
        policy==='custom'?`Tick Votes beside any ${noun}. Voters do not have to compete.`:
        policy==='asc'?`All ${asc.size} American Song Contest delegations vote, even if they aren’t finalists.`:
        'The selected voting pool stays independent of your finalists.';
      filter();
    }
    function update(){
      if(policy==='finalists')voters=new Set(finalists);
      else if(policy==='eurovision')voters=new Set([...eurovision].filter(id=>nodes.has(id)));
      else if(policy==='asc')voters=new Set(asc);
      else if(policy==='all')voters=new Set(world);
      $('voterPolicy').value=policy;
      nodes.forEach((row,id)=>{row.final.checked=finalists.has(id);row.vote.checked=voters.has(id);row.tr.dataset.selected=String(finalists.has(id));});
      $('selectedCountries').replaceChildren();
      for(const id of finalists){const country=nodes.get(id).country,button=document.createElement('button');button.type='button';button.setAttribute('aria-label',`Remove ${country.name} from final`);flag(id,button);button.append(document.createTextNode(country.name));const mark=document.createElement('span');mark.className='remove-mark';mark.textContent='×';button.append(mark);button.addEventListener('click',()=>{finalists.delete(id);update();});$('selectedCountries').append(button);}
      $('lineupEmpty').hidden=finalists.size>0;
      refresh();onChange(selected());
    }
    [...catalog].sort((a,b)=>a.name.localeCompare(b.name)).forEach(country=>{
      if(country.id==='us-ga')country={...country,name:'Georgia (U.S.)'};
      const tr=document.createElement('tr'),name=document.createElement('td');flag(country.id,name);const label=document.createElement('button');label.type='button';label.className='country-name-button';label.textContent=country.name;label.setAttribute('aria-label',`Toggle ${country.name} in final`);label.addEventListener('click',()=>{finalists.has(country.id)?finalists.delete(country.id):finalists.add(country.id);update();});name.append(label);tr.append(name);
      const make=kind=>{const td=document.createElement('td'),input=document.createElement('input');input.type='checkbox';input.setAttribute('aria-label',`${country.name} ${kind==='final'?'in Grand Final':'votes'}`);input.addEventListener('change',()=>{if(kind==='vote')policy='custom';const set=kind==='final'?finalists:voters;input.checked?set.add(country.id):set.delete(country.id);update();});td.append(input);tr.append(td);return input;};
      const search=fold(country.name+' '+country.id+' '+(aliases[country.id]||''));
      nodes.set(country.id,{tr,final:make('final'),vote:make('vote'),country,search});$('countryRows').append(tr);
    });
    function load(value){
      finalists=new Set(value.finalistIds||[]);voters=new Set(value.voterIds||[]);policy=value.voterMode||'custom';
      if(policy==='asc'||[...finalists].some(isState))switchPool('asc');
      else if(scope==='asc')switchPool('all');
      update();
    }
    function setPolicy(next){
      policy=next;
      if(policy==='asc')switchPool('asc');
      else if(scope==='asc'&&(policy==='all'||policy==='eurovision'))switchPool(policy);
      update();
    }
    $('countrySearch').addEventListener('input',filter);
    $('countryScope').addEventListener('change',()=>{scope=$('countryScope').value;refresh();});
    $('voterPolicy').addEventListener('change',()=>setPolicy($('voterPolicy').value));
    $('rosterDefault').addEventListener('click',()=>load({finalistIds:defaults.finalists,voterIds:defaults.voters}));
    $('rosterEurovision').addEventListener('click',()=>load({finalistIds:[...eurovision].filter(id=>nodes.has(id)),voterMode:'finalists'}));
    $('rosterClear').addEventListener('click',()=>{finalists.clear();update();});
    $('rosterFinalistsVote').addEventListener('click',()=>setPolicy('finalists'));
    $('rosterAllVote').addEventListener('click',()=>setPolicy('all'));
    $('rosterAddVisible').addEventListener('click',()=>{nodes.forEach((row,id)=>{if(!row.tr.hidden)finalists.add(id);});update();});
    $('rosterRemoveVisible').addEventListener('click',()=>{nodes.forEach((row,id)=>{if(!row.tr.hidden)finalists.delete(id);});update();});
    return {selected,load,setScope,valid:()=>finalists.size>=11&&voters.size>0,
      shuffle(seed){const ids=[...finalists],random=window.ESC2016Engine.seededRandom(seed);for(let i=ids.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}finalists=new Set(ids);update();}};
  }};
})();
