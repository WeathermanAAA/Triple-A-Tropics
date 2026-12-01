(() => {
  'use strict';
  window.ESCRosterEditor={create({catalog,defaults,onChange,flag,eurovisionIds}) {
    const $=id=>document.getElementById(id),nodes=new Map();
    const eurovision=new Set(eurovisionIds||[...defaults.voters,'ad','lu','mc','ma','ro','sk','tr']);
    let finalists=new Set(),voters=new Set(),policy='finalists',scope='all';
    $('countryScope').value=scope;$('voterPolicy').value=policy;
    const fold=text=>String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase();
    const aliases={us:'usa america united states',gb:'uk britain united kingdom',cz:'czechia',kr:'south korea',kp:'north korea'};
    function selected(){return {finalistIds:[...finalists],voterIds:[...voters],voterMode:policy};}
    function filter(){
      const query=fold($('countrySearch').value).trim();let matches=0;
      nodes.forEach((row,id)=>{row.tr.hidden=!(query?fold(row.country.name+' '+id+' '+(aliases[id]||'')).includes(query):scope==='all'||scope==='selected'&&finalists.has(id)||scope==='eurovision'&&eurovision.has(id));if(!row.tr.hidden)matches++;});
      $('countryMatches').textContent=`${matches} countries`;$('countryNoMatches').hidden=matches>0;
    }
    function update(){
      if(policy==='finalists')voters=new Set(finalists);
      else if(policy==='eurovision')voters=new Set([...eurovision].filter(id=>nodes.has(id)));
      else if(policy==='all')voters=new Set(catalog.map(c=>c.id));
      $('voterPolicy').value=policy;
      $('rosterCount').textContent=`${finalists.size} finalists · ${voters.size} voting countries`;
      $('rosterValidation').textContent=finalists.size<11?`Choose at least 11 finalists (${11-finalists.size} more to go). Each voter needs ten other countries to award.`:!voters.size?'Choose at least one voting country.':'';
      $('voterPolicyNote').textContent=policy==='finalists'?'Voting follows your lineup. No country can vote for itself.':policy==='custom'?'Tick Votes beside any country. Voters do not have to compete.':'The selected voting pool stays independent of your finalists.';
      nodes.forEach((row,id)=>{row.final.checked=finalists.has(id);row.vote.checked=voters.has(id);row.tr.dataset.selected=String(finalists.has(id));});
      $('selectedCountries').replaceChildren();
      for(const id of finalists){const country=nodes.get(id).country,button=document.createElement('button');button.type='button';button.setAttribute('aria-label',`Remove ${country.name} from final`);flag(id,button);button.append(document.createTextNode(country.name));const mark=document.createElement('span');mark.className='remove-mark';mark.textContent='×';button.append(mark);button.addEventListener('click',()=>{finalists.delete(id);update();});$('selectedCountries').append(button);}
      $('lineupEmpty').hidden=finalists.size>0;
      filter();onChange(selected());
    }
    [...catalog].sort((a,b)=>a.name.localeCompare(b.name)).forEach(country=>{
      const tr=document.createElement('tr'),name=document.createElement('td');flag(country.id,name);const label=document.createElement('button');label.type='button';label.className='country-name-button';label.textContent=country.name;label.setAttribute('aria-label',`Toggle ${country.name} in final`);label.addEventListener('click',()=>{finalists.has(country.id)?finalists.delete(country.id):finalists.add(country.id);update();});name.append(label);tr.append(name);
      const make=kind=>{const td=document.createElement('td'),input=document.createElement('input');input.type='checkbox';input.setAttribute('aria-label',`${country.name} ${kind==='final'?'in Grand Final':'votes'}`);input.addEventListener('change',()=>{if(kind==='vote')policy='custom';const set=kind==='final'?finalists:voters;input.checked?set.add(country.id):set.delete(country.id);update();});td.append(input);tr.append(td);return input;};
      nodes.set(country.id,{tr,final:make('final'),vote:make('vote'),country});$('countryRows').append(tr);
    });
    $('countrySearch').addEventListener('input',filter);
    $('countryScope').addEventListener('change',()=>{scope=$('countryScope').value;filter();});
    $('voterPolicy').addEventListener('change',()=>{policy=$('voterPolicy').value;update();});
    $('rosterDefault').addEventListener('click',()=>{finalists=new Set(defaults.finalists);voters=new Set(defaults.voters);policy='custom';update();});
    $('rosterEurovision').addEventListener('click',()=>{finalists=new Set([...eurovision].filter(id=>nodes.has(id)));policy='finalists';update();});
    $('rosterClear').addEventListener('click',()=>{finalists.clear();update();});
    $('rosterFinalistsVote').addEventListener('click',()=>{policy='finalists';update();});
    $('rosterAllVote').addEventListener('click',()=>{policy='all';update();});
    $('rosterAddVisible').addEventListener('click',()=>{nodes.forEach((row,id)=>{if(!row.tr.hidden)finalists.add(id);});update();});
    $('rosterRemoveVisible').addEventListener('click',()=>{nodes.forEach((row,id)=>{if(!row.tr.hidden)finalists.delete(id);});update();});
    return {selected,valid:()=>finalists.size>=11&&voters.size>0,
      load(value){finalists=new Set(value.finalistIds||[]);voters=new Set(value.voterIds||[]);policy=value.voterMode||'custom';update();},
      shuffle(seed){const ids=[...finalists],random=window.ESC2016Engine.seededRandom(seed);for(let i=ids.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}finalists=new Set(ids);update();}};
  }};
})();
