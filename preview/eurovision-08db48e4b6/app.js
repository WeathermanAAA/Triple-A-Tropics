(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const engine = window.ESC2016Engine;
  const data = {...window.ESC2016,catalog:[...window.ESCCountryCatalog,...engine.ASC_STATES]};
  const points = [1,2,3,4,5,6,7,8,10,12];
  const rows = new Map();
  let contest, scores, order, events, cursor, juryCount, publicCount, featuredEntry;
  let playing = false, busy = false, runToken = 0;
  let active = new Set(), revealed = new Set(), phase = 'jury';
  let sound = false;
  const soundPlayer=new window.ESCSound();
  let seedCounter=0;
  const freshSeed=()=>`contest-${Date.now().toString(36)}-${++seedCounter}-${Math.random().toString(36).slice(2,8)}`;
  const emptySimulation=()=>{const seed=freshSeed();return {preset:'random',odds:{},juryOdds:{},televoteOdds:{},appeal:{},surprise:45,split:35,seed,oddsSeed:seed,finalistIds:[],voterIds:[],voterMode:'finalists',juryOrder:'suspense'};};
  let simulation=emptySimulation();
  let replay={replayYear:2016,omittedIds:[],seed:'replay-2016',juryOrder:'original'},draftReplay={...replay,omittedIds:[]};
  let draftOdds={},draftJuryOdds={},draftTelevoteOdds={},draftFinalistIds=[],draftVoterIds=[],rosterEditor;
  const draftCountries=()=>draftFinalistIds.map(id=>data.catalog.find(c=>c.id===id));
  let reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('reducedMotion').checked = reduced;
  let motion = new window.ESCMotion.Controller({rate:Number($('speed').value),reduced,commitStyles:false});
  let track = window.ESCTrack;
  const timing = window.ESCTiming, particles = window.ESCParticles;
  const vienna = window.ESCVienna, copenhagen = window.ESCCopenhagen, moscow = window.ESCMoscow, dusseldorf = window.ESCDusseldorf, oslo = window.ESCOslo, lisbon = window.ESCLisbon, baku = window.ESCBaku, kyiv = window.ESCKyiv, telaviv = window.ESCTelAviv, liverpool = window.ESCLiverpool, rotterdam = window.ESCRotterdam, malmo = window.ESCMalmo, turin = window.ESCTurin, basel = window.ESCBasel, malmo24 = window.ESCMalmo2024, liverpoolV2 = window.ESCLiverpoolV2;
  const bv2=window.ESCBaselV2,bv2Art=window.ESCBaselV2Art;
  const mv2=window.ESCMalmoV2Motion, mv2Map=window.ESCMalmoV2Map;
  const themedFlagSource=window.ESCFlags.board;
  let baselBackdrop=null;
  let turinCountryMedia=null;
  let lastRace = -1, heldRace = null;
  let ballotTheme = '2016', onAirJury = 0, pendingBoard = null;
  const insetRows = new Map(), broadcastRows = new Map();
  const ease = 'cubic-bezier(.35,0,.2,1)';
  const isNarrow = () => matchMedia('(max-width:650px)').matches;
  const isMobile = () => isNarrow();
  // A compact list and its final twelve share a single stage. Never
  // re-parent live tiles or change coordinate systems under a moving cue.
  // A flight over a flag lands inside its slot. Newer boards place the tile
  // beside the total, so a switch between these layouts must wait for landing.
  const rowAwardThemes=new Set(['2021','2022','2023','2023-v2','2024','2024-v2','2025','2025-v2']);
  // ASC uses the same player with a fixed mix, independent of both editor drafts.
  const ascMix=Object.freeze(window.ESCStudioModel.preset('asc'));
  const usesStudio=(theme=document.documentElement.dataset.theme)=>theme==='studio'||theme==='asc';
  let queuedTheme=null,studioMix;
  const themeKey='eurovision-scoreboard-theme',studioPrompt=$('setupStudio').textContent;
  function setupThemeLink(theme){
    $('setupStudio').textContent=theme==='studio'?
      'edit '+studio.selection().name+' in Theme Studio':studioPrompt;
  }
  // Only pass the two rosters. Standings, votes, odds and seed never
  // leave the player, even if the editor opens over a paused reveal.
  function studioLineup(){
    const setup=$('settingsDialog').open;
    if(setup&&document.querySelector('input[name="mode"]:checked').value!=='historical'){
      if(draftFinalistIds.length<11||!draftVoterIds.length)return null;
      return {finalistIds:[...draftFinalistIds],voterIds:[...draftVoterIds],combined:false};
    }
    const field=setup?engine.getReplayArchive(data,draftReplay.replayYear):contest;
    if(!field)return null;
    const ids=list=>list.map(c=>c.id);
    const finalistIds=ids(field.contestants).filter(id=>!setup||!draftReplay.omittedIds.includes(id));
    if(finalistIds.length<11||!field.voters.length)return null;
    return {finalistIds,voterIds:ids(field.voters),combined:field.format==='combined'};
  }
  const studio=window.ESCStudio.create({catalog:data.catalog,pause,lineup:studioLineup,
    reduced:()=>$('settingsDialog').open?$('reducedMotion').checked:reduced,
    onApply:()=>chooseTheme('studio')});
  function chooseTheme(theme){
    // Legacy reveal sequences assume exactly the ten Eurovision awards.
    if(contest?.mode==='upload'&&theme!=='asc'){$('theme').value='asc';return;}
    const live=document.documentElement.dataset.theme;
    // The same dropdown entry can now represent a different mix. Compare with
    // the immutable on-air copy, including when undoing a queued theme switch.
    const refresh=theme==='studio'&&live===theme&&
      Object.entries(studio.selection()).some(([key,value])=>studioMix[key]!==value);
    const inBallot=pendingBoard||['jury-single','jury-twelve'].includes(events?.[cursor]?.type);
    if(theme===live&&!refresh){queuedTheme=null;}
    else if((busy||inBallot)&&(rowAwardThemes.has(theme)&&!rowAwardThemes.has(live)||
      usesStudio(theme)||usesStudio(live)||theme.endsWith('-v2')||live.endsWith('-v2'))){
      queuedTheme=theme;
    }else{
      queuedTheme=null;
      applyTheme(theme);
    }
    $('theme').title=queuedTheme?(phase==='jury'?'Applies after this jury':'Applies after this reveal'):'';
    $('themePending').textContent=$('theme').title;
    $('theme').value=queuedTheme||document.documentElement.dataset.theme;
    setupThemeLink($('theme').value);
    // Persist the user's selection on Apply, even if the current ballot
    // still needs to finish. Reloading starts a new contest at a safe cut.
    try{localStorage.setItem(themeKey,$('theme').value);}catch{}
  }
  function applyQueuedTheme(){
    if(!queuedTheme)return;
    const theme=queuedTheme;
    queuedTheme=null;
    $('theme').title='';$('themePending').textContent='';
    applyTheme(theme);
  }
  function applyTheme(value) {
    if(heldRace){
      setStatus(heldRace.status);
      heldRace=null;
      $('play').disabled=false;
    }
    const theme=['2009','2010','2011','2012','2013','2014','2015','2017','2018','2019','2021','2022','2023','2023-v2','2024','2024-v2','2025','2025-v2','studio','asc'].includes(value)?value:'2016';
    if(document.documentElement.dataset.theme!==theme)clearJuryReaction();
    if(usesStudio()&&phase==='public'){
      const ordinal={'2023':'liverpoolPublicOrdinal','2024':'malmo24PublicOrdinal','2025':'baselPublicOrdinal'}[theme];
      if(ordinal)$('broadcast').dataset[ordinal]=String(Math.max(1,publicCount));
    }
    if(usesStudio(theme))studioMix=theme==='asc'?ascMix:studio.selection();
    else if(usesStudio())window.ESCStudioScene.clear($('studioLive'));
    if(document.documentElement.dataset.theme==='2023-v2'&&theme!=='2023-v2')clearLiverpoolV2();
    if(document.documentElement.dataset.theme==='2024-v2'&&theme!=='2024-v2'){clearMV2();mv2Map.prepare();}
    if(bv2.visible()&&theme!=='2025-v2'){
      bv2.clear($('broadcast'));bv2Art.clear($('broadcast'));
    }
    document.documentElement.dataset.theme=theme;
    if(!reduced){
      window.ESCLateLinks.prepare(theme);
      window.ESCModernLinks.prepare(theme);
    }
    if(theme!=='2014')window.ESCCopenhagenLink.prepare();
    if(theme==='2014')document.fonts?.load('740 64px LisbonMontserrat').catch(()=>{});
    if(theme==='2015'&&!reduced){
      document.fonts?.load('560 40px LisbonMontserrat').catch(()=>{});
      window.ESCClassicLinks.prepareVienna();
    }else $('viennaLanding').replaceChildren();
    // Older themes use the main window for the recipient. A modern jury
    // caption instead identifies the delegation that just cast its vote.
    if(rowAwardThemes.has(theme)&&contest&&phase==='jury'){
      const voter=contest.voters[onAirJury]||contest.voters[0];
      panelFlag($('mainFlag'),voter);
      $('countryCaption').textContent=voter.name;
    }
    if(theme==='2023-v2'&&contest&&phase==='jury'){
      v2PrepareMap(contest.voters[juryCount]);
      $('broadcast').dataset.v2Awarded=String(juryCount>onAirJury);
      $('broadcast').dataset.v2Settled=String(cursor>0);
    }
    if(theme==='2025-v2'){
      bv2.clear($('broadcast'));
      if(juryCount>onAirJury)$('bv2Twelve').style.visibility='hidden';
      $('broadcast').dataset.bv2View=cursor&&phase==='jury'?'board':'overview';
      if(contest)bv2Delegation(contest.voters[onAirJury]||contest.voters[0]);
    }
    if(theme==='2024-v2'){
      if(!reduced)mv2Map.preload();
      $('broadcast').dataset.mv2View=cursor&&phase==='jury'?'board':'overview';
      if(contest)mv2Delegation(contest.voters[onAirJury]||contest.voters[0]);
    }
    $('theme').value=theme;
    $('broadcast').dataset.v2Overview=String(!cursor&&!pendingBoard&&!busy);
    document.querySelectorAll('.flag-image').forEach(img=>{
      if(!img.dataset.native)img.src=themedFlagSource(theme,img.dataset.country);
    });
    if(contest)syncEntryPhoto();
    if(theme==='2013'&&!reduced)for(const id of ['malmoRowErase','malmoRowReturn','malmoRowEraseMask','malmoRowReturnMask','malmoPlateCrystal']){const image=$(id);if(typeof image.decode==='function')image.decode().catch(()=>{});}
    if(theme==='2022'&&!reduced){prepareTurinCountry();if(!isMobile())prepareTurinWaves();}
    if(theme==='2013'&&!isMobile()&&!reduced)malmo.prepareCrystal($('malmoCrystalTexture'));
    rows.forEach((row,id)=>{const tile=row.querySelector('.award-tile');(rowAwardThemes.has(theme)?row:row.querySelector('.flag-slot')).append(tile);rotterdamCard(row,theme==='2021');const label=countryLabel(byId(id));window.ESCScoreLettering.set(row.querySelector('.country-name'),label);row.querySelector('.award-fill').dataset.label=label;});
    soundPlayer.stop();
    if(contest){clearBroadcastInset();if(!busy){refreshGeometry();layout();}updateProgress();}
    if(theme!=='2024')clearMalmo24();
    syncBackdrop();
    if(usesStudio(theme))showStudioBoard();
    updateRaceControl();
  }
  let savedTheme='2016';
  try{savedTheme=localStorage.getItem(themeKey)||'2016';}catch{}
  const launchParams=new URLSearchParams(window.location?.search);
  const importLink=launchParams.get('import')==='asc';
  applyTheme(importLink||launchParams.get('theme')==='asc'||launchParams.get('draw')==='asc'?'asc':savedTheme);
  setupThemeLink($('theme').value);
  const ranked = () => engine.rank(contest,scores,{phase:phase === 'jury' ? 'jury' : 'final',previousOrder:order,juryCount});
  const byId = id => contest.contestants.find(c => c.id === id);
  function countryLabel(c) {const theme=document.documentElement.dataset.theme;if(theme==='2024-v2'||theme==='2025-v2')return c.name.toUpperCase();return ['2009','2010','2011','2012','2017','2018','2021','2022','2025'].includes(theme)?(['2017','2018'].includes(theme)&&c.id==='nl'?'The Netherlands':c.id==='ba'?(['2011','2012'].includes(theme)?'Bosnia & Herzegovina':'Bosnia&Herzegovina'):c.name):c.id==='nl'?'THE NETHERLANDS':c.name.toUpperCase();}
  function flag(id, parent, themed=false) {
    parent.replaceChildren();
    const img=document.createElement('img');
    img.className=themed?'flag-image':'';img.dataset.country=id;img.alt='';
    if (!themed && id.startsWith('us-') && parent.tagName==='TD') img.loading='lazy';
    img.src=themed?themedFlagSource(document.documentElement.dataset.theme,id):window.ESCFlags.source('flags',id);
    parent.append(img);return img;
  }
  // A video window has room for the entire national flag. Scoreboard plates
  // have different artwork and should never be substituted on a theme change.
  function panelFlag(parent,country) {
    const img=document.createElement('img'),name=document.createElement('span');
    img.className='flag-image';img.dataset.native='true';img.dataset.country=country.id;
    img.src=window.ESCFlags.source('flags-native',country.id);img.alt=country.name;
    name.className='panel-name';name.textContent=country.name;
    name.setAttribute('aria-hidden','true');
    if(parent===$('mainFlag'))$('onAir').style.setProperty('--jury-letters',String(country.name.length));
    parent.dataset.longName=String(country.name.length>16);
    parent.replaceChildren(img,name);
  }
  function syncEntryPhoto() {
    // A rehearsal still can illustrate the actual entry, never its jury.
    const photo=featuredEntry && contest.mode==='historical' && contest.year===2016 &&
      document.documentElement.dataset.theme==='2016' && window.ESC2016Photos?.[featuredEntry.id];
    const portrait=$('entryPhoto'),credit=$('photoCredit');
    portrait.hidden=!photo;
    $('countryCard').classList.toggle('has-photo',Boolean(photo));
    credit.hidden=!photo || phase!=='jury';
    if(!photo){
      portrait.removeAttribute('src');portrait.alt='';portrait.style.objectPosition='';
      credit.removeAttribute('href');credit.textContent='';
      return;
    }
    portrait.src=photo.src;
    portrait.alt=`${photo.artist || featuredEntry.artist || featuredEntry.name} rehearsing at Eurovision 2016`;
    portrait.style.objectPosition=photo.position || '50% 40%';
    credit.href=photo.source;
    credit.textContent=`Photo: ${photo.credit} · ${photo.license}`;
  }
  function setStatus(message) { $('status').textContent = message; }
  function setFeatured(country, subtitle, label, award) {
    $('broadcast').dataset.phase = phase;syncBackdrop();
    $('countryCard').classList.toggle('revealing', award !== undefined);
    $('broadcast').dataset.jurySummary=String(phase==='public'&&award===undefined);
    $('featuredName').textContent = country.name;
    $('featuredSubtitle').textContent = subtitle;
    $('cardEyebrow').textContent = label;
    $('awardNumber').textContent = award === undefined ? '' : award;
    $('countryCaption').textContent = phase === 'jury' ? contest.voters[Math.min(juryCount,contest.voters.length-1)].name : country.artist || country.name;
    panelFlag($('mainFlag'),country);
    featuredEntry=phase==='jury' && award===12 ? country : null;
    syncEntryPhoto();
    flag(country.id, $('entryFlag'),true);
    flag(phase==='jury'?contest.voters[Math.min(juryCount,contest.voters.length-1)].id:country.id,$('captionFlag'),true);
  }
  function showJuryLeader(){
    const leader=order[0],theme=document.documentElement.dataset.theme;
    setFeatured(leader,'The public results are coming in','JURY LEADER');
    $('countryCaption').textContent=['2023','2024','2025'].includes(theme)?leader.name:'Televoting';
    updateProgress();
  }
  function buildRows() {
    $('scoreboard').replaceChildren(); rows.clear();
    contest.contestants.forEach(c => {
      const row = document.createElement('div'); row.className = 'score-row'; row.dataset.country = c.id; row.setAttribute('role','listitem');
      const flagSlot = document.createElement('div'); flagSlot.className = 'flag-slot'; flag(c.id, flagSlot,true);
      const tile = document.createElement('span'); tile.className = 'award-tile'; tile.setAttribute('aria-hidden','true'); flagSlot.append(tile);
      const name = document.createElement('span'); name.className = 'country-name'; window.ESCScoreLettering.set(name,countryLabel(c));
      const total = document.createElement('span'); total.className = 'score-total'; total.textContent = '0';
      const fill = document.createElement('span'); fill.className = 'award-fill';fill.setAttribute('aria-hidden','true');fill.dataset.label=countryLabel(c);fill.dataset.total='0';
      const body = document.createElement('div'); body.className = 'row-body';
      const inlineFlag=document.createElement('img');inlineFlag.className='row-flag';inlineFlag.src=themedFlagSource('2015',c.id);inlineFlag.alt='';
      body.append(fill,name,total,inlineFlag);
      const shine = document.createElement('span'); shine.className = 'row-shine';
      const sparks = document.createElement('span'); sparks.className = 'spark-field'; shine.append(sparks);
      row.append(body,flagSlot,shine);if(rowAwardThemes.has(document.documentElement.dataset.theme))row.append(tile);rotterdamCard(row,document.documentElement.dataset.theme==='2021'); $('scoreboard').append(row); rows.set(c.id,row);
    });
  }
  function layout() {
    const mobile = isMobile();
    $('scoreboard').dataset.track=mobile?'phone':'desktop';
    order.forEach((c,i) => {
      const row = rows.get(c.id);
      row.style.transform = track.transformAt(i,mobile);
      // Keep an alternate pose for rotation while native effects are
      // paused. CSS uses it only across an actual column-count change.
      row.style.setProperty('--alternate-pose',track.transformAt(i,!mobile));
      row.style.zIndex = active.has(c.id) ? 5 : 1;
      if(v2Visible()){
        let rank=row.querySelector('.lv2-rank');
        if(!rank){
          rank=document.createElement('span');rank.className='lv2-rank';rank.setAttribute('aria-hidden','true');
          row.querySelector('.row-body').append(rank);
        }
        const digits=String(i+1).padStart(2,'0');
        if(rank.textContent!==digits)rank.textContent=digits;
        row.classList.toggle('lv2-leading',i===0&&scores[c.id]>0);
        row.style.setProperty('--lv2-fit',String(liverpoolV2.labelFit(c.name)));
        row.style.setProperty('--lv2-overview-fit',String(liverpoolV2.labelFit(c.name,true)));
      }
      if(bv2.visible()){
        if(row.dataset.name!==c.name)row.dataset.name=c.name;
        row.classList.toggle('bv2-leading',i===0&&scores[c.id]>0);
        row.style.setProperty('--bv2-fit',String(bv2.labelFit(c.name,row)));
      }
      if(mv2Visible()){
        row.style.clipPath='';
        row.classList.toggle('mv2-leading',i===0&&scores[c.id]>0);
        row.style.setProperty('--mv2-lag',-((i*13)%68)/10+'s');
        row.style.setProperty('--mv2-fit',String(mv2.labelFit(c.name,$('broadcast').dataset.mv2View==='overview')));
      }
      if(document.documentElement.dataset.theme==='2010')row.style.clipPath='none';
      row.setAttribute('aria-label', `${i+1}. ${c.name}: ${scores[c.id]} points`);
    });
    syncBaselRanks();
  }
  function syncBaselRanks(promoted=new Set()) {
    const rail=$('baselRanks');
    if(document.documentElement.dataset.theme!=='2025'){rail.replaceChildren();return;}
    if(rail.children.length!==order.length){rail.replaceChildren();for(let i=0;i<order.length;i++){const cell=document.createElement('div');cell.className='basel-rank-slot';cell.append(document.createElement('span'));rail.append(cell);}}
    const mobile=isMobile(),scrollTop=mobile?0:$('scoreboard').scrollTop;
    rail.dataset.track=mobile?'phone':'desktop';
    order.forEach((c,i)=>{
      const cell=rail.children[i],text=promoted.has(c.id)?'▲':String(i+1).padStart(2,'0');
      cell.style.transform=track.transformAt(i,mobile)+(scrollTop?` translateY(-${scrollTop}px)`:'');
      cell.style.setProperty('--alternate-pose',track.transformAt(i,!mobile));
      if(cell.children[0].textContent!==text)cell.children[0].textContent=text;
    });
  }
  function refreshGeometry() {
    track=window.ESCTrack.forCount(contest.contestants.length,document.documentElement.dataset.theme,$('broadcast').dataset.mv2View==='overview');
    sizeBoard();
  }
  function syncBackdrop(rewind=false) {
    if(!baselBackdrop)baselBackdrop=basel.createBackdrop($('baselBackground'));
    baselBackdrop.sync(document.documentElement.dataset.theme==='2025',reduced);
    if(bv2.visible()&&contest){
      const voter=contest.voters[onAirJury]||contest.voters[0];
      bv2Art.sync($('broadcast'),voter,window.ESCFlags.source('flags',voter.id),liverpool.countryColours(voter.id),reduced);
    }
    const selected=document.documentElement.dataset.theme,narrow=isNarrow(),speed=Number($('speed').value);
    // A second video on the Lisbon board can halve Chrome's animation
    // cadence. Keep the same 25 fps loop on the image decoder instead.
    const fibres=$('lisbonJuryBackground');
    if(selected==='2018'&&phase==='jury'&&!narrow&&!reduced){
      if(!fibres.src)fibres.src='backgrounds/lisbon-2018-jury.webp';
    }else if(fibres.src)fibres.removeAttribute('src');
    // Carry the settled globe into the public vote, even across a pause.
    if(selected==='2015')window.ESCClassicLinks.syncViennaStudio($('viennaLanding'),narrow||phase!=='jury');
    for(const [id,theme] of [['bv2Hosts','2025-v2'],['mv2Hosts','2024-v2'],['lv2Hosts','2023-v2'],['baselHosts','2025'],['turinBackground','2022'],['turinHosts','2022'],['turinPublicHosts','2022'],['malmoBackground','2013'],['malmoHosts','2013'],['rotterdamHosts','2021'],['rotterdamPublicHosts','2021'],['liverpoolHosts','2023'],['liverpoolPublicHosts','2023'],['telavivBackground','2019'],['telavivHosts','2019'],['telavivPublicHosts','2019'],['kyivBackground','2017'],['kyivHosts','2017'],['kyivPublicHosts','2017'],['lisbonPublicHosts','2018'],['bakuBackground','2012'],['bakuHosts','2012'],['lisbonBackground','2018'],['lisbonHosts','2018'],['copenhagenBackground','2014'],['moscowBackground','2009'],['moscowPublicBackground','2009'],['osloBackground','2010'],['osloHosts','2010'],['dusseldorfBackground','2011'],['dusseldorfHosts','2011'],['viennaBackground','2015'],['viennaHosts','2015'],['stockholmHosts','2016'],['stockholmBackground','2016']]){
      const video=$(id);if(typeof video.play!=='function')continue;
      // Warm the selected theme's local clips before its first cue.
      const preload=selected===theme&&!narrow&&!reduced?'auto':'none';
      if(video.preload!==preload)video.preload=preload;
      if(id==='turinHosts')window.ESCTurinCountry?.presentHosts?.(video,selected===theme&&phase==='jury'&&!narrow&&!reduced&&
        ['compact','expanding'].includes($('broadcast').dataset.broadcastView));
      if(selected!==theme&&!rewind&&video.paused)continue;
      const ambient=!id.endsWith('Hosts');
      const rate=ambient?1:speed*(id==='malmoHosts'?malmo.timing.presenterRate:1);
      if(!video.muted)video.muted=true;
      if(video.playbackRate!==rate)video.playbackRate=rate;
      if(rewind&&video.readyState>0)video.currentTime=0;
      const view=$('broadcast').dataset;
      let visible=selected===theme&&!narrow;
      if(visible){
        if(ambient){
          if(id==='moscowBackground')visible=phase==='jury';
          if(id==='moscowPublicBackground')visible=phase!=='jury';
          if(id==='viennaBackground')visible=!$('viennaLanding').children.length;
        }else if(id.endsWith('PublicHosts')){
          visible=phase==='public';
        }else if(phase!=='jury')visible=false;
        else if(id==='bv2Hosts')visible=['expanding','board'].includes(view.bv2View)&&view.bv2Solo!=='true';
        else if(id==='mv2Hosts')visible=['compact','expanding'].includes(view.mv2View);
        else if(id==='malmoHosts')visible=['intro','crystal'].includes(view.malmoView)&&view.malmoComposite!=='true';
        else if(id==='osloHosts')visible=['intro','plates'].includes(view.osloView);
        else if(id==='bakuHosts')visible=['intro','list'].includes(view.bakuView);
        else if(id==='dusseldorfHosts')visible=['intro','list'].includes(view.dusseldorfView);
        else visible=['compact','expanding'].includes(view.broadcastView);
      }
      // Ambient loops are independent of the voting clock. Presenter inserts
      // still pause and change speed with the reveal they belong to.
      if(visible&&!reduced&&(ambient||(playing||busy)&&!motion.paused)){
        if(video.paused)video.play().catch(()=>{});
      }else if(!video.paused)video.pause();
    }
    for(const [id,visible] of [['malmo2024Hosts',phase==='jury'&&$('broadcast').dataset.malmo24Reaction!=='true'],['malmo2024PublicHosts',phase==='public']]){
      const video=$(id);if(typeof video.play!=='function')continue;
      const preload=malmo24Visible()?'auto':'none';
      if(video.preload!==preload)video.preload=preload;
      if(!video.muted)video.muted=true;
      if(video.playbackRate!==speed)video.playbackRate=speed;
      if(rewind&&video.readyState>0)video.currentTime=0;
      if(malmo24Visible()&&visible&&!narrow&&!reduced&&(playing||busy)&&!motion.paused){
        if(video.paused)video.play().catch(()=>{});
      }else if(!video.paused)video.pause();
    }
    syncTurinCountryMedia();
  }
  function syncTurinCountryMedia() {
    for(const video of document.querySelectorAll('.turin-country-video')){
      video.playbackRate=Number($('speed').value);
      if(document.documentElement.dataset.theme==='2022'&&!motion.paused&&!reduced)video.play().catch(()=>{});else video.pause();
    }
  }
  function clearInset(preserveRotterdamFold=false) {
    clearJuryReaction();
    $('conceptPreview').replaceChildren();
    clearMalmo24();clearLiverpoolV2();clearMV2();if(bv2.visible())bv2.clear($('broadcast'));
    $('baselAwardCard').style.opacity='0';$('baselAwardCard').replaceChildren();
    $('broadcast').dataset.turinReaction='false';$('turinReaction').replaceChildren();
    clearMalmoInset();clearMoscowInset();clearDusseldorfInset();clearOsloInset();clearBakuInset();
    clearBroadcastInset();
    document.querySelectorAll('.liverpool-rank-echo').forEach(n=>n.remove());
    clearRotterdamReaction();$('rotterdamAwardBackdrop').replaceChildren();if(!preserveRotterdamFold)$('rotterdamUpperFold').style.transform='';
    $('broadcast').dataset.liverpoolPublicReaction='false';
    $('broadcast').dataset.liverpoolReaction='false';$('liverpoolReaction').replaceChildren();$('countryCard').style.clipPath='';
    $('broadcast').dataset.copenhagenView='full';
    $('copenhagenInset').replaceChildren();insetRows.clear();
    $('scoreboard').style.opacity='';$('scoreboard').style.clipPath='';
    $('broadcastPanel').style.opacity='';$('copenhagenInset').style.opacity='';
  }
  function buildInset(ballot) {
    clearInset();
    if(isMobile()||document.documentElement.dataset.theme!=='2014')return;
    const awards=Object.entries(ballot).filter(([,p])=>p<=7).sort((a,b)=>b[1]-a[1]);
    awards.forEach(([id,amount],i)=>{
      const row=document.createElement('div');row.className='inset-row';row.dataset.country=id;
      row.style.left=i<4?'2.2%':'51.8%';row.style.top=`${5.74+(i<4?i:i-4)*21.72}%`;row.style.opacity='0';
      const badge=document.createElement('span');badge.className='inset-badge';badge.textContent=amount;
      const flagBox=document.createElement('span');flagBox.className='inset-flag';flag(id,flagBox,true);
      const name=document.createElement('span');name.className='inset-name';window.ESCScoreLettering.set(name,id==='nl'?'THE NETHERLANDS':byId(id).name.toUpperCase());
      row.append(badge,flagBox,name);$('copenhagenInset').append(row);insetRows.set(id,row);
    });
    $('broadcast').dataset.copenhagenView='compact';
  }
  async function expandInset(clock,token) {
    if($('broadcast').dataset.copenhagenView!=='compact')return true;
    // The television feed dissolves to the complete board before eight.
    // The same clock owns the dissolve, so pause/reset cannot leave a half-board.
    if(document.documentElement.dataset.theme!=='2014'||isMobile()){clearInset();return clock.wait(copenhagen.timing.expand);}
    $('broadcast').dataset.copenhagenView='expanding';
    const done=await Promise.all([
      clock.animate($('scoreboard'),[{opacity:0},{opacity:1}],{duration:copenhagen.timing.expand,easing:'linear'}),
      clock.animate($('broadcastPanel'),[{opacity:0},{opacity:1}],{duration:copenhagen.timing.expand,easing:'linear'}),
      clock.animate($('copenhagenInset'),[{opacity:1},{opacity:0}],{duration:copenhagen.timing.expand,easing:'linear'})
    ]);
    if(done.includes(false)||token!==runToken)return false;
    clearInset();return true;
  }
  function clearBroadcastInset() {
    $('scoreboard').setAttribute('aria-hidden','false');$('scoreboard').inert=false;
    $('broadcast').dataset.broadcastView='full';
    $('broadcastSmall').replaceChildren();broadcastRows.clear();
    $('broadcastInset').style.opacity='';
    for(const id of ['viennaHosts','stockholmHosts'])$(id).style.opacity='';
    $('broadcastSmall').style.overflow='';$('broadcastSmall').style.opacity='';$('broadcastSmall').style.clipPath='';$('turinHostWindow').style.clipPath='';
    const hostWindow=$('lisbonHostWindow');hostWindow.classList.remove('lisbon-host-exiting');
    const hostMask=hostWindow.querySelector('.lisbon-mask');
    if(hostMask){hostMask.style.transform='translate3d(0,0,0)';hostMask.querySelector('.lisbon-surface').style.transform='translate3d(0,0,0)';}
    const liverpoolMask=$('liverpoolHostWindow').querySelector('.lisbon-mask');
    if(liverpoolMask){liverpoolMask.style.transform='';liverpoolMask.querySelector('.lisbon-surface').style.transform='';}
    const telavivMask=$('telavivHostWindow').querySelector('.lisbon-mask');
    if(telavivMask){telavivMask.style.transform='';telavivMask.querySelector('.lisbon-surface').style.transform='';}
    const kyivMask=$('kyivHostWindow').querySelector('.lisbon-mask');
    if(kyivMask){kyivMask.style.transform='translate3d(0,0,0)';kyivMask.querySelector('.lisbon-surface').style.transform='translate3d(0,0,0)';}
    rows.forEach(row=>{row.style.opacity='';row.classList.remove('basel-entering');row.querySelectorAll('.basel-surface').forEach(n=>n.remove());});
  }
  function buildBroadcastInset(ballot,theme) {
    clearBroadcastInset();
    if(isMobile()||document.documentElement.dataset.theme!==theme)return;
    const awards=Object.entries(ballot).filter(([,p])=>p<=(theme==='2015'?7:10)).sort((a,b)=>b[1]-a[1]);
    const split=theme==='2015'?4:5;
    awards.forEach(([id,amount],i)=>{
      const row=document.createElement('div');row.className='broadcast-small-row';row.dataset.country=id;
      row.style.left=theme==='2025'?'0':i<split?'0':theme==='2023-v2'?'51.50079%':theme==='2022'?'50.612245%':theme==='2021'?'50.819672%':theme==='2019'?'51%':['2017','2018'].includes(theme)?'50.292398%':'52%';row.style.top=`${theme==='2025'?i*100/9:(i%split)*(theme==='2015'?24:20)}%`;row.style.opacity='0';
      const badge=document.createElement('span');badge.className='broadcast-small-badge';badge.textContent=amount;
      const total=document.createElement('span');total.className='broadcast-small-total';total.textContent=String(scores[id]+(['2017','2018'].includes(theme)?0:amount));
      const flagBox=document.createElement('span');flagBox.className='broadcast-small-flag';flag(id,flagBox,true);
      const name=document.createElement('span');name.className='broadcast-small-name';window.ESCScoreLettering.set(name,countryLabel(byId(id)));
      if(theme==='2023-v2'){
        row.style.setProperty('--lv2-fit',String(liverpoolV2.labelFit(byId(id).name)));
        total.dataset.digits=String(total.textContent.length);
      }
      if(theme==='2021'){const card=document.createElement('div');card.className='rotterdam-list-card';card.append(badge,total,flagBox,name);row.append(card);}else if(theme==='2022'){
        const score=document.createElement('span');score.className='turin-list-score';
        score.append(badge,total);row.append(score,flagBox,name);
      }else row.append(badge,total,flagBox,name);
      if(theme==='2016'){
        const beam=document.createElement('span');beam.className='row-shine';
        const sparks=document.createElement('span');sparks.className='spark-field';
        row.append(beam,sparks);
      }
      $('broadcastSmall').append(row);broadcastRows.set(id,row);
    });
    if(['2015','2016','2025','2023-v2'].includes(theme)){$('scoreboard').setAttribute('aria-hidden','true');$('scoreboard').inert=true;}
    $('broadcast').dataset.broadcastView='compact';syncBackdrop();
  }
  async function revealBroadcastSmall(id,clock,token) {
    const row=broadcastRows.get(id);if(!row)return true;
    // The inset holds the post-award number from construction. Don't put
    // the old score back while the hidden full board finishes counting.
    const t=timing.small,width=t.listFront.at(-1);
    const edge=t.listFront.map(x=>({opacity:1,clipPath:'inset(0 '+(1-x/width)*100+'% 0 0)'}));
    const light=t.listCore.map(x=>({opacity:1,transform:'translate3d('+((x-14)/92*100)+'%,0,0)'}));
    const result=await Promise.all([
      clock.animate(row,edge,{duration:t.listFill,easing:'linear'}),
      clock.animate(row.querySelector('.row-shine'),light,{duration:t.fill,easing:'linear',commitStyles:false}),
      clock.animate(row.querySelector('.broadcast-small-total'),[
        {opacity:0},{opacity:0,offset:12/13},{opacity:1}
      ],{duration:t.fill,easing:'linear'}),
      particles.play(row.querySelector('.spark-field'),clock,{
        kind:'stockholmList',seed:id+'-'+cursor,duration:t.listGlitter,sweep:t.listFill,front:t.listFront,
        scale:$('broadcast').getBoundingClientRect().width/1920
      })
    ]);
    return !result.includes(false)&&token===runToken;
  }
  async function expandBroadcastInset(clock,token) {
    if($('broadcast').dataset.broadcastView!=='compact')return true;
    const theme=ballotTheme;
    if(isMobile()||document.documentElement.dataset.theme!==theme){clearBroadcastInset();return true;}
    const origins=new Map([...broadcastRows].map(([id,row])=>[id,row.getBoundingClientRect()]));
    rows.forEach(row=>{row.style.opacity='0';});
    $('broadcast').dataset.broadcastView='expanding';
    $('scoreboard').setAttribute('aria-hidden','false');$('scoreboard').inert=false;
    const host=$(theme==='2015'?'viennaHosts':'stockholmHosts');
    const moves=[clock.animate(host,[{opacity:1},{opacity:0}],{duration:theme==='2015'?vienna.timing.hostOut:timing.small.hostOut,easing:'linear',commitStyles:false})];
    if(theme==='2015'){
      // The seven existing lines carry into the board one at a time. Transfer
      // ownership at each departure so the compact and full copies never double.
      const awarded=[...broadcastRows.keys()];
      order.forEach((country,index)=>{
        const row=rows.get(country.id),origin=origins.get(country.id),base=track.transformAt(index,false);
        if(origin){
          const end=row.getBoundingClientRect(),delay=vienna.timing.expandLead+awarded.indexOf(country.id)*vienna.timing.expandStagger;
          moves.push((async()=>{
            if(!await clock.wait(delay)||token!==runToken)return false;
            broadcastRows.get(country.id).style.opacity='0';row.style.opacity='1';
            return clock.animate(row,[{transform:`${base} translate3d(${(origin.left-end.left)/end.width*100}%,${(origin.top-end.top)/end.height*100}%,0)`},{transform:base}],{duration:vienna.timing.expand,easing:'cubic-bezier(.42,0,.58,1)',commitStyles:false});
          })());
        }else moves.push(clock.animate(row,[{opacity:0},{opacity:1}],{delay:vienna.timing.expandLead+160,duration:vienna.timing.expand,easing:'linear',commitStyles:false}));
      });
    }else{
      [...broadcastRows.values()].forEach((row,i)=>moves.push(clock.animate(row,[{opacity:1},{opacity:0}],{delay:(i%5)*120,duration:160,easing:'linear',commitStyles:false})));
      order.forEach((country,index)=>{
        const row=rows.get(country.id),delay=timing.small.entryLead+index%track.geometry.rowsPerColumn*timing.small.entryStagger;
        moves.push((async()=>{
          if(!await clock.wait(delay)||token!==runToken)return false;
          return (await Promise.all([
            clock.animate(row,[{opacity:1,clipPath:'inset(0 100% 0 0)'},{opacity:1,clipPath:'inset(0)'}],{duration:timing.small.entry,easing:'linear',commitStyles:false}),
            sweep(row,clock,timing.small.entry)
          ])).every(Boolean);
        })());
      });
    }
    if((await Promise.all(moves)).includes(false)||token!==runToken)return false;
    clearBroadcastInset();layout();syncBackdrop();
    if(theme==='2016'){
      // SVT first exposes the previous running order, THEN sorts the 1–10
      // awards in full view. Sorting behind the hosts skipped this whole beat.
      if(!await clock.wait(timing.small.boardRead)||token!==runToken)return false;
      if(!await batchReorder(clock,token,timing.small.boardRank,timing.small.boardRankEase))return false;
      if(!await clock.wait(160)||token!==runToken)return false;
    }
    return true;
  }

  // A desktop list may be held for N while the phone rotates. Keep that
  // preview separate from the real scores so it can never commit twice.
  function syncCompactPreview(){
    const list=$('conceptPreview');
    if(!pendingBoard||!isMobile()||busy){
      if(list.children.length)list.replaceChildren();
      return;
    }
    if(list.children.length)return;
    const voter=contest.voters[pendingBoard.index];
    const awards=Object.entries(contest.juryVotes[voter.id]).filter(([,p])=>p<12).sort((a,b)=>b[1]-a[1]);
    awards.forEach(([id,p],i)=>{
      const preview=rows.get(id).cloneNode(true);
      preview.classList.add('awarded');preview.style.transform=track.transformAt(i,true);
      preview.setAttribute('aria-label',byId(id).name+' +'+p+', '+(scores[id]+p)+' total');
      const tile=preview.querySelector('.award-tile'),total=preview.querySelector('.score-total');
      tile.style.clipPath='inset(0)';tile.style.opacity='1';tile.textContent=p;
      total.textContent=String(scores[id]+p);total.dataset.digits=String(total.textContent.length);
      list.append(preview);
    });
  }
  function sizeBoard() {
    const count=contest.contestants.length;
    if(pendingBoard){
      syncCompactPreview();
      const hidden=$('conceptPreview').children.length>0||!isMobile()&&($('broadcast').dataset.broadcastView==='compact'||$('broadcast').dataset.mv2View==='compact'||$('broadcast').dataset.bv2View==='compact');
      $('scoreboard').setAttribute('aria-hidden',String(hidden));$('scoreboard').inert=hidden;
    }
    $('broadcast').classList.toggle('roster-overflow',count>26);
    $('scoreboard').tabIndex=count>26&&!isNarrow()?0:-1;
    $('broadcast').style.setProperty('--row-height',`${track.geometry.rowFraction*100}%`);
    $('broadcast').style.setProperty('--row-width',`${track.geometry.rowWidth*100}%`);
    $('broadcast').style.setProperty('--rows-per-column',track.geometry.rowsPerColumn);
    $('broadcast').style.setProperty('--roster-height',`${count*36}px`);
  }
  $('scoreboard').addEventListener('scroll',()=>{if(document.documentElement.dataset.theme==='2025')syncBaselRanks();});
  function focusAward(id) {
    if(contest.contestants.length<=26||isNarrow())return;
    const board=$('scoreboard'),index=order.findIndex(c=>c.id===id);
    const slot=index%track.geometry.rowsPerColumn,pitch=board.clientHeight/track.geometry.visibleRows;
    board.scrollTop=Math.max(0,slot*pitch-board.clientHeight*.4);
  }
  function numberTo(id, value) {
    const row=rows.get(id), index=order.findIndex(c=>c.id===id);
    const total=row.querySelector('.score-total'),ink=String(value),fill=row.querySelector('.award-fill');
    if(total.textContent!==ink)total.textContent=ink;
    if(total.dataset.digits!==String(ink.length))total.dataset.digits=String(ink.length);
    const insetTotal=broadcastRows.get(id)?.querySelector('.broadcast-small-total');
    if(insetTotal&&insetTotal.textContent!==ink)insetTotal.textContent=ink;
    if(fill.dataset.total!==ink)fill.dataset.total=ink;
    row.setAttribute('aria-label',`${index+1}. ${byId(id).name}: ${value} points`);
  }
  function clearRowAward(id) {
    const row=rows.get(id);
    active.delete(id);
    if(row.classList.contains('twelve')&&mv2Visible())row.querySelector('.row-body').style.transform='';
    row.classList.remove('awarded','twelve','public-active','vienna-focus','dusseldorf-focus','lisbon-twelve-reveal','lisbon-retiring');
    row.classList.toggle('public-done',revealed.has(id));
    const tile=row.querySelector('.award-tile'),fill=row.querySelector('.award-fill');
    delete tile.dataset.wide;delete tile.dataset.pointDigits;delete tile.dataset.malmoHigh;delete tile.dataset.moscowPoints;delete tile.dataset.dusseldorfHigh;delete tile.dataset.osloHigh;delete tile.dataset.bakuHigh;delete row.dataset.osloHigh;
    const image=row.querySelector('.flag-image');
    image.style.opacity='';image.style.transform='';row.querySelector('.flag-slot').style.clipPath='';
    row.querySelector('.flag-slot').style.maskImage='';row.querySelector('.row-body').style.maskImage='';for(const el of [row.querySelector('.flag-slot'),row.querySelector('.row-body')]){el.style.maskSize='';el.style.maskPosition='';el.style.maskRepeat='';}row.querySelector('.score-total').style.opacity='';row.querySelector('.score-total').style.transform='';
    tile.style.clipPath='inset(0 100% 0 0)';tile.style.opacity='';tile.style.transform='';tile.textContent='';
    fill.style.clipPath='inset(0 100% 0 0)';fill.style.opacity='1';fill.style.transform='';
    const card=row.querySelector('.rotterdam-card');if(card)card.style.transform='';
    if(document.documentElement.dataset.theme==='2021'){const total=row.querySelector('.score-total');total.style.transform='';total.style.opacity='';}
    row.querySelector('.row-body').style.backgroundColor='';
    for(const selector of ['.country-name','.score-total'])row.querySelector(selector).style.color='';
    row.querySelectorAll('.malmo24-twelve').forEach(n=>n.remove());
    row.classList.remove('rotterdam-completing','basel-entering','basel-twelve-washing');
    row.querySelectorAll('.basel-surface').forEach(n=>n.remove());
    tile.style.backgroundColor='';tile.style.color='';row.querySelector('.country-name').style.fontWeight='';
    if(ballotTheme==='2025'||v2Visible())row.querySelector('.country-name').style.opacity='1';
    row.querySelectorAll('.rotterdam-depth,.rotterdam-completion').forEach(n=>n.remove());
    row.querySelectorAll('.public-sweep,.lisbon-tele-number,.telaviv-tally-spark,.telaviv-dim,.telaviv-gold-sparks,.turin-wave-window,.turin-public-face').forEach(n=>n.remove());
    if(fill.classList.contains('lisbon-twelve-wash')){fill.classList.remove('lisbon-twelve-wash','telaviv-gold');fill.replaceChildren();}
    row.querySelectorAll('.baku-row-flash,.malmo-shimmer,.malmo-row-crystal,.malmo-score-live').forEach(n=>n.remove());
    row.querySelectorAll('.liverpool-cue,.liverpool-score-cover,.liverpool-completion').forEach(n=>n.remove());
    row.classList.remove('liverpool-public-revealing','liverpool-completing');
    row.classList.remove('liverpool-entering','turin-entering','turin-awarding','lv2-bar-entering');
    row.querySelectorAll('.lv2-ribbon-stack').forEach(n=>n.remove());
    if(v2Visible()){row.style.clipPath='';row.querySelector('.country-name').style.clipPath='';row.querySelector('.flag-slot').style.opacity='';}
    if(document.documentElement.dataset.theme==='2022')row.querySelector('.country-name').style.opacity='1';
    row.querySelector('.row-body').style.clipPath='inset(0)';
    row.querySelector('.row-shine').style.opacity='0';
    if(document.documentElement.dataset.theme==='2023'){tile.style.clipPath='none';tile.style.visibility='hidden';fill.style.clipPath='none';fill.style.visibility='hidden';row.querySelector('.row-body').style.clipPath='none';}else{tile.style.visibility='';fill.style.visibility='';}
    row.style.zIndex='1';
  }
  function clearAwards(ids=rows.keys()) {
    clearJuryReaction();
    for(const id of ids)clearRowAward(id);
    [...$('pointsTray').children].forEach(c => {c.classList.remove('used','dusseldorf-next','vienna-next','telaviv-draining');c.style.background='';});
  }
  async function retireJuryAwards(clock,token,duration,readingHold=false) {
    const ids=[...active];
    // Retire the opaque gold face and its navy ink together. A translucent
    // yellow/blue blend would strand dark lettering on a dark background.
    const goldFaces=new Map();
    if(['2018','2019'].includes(document.documentElement.dataset.theme))for(const id of ids){
      const row=rows.get(id);
      if(!row.classList.contains('twelve'))continue;
      const fill=row.querySelector('.award-fill');
      const name=document.createElement('span');name.className='lisbon-twelve-name';window.ESCScoreLettering.set(name,countryLabel(byId(id)));
      const total=document.createElement('span');total.className='lisbon-twelve-total';total.textContent=scores[id];
      fill.replaceChildren(name,total);fill.classList.add('lisbon-twelve-wash');
      goldFaces.set(fill,lisbonSurface(fill));row.classList.add('lisbon-retiring');
    }
    // Set the completed colour underneath the opaque reveal. Retiring the
    // active face then blends straight to the result, even for zero points.
    if(phase==='public'&&(v2Visible()||mv2Visible()||bv2.visible())){
      for(const id of ids)if(revealed.has(id))rows.get(id).classList.add('public-done');
    }
    const fades=ids.flatMap(id=>['.award-tile','.award-fill'].map(selector=>{
      const layer=rows.get(id).querySelector(selector);
      if(goldFaces.has(layer)){
        const [mask,surface]=goldFaces.get(layer),start={transform:'translate3d(0,0,0)'};
        return Promise.all([
          clock.animate(mask,[start,{transform:lisbon.clippedTransform(-100)}],{duration,easing:lisbon.timing.easing}),
          clock.animate(surface,[start,{transform:lisbon.clippedTransform(100)}],{duration,easing:lisbon.timing.easing})
        ]).then(results=>results.every(Boolean));
      }
      const opacity=layer.style.opacity===''||layer.style.opacity===undefined?1:Number(layer.style.opacity);
      return clock.animate(layer,[{opacity},{opacity:0}],{duration,easing:'linear',commitStyles:false});
    }));
    if(['2009','2010'].includes(document.documentElement.dataset.theme))for(const id of ids)fades.push(clock.animate(rows.get(id).querySelector('.flag-image'),[{opacity:0},{opacity:1}],{duration,easing:'linear'}));
    if(mv2Visible())for(const id of ids){
      const row=rows.get(id);
      if(!row.classList.contains('twelve'))continue;
      if(!isMobile())fades.push(clock.animate(row.querySelector('.row-body'),[
        {transform:mv2.whitePose},{transform:'translateX(0%) scaleX(1)'}
      ],{duration,commitStyles:false}));
      for(const key of ['.country-name','.score-total']){
        fades.push(clock.animate(row.querySelector(key),[{color:'#242422'},{color:'#fff'}],{duration,commitStyles:false}));
      }
    }
    if(readingHold&&clock.reduced)fades.push(clock.wait(duration));
    if((await Promise.all(fades)).includes(false)||token!==runToken)return false;
    ids.forEach(clearRowAward);
    return true;
  }
  async function sweep(row,clock,duration,from=0,easing='linear') {
    const edge=row.querySelector('.row-shine'), sparks=row.querySelector('.spark-field');
    if(document.documentElement.dataset.theme==='2016'){sparks.style.opacity='1';sparks.style.transform='';}
    // The beam is 6% of a row. Translate its layer instead of relaying out
    // every row for each frame of the sweep.
    const at=position=>`translate3d(${position / .06}%,0,0)`;
    const results=await Promise.all([
      clock.animate(edge,[
        {transform:at(from),opacity:0,offset:0},
        {transform:at(from+(100-from)*.03),opacity:1,offset:.03},
        {transform:at(97),opacity:1,offset:.97},
        {transform:at(100),opacity:0,offset:1}
      ],{duration,easing}),
      document.documentElement.dataset.theme==='2016'?particles.play(sparks,clock,{kind:'stockholm',seed:`${row.dataset.country}-${cursor}-${from}`,duration,emission:duration*.9,anchor:time=>[(from+(100-from)*particles.easing(Math.min(1,time/duration),easing))/.75,0],mobile:isNarrow(),scale:$('broadcast').getBoundingClientRect().width/1920}):clock.animate(sparks,[
        {transform:'translate3d(0,0,0)',opacity:.3,offset:0},
        {transform:'translate3d(-24px,2px,0)',opacity:1,offset:.32},
        {transform:'translate3d(-50px,-2px,0)',opacity:.75,offset:.7},
        {transform:'translate3d(-72px,0,0)',opacity:0,offset:1}
      ],{duration,easing:'linear'})
    ]);
    return !results.includes(false);
  }
  async function award(id, amount, type, clock, token, landed=false) {
    const t=type==='twelve'?timing.jury:type==='public-active'?timing.publicVote:timing.small;
    const row = rows.get(id); active.add(id); row.querySelector('.award-tile').textContent = amount;
    row.classList.add(type); row.style.zIndex = '6';
    const tile=row.querySelector('.award-tile'), fill=row.querySelector('.award-fill');
    tile.dataset.pointDigits=String(String(amount).length);
    const animations=[];
    if(type==='public-active'&&document.documentElement.dataset.theme==='2009'){
      // Keep the public reveal and tally, but let the whole Moscow row travel.
      tile.style.clipPath='inset(0)';
      const cue={duration:t.tileIn||240,easing:'ease-out',commitStyles:false};
      animations.push(clock.animate(tile,[{opacity:0,transform:'scale(.78)'},{opacity:1,transform:'scale(1)'}],cue),
        clock.animate(row.querySelector('.flag-image'),[{opacity:1},{opacity:0}],cue));
    }else if(landed)tile.style.clipPath='inset(0)';
    else {
      // The Oslo disc glows outside its tile even during the public wipe.
      const halo=type==='public-active'&&document.documentElement.dataset.theme==='2010';
      const frames=halo?[{clipPath:'inset(-50% 150% -50% -50%)'},{clipPath:'inset(-50%)'}]:
        [{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}];
      animations.push(clock.animate(tile,frames,{duration:t.tileIn||240,easing:'linear'}));
    }
    // The public points square and row sweep enter together, not in series.
    const easing=type==='twelve'&&ballotTheme==='2016'?timing.jury.fillEase:'linear';
    animations.push(clock.animate(fill,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],{duration:t.fill,easing}));
    if(document.documentElement.dataset.theme!=='2009'&&!broadcastRows.has(id))animations.push(sweep(row,clock,t.fill,0,easing));
    const results=await Promise.all(animations);
    if(results.includes(false)||token!==runToken)return false;
    // The public wipe is complete. Its rectangular reveal mask must not
    // crop the round Oslo disc's halo during the read or subsequent travel.
    if(document.documentElement.dataset.theme==='2010'){
      tile.style.clipPath='none';row.style.clipPath='none';
    }
    scores[id] += amount; numberTo(id,scores[id]);
    return true;
  }
  async function stockholmSplit(voter,clock,token) {
    const air=$('onAir'),upper=document.createElement('div'),flag=document.createElement('div');
    upper.className='country-card stockholm-jury-camera';upper.setAttribute('aria-hidden','true');
    flag.className='main-flag';panelFlag(flag,voter);upper.append(flag);air.append(upper);
    // SVT keeps the speaker above the new reaction. Crop both cameras at
    // their moving edges instead of scaling a photo as the aperture opens.
    const recipient=$('countryCard').classList.contains('has-photo')?$('countryCard'):air.querySelector('.entry-card');
    const timingOptions={duration:timing.jury.split,easing:'linear',commitStyles:false};
    const moves=[
      clock.animate(upper,[{clipPath:'inset(0 0 0% 0)'},{clipPath:'inset(0 0 32.453245% 0)'}],timingOptions),
      clock.animate(flag,[{transform:'translateY(0) scale(1)'},{transform:'translateY(-28%) scale(.75)'}],timingOptions),
      clock.animate($('countryCaption'),[{opacity:1},{opacity:0}],{...timingOptions,duration:timing.jury.splitLead})
    ];
    if(recipient)moves.push(clock.animate(recipient,[{clipPath:'inset(100% 0 0 0)'},{clipPath:'inset(0% 0 0 0)'}],timingOptions));
    const ok=(await Promise.all(moves)).every(Boolean)&&token===runToken;
    if(!ok)upper.remove();
    else if(air.querySelector('.stockholm-jury-camera')!==upper)resetStockholmCamera();
    return ok;
  }
  async function flyTwelve(id, clock) {
    const chip = $('pointsTray').lastElementChild, row = rows.get(id), target = row.querySelector('.flag-slot');
    if(reduced || !chip.getBoundingClientRect().width) return true;
    const stage=$('broadcast'), box=stage.getBoundingClientRect(), start=chip.getBoundingClientRect(), end=target.getBoundingClientRect();
    const tile = document.createElement('div'); tile.className = 'flying-tile'; tile.textContent = '12';
    const relative=r=>({left:`${(r.left-box.left)/box.width*100}%`,top:`${(r.top-box.top)/box.height*100}%`,width:`${r.width/box.width*100}%`,height:`${r.height/box.height*100}%`});
    Object.assign(tile.style,relative(end));stage.append(tile);
    chip.classList.add('used');
    const origin=`translate3d(${(start.left-end.left)/end.width*100}%,${(start.top-end.top)/end.height*100}%,0) scale(${start.width/end.width},${start.height/end.height})`;
    const done=await clock.animate(tile,[{transform:origin},{transform:'translate3d(0,0,0) scale(1,1)'}],{duration:timing.jury.flight,easing:timing.jury.flightEase});
    if(done) {
      // Hand off before removing the flight tile so the landed 12 remains
      // visible throughout the measured hold before the row begins to fill.
      const landed=target.querySelector('.award-tile');
      landed.textContent='12';landed.style.clipPath='inset(0)';
      row.classList.add('twelve');row.style.zIndex='6';active.add(id);
    }
    tile.remove();return done;
  }
  function clearMoscowInset() {
    $('broadcast').dataset.moscowView='full';$('pointsTray').style.opacity='';$('scoreboard').style.clipPath='';
    for(const id of ['moscowInset','moscowHeader','moscowTransition'])$(id).replaceChildren();
  }
  function moscowPill(amount) {
    const pill=document.createElement('span');pill.className='moscow-pill';pill.textContent=amount;pill.dataset.moscowPoints=amount;return pill;
  }
  function moscowList(awards,section=0) {
    const list=document.createElement('div');list.className='moscow-list';
    for(const [id,amount] of [...awards].reverse()){
      const row=document.createElement('div');row.className='moscow-list-row';row.dataset.country=id;
      const flagBox=document.createElement('span');flagBox.className='moscow-list-flag';
      // Only two pleats intersect the square flag. Avoid decoding it in all eleven.
      if(section<2)flag(id,flagBox,true);
      const name=document.createElement('span');name.className='moscow-list-name';window.ESCScoreLettering.set(name,countryLabel(byId(id)));
      const score=document.createElement('span');score.className='moscow-list-score';score.textContent=amount;score.dataset.moscowPoints=amount;
      row.append(flagBox,name,score);list.append(row);
    }
    return list;
  }
  async function moscowFlight(amount,start,end,clock,token,kind='high',delay=0,source=null) {
    if(reduced||!start.width||!end.width)return true;
    const box=$('broadcast').getBoundingClientRect(),tile=moscowPill(amount);
    tile.classList.add('flying-tile','moscow-flying');
    Object.assign(tile.style,{left:`${(end.left-box.left)/box.width*100}%`,top:`${(end.top-box.top)/box.height*100}%`,width:`${end.width/box.width*100}%`,height:`${end.height/box.height*100}%`,fontSize:`${end.height/box.width*125}cqw`});
    const duration=kind==='rise'?moscow.timing.headerFlight:kind==='drop'?moscow.timing.drop:moscow.timing.flight;
    const frames=kind==='rise'?moscow.headerFrames(start,end):moscow.pillFrames(start,end,kind==='drop');
    // Queue the whole cascade on one animation frame. Keep the source visible
    // through the native delay, then exchange it for the moving copy.
    tile.style.opacity='0';frames[0].opacity=frames.at(-1).opacity=1;
    $('broadcast').append(tile);
    const moving=clock.animate(tile,frames,{duration,delay,easing:'linear',commitStyles:false});
    const hide=source&&clock.animate(source,[{opacity:0},{opacity:0}],{delay,duration:1,commitStyles:false});
    const [done]=await Promise.all([moving,hide]);
    tile.remove();return done&&token===runToken;
  }
  async function moscowLand(id,amount,clock,token) {
    if(token!==runToken)return false;
    const row=rows.get(id),badge=row.querySelector('.award-tile'),fill=row.querySelector('.award-fill');
    active.add(id);row.classList.add(amount===12?'twelve':'awarded');
    badge.textContent=amount;badge.dataset.moscowPoints=amount;badge.style.opacity='1';badge.style.clipPath='inset(0)';
    fill.style.opacity='1';fill.style.clipPath='inset(0)';
    // 2009 changes the total directly after the badge arrives, without a roll.
    if(!await clock.wait(160)||token!==runToken)return false;
    scores[id]+=amount;numberTo(id,scores[id]);return true;
  }
  async function moscowReorder(clock,token,awardId) {
    const next=ranked(),mobile=isMobile(),from=order.findIndex(c=>c.id===awardId),to=next.findIndex(c=>c.id===awardId);
    // Short fields still have 13 pitches of silver. Hide the off-board
    // handoff immediately below the last occupied pitch.
    const {rowsPerColumn,visibleRows}=track.geometry;
    const crop=!mobile&&rowsPerColumn<visibleRows&&document.documentElement.dataset.theme==='2009';
    if(crop)$('scoreboard').style.clipPath=`inset(0 0 ${100*(1-rowsPerColumn/visibleRows)}% 0)`;
    const moves=next.flatMap((c,target)=>{
      const previous=order.findIndex(old=>old.id===c.id);if(previous===target)return [];
      // Keep all seven climbing plates above displaced neighbours.
      rows.get(c.id).style.zIndex=c.id===awardId?'12':active.has(c.id)&&target<previous?'5':'1';
      const frames=awardId&&c.id!==awardId?moscow.neighborFrames(track,from,to,previous,target,mobile):moscow.rowFrames(track,previous,target,mobile,Boolean(awardId));
      return [clock.animate(rows.get(c.id),frames,{duration:moscow.timing.move,easing:'linear',commitStyles:false})];
    });
    if((await Promise.all(moves)).includes(false)||token!==runToken)return false;
    if(crop)$('scoreboard').style.clipPath='';
    order=next;layout();return true;
  }
  function prepareMoscowFold(awards) {
    const slats=moscow.fold.sections,sections=[];
    for(let i=0;i<slats;i++){
      const slat=document.createElement('div');slat.className='moscow-slat';
      slat.style.left=`${i/slats*100}%`;slat.style.width=`${100/slats}%`;
      const front=document.createElement('div');front.className='moscow-fold-face moscow-fold-front';
      const old=moscowList(awards,i);old.style.width=`${slats*100}%`;old.style.left=`${-i*100}%`;front.append(old);
      const top=document.createElement('div');top.className='moscow-fold-face moscow-fold-top';
      const side=document.createElement('div');side.className='moscow-fold-side';
      const shade=document.createElement('div');shade.className='moscow-fold-shade';front.append(shade);
      const left=document.createElement('div');left.className='moscow-fold-side moscow-fold-left';
      slat.append(front,top,side,left);sections.push({slat,old,top,shade});
    }
    $('moscowTransition').append(...sections.map(section=>section.slat));
    return sections;
  }
  async function moscowSmall(ballot,clock,token) {
    const awards=Object.entries(ballot).filter(([,p])=>p<=7).sort((a,b)=>a[1]-b[1]);
    const compact=!reduced&&!isMobile()&&order.length<=track.geometry.visibleRows*2&&document.documentElement.dataset.theme==='2009';
    if(!compact){
      const done=await Promise.all(awards.map(async([id,p],i)=>{
        if(!await clock.wait(i*moscow.timing.stagger)||token!==runToken)return false;
        const tile=rows.get(id).querySelector('.award-tile');
        const landing=moscowLand(id,p,clock,token);
        const appear=clock.animate(tile,[{opacity:0,transform:'scale(.78)'},{opacity:1,transform:'scale(1)'}],
          {duration:160,easing:'ease-out',commitStyles:false});
        return (await Promise.all([landing,appear])).every(Boolean);
      }));
      if(done.includes(false)||token!==runToken)return false;
      return moscowReorder(clock,token,null);
    }
    $('broadcast').dataset.moscowView='list';
    // The seven silver bands stay fixed. Only their contents move,
    // clipped at the top of the panel, with the one-point row leading.
    const list=moscowList(awards),bands=document.createElement('div');
    bands.className='moscow-bands';bands.setAttribute('aria-hidden','true');
    for(const award of awards)bands.append(document.createElement('span'));
    $('moscowInset').append(bands,list);
    // Construct/lay out the pleats during the reading hold, not during flight.
    const sections=prepareMoscowFold(awards);
    const headers=new Map();
    awards.forEach(([id,p])=>{const pill=moscowPill(p);pill.style.opacity='0';$('moscowHeader').append(pill);headers.set(id,pill);});
    const t=moscow.timing;
    const entrance=[...bands.children].map((band,i)=>clock.animate(band,[{opacity:0},{opacity:1}],
      {delay:t.stagger*i,duration:t.bandIn,easing:'linear'}));
    entrance.push(clock.animate(list,[{transform:'translateY(-100%)'},{transform:'translateY(0)'}],
      {delay:t.listLead,duration:t.listIn,easing:'linear'}));
    if((await Promise.all(entrance)).includes(false)||token!==runToken)return false;
    if(!await clock.wait(moscow.timing.listRead)||token!==runToken)return false;
    const labels=new Map([...list.children].map(r=>[r.dataset.country,r.querySelector('.moscow-list-score')]));
    const colours=await Promise.all(awards.flatMap(([id],i)=>{
      const score=labels.get(id),back=document.createElement('span');
      back.className='moscow-list-tint';score.append(back);
      const options={delay:i*moscow.timing.stagger,duration:moscow.timing.listColour,easing:'linear',commitStyles:false};
      return [
        clock.animate(back,[0,.18,.4,.59,.76,.86,.95,1].map(opacity=>({opacity})),options),
        clock.animate(score,[0,.08,.15,.28,.4,.63,.85,1].map(light=>({
          color:`rgb(${[67,68,65].map(c=>Math.round(c+(255-c)*light)).join(',')})`
        })),options)
      ];
    }));
    if(colours.includes(false)||token!==runToken)return false;
    if(!await clock.wait(moscow.timing.launch)||token!==runToken)return false;
    const upBoxes=awards.map(([id])=>[labels.get(id).getBoundingClientRect(),headers.get(id).getBoundingClientRect()]);
    const up=Promise.all(awards.map(async([id,p],i)=>{
      const [start,end]=upBoxes[i];
      if(!await moscowFlight(p,start,end,clock,token,'rise',i*moscow.timing.stagger,labels.get(id)))return false;
      headers.get(id).style.opacity='1';return true;
    }));
    // Start the pleats while the last rising pill is still settling.
    if(!await clock.wait((awards.length-1)*moscow.timing.stagger+moscow.timing.headerFlight-moscow.timing.foldLead)||token!==runToken)return false;
    $('scoreboard').style.clipPath='inset(0 100% 0 0)';
    const folds=[clock.animate($('scoreboard'),moscow.boardRevealFrames(),{duration:moscow.timing.fold,easing:'linear'})];
    $('broadcast').dataset.moscowView='fold';
    sections.forEach(({slat,old,top,shade},i)=>{
      const tracks=moscow.foldTracks(i,sections.length),options={duration:moscow.timing.fold,easing:'linear',commitStyles:false};
      folds.push(clock.animate(slat,tracks.rotation,options),clock.animate(old,tracks.outgoing,options),
        clock.animate(top,tracks.incoming,options),clock.animate(shade,tracks.shade,options));
    });
    $('pointsTray').style.opacity=reduced?'1':'0';
    if(!reduced)folds.push(clock.animate($('pointsTray'),[{opacity:0},{opacity:1}],{delay:600,duration:480,easing:'linear'}));
    // Keep the board/pleats visible during the first descending pill.
    const folding=Promise.all(folds).then(results=>{
      if(results.includes(false)||token!==runToken)return false;
      $('moscowTransition').replaceChildren();$('moscowInset').replaceChildren();
      $('broadcast').dataset.moscowView='delivery';return true;
    });
    if(!await clock.wait(moscow.timing.delivery)||token!==runToken)return false;
    const downBoxes=new Map(awards.map(([id])=>[id,{
      start:headers.get(id).getBoundingClientRect(),
      end:rows.get(id).querySelector('.award-tile').getBoundingClientRect()
    }]));
    const down=await Promise.all(awards.map(async([id,p],i)=>{
      const {start,end}=downBoxes.get(id);
      if(!await moscowFlight(p,start,end,clock,token,'drop',i*moscow.timing.stagger,headers.get(id)))return false;
      return moscowLand(id,p,clock,token);
    }));
    if(down.includes(false)||(await up).includes(false)||!await folding||token!==runToken)return false;
    clearMoscowInset();
    if(!await clock.wait(moscow.timing.smallRead)||token!==runToken)return false;
    return moscowReorder(clock,token,null);
  }
  function prepareClassicJury(voter) {
    phase='jury';clearAwards();setFeatured(voter,'The national jury votes','JURY VOTING');
    $('countryCaption').textContent=voter.name;
  }
  async function performMoscow(event,token,clock,linked) {
    const voter=contest.voters[event.index],ballot=contest.juryVotes[voter.id];
    if(event.type==='jury-small'){
      if(!linked)prepareClassicJury(voter);
      if(!await clock.wait(420)||token!==runToken)return;
      tone('small');if(!await moscowSmall(ballot,clock,token))return;
      setStatus(`${voter.name} · 1–7 points awarded · 8 points next`);return;
    }
    const amount=event.type==='jury-twelve'?12:event.amount,id=Object.keys(ballot).find(id=>ballot[id]===amount),c=byId(id);
    focusAward(id);tone(amount===12?'twelve':'small');
    const chip=$('pointsTray').children[points.indexOf(amount)];
    const source=chip.getBoundingClientRect(),target=rows.get(id).querySelector('.award-tile').getBoundingClientRect();
    if(source.width&&!reduced){
      // CSS gradients switch discretely; fade a real colour layer instead.
      const tint=moscowPill(amount);tint.classList.add('moscow-chip-tint');tint.setAttribute('aria-hidden','true');chip.append(tint);
      const coloured=await clock.animate(tint,moscow.tintFrames(),{duration:moscow.timing.colour,easing:'linear'});
      if(coloured&&token===runToken)chip.style.background='var(--moscow-award-gradient)';
      tint.remove();
      if(!coloured||token!==runToken)return;
    }
    if(!await clock.wait(moscow.timing.anticipate)||token!==runToken)return;
    chip.classList.add('used');
    if(!await moscowFlight(amount,source,target,clock,token))return;
    if(!await moscowLand(id,amount,clock,token))return;
    if(!await clock.wait(moscow.timing.read-160)||token!==runToken)return;
    if(amount===12)juryCount++;
    if(!await moscowReorder(clock,token,id))return;
    focusAward(id);
    if(amount===12){
      if(!await retireJuryAwards(clock,token,moscow.timing.hold,true))return;
    }else if(!await clock.wait(moscow.timing.hold)||token!==runToken)return;
    setStatus(`${voter.name} · ${amount} points to ${c.name} · ${amount===12?`${juryCount}/${contest.voters.length} juries`:`${amount===8?10:12} points next`}`);
  }


  function clearMalmoInset() {
    $('broadcast').dataset.malmoView='full';delete $('broadcast').dataset.malmoComposite;$('malmoInset').replaceChildren();
    $('malmoHosts').style.visibility='';$('malmoHosts').style.clipPath='';$('malmoHostLabel').style.clipPath='';$('malmoHostLabel').style.opacity='';
    $('scoreboard').style.transform='';$('scoreboard').style.opacity='';
    rows.forEach(row=>{row.style.opacity='';row.style.clipPath='';});
    $('scoreboard').querySelectorAll('.malmo-rank-echo').forEach(el=>el.remove());
    for(const chip of $('pointsTray').children)chip.classList.remove('malmo-next');
  }
  function malmoNext(amount) {
    for(const chip of $('pointsTray').children)chip.classList.remove('malmo-next');
    if(amount)$('pointsTray').children[points.indexOf(amount)].classList.add('malmo-next');
  }
  function malmoLand(id,amount,add=true) {
    const row=rows.get(id),tile=row.querySelector('.award-tile'),fill=row.querySelector('.award-fill');
    active.add(id);row.classList.add(amount===12?'twelve':'awarded');row.style.zIndex='6';
    tile.dataset.malmoHigh=String(amount>=8);tile.textContent=amount;tile.style.opacity='1';tile.style.clipPath='inset(0)';
    fill.style.opacity=amount<=7?'.30':'1';fill.style.clipPath='inset(0)';
    if(add){scores[id]+=amount;numberTo(id,scores[id]);}
  }
  async function malmoFlight(amount,start,end,clock,token,small=false,delay=0) {
    const duration=small?malmo.timing.smallFlight:malmo.flightDuration(start,end,$('broadcast').getBoundingClientRect().width,amount);
    if(reduced||isMobile()||!start.width||!end.width)return clock.wait(duration+delay);
    const box=$('broadcast').getBoundingClientRect(),tile=document.createElement('div');
    tile.className='flying-tile malmo-flying';tile.dataset.high=String(amount>=8);tile.textContent=amount;
    Object.assign(tile.style,{left:`${(end.left-box.left)/box.width*100}%`,top:`${(end.top-box.top)/box.height*100}%`,width:`${end.width/box.width*100}%`,height:`${end.height/box.height*100}%`,fontSize:small?'2.1875cqw':'1.875cqw'});
    $('broadcast').append(tile);
    const frames=small?malmo.smallFlightFrames(start,end,amount):malmo.flightFrames(start,end,amount);
    if(small){tile.style.opacity='0';for(const frame of frames)frame.opacity=1;}
    const motions=[clock.animate(tile,frames,{duration,delay,easing:'linear'})];
    if(!small){const glint=document.createElement('span');glint.className='malmo-plate-glint';tile.append(glint);motions.push(clock.animate(glint,malmo.plateGlintFrames(amount),{duration:malmo.timing.glint,easing:'linear'}));}
    const done=await Promise.all(motions);tile.remove();return done.every(Boolean)&&token===runToken;
  }
  async function malmoSmall(ballot,clock,token) {
    const t=malmo.timing,awards=Object.entries(ballot).filter(([,p])=>p<=7).sort((a,b)=>b[1]-a[1]);
    const compact=!isMobile()&&document.documentElement.dataset.theme==='2013';
    if(compact){
      // Finish first-use preparation before starting the timed presenter lead.
      // A slow decode must not let the video run ahead of its first glass frame.
      if(!reduced)await malmo.prepareCrystal($('malmoCrystalTexture'));
      if(token!==runToken)return false;
      const texture=$('malmoCrystalTexture'),composite=malmo.isCrystalAtlas(texture)&&!reduced;
      const crystal=document.createElement('canvas'),ctx=crystal.getContext('2d');
      crystal.dataset.composite=String(composite);crystal.width=composite?602:600;crystal.height=composite?550:434;
      const hosts=$('malmoHosts');
      $('broadcast').dataset.malmoView='intro';hosts.currentTime=t.presenterOffset;syncBackdrop();
      // Present the 600×434 insert in exactly the first glass cell. Keeping
      // a second video layer on screen can throttle the entire wipe to 30 Hz.
      const drawLead=()=>{
        if(hosts.readyState<2||hosts.seeking)return;
        ctx.drawImage(hosts,1,6,600,434);
        if(!hosts.style.visibility)hosts.style.visibility='hidden';
      };
      if(composite){
        crystal.className='malmo-lead';
        $('malmoInset').append(crystal);
        if(!await clock.animate(crystal,[{opacity:1},{opacity:1}],{duration:t.intro,onFrame:drawLead,commitStyles:false})||token!==runToken)return false;
      }else if(!await clock.wait(t.intro)||token!==runToken)return false;
      const list=document.createElement('div');list.className='malmo-list';const targets=new Map();
      for(const [id,p] of awards){
        const row=document.createElement('div');row.className='malmo-list-row';row.dataset.country=id;row.style.opacity='1';
        const badge=document.createElement('span');badge.className='malmo-list-badge';badge.textContent=p;badge.style.opacity='0';
        const content=document.createElement('span');content.className='malmo-list-content';content.style.opacity='0';
        const flagBox=document.createElement('span');flagBox.className='malmo-list-flag';flag(id,flagBox,true);
        const name=document.createElement('span');name.className='malmo-list-name';window.ESCScoreLettering.set(name,countryLabel(byId(id)));
        content.append(flagBox,name);row.append(badge,content);list.append(row);targets.set(id,{row,badge,content});
      }
      crystal.className='malmo-crystal';
      if(!composite)$('malmoInset').append(crystal);
      $('malmoInset').append(list);$('broadcast').dataset.malmoView='crystal';
      const boxes=new Map(awards.map(([id,p])=>[id,{start:$('pointsTray').children[points.indexOf(p)].getBoundingClientRect(),end:targets.get(id).badge.getBoundingClientRect()}]));
      // The crystal and the seven independently scheduled flights use the same
      // cancellable clock. Stationary badges never inherit the label fade.
      const wipe=clock.animate(crystal,[{opacity:1},{opacity:1}],{duration:t.crystal+t.crystalDelay,easing:'linear',onFrame:ms=>{
        const q=reduced?1:(ms-t.crystalDelay)/t.crystal;
        if(composite&&q<0){drawLead();return;}
        malmo.drawCrystal(ctx,q,crystal.width,crystal.height,composite?texture:null);
        // The optical surface contains no numbers or point faces. Live tiles
        // remain visible on their continuous paths throughout the sweep.
        // Retire the presenter on the very first matching glass frame.
        const covered=composite&&q>=0&&q<1;
        if($('broadcast').dataset.malmoComposite!==String(covered)){
          $('broadcast').dataset.malmoComposite=String(covered);
          if(covered){hosts.style.visibility='hidden';syncBackdrop();}
        }
        if(!composite)$('malmoHosts').style.clipPath=malmo.hostClip(q);
        $('malmoHostLabel').style.opacity=String(malmo.hostLabelOpacity(q));
      }}).then(done=>{crystal.remove();if(done&&token===runToken){$('broadcast').dataset.malmoView='list';syncBackdrop();}return done;});
      const flights=awards.map(async([id,p])=>{
        const {badge,content}=targets.get(id),chip=$('pointsTray').children[points.indexOf(p)],schedule=malmo.smallSchedule(p);
        const {start,end}=boxes.get(id);
        const flight=async()=>{
          // Queue every path on the native timeline before the large crystal
          // paints. A delayed JS launch can otherwise fall behind its siblings.
          const movement=malmoFlight(p,start,end,clock,token,true,schedule.launch);
          if(!await clock.wait(schedule.launch)||token!==runToken)return false;
          chip.classList.add('used');
          if(!await movement)return false;
          // Same geometry, same paint: no hidden parent and no all-at-once swap.
          badge.style.opacity='1';malmoLand(id,p);
          return token===runToken;
        };
        const glint=async()=>{
          if(!await clock.wait(schedule.glint)||token!==runToken)return false;
          const light=document.createElement('canvas');light.className='malmo-plate-crystal';light.width=104;light.height=80;badge.append(light);
          const ctx=light.getContext('2d'),texture=$('malmoPlateCrystal');
          const done=await clock.animate(light,[{opacity:1},{opacity:1}],{duration:t.plateCrystal,easing:'linear',onFrame:ms=>malmo.drawPlateCrystal(ctx,reduced?1:ms/t.plateCrystal,104,80,texture)});
          light.remove();return done&&token===runToken;
        };
        return (await Promise.all([flight(),glint(),clock.animate(content,malmo.smallLabelFrames(p),{duration:schedule.labelDuration,delay:schedule.label,easing:'linear'})])).every(Boolean);
      });
      const done=await Promise.all([wipe,...flights]);if(done.includes(false)||token!==runToken)return false;
      order=ranked();layout();
    }else{
      if(!await clock.wait(t.intro)||token!==runToken)return false;
      for(const [id,p] of awards){malmoLand(id,p);$('pointsTray').children[points.indexOf(p)].classList.add('used');}
      if(!await batchReorder(clock,token,t.rank))return false;
    }
    malmoNext(8);return await clock.wait(t.smallRead)&&token===runToken;
  }
  async function expandMalmo(clock,token) {
    if($('broadcast').dataset.malmoView!=='list')return true;
    if(document.documentElement.dataset.theme!=='2013'||isMobile()){clearMalmoInset();return true;}
    const frames=malmo.panelFrames(),list=$('malmoInset').querySelector('.malmo-list');
    rows.forEach(row=>{row.style.opacity='0';});
    $('scoreboard').style.opacity='1';$('broadcast').dataset.malmoView='expanding';syncBackdrop();
    // Both columns reveal top-to-bottom. Each whole row keeps its geometry;
    // there is no container shrink or sudden all-board opacity switch.
    const incoming=order.map((c,index)=>{const schedule=malmo.panelSchedule(index%track.geometry.rowsPerColumn);
      return clock.animate(rows.get(c.id),malmo.panelRowFrames(track,index),{duration:schedule.duration,delay:schedule.delay,easing:'linear'});});
    const done=await Promise.all([clock.animate(list,frames.outgoing,{duration:malmo.timing.expandOut,easing:'linear'}),...incoming]);
    if(done.includes(false)||token!==runToken)return false;
    clearMalmoInset();return true;
  }

  async function malmoRowWipe(row,clock,token,opening=false) {
    const body=row.querySelector('.row-body'),slot=row.querySelector('.flag-slot'),t=malmo.timing;
    const fraction=slot.getBoundingClientRect().width/row.getBoundingClientRect().width||45/294;
    const crystal=document.createElement('canvas');
    crystal.dataset.wipe=opening?'return':'erase';
    crystal.className='malmo-row-crystal';crystal.width=588;crystal.height=72;row.append(crystal);
    const ctx=crystal.getContext('2d'),texture=$(opening?'malmoRowReturn':'malmoRowErase');
    const name=row.querySelector('.country-name'),plate=row.querySelector('.award-tile');
    // SVT dissolves the total independently: it returns before the glass has
    // finished rebuilding the country bar. Keep it outside the travelling mask.
    const total=row.querySelector('.score-total'),ink=document.createElement('span'),counter=document.createElement('div');
    counter.className='row-body malmo-score-live';counter.setAttribute('aria-hidden','true');
    ink.className='score-total';ink.textContent=total.textContent;ink.dataset.digits=total.dataset.digits;
    counter.append(ink);row.append(counter);total.style.opacity='0';
    counter.style.opacity=String(malmo.totalOpacity(0,opening));
    const sweep=opening?t.reopen:t.collapse;
    const duration=opening?Math.max(sweep,t.returnReflection+t.plateCrystal):sweep;
    let reflection,light;
    if(opening)row.querySelector('.award-fill').style.opacity='.30';
    // Keep both live surfaces on the same matte cell. Only the position
    // changes mid-sweep. Never tween a second clip across the last frame.
    for(const surface of [body,slot]){
      surface.style.clipPath='inset(0)';
      Object.assign(surface.style,malmo.rowSurfaceMask(0,opening,surface===slot?fraction:1));
    }
    plate.style.textShadow='none';
    let lastImage,settled=false;
    const done=await clock.animate(crystal,[{opacity:1},{opacity:1}],{
      duration,easing:'linear',commitStyles:false,onFrame:elapsed=>{
        const ms=reduced?duration:elapsed;
        if(!settled){
          const p=Math.min(1,ms/sweep);
          const mask=malmo.rowSurfaceMask(p,opening);
          if(lastImage!==mask.maskImage){
            body.style.maskImage=slot.style.maskImage=lastImage=mask.maskImage;
          }
          body.style.maskPosition=mask.maskPosition;
          slot.style.maskPosition=malmo.rowSurfaceMask(p,opening,fraction).maskPosition;
          malmo.drawRowCrystal(ctx,p,588,72,texture,opening);
          counter.style.opacity=String(malmo.totalOpacity(p,opening));
          if(!opening){
            name.style.opacity=String(malmo.rowInkOpacity(p,false));
            plate.style.color=`rgba(233,255,255,${malmo.rowInkOpacity(p,false,true)})`;
          }
          if(p===1){
            settled=true;
            // Park the old row invisibly during the rank handoff. On return,
            // leave live text in place while the last reflection clears.
            body.style.clipPath=slot.style.clipPath=opening?'inset(0 0% 0 0)':'inset(0 0 0 100%)';
            for(const surface of [body,slot]){
              surface.style.maskImage=surface.style.maskPosition=surface.style.maskSize=surface.style.maskRepeat='';
            }
          }
        }
        if(opening&&ms>=t.returnReflection&&ms<duration){
          if(!reflection){
            light=document.createElement('canvas');
            light.className='malmo-plate-crystal';light.width=104;light.height=80;plate.append(light);
            reflection=light.getContext('2d');
          }
          malmo.drawPlateCrystal(reflection,(ms-t.returnReflection)/t.plateCrystal,104,80,$('malmoPlateCrystal'));
        }
      }
    });
    crystal.remove();counter.remove();light?.remove();
    total.style.opacity='';name.style.opacity='';plate.style.color='';plate.style.textShadow='';
    return done&&token===runToken;
  }
  async function malmoReorder(id,amount,clock,token) {
    const next=ranked(),from=order.findIndex(c=>c.id===id),to=next.findIndex(c=>c.id===id),row=rows.get(id),t=malmo.timing;
    if(from===to){
      order=next;layout();
      // A country that holds its rank still settles to the same glass as
      // the rebuilt rows. Keep the point face lit until the whole jury ends.
      return await clock.animate(row.querySelector('.award-fill'),[{opacity:1},{opacity:.30}],{duration:t.fill,easing:'ease-out'})&&token===runToken;
    }
    // Register the ripple alongside the erase. SVT's first strip starts
    // moving under the last facets, one source frame ahead of its neighbour.
    const mobile=isMobile(),changes=next.flatMap((c,index)=>{
      const previous=order.findIndex(o=>o.id===c.id);
      return c.id!==id&&previous!==index?[{c,previous,index}]:[];
    });
    const moves=[malmoRowWipe(row,clock,token)],echoes=[],slots=track.geometry.rowsPerColumn;
    for(const {c,previous,index} of changes){
      const moving=rows.get(c.id),delay=malmo.rankDelay(from,to,previous);
      const timing={duration:t.rank,delay:t.rankStart+delay,easing:'linear',commitStyles:false};
      if(!mobile&&Math.floor(previous/slots)!==Math.floor(index/slots)){
        const echo=moving.cloneNode(true);echo.classList.add('malmo-rank-echo');echo.setAttribute('aria-hidden','true');
        const incoming=malmo.rankEntryFrames(track,previous,index,amount);
        echo.style.transform=track.transformAt(index);echo.style.clipPath=incoming[0].clipPath;
        $('scoreboard').append(echo);echoes.push(echo);
        moves.push(clock.animate(echo,incoming,timing));
        moves.push(clock.animate(moving,malmo.rankExitFrames(track,previous,index,amount),timing));
      }else moves.push(clock.animate(moving,malmo.rankFrames(track,previous,index,mobile,amount),timing));
    }
    const done=await Promise.all(moves);
    if(done.includes(false)||token!==runToken){echoes.forEach(el=>el.remove());return false;}
    order=next;layout();changes.forEach(({c})=>{rows.get(c.id).style.clipPath='inset(0)';});echoes.forEach(el=>el.remove());
    focusAward(id);
    return malmoRowWipe(row,clock,token,true);
  }
  async function performMalmo(event,token,clock) {
    const t=malmo.timing,voter=contest.voters[event.index],ballot=contest.juryVotes[voter.id];
    if(event.type==='jury-small'){
      phase='jury';clearAwards();clearInset();setFeatured(voter,'Malmö 2013 theme',(contest.format==='combined'?'NATIONAL VOTE':'NATIONAL JURY'));$('countryCaption').textContent=voter.name;
      tone('small');if(!await malmoSmall(ballot,clock,token))return;
      setStatus(`${voter.name} · 1–7 points revealed · 8 points next`);return;
    }
    if(!await expandMalmo(clock,token))return;
    const amount=event.type==='jury-twelve'?12:event.amount,id=Object.keys(ballot).find(id=>ballot[id]===amount),row=rows.get(id),chip=$('pointsTray').children[points.indexOf(amount)];
    focusAward(id);malmoNext(amount);
    if(!await clock.animate(chip,malmo.anticipationFrames(amount),{duration:t.anticipation,easing:'linear'})||token!==runToken)return;
    chip.style.backgroundPosition='';
    const start=chip.getBoundingClientRect(),end=row.querySelector('.award-tile').getBoundingClientRect();chip.classList.add('used');chip.classList.remove('malmo-next');tone(amount===12?'twelve':'small');
    const flightTime=malmo.flightDuration(start,end,$('broadcast').getBoundingClientRect().width,amount);
    const flight=document.documentElement.dataset.theme==='2013'?malmoFlight(amount,start,end,clock,token):clock.wait(flightTime);
    // The destination lights up underneath the glass before it lands.
    const arrival=clock.animate(row.querySelector('.award-fill'),malmo.arrivalFrames(amount),{duration:flightTime,easing:'linear'});
    if((await Promise.all([flight,arrival])).includes(false)||token!==runToken)return;
    malmoLand(id,amount,false);
    if(!await lisbonCount(id,amount,clock,token,t.count)||token!==runToken)return;
    if(!await clock.wait(t.read[amount])||token!==runToken)return;if(amount===12)juryCount++;
    if(!await malmoReorder(id,amount,clock,token))return;
    if(!await clock.wait(t.hold)||token!==runToken)return;
    if(amount===12){if(!await retireJuryAwards(clock,token,t.retire,true))return;}else malmoNext(amount===8?10:12);
    setStatus(`${voter.name} · ${amount} points to ${byId(id).name} · ${amount===12?`${juryCount}/${contest.voters.length} juries`:`${amount===8?10:12} points next`}`);
  }

  function clearBakuInset() {
    $('broadcast').dataset.bakuView='full';$('bakuInset').replaceChildren();
    $('bakuHosts').style.opacity='';$('bakuHostLabel').style.opacity='';$('scoreboard').style.transform='';
    for(const chip of $('pointsTray').children)chip.classList.remove('baku-next');
  }
  function bakuNext(amount) {
    for(const chip of $('pointsTray').children)chip.classList.remove('baku-next');
    if(amount)$('pointsTray').children[points.indexOf(amount)].classList.add('baku-next');
  }
  function bakuLand(id,amount) {
    const row=rows.get(id),tile=row.querySelector('.award-tile'),fill=row.querySelector('.award-fill');
    active.add(id);row.classList.add(amount===12?'twelve':'awarded');tile.dataset.bakuHigh=String(amount>=8);
    tile.textContent=amount;tile.style.opacity='1';tile.style.clipPath='inset(0)';
    fill.style.clipPath='inset(0)';fill.style.opacity='1';
    scores[id]+=amount;numberTo(id,scores[id]);
  }
  async function bakuFlight(amount,start,end,clock,token,small=false) {
    if(reduced||!start.width||!end.width)return true;
    const box=$('broadcast').getBoundingClientRect(),tile=document.createElement('div');
    tile.className='flying-tile baku-flying';tile.dataset.bakuPoints=amount;tile.dataset.high=String(amount>=8);
    const ink=document.createElement('span');ink.className='baku-point-ink';ink.textContent=amount;tile.append(ink);
    const light=document.createElement('span');light.className='baku-flash';tile.append(light);
    Object.assign(tile.style,{left:`${(end.left-box.left)/box.width*100}%`,top:`${(end.top-box.top)/box.height*100}%`,width:`${end.width/box.width*100}%`,height:`${end.height/box.height*100}%`,fontSize:small?'3.229167cqw':`${end.height/box.width*72.2}cqw`});
    $('broadcast').append(tile);
    const duration=small?baku.timing.smallFlight:amount===12?baku.twelve.timing.flight:baku.timing.flight;
    const done=await Promise.all([
      clock.animate(tile,small?baku.smallFlightFrames(start,end,amount):baku.flightFrames(start,end,false,amount),{duration,easing:'linear'}),
      clock.animate(light,small?baku.smallLightFrames(amount):[{opacity:0},{opacity:.95,offset:.12},{opacity:.9,offset:.30},{opacity:0,offset:.60},{opacity:0}],{duration,easing:'linear'})
    ]);
    tile.remove();return done.every(Boolean)&&token===runToken;
  }
  async function bakuSmall(ballot,clock,token) {
    const t=baku.timing,awards=Object.entries(ballot).filter(([,p])=>p<=7).sort((a,b)=>b[1]-a[1]);
    const compact=!isMobile()&&document.documentElement.dataset.theme==='2012';
    if(compact){
      $('broadcast').dataset.bakuView='intro';syncBackdrop();
      if(!await clock.wait(t.intro)||token!==runToken)return false;
      const list=document.createElement('div');list.className='baku-list';list.style.opacity='0';
      const targets=new Map();
      for(const [id,p] of awards){
        const row=document.createElement('div');row.className='baku-list-row';row.dataset.country=id;
        const badge=document.createElement('span');badge.className='baku-list-badge';badge.dataset.bakuPoints=p;badge.textContent=p;badge.style.opacity='0';
        const content=document.createElement('span');content.className='baku-list-content';content.style.transform='translate3d(100%,0,0)';
        const flagBox=document.createElement('span');flagBox.className='baku-list-flag';flag(id,flagBox,true);
        const name=document.createElement('span');name.className='baku-list-name';window.ESCScoreLettering.set(name,countryLabel(byId(id)));
        content.append(flagBox,name);row.append(content,badge);list.append(row);targets.set(id,badge);
      }
      $('bakuInset').append(list);$('broadcast').dataset.bakuView='list';
      const boxes=new Map(awards.map(([id,p])=>[id,{start:$('pointsTray').children[points.indexOf(p)].getBoundingClientRect(),end:targets.get(id).getBoundingClientRect()}]));
      const layers=[clock.animate($('bakuHosts'),[{opacity:1},{opacity:0}],{duration:t.hostOut,delay:320,easing:'linear'}),
        clock.animate($('bakuHostLabel'),[{opacity:1},{opacity:0}],{duration:t.hostOut,delay:320,easing:'linear'}),
        clock.animate(list,[{opacity:0},{opacity:1}],{duration:t.hostOut,delay:320,easing:'linear'}),
        ...[...list.children].map(row=>clock.animate(row.querySelector('.baku-list-content'),[{transform:'translate3d(100%,0,0)'},{transform:'translate3d(0,0,0)'}],{duration:t.listIn,delay:t.listDelay,easing:t.listEasing}))];
      const flights=awards.map(async([id,p])=>{
        // All seven paths start on one animation frame; their measured poses
        // contain the stagger, so timer scheduling cannot break the chain.
        if(token!==runToken)return false;
        $('pointsTray').children[points.indexOf(p)].classList.add('used');const {start,end}=boxes.get(id);
        if(!await bakuFlight(p,start,end,clock,token,true))return false;
        targets.get(id).style.opacity='1';bakuLand(id,p);return true;
      });
      if((await Promise.all([...layers,...flights])).includes(false)||token!==runToken)return false;
      order=ranked();layout();syncBackdrop();
    }else{
      if((await Promise.all(awards.map(async([id,p],i)=>{
        if(!await clock.wait(i*t.stagger)||token!==runToken)return false;
        $('pointsTray').children[points.indexOf(p)].classList.add('used');bakuLand(id,p);return true;
      }))).includes(false)||token!==runToken)return false;
      if(!await stagedReorder(clock,token,baku))return false;
    }
    bakuNext(8);return await clock.wait(t.smallRead)&&token===runToken;
  }
  async function expandBaku(clock,token) {
    if($('broadcast').dataset.bakuView!=='list')return true;
    if(document.documentElement.dataset.theme!=='2012'||isMobile()){clearBakuInset();return clock.wait(baku.timing.expand);}
    $('broadcast').dataset.bakuView='expanding';syncBackdrop();
    const frames=baku.panelFrames(),list=$('bakuInset').querySelector('.baku-list');
    const done=await Promise.all([
      clock.animate($('scoreboard'),frames.incoming,{duration:baku.timing.expand,easing:'linear'}),
      clock.animate(list,frames.outgoing,{duration:baku.timing.expand,easing:'linear'})
    ]);
    if(done.includes(false)||token!==runToken)return false;
    clearBakuInset();$('scoreboard').style.clipPath='';return true;
  }
  async function performBaku(event,token,clock) {
    const voter=contest.voters[event.index],ballot=contest.juryVotes[voter.id];
    if(event.type==='jury-small'){
      phase='jury';clearAwards();clearInset();setFeatured(voter,'The national jury votes','JURY VOTING');$('countryCaption').textContent=voter.name;
      tone('small');if(!await bakuSmall(ballot,clock,token))return;
      setStatus(`${voter.name} · 1–7 points awarded · 8 points next`);return;
    }
    if(!await expandBaku(clock,token))return;
    const amount=event.type==='jury-twelve'?12:event.amount,id=Object.keys(ballot).find(id=>ballot[id]===amount),row=rows.get(id);
    const profile=amount===12?baku.twelve:baku,t=profile.timing;
    focusAward(id);bakuNext(amount);
    if(!await clock.wait(t.anticipate)||token!==runToken)return;
    const chip=$('pointsTray').children[points.indexOf(amount)],target=row.querySelector('.award-tile');
    const start=chip.getBoundingClientRect(),end=target.getBoundingClientRect();
    chip.classList.add('used');chip.classList.remove('baku-next');tone(amount===12?'twelve':'small');
    if(document.documentElement.dataset.theme==='2012'&&!isMobile()&&!await bakuFlight(amount,start,end,clock,token))return;
    if(token!==runToken)return;
    bakuLand(id,amount);row.style.zIndex='12';
    // This opaque overlay carries the gold flash. The persistent ballot tint
    // remains underneath and is not repainted or resized during the rank move.
    const flash=document.createElement('span');flash.className='baku-row-flash';row.querySelector('.award-fill').append(flash);
    if(!await clock.animate(flash,[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:t.fill,easing:'linear'})||token!==runToken)return;
    if(!await clock.wait(t.read)||token!==runToken)return;
    if(amount===12)juryCount++;
    const moving=order.findIndex(c=>c.id===id)!==ranked().findIndex(c=>c.id===id);
    const rise=stagedReorder(clock,token,profile,id);
    const light=moving?clock.animate(flash,baku.rankLightFrames(),{duration:t.move,easing:'linear'}):true;
    if((await Promise.all([rise,light])).includes(false)||token!==runToken)return;
    if(!await clock.wait(t.hold)||token!==runToken)return;
    if(!await clock.animate(flash,[{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:t.settle,easing:'linear'})||token!==runToken)return;
    flash.remove();focusAward(id);
    if(amount===12){if(!await retireJuryAwards(clock,token,t.retire,true))return;}
    else bakuNext(amount===8?10:12);
    setStatus(`${voter.name} · ${amount} points to ${byId(id).name} · ${amount===12?`${juryCount}/${contest.voters.length} juries`:`${amount===8?10:12} points next`}`);
  }

  function clearDusseldorfInset() {
    $('broadcast').dataset.dusseldorfView='full';
    $('dusseldorfInset').replaceChildren();
    $('scoreboard').style.transform='';
    for(const chip of $('pointsTray').children)chip.classList.remove('dusseldorf-next');
  }
  function dusseldorfNext(amount) {
    for(const chip of $('pointsTray').children)chip.classList.remove('dusseldorf-next');
    if(amount)$('pointsTray').children[points.indexOf(amount)].classList.add('dusseldorf-next');
  }
  function dusseldorfLand(id,amount) {
    const row=rows.get(id),tile=row.querySelector('.award-tile'),fill=row.querySelector('.award-fill');
    active.add(id);row.classList.add(amount===12?'twelve':'awarded');
    tile.textContent=amount;tile.dataset.dusseldorfHigh=String(amount>=8);
    tile.style.opacity='1';tile.style.clipPath='inset(0)';
    fill.style.clipPath='inset(0)';fill.style.opacity='.25';
    scores[id]+=amount;numberTo(id,scores[id]);
  }
  async function dusseldorfFlight(amount,start,end,clock,token,small=false) {
    if(reduced||!start.width||!end.width)return true;
    const box=$('broadcast').getBoundingClientRect(),tile=document.createElement('div');
    tile.className='flying-tile dusseldorf-flying';tile.dataset.high=String(amount>=8);tile.textContent=amount;
    const glint=document.createElement('span');glint.className='dusseldorf-glint';tile.append(glint);
    Object.assign(tile.style,{left:`${(end.left-box.left)/box.width*100}%`,top:`${(end.top-box.top)/box.height*100}%`,width:`${end.width/box.width*100}%`,height:`${end.height/box.height*100}%`,fontSize:`${end.height/box.width*84}cqw`});
    $('broadcast').append(tile);
    const duration=small?dusseldorf.timing.smallFlight:amount===12?dusseldorf.twelve.timing.flight:dusseldorf.timing.flight;
    const done=await Promise.all([
      clock.animate(tile,dusseldorf.flightFrames(start,end,small,amount),{duration,easing:'linear'}),
      clock.animate(glint,dusseldorf.glintFrames(small),{duration,easing:'linear'})
    ]);
    tile.remove();return !done.includes(false)&&token===runToken;
  }
  async function dusseldorfSmall(ballot,clock,token) {
    const awards=Object.entries(ballot).filter(([,p])=>p<=7).sort((a,b)=>b[1]-a[1]);
    const compact=!isMobile()&&document.documentElement.dataset.theme==='2011';
    const targets=new Map();
    if(compact){
      $('broadcast').dataset.dusseldorfView='intro';syncBackdrop();
      if(!await clock.wait(dusseldorf.timing.intro)||token!==runToken)return false;
      const list=document.createElement('div');list.className='dusseldorf-list';
      for(const [id,p] of awards){
        const row=document.createElement('div');row.className='dusseldorf-list-row';row.dataset.country=id;
        const badge=document.createElement('span');badge.className='dusseldorf-list-badge';badge.textContent=p;badge.style.opacity='0';
        const content=document.createElement('span');content.className='dusseldorf-list-content';
        const flagBox=document.createElement('span');flagBox.className='dusseldorf-list-flag';flag(id,flagBox,true);
        const name=document.createElement('span');name.className='dusseldorf-list-name';window.ESCScoreLettering.set(name,byId(id).name);
        content.append(flagBox,name);row.append(content,badge);list.append(row);targets.set(id,badge);
      }
      $('dusseldorfInset').append(list);$('broadcast').dataset.dusseldorfView='list';
      const names=[...list.children].map(row=>clock.animate(row.querySelector('.dusseldorf-list-content'),[{transform:'translateX(100%)',opacity:0},{transform:'translateX(0)',opacity:1}],{duration:dusseldorf.timing.listIn,easing:'cubic-bezier(.25,.1,.35,1)'}));
      names.push(clock.animate(list,[{opacity:0},{opacity:1}],{duration:200,easing:'linear'}));
      // Measure both waves before animation writes to avoid per-row relayout.
      const boxes=new Map(awards.map(([id,p])=>[id,{start:$('pointsTray').children[points.indexOf(p)].getBoundingClientRect(),end:targets.get(id).getBoundingClientRect()}]));
      const flights=awards.map(async([id,p],i)=>{
        if(!await clock.wait(i*dusseldorf.timing.stagger)||token!==runToken)return false;
        $('pointsTray').children[points.indexOf(p)].classList.add('used');
        const {start,end}=boxes.get(id);
        if(!await dusseldorfFlight(p,start,end,clock,token,true))return false;
        targets.get(id).style.opacity='1';dusseldorfLand(id,p);return true;
      });
      if((await Promise.all([...names,...flights])).includes(false)||token!==runToken)return false;
      order=ranked();layout();
    }else{
      const done=await Promise.all(awards.map(async([id,p],i)=>{
        if(!await clock.wait(i*dusseldorf.timing.stagger)||token!==runToken)return false;
        $('pointsTray').children[points.indexOf(p)].classList.add('used');dusseldorfLand(id,p);return true;
      }));
      if(done.includes(false)||token!==runToken)return false;
      if(!await stagedReorder(clock,token,dusseldorf))return false;
    }
    return await clock.wait(dusseldorf.timing.smallRead)&&token===runToken;
  }
  async function expandDusseldorf(clock,token) {
    if($('broadcast').dataset.dusseldorfView!=='list')return true;
    if(document.documentElement.dataset.theme!=='2011'||isMobile()){clearDusseldorfInset();return clock.wait(dusseldorf.timing.expand);}
    const frames=dusseldorf.panelFrames(),list=$('dusseldorfInset').querySelector('.dusseldorf-list');
    $('broadcast').dataset.dusseldorfView='expanding';syncBackdrop();
    const done=await Promise.all([
      clock.animate($('scoreboard'),frames.incoming,{duration:frames.duration,easing:'linear'}),
      clock.animate(list,frames.outgoing,{duration:frames.duration,easing:'linear'})
    ]);
    if(done.includes(false)||token!==runToken)return false;
    clearDusseldorfInset();$('scoreboard').style.clipPath='';return true;
  }
  async function performDusseldorf(event,token,clock) {
    const voter=contest.voters[event.index],ballot=contest.juryVotes[voter.id];
    if(event.type==='jury-small'){
      phase='jury';clearAwards();clearInset();setFeatured(voter,'The national jury votes','JURY VOTING');$('countryCaption').textContent=voter.name;
      tone('small');if(!await dusseldorfSmall(ballot,clock,token))return;
      setStatus(`${voter.name} · 1–7 points awarded · 8 points next`);return;
    }
    if(!await expandDusseldorf(clock,token))return;
    const amount=event.type==='jury-twelve'?12:event.amount,id=Object.keys(ballot).find(id=>ballot[id]===amount),row=rows.get(id);
    const profile=amount===12?dusseldorf.twelve:dusseldorf,t=profile.timing;
    focusAward(id);dusseldorfNext(amount);
    if(!await clock.wait(t.anticipate)||token!==runToken)return;
    const chip=$('pointsTray').children[points.indexOf(amount)],target=row.querySelector('.award-tile');
    const start=chip.getBoundingClientRect(),end=target.getBoundingClientRect();
    chip.classList.add('used');chip.classList.remove('dusseldorf-next');tone(amount===12?'twelve':'small');
    if(!await dusseldorfFlight(amount,start,end,clock,token))return;
    dusseldorfLand(id,amount);row.classList.add('dusseldorf-focus');row.style.zIndex='12';
    const fill=row.querySelector('.award-fill');
    if(!await clock.animate(fill,[{opacity:0},{opacity:1}],{duration:t.fill,easing:'linear'})||token!==runToken)return;
    if(!await clock.wait(t.read)||token!==runToken)return;
    if(amount===12)juryCount++;
    if(!await stagedReorder(clock,token,profile,id))return;
    if(t.afterMove&&(!await clock.wait(t.afterMove)||token!==runToken))return;
    if(!await clock.animate(fill,dusseldorf.settleFrames(amount),{duration:t.settle,easing:'linear'})||token!==runToken)return;
    fill.style.clipPath='inset(0)';
    row.classList.remove('dusseldorf-focus');focusAward(id);
    if(amount===12){
      if(!await retireJuryAwards(clock,token,t.hold,true))return;
    }else{
      dusseldorfNext(amount===8?10:12);
      if(!await clock.wait(t.hold)||token!==runToken)return;
    }
    setStatus(`${voter.name} · ${amount} points to ${byId(id).name} · ${amount===12?`${juryCount}/${contest.voters.length} juries`:`${amount===8?10:12} points next`}`);
  }

  function clearOsloInset() {
    const view=$('broadcast').dataset.osloView;
    $('broadcast').dataset.osloView='full';$('osloInset').replaceChildren();
    if(view&&view!=='full'){
      $('broadcastPanel').querySelector('.oslo-studio-light')?.remove();
      $('osloHosts').style.opacity='';$('osloHostLabel').style.opacity='';
      $('countryCaption').style.transform='';$('progressText').style.transform='';$('progressText').style.opacity='';
    }
    if(view==='expanding')rows.forEach(row=>{row.style.opacity='';row.querySelector('.row-body').style.transform='';});
    for(const chip of $('pointsTray').children){chip.style.opacity='';chip.style.transform='';}
  }
  function osloLand(id,amount) {
    const row=rows.get(id),tile=row.querySelector('.award-tile'),fill=row.querySelector('.award-fill');
    active.add(id);row.classList.add(amount===12?'twelve':'awarded');
    tile.textContent=amount;tile.dataset.osloHigh=String(amount>=8);
    row.dataset.osloHigh=String(amount>=8);
    if(amount<8)row.style.zIndex='5';
    tile.style.opacity='1';tile.style.clipPath='none';
    fill.style.clipPath='inset(0)';fill.style.opacity='1';
    scores[id]+=amount;numberTo(id,scores[id]);
  }
  async function osloFlight(amount,start,end,clock,token,small=false,onLand=()=>{},delay=0) {
    if(reduced||!start.width||!end.width){
      onLand();return small||(await clock.wait(oslo.timing.land)&&token===runToken);
    }
    const box=$('broadcast').getBoundingClientRect(),tile=document.createElement('div');
    tile.className='flying-tile oslo-disc oslo-flying';tile.dataset.high=String(amount>=8);tile.textContent=amount;
    Object.assign(tile.style,{left:`${(end.left-box.left)/box.width*100}%`,top:`${(end.top-box.top)/box.height*100}%`,width:`${end.width/box.width*100}%`,height:`${end.height/box.height*100}%`,fontSize:`${end.height/box.width*73}cqw`});
    const glow=document.createElement('span');glow.className='oslo-flight-glow';tile.append(glow);$('broadcast').append(tile);
    const duration=small?(amount<=2?oslo.timing.shortFlight:oslo.timing.smallFlight):oslo.timing.flight,flare=oslo.glowFrames(amount);
    tile.style.opacity='0';glow.style.opacity='0';
    const done=await Promise.all([
      clock.animate(tile,oslo.flightFrames(start,end,box,small).map(frame=>({...frame,opacity:1})),{duration,delay,easing:'linear'}),
      clock.animate(glow,flare,{duration,delay,easing:'linear'})
    ]);
    if(done.includes(false)||token!==runToken){tile.remove();return false;}
    onLand();
    // Hand the disc to its row at exactly the same size; retain only the flare
    // above the board so its soft edge cannot be cut off by a glass plate.
    tile.classList.add('oslo-landed');
    const settled=small||await clock.animate(glow,[{opacity:flare.at(-1).opacity},{opacity:0}],{duration:oslo.timing.land,easing:'ease-out'});
    tile.remove();return settled&&token===runToken;
  }
  async function osloSmall(ballot,clock,token) {
    const awards=Object.entries(ballot).filter(([,p])=>p<=7).sort((a,b)=>b[1]-a[1]);
    const compact=!isMobile()&&document.documentElement.dataset.theme==='2010',targets=new Map();
    if(compact){
      for(const chip of $('pointsTray').children)chip.style.opacity='0';
      const light=document.createElement('div');light.className='oslo-studio-light';
      $('broadcastPanel').append(light);
      $('broadcast').dataset.osloView='intro';syncBackdrop();
      if(!await clock.wait(oslo.timing.intro)||token!==runToken)return false;
      for(const [id,p] of awards){
        const row=document.createElement('div');row.className='oslo-list-row';row.dataset.country=id;
        const badge=document.createElement('span');badge.className='oslo-list-badge oslo-disc';badge.textContent=p;badge.style.opacity='0';
        const content=document.createElement('span');content.className='oslo-list-content';content.style.opacity='0';
        const flagBox=document.createElement('span');flagBox.className='oslo-list-flag';flag(id,flagBox,true);
        const name=document.createElement('span');name.className='oslo-list-name';window.ESCScoreLettering.set(name,byId(id).name);
        const total=document.createElement('span');total.className='oslo-list-total';total.textContent=p;
        const shade=document.createElement('span');shade.className='oslo-plate-shade';
        content.append(flagBox,name,total);row.append(shade,content,badge);$('osloInset').append(row);targets.set(id,{badge,content});
      }
      $('broadcast').dataset.osloView='plates';
      const timing=oslo.timing;
      const plates=[...$('osloInset').children].flatMap((row,i)=>{
        // The clock fills forwards only. Keep delayed bands off the host
        // until their individual reflections arrive.
        row.style.opacity='0';
        const options={duration:timing.plate,delay:i*timing.plateStagger,easing:'linear'};
        return [clock.animate(row,oslo.plateFrames(),options),
          clock.animate(row.querySelector('.oslo-plate-shade'),[
            {opacity:0},{opacity:.24,offset:.36},{opacity:0}],options)];
      });
      for(const id of ['osloHosts','osloHostLabel'])
        plates.push(clock.animate($(id),[{opacity:1},{opacity:0}],{duration:timing.hostOut,easing:'linear'}));
      // The jury is alone in the header until the tray is nearly full.
      const lift={duration:timing.titleLift,delay:timing.titleStart,easing:'linear'};
      plates.push(clock.animate($('countryCaption'),[{transform:'translateY(.9375cqw)'},{transform:'none'}],lift),
        clock.animate($('progressText'),[{opacity:0,transform:'translateY(.9375cqw)'},{opacity:1,transform:'none'}],lift));
      const tray=[...$('pointsTray').children].map((chip,i)=>clock.animate(chip,
        [{opacity:0},{opacity:1}],
        {duration:timing.tray,delay:timing.trayStart+i*timing.trayStagger,easing:'linear'}));
      plates.push(clock.wait(oslo.timing.smallStart));
      if((await Promise.all(plates)).includes(false)||token!==runToken)return false;
      $('broadcast').dataset.osloView='list';syncBackdrop();
      const boxes=new Map(awards.map(([id,p])=>[id,{start:$('pointsTray').children[points.indexOf(p)].getBoundingClientRect(),end:targets.get(id).badge.getBoundingClientRect()}]));
      const done=await Promise.all(awards.map(async([id,p])=>{
        const chip=$('pointsTray').children[points.indexOf(p)],delay=(p-1)*oslo.timing.stagger;
        const {start,end}=boxes.get(id),{content,badge}=targets.get(id);
        // Native delays keep every disc on the same timeline through a pause
        // or an immediate speed change, including discs still in the tray.
        const departure=clock.animate(chip,[{opacity:0},{opacity:0}],{duration:1,delay,easing:'linear'});
        const flight=osloFlight(p,start,end,clock,token,true,()=>{
          badge.style.opacity='1';chip.classList.add('used');osloLand(id,p);
        },delay);
        const names=clock.animate(content,[{opacity:0},{opacity:1}],
          {duration:timing.nameIn,delay:timing.nameStart+(p-1)*timing.nameStagger,easing:'linear'});
        return !(await Promise.all([departure,flight,names])).includes(false)&&token===runToken;
      }));
      if(done.includes(false)||(await Promise.all(tray)).includes(false)||token!==runToken)return false;
      order=ranked();layout();
    }else{
      for(const [id,p] of [...awards].reverse()){
        if(!await clock.wait(oslo.timing.stagger)||token!==runToken)return false;
        $('pointsTray').children[points.indexOf(p)].classList.add('used');osloLand(id,p);
      }
      if(!await stagedReorder(clock,token,oslo))return false;
    }
    return await clock.wait(oslo.timing.smallRead)&&token===runToken;
  }
  async function expandOslo(clock,token) {
    if($('broadcast').dataset.osloView!=='list')return true;
    if(document.documentElement.dataset.theme!=='2010'||isMobile()){clearOsloInset();return clock.wait(oslo.timing.fold);}
    const list=[...$('osloInset').children];
    const badges=list.map((row,i)=>clock.animate(row.querySelector('.oslo-list-badge'),[{opacity:1},{opacity:0}],{duration:oslo.timing.badgeOut,delay:i*oslo.timing.badgeStagger,easing:'linear'}));
    if((await Promise.all(badges)).includes(false)||token!==runToken)return false;
    const fold=list.flatMap((row,i)=>{
      const options={duration:oslo.timing.fold,delay:(6-i)*oslo.timing.foldStagger,easing:'linear'};
      return [clock.animate(row,oslo.plateFrames(false),options),
        clock.animate(row.querySelector('.oslo-plate-shade'),[{opacity:0},{opacity:.85,offset:.55},{opacity:.95}],options),
        clock.animate(row.querySelector('.oslo-list-content'),[{opacity:1,offset:0},{opacity:.45,offset:.45},{opacity:0,offset:.85},{opacity:0,offset:1}],options)];
    });
    const light=$('broadcastPanel').querySelector('.oslo-studio-light');
    if(light)fold.push(clock.animate(light,[{opacity:1},{opacity:0}],{duration:oslo.timing.fold+6*oslo.timing.foldStagger,easing:'linear'}));
    if((await Promise.all(fold)).includes(false)||token!==runToken)return false;
    rows.forEach(row=>{row.style.opacity='0';});
    $('broadcast').dataset.osloView='expanding';
    const incoming=order.flatMap((c,i)=>{
      const row=rows.get(c.id),delay=(i%track.geometry.rowsPerColumn)*oslo.timing.boardStagger;
      // The feed resolves complete rows top-to-bottom; flags, glass and ink
      // share one opacity track rather than flipping only the plate behind them.
      return [clock.animate(row,[{opacity:0},{opacity:1}],{duration:oslo.timing.boardIn,delay,easing:'linear'})];
    });
    if((await Promise.all(incoming)).includes(false)||token!==runToken)return false;
    clearOsloInset();return true;
  }
  async function performOslo(event,token,clock,linked) {
    const voter=contest.voters[event.index],ballot=contest.juryVotes[voter.id];
    if(event.type==='jury-small'){
      if(!linked)prepareClassicJury(voter);
      tone('small');if(!await osloSmall(ballot,clock,token))return;
      setStatus(`${voter.name} · 1–7 points awarded · 8 points next`);return;
    }
    if(!await expandOslo(clock,token))return;
    const amount=event.type==='jury-twelve'?12:event.amount,id=Object.keys(ballot).find(id=>ballot[id]===amount),row=rows.get(id);
    focusAward(id);
    const chip=$('pointsTray').children[points.indexOf(amount)],tile=row.querySelector('.award-tile');
    if(!await clock.animate(chip,[{filter:'brightness(1)'},{filter:'brightness(1.8)'},{filter:'brightness(1)'}],{duration:oslo.timing.anticipate,easing:'linear'})||token!==runToken)return;
    const start=chip.getBoundingClientRect(),end=tile.getBoundingClientRect();chip.classList.add('used');chip.style.opacity='';tone(amount===12?'twelve':'small');
    if(!await osloFlight(amount,start,end,clock,token,false,()=>{
      // Cover the flag at arrival, then let the flare settle before the score.
      active.add(id);row.classList.add(amount===12?'twelve':'awarded');row.dataset.osloHigh='true';
      tile.dataset.osloHigh='true';tile.textContent=amount;tile.style.opacity='1';tile.style.clipPath='none';
    }))return;
    osloLand(id,amount);row.style.zIndex='12';
    if(!await clock.wait(oslo.timing.read)||token!==runToken)return;
    if(amount===12)juryCount++;
    if(!await stagedReorder(clock,token,oslo.highAward,id))return;
    focusAward(id);
    if(!await clock.wait(oslo.timing.hold)||token!==runToken)return;
    if(amount===12&&!await retireJuryAwards(clock,token,oslo.timing.retire,true))return;
    setStatus(`${voter.name} · ${amount} points to ${byId(id).name} · ${amount===12?`${juryCount}/${contest.voters.length} juries`:`${amount===8?10:12} points next`}`);
  }

  function copenhagenGlass(start,end,amount,box,tray=false) {
    const tile=document.createElement('div');tile.className='flying-tile copenhagen-flying';
    const crystal=document.createElement('span');crystal.className='crystal';tile.append(crystal);
    const glass=window.ESCCrystal2014;
    const plan=glass.tracks({startWidth:start.width,startHeight:start.height,endHeight:end.height,endWidth:end.width},tray);
    const tracks=plan.layers.map(layer=>{
      const facet=document.createElement('span');facet.className=`crystal-facet crystal-${layer.name}`;
      facet.style.backgroundColor=layer.color;crystal.append(facet);
      return {element:facet,frames:layer.frames};
    });
    for(const [name,frames] of [['window',plan.window],['number',plan.number],['flare',plan.flare]]){
      // The waiting tile keeps its original, stationary numeral.
      if(tray&&name!=='flare')continue;
      const layer=document.createElement('span');layer.className=`crystal-${name}`;
      if(name==='number'){layer.textContent=amount;layer.style.fontSize=`${end.height/box.width*57}cqw`;}
      crystal.append(layer);tracks.push({element:layer,frames});
    }
    Object.assign(tile.style,{left:`${(end.left-box.left)/box.width*100}%`,top:`${(end.top-box.top)/box.height*100}%`,width:`${end.width/box.width*100}%`,height:`${end.height/box.height*100}%`});
    $('broadcast').append(tile);
    return {tile,crystal,plan,tracks};
  }
  async function copenhagenTwelveCue(clock,token) {
    if(reduced||isMobile()||document.documentElement.dataset.theme!=='2014')return true;
    const slot=$('pointsTray').lastElementChild.getBoundingClientRect();
    if(!slot.width||!slot.height)return true;
    // Show one complete turn instead of looping while the presenter speaks.
    // No score, fill or tray state changes until the crystal takes off.
    const {tile,crystal,plan,tracks}=copenhagenGlass(slot,slot,12,$('broadcast').getBoundingClientRect(),true);
    const options={duration:window.ESCCrystal2014.trayDuration,easing:'linear',commitStyles:false};
    const result=await Promise.all([
      clock.animate(crystal,plan.rotation,options),
      ...tracks.map(({element,frames})=>clock.animate(element,frames,options))
    ]);
    tile.remove();
    return result.every(Boolean)&&token===runToken;
  }
  async function stagedFlight(id, amount, clock, token, profile, delay=0) {
    const chip=$('pointsTray').children[points.indexOf(amount)], row=rows.get(id);
    const insetTarget=!isMobile()?(profile===copenhagen?insetRows.get(id)?.querySelector('.inset-badge'):broadcastRows.get(id)?.querySelector('.broadcast-small-badge')):null;
    const target=insetTarget||row.querySelector('.award-tile'), landed=row.querySelector('.award-tile');
    chip.classList.add('used');chip.classList.remove('vienna-next');
    if(reduced||!chip.getBoundingClientRect().width)return true;
    const box=$('broadcast').getBoundingClientRect(), start=chip.getBoundingClientRect(), end=target.getBoundingClientRect();
    if(profile===copenhagen){
      const {tile,crystal,plan,tracks}=copenhagenGlass(start,end,amount,box);
      const glass=window.ESCCrystal2014;
      const fill=row.querySelector('.award-fill');fill.style.clipPath='inset(0)';fill.style.opacity='0';
      // The complete flier is discarded on landing. Its individual facets
      // never need to force style resolution on the live board.
      const transfer={duration:profile.timing.flight,delay,easing:'linear',commitStyles:false};
      const result=await Promise.all([
        clock.animate(fill,[{opacity:0},{opacity:1}],{delay:delay+profile.timing.flight-profile.timing.fill,duration:profile.timing.fill,easing:'linear'}),
        clock.animate(tile,glass.flightFrames(start,end),transfer),
        clock.animate(crystal,plan.rotation,transfer),
        ...tracks.map(({element,frames})=>clock.animate(element,frames,transfer))
      ]);
      const done=!result.includes(false)&&token===runToken;
      if(done){landed.textContent=amount;landed.style.clipPath='inset(0)';landed.style.opacity='1';}
      tile.remove();return done;
    }
    // Match Vienna's visible circles, not the rectangular wrappers around them.
    const size=Math.min(end.width,end.height);
    const left=end.left+(end.width-size)/2, top=end.top+(end.height-size)/2;
    const compact=!!insetTarget;
    const fromSize=compact?size:Math.min(start.width,start.height)*.94;
    const origin=`translate3d(${(start.left+(start.width-size)/2-left)/size*100}%,${(start.top+(start.height-size)/2-top)/size*100}%,0) scale(${fromSize/size})`;
    const tile=document.createElement('div');tile.className='flying-tile vienna-flying';tile.textContent=amount;
    // The 1 is still above the 2 when it lifts, and the 2 passes over the 3.
    if(compact)tile.style.zIndex=String(38-amount);
    Object.assign(tile.style,{left:`${(left-box.left)/box.width*100}%`,top:`${(top-box.top)/box.height*100}%`,width:`${size/box.width*100}%`,height:`${size/box.height*100}%`});
    $('broadcast').append(tile);
    const {flight,twelveFlight,twelveEase,compactFlight,compactEase}=profile.timing;
    const done=await clock.animate(tile,[{transform:origin},{transform:'translate3d(0,0,0) scale(1)'}],{
      delay:compact?delay:0,duration:compact?compactFlight:amount===12?twelveFlight:flight,
      easing:compact?compactEase:amount===12?twelveEase:'cubic-bezier(.35,0,.65,1)'
    });
    if(done&&token===runToken){landed.textContent=amount;landed.style.clipPath='inset(0)';landed.style.opacity='1';}
    tile.remove();return done&&token===runToken;
  }
  async function stagedAward(id,amount,clock,token,profile,delay=0) {
    const row=rows.get(id),fill=row.querySelector('.award-fill'),tile=row.querySelector('.award-tile');
    active.add(id);row.style.zIndex='10';
    const inset=profile===copenhagen?insetRows.get(id):broadcastRows.get(id);
    const compact=profile===vienna&&inset&&!reduced&&!isMobile();
    const before=scores[id];
    const count=async()=>{
      if(!compact&&(!await clock.wait(profile.timing.countDelay)||token!==runToken))return false;
      // One clock for the whole roll. Waiting for each integer in turn
      // used to push the next rank move late on slower displays.
      let last=before;
      return clock.animate(row.querySelector('.score-total'),[{opacity:1},{opacity:1}],{
        delay:compact?delay+profile.timing.compactCountDelay:0,duration:profile.timing.count,
        easing:'linear',commitStyles:false,onFrame:elapsed=>{
          const p=Math.min(1,elapsed/profile.timing.count);
          const value=before+Math.round(amount*(profile===vienna?p*p*(3-2*p):p));
          if(value!==last&&token===runToken){last=value;numberTo(id,value);}
        }
      });
    };
    // The flag and total fade in as the disc approaches. Only the name
    // rises. Hold the destination disc back until the moving one lands.
    let opening;
    if(compact){
      inset.querySelector('.broadcast-small-total').textContent=String(before);
      inset.querySelector('.broadcast-small-badge').style.opacity='0';
      const fade={delay:delay+profile.timing.compactAppear,duration:profile.timing.fill,easing:'cubic-bezier(.33333,0,.66667,1)'};
      opening=Promise.all([
        clock.animate(inset,[{opacity:0},{opacity:1}],fade),
        clock.animate(inset.querySelector('.broadcast-small-name'),[{transform:'translateY(50%)'},{transform:'translateY(0)'}],fade),
        count()
      ]);
    }
    if(!await stagedFlight(id,amount,clock,token,profile,delay)||token!==runToken)return false;
    row.classList.add(amount===12?'twelve':'awarded','vienna-focus');
    tile.textContent=amount;tile.style.clipPath='inset(0)';tile.style.opacity='1';
    fill.style.opacity='1';if(profile===copenhagen||compact)fill.style.clipPath='inset(0)';
    if(profile===vienna&&inset){
      if(!compact)inset.querySelector('.broadcast-small-total').textContent=String(before);
      inset.querySelector('.broadcast-small-badge').style.opacity='1';
    }
    // Keep the landed face visible during the Copenhagen wipe.
    if(inset&&!compact){
      const landed=profile===copenhagen?'inset(0 83.75% 0 0)':'inset(0 91% 0 0)';
      if(!await clock.animate(inset,[{opacity:1,clipPath:landed},{opacity:1,clipPath:'inset(0)'}],{duration:profile.timing.fill,easing:'linear'}))return false;
    }
    if(token!==runToken)return false;
    const revealed=await (opening||Promise.all([
      profile===copenhagen?Promise.resolve(true):clock.animate(fill,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],{duration:profile.timing.fill,easing:'linear'}),count()
    ]));
    if(revealed.includes(false)||token!==runToken)return false;
    if(!await clock.wait(profile.timing.read)||token!==runToken)return false;
    scores[id]+=amount;numberTo(id,scores[id]);return true;
  }
  async function stagedReorder(clock,token,profile,awardId=null) {
    const next=ranked(),mobile=isMobile();
    const awardFrom=order.findIndex(c=>c.id===awardId),awardTo=next.findIndex(c=>c.id===awardId);
    const duration=awardId&&profile.moveDuration?profile.moveDuration(track,awardFrom,awardTo,mobile):profile.timing.move;
    const echoes=[],wrapped=[];
    const moves=next.flatMap((c,to)=>{
      const from=order.findIndex(old=>old.id===c.id),row=rows.get(c.id);
      const wrap=awardId&&c.id!==awardId&&profile.wrapFrames?.(track,awardFrom,awardTo,from,to,mobile);
      if(wrap){
        const echo=row.cloneNode(true);echo.classList.add('vienna-rank-echo');echo.setAttribute('aria-hidden','true');echo.style.clipPath=wrap.incoming[0].clipPath;
        $('scoreboard').append(echo);echoes.push(echo);wrapped.push(row);
        const neighbor={duration:profile.timing.neighborMove??duration,easing:profile.timing.easing};
        return [clock.animate(row,wrap.outgoing,neighbor),clock.animate(echo,wrap.incoming,neighbor)];
      }
      const frames=awardId&&c.id!==awardId?profile.neighborFrames(track,awardFrom,awardTo,from,to,mobile):profile.rowFrames(track,from,to,mobile);
      return from===to?[]:[clock.animate(rows.get(c.id),frames,{duration:awardId&&c.id!==awardId?(profile.timing.neighborMove??duration):duration,easing:profile.timing.easing})];
    });
    const moved=await Promise.all(moves);
    if(moved.includes(false)||token!==runToken){echoes.forEach(el=>el.remove());return false;}
    order=next;layout();wrapped.forEach(row=>{row.style.clipPath='inset(0)';});echoes.forEach(el=>el.remove());
    const settling=[...active].filter(id=>rows.get(id).classList.contains('vienna-focus')).map(id=>clock.animate(rows.get(id).querySelector('.award-fill'),[{opacity:1},{opacity:profile.timing.restingOpacity??.42}],{duration:profile.timing.settle,easing:'linear'}));
    if((await Promise.all(settling)).includes(false)||token!==runToken)return false;
    rows.forEach(row=>row.classList.remove('vienna-focus'));
    return true;
  }
  async function performStaged(event,token,clock,linked) {
    const profile=ballotTheme==='2014'?copenhagen:vienna;
    const voter=contest.voters[event.index],ballot=contest.juryVotes[voter.id];
    if(event.type==='jury-small') {
      phase='jury';clearAwards();clearInset();if(profile===copenhagen)buildInset(ballot);else buildBroadcastInset(ballot,'2015');setFeatured(voter,'The national jury votes','JURY VOTING');
      $('countryCaption').textContent=voter.name;
      $('detailLabel').textContent='1–7 POINTS';$('detailText').textContent=`The jury of ${voter.name} has voted.`;
      $('lastAwards').replaceChildren();
      const studioReturn=linked&&profile===copenhagen&&!isMobile();
      if(studioReturn&&(!await window.ESCCopenhagenLink.arrive($('broadcast'),$('pointsTray'),clock)||token!==runToken))return;
      // In Vienna the first circle lifts before the hosts finish retracting.
      const arrival=linked&&profile===vienna&&!isMobile()?window.ESCViennaArrival:null;
      const reveal=async()=>{
        const ready=studioReturn?window.ESCCopenhagenLink.settleTray($('pointsTray'),clock):clock.wait(arrival?arrival.firstFlight:420);
        if(!await ready||token!==runToken)return false;
        tone('small');
        const awards=Object.entries(ballot).filter(([,p])=>p<=7).sort((a,b)=>a[1]-b[1]);
        if(!reduced&&(profile===copenhagen?insetRows.size:broadcastRows.size)){
          // Sample one cue for the compact paths. If two departures fall
          // on one refresh, start each at its own elapsed flight time.
          const starts=profile.timing.insetLaunch??awards.map((_,i)=>i*profile.timing.stagger),flights=[];
          const played=await clock.animate($('pointsTray'),[],{
            duration:starts.at(-1),commitStyles:false,onFrame(ms){
              while(flights.length<awards.length&&starts[flights.length]<=ms){
                const i=flights.length,[id,p]=awards[i];
                flights.push(stagedAward(id,p,clock,token,profile,starts[i]-ms));
              }
            }
          });
          return played&&!(await Promise.all(flights)).includes(false);
        }
        const result=await Promise.all(awards.map(async([id,p],i)=>{
          if(!await clock.wait(i*profile.timing.stagger)||token!==runToken)return false;
          return stagedAward(id,p,clock,token,profile);
        }));
        return !result.includes(false);
      };
      const done=await Promise.all([arrival?.play($('broadcast'),clock),reveal()]);
      if(done.includes(false)||token!==runToken)return;
      if(!await clock.wait(profile.timing.smallRead)||token!==runToken)return;
      if(!await stagedReorder(clock,token,profile))return;
      if(profile===vienna)$('pointsTray').children[7].classList.add('vienna-next');
      setStatus(`${voter.name} · 1–7 points awarded · 8 points next`);
    }else{
      if(!await expandInset(clock,token)||!await expandBroadcastInset(clock,token))return;
      const amount=event.type==='jury-twelve'?12:event.amount;
      const id=Object.keys(ballot).find(id=>ballot[id]===amount),c=byId(id);
      focusAward(id);
      $('countryCaption').textContent=voter.name;
      $('detailLabel').textContent=`${amount} POINTS`;$('detailText').textContent=`${voter.name} gives ${amount} points to ${c.name}.`;
      if(profile===copenhagen&&amount===12&&!await copenhagenTwelveCue(clock,token))return;
      tone(amount===12?'twelve':'small');
      if(!await stagedAward(id,amount,clock,token,profile))return;
      if(amount===12)juryCount++;
      else if(profile===vienna)$('pointsTray').children[amount===8?8:9].classList.add('vienna-next');
      if(!await stagedReorder(clock,token,profile,id))return;
      focusAward(id);
      // Keep the board visible rather than reproducing the television cuts
      // to the green room before and after the twelve-point graphic.
      if(amount===12){setFeatured(c,[c.artist,c.song].filter(Boolean).join(' · ')||'Grand Final entry','12 POINTS GO TO',12);$('countryCaption').textContent=c.name;flag(c.id,$('captionFlag'),true);}
      if(amount===12){
        if(!await retireJuryAwards(clock,token,profile.timing.hold,true))return;
      }else if(!await clock.wait(profile.timing.hold)||token!==runToken)return;
      setStatus(`${voter.name} · ${amount} points to ${c.name} · ${amount===12?`${juryCount}/${contest.voters.length} juries`:`${amount===8?10:12} points next`}`);
    }
  }
  function lisbonSurface(row) {
    let mask=[...row.children].find(child=>child.classList.contains('lisbon-mask'));
    if(!mask){
      const children=[...row.children];row.replaceChildren();
      mask=document.createElement('div');mask.className='lisbon-mask';
      const surface=document.createElement('div');surface.className='lisbon-surface';
      surface.append(...children);mask.append(surface);row.append(mask);
    }
    const surface=mask.querySelector('.lisbon-surface');
    // Theme changes can move the point tile out of a retained row mask.
    // Include those live children in the next wipe rather than losing them
    // when that wipe releases its surface.
    for(const child of [...row.children])if(child!==mask)surface.append(child);
    return [mask,surface];
  }
  async function lisbonWipe(row,clock,duration,delay=0) {
    const [mask,surface]=lisbonSurface(row),end={transform:'translate3d(0,0,0)'};
    const start={transform:lisbon.clippedTransform(-100)},ink={transform:lisbon.clippedTransform(119.607843,'x',2)};
    mask.style.transform=start.transform;surface.style.transform=ink.transform;
    mask.style.backgroundColor=row.classList.contains('awarded')?'var(--lisbon-light,#2385cf)':'var(--lisbon-blue,#0b407e)';
    row.style.opacity='1';row.style.clipPath='none';
    // The plate opens from the left while its lettering settles one inlet
    // width leftwards. The coloured backing is already present on entry.
    const result=await Promise.all([
      clock.animate(mask,[start,end],{duration,delay,easing:lisbon.timing.easing}),
      clock.animate(surface,[ink,end],{duration,delay,easing:lisbon.timing.easing})
    ]);
    if(result.every(Boolean)){mask.style.backgroundColor='transparent';mask.style.transform='';surface.style.transform='';}
    return result.every(Boolean);
  }
  async function lisbonVerticalOut(element,clock,duration,delay=0) {
    const [mask,surface]=lisbonSurface(element),start={transform:'translate3d(0,0,0)'};
    element.style.overflow='hidden';
    mask.style.transform=start.transform;surface.style.transform=start.transform;
    // One bottom-to-top wipe; the picture/list stays still behind the edge.
    return (await Promise.all([
      clock.animate(mask,[start,{transform:lisbon.clippedTransform(-100,'y')}],{duration,delay,easing:'cubic-bezier(.42,0,.58,1)'}),
      clock.animate(surface,[start,{transform:lisbon.clippedTransform(100,'y')}],{duration,delay,easing:'cubic-bezier(.42,0,.58,1)'})
    ])).every(Boolean);
  }
  async function lisbonListIn(row,index,clock,token,riseY,scale) {
    const t=lisbon.timing,badge=row.querySelector('.broadcast-small-badge');
    const face=document.createElement('div');face.className='lisbon-list-face';
    const name=row.querySelector('.broadcast-small-name'),total=row.querySelector('.broadcast-small-total');
    row.replaceChildren();face.append(name,total);row.append(face,badge);
    const base=document.createElement('span');base.textContent=badge.textContent;
    const mint=document.createElement('span');mint.className='lisbon-point-wipe';
    const ink=document.createElement('span');ink.className='lisbon-point-ink';ink.dataset.points=badge.textContent;
    mint.setAttribute('aria-hidden','true');mint.append(ink);
    const trail=document.createElement('span');trail.className='lisbon-list-trail';badge.replaceChildren(base,mint,trail);
    const x=lisbon.trayOffset(index),delay=index*t.trayStagger,frames=lisbon.listFrames(x),[mask,surface]=lisbonSurface(face);
    row.style.opacity='1';badge.style.opacity='1';badge.style.transform=`translate3d(${x}%,${riseY}%,0)`;
    face.style.transform=frames.face[0].transform;mask.style.transform=frames.mask[0].transform;
    surface.style.transform=frames.surface[0].transform;mint.style.transform=frames.mintMask[0].transform;ink.style.transform=frames.mintInk[0].transform;
    // Counter the badge's rise and sideways motion: sparks are left behind,
    // rather than dragging a rigid picture along underneath the tile.
    const flight=lisbon.trayFrames(x,riseY,frames.badge),duration=t.trayRise+t.listIn;
    const anchor=time=>{
      const [dx,dy]=particles.translateAt(flight,time/duration);
      return [dx,dy/3.8];
    };
    const dust=particles.play(trail,clock,{kind:'rise',seed:`${row.dataset.country}-${cursor}-${index}`,duration:t.trayRise+320,
      emission:t.trayRise,delay,anchor,scale});
    const layers=[[face,'face'],[mask,'mask'],[surface,'surface'],[mint,'mintMask'],[ink,'mintInk']];
    const expand=await Promise.all([
      clock.animate(badge,flight,{duration,delay,easing:'linear'}),
      ...layers.map(([el,key])=>clock.animate(el,frames[key],{duration:t.listIn,delay:delay+t.trayRise,easing:'linear'})),
      dust
    ]);
    if(!expand.every(Boolean)||token!==runToken)return false;
    badge.style.transform='';
    for(const [element] of layers)element.style.transform='';
    return true;
  }
  async function lisbonCount(id,amount,clock,token,duration=lisbon.timing.count) {
    const before=scores[id];if(!amount)return true;
    const row=rows.get(id),total=row.querySelector('.score-total'),insetTotal=broadcastRows.get(id)?.querySelector('.broadcast-small-total'),fill=row.querySelector('.award-fill');
    let last=before;
    const paint=time=>{
      const value=before+Math.round(amount*Math.min(1,time/duration));
      if(value===last)return;last=value;total.textContent=String(value);total.dataset.digits=String(String(value).length);
      if(insetTotal)insetTotal.textContent=String(value);fill.dataset.total=String(value);
    };
    // Sample native animation time once per display frame. Chained 16ms
    // waits accumulate drift and can update between, rather than on, paints.
    const done=reduced?await clock.wait(duration):await clock.animate(total,[{opacity:1},{opacity:1}],{duration,easing:'linear',onFrame:paint});
    if(!done||token!==runToken)return false;
    scores[id]=before+amount;numberTo(id,scores[id]);return true;
  }
  // In these three finals the 12-point camera splits independently of
  // the board. Use the actual recipient's flag when no reaction film exists.
  function resetStockholmCamera(){
    $('countryCaption').style.opacity='';
    $('countryCard').style.clipPath='';
    const entry=$('onAir').querySelector('.entry-card');
    if(entry)entry.style.clipPath='';
  }
  function clearJuryReaction() {
    const air=$('onAir'),reaction=air.querySelector('.jury-reaction-window'),camera=air.querySelector('.stockholm-jury-camera');
    if(reaction){
      $('mainFlag').style.transform='';
      reaction.remove();
    }
    if(camera){
      resetStockholmCamera();
      camera.remove();
    }
  }
  async function juryReaction(id,theme,t,clock,token) {
    if(isMobile()||document.documentElement.dataset.theme!==theme)return true;
    const panel=document.createElement('div'),air=$('onAir');
    panel.className='jury-reaction-window';panel.setAttribute('aria-hidden','true');
    panelFlag(panel,byId(id));
    const closed=theme==='2017'?'inset(0 0 100% 0)':'inset(100% 0 0 0)';
    panel.style.clipPath=closed;air.append(panel);
    const options={duration:t.reaction,delay:t.reactionDelay,easing:t.reactionEase};
    const moves=[clock.animate(panel,[{clipPath:closed},{clipPath:'inset(0 0 0 0)'}],options)];
    if(theme==='2019'){
      // KAN reframes its full-height camera into the top half at the
      // same time. CSS retains this pose until the next jury or reset.
      moves.push(clock.animate($('mainFlag'),[{transform:'translateY(0) scale(1)'},{transform:'translateY(-62%) scale(.72)'}],
        {...options,commitStyles:false}));
    }
    const ok=(await Promise.all(moves)).every(Boolean)&&token===runToken;
    if(!ok)panel.remove();
    else if(theme==='2019'&&air.querySelector('.jury-reaction-window')!==panel)$('mainFlag').style.transform='';
    return ok;
  }

  async function lisbonReorder(clock,token,twelve=false) {
    const next=ranked(),t=lisbon.timing;
    const moves=next.flatMap((country,to)=>{
      const from=order.findIndex(c=>c.id===country.id);
      return from===to?[]:[clock.animate(rows.get(country.id),lisbon.rowFrames(track,from,to,isMobile()),{duration:twelve?t.twelveMove:t.move,easing:twelve?t.twelveMoveEase:t.moveEase})];
    });
    if((await Promise.all(moves)).includes(false)||token!==runToken)return false;
    order=next;layout();return true;
  }
  async function goldAward(id,amount,clock,token,t=lisbon.timing) {
    const row=rows.get(id),tile=row.querySelector('.award-tile'),fill=row.querySelector('.award-fill');
    active.add(id);row.classList.add('twelve','lisbon-twelve-reveal');row.style.zIndex='6';
    tile.textContent=amount;tile.style.clipPath='inset(0)';
    // The gold plate carries its own bold navy lettering. Reveal that ink
    // with the colour so the unrevealed blue part keeps its original type.
    const name=document.createElement('span');name.className='lisbon-twelve-name';window.ESCScoreLettering.set(name,countryLabel(byId(id)));
    const total=document.createElement('span');total.className='lisbon-twelve-total';total.textContent=scores[id];
    fill.replaceChildren(name,total);fill.classList.add('lisbon-twelve-wash');
    const [mask,surface]=lisbonSurface(fill),end={transform:'translate3d(0,0,0)'};
    const closed=(1-row.querySelector('.flag-slot').getBoundingClientRect().width/row.getBoundingClientRect().width)*100;
    const start={transform:lisbon.clippedTransform(-closed)},ink={transform:lisbon.clippedTransform(closed)};
    const sparks=document.createElement('span');sparks.className='lisbon-yellow-sparks';mask.append(sparks);
    fill.style.clipPath='inset(0)';mask.style.transform=start.transform;surface.style.transform=ink.transform;
    const sweep=await Promise.all([
      clock.animate(mask,[start,end],{duration:t.twelveFill,easing:t.twelveFillEase}),
      clock.animate(surface,[ink,end],{duration:t.twelveFill,easing:t.twelveFillEase}),
      clock.animate(sparks,[{opacity:0},{opacity:.9,offset:.3},{opacity:0}],{duration:t.twelveFill,easing:'linear'}),
      document.documentElement.dataset.theme==='2018'?particles.play(sparks,clock,{kind:'gold',seed:`gold-${id}-${cursor}`,duration:t.twelveFill,mobile:isNarrow(),scale:$('broadcast').getBoundingClientRect().width/1920}):Promise.resolve(true)
    ]);
    if(!sweep.every(Boolean)||token!==runToken)return false;
    row.classList.remove('lisbon-twelve-reveal');fill.classList.remove('lisbon-twelve-wash');fill.replaceChildren();
    if(!await clock.wait(t.twelveCountDelay)||token!==runToken)return false;
    return lisbonCount(id,amount,clock,token,t.twelveCount);
  }
  async function expandLisbon(clock,token) {
    if($('broadcast').dataset.broadcastView!=='compact')return true;
    if(isMobile()||document.documentElement.dataset.theme!=='2018'){clearBroadcastInset();return true;}
    const t=lisbon.timing;
    rows.forEach(row=>{row.style.opacity='0';});
    $('broadcast').dataset.broadcastView='expanding';syncBackdrop();
    // Both exits wipe upward as stationary blocks. The first board rows
    // overlap the outgoing composition, rather than waiting for a blank cut.
    $('lisbonHostWindow').classList.add('lisbon-host-exiting');
    const transitions=[lisbonVerticalOut($('broadcastSmall'),clock,t.out),
      lisbonVerticalOut($('lisbonHostWindow'),clock,t.hostOut,t.hostDelay)];
    order.forEach((country,index)=>{
      const row=rows.get(country.id);row.style.zIndex='2';
      transitions.push(lisbonWipe(row,clock,t.boardIn,t.boardDelay+index*t.boardStagger));
    });
    if((await Promise.all(transitions)).includes(false)||token!==runToken)return false;
    clearBroadcastInset();$('lisbonHosts').style.opacity='';layout();syncBackdrop();return true;
  }
  async function lisbonFlight(id,clock,token) {
    const chip=$('pointsTray').lastElementChild,row=rows.get(id),target=row.querySelector('.flag-slot'),t=lisbon.timing;
    if(reduced||isMobile()||document.documentElement.dataset.theme!=='2018')return clock.wait(t.flight);
    const box=$('broadcast').getBoundingClientRect(),start=chip.getBoundingClientRect(),end=target.getBoundingClientRect();
    const tile=document.createElement('div');tile.className='flying-tile lisbon-flying';tile.textContent='12';
    Object.assign(tile.style,{left:`${(end.left-box.left)/box.width*100}%`,top:`${(end.top-box.top)/box.height*100}%`,width:`${end.width/box.width*100}%`,height:`${end.height/box.height*100}%`});
    const trail=document.createElement('span');trail.className='lisbon-flight-trail';
    trail.style.transform=`rotate(${Math.atan2(end.top-start.top,end.left-start.left)*180/Math.PI}deg)`;tile.append(trail);
    $('broadcast').append(tile);chip.classList.add('used');
    const done=(await Promise.all([
      clock.animate(tile,lisbon.flightFrames(start,end),{duration:t.flight,easing:t.flightEase}),
      clock.animate(trail,[{opacity:0},{opacity:0,offset:.12},{opacity:1,offset:.38},{opacity:0}],{duration:t.flight,easing:'linear'}),
      particles.play(trail,clock,{kind:'flight',seed:`flight-${id}-${cursor}`,duration:t.flight,scale:box.width/1920})
    ])).every(Boolean);
    if(done&&token===runToken){const badge=row.querySelector('.award-tile');badge.textContent='12';badge.style.clipPath='inset(0)';row.classList.add('twelve','lisbon-twelve-reveal');active.add(id);}
    tile.remove();return done&&token===runToken;
  }
  async function performLisbon(event,token,clock,linked) {
    const t=lisbon.timing,voter=contest.voters[event.index],ballot=contest.juryVotes[voter.id];
    if(event.type==='jury-small'){
      clearAwards();phase='jury';buildBroadcastInset(ballot,'2018');
      $('lisbonHosts').style.opacity='';
      setFeatured(voter,'The national jury votes','JURY VOTING');$('countryCaption').textContent=voter.name;
      $('detailLabel').textContent='1–8 AND 10 POINTS';$('detailText').textContent=`The jury of ${voter.name} has voted.`;
      const awards=Object.entries(ballot).filter(([,p])=>p<12).sort((a,b)=>b[1]-a[1]);
      if(!await clock.wait(linked?t.linkedIntro:t.intro)||token!==runToken)return;
      // Read the nine launch positions together, before installing any
      // masks or particle layers that would invalidate layout.
      const trayY=$('pointsTray').getBoundingClientRect().top,scale=$('broadcast').getBoundingClientRect().width/1920;
      const plates=[...broadcastRows.values()].map(row=>{
        const {top,height}=row.querySelector('.broadcast-small-badge').getBoundingClientRect();
        return {row,rise:height?Math.max(0,(trayY-top)/height*100):0};
      });
      const opening=plates.map(({row,rise},i)=>lisbonListIn(row,i,clock,token,rise,scale));
      if((await Promise.all(opening)).includes(false)||token!==runToken)return;
      if((!reduced&&!await clock.wait(t.countDelay))||token!==runToken)return;
      tone('small');
      // The compact list counts from the existing total. Canonical scores
      // commit once; rebuilding the full board cannot add the ballot twice.
      const additions=awards.map(async([id,amount],i)=>{
        if(!await clock.wait(i*t.countStagger)||token!==runToken)return false;
        if(!await lisbonCount(id,amount,clock,token))return false;
        $('pointsTray').children[points.indexOf(amount)].classList.add('used');return true;
      });
      if((await Promise.all(additions)).includes(false)||token!==runToken)return;
      if(!await clock.wait(t.listRead)||token!==runToken)return;
      // Awarded plates enter blue; only their point boxes arrive afterward.
      for(const [id] of awards){
        const row=rows.get(id);active.add(id);row.classList.add('awarded');
        row.querySelector('.award-fill').style.clipPath='inset(0)';
      }
      if(!await expandLisbon(clock,token))return;
      const badges=order.map(async(country,index)=>{
        const amount=ballot[country.id];if(!amount||amount===12)return true;
        if(!await clock.wait(index*t.badgeStagger)||token!==runToken)return false;
        const badge=rows.get(country.id).querySelector('.award-tile');badge.textContent=amount;
        badge.style.transform=lisbon.clippedTransform(-100,'y');badge.style.clipPath='inset(0)';
        return clock.animate(badge,lisbon.badgeFrames(),{duration:t.badgeIn,easing:t.easing});
      });
      if((await Promise.all(badges)).includes(false)||token!==runToken)return;
      if(!await clock.wait(t.read)||token!==runToken)return;
      if(!await lisbonReorder(clock,token))return;
      if(!await clock.wait(t.hold)||token!==runToken)return;
      setStatus(`${voter.name} · 1–8 and 10 points awarded · 12 points next`);
    }else if(event.type==='jury-twelve'){
      const id=Object.keys(ballot).find(id=>ballot[id]===12),country=byId(id);focusAward(id);
      $('detailLabel').textContent='DOUZE POINTS';$('detailText').textContent=`${voter.name} gives 12 points to ${country.name}.`;
      tone('twelve');
      const reveal=await Promise.all([juryReaction(id,'2018',t,clock,token),(async()=>{
        if(!await lisbonFlight(id,clock,token)||token!==runToken)return false;
        return goldAward(id,12,clock,token);
      })()]);
      if(reveal.includes(false)||token!==runToken)return;
      $('pointsTray').lastElementChild.classList.add('used');juryCount++;
      if(!await clock.wait(t.twelveRead)||token!==runToken)return;
      if(!await lisbonReorder(clock,token,true))return;
      focusAward(id);
      if(!await clock.wait(t.hold)||token!==runToken)return;
      if(!await retireJuryAwards(clock,token,t.retire,true))return;
      setStatus(`${voter.name} · 12 points to ${country.name} · ${juryCount}/${contest.voters.length} juries`);
    }
  }

  async function modernReorder(profile,clock,token,duration) {
    const next=ranked(),moves=next.flatMap((c,to)=>{
      const from=order.findIndex(old=>old.id===c.id);
      return from===to?[]:[clock.animate(rows.get(c.id),profile.rowFrames(track,from,to,isMobile()),{duration,easing:profile.timing.moveEase})];
    });
    if((await Promise.all(moves)).includes(false)||token!==runToken)return false;
    order=next;layout();return true;
  }
  async function performModernPublic(event,token,clock,theme) {
    const profile=theme==='2018'?lisbon:kyiv,t=profile.publicTiming,id=event.id,c=byId(id),amount=contest.televoteTotals[id];
    clearAwards();focusAward(id);setFeatured(c,c.song,'THE PUBLIC GIVES',amount);tone('public');
    const row=rows.get(id),tile=row.querySelector('.award-tile'),fill=row.querySelector('.award-fill');
    active.add(id);row.classList.add('public-active');row.style.zIndex='6';
    tile.textContent=amount;tile.dataset.pointDigits=String(String(amount).length);tile.style.clipPath='inset(0)';
    tile.style.transform=lisbon.clippedTransform(-100,'y');
    if(!await clock.animate(tile,lisbon.badgeFrames(),{duration:t.badgeIn,easing:'ease-out'})||token!==runToken)return;
    if(!await clock.wait(t.read)||token!==runToken)return;
    fill.style.clipPath='inset(0)';fill.style.transform='scaleX(0)';
    if(theme==='2018'){
      // The mint box sweeps through the intact country bar, exposing its flag.
      // Colour lives on a separate layer; names never collapse with the box.
      tile.textContent='';
      const trail=document.createElement('span');trail.className='public-sweep';row.append(trail);
      const travel=row.getBoundingClientRect().width/row.querySelector('.flag-slot').getBoundingClientRect().width*100;
      const sweep=lisbon.sweepFrames(travel),wash={duration:t.wash,easing:'linear'};
      const number=document.createElement('span');number.textContent=amount;number.className='lisbon-tele-number';
      number.setAttribute('aria-hidden','true');row.querySelector('.flag-slot').append(number);
      const result=await Promise.all([
        clock.animate(tile,sweep.tile,wash),
        clock.animate(fill,sweep.fill,wash),
        clock.animate(trail,sweep.trail,wash),
        clock.animate(row.querySelector('.flag-image'),sweep.flag,wash),
        clock.animate(number,sweep.number,wash),
        particles.play(trail,clock,{kind:'public',seed:`public-${id}-${cursor}`,duration:t.wash,anchor:sweep.anchor,mobile:isNarrow(),scale:$('broadcast').getBoundingClientRect().width/1920})
      ]);
      trail.remove();number.remove();
      if(result.includes(false)||token!==runToken)return;
      tile.style.opacity='0';tile.style.transform='';
    }else{
      if(!await clock.animate(fill,[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:t.wash,easing:'ease-out'})||token!==runToken)return;
    }
    if(!await lisbonCount(id,amount,clock,token,t.count))return;
    if(theme==='2017'){
      if(!await clock.animate(tile,[{opacity:1},{opacity:0}],{duration:t.retire,easing:'linear'})||token!==runToken)return;
    }
    revealed.add(id);publicCount++;
    if(!await modernReorder(profile,clock,token,t.move))return;
    focusAward(id);if(!await clock.wait(t.hold)||token!==runToken)return;
    // The broadcast keeps a blue completed row; only the temporary box clears.
    clearRowAward(id);setStatus(`${c.name} · ${amount} public points · ${scores[id]} total`);
  }
  async function kyivFlight(amount,start,end,clock,token,duration=kyiv.timing.flight) {
    if(reduced||!start.width||!end.width)return clock.wait(duration);
    const box=$('broadcast').getBoundingClientRect(),tile=document.createElement('div');tile.className='flying-tile kyiv-flying';tile.dataset.high=String(amount===12);tile.textContent=amount;
    Object.assign(tile.style,{left:`${(end.left-box.left)/box.width*100}%`,top:`${(end.top-box.top)/box.height*100}%`,width:`${end.width/box.width*100}%`,height:`${end.height/box.height*100}%`});
    $('broadcast').append(tile);const done=await clock.animate(tile,kyiv.flightFrames(start,end),{duration,easing:kyiv.timing.flightEase});tile.remove();return done&&token===runToken;
  }
  async function kyivListIn(awards,clock,token) {
    const t=kyiv.timing,boxes=[];
    for(const [id,amount] of awards){
      const row=broadcastRows.get(id);if(!row)continue;
      const badge=row.querySelector('.broadcast-small-badge'),chip=$('pointsTray').children[points.indexOf(amount)];
      const face=document.createElement('div');face.className='kyiv-list-face';face.append(row.querySelector('.broadcast-small-name'));
      row.replaceChildren(face,badge);
      const [mask,ink]=lisbonSurface(face);
      boxes.push({row,badge,chip,face,mask,ink});
    }
    // Read the entire tray in one layout. Starting nine timers on separate
    // refresh frames drifts visibly at high speed and on 60 Hz screens.
    const poses=boxes.map(({chip,badge,face})=>{
      const start=chip.getBoundingClientRect(),end=badge.getBoundingClientRect(),width=face.getBoundingClientRect().width;
      if(!start.width||!end.width||!width)return null;
      return {flight:kyiv.openingFrames(start,end),slide:kyiv.sideFrames((start.left-end.left)/width*100)};
    });
    const moves=[];
    boxes.forEach(({row,badge,chip,face,mask,ink},i)=>{
      if(!poses[i])return;
      const {flight,slide}=poses[i],start=i*t.stagger;
      const lateral={duration:t.listIn,delay:start+t.smallFlight,easing:t.easing,commitStyles:false};
      // Keep the same mounted box at the corner. The face has a separate
      // counter-mask so its lettering never scales with the badge.
      badge.classList.add('kyiv-flying');badge.style.transform=flight[0].transform;
      face.style.transform=slide[0].transform;
      mask.style.transform=lisbon.clippedTransform(-100);ink.style.transform=lisbon.clippedTransform(100);
      row.style.opacity='1';chip.classList.add('used');
      moves.push(
        clock.animate(badge,flight,{delay:start,duration:t.smallFlight+t.listIn,easing:'linear',commitStyles:false}),
        clock.animate(face,slide,lateral),
        clock.animate(mask,[{transform:mask.style.transform},{transform:'translate3d(0,0,0)'}],lateral),
        clock.animate(ink,[{transform:ink.style.transform},{transform:'translate3d(0,0,0)'}],lateral)
      );
    });
    if((await Promise.all(moves)).includes(false)||token!==runToken)return false;
    for(const {badge,face,mask,ink} of boxes){
      badge.classList.remove('kyiv-flying');
      for(const element of [badge,face,mask,ink])element.style.transform='';
    }
    return true;
  }

  async function kyivVertical(element,clock,duration,delay=0,direction='in') {
    const [mask,ink]=lisbonSurface(element),zero='translate3d(0,0,0)';
    const from=direction==='in'?-100:0,to=direction==='in'?0:direction==='up'?-100:100;
    const maskAt=v=>v?lisbon.clippedTransform(v,'y'):zero;
    mask.style.transform=maskAt(from);ink.style.transform=maskAt(-from);
    const done=(await Promise.all([
      clock.animate(mask,[{transform:maskAt(from)},{transform:maskAt(to)}],{duration,delay,easing:kyiv.timing.easing}),
      clock.animate(ink,[{transform:maskAt(-from)},{transform:maskAt(-to)}],{duration,delay,easing:kyiv.timing.easing})
    ])).every(Boolean);
    if(done&&direction==='in'){mask.style.transform='';ink.style.transform='';}
    return done;
  }
  async function expandKyiv(clock,token) {
    if($('broadcast').dataset.broadcastView!=='compact')return true;
    if(isMobile()||document.documentElement.dataset.theme!=='2017'){clearBroadcastInset();return true;}
    const t=kyiv.timing;rows.forEach(row=>{row.style.opacity='0';});
    $('broadcast').dataset.broadcastView='expanding';syncBackdrop();
    const changes=[kyivVertical($('kyivHostWindow'),clock,t.hostOut,0,'up')];
    [...broadcastRows.values()].forEach((row,i)=>changes.push(kyivVertical(row,clock,t.listOut,t.listOutDelay+i*t.stagger,'down')));
    order.forEach((c,i)=>{
      const row=rows.get(c.id),name=row.querySelector('.country-name'),total=row.querySelector('.score-total'),tile=row.querySelector('.award-tile');
      row.style.opacity='1';
      // Plates/flags, country/points ink, and totals arrive in three passes.
      name.style.transform=total.style.transform=tile.style.transform='translate3d(0,100%,0)';
      changes.push(kyivVertical(row,clock,t.boardIn,t.boardDelay+i*t.boardStagger));
      const enterInk=async(element,duration,delay)=>{
        const done=await clock.animate(element,kyiv.inkFrames(),{duration,delay,easing:t.easing});
        if(done&&token===runToken)element.style.transform='';
        return done;
      };
      for(const element of [name,tile])changes.push(enterInk(element,t.nameIn,t.nameDelay+i*t.boardStagger));
      changes.push(enterInk(total,t.totalIn,t.totalDelay+i*t.boardStagger));
    });
    if((await Promise.all(changes)).includes(false)||token!==runToken)return false;
    // Release the nested compositor layers together. WebKit can retain a
    // pre-entrance transform when a child finishes beneath a moving mask.
    rows.forEach(row=>{
      for(const selector of ['.country-name','.score-total','.award-tile'])row.querySelector(selector).style.transform='';
      const mask=row.querySelector('.lisbon-mask');
      if(mask){mask.style.transform='';mask.querySelector('.lisbon-surface').style.transform='';}
    });
    clearBroadcastInset();return true;
  }
  async function kyivCountAward(id,amount,clock,token) {
    const row=rows.get(id),tile=row.querySelector('.award-tile');
    row.querySelector('.flag-image').style.opacity='';row.querySelector('.flag-slot').style.clipPath='';
    row.querySelector('.flag-slot').style.maskImage='';row.querySelector('.row-body').style.maskImage='';for(const el of [row.querySelector('.flag-slot'),row.querySelector('.row-body')]){el.style.maskSize='';el.style.maskPosition='';el.style.maskRepeat='';}row.querySelector('.score-total').style.opacity='';
    const result=await Promise.all([
      lisbonCount(id,amount,clock,token,kyiv.timing.count),
      clock.animate(tile,[{transform:'translate3d(0,0,0)'},{transform:'translate3d(0,100%,0)'}],{duration:kyiv.timing.flagReturn,easing:kyiv.timing.easing})
    ]);
    if(result.includes(false)||token!==runToken)return false;
    tile.style.clipPath='inset(0 100% 0 0)';tile.style.transform='';tile.textContent='';return true;
  }
  async function performKyiv(event,token,clock,linked) {
    const t=kyiv.timing,voter=contest.voters[event.index],ballot=contest.juryVotes[voter.id];
    if(event.type==='jury-small'||event.type==='jury-board'){
      const awards=Object.entries(ballot).filter(([,p])=>p<12).sort((a,b)=>b[1]-a[1]);
      if(event.type==='jury-small'){
        // The preceding twelve already retired its markers. A linked
        // handoff needs the tray reset, not a restyle of the entire roster.
        phase='jury';clearAwards(linked?active:undefined);setFeatured(voter,'Kyiv 2017 theme',(contest.format==='combined'?'NATIONAL VOTE':'NATIONAL JURY'));
        $('countryCaption').textContent=voter.name;buildBroadcastInset(ballot,'2017');tone('small');
        // The wipe starts over the parked tray. Only the linked desktop
        // shot has the full 39-frame lead-in before the first departure.
        if(!await clock.wait(linked&&broadcastRows.size?t.linkedIntro:t.intro)||token!==runToken)return;
        if(!await kyivListIn(awards,clock,token))return;
        for(const [id,p] of awards){const row=rows.get(id),tile=row.querySelector('.award-tile');active.add(id);row.classList.add('awarded');row.querySelector('.award-fill').style.clipPath='inset(0)';row.querySelector('.flag-image').style.opacity='0';tile.textContent=p;tile.style.clipPath='inset(0)';$('pointsTray').children[points.indexOf(p)].classList.add('used');}
        if(!await clock.wait(t.listRead)||token!==runToken)return;
        if($('broadcast').dataset.broadcastView==='compact'){
          // Manual playback stops at the completed opening list. The next
          // advance presents/counts the full board; twelve remains its own cue.
          pendingBoard={type:'jury-board',index:event.index};
          setStatus(`${voter.name} · 1–8 and 10 points revealed · N to show the scoreboard`);
          return;
        }
      }
      if(!await expandKyiv(clock,token))return;
      if(!await clock.wait(t.boardRead)||token!==runToken)return;
      if((await Promise.all(awards.map(([id,p])=>kyivCountAward(id,p,clock,token)))).includes(false)||token!==runToken)return;
      if(!await clock.wait(t.smallRead)||token!==runToken)return;
      if(!await modernReorder(kyiv,clock,token,t.move))return;
      if(!await clock.wait(t.hold)||token!==runToken)return;
      pendingBoard=null;
      setStatus(`${voter.name} · 1–8 and 10 points awarded · 12 points next`);
    }else if(event.type==='jury-twelve'){
      const id=Object.keys(ballot).find(id=>ballot[id]===12),row=rows.get(id),tile=row.querySelector('.award-tile'),fill=row.querySelector('.award-fill');focusAward(id);tone('twelve');
      const chip=$('pointsTray').lastElementChild;
      if(document.documentElement.dataset.theme==='2017'&&!isMobile()){
        const start=chip.getBoundingClientRect(),end=row.querySelector('.flag-slot').getBoundingClientRect();
        chip.classList.add('used');
        const landing=await Promise.all([kyivFlight(12,start,end,clock,token),juryReaction(id,'2017',t,clock,token)]);
        if(landing.includes(false)||token!==runToken)return;
      }else if(!await clock.wait(t.flight)||token!==runToken)return;
      chip.classList.add('used');active.add(id);row.classList.add('twelve');row.style.zIndex='6';tile.textContent='12';tile.style.clipPath='inset(0)';fill.style.clipPath='inset(0)';fill.style.transform='scaleX(0)';
      if(!await clock.animate(fill,kyiv.fillFrames(),{duration:t.fill,easing:'linear'})||token!==runToken)return;
      if(!await clock.wait(t.twelveRead)||token!==runToken)return;
      // The red numeral rolls out under the returning flag. The complete
      // plate stays red during the count and subsequent rank change.
      const flag=row.querySelector('.flag-image'),slide={delay:t.flagDelay,duration:t.flagReturn,easing:t.easing};
      const count=await Promise.all([
        lisbonCount(id,12,clock,token,t.twelveCount),
        clock.animate(tile,[{transform:'translate3d(0,0,0)'},{transform:'translate3d(0,100%,0)'}],slide),
        clock.animate(flag,[{transform:'translate3d(0,-162.5%,0)'},{transform:'translate3d(0,0,0)'}],{...slide,commitStyles:false})
      ]);
      if(count.includes(false)||token!==runToken)return;juryCount++;
      if(!await clock.wait(t.twelveRankDelay)||token!==runToken)return;
      if(!await modernReorder(kyiv,clock,token,t.move))return;
      if(!await clock.wait(t.hold)||token!==runToken)return;
      if(!await retireJuryAwards(clock,token,t.retire,true))return;
      setStatus(`${voter.name} · 12 points to ${byId(id).name} · ${juryCount}/${contest.voters.length} juries`);
    }
  }

  function rotterdamCard(row,enabled=true) {
    let card=row.querySelector('.rotterdam-card');
    if(!enabled){if(card){for(const child of [...card.children])row.append(child);card.remove();}return row;}
    if(!card){card=document.createElement('div');card.className='rotterdam-card';for(const selector of ['.row-body','.flag-slot']){const child=row.querySelector(selector);if(child)card.append(child);}row.append(card);}
    const tile=row.querySelector('.award-tile');if(tile)card.querySelector('.row-body').append(tile);
    return card;
  }
  function prepareTurinWaves(){return Promise.all(['turinWaveTexture','turinEntryTexture'].map(id=>turin.prepareWave($(id))));}
  // All Turin keyframes have explicit replacement endpoints. Keep their
  // compositor handoff free of synchronous computed-style commits.
  function turinAnimate(clock,element,frames,options){return clock.animate(element,frames,{...options,commitStyles:false});}
  function turinWaveSize(row){const rect=row.getBoundingClientRect();return turin.waveSize(rect.width,rect.height,globalThis.devicePixelRatio);}
  function turinWave(row,id,bright=false,size=turinWaveSize(row)) {
    const window=document.createElement('span');window.className='turin-wave-window';window.dataset.bright=String(bright);window.setAttribute('aria-hidden','true');
    const wave=document.createElement('canvas');wave.className='turin-wave turin-wave-canvas';
    wave.width=size.width;wave.height=size.height;
    window.append(wave);row.append(window);
    return {window,wave,bright,ctx:wave.getContext('2d'),flag:row.querySelector('.flag-slot')||row.querySelector('.broadcast-small-flag'),tint:bright?null:liverpool.countryColours(id)};
  }
  function turinWaveTasks(parts,clock,duration,delay=0) {
    // An untouched canvas is already clear during its staggered delay.
    let last=-1;
    const tasks=[turinAnimate(clock,parts.wave,[{opacity:1},{opacity:1}],{duration,delay,easing:'linear',onFrame:ms=>{
      if(ms===last)return;last=ms;
      if(ms>0)turin.drawWave(parts.ctx,reduced?1:ms/duration,parts.wave.width,parts.wave.height,$(parts.bright?'turinWaveTexture':'turinEntryTexture'),parts.tint);
    }})];
    if(parts.flag)tasks.push(turinAnimate(clock,parts.flag,turin.flagLightFrames(parts.bright),{duration,delay,easing:'linear'}));
    return tasks;
  }
  async function turinEnter(row,id,clock,token,duration,delay=0,size) {
    const parts=turinWave(row,id,false,size);row.classList.add('turin-entering');row.style.clipPath='inset(0 100% 0 0)';row.style.opacity='1';
    const list=row.classList.contains('broadcast-small-row');
    const options={duration,delay,easing:'linear'};
    const ink=list?[turinAnimate(clock,row.querySelector('.broadcast-small-name'),turin.listNameFrames(),options)]
      :['.country-name','.score-total','.award-tile'].map(selector=>{
        const node=row.querySelector(selector);return node&&node.textContent?turinAnimate(clock,node,turin.entryInkFrames(selector==='.country-name'),options):true;
      });
    const results=await Promise.all([
      turinAnimate(clock,row,list?turin.listRowFrames():turin.entryFrames(),options),
      ...turinWaveTasks(parts,clock,duration,delay),...ink
    ]);
    parts.window.remove();if(results.includes(false)||token!==runToken)return false;
    row.style.clipPath='inset(0)';row.classList.remove('turin-entering');
    for(const selector of ['.country-name','.broadcast-small-name','.score-total','.broadcast-small-total']){const ink=row.querySelector(selector);if(ink)ink.style.opacity='1';}
    return true;
  }
  function prepareTurinCountry() {
    if(turinCountryMedia)return turinCountryMedia;
    document.fonts?.load('400 100px TurinSerif').catch(()=>{});
    const video=document.createElement('video');video.className='turin-country-video';video.src='backgrounds/turin-2022-country-linear.mp4';video.poster='backgrounds/turin-2022-country.jpg';video.muted=true;video.loop=false;video.playsInline=true;video.preload='auto';
    const canvas=document.createElement('canvas');canvas.className='turin-country-colour';canvas.setAttribute('aria-hidden','true');
    turinCountryMedia={video,renderer:window.ESCTurinCountry?.create(canvas)};return turinCountryMedia;
  }
  // Measure the actual type once per cue. All the Liverpool echoes then
  // retain a single width through zoom, pause and resize.
  function linkTypeSize(text,font,limit,width,tracking=0){
    const pen=document.createElement('canvas').getContext('2d');
    if(!pen?.measureText)return Math.min(limit,width/(.64*text.length));
    pen.font=font;
    const em=pen.measureText(text).width/100+tracking*text.length;
    return Math.min(limit,width/Math.max(.1,em));
  }
  async function turinCountry(voter,clock,token,handoff,openList){
    if(reduced||document.documentElement.dataset.theme!=='2022'){
      handoff();return openList(turin.timing.intro);
    }
    const t=turin.timing,frames=turin.countryFrames();
    const link=document.createElement('div');link.className='jury-link turin-country-link';link.setAttribute('aria-hidden','true');
    const stage=document.createElement('div');stage.className='turin-country-transition';
    const mesh=document.createElement('div');mesh.className='turin-country-mesh';
    const media=prepareTurinCountry(),video=media.video;
    // The loop is the Netherlands' own call. Leave its light channels intact.
    const renderer=voter.id==='nl'?null:media.renderer;
    const colours=liverpool.countryColours(voter.id);
    mesh.style.setProperty('--turin-west',colours.at(-1));
    mesh.style.setProperty('--turin-east',colours[0]);
    video.currentTime=0;mesh.append(video);
    if(renderer)mesh.append(renderer.canvas);
    const ring=document.createElement('div');ring.className='turin-country-ring';
    const disc=document.createElement('div');disc.className='turin-country-disc';disc.textContent=voter.name;
    const titleScale=linkTypeSize(voter.name,'400 100px TurinSerif,Georgia,serif',5.4,27.6)/100;
    // Compound territory names would otherwise shrink to 8 px on a phone.
    const multiline=titleScale<.026&&voter.name.includes(' ');
    if(multiline)disc.classList.add('turin-country-wrap');
    disc.style.fontSize='calc('+(multiline ? .031 : titleScale)+' * var(--wire-width,100cqw))';
    const echo=document.createElement('div');echo.className='turin-country-ring turin-country-echo';
    stage.append(mesh);link.append(stage,ring,echo,disc);$('broadcast').append(link);
    const bounds=mesh.getBoundingClientRect();
    renderer?.start(video,colours,bounds.width,bounds.height,window.devicePixelRatio||1);
    const grains=multiline?null:window.ESCTurinCountry?.titleGrains?.(disc,titleScale);
    syncTurinCountryMedia();setStatus(voter.name+' · Next national jury');
    const run=(node,keys,duration,delay=0)=>turinAnimate(clock,node,keys,{duration,delay,easing:'linear'});
    let list;
    async function open(){
      if(!await run(stage,frames.enter,t.stingIn)||token!==runToken)return false;
      if(!await clock.wait(t.stingRead)||token!==runToken)return false;
      handoff();
      list=openList(t.stingList);
      return run(stage,frames.open,t.stingOut);
    }
    try{
      const complete=await Promise.all([open(),run(mesh,frames.mesh,frames.duration),
        run(ring,frames.ring,frames.duration),run(echo,frames.echo,frames.duration),
        turinAnimate(clock,disc,grains?frames.clearTitle:frames.title,{duration:frames.duration,easing:'linear',onFrame:grains})]);
      // Dispose the media as the iris clears, while the incoming list
      // continues. Returning the promise runs finally before its settlement.
      return !complete.includes(false)&&token===runToken&&list;
    }finally{
      if(mesh.querySelector('.turin-country-video')){video.pause();renderer?.stop();}
      link.remove();
    }
  }
  async function expandTurin(clock,token) {
    if($('broadcast').dataset.broadcastView!=='compact')return true;
    if(isMobile()||document.documentElement.dataset.theme!=='2022'){clearBroadcastInset();return true;}
    // Measure every plate before attaching canvases or starting animations.
    // Interleaving reads and writes here forced one layout per country.
    const sizes=order.map(c=>turinWaveSize(rows.get(c.id)));
    const t=turin.timing;rows.forEach(row=>{row.style.opacity='0';});
    $('broadcast').dataset.broadcastView='expanding';syncBackdrop();
    const tasks=[turinAnimate(clock,$('turinHostWindow'),turin.hostFrames(),{duration:t.hostOut,easing:'linear'}),
      turinAnimate(clock,$('broadcastSmall'),[{opacity:1},{opacity:0}],{duration:t.hostOut,easing:'linear'})];
    order.forEach((c,i)=>tasks.push(turinEnter(rows.get(c.id),c.id,clock,token,t.boardIn,t.boardDelay+(i%track.geometry.rowsPerColumn)*t.boardStagger,sizes[i])));
    if((await Promise.all(tasks)).includes(false)||token!==runToken)return false;
    clearBroadcastInset();layout();syncBackdrop();return true;
  }
  async function turinReorder(clock,token,duration) {
    const next=ranked(),tasks=[];
    next.forEach((c,to)=>{const from=order.findIndex(old=>old.id===c.id);if(from!==to){const row=rows.get(c.id);row.style.zIndex=row.classList.contains('twelve')||row.classList.contains('public-active')?'14':to<from?'8':'4';tasks.push(turinAnimate(clock,row,turin.rankFrames(track,from,to,isMobile()),{duration,easing:'linear'}));}});
    if((await Promise.all(tasks)).includes(false)||token!==runToken)return false;
    order=next;layout();return true;
  }
  function turinReaction(country) {
    if(document.documentElement.dataset.theme!=='2022'||isMobile())return;
    panelFlag($('turinReaction'),country);
    $('broadcast').dataset.turinReaction='true';
  }
  async function turinAward(id,amount,kind,clock,token) {
    const t=turin.timing,row=rows.get(id),tile=row.querySelector('.award-tile');
    active.add(id);row.classList.add(kind);row.style.zIndex='8';row.style.clipPath='inset(0)';
    tile.textContent=String(amount);tile.dataset.pointDigits=String(String(amount).length);tile.style.clipPath='inset(0)';tile.style.opacity='0';
    const commit=async()=>{if(!await clock.wait(t.scoreDelay)||token!==runToken)return false;scores[id]+=amount;numberTo(id,scores[id]);return true;};
    if(document.documentElement.dataset.theme!=='2022'){
      const done=await commit();tile.style.opacity='1';return done;
    }
    row.classList.add('turin-awarding');const parts=turinWave(row,id,true);
    const done=await Promise.all([
      ...turinWaveTasks(parts,clock,t.twelve),
      turinAnimate(clock,tile,turin.badgeFrames(),{duration:t.badge,delay:t.badgeDelay,easing:'linear'}),commit()
    ]);
    parts.window.remove();row.classList.remove('turin-awarding');return !done.includes(false)&&token===runToken;
  }
  async function performTurin(event,token,clock) {
    const t=turin.timing,voter=contest.voters[event.index],ballot=contest.juryVotes[voter.id];
    if(token!==runToken)return;
    if(event.type==='jury-small'||event.type==='jury-board'){
      const awards=Object.entries(ballot).filter(([,p])=>p<12).sort((a,b)=>b[1]-a[1]);
      if(event.type==='jury-small'){
        phase='jury';
        const handoff=()=>{onAirJury=event.index;clearInset();clearAwards();updateProgress();setFeatured(voter,'Turin 2022 theme',(contest.format==='combined'?'NATIONAL VOTE':'NATIONAL JURY'));$('countryCaption').textContent=voter.name;buildBroadcastInset(ballot,'2022');};
        const openList=async delay=>{
          if(!await clock.wait(delay)||token!==runToken)return false;
          tone('small');
          const sizes=awards.map(([id])=>{const row=broadcastRows.get(id);return row?turinWaveSize(row):null;});
          const plate=turin.listScoreFrames();
          const results=await Promise.all(awards.map(async([id,p],i)=>{
            const row=broadcastRows.get(id);
            if(row){
              const done=await Promise.all([
                turinEnter(row,id,clock,token,t.listIn,i*t.listStagger,sizes[i]),
                turinAnimate(clock,row.querySelector('.turin-list-score'),plate,{duration:t.listSlide,delay:t.listScores,easing:'linear'})
              ]);
              if(done.includes(false)||token!==runToken)return false;
            }
            $('pointsTray').children[points.indexOf(p)].classList.add('used');return true;
          }));
          return !results.includes(false)&&token===runToken;
        };
        if(!await turinCountry(voter,clock,token,handoff,openList))return;
        if(!await clock.wait(t.listRead)||token!==runToken)return;
        if($('broadcast').dataset.broadcastView==='compact'){
          pendingBoard={type:'jury-board',index:event.index};setStatus(`${voter.name} · 1–8 and 10 points revealed · N to show the scoreboard`);return;
        }
      }
      for(const [id,p] of awards){const row=rows.get(id),tile=row.querySelector('.award-tile');scores[id]+=p;numberTo(id,scores[id]);active.add(id);row.classList.add('awarded');tile.textContent=p;tile.style.clipPath='inset(0)';}
      if(!await expandTurin(clock,token))return;
      if(!await clock.wait(t.read)||token!==runToken)return;
      if(!await turinReorder(clock,token,t.move))return;
      pendingBoard=null;setStatus(`${voter.name} · 1–8 and 10 points awarded · 12 points next`);
    }else if(event.type==='jury-twelve'){
      const id=Object.keys(ballot).find(id=>ballot[id]===12);focusAward(id);tone('twelve');turinReaction(byId(id));
      if(!await turinAward(id,12,'twelve',clock,token))return;
      $('pointsTray').lastElementChild.classList.add('used');juryCount++;
      if(!await clock.wait(t.twelveRead)||token!==runToken)return;
      if(!await turinReorder(clock,token,t.twelveMove))return;
      if(!await clock.wait(t.hold)||token!==runToken)return;
      if(!await retireJuryAwards(clock,token,t.retire,true))return;
      setStatus(`${voter.name} · 12 points to ${byId(id).name} · ${juryCount}/${contest.voters.length} juries`);
    }
  }
  async function performTurinPublic(event,token,clock) {
    const t=turin.publicTiming,id=event.id,amount=contest.televoteTotals[id],country=byId(id);
    if(token!==runToken)return;
    clearAwards();focusAward(id);setFeatured(country,country.song,'THE PUBLIC GIVES',amount);tone('public');
    if(!await clock.wait(t.read)||token!==runToken)return;
    if(!await turinAward(id,amount,'public-active',clock,token))return;
    revealed.add(id);publicCount++;
    if(!await clock.wait(t.awardRead)||token!==runToken)return;
    if(!await turinReorder(clock,token,t.move))return;
    if(!await clock.wait(t.hold)||token!==runToken)return;
    const row=rows.get(id),tile=row.querySelector('.award-tile');
    if(document.documentElement.dataset.theme==='2022'){
      const face=document.createElement('span');face.className='turin-public-face';face.setAttribute('aria-hidden','true');row.querySelector('.row-body').append(face);
      const done=await Promise.all([turinAnimate(clock,face,[{opacity:0},{opacity:1}],{duration:t.retire,easing:'linear'}),turinAnimate(clock,tile,[{opacity:1},{opacity:0}],{duration:t.retire,easing:'linear'})]);
      if(done.includes(false)||token!==runToken){face.remove();return;}
    }
    clearRowAward(id);setStatus(`${country.name} · ${amount} public points · ${scores[id]} total`);
  }

  // Every effect has an explicit endpoint. Apply it before dropping the
  // animation, without synchronous native style snapshots during settlement.
  function baselAnimate(clock,element,frames,options={}) {
    return clock.animate(element,frames,{easing:basel.timing.easing,...options,commitStyles:false});
  }
  function baselSurface(parent,options){
    const canvas=document.createElement('canvas');canvas.className='basel-surface';canvas.setAttribute('aria-hidden','true');parent.append(canvas);
    const paint=basel.createSurface(canvas,options);paint(0);return {canvas,paint};
  }
  async function baselEnter(row,clock,token,delay=0,compact=false) {
    if(!row)return true;
    const flagBox=row.querySelector(compact?'.broadcast-small-flag':'.flag-slot');
    const body=compact?row:row.querySelector('.row-body');
    const name=row.querySelector(compact?'.broadcast-small-name':'.country-name');
    const cap=row.querySelector(compact?'.broadcast-small-badge':'.score-total');
    const tile=compact?null:row.querySelector('.award-tile');
    const duration=compact?basel.timing.listIn:basel.timing.boardIn;
    row.style.opacity='0';
    if(!await clock.wait(delay)||token!==runToken)return false;
    row.classList.add('basel-entering');row.style.opacity='1';
    const surface=baselSurface(body,{width:compact?314:376,points:true,awarded:!compact&&row.classList.contains('awarded'),colour:basel.palette.purple});
    const tasks=[
      baselAnimate(clock,surface.canvas,[{opacity:1},{opacity:1}],{duration,easing:'linear',onFrame:ms=>surface.paint(reduced?1:ms/duration)}),
      baselAnimate(clock,name,basel.entryFrames(),{duration,easing:'linear'}),
      baselAnimate(clock,flagBox,basel.heartFrames(),{duration,easing:'linear'}),
      baselAnimate(clock,cap,[{opacity:0,offset:0},{opacity:0,offset:.76},{opacity:1,offset:.94},{opacity:1,offset:1}],{duration,easing:'linear'})
    ];
    if(tile)tasks.push(baselAnimate(clock,tile,[{opacity:0,offset:0},{opacity:0,offset:.65},{opacity:1,offset:.82},{opacity:1,offset:1}],{duration,easing:'linear'}));
    if((await Promise.all(tasks)).includes(false)||token!==runToken)return false;
    row.classList.remove('basel-entering');surface.canvas.remove();row.style.opacity='';flagBox.style.clipPath='';flagBox.style.transform='';return true;
  }
  async function expandBasel(clock,token) {
    if($('broadcast').dataset.broadcastView!=='compact')return true;
    if(isMobile()||document.documentElement.dataset.theme!=='2025'){clearBroadcastInset();return true;}
    const t=basel.timing;rows.forEach(row=>row.style.opacity='0');
    $('scoreboard').setAttribute('aria-hidden','false');$('scoreboard').inert=false;
    $('broadcast').dataset.broadcastView='expanding';
    const tasks=[baselAnimate(clock,$('broadcastInset'),[{opacity:1},{opacity:0}],{duration:320,easing:'linear'})];
    order.forEach((c,i)=>tasks.push(baselEnter(rows.get(c.id),clock,token,160+(i%track.geometry.rowsPerColumn)*t.boardStagger+Math.floor(i/track.geometry.rowsPerColumn)*t.boardColumn)));
    if((await Promise.all(tasks)).includes(false)||token!==runToken)return false;
    clearBroadcastInset();syncBackdrop();return true;
  }
  async function baselReorder(clock,token,featured,duration,batch=false) {
    const previous=order,next=ranked(),promoted=new Set(),mobile=isMobile();
    const departures=batch?basel.batchDepartures(track,previous.map(c=>c.id),next.map(c=>c.id),featured,mobile):null;
    const moves=next.map((c,to)=>{
      const from=previous.findIndex(old=>old.id===c.id);
      if(from===to)return true;
      if(to<from&&featured.has(c.id))promoted.add(c.id);
      return baselAnimate(clock,rows.get(c.id),basel.rankFrames(track,from,to,mobile,featured.has(c.id),batch,departures?.get(c.id),duration),{duration,easing:'linear'});
    });
    if((await Promise.all(moves)).includes(false)||token!==runToken)return false;
    order=next;layout();syncBaselRanks(promoted);return true;
  }

  function malmo24Animate(clock,el,frames,options){return clock.animate(el,frames,{...options,commitStyles:false});}
  function malmo24Visible(){return document.documentElement.dataset.theme==='2024';}
  function clearMalmo24(){
    $('malmo2024Curtain').replaceChildren();$('broadcast').dataset.malmo24Reaction='false';
    rows.forEach(row=>{row.querySelectorAll('.malmo24-twelve,.malmo24-entry-light').forEach(el=>el.remove());});
  }
  async function malmo24Curtain(clock,token,underCover){
    const reveal=()=>{$('broadcast').querySelector('.jury-link.late-malmo')?.remove();underCover();};
    if(!malmo24Visible()||isMobile()||reduced){reveal();return true;}
    const curtain=$('malmo2024Curtain');curtain.replaceChildren();
    const band=document.createElement('div');band.className='malmo24-curtain-band';
    // The broadcast changes colour inside standing columns. Layered gradients
    // keep the wave on the compositor and avoid a hard, travelling panel edge.
    const panes=[],surfaces=[];
    for(const [index,colours] of malmo24.curtainCover.entries()){
      const pane=document.createElement('i');pane.style.left=`${index*100/14}%`;
      const paint=colours=>`linear-gradient(180deg,${colours[0]},${colours[1]} 50%,${colours[2]})`;
      pane.style.background=paint(colours);
      const layers=[malmo24.curtainColours,malmo24.curtainClear,malmo24.curtainTail].map(palette=>{
        const layer=document.createElement('b');layer.style.background=paint(palette[index]);pane.append(layer);return layer;
      });
      panes.push(pane);surfaces.push(layers);band.append(pane);
    }
    curtain.append(band);
    const cover=await Promise.all(panes.flatMap((pane,index)=>[
      malmo24Animate(clock,pane,malmo24.curtainPaneFrames(index),{duration:malmo24.timing.cover,easing:'linear'}),
      malmo24Animate(clock,surfaces[index][0],malmo24.curtainColourFrames(1),{duration:malmo24.timing.cover,easing:'linear'})
    ]));
    if(cover.includes(false)||token!==runToken)return false;
    reveal();
    const clear=await Promise.all(panes.flatMap((pane,index)=>[
      malmo24Animate(clock,pane,malmo24.curtainPaneFrames(index,true),{duration:malmo24.timing.clear,easing:'linear'}),
      ...surfaces[index].slice(1).map((layer,i)=>malmo24Animate(clock,layer,malmo24.curtainColourFrames(i+2),{duration:malmo24.timing.clear,easing:'linear'}))
    ]));
    if(clear.includes(false)||token!==runToken)return false;
    curtain.replaceChildren();return true;
  }
  async function malmo24Entry(row,clock,token,delay){
    const face=document.createElement('span');face.className='malmo24-entry-light';face.setAttribute('aria-hidden','true');
    const light=document.createElement('i');face.append(light);row.append(face);
    const duration=malmo24.timing.entry;
    const done=await Promise.all([
      malmo24Animate(clock,row,malmo24.entryFrames(),{duration,delay,easing:'linear'}),
      malmo24Animate(clock,light,malmo24.entryLightFrames(),{duration,delay,easing:'linear'})
    ]);
    face.remove();return !done.includes(false)&&token===runToken;
  }
  function malmo24EnterBoard(clock,token){
    if(!malmo24Visible())return Promise.resolve(true);
    if(!isMobile()&&!reduced)rows.forEach(row=>{row.style.opacity='0';});
    return Promise.all(order.map((c,i)=>malmo24Entry(rows.get(c.id),clock,token,malmo24.entryDelay(i,track.geometry.rowsPerColumn)))).then(results=>!results.includes(false));
  }
  function malmo24Mark(id,amount,kind){
    const row=rows.get(id),tile=row.querySelector('.award-tile');active.add(id);row.classList.add(kind);
    tile.textContent=amount;tile.dataset.pointDigits=String(String(amount).length);tile.style.opacity='1';tile.style.clipPath='inset(0)';
    return row;
  }
  async function malmo24Reorder(clock,token,promoted,{batch=false,destination=null}={}){
    const next=ranked(),geometry=track,mobile=isMobile();
    const plan=malmo24.rankPlan(order.map(c=>c.id),next.map(c=>c.id),promoted,{batch,rows:geometry.geometry.rowsPerColumn,mobile,stationary:batch||!!destination});
    const moves=plan.cues.map(cue=>{
      const row=rows.get(cue.id);row.style.zIndex=cue.kind==='award'?'5':'2';
      return malmo24Animate(clock,row,malmo24.reorderFrames(geometry.transformAt(cue.from,mobile),geometry.transformAt(cue.to,mobile),cue,plan.duration),{duration:plan.duration,easing:'linear'});
    });
    if(destination){
      const arrival=plan.cues.find(cue=>cue.id===destination);
      moves.push(malmo24Twelve(rows.get(destination),clock,token,malmo24.timing.destination,true,arrival.start));
    }
    if((await Promise.all(moves)).includes(false)||token!==runToken)return false;
    order=next;layout();return true;
  }
  async function malmo24Twelve(row,clock,token,duration,destination=false,delay=0){
    if(!malmo24Visible())return clock.wait(reduced?1:duration);
    const face=document.createElement('span');face.className='malmo24-twelve';face.setAttribute('aria-hidden','true');
    face.dataset.arrival=String(destination);
    const light=document.createElement('i');light.className='malmo24-twelve-light';face.append(light);row.append(face);
    const tasks=[malmo24Animate(clock,light,malmo24.twelveFrames(),{duration,delay,easing:'linear'})];
    if(!destination){
      const label=document.createElement('span');label.textContent='12 POINTS';face.append(label);
      tasks.push(malmo24Animate(clock,label,malmo24.twelveLabelFrames(),{duration,delay,easing:'linear'}));
      tasks.push(malmo24Animate(clock,row.querySelector('.award-tile'),[{opacity:0,offset:0},{opacity:0,offset:.72},{opacity:1,offset:.94},{opacity:1,offset:1}],{duration,delay,easing:'linear'}));
    }
    const done=await Promise.all(tasks);
    face.remove();return !done.includes(false)&&token===runToken;
  }
  async function malmo24Count(id,amount,clock,token,duration){
    const before=scores[id];scores[id]+=amount;
    if(!await malmo24Animate(clock,rows.get(id).querySelector('.score-total'),[{opacity:1},{opacity:1}],{duration,easing:'linear',onFrame:ms=>numberTo(id,before+Math.round(amount*malmo24.countProgress(reduced?1:ms/duration,phase==='public')))})||token!==runToken)return false;
    numberTo(id,scores[id]);return true;
  }
  async function malmo24Retire(clock,token,duration){
    const ids=[...active];const done=await Promise.all(ids.flatMap(id=>{
      const row=rows.get(id),fill=row.querySelector('.award-fill');
      const publicVote=phase==='public'&&revealed.has(id);
      if(publicVote)fill.style.clipPath='inset(0)';
      return [
        malmo24Animate(clock,row.querySelector('.award-tile'),[{opacity:1},{opacity:0}],{duration,easing:'linear'}),
        malmo24Animate(clock,fill,publicVote?[{opacity:0},{opacity:1}]:[{opacity:1},{opacity:0}],{duration,easing:'linear'})
      ];
    }));
    if(done.includes(false)||token!==runToken)return false;
    ids.forEach(clearRowAward);return true;
  }
  async function performMalmo24(event,token,clock){
    const t=malmo24.timing,voter=contest.voters[event.index],ballot=contest.juryVotes[voter.id];
    if(event.type==='jury-small'){
      const awards=Object.entries(ballot).filter(([,p])=>p<12);phase='jury';clearAwards();
      const prepare=()=>{
        clearInset();onAirJury=event.index;setFeatured(voter,'Malmö 2024 theme',contest.format==='combined'?'NATIONAL VOTE':'NATIONAL JURY');$('countryCaption').textContent=voter.name;updateProgress();
        for(const [id,p] of awards){malmo24Mark(id,p,'awarded');scores[id]+=p;numberTo(id,scores[id]);$('pointsTray').children[points.indexOf(p)].classList.add('used');}
      };
      // Cover the old jury before replacing its live ballot. The clearing panes
      // and complete-board entrance share one cancellable voting clock.
      const curtain=$('malmo2024Curtain');let boardTask=Promise.resolve(true);
      if(!await malmo24Curtain(clock,token,()=>{
        // clearInset must not destroy the curtain currently covering the board.
        const panes=[...curtain.children];prepare();curtain.append(...panes);
        boardTask=malmo24EnterBoard(clock,token);
      })||token!==runToken)return;
      if(!await boardTask||token!==runToken)return;tone('small');
      if(!await clock.wait(t.read)||token!==runToken)return;
      if(!await malmo24Reorder(clock,token,new Set(active),{batch:true}))return;
      if(!await clock.wait(t.settle)||token!==runToken)return;
      setStatus(`${voter.name} · 1–8 and 10 points awarded · 12 points next`);
    }else if(event.type==='jury-twelve'){
      const id=Object.keys(ballot).find(id=>ballot[id]===12),country=byId(id);focusAward(id);tone('twelve');
      setFeatured(country,country.song,'12 POINTS',12);$('broadcast').dataset.malmo24Reaction='true';syncBackdrop();
      const row=malmo24Mark(id,12,'twelve');
      if(!await malmo24Twelve(row,clock,token,t.twelve))return;
      if(!await malmo24Count(id,12,clock,token,t.count))return;
      juryCount++;$('pointsTray').lastElementChild.classList.add('used');
      if(!await clock.wait(t.awardRead)||token!==runToken)return;
      if(!await malmo24Reorder(clock,token,new Set([id]),{destination:id}))return;
      focusAward(id);
      if(!await clock.wait(t.hold)||token!==runToken)return;
      if(!await malmo24Retire(clock,token,t.retire))return;
      setStatus(`${voter.name} · 12 points to ${country.name} · ${juryCount}/${contest.voters.length} juries`);
    }
  }
  async function performMalmo24Public(event,token,clock){
    if(event.type==='public-start'){
      let boardTask=Promise.resolve(true);
      if(!await malmo24Curtain(clock,token,()=>{phase='public';clearAwards();showJuryLeader();$('pointsTray').style.visibility='hidden';setStatus(contest.publicOrderRule==='jury-ascending'?'Public vote · Revealing in reverse jury order':'Public vote · Revealing the lowest public total first');boardTask=malmo24EnterBoard(clock,token);})||token!==runToken)return;
      await boardTask;return;
    }
    const t=malmo24.publicTiming,id=event.id,amount=contest.televoteTotals[id],country=byId(id);
    $('broadcast').dataset.malmo24PublicOrdinal=String(publicCount+1);
    clearAwards();setFeatured(country,country.song,'PUBLIC VOTE',amount);$('countryCaption').textContent=country.name;updateProgress();focusAward(id);
    if(!await clock.wait(t.read)||token!==runToken)return;
    const row=malmo24Mark(id,amount,'public-active'),tile=row.querySelector('.award-tile');tone('public');
    if(!await malmo24Animate(clock,tile,[{opacity:0},{opacity:1}],{duration:t.badge,easing:'linear'})||token!==runToken)return;
    if(!await malmo24Count(id,amount,clock,token,t.count))return;
    publicCount++;revealed.add(id);
    if(!await clock.wait(t.awardRead)||token!==runToken)return;
    if(!await malmo24Reorder(clock,token,new Set([id])))return;
    focusAward(id);if(!await clock.wait(t.hold)||token!==runToken)return;
    if(!await malmo24Retire(clock,token,t.retire))return;
    setStatus(`${country.name} · ${amount} public points · ${scores[id]} total`);
  }

  function baselMark(id,amount,kind) {
    const row=rows.get(id),tile=row.querySelector('.award-tile');
    active.add(id);row.classList.add(kind);tile.replaceChildren();tile.dataset.pointDigits=String(String(amount).length);
    tile.style.clipPath='inset(0)';tile.style.opacity='1';tile.textContent=amount;
    if(kind==='twelve'){row.querySelector('.country-name').style.color='#fff';row.querySelector('.award-fill').style.backgroundColor='transparent';}
    row.querySelector('.award-fill').style.clipPath=kind==='twelve'?'inset(0 100% 0 0)':'inset(0)';
    return row;
  }
  async function baselAward(id,amount,kind,clock,token) {
    const row=baselMark(id,amount,kind),twelve=kind==='twelve',duration=twelve?basel.timing.award:basel.publicTiming.badge;
    if(!await baselAnimate(clock,row.querySelector('.award-tile'),basel.badgeFrames(),{duration})||token!==runToken)return false;
    if(twelve&&(!await clock.wait(basel.timing.awardHold)||token!==runToken))return false;
    const before=scores[id],after=before+amount;scores[id]=after;
    const total=row.querySelector('.score-total'),count=twelve?basel.timing.count:basel.publicTiming.count;
    if(!await baselAnimate(clock,total,[{opacity:1},{opacity:1}],{duration:count,easing:'linear',onFrame:ms=>numberTo(id,before+Math.round(amount*basel.countProgress(reduced?1:ms/count)))})||token!==runToken)return false;
    numberTo(id,after);return true;
  }
  async function baselTwelveWash(id,clock,token){
    const t=basel.timing,row=rows.get(id),fill=row.querySelector('.award-fill'),name=row.querySelector('.country-name'),tile=row.querySelector('.award-tile');
    row.classList.add('basel-twelve-washing');fill.style.clipPath='inset(0)';fill.style.backgroundColor='transparent';
    const surface=baselSurface(fill,{width:316,reverse:true});
    const wash=async()=>{
      const done=await Promise.all([
        baselAnimate(clock,surface.canvas,[{opacity:1},{opacity:1}],{duration:t.wash,easing:'linear',onFrame:ms=>surface.paint(reduced?1:ms/t.wash)}),
        baselAnimate(clock,name,[{opacity:1,color:'#fff',fontWeight:575,offset:0},{opacity:0,color:'#fff',fontWeight:575,offset:.24},{opacity:0,color:basel.palette.purple,fontWeight:400,offset:.66},{opacity:1,color:basel.palette.purple,fontWeight:400,offset:.94},{opacity:1,color:basel.palette.purple,fontWeight:400,offset:1}],{duration:t.wash,easing:'linear'})
      ]);
      if(done.includes(false)||token!==runToken)return false;
      fill.style.backgroundColor=basel.palette.cyan;surface.canvas.remove();return true;
    };
    const heart=async()=>{
      if(!await clock.wait(t.heartDelay)||token!==runToken)return false;
      const number=document.createElement('span');number.className='basel-twelve-number';number.textContent='12';
      const shape=document.createElement('img');shape.className='basel-heart-badge';shape.src='backgrounds/basel-2025-heart.svg';shape.alt='';tile.replaceChildren(shape,number);
      const done=await Promise.all([
        baselAnimate(clock,shape,basel.twelveHeartFrames(),{duration:t.heart,easing:'linear'}),
        baselAnimate(clock,number,basel.twelveNumberFrames(),{duration:t.heart,easing:'linear'})
      ]);
      if(done.includes(false)||token!==runToken)return false;
      tile.style.backgroundColor=basel.palette.pink;tile.style.color='#fff';tile.textContent='12';return true;
    };
    const done=await Promise.all([wash(),heart()]);
    row.classList.remove('basel-twelve-washing');return !done.includes(false)&&token===runToken;
  }
  function prepareBaselJury(voter,ballot){
    phase='jury';clearAwards();setFeatured(voter,'Basel 2025 theme',contest.format==='combined'?'NATIONAL VOTE':'NATIONAL JURY');
    $('countryCaption').textContent=voter.name;buildBroadcastInset(ballot,'2025');
  }
  async function performBasel(event,token,clock,prepared=false) {
    const t=basel.timing,voter=contest.voters[event.index],ballot=contest.juryVotes[voter.id];
    if(event.type==='jury-small'||event.type==='jury-board'){
      const awards=Object.entries(ballot).filter(([,p])=>p<12).sort((a,b)=>a[1]-b[1]);
      if(event.type==='jury-small'){
        if(!prepared)prepareBaselJury(voter,ballot);
        if(!await clock.wait(t.intro)||token!==runToken)return;tone('small');
        if((await Promise.all(awards.map(async([id,p],i)=>{
          if(!await baselEnter(broadcastRows.get(id),clock,token,i*t.listStagger,true))return false;
          $('pointsTray').children[points.indexOf(p)].classList.add('used');return true;
        }))).includes(false)||token!==runToken)return;
        if(!await clock.wait(t.listRead)||token!==runToken)return;
        if($('broadcast').dataset.broadcastView==='compact'){
          pendingBoard={type:'jury-board',index:event.index};setStatus(`${voter.name} · 1–8 and 10 points revealed · N to show the scoreboard`);return;
        }
      }
      for(const [id,p] of awards){baselMark(id,p,'awarded');scores[id]+=p;numberTo(id,scores[id]);}
      if(!await expandBasel(clock,token))return;
      if(!await clock.wait(t.read)||token!==runToken)return;
      // Keep the pre-ballot order until twelve: all ten recipients re-rank together.
      pendingBoard=null;setStatus(`${voter.name} · 1–8 and 10 points awarded · 12 points next`);
    }else if(event.type==='jury-twelve'){
      const id=Object.keys(ballot).find(id=>ballot[id]===12),country=byId(id);focusAward(id);tone('twelve');
      setFeatured(country,country.song,'12 POINTS',12);$('countryCaption').textContent=country.name;
      const card=$('baselAwardCard');card.replaceChildren();const title=document.createElement('strong');title.textContent='12 points';const from=document.createElement('span');from.textContent=`from ${voter.name}`;card.append(title,from);
      const revealCard=baselAnimate(clock,card,[{opacity:0,transform:'translateY(12%)'},{opacity:1,transform:'translateY(0)'}],{duration:400});
      if((await Promise.all([revealCard,baselAward(id,12,'twelve',clock,token)])).includes(false)||token!==runToken)return;
      card.style.opacity='1';$('pointsTray').lastElementChild.classList.add('used');juryCount++;
      if(!await baselReorder(clock,token,new Set(active),t.move+t.awardRead,true))return;
      focusAward(id);if(!await baselTwelveWash(id,clock,token))return;
      if(!await clock.wait(t.hold)||token!==runToken)return;
      // Keep the dark country ink on an opaque turquoise face until the fade
      // finishes; clearing classes only after it would flash white on cyan.
      const row=rows.get(id),fill=row.querySelector('.award-fill');
      const done=await Promise.all([
        baselAnimate(clock,row.querySelector('.country-name'),[{color:basel.palette.purple,fontWeight:400},{color:'#fff',fontWeight:575}],{duration:t.retire,easing:'linear'}),
        baselAnimate(clock,fill,[{backgroundColor:basel.palette.cyan},{backgroundColor:basel.palette.purple}],{duration:t.retire,easing:'linear'}),
        baselAnimate(clock,card,[{opacity:1},{opacity:0}],{duration:t.retire,easing:'linear'}),
        ...[...active].map(key=>baselAnimate(clock,rows.get(key).querySelector('.award-tile'),[{opacity:1},{opacity:0}],{duration:t.retire,easing:'linear'}))
      ]);
      if(done.includes(false)||token!==runToken)return;
      fill.style.backgroundColor='';[...active].forEach(clearRowAward);card.style.opacity='0';syncBaselRanks();
      setStatus(`${voter.name} · 12 points to ${country.name} · ${juryCount}/${contest.voters.length} juries`);
    }
  }
  async function performBaselPublic(event,token,clock) {
    const t=basel.publicTiming,id=event.id,amount=contest.televoteTotals[id],country=byId(id);
    $('broadcast').dataset.baselPublicOrdinal=String(publicCount+1);
    clearAwards();focusAward(id);setFeatured(country,country.song,'THE PUBLIC GIVES',amount);$('countryCaption').textContent=country.name;updateProgress();tone('public');
    if(!await clock.wait(t.read)||token!==runToken)return;
    if(!await baselAward(id,amount,'public-active',clock,token))return;
    revealed.add(id);publicCount++;
    if(!await clock.wait(t.awardRead)||token!==runToken)return;
    if(!await baselReorder(clock,token,new Set([id]),t.move))return;
    focusAward(id);if(!await clock.wait(t.hold)||token!==runToken)return;
    const row=rows.get(id),body=row.querySelector('.row-body'),tile=row.querySelector('.award-tile');
    if((await Promise.all([
      baselAnimate(clock,body,[{backgroundColor:basel.palette.purple},{backgroundColor:basel.palette.pink}],{duration:t.resolve,easing:'linear'}),
      baselAnimate(clock,tile,[{opacity:1},{opacity:0}],{duration:t.resolve,easing:'linear'})
    ])).includes(false)||token!==runToken)return;
    clearRowAward(id);syncBaselRanks();setStatus(`${country.name} · ${amount} public points · ${scores[id]} total`);
  }

  function rotterdamAnimate(clock,element,frames,options){return clock.animate(element,frames,{...options,commitStyles:false});}
  async function rotterdamEnter(element,clock,token,delay=0,full=false) {
    const card=element.querySelector(full?'.rotterdam-card':'.rotterdam-list-card');
    if(!card)return true; // A mid-cue theme change can unwrap the full-board face.
    const tile=element.querySelector(full?'.award-tile':'.broadcast-small-badge');
    const total=element.querySelector(full?'.score-total':'.broadcast-small-total');
    const options={duration:full?rotterdam.timing.boardIn:rotterdam.timing.listIn,delay,easing:'linear'};
    card.style.transform=rotterdam.entryFaceFrames()[0].transform;total.style.opacity='0';
    const tasks=[rotterdamAnimate(clock,element,rotterdam.barFrames(),options),
      rotterdamAnimate(clock,card,rotterdam.entryFaceFrames(),options),
      rotterdamAnimate(clock,total,rotterdam.entryTotalFrames(),options)];
    if(!full||active.has(element.dataset.country)){
      tile.style.transform=rotterdam.entryBadgeFrames()[0].transform;
      tasks.push(rotterdamAnimate(clock,tile,rotterdam.entryBadgeFrames(),options));
    }
    return (await Promise.all(tasks)).every(Boolean)&&token===runToken;
  }
  async function expandRotterdam(clock,token) {
    if($('broadcast').dataset.broadcastView!=='compact')return true;
    if(isMobile()||document.documentElement.dataset.theme!=='2021'){clearBroadcastInset();return true;}
    const t=rotterdam.timing;rows.forEach(row=>{row.style.opacity='0';});
    $('broadcast').dataset.broadcastView='expanding';syncBackdrop();
    const transitions=[$('rotterdamHostWindow'),$('broadcastSmall')].map(el=>rotterdamAnimate(clock,el,[{clipPath:'inset(0)'},{clipPath:'inset(100% 0 0 0)'}],{duration:t.hostOut,easing:'linear'}));
    order.forEach((c,i)=>transitions.push(rotterdamEnter(rows.get(c.id),clock,token,t.boardDelay+(i%track.geometry.rowsPerColumn)*t.boardStagger,true)));
    if((await Promise.all(transitions)).includes(false)||token!==runToken)return false;
    $('rotterdamHostWindow').style.clipPath='';$('broadcastSmall').style.clipPath='';
    rows.forEach(row=>{row.style.clipPath='none';});
    clearBroadcastInset();layout();syncBackdrop();return true;
  }
  function clearRotterdamReaction() {
    $('broadcast').dataset.rotterdamReaction='false';
    $('rotterdamReaction').replaceChildren();$('rotterdamReaction').style.clipPath='';
    $('onAir').style.clipPath='';
  }
  function rotterdamReaction(country,clock) {
    if(document.documentElement.dataset.theme!=='2021')return Promise.resolve(true);
    const container=$('rotterdamReaction');
    panelFlag(container,country);
    // Keep the jury caption underneath the incoming wipe. It still names the
    // spokesperson until covered; the mobile/public view labels its recipient.
    if(phase==='public'||isMobile())$('countryCaption').textContent=country.name;
    container.style.clipPath='';
    $('broadcast').dataset.rotterdamReaction='true';
    if(!clock||isMobile())return Promise.resolve(true);
    if(phase==='public')return rotterdamAnimate(clock,$('onAir'),[{clipPath:'inset(100% 0 0 0)'},{clipPath:'inset(0)'}],{duration:rotterdam.publicTiming.reactionIn,easing:'cubic-bezier(.22,.65,.25,1)'});
    return rotterdamAnimate(clock,container,[{clipPath:'inset(0 0 0 100%)'},{clipPath:'inset(0)'}],{duration:560,easing:'cubic-bezier(.22,.65,.25,1)'});
  }
  async function rotterdamFold(clock,token,close=false) {
    const el=$('rotterdamUpperFold');
    if(reduced||isMobile()||document.documentElement.dataset.theme!=='2021'){el.style.transform='';return true;}
    if(close&&!el.style.transform)return true;
    const done=await rotterdamAnimate(clock,el,rotterdam.backdropFoldFrames(close),{duration:rotterdam.backdropTiming.fold,easing:'linear'});
    if(!done||token!==runToken)return false;
    if(close)el.style.transform='';return true;
  }
  async function rotterdamBackdrop(id,clock,token) {
    if(document.documentElement.dataset.theme!=='2021'||reduced||isMobile())return true;
    const host=$('rotterdamAwardBackdrop'),palette=liverpool.countryColours(id),t=rotterdam.backdropTiming;
    host.replaceChildren();host.dataset.country=id;
    const facets=['left','centre','right','pink'].map((part,i)=>{
      const el=document.createElement('span');el.className='rotterdam-backdrop-facet';el.dataset.part=part;
      el.style.setProperty('--rt-band-colour',i===3?'#eb75df':palette[i%palette.length]);
      el.style.clipPath=rotterdam.backdropClip(part);host.append(el);return el;
    });
    const pulse=async(facet,delay)=>{
      if(delay&&(!await clock.wait(delay)||token!==runToken))return false;
      const bands=[false,true].map(edge=>{
        const el=document.createElement('span');el.className=`rotterdam-backdrop-band${edge?' rotterdam-backdrop-edge':''}`;
        facet.append(el);return el;
      });
      const results=await Promise.all(bands.map((el,i)=>rotterdamAnimate(clock,el,rotterdam.backdropFrames(facet.dataset.part,!!i),{duration:t.duration,easing:'linear'})));
      if(results.includes(false)||token!==runToken)return false;
      bands.forEach(el=>el.remove());return true;
    };
    const results=await Promise.all([rotterdamFold(clock,token),...facets.flatMap(el=>[pulse(el,0),pulse(el,t.repeat[el.dataset.part])])]);
    if(results.includes(false)||token!==runToken)return false;
    facets.forEach(el=>el.remove());return true;
  }
  async function rotterdamLift(id,amount,kind,clock,token) {
    if(document.documentElement.dataset.theme!=='2021'){
      if(!await clock.wait(rotterdam.timing.lift)||token!==runToken)return false;
      const row=rows.get(id),tile=row.querySelector('.award-tile');active.add(id);row.classList.add(kind);tile.textContent=amount;tile.style.clipPath='inset(0)';scores[id]+=amount;numberTo(id,scores[id]);return true;
    }
    const row=rows.get(id),card=rotterdamCard(row),tile=row.querySelector('.award-tile');
    row.style.clipPath='none'; // Entry masks must not clip the raised face or its depth panels.
    const palette=liverpool.flagColours(id),depth=document.createElement('div');depth.className='rotterdam-depth';depth.setAttribute('aria-hidden','true');
    depth.style.setProperty('--rt-country-a',palette[0]);
    for(const side of ['bottom','right']){const panel=document.createElement('span');panel.className=`rotterdam-depth-${side}`;depth.append(panel);}row.append(depth);
    active.add(id);row.classList.add(kind);row.style.zIndex='8';
    tile.replaceChildren();const ink=document.createElement('span');ink.className='rotterdam-badge-ink';ink.textContent=amount;tile.append(ink);
    tile.dataset.pointDigits=String(String(amount).length);tile.style.clipPath='inset(0)';
    const t=rotterdam.timing,total=row.querySelector('.score-total');
    const resolve=async()=>{
      if(!await rotterdamAnimate(clock,total,rotterdam.totalOutFrames(),{duration:t.scoreSwap,easing:'linear'})||token!==runToken)return false;
      scores[id]+=amount;numberTo(id,scores[id]);
      return rotterdamAnimate(clock,total,[{opacity:1,transform:'translateY(80%)'},{opacity:1,transform:'translateY(0)'}],{duration:t.lift-t.scoreSwap,easing:'cubic-bezier(.2,.6,.3,1)'});
    };
    const results=await Promise.all([
      rotterdamAnimate(clock,card,rotterdam.liftFrames(isMobile()),{duration:t.lift,easing:'linear'}),
      ...['bottom','right'].map(side=>rotterdamAnimate(clock,depth.querySelector(`.rotterdam-depth-${side}`),rotterdam.depthFrames(false,side),{duration:t.lift,easing:'linear'})),
      rotterdamAnimate(clock,tile,rotterdam.badgeFrames(),{duration:t.lift,easing:'linear'}),
      rotterdamAnimate(clock,ink,rotterdam.badgeInkFrames(),{duration:t.lift,easing:'linear'}),resolve()
    ]);
    return !results.includes(false)&&token===runToken;
  }

  async function rotterdamSettle(id,clock,token) {
    const row=rows.get(id),card=row.querySelector('.rotterdam-card'),depth=row.querySelector('.rotterdam-depth'),t=rotterdam.timing;
    if(!card)return true;
    const tasks=[rotterdamAnimate(clock,card,rotterdam.settleFrames(isMobile()),{duration:t.settle,easing:'linear'})];
    if(depth)for(const side of ['bottom','right'])tasks.push(rotterdamAnimate(clock,depth.querySelector(`.rotterdam-depth-${side}`),rotterdam.depthFrames(true,side),{duration:t.settle,easing:'linear'}));
    const done=(await Promise.all(tasks)).every(Boolean);if(!done||token!==runToken)return false;
    if(depth)depth.remove();return true;
  }
  async function rotterdamReorder(clock,token,duration){
    const next=ranked(),moves=[];
    next.forEach((c,to)=>{const from=order.findIndex(old=>old.id===c.id);if(from!==to)moves.push(rotterdamAnimate(clock,rows.get(c.id),rotterdam.rowFrames(track,from,to,isMobile()),{duration,easing:'linear'}));});
    if((await Promise.all(moves)).includes(false)||token!==runToken)return false;
    order=next;layout();return true;
  }
  function rotterdamArrival(clock) {
    const tracks=rotterdam.arrival,caption=$('countryCaption'),tray=$('pointsTray');
    const name=document.createElement('span'),twelve=tray.lastElementChild;
    name.textContent=caption.textContent;caption.replaceChildren(name);
    const value=document.createElement('span');
    value.textContent=twelve.textContent;twelve.replaceChildren(value);
    const animate=(node,track)=>rotterdamAnimate(clock,node,track.frames,{duration:track.duration,easing:'linear'});
    return Promise.all([
      animate($('rotterdamHostWindow'),tracks.host),animate($('countryCard'),tracks.caller),
      animate(caption,tracks.footer),animate(name,tracks.name),animate($('progressText'),tracks.counter),
      animate(tray,tracks.footer),
      animate(twelve,tracks.highlight),animate(value,tracks.numbers[0]),
      ...Array.from(tray.children).slice(0,-1).map((chip,i)=>animate(chip,tracks.numbers[points.length-1-i]))
    ]).then(results=>!results.includes(false)).finally(()=>{
      if(twelve.lastElementChild===value)twelve.textContent=value.textContent;
      if(caption.lastElementChild===name)caption.textContent=name.textContent;
    });
  }
  async function rotterdamCountry(voter,clock,token,handoff) {
    if(reduced||document.documentElement.dataset.theme!=='2021'){
      handoff();return true;
    }
    const {duration,swap}=rotterdam.countryTiming,{field,under,layers}=rotterdam.countryFrames();
    const stage=document.createElement('div'),matte=document.createElement('div'),title=document.createElement('span');
    stage.className='jury-link rotterdam-sting';stage.setAttribute('aria-hidden','true');
    matte.className='rotterdam-sting-field';title.className='rotterdam-sting-title';
    const [first,second,third]=liverpool.countryColours(voter.id);
    const [primary,edge,accent]=voter.id==='pl'?['#df2919','#f7f6fc','#fff']:
      voter.id==='il'?['#1545b5','#f7f6fc','#47b9ef']:first==='#fff'?[second,first,third]:[first,second,third];
    stage.style.setProperty('--rt-primary',primary);stage.style.setProperty('--rt-edge',edge);
    stage.style.setProperty('--rt-accent',accent);
    title.textContent=voter.name;
    title.style.fontSize=linkTypeSize(voter.name,'600 100px RotterdamGotham,RotterdamPortable,Arial',7.55,76,-.021)+'cqw';
    stage.append(matte);
    const tasks=[[matte,field],[title,rotterdam.countryTitleFrames()]];
    const add=(parent,{colour,frames,overlap})=>{
      const plane=document.createElement('i');plane.className='rotterdam-sting-'+colour;
      if(overlap)plane.style.translate='-.8px 0';
      plane.style.clipPath=frames[0].clipPath;parent.append(plane);tasks.push([plane,frames]);
    };
    under.forEach(shape=>add(matte,shape));matte.append(title);layers.forEach(shape=>add(stage,shape));
    $('broadcast').append(stage);setStatus(voter.name+' · Next national jury');
    try {
      const swapJury=async()=>{
        if(!await clock.animate(stage,[],{duration:swap,commitStyles:false})||token!==runToken)return false;
        handoff();return true;
      };
      const done=await Promise.all([...tasks.map(([el,frames])=>rotterdamAnimate(clock,el,frames,{duration,easing:'linear'})),swapJury()]);
      return !done.includes(false)&&token===runToken;
    } finally { stage.remove(); }
  }
  async function performRotterdam(event,token,clock) {
    const t=rotterdam.timing,voter=contest.voters[event.index],ballot=contest.juryVotes[voter.id];
    if(event.type==='jury-small'||event.type==='jury-board'){
      const awards=Object.entries(ballot).filter(([,p])=>p<12).sort((a,b)=>b[1]-a[1]);
      if(event.type==='jury-small'){
        let closingFold,arrival;
        const handoff=()=>{
          if(event.index){onAirJury=event.index;clearInset(true);updateProgress();}
          closingFold=rotterdamFold(clock,token,true);
          phase='jury';clearAwards();setFeatured(voter,'Rotterdam 2021 theme',(contest.format==='combined'?'NATIONAL VOTE':'NATIONAL JURY'));
          $('countryCaption').textContent=voter.name;buildBroadcastInset(ballot,'2021');
          $('rotterdamHostWindow').style.clipPath='';$('broadcastSmall').style.clipPath='';
          if(event.index&&!reduced&&$('broadcast').dataset.broadcastView==='compact')arrival=rotterdamArrival(clock);
        };
        if(event.index){
          if(!await rotterdamCountry(voter,clock,token,handoff))return;
        }else{
          handoff();if(!await clock.wait(t.intro)||token!==runToken)return;
        }
        tone('small');
        if((await Promise.all(awards.map(async([id,p],i)=>{
          const row=broadcastRows.get(id);if(row&&!await rotterdamEnter(row,clock,token,i*t.listStagger))return false;
          $('pointsTray').children[points.indexOf(p)].classList.add('used');return true;
        }))).includes(false)||token!==runToken)return;
        if(!await clock.wait(t.listRead)||token!==runToken)return;
        if(!await closingFold||(arrival&&!await arrival)||token!==runToken)return;
        if($('broadcast').dataset.broadcastView==='compact'){
          pendingBoard={type:'jury-board',index:event.index};setStatus(`${voter.name} · 1–8 and 10 points revealed · N to show the scoreboard`);return;
        }
      }
      for(const [id,p] of awards){const row=rows.get(id),tile=row.querySelector('.award-tile');scores[id]+=p;numberTo(id,scores[id]);active.add(id);row.classList.add('awarded');tile.textContent=p;tile.style.clipPath='inset(0)';}
      if(!await expandRotterdam(clock,token))return;
      if(!await clock.wait(t.read)||token!==runToken)return;
      if(!await rotterdamReorder(clock,token,t.move))return;
      pendingBoard=null;setStatus(`${voter.name} · 1–8 and 10 points awarded · 12 points next`);
    }else if(event.type==='jury-twelve'){
      const id=Object.keys(ballot).find(id=>ballot[id]===12);focusAward(id);tone('twelve');
      const backdrop=rotterdamBackdrop(id,clock,token);
      if((await Promise.all([rotterdamReaction(byId(id),clock),rotterdamLift(id,12,'twelve',clock,token)])).includes(false)||token!==runToken)return;
      $('pointsTray').lastElementChild.classList.add('used');juryCount++;
      if(!await clock.wait(t.awardRead)||token!==runToken)return;
      if(!await rotterdamReorder(clock,token,t.twelveMove))return;
      if(!await rotterdamSettle(id,clock,token))return;
      focusAward(id);if(!await clock.wait(t.hold)||token!==runToken)return;
      if(!await retireJuryAwards(clock,token,t.retire,true))return;
      if(!await backdrop||token!==runToken)return;
      setStatus(`${voter.name} · 12 points to ${byId(id).name} · ${juryCount}/${contest.voters.length} juries`);
    }
  }
  async function performRotterdamPublic(event,token,clock) {
    const t=rotterdam.publicTiming,id=event.id,amount=contest.televoteTotals[id],country=byId(id);
    clearAwards();focusAward(id);setFeatured(country,country.song,'THE PUBLIC GIVES',amount);tone('public');
    // The reaction rises over the lower host picture during the read, using
    // the same clock as the award. A reset must cancel both before scoring.
    if((await Promise.all([rotterdamReaction(country,clock),clock.wait(t.read)])).includes(false)||token!==runToken)return;
    if(!await rotterdamLift(id,amount,'public-active',clock,token))return;
    revealed.add(id);publicCount++;
    if(!await clock.wait(t.awardRead)||token!==runToken)return;
    if(!await rotterdamReorder(clock,token,t.move))return;
    if(!await rotterdamSettle(id,clock,token))return;
    focusAward(id);if(!await clock.wait(t.hold)||token!==runToken)return;
    // The broadcast reveals the moving backdrop through the resolved face.
    // Fade the live material/ink together, without a duplicate opaque text layer.
    const row=rows.get(id),card=row.querySelector('.rotterdam-card');
    if(!card||document.documentElement.dataset.theme!=='2021'){clearRowAward(id);setStatus(`${country.name} · ${amount} public points · ${scores[id]} total`);return;}
    row.classList.add('rotterdam-completing');
    const face=card.querySelector('.row-body'),tile=row.querySelector('.award-tile');
    const done=(await Promise.all([
      rotterdamAnimate(clock,face,[{backgroundColor:'#f3f0ff'},{backgroundColor:'rgba(243,240,255,.4)'}],{duration:t.retire,easing:'linear'}),
      ...['.country-name','.score-total'].map(selector=>rotterdamAnimate(clock,row.querySelector(selector),[{color:'#080809'},{color:'#fff'}],{duration:t.retire,easing:'linear'})),
      rotterdamAnimate(clock,tile,[{opacity:1},{opacity:0}],{duration:t.retire,easing:'linear'}),
      isMobile()?true:rotterdamAnimate(clock,$('onAir'),[{clipPath:'inset(0)'},{clipPath:'inset(100% 0 0 0)'}],{duration:t.reactionOut,delay:t.retire-t.reactionOut,easing:'cubic-bezier(.4,0,.8,1)'})
    ])).every(Boolean);
    if(!done||token!==runToken)return;
    clearRowAward(id);clearRotterdamReaction();
    setStatus(`${country.name} · ${amount} public points · ${scores[id]} total`);
  }

  async function telavivWipe(row,clock,token,duration,delay=0) {
    const [mask,ink]=lisbonSurface(row),zero='translate3d(0,0,0)',ease=telaviv.timing.easing;
    mask.style.transform=lisbon.clippedTransform(-100);ink.style.transform=lisbon.clippedTransform(100);
    row.style.opacity='1';row.style.clipPath='none';mask.style.overflow='hidden';
    const trail=document.createElement('span');trail.className='telaviv-trail';row.append(trail);
    const done=(await Promise.all([
      clock.animate(mask,[{transform:lisbon.clippedTransform(-100)},{transform:zero}],{duration,delay,easing:ease}),
      clock.animate(ink,[{transform:lisbon.clippedTransform(100)},{transform:zero}],{duration,delay,easing:ease}),
      clock.animate(trail,[{transform:zero,opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.8},{transform:'translate3d(500%,0,0)',opacity:0}],{duration,delay,easing:ease}),
      particles.play(trail,clock,{kind:'telaviv',seed:`telaviv-${row.dataset.country}-${cursor}`,duration,emission:duration*.9,delay,
        anchor:time=>[500*particles.easing(time/duration,ease),0],scale:$('broadcast').getBoundingClientRect().width/1920})
    ])).every(Boolean);trail.remove();
    if(!done||token!==runToken)return false;
    mask.style.transform='';ink.style.transform='';mask.style.overflow='visible';return true;
  }
  async function telavivVerticalOut(element,clock,duration,delay=0){
    const [mask,ink]=lisbonSurface(element),zero={transform:'translate3d(0,0,0)'};
    element.style.overflow='hidden';
    // Source 84.20–84.68: erase from the TOP; the final host strip is at the bottom.
    return (await Promise.all([
      clock.animate(mask,[zero,{transform:lisbon.clippedTransform(100,'y')}],{duration,delay,easing:telaviv.timing.easing}),
      clock.animate(ink,[zero,{transform:lisbon.clippedTransform(-100,'y')}],{duration,delay,easing:telaviv.timing.easing})
    ])).every(Boolean);
  }
  async function expandTelAviv(clock,token) {
    if($('broadcast').dataset.broadcastView!=='compact')return true;
    if(isMobile()||document.documentElement.dataset.theme!=='2019'){clearBroadcastInset();return true;}
    const t=telaviv.timing;
    rows.forEach(row=>{row.style.opacity='0';});
    $('broadcast').dataset.broadcastView='expanding';syncBackdrop();
    const transitions=[telavivVerticalOut($('telavivHostWindow'),clock,t.hostOut,t.hostDelay),telavivVerticalOut($('broadcastSmall'),clock,t.hostOut)];
    order.forEach((c,i)=>transitions.push(telavivWipe(rows.get(c.id),clock,token,t.boardIn,t.boardDelay+(i%track.geometry.rowsPerColumn)*t.boardStagger)));
    if((await Promise.all(transitions)).includes(false)||token!==runToken)return false;
    clearBroadcastInset();layout();syncBackdrop();return true;
  }
  async function telavivFlight(id,clock,token) {
    const t=telaviv.timing,row=rows.get(id),chip=$('pointsTray').lastElementChild;
    if(reduced||isMobile()||document.documentElement.dataset.theme!=='2019')return clock.wait(t.flight);
    const box=$('broadcast').getBoundingClientRect(),start=chip.getBoundingClientRect(),end=row.querySelector('.flag-slot').getBoundingClientRect();
    const tile=document.createElement('div');tile.className='flying-tile telaviv-flying';tile.setAttribute('aria-hidden','true');
    const turn=document.createElement('span');turn.className='telaviv-flight-turn';
    for(const side of ['front','back']){const face=document.createElement('span');face.className=`telaviv-flight-face telaviv-flight-${side}`;face.textContent='12';turn.append(face);}
    tile.append(turn);tile.style.perspective=`${end.width*5}px`;
    Object.assign(tile.style,{left:`${(end.left-box.left)/box.width*100}%`,top:`${(end.top-box.top)/box.height*100}%`,width:`${end.width/box.width*100}%`,height:`${end.height/box.height*100}%`});
    $('broadcast').append(tile);chip.classList.add('used');
    const done=(await Promise.all([
      clock.animate(tile,telaviv.flightFrames(start,end),{duration:t.flight,easing:'linear'}),
      clock.animate(turn,telaviv.flightTurnFrames(),{duration:t.flight,easing:'linear'})
    ])).every(Boolean);
    if(done&&token===runToken){const badge=row.querySelector('.award-tile');active.add(id);row.classList.add('twelve','lisbon-twelve-reveal');badge.textContent='12';badge.style.clipPath='inset(0)';}
    tile.remove();return done&&token===runToken;
  }
  async function telavivGoldWake(id,clock,token){
    if(reduced||document.documentElement.dataset.theme!=='2019')return true;
    const t=telaviv.timing,row=rows.get(id),box=row.getBoundingClientRect();
    const inlet=row.querySelector('.flag-slot').getBoundingClientRect().width/box.width;
    const field=document.createElement('span');field.className='telaviv-gold-sparks';field.setAttribute('aria-hidden','true');
    const bloom=document.createElement('span');bloom.className='telaviv-gold-bloom';bloom.style.left=`${inlet*100}%`;field.append(bloom);row.append(field);
    const travel=(1-inlet)/.14*100;
    try{
      const result=await Promise.all([
        particles.play(field,clock,{kind:'telavivGold',seed:`gold-${id}-${cursor}`,duration:t.goldParticles,emission:t.goldEmission,
          sweep:t.twelveFill,inlet,mobile:isMobile(),scale:$('broadcast').getBoundingClientRect().width/1920}),
        clock.animate(bloom,[{transform:'translate3d(-50%,0,0)'},{transform:`translate3d(${travel-50}%,0,0)`}],{duration:t.twelveFill,easing:'linear'}),
        clock.animate(bloom,[{opacity:0},{opacity:.9,offset:.07},{opacity:.75,offset:t.twelveFill/t.goldParticles},{opacity:.2,offset:.7},{opacity:0}],{duration:t.goldParticles,easing:'linear'})
      ]);
      return !result.includes(false)&&token===runToken;
    }finally{field.remove();}
  }
  async function telavivGold(id,clock,token){
    if(document.documentElement.dataset.theme!=='2019')return goldAward(id,12,clock,token,{...telaviv.timing,twelveFillEase:'linear',twelveCountDelay:0});
    const t=telaviv.timing,row=rows.get(id),fill=row.querySelector('.award-fill'),tile=row.querySelector('.award-tile');
    active.add(id);row.classList.add('twelve','lisbon-twelve-reveal');row.style.zIndex='6';tile.textContent='12';tile.style.clipPath='inset(0)';
    const name=document.createElement('span'),total=document.createElement('span');
    name.className='lisbon-twelve-name';window.ESCScoreLettering.set(name,countryLabel(byId(id)));total.className='lisbon-twelve-total';total.textContent=scores[id];
    fill.replaceChildren(name,total);fill.classList.add('lisbon-twelve-wash','telaviv-gold');
    const [mask,ink]=lisbonSurface(fill),closed=(1-row.querySelector('.flag-slot').getBoundingClientRect().width/row.getBoundingClientRect().width)*100;
    const start={transform:lisbon.clippedTransform(-closed)},counter={transform:lisbon.clippedTransform(closed)},end={transform:'translate3d(0,0,0)'};
    const flash=document.createElement('span');flash.className='telaviv-gold-front';mask.append(flash);
    mask.style.transform=start.transform;ink.style.transform=counter.transform;ink.style.clipPath='inset(0 100% 0 0)';fill.style.clipPath='inset(-30% 0)';row.querySelector('.row-body').style.clipPath='inset(-30% -2%)';
    // The cream plane leads its dark lettering by four 25fps frames.
    const result=await Promise.all([
      clock.animate(mask,[start,end],{duration:t.twelveFill,easing:'linear'}),
      clock.animate(ink,[counter,end],{duration:t.twelveFill,easing:'linear'}),
      clock.animate(ink,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],{duration:t.twelveInk,delay:t.twelveInkDelay,easing:'linear'}),
      clock.animate(flash,[{opacity:0},{opacity:1,offset:.15},{opacity:1,offset:.75},{opacity:0}],{duration:t.twelveFill,easing:'linear'})
    ]);
    if(result.includes(false)||token!==runToken)return false;
    row.classList.remove('lisbon-twelve-reveal');fill.classList.remove('lisbon-twelve-wash','telaviv-gold');fill.replaceChildren();
    return lisbonCount(id,12,clock,token,t.twelveCount);
  }
  async function telavivReorder(clock,token,duration,settle=false){
    const next=ranked(),moves=[];
    next.forEach((c,to)=>{
      const from=order.findIndex(old=>old.id===c.id);if(from===to)return;
      // Original bars stay 476px wide. Their overlap during a crossing is
      // occlusion, not a shrinking body or a separately moving score.
      moves.push(clock.animate(rows.get(c.id),telaviv.rowFrames(track,from,to,isMobile(),settle),{duration,easing:settle?'linear':telaviv.timing.rankEase}));
    });
    if((await Promise.all(moves)).includes(false)||token!==runToken)return false;
    order=next;layout();return true;
  }
  async function telavivDim(clock,token,out=false){
    if(!out&&document.documentElement.dataset.theme!=='2019')return true;
    const t=telaviv.timing,layers=[];
    rows.forEach((row,id)=>{
      let layer=row.querySelector('.telaviv-dim');
      if(!out&&!active.has(id)){
        layer=document.createElement('span');layer.className='telaviv-dim';layer.setAttribute('aria-hidden','true');row.append(layer);
      }
      if(layer)layers.push(layer);
    });
    const done=(await Promise.all(layers.map(layer=>clock.animate(layer,
      [{opacity:out ? .82 : 0},{opacity:out ? 0 : .82}],{duration:out?t.retire:t.dim,delay:out?0:t.dimDelay,easing:'linear'})))).every(Boolean);
    if(out||!done||token!==runToken)layers.forEach(layer=>layer.remove());
    return done&&token===runToken;
  }
  // KAN first lowers the point and name into an empty slot. The blue
  // backing travels separately, followed by the total through the top edge.
  async function telavivListIn(row,index,clock,token) {
    const t=telaviv.timing,delay=telaviv.compactDelay(index);
    const badge=row.querySelector('.broadcast-small-badge'),name=row.querySelector('.broadcast-small-name');
    const total=row.querySelector('.broadcast-small-total');
    const fill=document.createElement('span');fill.className='telaviv-trail telaviv-list-fill';
    const label=document.createElement('span');label.className='telaviv-list-label';
    label.append(badge,name);row.replaceChildren(fill,label,total);
    const above=lisbon.clippedTransform(-100,'y'),zero='translate3d(0,0,0)';
    label.style.transform=total.style.transform=above;
    fill.style.transform='scaleX(0)';row.style.opacity='1';
    const drop=[{transform:above},{transform:zero}];
    const results=await Promise.all([
      clock.animate(label,drop,{duration:t.listIn,delay,easing:'cubic-bezier(.31,.06,.62,1)'}),
      clock.animate(fill,[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],
        {duration:t.plateIn,delay:delay+t.plateDelay,easing:'cubic-bezier(.23,.48,.57,1)'}),
      clock.animate(total,drop,{duration:t.totalIn,delay:delay+t.totalDelay,easing:'cubic-bezier(.22,0,.42,1)'})
    ]);
    return results.every(Boolean)&&token===runToken;
  }
  async function telavivRail(awards,clock,token) {
    const t=telaviv.timing,tiles=awards.map(([,p])=>$('pointsTray').children[points.indexOf(p)]);
    // The whole blue rail drains together. Keep each numeral full size.
    if(broadcastRows.size&&!reduced){
      for(const tile of tiles)tile.classList.add('telaviv-draining');
      const done=await Promise.all(tiles.map(tile=>clock.animate(tile,[
        {backgroundSize:'100% 100%',color:'#fff',opacity:1},
        {backgroundSize:'100% .43cqw',color:'#1788cb',opacity:.84}
      ],{duration:t.railOut,delay:t.railDelay,easing:'cubic-bezier(.2,.62,.45,1)',commitStyles:false})));
      if(token!==runToken||done.includes(false))return false;
      for(const tile of tiles){
        tile.classList.remove('telaviv-draining');
        tile.style.backgroundSize='';tile.style.color='';tile.style.opacity='';
      }
    }
    for(const tile of tiles)tile.classList.add('used');
    return true;
  }
  async function performTelAviv(event,token,clock) {
    const t=telaviv.timing,voter=contest.voters[event.index],ballot=contest.juryVotes[voter.id];
    if(event.type==='jury-small'||event.type==='jury-board'){
      const awards=Object.entries(ballot).filter(([,p])=>p<12).sort((a,b)=>b[1]-a[1]);
      if(event.type==='jury-small'){
        phase='jury';clearAwards();setFeatured(voter,'Tel Aviv 2019 theme',(contest.format==='combined'?'NATIONAL VOTE':'NATIONAL JURY'));
        $('countryCaption').textContent=voter.name;buildBroadcastInset(ballot,'2019');
        if(!await clock.wait(t.intro)||token!==runToken)return;tone('small');
        const opening=[...broadcastRows.values()].map((row,i)=>telavivListIn(row,i,clock,token));
        opening.push(telavivRail(awards,clock,token));
        if((await Promise.all(opening)).includes(false)||token!==runToken)return;
        if(!await clock.wait(t.listRead)||token!==runToken)return;
        if($('broadcast').dataset.broadcastView==='compact'){
          pendingBoard={type:'jury-board',index:event.index};setStatus(`${voter.name} · 1–8 and 10 points revealed · N to show the scoreboard`);return;
        }
      }
      for(const [id,p] of awards){const row=rows.get(id),tile=row.querySelector('.award-tile');active.add(id);row.classList.add('awarded');tile.textContent=p;tile.style.clipPath='inset(0)';row.querySelector('.award-fill').style.clipPath='inset(0)';}
      if(!await expandTelAviv(clock,token))return;
      if((await Promise.all(awards.map(([id,p])=>lisbonCount(id,p,clock,token,t.count)))).includes(false)||token!==runToken)return;
      if(!await clock.wait(t.read)||token!==runToken)return;
      if(!await telavivReorder(clock,token,t.move))return;
      if(!await clock.wait(t.hold)||token!==runToken)return;
      pendingBoard=null;setStatus(`${voter.name} · 1–8 and 10 points awarded · 12 points next`);
    }else if(event.type==='jury-twelve'){
      const id=Object.keys(ballot).find(id=>ballot[id]===12);focusAward(id);tone('twelve');
      const landing=await Promise.all([telavivFlight(id,clock,token),juryReaction(id,'2019',t,clock,token)]);
      if(landing.includes(false)||token!==runToken)return;
      // The particle wake continues through the count/read without delaying
      // either cue. Both branches belong to this cancellable reveal clock.
      const completed=await Promise.all([telavivGoldWake(id,clock,token),(async()=>{
        if(!await telavivGold(id,clock,token))return false;
        $('pointsTray').lastElementChild.classList.add('used');juryCount++;
        if((await Promise.all([clock.wait(t.hold),telavivDim(clock,token)])).includes(false)||token!==runToken)return false;
        if(!await telavivReorder(clock,token,t.twelveMove,true))return false;
        if(!await clock.wait(t.twelveRead)||token!==runToken)return false;
        focusAward(id);
        return (await Promise.all([retireJuryAwards(clock,token,t.retire,true),telavivDim(clock,token,true)])).every(Boolean);
      })()]);
      if(completed.includes(false)||token!==runToken)return;
      setStatus(`${voter.name} · 12 points to ${byId(id).name} · ${juryCount}/${contest.voters.length} juries`);
    }
  }
  async function performTelAvivPublic(event,token,clock) {
    const t=telaviv.publicTiming,id=event.id,amount=contest.televoteTotals[id],country=byId(id);
    clearAwards();focusAward(id);setFeatured(country,country.song,'THE PUBLIC GIVES',amount);tone('public');
    const row=rows.get(id),tile=row.querySelector('.award-tile'),fill=row.querySelector('.award-fill');
    active.add(id);row.classList.add('public-active');row.style.zIndex='6';
    tile.textContent=amount;tile.dataset.pointDigits=String(String(amount).length);tile.style.clipPath='inset(0)';
    const glint=document.createElement('span');glint.className='telaviv-tally-spark';row.querySelector('.flag-slot').append(glint);
    const incoming=await Promise.all([
      clock.animate(tile,telaviv.publicBadgeFrames(),{duration:t.badgeIn,easing:'linear'}),
      particles.play(glint,clock,{kind:'telaviv',seed:'public-'+id,duration:t.badgeIn,emission:t.badgeIn*.72,scale:$('broadcast').getBoundingClientRect().width/1920,mobile:isNarrow()})
    ]);
    glint.remove();
    if(incoming.includes(false)||token!==runToken)return;
    if(!await clock.wait(t.read)||token!==runToken)return;
    const travel=row.getBoundingClientRect().width/row.querySelector('.flag-slot').getBoundingClientRect().width*100;
    const sweep=document.createElement('span');sweep.className='public-sweep telaviv-public-sweep';row.querySelector('.row-body').append(sweep);
    fill.style.clipPath='inset(0)';fill.style.transform='scaleX(0)';
    const done=await Promise.all([
      clock.animate(sweep,telaviv.sweepFrames(travel),{duration:t.wash,easing:'linear'}),
      clock.animate(tile,telaviv.publicExitFrames(travel),{duration:t.wash,easing:'linear'}),
      clock.animate(fill,telaviv.publicFillFrames(),{duration:t.wash,easing:'linear'})
    ]);sweep.remove();
    if(done.includes(false)||token!==runToken)return;
    if(!await clock.wait(t.countDelay)||token!==runToken)return;
    if(!await lisbonCount(id,amount,clock,token,t.count))return;
    revealed.add(id);publicCount++;
    if(!await telavivReorder(clock,token,t.move))return;
    focusAward(id);if(!await clock.wait(t.hold)||token!==runToken)return;
    clearRowAward(id);setStatus(`${country.name} · ${amount} public points · ${scores[id]} total`);
  }

  async function liverpoolWipe(element,clock,token,duration,delay=0,out=false) {
    const [mask,ink]=lisbonSurface(element),frames=liverpool.wipeFrames(out);
    mask.style.transform=frames.mask[0].transform;ink.style.transform=frames.ink[0].transform;element.style.opacity='1';
    const done=(await Promise.all([
      clock.animate(mask,frames.mask,{duration,delay,easing:liverpool.timing.easing}),
      clock.animate(ink,frames.ink,{duration,delay,easing:liverpool.timing.easing})
    ])).every(Boolean);
    if(done&&!out){mask.style.transform='';ink.style.transform='';}
    return done&&token===runToken;
  }
  function liverpoolBadge(id,amount) {
    const row=rows.get(id),tile=row.querySelector('.award-tile');
    active.add(id);row.classList.add('awarded');row.style.zIndex='6';tile.textContent=amount;tile.dataset.pointDigits=String(String(amount).length);
    tile.style.clipPath='none';tile.style.visibility='visible';tile.style.opacity='1';return tile;
  }
  async function expandLiverpool(clock,token,awards=[]) {
    if($('broadcast').dataset.broadcastView!=='compact')return true;
    if(isMobile()||document.documentElement.dataset.theme!=='2023'){clearBroadcastInset();return true;}
    const t=liverpool.timing;rows.forEach(row=>{row.style.opacity='0';});
    // Resolve the ballot under the entering plates. The final numbers roll
    // into view with each row; there is no second count-up after the entrance.
    for(const [id,p] of awards){liverpoolBadge(id,p);scores[id]+=p;numberTo(id,scores[id]);}
    $('broadcast').dataset.broadcastView='expanding';syncBackdrop();
    const transitions=[liverpoolWipe($('liverpoolHostWindow'),clock,token,t.hostOut,0,true),liverpoolWipe($('broadcastSmall'),clock,token,t.hostOut,0,true)];
    order.forEach((c,i)=>transitions.push(liverpoolBarIn(rows.get(c.id),clock,token,t.boardIn,t.boardDelay+(i%track.geometry.rowsPerColumn)*t.boardStagger,true)));
    if((await Promise.all(transitions)).includes(false)||token!==runToken)return false;
    clearBroadcastInset();layout();syncBackdrop();return true;
  }
  async function liverpoolBarIn(row,clock,token,duration,delay=0,board=false) {
    const [mask,ink]=lisbonSurface(row),t=liverpool.timing,frames=liverpool.barFrames(board);
    row.classList.add('liverpool-bar-revealing');mask.classList.add('liverpool-curved-mask');ink.classList.add('liverpool-curved-ink');
    mask.style.transform='translate3d(-100%,0,0)';ink.style.transform='translate3d(104.166667%,0,0)';
    row.style.opacity='1';
    const transitions=[
      clock.animate(mask,frames.mask,{duration,delay,easing:'linear'}),
      clock.animate(ink,frames.ink,{duration,delay,easing:'linear'})
    ];
    const layers=[];
    if(board){
      row.classList.add('liverpool-entering');
      const profiles=liverpool.boardLayers(row.classList.contains('awarded')),edges=liverpool.boardEdgeFrames();
      mask.style.clipPath=edges.mask[0].clipPath;
      transitions.push(clock.animate(mask,edges.mask,{duration,delay,easing:'linear'}));
      for(const colour of ['blue','pink','white']){
        const layer=document.createElement('span');layer.className=`liverpool-entry-colour liverpool-entry-${colour}`;ink.append(layer);layers.push(layer);
        if(profiles[colour]){layer.style.transform=profiles[colour][0].transform;transitions.push(clock.animate(layer,profiles[colour],{duration,delay,easing:'linear'}));}
        if(edges[colour]){layer.style.clipPath=edges[colour][0].clipPath;transitions.push(clock.animate(layer,edges[colour],{duration,delay,easing:'linear'}));}
      }
      const total=row.querySelector('.score-total');
      const awardFrames=liverpool.boardAwardFrames(),tile=row.querySelector('.award-tile');
      if(total)transitions.push(clock.animate(total,awardFrames.total,{duration,delay,easing:'linear'}));
      if(tile&&row.classList.contains('awarded'))transitions.push(clock.animate(tile,awardFrames.badge,{duration,delay,easing:'linear'}));
    }
    const done=(await Promise.all(transitions)).every(Boolean);
    layers.forEach(layer=>layer.remove());row.classList.remove('liverpool-entering','turin-entering','turin-awarding');
    if(document.documentElement.dataset.theme==='2022')row.querySelector('.country-name').style.opacity='1';
    if(done){
      // A theme can also change during the native animation. Preserve nodes
      // reparented outside this mask while its promise was pending.
      row.replaceChildren(...ink.children,...[...row.children].filter(child=>child!==mask));
      row.classList.remove('liverpool-bar-revealing');
    }
    return done&&token===runToken;
  }
  async function liverpoolReorder(clock,token,duration,publicId=null,juryId=null) {
    const next=ranked(),moves=[],echoes=[],mobile=isMobile();
    const plan=publicId?liverpool.publicRankPlan(track,order.findIndex(c=>c.id===publicId),next.findIndex(c=>c.id===publicId),mobile):null;
    if(plan)duration=plan.duration;
    for(const [to,c] of next.entries()){
      const from=order.findIndex(old=>old.id===c.id);if(from===to)continue;
      const frames=plan?liverpool.publicRankFrames(track,from,to,mobile,plan):liverpool.rowFrames(track,from,to,mobile);
      // The boundary neighbour must remain intact over stationary country rows.
      if(plan&&!active.has(c.id)&&!mobile&&Math.floor(from/track.geometry.rowsPerColumn)!==Math.floor(to/track.geometry.rowsPerColumn))rows.get(c.id).style.zIndex='2';
      if((juryId?c.id===juryId:active.has(c.id))&&!reduced&&document.documentElement.dataset.theme==='2023'){
        (plan?liverpool.publicFlagColours(c.id):liverpool.flagColours(c.id)).forEach((colour,i)=>{
          const echo=document.createElement('div');echo.className='liverpool-rank-echo';echo.setAttribute('aria-hidden','true');
          echo.style.backgroundColor=colour;echo.style.zIndex=String(4-i);echo.style.transform=frames[0].transform;
          $('scoreboard').append(echo);echoes.push(echo);
          const echoFrames=plan?liverpool.publicRankFrames(track,from,to,mobile,plan,i):liverpool.rowFrames(track,from,to,mobile,i);
          moves.push(clock.animate(echo,echoFrames,{duration,easing:liverpool.timing.moveEase}));
        });
      }
      moves.push(clock.animate(rows.get(c.id),frames,{duration,easing:liverpool.timing.moveEase}));
    }
    const done=(await Promise.all(moves)).every(Boolean);echoes.forEach(echo=>echo.remove());
    if(!done||token!==runToken)return false;order=next;layout();return true;
  }
  async function liverpoolReactionIn(id,clock,token) {
    if(isMobile()||document.documentElement.dataset.theme!=='2023')return true;
    const panel=$('liverpoolReaction');
    panelFlag(panel,byId(id));
    $('broadcast').dataset.liverpoolReaction='true';
    const done=(await Promise.all([
      clock.animate(panel,[{clipPath:'circle(0% at 0 100%)'},{clipPath:'circle(150% at 0 100%)'}],{duration:720,easing:liverpool.timing.easing}),
      clock.animate($('countryCard'),[{clipPath:'inset(0)'},{clipPath:'inset(0 0 37.878788% 0)'}],{duration:720,easing:liverpool.timing.easing})
    ])).every(Boolean);if(done)panel.style.clipPath='none';return done&&token===runToken;
  }
  async function liverpoolTwelve(id,clock,token) {
    const row=rows.get(id),t=liverpool.timing;
    if(reduced||document.documentElement.dataset.theme!=='2023')return clock.wait(t.twelve);
    const cue=document.createElement('div');cue.className='liverpool-cue';cue.setAttribute('aria-hidden','true');row.append(cue);
    const plate=document.createElement('span');plate.className='liverpool-cue-plate';
    const label=document.createElement('span');label.className='liverpool-cue-points';label.textContent='12 POINTS';plate.append(label);
    const frames=liverpool.twelveFrames(),transitions=[liverpoolReactionIn(id,clock,token)];
    const sweep=liverpool.twelveSweepFrames();
    plate.style.clipPath=sweep.plate[0].clipPath;cue.append(plate);
    transitions.push(clock.animate(plate,sweep.plate,{duration:500,easing:'linear'}));
    for(const colour of ['pink','blue']){
      const veil=document.createElement('span');veil.className=`liverpool-cue-veil liverpool-veil-${colour}`;
      veil.style.clipPath=sweep[colour][0].clipPath;cue.append(veil);
      transitions.push(clock.animate(veil,sweep[colour],{duration:500,easing:'linear'}));
    }
    transitions.push(clock.animate(plate,frames.plate,{duration:t.twelve,easing:'linear'}));
    transitions.push(clock.animate(label,frames.points,{duration:t.twelve,easing:'linear'}));
    for(const [key,cls,text] of [
      ['pointsEcho','liverpool-cue-type liverpool-points-echo','12 POINTS'],
      ['pointsDark','liverpool-cue-type liverpool-points-dark','12 POINTS'],
      ['nameBlue','liverpool-cue-name liverpool-name-blue',countryLabel(byId(id))],
      ['namePink','liverpool-cue-name liverpool-name-pink',countryLabel(byId(id))],
      ['name','liverpool-cue-name liverpool-name-navy',countryLabel(byId(id))]
    ]){
      const ink=document.createElement('span');ink.className=cls;ink.textContent=text;cue.append(ink);
      transitions.push(clock.animate(ink,frames[key],{duration:t.twelve,easing:'linear'}));
    }
    const done=(await Promise.all(transitions)).every(Boolean);cue.remove();return done&&token===runToken;
  }
  async function liverpoolCountryTransition(voter,clock,token,reveal) {
    if(reduced||document.documentElement.dataset.theme!=='2023')return reveal();
    const t=liverpool.countryTiming,frames=liverpool.countryFrames(),colours=liverpool.countryColours(voter.id);
    const stage=document.createElement('div');stage.className='jury-link liverpool-country-transition';stage.setAttribute('aria-hidden','true');stage.dataset.country=voter.id;
    colours.forEach((colour,i)=>stage.style.setProperty(`--country-${i}`,colour));
    const tasks=[];
    for(const [i,profile] of frames.ribbons.entries()){
      const ribbon=document.createElement('div');ribbon.className='liverpool-country-front';ribbon.style.background=colours[i];ribbon.style.clipPath=profile[0].clipPath;stage.append(ribbon);
      tasks.push([ribbon,profile],[ribbon,[{offset:0,opacity:1,easing:'steps(1,end)'},{offset:880/t.duration,opacity:0},{offset:1,opacity:0}]]);
    }
    const aperture=document.createElement('div');aperture.className='liverpool-country-aperture';stage.append(aperture);tasks.push([aperture,window.ESCLiverpoolCountryMask.apertureFrames(t.duration)]);
    const field=document.createElement('div');field.className='liverpool-country-field';field.style.clipPath=frames.field[0].clipPath;aperture.append(field);tasks.push([field,frames.field]);
    for(const side of ['left','right'])for(let i=0;i<3;i++){
      const ribbon=document.createElement('div');ribbon.className=`liverpool-country-ribbon country-ribbon-${side}-${i}`;field.append(ribbon);tasks.push([ribbon,frames.corners[side==='left'?0:1]]);
    }
    const label=countryLabel(voter);
    // Fit long custom names without changing the lettering during a cue.
    // At 1080p the held ITALY has a 160px cap. Only the longest
    // delegations need to shrink to stay clear of the two ribbon banks.
    const size=linkTypeSize(label,'700 100px LiverpoolType,Arial',11.905,80,-.025);
    stage.style.setProperty('--country-title-size',size+'cqw');
    for(const key of ['title','primary','white','whiteExit','secondary']){
      const ink=document.createElement('div');ink.className=`liverpool-country-name country-name-${key}`;ink.textContent=label;ink.style.opacity='0';stage.append(ink);tasks.push([ink,frames[key]]);
    }
    $('broadcast').append(stage);setStatus(`${voter.name} · Next national jury`);
    const curves=window.ESCLiverpoolCountryMask.play(aperture,clock,t.duration);
    const animation=Promise.all([...tasks.map(([element,profile])=>clock.animate(element,profile,{duration:t.duration,easing:'linear',commitStyles:false})),curves]).then(result=>{stage.remove();return result;});
    // Switch the country/photo/counter only while the full-screen sting is
    // opaque. The compact reveal starts underneath the outgoing blue folds.
    const opening=(async()=>{if(!await clock.animate(stage,[],{duration:t.swap,commitStyles:false})||token!==runToken)return false;return reveal();})();
    try {const [paint,opened]=await Promise.all([animation,opening]);return !paint.includes(false)&&opened!==false&&token===runToken;}
    finally {stage.remove();}
  }
  const v2Visible=()=>document.documentElement.dataset.theme==='2023-v2';
  function clearLiverpoolV2() {
    $('broadcast').dataset.v2Reaction='false';$('broadcast').dataset.v2Awarded='false';$('broadcast').dataset.v2Media='true';$('broadcast').dataset.v2Settled='false';
    for(const el of [$('onAir'),$('countryCard'),$('lv2Hosts'),$('lv2Location')]){el.style.opacity='';el.style.clipPath='';}
    $('lv2MapDot').replaceChildren();$('lv2Location').replaceChildren();
    $('lv2MapDot').style.transform='';$('lv2MapDot').style.opacity='0';$('lv2MapPlane').style.transform='';$('lv2MapBackground').style.opacity='';$('lv2MapBackground').style.clipPath='';
    $('lv2Reaction').replaceChildren();$('countryCard').style.transform='';
    $('lv2TwelveDock').style.clipPath='';$('lv2TwelveInk').style.clipPath='';$('progressText').style.opacity='';
    $('lv2TwelveDock').querySelectorAll('.lv2-dock-heart').forEach(el=>el.remove());
    $('countryCard').style.transformOrigin='';$('countryCard').style.clipPath='';$('lv2Reaction').style.clipPath='';$('mainFlag').style.transform='';
    document.querySelectorAll('.lv2-flying-twelve,.lv2-front,.lv2-ribbon-stack,.lv2-entry-surface,.lv2-rank-echo,.lv2-media-wipe,.lv2-split-edge,.lv2-resting-face').forEach(n=>n.remove());
    document.querySelectorAll('.lv2-bar-entering').forEach(n=>n.classList.remove('lv2-bar-entering'));
  }
  function v2Badge(id,amount,kind='awarded') {
    const row=rows.get(id),tile=row.querySelector('.award-tile'),fill=row.querySelector('.award-fill');
    active.add(id);row.classList.add(kind);tile.textContent=amount;tile.style.opacity='1';tile.style.visibility='';tile.style.clipPath='inset(0)';
    fill.style.clipPath='inset(0)';fill.style.opacity='1';fill.style.visibility='';return tile;
  }
  function v2PrepareMap(voter) {
    if(!voter||isMobile()||!v2Visible())return;
    const camera=window.ESCLiverpoolV2Geography.camera(voter.id);
    if(!camera)return;
    // The map is hidden between juries. Decode the next region there
    // so starting the country cue doesn't also parse a 2 MB vector map.
    const image=$('lv2MapImage');
    if(image.dataset.region===voter.id)return camera;
    image.dataset.region=voter.id;
    image.src='backgrounds/liverpool-v2-map.svg?v=20261209-v2-flow#svgView(viewBox('+camera.viewBox.map(n=>n.toFixed(5)).join(',')+'))';
    if(image.decode)image.decode().catch(()=>{});
    return camera;
  }
  function v2Map(voter,clock,camera) {
    if(!camera||isMobile()||!v2Visible())return Promise.resolve(true);
    const plane=$('lv2MapPlane'),dot=$('lv2MapDot'),label=$('lv2Location');
    $('lv2MapBackground').style.opacity='1';$('lv2MapBackground').style.clipPath='inset(0)';
    const path=liverpoolV2.mapFrames(camera);
    plane.style.transform=path[0].transform;
    dot.style.left=`${camera.initialMarker[0]/19.2}%`;dot.style.top=`${camera.initialMarker[1]/10.8}%`;
    dot.style.width=dot.style.height=`${1.2/camera.planeEnd.scale}cqw`;dot.style.opacity='0';
    dot.dataset.longitude=String(camera.location[0]);dot.dataset.latitude=String(camera.location[1]);
    label.textContent=window.ESCLiverpoolV2Geography.cities[voter.id] || voter.name;label.style.left=`${(camera.marker[0]+liverpoolV2.cityGap)/19.2}%`;label.style.top=`${camera.marker[1]/10.8}%`;
    label.style.fontSize=liverpoolV2.locationSize(label.textContent,camera.marker[0])+'cqw';
    if(reduced){plane.style.transform=path.at(-1).transform;dot.style.opacity='1';return Promise.resolve(true);}
    // f709. The beacon starts while the final total is still resolving.
    const dotFrames=[0,.09,.24,.4,.57,.71,.85,.92,.98,1].map(scale=>({
      transform:'translate(-50%,-50%) scale('+scale+')',opacity:1
    }));
    return Promise.all([
      clock.animate(plane,path,{duration:liverpoolV2.timing.map,easing:'linear',commitStyles:false}),
      clock.animate(dot,dotFrames,{delay:83000/30,duration:300,easing:'linear',commitStyles:false})
    ]).then(done=>!done.includes(false));
  }
  async function v2Country(voter,colours,clock,token,opening) {
    if(!v2Visible()||isMobile()||reduced)return opening();
    const stage=document.createElement('div');stage.className='lv2-country-transition';stage.setAttribute('aria-hidden','true');
    const field=document.createElement('canvas');field.className='lv2-country-field';
    const layers=liverpoolV2.countryLayers(colours);
    // Bound the full-screen hearts' fill cost on high-DPI displays.
    const bounds=$('broadcast').getBoundingClientRect();
    const ratio=Math.min(2,window.devicePixelRatio||1,2560/Math.max(1,bounds.width));
    field.width=Math.ceil(bounds.width*ratio);field.height=Math.ceil(bounds.height*ratio);
    const ctx=field.getContext('2d');
    const title=document.createElement('div');title.className='lv2-country-title';title.style.fontSize=liverpoolV2.titleSize(voter.name)+'cqw';
    const ink=document.createElement('span');ink.textContent=voter.name;
    const face=document.createElement('span');face.className='lv2-country-title-face';face.textContent=voter.name;
    const plate=document.createElement('i');plate.className='lv2-country-plate';
    title.append(plate,ink,face);stage.append(field,title);$('broadcast').append(stage);
    const t=liverpoolV2.timing,f=liverpoolV2.countryFrames();
    const options={duration:t.country,easing:'linear',commitStyles:false};
    const paint=Promise.all([
      clock.animate(field,[{opacity:1},{opacity:1}],{...options,duration:2500,
        onFrame:ms=>liverpoolV2.paintCountry(ctx,field.width,field.height,layers,ms)}),
      clock.animate(title,f.title,options),
      clock.animate(plate,f.plate,options),
      clock.animate(face,f.face,options)
    ]);
    try {
      // Share the curtain's native timeline, including speed changes.
      if(!await clock.animate(stage,[],{duration:t.swap,commitStyles:false})||token!==runToken)return false;
      const open=opening();const painted=await paint;stage.remove();return !painted.includes(false)&&await open&&token===runToken;
    }finally{stage.remove();}
  }
  const v2FlagPath=liverpoolV2.flagFrames(),v2TwelvePath=liverpoolV2.ribbonFrames();
  async function v2EntrySurface(parent,clock,token,{colours,cue,lead=0}) {
    const surface=document.createElement('span');surface.className='lv2-entry-surface';surface.setAttribute('aria-hidden','true');
    if(cue)surface.style.left='0';
    if(cue?.right)surface.style.transform='scale(-1,-1)';
    parent.append(surface);
    try {
      const done=await liverpoolV2.paintEntry(surface,clock,{colours,cue,lead});
      if(!done||token!==runToken)return false;
      if(cue)parent.style.backgroundColor='var(--v2-plate)';
      else parent.classList.remove('lv2-list-entering');
      return true;
    }finally{surface.remove();}
  }
  async function v2ListIn(row,clock,token,delay,colours) {
    const name=row.querySelector('.broadcast-small-name'),total=row.querySelector('.broadcast-small-total');
    const badge=row.querySelector('.broadcast-small-badge'),flag=row.querySelector('.broadcast-small-flag');
    const ink=document.createElement('span');ink.className='lv2-list-point-ink';ink.textContent=badge.textContent;badge.replaceChildren(ink);
    // Start all nine rows on the same compositor frame. During each native
    // delay, every child holds its own concealed pose, including the ink.
    row.classList.add('lv2-list-entering');row.style.opacity='1';
    const cue=(element,frames,at,duration,easing='linear')=>{
      Object.assign(element.style,frames[0]);
      return clock.animate(element,frames,{duration,delay:delay+at,easing,commitStyles:false});
    };
    const result=await Promise.all([
      v2EntrySurface(row,clock,token,{colours,lead:delay}),
      cue(flag,v2FlagPath,5000/30,8000/30),
      cue(name,liverpoolV2.boardNameFrames(),600,600,'cubic-bezier(.33,.37,.67,.71)'),
      cue(badge,[{clipPath:'inset(100% 0 0)'},{clipPath:'inset(0)'}],26000/30,7000/30,'ease-in-out'),
      cue(ink,[
        {clipPath:'inset(50% 0)',transform:'translate3d(0,9%,0)'},
        {clipPath:'inset(31% 0)',transform:'translate3d(0,3%,0)'},
        {clipPath:'inset(0)',transform:'translate3d(0,0,0)'}
      ],34000/30,300,'ease-out'),
      cue(total,[{clipPath:'inset(50% 0)'},{clipPath:'inset(0)'}],38500/30,5000/30,'cubic-bezier(.45,0,.85,.7)')
    ]);
    return !result.includes(false)&&token===runToken;
  }
  async function v2MediaIn(clock,token) {
    const parent=$('onAir'),card=$('countryCard'),host=$('lv2Hosts'),dot=$('lv2MapDot'),label=$('lv2Location');
    const text=label.textContent,frames=liverpoolV2.mediaFrames(),wipe=document.createElement('div');
    wipe.className='lv2-media-wipe';parent.append(wipe);
    const yellow=document.createElement('span'),blue=document.createElement('span'),ring=document.createElement('i');
    yellow.style.background='var(--v2-yellow)';blue.style.background='var(--v2-blue)';wipe.append(yellow,blue);
    ring.className='lv2-map-ring';dot.append(ring);
    const run=(el,path,start,length)=>{
      Object.assign(el.style,path[0]);
      return clock.animate(el,path,{delay:start*1000/30,duration:length*1000/30,easing:'linear',commitStyles:false});
    };
    const layers=['blue','pink','yellow'].map(colour=>{
      const ink=document.createElement('span');ink.style.color='var(--v2-'+colour+')';ink.textContent=text;return ink;
    });
    label.replaceChildren(...layers);
    // The city appears in three passes. The first two have trailing masks.
    const city=(starts,ends)=>starts.map((x,i)=>({clipPath:'inset(0 '+(100-ends[i])+'% 0 '+x+'%)'}));
    const pass=frames.blue.concat(frames.clear.slice(1));
    $('broadcast').dataset.v2Media='true';
    try{
      const moves=[
        run(ring,[{opacity:0,transform:'scale(.8)'},{offset:.32,opacity:.8,transform:'scale(1.4)'},{opacity:0,transform:'scale(2.8)'}],6,21),
        run(layers[0],city([0,0,0,0,0,0,40,75,82,88,92,95,97,99,100],[0,2,40,78,86,92,96,98,100,100,100,100,100,100,100]),11,14),
        run(layers[1],city([0,0,0,0,0,4,42,80,91,96,100],[0,3,42,80,90,94,97,100,100,100,100]),19,10),
        run(layers[2],city([0,0,0,0,0,0,0,0],[0,2,10,48,85,94,99,100]),22,7),
        run(yellow,frames.yellow,16,9),
        run(yellow,[{opacity:1,easing:'steps(1,end)'},{opacity:0}],34,1),
        run(blue,pass,26,22),
        // Keep the picture hidden until yellow covers every pixel. Remove
        // yellow only when blue is across, before the leading edge clears.
        run(card,[{opacity:0},{opacity:1}],25,1),
        run(host,frames.hosts,31,18),
        clock.animate($('lv2MapBackground'),[{clipPath:'inset(0)'},{clipPath:'inset(0 0 44.5% 71.25%)'}],{duration:900,delay:1100,easing:liverpoolV2.timing.ease,commitStyles:false})
      ];
      return !(await Promise.all(moves)).includes(false)&&token===runToken;
    }finally{
      wipe.remove();ring.remove();
      if(token===runToken)label.textContent=text;
    }
  }
  async function v2RibbonSweep(body,clock,token) {
    const stack=document.createElement('span');stack.className='lv2-ribbon-stack';stack.setAttribute('aria-hidden','true');
    body.append(stack);
    try {
      const done=await Promise.all(liverpoolV2.ribbonLayers().map(({colour,delay,duration})=>{
        const sheet=document.createElement('span');sheet.className='lv2-ribbon';sheet.style.background=colour;
        sheet.style.transform='translate3d(-110%,0,0)';stack.append(sheet);
        return clock.animate(sheet,v2TwelvePath,{duration,delay:liverpoolV2.timing.washStart+delay,easing:'linear',commitStyles:false});
      }));
      if(done.includes(false)||token!==runToken)return false;
      const fill=body.querySelector('.award-fill');fill.style.opacity='1';fill.style.clipPath='inset(0)';
      return true;
    }finally{stack.remove();}
  }
  async function v2BoardIn(row,index,clock,token) {
    const t=liverpoolV2.timing;
    row.classList.add('lv2-bar-entering');
    const name=row.querySelector('.country-name'),total=row.querySelector('.score-total'),flag=row.querySelector('.flag-slot');
    name.style.clipPath='inset(0 100% 0 0)';total.style.opacity='0';flag.style.opacity='0';
    const cue=liverpoolV2.boardEntry(index,track.geometry.rowsPerColumn);
    // Prepare every entrance before any travelling bar starts. Native delays
    // avoid allocating new ribbon layers on later frames of the transfer.
    row.style.opacity='1';
    const done=await Promise.all([
      v2EntrySurface(row.querySelector('.row-body'),clock,token,{cue}),
      clock.animate(name,liverpoolV2.boardNameFrames(),{duration:cue.nameDuration,delay:cue.name,easing:'linear',commitStyles:false}),
      clock.animate(flag,v2FlagPath,{duration:8000/30,delay:cue.flag,easing:'linear',commitStyles:false}),
      clock.animate(total,liverpoolV2.totalFrames(),{duration:t.number,delay:cue.total,easing:'linear',commitStyles:false})
    ]);
    row.classList.remove('lv2-bar-entering');
    if(done.includes(false)||token!==runToken)return false;
    name.style.clipPath=flag.style.clipPath=total.style.clipPath='';
    flag.style.opacity=total.style.opacity='';return true;
  }
  async function v2SettleBoard(clock,token,visible) {
    const t=liverpoolV2.timing,faces=[];
    try {
      const fades=order.flatMap((country,index)=>{
        if(active.has(country.id)||!visible.has(country.id))return [];
        const face=document.createElement('span');face.className='lv2-resting-face';face.setAttribute('aria-hidden','true');
        rows.get(country.id).querySelector('.row-body').append(face);faces.push(face);
        const column=Math.floor(index/track.geometry.rowsPerColumn);
        return [clock.animate(face,[{opacity:0},{opacity:1}],{duration:t.settle,delay:t.settleDelay+column*t.settleColumn,easing:'linear',commitStyles:false})];
      });
      if((await Promise.all(fades)).includes(false)||token!==runToken)return false;
      if(v2Visible()){
        $('broadcast').dataset.v2Settled='true';
        rows.forEach(row=>{row.querySelector('.row-body').style.backgroundColor='';});
      }
      return true;
    }finally{faces.forEach(face=>face.remove());}
  }
  async function v2Reorder(clock,token,recipient=null,twelve=false,conceptDuration=0) {
    if(conceptDuration?!mv2Visible()&&!bv2.visible():!v2Visible())return batchReorder(clock,token,conceptDuration||liverpoolV2.timing.move);
    const next=ranked(),mobile=isMobile(),moves=[],echoes=[],wrapped=[];
    const positions=new Map(order.map((c,i)=>[c.id,i]));
    const start=positions.get(recipient),end=recipient?next.findIndex(c=>c.id===recipient):0;
    // 14th to 13th crosses almost a whole screen. Budget for physical
    // travel as well as the number of ranks a custom result climbs.
    const slots=track.geometry.rowsPerColumn;
    const distance=recipient?Math.max(Math.abs(start-end),mobile?0:Math.abs(start%slots-end%slots)):1;
    // The source shows a one-place swap. Longer custom climbs need more
    // travel time, without slowing the measured 433 ms swap.
    const step=conceptDuration||liverpoolV2.timing.move;
    const duration=step+Math.min(500,Math.max(0,distance-1)*28);
    // The displaced bar yields first. Its two halves share a single delay
    // at a column wrap. The recipient crosses in front three frames later.
    const motion={duration,delay:twelve?liverpoolV2.timing.rankLead:0,easing:'linear',commitStyles:false};
    try {
      // The new leader is already blue beneath the award. Dissolve the
      // previous leader to its resting colour before the rank swap ends.
      if(bv2.visible()&&phase==='public'&&next[0].id!==order[0].id){
        const cover=document.createElement('span');
        cover.className='bv2-row-leader';
        rows.get(order[0].id).querySelector('.row-body').append(cover);
        echoes.push(cover);
        moves.push(clock.animate(cover,[{opacity:0},{opacity:0,offset:.48},{opacity:1}],motion));
      }
      for(let to=0;to<next.length;to++){
        const id=next[to].id,from=positions.get(id);if(from===to)continue;
        const row=rows.get(id);row.style.zIndex=id===recipient?'8':active.has(id)?'5':'2';
        const yieldFrames=frames=>liverpoolV2.displacement(frames,from,to,start,end,step,duration);
        if(!mobile&&id!==recipient&&Math.abs(from-to)===1&&Math.floor(from/track.geometry.rowsPerColumn)!==Math.floor(to/track.geometry.rowsPerColumn)){
          const bleed=bv2.visible()?10:mv2Visible()?6:0;
          const wrap=liverpoolV2.wrapFrames(track,from,to,bleed),echo=row.cloneNode(true);
          echo.classList.add(bv2.visible()?'bv2-rank-echo':conceptDuration?'mv2-rank-echo':'lv2-rank-echo');
          echo.setAttribute('aria-hidden','true');
          echo.style.transform=wrap.incoming[0].transform;echo.style.clipPath=wrap.incoming[0].clipPath;
          $('scoreboard').append(echo);echoes.push(echo);wrapped.push(row);
          moves.push(clock.animate(row,yieldFrames(wrap.outgoing),motion),clock.animate(echo,yieldFrames(wrap.incoming),motion));
        }else{
          const delay=motion.delay+(twelve&&id===recipient?liverpoolV2.timing.recipientLag:0);
          moves.push(clock.animate(row,yieldFrames(liverpoolV2.rankFrames(track,from,to,mobile)),{...motion,delay}));
        }
      }
      if((await Promise.all(moves)).includes(false)||token!==runToken)return false;
      order=next;layout();wrapped.forEach(row=>{row.style.clipPath='';});return true;
    }finally{echoes.forEach(el=>el.remove());}
  }
  async function v2DockIn(clock,token) {
    // 31.03s: magenta grows left to right. The numeral follows three frames
    // behind it. The tiny hearts leave the edge as the footer resolves.
    const dock=$('lv2TwelveDock'),ink=$('lv2TwelveInk'),progress=$('progressText');
    const frames=[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)'}];
    dock.style.clipPath=ink.style.clipPath=frames[0].clipPath;
    const moves=[dock,ink].map(async(el,i)=>{
      const ok=await clock.animate(el,frames,{delay:1430+i*100,duration:200,easing:'linear',commitStyles:false});
      // Even inset(0) clips all hearts that drift outside the dock.
      if(ok&&token===runToken)el.style.clipPath='';
      return ok;
    });
    moves.push(clock.animate(progress,[{opacity:0},{opacity:1}],{delay:1760,duration:480,easing:'linear',commitStyles:false}));
    const sparks=[];
    for(let i=0;i<14;i++){
      const heart=document.createElement('i'),angle=i*2.4,dx=Math.cos(angle),dy=Math.sin(angle);
      const edge=50/Math.max(Math.abs(dx),Math.abs(dy));
      heart.className='lv2-dock-heart';heart.style.opacity='0';
      heart.style.left=`${48+dx*edge}%`;heart.style.top=`${46+dy*edge}%`;
      dock.append(heart);sparks.push(heart);
      const reach=2.2+i%4*.55;
      moves.push(clock.animate(heart,[
        {opacity:0,transform:'translate3d(0,0,0) scale(.35)'},
        {opacity:.85,offset:.23},
        {opacity:0,transform:`translate3d(${dx*reach}cqw,${dy*reach}cqw,0) scale(${.8+i%3*.25})`}
      ],{delay:1650+i*62,duration:1150,easing:'ease-out',commitStyles:false}));
    }
    try{
      return !(await Promise.all(moves)).includes(false)&&token===runToken;
    }finally{sparks.forEach(el=>el.remove());}
  }
  function straightFirstNine(awards){
    return track.geometry.rowsPerColumn>=9&&awards.every(([id],i)=>order[i]?.id===id);
  }
  async function expandLiverpoolV2(awards,clock,token) {
    const t=liverpoolV2.timing,compact=v2Visible()&&!isMobile()&&$('broadcast').dataset.broadcastView==='compact';
    const origins=compact?new Map([...broadcastRows].map(([id,row])=>[id,row.getBoundingClientRect()])):new Map();
    awards.forEach(([id,p])=>{scores[id]+=p;numberTo(id,scores[id]);v2Badge(id,p);});
    if(!compact){clearBroadcastInset();$('broadcast').dataset.v2Settled='true';return v2Reorder(clock,token);}
    order=ranked();layout();
    $('broadcast').dataset.broadcastView='expanding';$('scoreboard').setAttribute('aria-hidden','false');$('scoreboard').inert=false;
    // Read every endpoint once, before hiding/writing any of the moving rows.
    const ends=new Map([...rows].map(([id,row])=>[id,row.getBoundingClientRect()]));
    // With a scrollable roster, prepare the visible rows plus a row of
    // overscan. Awarded bars must travel even if their target is offscreen.
    const board=$('scoreboard').getBoundingClientRect(),visible=new Set();
    ends.forEach(({top,height},id)=>{
      if(track.geometry.rowsPerColumn<=track.geometry.visibleRows ||
        (top+2*height>=board.top && top-height<=board.top+board.height))visible.add(id);
    });
    rows.forEach(row=>{row.style.opacity='0';});
    const grouped=straightFirstNine(awards);
    const batch=clock.entranceBatch();
    const settled=v2SettleBoard(batch,token,visible),underlays=[];
    // At 29.65s the lettering retracts first, then the dot and hosts.
    // Keep the compact poses through the wipe. The nine rows leave at 30.15s.
    const close=[{clipPath:'inset(0 0% 0 0)'},{clipPath:'inset(0 100% 0 0)'}];
    const moves=[
      v2DockIn(clock,token),
      clock.animate($('lv2Location'),close,{duration:225,delay:35,easing:t.ease,commitStyles:false}),
      clock.animate($('lv2MapDot'),[{transform:'translate(-50%,-50%) scale(1)'},{transform:'translate(-50%,-50%) scale(0)'}],{duration:150,delay:210,easing:t.ease,commitStyles:false}),
      clock.animate($('lv2Hosts'),[close[0],{offset:.25,clipPath:'inset(0 1% 0 0)'},{offset:.5,clipPath:'inset(0 10% 0 0)'},{offset:.75,clipPath:'inset(0 51% 0 0)'},close[1]],{duration:t.hostOut,delay:50,easing:'linear',commitStyles:false}),
      clock.animate($('lv2MapBackground'),[{opacity:1},{opacity:0}],{duration:200,delay:335,easing:'linear',commitStyles:false})
    ];
    order.forEach((country,index)=>{
      const row=rows.get(country.id),origin=origins.get(country.id),base=track.transformAt(index,false),end=ends.get(country.id);
      if(!origin){
        if(visible.has(country.id))moves.push(v2BoardIn(row,index,batch,token));
        else row.style.opacity='1';
        return;
      }
      // The two waves pass beneath the flying awards, including the
      // spaces they'll land in. No flag, duplicate score or label here.
      if(visible.has(country.id)){
        const slot=document.createElement('div'),face=document.createElement('span');
        slot.className='lv2-empty-slot';slot.setAttribute('aria-hidden','true');
        slot.style.transform=base;face.className='lv2-empty-face';
        slot.append(face);$('scoreboard').append(slot);underlays.push(slot);
        const cue=liverpoolV2.boardEntry(index,track.geometry.rowsPerColumn);
        moves.push(v2EntrySurface(face,batch,token,{cue}));
      }
      const ordinal=[...broadcastRows.keys()].indexOf(country.id);
      const frames=liverpoolV2.listTransfer(base,origin,end,grouped?ordinal:-1);
      // One matching-sized permanent face holds at the compact pose before
      // its native delay, travels, then stays at the landing. No timed DOM
      // swaps or texture creation while the other bars are in flight.
      row.style.transform=frames[0].transform;row.style.opacity='1';row.style.zIndex='7';
      broadcastRows.get(country.id).style.opacity='0';
      moves.push(clock.animate(row,frames,{duration:t.board,delay:t.boardLead+ordinal*t.boardStagger,easing:'linear',commitStyles:false}));
    });
    try{
      if((await Promise.all(moves)).includes(false)||token!==runToken)return false;
      clearBroadcastInset();layout();syncBackdrop();return await settled&&token===runToken;
    }finally{underlays.forEach(slot=>slot.remove());}
  }
  async function v2Split(clock,token) {
    // The flag and its caption travel as one rigid unit. Only the windows
    // change shape, so even a square flag never stretches or changes size.
    const blue=document.createElement('div');blue.className='lv2-split-edge';
    $('onAir').append(blue);
    const frames=liverpoolV2.splitFrames(),wipe={duration:400,easing:'linear',commitStyles:false};
    // The split selector positions both final windows. Cover that layout
    // immediately, even before the compositor has sampled the first frame.
    $('countryCard').style.clipPath=frames.upper[0].clipPath;
    $('lv2Reaction').style.clipPath=frames.lower[0].clipPath;
    $('mainFlag').style.transform='translate3d(0,0,0)';
    blue.style.clipPath=frames.blue[0].clipPath;
    try{
      const done=await Promise.all([
        clock.animate($('mainFlag'),[{transform:'translate3d(0,0,0)'},{transform:'translate3d(0,-22.47191%,0)'}],{duration:400,easing:liverpoolV2.timing.ease,commitStyles:false}),
        clock.animate($('countryCard'),frames.upper,wipe),
        clock.animate($('lv2Reaction'),frames.lower,wipe),
        clock.animate(blue,frames.blue,wipe),
        clock.animate(blue,[],{duration:liverpoolV2.timing.reaction,commitStyles:false})
      ]);
      if(done.includes(false)||token!==runToken)return false;
      $('countryCard').style.clipPath='';$('mainFlag').style.transform='';$('lv2Reaction').style.clipPath='';
      return true;
    }finally{blue.remove();}
  }
  async function v2Twelve(id,clock,token) {
    const row=rows.get(id),t=liverpoolV2.timing,total=row.querySelector('.score-total');
    if(v2Visible()){
      panelFlag($('lv2Reaction'),byId(id));
      $('broadcast').dataset.v2Reaction='true';
    }
    if(v2Visible()&&!isMobile()&&!reduced&&!await v2Split(clock,token))return false;
    // A resize or theme change during the split can remove the flight path.
    if(v2Visible()&&!isMobile()&&!reduced){
      // Fly directly to the permanent points column. The source never stops
      // over the country name or adds a second horizontal leg.
      const frame=$('broadcast').getBoundingClientRect(),start=$('lv2TwelveDock').getBoundingClientRect(),end=row.querySelector('.award-tile').getBoundingClientRect();
      const {width,height}=end,x=end.left,y=end.top,sx=start.width/width,sy=start.height/height;
      const flyer=document.createElement('span');flyer.className='lv2-flying-twelve';flyer.setAttribute('aria-hidden','true');
      const ink=document.createElement('span');ink.className='lv2-flight-ink';ink.textContent='12';flyer.append(ink);
      Object.assign(flyer.style,{left:`${(x-frame.left)/frame.width*100}%`,top:`${(y-frame.top)/frame.height*100}%`,width:`${width/frame.width*100}%`,height:`${height/frame.height*100}%`});
      const flightFrames=liverpoolV2.flight(start.left+start.width/2-x-width/2,start.top+start.height/2-y-height/2,sx,sy),inkFrames=liverpoolV2.flightInk(sx,sy,flightFrames);
      // Establish the dock pose before attaching. No frame may expose the
      // replacement at its landing point before native animations start.
      flyer.style.transform=flightFrames[0].transform;ink.style.transform=inkFrames[0].transform;
      $('broadcast').append(flyer);$('broadcast').dataset.v2Awarded='true';
      // Prepare the sweep and score mask with the carrier. No timer creates
      // or measures new layers while the tile is moving across the board.
      const tile=v2Badge(id,12,'twelve');tile.style.opacity='0';row.querySelector('.award-fill').style.opacity='0';
      // Start the score cue with the flight. Chaining a wall timer to
      // the landing otherwise adds a refresh interval to the three-frame gap.
      const scoreCue=clock.animate(row,[],{duration:t.flight+t.totalWait,commitStyles:false});
      try {
        if((await Promise.all([
          clock.animate(flyer,flightFrames,{duration:t.flight,easing:'linear',commitStyles:false}),
          clock.animate(ink,inkFrames,{duration:t.flight,easing:'linear',commitStyles:false}),
          v2RibbonSweep(row.querySelector('.row-body'),clock,token),
          clock.animate(total,[{opacity:1},{opacity:0}],{delay:t.totalOut-1000/30,duration:1000/30,easing:'linear',commitStyles:false})
        ])).includes(false)||token!==runToken)return false;
        row.querySelector('.award-tile').style.opacity='1';
      }finally{flyer.remove();}
      // The score resolves under the ribbon, then opens vertically. Keeping
      // the name live avoids a one-frame blank during the colour handoff.
      if(!await scoreCue||token!==runToken)return false;
      // Commit count and points together so final-jury ties use countback.
      scores[id]+=12;juryCount++;numberTo(id,scores[id]);
      const resolved=await Promise.all([
        clock.animate(total,liverpoolV2.totalFrames(),{duration:t.number,easing:'linear',commitStyles:false}),
        v2Reorder(clock,token,id,true)
      ]);
      return !resolved.includes(false)&&token===runToken;
    }
    // The dock is also spent when reduced motion or mobile skips the flight.
    $('broadcast').dataset.v2Awarded='true';
    v2Badge(id,12,'twelve');
    if(!await lisbonCount(id,12,clock,token,t.number)||token!==runToken)return false;
    juryCount++;
    return v2Reorder(clock,token,id);
  }
  async function performLiverpoolV2(event,token,clock,linked) {
    const t=liverpoolV2.timing,voter=contest.voters[event.index],ballot=contest.juryVotes[voter.id];
    // The concept uses its own ink for the German handoff (f605).
    const colours=voter.id==='de'?['#e1da29','#b01b19','#000']:liverpool.countryColours(voter.id);
    if(event.type==='jury-small'||event.type==='jury-board'){
      const awards=Object.entries(ballot).filter(([,p])=>p<12).sort((a,b)=>b[1]-a[1]);
      if(event.type==='jury-small'){
        const camera=v2PrepareMap(voter);
        const opening=async()=>{
          if(token!==runToken)return false;
          onAirJury=event.index;clearInset();clearAwards();$('broadcast').dataset.v2Overview='false';phase='jury';setFeatured(voter,'Liverpool 2023 V2',contest.format==='combined'?'NATIONAL VOTE':'NATIONAL JURY');
          $('countryCaption').textContent=voter.name;buildBroadcastInset(ballot,'2023-v2');$('broadcast').dataset.v2Media=String(isMobile()||reduced);updateProgress();tone('small');
          const mapFlight=v2Map(voter,clock,camera);
          // Tie the first sweep to the mask clock, including pause and rate changes.
          const lead=isMobile()||reduced ? clock.wait(t.readLead) :
            clock.animate($('lv2MapBackground'),[],{duration:t.intro,commitStyles:false});
          if(!await lead||token!==runToken)return false;
          if((await Promise.all(awards.map(([id],i)=>broadcastRows.has(id)?v2ListIn(broadcastRows.get(id),clock,token,liverpoolV2.listDelay(i),colours):Promise.resolve(true)))).includes(false))return false;
          if(!isMobile()&&!reduced&&v2Visible()&&$('broadcast').dataset.broadcastView==='compact'){
            if((await Promise.all([mapFlight,v2MediaIn(clock,token)])).includes(false)||token!==runToken)return false;
          }else $('broadcast').dataset.v2Media='true';
          return await clock.wait(t.read)&&token===runToken;
        };
        if(!await (linked?opening():v2Country(voter,colours,clock,token,opening)))return;
        if(!isMobile()&&v2Visible()&&$('broadcast').dataset.broadcastView==='compact'){
          pendingBoard={type:'jury-board',index:event.index};setStatus(`${voter.name} · 1–8 and 10 points revealed · N to show the scoreboard`);return;
        }
      }
      if(!await expandLiverpoolV2(awards,clock,token))return;
      pendingBoard=null;setStatus(`${voter.name} · 1–8 and 10 points awarded · 12 points next`);
    }else if(event.type==='jury-twelve'){
      const id=Object.keys(ballot).find(id=>ballot[id]===12);focusAward(id);tone('twelve');
      if(!await v2Twelve(id,clock,token)||token!==runToken)return;
      v2PrepareMap(contest.voters[event.index+1]);
      focusAward(id);
      if(!await clock.wait(t.awardHold)||token!==runToken)return;
      if(!await retireJuryAwards(clock,token,t.retire,true))return;
      setStatus(`${voter.name} · 12 points to ${byId(id).name} · ${juryCount}/${contest.voters.length} juries`);
    }
  }
  async function performLiverpoolV2Public(event,token,clock) {
    // The reference has no televote. Adapt its blue overview, pink recipient
    // and yellow score plates, while retaining the contest's reveal order.
    clearInset();clearAwards();const id=event.id,amount=contest.televoteTotals[id],t=liverpoolV2.timing;
    focusAward(id);setFeatured(byId(id),'Public vote','PUBLIC POINTS',amount);tone('public');
    const tile=v2Badge(id,amount,'public-active'),fill=rows.get(id).querySelector('.award-fill');
    if(amount>=1000)tile.dataset.wide='true';else delete tile.dataset.wide;
    // The mask tracks the bottom of the row, including fractional mobile heights.
    const rise=[{transform:'translate3d(0,100%,0)',clipPath:'inset(0 0 100% 0)'},
                {transform:'translate3d(0,0,0)',clipPath:'inset(0 0 0% 0)'}];
    const cue={duration:520,easing:t.ease,commitStyles:false};
    if((await Promise.all([clock.animate(fill,liverpoolV2.entrance(),cue),clock.animate(tile,rise,cue)])).includes(false)||token!==runToken)return;
    if(!await clock.wait(600)||token!==runToken)return;
    if(!await lisbonCount(id,amount,clock,token,380))return;
    revealed.add(id);publicCount++;if(!await v2Reorder(clock,token,id))return;
    focusAward(id);if(!await clock.wait(t.hold)||token!==runToken)return;
    if(!await retireJuryAwards(clock,token,t.retire,true))return;
    setStatus(`${byId(id).name} · ${amount} public points · ${scores[id]} total`);
  }

  // Rietveld's Malmö concept. The compact faces are previews. Only the
  // permanent board commits an award, even if a theme or viewport changes.
  function mv2Visible(){return document.documentElement.dataset.theme==='2024-v2';}
  function clearMV2(){
    const stage=$('broadcast');
    if(!stage.dataset.mv2View)return;
    if(stage.dataset.mv2View==='compact'||stage.dataset.mv2View==='expanding'){
      mv2Map.clear();
      $('mv2Compact').replaceChildren();
      $('scoreboard').inert=false;$('scoreboard').setAttribute('aria-hidden','false');
    }
    stage.dataset.mv2View='overview';stage.dataset.mv2Split='false';
    $('mv2Recipient').replaceChildren();
    for(const id of ['mv2HostWindow','mv2Side','mv2Progress','mv2Jury','mv2Recipient','mv2Lights']){
      const style=$(id).style;style.transform='';style.opacity='';style.clipPath='';
    }
  }
  function prepareMV2Map(voter){
    if(voter&&mv2Visible()&&!isMobile()&&!reduced)mv2Map.prepare(voter,window.ESCLiverpoolV2Geography,contest.voters);
  }
  function mv2Delegation(voter){
    prepareMV2Map(voter);
    panelFlag($('mv2Jury'),voter);
    const city=mv2Map.cityName(voter,window.ESCLiverpoolV2Geography);
    $('mv2Locator').textContent=city&&city!==voter.name?`${city}, ${voter.name}`:voter.name;
  }
  function mv2Cue(clock,node,frames,duration,delay=0,easing='linear'){
    const {offset,...initial}=frames[0];
    Object.assign(node.style,initial);
    return clock.animate(node,frames,{duration,delay,easing,commitStyles:false});
  }
  function lv2OverviewEnabled(){return v2Visible()&&!isMobile()&&!reduced&&order.length<=26;}
  function mv2OverviewEnabled(){
    return mv2Visible()&&!isMobile()&&!reduced&&order.length<=26;
  }
  async function mv2List(voter,awards,clock,token){
    const stage=$('broadcast'),list=$('mv2Compact'),host=$('mv2HostWindow');
    const geo=window.ESCLiverpoolV2Geography;
    stage.dataset.mv2View='compact';refreshGeometry();layout();
    $('scoreboard').inert=true;$('scoreboard').setAttribute('aria-hidden','true');
    syncBackdrop();updateProgress();
    const cues=[];
    if(!reduced){
      // Source f1043. A single camera surface turns out of the map,
      // then returns above the two groups of small awards at f1237.
      cues.push(mv2Map.open(voter,clock,geo,liverpool.countryColours(voter.id),themedFlagSource('2024-v2',voter.id),contest.voters));
      cues.push(mv2Map.panels(host,$('mv2Side'),$('mv2Progress'),clock));
    }
    awards.forEach(([id,p],i)=>{
      const row=rows.get(id).cloneNode(true);
      row.removeAttribute('role');row.removeAttribute('aria-label');row.style.transform='none';
      row.classList.add('awarded');row.style.left=i<5?'0':'52.071%';row.style.top=(i%5)*21.428571+'%';
      const tile=row.querySelector('.award-tile');tile.style.clipPath='inset(0)';tile.style.opacity='1';tile.textContent=p;
      const total=row.querySelector('.score-total');
      total.textContent=String(scores[id]+p);total.dataset.digits=String(total.textContent.length);
      list.append(row);
    });
    const batch=clock.entranceBatch();
    if(!reduced)awards.forEach(([,p],i)=>{
      cues.push(mv2.compact(list.children[i],p,batch,141*mv2.frame+mv2.compactDelay(p)));
    });
    const ok=await Promise.all(cues);
    if(token!==runToken||ok.includes(false))return false;
    mv2Map.clear();
    return true;
  }
  async function mv2Board(awards,clock,token){
    const stage=$('broadcast'),list=$('mv2Compact'),board=$('scoreboard');
    const detailed=mv2Visible()&&!isMobile()&&!reduced&&stage.dataset.mv2View==='compact';
    const origins=new Map();
    if(detailed)for(const row of list.children)origins.set(row.dataset.country,row.getBoundingClientRect());
    for(const [id,p] of awards){
      scores[id]+=p;numberTo(id,scores[id]);v2Badge(id,p);
    }
    list.replaceChildren();board.inert=false;board.setAttribute('aria-hidden','false');
    if(!detailed){
      if(mv2Visible()){stage.dataset.mv2View='board';refreshGeometry();layout();}
      syncBackdrop();return batchReorder(clock,token,570);
    }
    stage.dataset.mv2View='expanding';order=ranked();layout();
    // Read all measurements together before starting any compositor work.
    const grouped=straightFirstNine(awards);
    const bounds=board.getBoundingClientRect(),scrollTop=board.scrollTop,batch=clock.entranceBatch();
    const ends=order.map(c=>rows.get(c.id).getBoundingClientRect());
    const moves=[
      window.ESCMalmoV2Lights.play($('mv2Lights'),clock),
      mv2.hostOut($('mv2HostWindow'),clock)
    ];
    order.forEach(({id},index)=>{
      const origin=origins.get(id),end=ends[index],row=rows.get(id);
      if(origin){
        const points=Number(row.querySelector('.award-tile').textContent);
        row.style.zIndex=String(6+points);
        const base=track.transformAt(index,false);
        const path=liverpoolV2.listTransfer(base,origin,end,grouped?index:-1,true);
        moves.push(mv2.transfer(row,base,path,clock,points));
      }else if(end.top+2*end.height>=bounds.top&&end.top-end.height<bounds.top+bounds.height){
        moves.push(mv2.incoming(row,batch,mv2.incomingDelay(index,track.geometry.rowsPerColumn,Math.floor(scrollTop/(end.height*75.5/60))||0)));
      }
    });
    if((await Promise.all(moves)).includes(false)||token!==runToken)return false;
    if(mv2Visible())stage.dataset.mv2View='board';
    syncBackdrop();layout();return true;
  }
  async function performMV2(event,token,clock,linked){
    const voter=contest.voters[event.index],ballot=contest.juryVotes[voter.id];
    if(event.type==='jury-small'||event.type==='jury-board'){
      const awards=Object.entries(ballot).filter(([,p])=>p<12).sort((a,b)=>b[1]-a[1]);
      if(event.type==='jury-small'){
        clearInset();clearAwards();phase='jury';onAirJury=event.index;
        setFeatured(voter,'Malmö 2024 V2',contest.format==='combined'?'NATIONAL VOTE':'NATIONAL JURY');
        mv2Delegation(voter);tone('small');
        if(!linked&&!isMobile()&&mv2Visible()){
          if(!await mv2List(voter,awards,clock,token))return;
          if(!isMobile()&&mv2Visible()&&$('broadcast').dataset.mv2View==='compact'){
            pendingBoard={type:'jury-board',index:event.index};
            setStatus(`${voter.name} · 1–8 and 10 points revealed · N to show the scoreboard`);return;
          }
        }
      }
      if(!await mv2Board(awards,clock,token))return;
      pendingBoard=null;setStatus(`${voter.name} · 1–8 and 10 points awarded · 12 points next`);return;
    }
    const id=Object.keys(ballot).find(id=>ballot[id]===12),row=rows.get(id);
    focusAward(id);tone('twelve');
    const commit=()=>{
      if(token!==runToken)return;
      juryCount++;scores[id]+=12;numberTo(id,scores[id]);v2Badge(id,12,'twelve');
    };
    if(mv2Visible()){
      panelFlag($('mv2Recipient'),byId(id));$('broadcast').dataset.mv2Split='true';
    }
    if(mv2Visible()&&!isMobile()&&!reduced){
      row.style.zIndex='9';
      const split=mv2Cue(clock,$('mv2Recipient'),mv2.splitFrames(true),26*mv2.frame,22*mv2.frame);
      const jury=mv2Cue(clock,$('mv2Jury'),mv2.splitFrames(false),26*mv2.frame,22*mv2.frame);
      if((await Promise.all([split,jury,mv2.twelve(row,clock,commit)])).includes(false)||token!==runToken)return;
    }else commit();
    if(!await v2Reorder(clock,token,id,false,620))return;
    focusAward(id);
    if(mv2Visible()&&!isMobile()&&!reduced){
      // Sweden stays first in the film. A custom climb finishes before
      // the same twelve frames of stillness and the camera turn.
      if(!await clock.wait(12*mv2.frame)||token!==runToken)return;
      if(mv2Visible()&&!isMobile()){
        const stage=$('broadcast');
        const camera=[$('broadcastContent'),$('mv2Side'),$('mv2Progress')];
        const light=window.ESCMalmoV2Lights.play($('mv2Lights'),clock,'close');
        const show=mv2.close(stage,camera,clock,mv2Map.plane,byId(id),voter,panelFlag,()=>{
          if(token!==runToken)return;
          clearAwards();
          prepareMV2Map(contest.voters[event.index+1]);
        });
        if((await Promise.all([light,show])).includes(false)||token!==runToken)return;
      }
    }else if(!await clock.wait(860)||token!==runToken)return;
    if(!await retireJuryAwards(clock,token,320,true))return;
    setStatus(`${voter.name} · 12 points to ${byId(id).name} · ${juryCount}/${contest.voters.length} juries`);
  }
  // The Basel V2 cut only retires the current ballot. Reset and
  // changes of theme still use the full board cleanup.
  function clearBV2Badges(){
    for(const id of active)clearRowAward(id);
  }
  function bv2Delegation(voter){
    const city=voter.id==='ch'?'Basel':mv2Map.cityName(voter,window.ESCLiverpoolV2Geography);
    bv2.delegation(voter,city,contest.format==='combined',onAirJury,contest.voters.length,flag);
  }
  function bv2OverviewEnabled(){return bv2.visible()&&!isMobile()&&!reduced&&order.length<=26;}
  function bv2Preview(id,p){
    const row=rows.get(id).cloneNode(true);
    row.removeAttribute('role');row.removeAttribute('aria-label');row.style.transform='none';
    row.classList.add('awarded');
    const tile=row.querySelector('.award-tile'),total=row.querySelector('.score-total');
    tile.style.clipPath='inset(0)';tile.style.opacity='1';tile.textContent=p;
    total.textContent=String(scores[id]+p);total.dataset.digits=String(total.textContent.length);
    return row;
  }
  async function bv2Board(awards,clock,token){
    const stage=$('broadcast'),list=$('bv2List'),board=$('scoreboard');
    const detailed=bv2.visible()&&!isMobile()&&!reduced&&stage.dataset.bv2View==='compact'&&order.length<=26;
    const origins=new Map();
    if(detailed)Array.from(list.children).forEach((row,i)=>{
      const {left,top}=row.getBoundingClientRect();
      origins.set(row.dataset.country,{left,top,column:i<5?0:1});
    });
    for(const [id,p] of awards){
      scores[id]+=p;numberTo(id,scores[id]);v2Badge(id,p);
    }
    list.replaceChildren();board.inert=false;board.setAttribute('aria-hidden','false');
    if(!detailed){
      if(bv2.visible()){stage.dataset.bv2View='board';refreshGeometry();layout();}
      syncBackdrop();return batchReorder(clock,token,570);
    }
    stage.dataset.bv2View='expanding';order=ranked();layout();syncBackdrop();
    if(!await bv2.board(stage,clock,order.map(c=>rows.get(c.id)),origins,track)||token!==runToken)return false;
    if(bv2.visible())stage.dataset.bv2View='board';
    layout();return true;
  }
  async function performBV2(event,token,clock,linked){
    const stage=$('broadcast'),voter=contest.voters[event.index],ballot=contest.juryVotes[voter.id];
    if(event.type==='jury-small'||event.type==='jury-board'){
      const awards=Object.entries(ballot).filter(([,p])=>p<12).sort((a,b)=>b[1]-a[1]);
      if(event.type==='jury-small'){
        clearInset();clearAwards();phase='jury';onAirJury=event.index;
        setFeatured(voter,'Basel 2025 V2',contest.format==='combined'?'NATIONAL VOTE':'NATIONAL JURY');
        bv2Delegation(voter);tone('small');syncBackdrop();updateProgress();
        if(!linked&&!isMobile()&&bv2.visible()){
          if(!await bv2.compact(stage,clock,awards,bv2Preview,reduced)||token!==runToken)return;
          if(!isMobile()&&bv2.visible()&&stage.dataset.bv2View==='compact'){
            pendingBoard={type:'jury-board',index:event.index};
            setStatus(`${voter.name} · 1–8 and 10 points revealed · N to show the scoreboard`);return;
          }
        }
      }
      if(!await bv2Board(awards,clock,token))return;
      pendingBoard=null;setStatus(`${voter.name} · 1–8 and 10 points awarded · 12 points next`);return;
    }
    const id=Object.keys(ballot).find(id=>ballot[id]===12),row=rows.get(id);
    const commit=()=>{
      if(token!==runToken)return;
      if(bv2.visible())$('bv2Twelve').style.visibility='hidden';
      juryCount++;scores[id]+=12;numberTo(id,scores[id]);v2Badge(id,12,'twelve');
    };
    focusAward(id);tone('twelve');
    if(bv2.visible()&&!isMobile()&&!reduced){
      row.style.zIndex='9';
      if(!await bv2.twelve(stage,clock,row,commit)||token!==runToken)return;
    }else commit();
    if(!await v2Reorder(clock,token,id,false,620))return;
    focusAward(id);
    if(!await clock.wait(36*bv2.frame)||token!==runToken)return;
    if(bv2.visible()){
      if(!await bv2.reaction(stage,clock,byId(id),voter,flag,liverpool.countryColours(id),clearBV2Badges,isMobile()||reduced)||token!==runToken)return;
    }
    if(active.size&&!await retireJuryAwards(clock,token,320,true))return;
    setStatus(`${voter.name} · 12 points to ${byId(id).name} · ${juryCount}/${contest.voters.length} juries`);
  }
  async function performConceptPublic(event,token,clock){
    const id=event.id,amount=contest.televoteTotals[id],row=rows.get(id);
    if(bv2.visible())clearBV2Badges();else clearAwards();
    focusAward(id);tone('public');setFeatured(byId(id),'Public vote','PUBLIC POINTS',amount);
    // Hand off the total while the points face covers the entire bar.
    // The original rank and flag stay put until the badge has landed.
    const commit=()=>{
      if(token!==runToken)return;
      scores[id]+=amount;numberTo(id,scores[id]);
      const tile=v2Badge(id,amount,'public-active');
      tile.dataset.wide=String(amount>=1000);
      revealed.add(id);publicCount++;
    };
    if(reduced)commit();
    else{
      row.style.zIndex='9';
      const turn=bv2.visible()?window.ESCBaselV2Motion.publicAward(row,clock,commit):mv2.publicAward(row,amount,clock,commit,isMobile());
      if(!await turn||token!==runToken)return;
    }
    if(!await v2Reorder(clock,token,id,false,720))return;
    focusAward(id);
    if(!await clock.wait(800)||token!==runToken||!await retireJuryAwards(clock,token,340,true))return;
    setStatus(`${byId(id).name} · ${amount} public points · ${scores[id]} total`);
  }

  async function performLiverpool(event,token,clock) {
    const t=liverpool.timing,voter=contest.voters[event.index],ballot=contest.juryVotes[voter.id];
    if(event.type==='jury-small'||event.type==='jury-board'){
      const awards=Object.entries(ballot).filter(([,p])=>p<12).sort((a,b)=>a[1]-b[1]);
      if(event.type==='jury-small'){
        const opening=async()=>{
          if(token!==runToken)return false;
          onAirJury=event.index;clearInset();updateProgress();
          phase='jury';clearAwards();setFeatured(voter,'Liverpool 2023 theme',(contest.format==='combined'?'NATIONAL VOTE':'NATIONAL JURY'));
          $('countryCaption').textContent=voter.name;buildBroadcastInset(ballot,'2023');tone('small');
          if(!await clock.wait(t.intro)||token!==runToken)return false;
          if((await Promise.all(awards.map(async([id,p],i)=>{
            const row=broadcastRows.get(id);
            if(row&&!await liverpoolBarIn(row,clock,token,t.listIn,i*t.listStagger))return false;
            $('pointsTray').children[points.indexOf(p)].classList.add('used');return true;
          }))).includes(false)||token!==runToken)return false;
          return await clock.wait(t.listRead)&&token===runToken;
        };
        if(!await (event.index>0?liverpoolCountryTransition(voter,clock,token,opening):opening()))return;
        if($('broadcast').dataset.broadcastView==='compact'){
          pendingBoard={type:'jury-board',index:event.index};
          setStatus(`${voter.name} · 1–8 and 10 points revealed · N to show the scoreboard`);return;
        }
      }
      const awardsOnEntry=!isMobile()&&document.documentElement.dataset.theme==='2023'&&$('broadcast').dataset.broadcastView==='compact';
      if(!await expandLiverpool(clock,token,awardsOnEntry?awards:[]))return;
      if(!await clock.wait(t.boardRead)||token!==runToken)return;
      if(!awardsOnEntry&&(await Promise.all(awards.map(async([id,p])=>{
        const tile=liverpoolBadge(id,p);
        return (await Promise.all([
          clock.animate(tile,[{transform:'translate3d(70%,0,0)',opacity:0},{transform:'translate3d(0,0,0)',opacity:1}],{duration:t.badgeIn,easing:t.easing}),
          lisbonCount(id,p,clock,token,t.count)
        ])).every(Boolean);
      }))).includes(false)||token!==runToken)return;
      if(!awardsOnEntry&&(!await clock.wait(t.read)||token!==runToken))return;
      if(!await liverpoolReorder(clock,token,t.move))return;
      pendingBoard=null;setStatus(`${voter.name} · 1–8 and 10 points awarded · 12 points next`);
    }else if(event.type==='jury-twelve'){
      const id=Object.keys(ballot).find(id=>ballot[id]===12),row=rows.get(id);
      focusAward(id);tone('twelve');row.style.zIndex='6';
      // Award/total resolve under the last portion of the moving type.
      const resolve=async()=>{
        if(!await clock.wait(reduced?0:1200)||token!==runToken)return false;
        liverpoolBadge(id,12);row.classList.add('twelve');
        return lisbonCount(id,12,clock,token,160);
      };
      if((await Promise.all([liverpoolTwelve(id,clock,token),resolve()])).includes(false)||token!==runToken)return;
      $('pointsTray').lastElementChild.classList.add('used');juryCount++;
      if(!await liverpoolReorder(clock,token,t.move,null,id))return;
      focusAward(id);if(!await clock.wait(t.hold)||token!==runToken)return;
      if(!await retireJuryAwards(clock,token,t.retire,true))return;
      setStatus(`${voter.name} · 12 points to ${byId(id).name} · ${juryCount}/${contest.voters.length} juries`);
    }
  }
  async function completeLiverpoolPublic(id,clock,token) {
    if(reduced||document.documentElement.dataset.theme!=='2023')return true;
    const row=rows.get(id),layer=document.createElement('div');
    layer.className='liverpool-completion row-body';layer.setAttribute('aria-hidden','true');
    const body=document.createElement('div');body.className='liverpool-completion-face';body.style.opacity='0';
    const name=document.createElement('span');name.className='country-name';window.ESCScoreLettering.set(name,countryLabel(byId(id)));
    const total=document.createElement('span');total.className='score-total';total.textContent=String(scores[id]);total.dataset.digits=String(String(scores[id]).length);total.style.opacity='0';
    body.append(name);layer.append(body,total);row.append(layer);row.classList.add('liverpool-completing');
    // The broadcast dissolves the plate and lettering together while the
    // unchanged flag stays above it. The cap follows its own measured ramp.
    const frames=liverpool.completionFrames();
    const done=(await Promise.all([
      clock.animate(body,frames.face,{duration:liverpool.publicTiming.complete,easing:'linear'}),
      clock.animate(total,frames.cap,{duration:liverpool.publicTiming.complete,easing:'linear'})
    ])).every(Boolean);
    // Keep the fully dissolved face until clearRowAward commits the identical
    // completed style underneath, then remove both in the same paint frame.
    return done&&token===runToken;
  }
  async function performLiverpoolPublic(event,token,clock) {
    const t=liverpool.publicTiming,id=event.id,amount=contest.televoteTotals[id],country=byId(id);
    clearAwards();focusAward(id);setFeatured(country,country.song,'THE PUBLIC GIVES',amount);
    $('countryCaption').textContent=country.name;$('broadcast').dataset.liverpoolPublicReaction='true';
    $('broadcast').dataset.liverpoolPublicOrdinal=String(publicCount+1);updateProgress();tone('public');
    const row=rows.get(id),tile=liverpoolBadge(id,amount),before=scores[id],frames=liverpool.publicFrames();
    row.classList.remove('awarded');row.classList.add('public-active','liverpool-public-revealing');row.style.zIndex='6';
    const cover=document.createElement('span');cover.className='liverpool-score-cover';cover.setAttribute('aria-hidden','true');
    cover.style.clipPath=frames.cover[0].clipPath;row.append(cover);
    tile.style.transform=frames.badge[0].transform;tile.style.opacity='0';
    if(!await clock.wait(t.intro)||token!==runToken)return;
    const resolve=async()=>{
      if(!await clock.wait(reduced?0:t.swap)||token!==runToken)return false;
      scores[id]=before+amount;numberTo(id,scores[id]);return true;
    };
    if((await Promise.all([
      clock.animate(cover,frames.cover,{duration:t.reveal,easing:'linear'}),
      clock.animate(tile,frames.badge,{duration:t.reveal,easing:'linear'}),resolve()
    ])).includes(false)||token!==runToken)return;
    cover.remove();row.classList.remove('liverpool-public-revealing');
    revealed.add(id);publicCount++;
    if(!await clock.wait(t.read)||token!==runToken)return;
    if(!await liverpoolReorder(clock,token,t.move,id))return;
    focusAward(id);if(!await clock.wait(t.hold)||token!==runToken)return;
    // Retire with the same bowed white face, preserving the country and total.
    row.classList.add('liverpool-public-revealing');cover.style.clipPath=frames.retire[0].clipPath;row.append(cover);
    if(!await clock.animate(cover,frames.retire,{duration:t.retire,easing:'linear'})||token!==runToken)return;
    if(!await completeLiverpoolPublic(id,clock,token))return;
    clearRowAward(id);$('broadcast').dataset.liverpoolPublicReaction='false';setStatus(`${country.name} · ${amount} public points · ${scores[id]} total`);
  }

  async function batchReorder(clock, token, duration=680, easing='cubic-bezier(.22,.61,.36,1)') {
    const next=ranked();
    if(next.every((c,i)=>c.id===order[i].id)){layout();return true;}
    // The simulator has no camera cut to conceal a wholesale rank change.
    // Keep the existing rows moving continuously into their new positions.
    const moves=next.flatMap((country,to)=>{
      const from=order.findIndex(old=>old.id===country.id);
      return from===to?[]:[clock.animate(rows.get(country.id),track.buildReorderFrames(from,to,isMobile()),{duration,easing})];
    });
    if((await Promise.all(moves)).includes(false)||token!==runToken)return false;
    order=next;layout();
    return true;
  }
  async function moveAward(id, clock, token) {
    const t=phase==='jury'?timing.jury:timing.publicVote;
    const next=ranked(), from=order.findIndex(c=>c.id===id), to=next.findIndex(c=>c.id===id);
    if(from===to){order=next;layout();return true;}
    const row=rows.get(id), body=row.querySelector('.row-body'), mobile=isMobile();
    // Only the name/total layer is erased. The points square stays in place.
    // Both the outgoing and incoming white sweeps run left to right in 2016.
    const closed=await Promise.all([
      clock.animate(body,[{clipPath:'inset(0)'},{clipPath:'inset(0 0 0 100%)'}],{duration:t.erase,easing:'linear'}),
      sweep(row,clock,t.erase)
    ]);
    if(closed.includes(false)||token!==runToken)return false;
    if(!await clock.wait(t.tail)||token!==runToken)return false;
    const travel=track.travelDuration(from,to,mobile);
    const moving=[clock.animate(row,track.buildTileFrames(from,to,mobile),{duration:travel,easing:t.easing})];
    next.forEach((c,newIndex)=>{
      if(c.id===id)return;
      const oldIndex=order.findIndex(old=>old.id===c.id);if(oldIndex===newIndex)return;
      moving.push(clock.animate(rows.get(c.id),track.buildNeighborFrames(from,to,oldIndex,newIndex,mobile),{duration:travel,easing:t.easing}));
    });
    if((await Promise.all(moving)).includes(false)||token!==runToken)return false;
    order=next;layout();
    if(t.settle&&(!await clock.wait(t.settle)||token!==runToken))return false;
    const start=row.querySelector('.flag-slot').offsetWidth/row.offsetWidth*100;
    const opened=await Promise.all([
      clock.animate(body,[{clipPath:`inset(0 ${100-start}% 0 0)`},{clipPath:'inset(0)'}],{duration:t.reopen,easing:'linear'}),
      sweep(row,clock,t.reopen,start)
    ]);
    return !opened.includes(false)&&token===runToken;
  }
  async function retirePublicAward(id,clock,token) {
    const row=rows.get(id), tile=row.querySelector('.award-tile'), fill=row.querySelector('.award-fill');
    const osloResult=document.documentElement.dataset.theme==='2010';
    if(!osloResult)row.classList.add('public-done');
    if(!await clock.wait(timing.publicVote.retireDelay)||token!==runToken)return false;
    const fading=[tile,fill].map(el=>clock.animate(el,[{opacity:1},{opacity:0}],{duration:timing.publicVote.retire,easing:'linear'}));
    if(document.documentElement.dataset.theme==='2009'){
      fading.push(clock.animate(row.querySelector('.flag-image'),[{opacity:0},{opacity:1}],
        {duration:timing.publicVote.retire,easing:'linear',commitStyles:false}));
    }
    if(osloResult){
      const cue={duration:timing.publicVote.retire,easing:'linear',commitStyles:false};
      fading.push(clock.animate(row.querySelector('.flag-image'),[{opacity:0},{opacity:1}],cue),
        clock.animate(row.querySelector('.row-body'),[{backgroundColor:'transparent'},{backgroundColor:'#831954'}],cue));
    }
    const results=await Promise.all(fading);
    if(results.includes(false)||token!==runToken)return false;
    if(osloResult){
      row.classList.add('public-done');
      row.querySelector('.row-body').style.backgroundColor='';
    }
    row.classList.remove('public-active');active.delete(id);
    tile.style.clipPath='inset(0 100% 0 0)';tile.style.opacity='';
    fill.style.clipPath='inset(0 100% 0 0)';fill.style.opacity='1';
    return true;
  }
  function updateProgress() {
    const current = phase === 'jury' ? juryCount : publicCount, total = phase === 'jury' ? contest.voters.length : contest.contestants.length;
    $('progressText').textContent = phase === 'jury' ? ['2019','2018','2017','2016','2015','2014','2012','2011','2010','2009'].includes(document.documentElement.dataset.theme)?`${onAirJury+1} of ${total} ${document.documentElement.dataset.theme==='2009'?'Countries Voting':'countries voting'}`:`${current} of ${total} countries voted` : `${current} of ${total} public scores revealed`;
    if(phase==='jury'&&v2Visible())$('progressText').textContent=`${current} of ${total}\ncountries voted`;
    if(phase==='public'&&v2Visible())$('progressText').textContent=`${current} of ${total}\npublic scores`;
    if(phase==='jury'&&document.documentElement.dataset.theme==='2018'){const n=onAirJury+1,suffix=n%100>=11&&n%100<=13?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th');const ordinal=document.createElement('sup');ordinal.textContent=suffix;if(total>=100)ordinal.className='lisbon-long-count';$('progressText').replaceChildren(document.createTextNode(String(n)),ordinal,document.createTextNode(` OF ${total} COUNTRIES VOTING`));}
    if(phase==='jury'&&['2021','2022'].includes(document.documentElement.dataset.theme)){const n=onAirJury+1,suffix=n%100>=11&&n%100<=13?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th');$('progressText').textContent=`${n}${suffix} of ${total} countries`;}
    if(phase!=='final'&&document.documentElement.dataset.theme==='2023'){const n=phase==='jury'?onAirJury+1:Number($('broadcast').dataset.liverpoolPublicOrdinal)||Math.max(1,publicCount),suffix=n%100>=11&&n%100<=13?'TH':({1:'ST',2:'ND',3:'RD'}[n%10]||'TH');$('progressText').textContent=`${n}${suffix} OF ${total} COUNTRIES`;}
    if(document.documentElement.dataset.theme==='2024'&&phase!=='final'){const n=phase==='jury'?onAirJury+1:Number($('broadcast').dataset.malmo24PublicOrdinal)||1,suffix=n%100>=11&&n%100<=13?'TH':({1:'ST',2:'ND',3:'RD'}[n%10]||'TH');$('progressText').textContent=`${n}${suffix} OF ${total} COUNTRIES`;}
    if(document.documentElement.dataset.theme==='2025'&&phase==='jury')$('progressText').textContent=`${onAirJury+1} of ${total} countries`;
    if(document.documentElement.dataset.theme==='2025'&&phase==='public'){const n=Number($('broadcast').dataset.baselPublicOrdinal)||1,suffix=n%100>=11&&n%100<=13?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th');$('progressText').textContent=`${n}${suffix} of ${total} countries`;}
    if(phase==='public'&&$('broadcast').dataset.jurySummary==='true'&&['2023','2024','2025'].includes(document.documentElement.dataset.theme)){
      $('progressText').textContent=`Jury leader · ${scores[order[0].id]} points`;
    }
    if(phase==='jury'&&document.documentElement.dataset.theme==='2013')$('progressText').textContent=`${onAirJury+1} of ${total} countries voting`;
    if(phase==='final'&&contest.format==='combined')$('progressText').textContent=`${contest.voters.length} of ${contest.voters.length} countries voted`;
    if(mv2Visible()){
      const jury=phase==='jury'&&$('broadcast').dataset.mv2View!=='overview';
      const count=jury?onAirJury+1:current;
      $('mv2Count').textContent=`${count} of ${total}`;
      $('mv2Unit').textContent=jury?'countries':phase==='jury'?'countries voted':'public scores';
      $('mv2Progress').style.setProperty('--mv2-angle',`${360*count/total}deg`);
    }
    $('progressFill').style.width = `${(phase==='jury'&&['2009','2013','2016'].includes(document.documentElement.dataset.theme)?onAirJury+1:current)/total*100}%`;
    $('timelineFill').style.width = `${cursor/events.length*100}%`;
    $('phaseLabel').textContent = phase === 'jury' ? contest.format==='combined'?'NATIONAL VOTING':'JURY VOTING' : phase === 'final' ? 'FINAL RESULT' : 'PUBLIC VOTE';
    $('skip').textContent = phase === 'jury'&&contest.format!=='combined' ? 'Skip to televote' : 'Show final result';
  }
  function tone(kind,theme=phase==='jury'?ballotTheme:document.documentElement.dataset.theme) {
    if(!sound) return;
    soundPlayer.play(theme,kind).catch(()=>{sound=false;soundPlayer.disable();$('sound').textContent='Sound unavailable';$('sound').setAttribute('aria-pressed','false');});
  }
  // A recap never goes in the ballot array. It can only run between
  // completed awards, using the board exactly as the audience saw it.
  function canRecap() {
    return document.documentElement.dataset.theme==='asc' && !isMobile() && contest &&
      !heldRace && !pendingBoard && (phase==='jury' ? juryCount>0 &&
        ['jury-small','public-start','winner'].includes(events[cursor]?.type) :
        phase==='public' && publicCount>0 && events[cursor]?.type==='public');
  }
  function raceDue() {
    if(lastRace===cursor || !canRecap())return false;
    if(phase==='public')return order.length-publicCount===5;
    const total=contest.voters.length;
    // The two jury checkpoints coincide for fields of 10 or 11 voters.
    return juryCount<total && (juryCount===Math.ceil(total/2) || total-juryCount===5);
  }
  function updateRaceControl() {
    const recap=$('race');
    recap.hidden=document.documentElement.dataset.theme!=='asc' || isMobile();
    recap.disabled=busy || !canRecap();
    const next=$('next'),returning=!!heldRace&&!busy;
    $('playbackHint').hidden=!!heldRace;
    next.classList.toggle('primary',returning);
    next.classList.toggle('secondary',!returning);
    if(!busy && contest)next.textContent=returning?'Return to scoreboard':pendingBoard?'Show scoreboard':raceDue()?'Show top five':'Next reveal';
  }
  function requestRecap() {
    if(busy || !canRecap())return;
    motion.cancel();
    motion.resume();
    advance(true);
  }
  function updateControls() {
    updateRaceControl();
    const imported=contest?.mode==='upload';
    $('theme').disabled=imported;
    if(imported)$('theme').title='Imported state ballots use the Atlantic City scoreboard.';
    else if(!queuedTheme)$('theme').title='';
    $('studioButton').disabled=imported;
    if(!contest){for(const id of ['play','next','skip','restart'])$(id).disabled=true;$('playText').textContent='Start voting';return;}
    $('play').disabled=!!heldRace&&!busy;$('restart').disabled=false;
    const done = cursor >= events.length;
    const running=playing || (busy&&!motion.paused);
    $('playText').textContent = done ? 'Replay voting' : running ? 'Pause' : cursor === 0&&!busy&&!pendingBoard ? 'Start voting' : 'Resume';
    $('play').querySelector('.play-symbol').textContent = running ? 'Ⅱ' : '▶';
    if(busy)$('next').textContent=motion.paused?'Finish reveal':'Next reveal';
    $('next').disabled = (busy&&!motion.paused) || done;
    $('skip').disabled = busy || done;
    $('broadcast').dataset.playback=motion.paused?'paused':busy?'revealing':playing?'playing':'ready';
    syncBackdrop();
  }
  async function perform(event, token, clock) {
    if(event.type === 'jury-small') {
      clearAwards(); const voter = contest.voters[event.index], ballot = contest.juryVotes[voter.id];
      buildBroadcastInset(ballot,'2016');
      phase = 'jury'; setFeatured(voter,'The national jury votes','JURY VOTING');
      $('countryCaption').textContent=voter.name;
      $('detailLabel').textContent='1–8 AND 10 POINTS'; $('detailText').textContent=`The jury of ${voter.name} has voted.`;
      $('lastAwards').replaceChildren();
      const awards = Object.entries(ballot).filter(([,p])=>p<12).sort((a,b)=>a[1]-b[1]);
      const compact=broadcastRows.size>0&&!reduced;
      // The second jury and later calls start the top wipe under the
      // Stockholm flare. Only an unlinked opening needs the lead-in.
      if(!(compact&&event.index)&&(!await clock.wait(420)||token!==runToken))return;
      tone('small');
      const completed=await Promise.all(awards.map(async([id,p],i)=>{
        const slot=awards.length-1-i,offset=timing.small.listStarts[slot];
        if(compact&&offset&&(!await clock.wait(offset)||token!==runToken))return false;
        const chip=$('pointsTray').children[points.indexOf(p)];
        chip.classList.add('used');
        const jobs=[award(id,p,'awarded',clock,token),revealBroadcastSmall(id,clock,token)];
        if(compact){
          const delay=timing.small.listTray[slot]-offset,span=delay+timing.small.listFade;
          jobs.push(clock.animate(chip,[{opacity:1},{opacity:1,offset:delay/span},{opacity:.43}],
            {duration:span,easing:'linear',commitStyles:false}));
        }
        return (await Promise.all(jobs)).every(Boolean);
      }));
      if(completed.includes(false)||token!==runToken)return;
      // The sparkle tail is already part of the time spent reading the list.
      const overlap=compact?timing.small.listGlitter-timing.small.fill:0;
      if(!await clock.wait(timing.small.read-overlap)||token!==runToken)return;
      if(!compact&&!await batchReorder(clock,token))return;
      if(!await clock.wait(timing.small.hold)||token!==runToken)return;
      setStatus(`${voter.name} · 1–8 and 10 points awarded · 12 points next`);
    } else if(event.type === 'jury-twelve') {
      if(!await expandBroadcastInset(clock,token))return;
      // A theme switch can dismiss the compact list before its deferred sort.
      // Settle those nine awards before using the single-recipient 12pt path.
      if(!await batchReorder(clock,token,timing.small.boardRank,timing.small.boardRankEase))return;
      const voter=contest.voters[event.index]; const id=Object.keys(contest.juryVotes[voter.id]).find(id=>contest.juryVotes[voter.id][id]===12); const c=byId(id);
      focusAward(id);
      setFeatured(c,[c.artist,c.song].filter(Boolean).join(' · ')||'Grand Final entry','12 POINTS GO TO',12);
      $('countryCaption').textContent=voter.name;
      $('detailLabel').textContent='DOUZE POINTS'; $('detailText').textContent=`${voter.name} gives 12 points to ${c.name}.`;
      const split=document.documentElement.dataset.theme==='2016'&&!isMobile()?stockholmSplit(voter,clock,token):null;
      if(split&&!reduced&&(!await clock.wait(timing.jury.splitLead)||token!==runToken))return;
      tone('twelve');
      if(!await flyTwelve(id,clock)||token!==runToken)return;
      if(split&&!await split)return;
      if(!await clock.wait(timing.jury.landing)||token!==runToken)return;
      if(!await award(id,12,'twelve',clock,token,!isMobile()))return;
      $('pointsTray').lastElementChild.classList.add('used'); juryCount++;
      if(!await clock.wait(timing.jury.read)||token!==runToken)return;
      if(!await moveAward(id,clock,token))return;
      focusAward(id);
      if(!await clock.wait(timing.jury.hold-timing.jury.retire)||token!==runToken)return;
      if(!await retireJuryAwards(clock,token,timing.jury.retire,true))return;
      setStatus(`${voter.name} · 12 points to ${c.name} · ${juryCount}/${contest.voters.length} juries`);
    } else if(event.type === 'public-start') {
      phase='public'; clearAwards();
      showJuryLeader();
      $('detailLabel').textContent='EUROPE HAS VOTED'; $('detailText').textContent=contest.publicOrderRule==='jury-ascending'?'Public points follow the jury standings, from last to first.':'Public points are announced from lowest to highest.';
      $('pointsTray').style.visibility='hidden';
      setStatus(contest.publicOrderRule==='jury-ascending'?'Public vote · Revealing in reverse jury order':'Public vote · Revealing the lowest public total first');
      if(usesStudio()){
        const scene=studioScene('public-start',null);
        if(window.ESCStudioASC.overviewEnabled(studioMix,scene,$('studioLive'))){
          updateProgress();
          if(await studioCue(scene,clock,token))showStudioBoard();
        }else{
          showStudioBoard();
          await clock.wait(1500);
        }
      }else if(lv2OverviewEnabled()){
        updateProgress();
        await window.ESCLiverpoolV2Overview.enter($('broadcast'),order.map(c=>rows.get(c.id)),
          track.geometry.rowsPerColumn,clock.entranceBatch(),$('progressText'),liverpoolV2);
      }else if(bv2OverviewEnabled()){
        updateProgress();
        await bv2.overview($('broadcast'),clock,order.map(c=>rows.get(c.id)),track.geometry.rowsPerColumn);
      }else if(mv2OverviewEnabled()){
        updateProgress();
        await Promise.all([
          window.ESCMalmoV2Overview.enter(order.map(c=>rows.get(c.id)),clock.entranceBatch(36 * mv2.frame),$('mv2Progress'),mv2),
          window.ESCMalmoV2Lights.play($('mv2Lights'),clock,'overview')
        ]);
      }else await clock.wait(1500);
    } else if(event.type === 'public') {
      clearAwards(); const c=byId(event.id), value=contest.televoteTotals[event.id];
      focusAward(c.id);
      setFeatured(c,c.song,'THE PUBLIC GIVES',value);
      $('countryCaption').textContent=[c.artist,c.name].filter(Boolean).join(' · ');
      $('detailLabel').textContent='TELEVOTING RESULT'; $('detailText').textContent=`${scores[c.id]} jury + ${value} public = ${scores[c.id]+value} points`;
      tone('public');
      if(!await award(c.id,value,'public-active',clock,token))return;
      revealed.add(c.id);publicCount++;
      if(!await clock.wait(timing.publicVote.read)||token!==runToken)return;
      const move=document.documentElement.dataset.theme==='2009'
        ?moscowReorder(clock,token,c.id):moveAward(c.id,clock,token);
      if(!await move)return;
      focusAward(c.id);
      if(!await retirePublicAward(c.id,clock,token))return;
      setStatus(`${c.name} · ${value} public points · ${scores[c.id]} total`);
    } else if(event.type === 'winner') {
      phase='final';
      const custom=usesStudio();
      if(custom)order=ranked();
      else if(!await batchReorder(clock,token))return;
      const winner=order[0];
      focusAward(winner.id);
      setFeatured(winner,[winner.artist,winner.song].filter(Boolean).join(' · ')||'Grand Final winner','WINNER OF EUROVISION',scores[winner.id]);
      $('countryCaption').textContent=contest.mode==='historical'?`${contest.city} ${contest.year}`:'Grand Final';
      $('detailLabel').textContent='FINAL RESULT'; $('detailText').textContent=contest.format==='combined'?`${scores[winner.id]} combined national points`:`${contest.juryTotals[winner.id]} jury points + ${contest.televoteTotals[winner.id]} public points`;
      $('winnerLabel').textContent=contest.mode==='historical'?`${contest.modified?'ALTERNATE WINNER':'WINNER'} · ${contest.city.toUpperCase()} ${contest.year}`:'GRAND FINAL WINNER';
      $('winnerName').textContent=winner.name.toUpperCase();$('winnerInfo').textContent=[winner.artist,`${scores[winner.id]} points`].filter(Boolean).join(' · ');
      $('winnerBanner').style.setProperty('--winner-letters',String(winner.name.length));
      $('winnerBanner').dataset.longName=String(winner.name.length>16);
      $('winnerBanner').hidden=false;
      if(custom){
        // Keep the standard metadata for a later theme switch but animate
        // the visible Studio result, using the same cue as rehearsal.
        if(!await studioCue(studioScene('winner',null),clock,token,'winner'))return;
      }else{
        if(!await clock.animate($('winnerBanner'),[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],{duration:550,easing:'linear'})||token!==runToken)return;
        tone('winner');
      }
      setStatus(`Winner: ${[winner.name,winner.artist,`${scores[winner.id]} points`].filter(Boolean).join(' · ')}`);
      if(!custom)await clock.wait(900);
    }
  }
  // The studio previews and the on-air board share geometry, cues and assets.
  // Only this adapter has access to the contest. A recipe never contains votes.
  function studioScene(kind, voter, awards={}, prior={}, after=order) {
    const ids=list=>list.map(c=>c.id);
    return {kind, voter, awards, prior, phase, reduced, scores, revealed, imported:contest.mode==='upload', combined:contest.format==='combined',
      order:ids(order),after:ids(after),voterIds:ids(contest.voters),entries:new Map(contest.contestants.map(c=>[c.id,c])),
      index:onAirJury,count:phase==='jury'?juryCount:publicCount,voters:contest.voters.length};
  }
  function studioCaller() {
    // Never reveal the next public recipient when entering from another
    // theme. Reconstruct the last completed shot, including a zero award.
    return phase==='jury'?contest.voters[onAirJury]:
      phase==='public'&&publicCount?byId(contest.televoteOrder[publicCount-1]):null;
  }
  function showStudioBoard(prior={}) {
    if(!contest||!usesStudio())return;
    const scene=studioScene(phase==='final'?'winner':'idle',studioCaller(),{},prior);
    window.ESCStudioPlayback.rest($('studioLive'),studioMix,scene,phase==='jury'&&juryCount>onAirJury);
  }
  async function studioCue(scene,clock,token,soundKind) {
    const sound=soundKind?()=>{if(token===runToken)tone(soundKind,'2016');}:null;
    const ok=await window.ESCStudioPlayback.live($('studioLive'),studioMix,scene,clock,sound);
    return ok&&token===runToken;
  }
  async function performStudio(event,token,clock) {
    if(event.type==='race'){
      // The return is a separate presentation step. No ballot, clock or
      // autoplay callback should advance while the host reads the standings.
      if(heldRace){
        setStatus('Returning to the scoreboard');
        if(!await window.ESCStudioASC.dismissRace($('studioLive'),clock) || token!==runToken)return;
        setStatus(heldRace.status);
        heldRace=null;
        showStudioBoard();
      }else{
        const status=$('status').textContent;
        setStatus('State of the Race · Current top five');
        if(await studioCue(studioScene('race',studioCaller()),clock,token)){
          lastRace=cursor;
          heldRace={status};
          setStatus('State of the Race · Press N to return to the scoreboard');
        }
      }
      playing=false;
      return;
    }
    if(event.type==='public-start'||event.type==='winner'){
      await perform(event,token,clock);
      return;
    }
    const board=event.type==='jury-board';
    const jury=event.type==='jury-small'||board,twelve=event.type==='jury-twelve';
    const voter=jury||twelve?contest.voters[event.index]:byId(event.id);
    const ballot=contest.juryVotes[voter.id];
    const lower=()=>Object.fromEntries(Object.entries(ballot).filter(([,p])=>p<12));
    const awards=jury?lower():twelve?Object.fromEntries(Object.entries(ballot).filter(([,p])=>p===12)):
      {[event.id]:contest.televoteTotals[event.id]};
    const id=Object.keys(awards)[0];
    if(jury&&!board){
      clearAwards();
      const combined=contest.format==='combined';
      setFeatured(voter,combined?'The national vote':'The national jury votes',combined?'NATIONAL VOTE':'JURY VOTING');
      $('countryCaption').textContent=voter.name;
    }
    const proposed={...scores};
    for(const [country,points] of Object.entries(awards))proposed[country]+=points;
    const next=engine.rank(contest,proposed,{phase:phase==='jury'?'jury':'final',
      previousOrder:order,juryCount:juryCount+Number(twelve)});
    const kind=jury?'jury':twelve?'twelve':'public';
    const scene=studioScene(kind,voter,awards,twelve?lower():{},next);
    const asc=window.ESCStudioASC;
    const compact=jury&&!board&&!isMobile()&&asc.supports(studioMix,scene);
    if(jury&&!board&&studioMix.intro!=='none'){
      if(compact&&asc.links(studioMix,voter.id))scene.linked=true;
      else if(!await studioCue(studioScene('intro',voter),clock,token))return;
    }
    if(compact||board)scene.part=board?'board':'compact';
    if(!await studioCue(scene,clock,token,board?null:jury?'small':kind))return;
    const awardSummary=contest.mode==='upload'?Object.keys(awards).length+' jury awards':'1–8 and 10 points';
    if(compact){
      pendingBoard={type:'jury-board',index:event.index};
      setStatus(voter.name+' · '+awardSummary+' revealed · N to show the scoreboard');
      return;
    }
    if(board)pendingBoard=null;
    // Commit once after the cue. A cancelled clock can never publish old scores.
    scores=proposed;order=next;
    for(const country of Object.keys(awards))numberTo(country,scores[country]);
    if(jury){
      setStatus(voter.name+' · '+awardSummary+(contest.mode==='upload'?'':' awarded')+' · 12 points next');
    }else if(twelve){
      juryCount++;
      const entry=byId(id);
      setFeatured(entry,[entry.artist,entry.song].filter(Boolean).join(' · '),'12 POINTS GO TO',12);
      $('countryCaption').textContent=voter.name;
      setStatus(voter.name+' · 12 points to '+entry.name+' · '+juryCount+'/'+contest.voters.length+' juries');
    }else{
      publicCount++;revealed.add(id);
      rows.get(id).classList.add('public-done');
      setFeatured(voter,voter.song,'THE PUBLIC GIVES',awards[id]);
      setStatus(voter.name+' · '+awards[id]+' public points · '+scores[id]+' total');
    }
    // Leave a single clean row per entry for manual stops and long pauses.
    // The shared scene retains the backdrop clock, scroll and label fitting.
    if(jury||!queuedTheme)showStudioBoard(jury?awards:{});
  }
  // Only the first cue of a new delegation owns a link. The scoreboard
  // button, later awards, initial draw and televote never replay it.
  function positionJuryLink(){
    if(!isNarrow())return;
    const stage=$('broadcast'),controls=document.querySelector('.control-bar');
    if(!controls)return;
    // Phone scoreboards are often two or more screens tall. Use just the
    // visible part above the sticky controls, including after a scroll.
    const box=stage.getBoundingClientRect();
    const y=Math.max(0,-box.top);
    const bottom=Math.min(box.bottom,controls.getBoundingClientRect().top,window.innerHeight);
    const height=Math.max(1,bottom-box.top-y);
    stage.style.setProperty('--link-top',y+'px');
    stage.style.setProperty('--link-height',height+'px');
  }
  function followJuryLink(){
    const stage=$('broadcast');
    if(!stage.querySelector('.jury-link'))return;
    if(isNarrow())positionJuryLink();
    else{
      stage.style.removeProperty('--link-top');
      stage.style.removeProperty('--link-height');
    }
  }
  window.addEventListener?.('scroll',followJuryLink,{passive:true});
  window.addEventListener?.('resize',followJuryLink);
  function juryLink(event){
    if(reduced||event.type!=='jury-small'||!event.index)return null;
    const phone=window.ESCStudioArt.phoneLink;
    if(isMobile()&&phone.has(ballotTheme))return phone;
    return [window.ESCCopenhagenLink,window.ESCClassicLinks,window.ESCModernLinks,window.ESCLateLinks].find(link=>link.has(ballotTheme));
  }
  async function playJuryLink(link,event,clock,token,open){
    const theme=ballotTheme,stage=$('broadcast'),index=event.index,voter=contest.voters[index];
    let opened=false,opening;
    function handoff(){
      if(opened||token!==runToken)return;
      opened=true;
      // Malmö has another curtain. Its own covered frame changes the counter.
      if(theme==='2024')return;
      onAirJury=index;clearInset();updateProgress();
      // The Basel heart uncovers the live empty panel before the list arrives.
      if(link===window.ESCStudioArt.phoneLink){
        // Hold all the points until the mobile camera returns to the board.
        clearAwards();setFeatured(voter,'National jury','NATIONAL JURY');
        $('countryCaption').textContent=voter.name;
        if(theme==='2024-v2')mv2Delegation(voter);
        if(theme==='2025-v2')bv2Delegation(voter);
      }else if(theme==='2009'||theme==='2010'){
        // Prepare both callers under cover. Only Oslo's studio shot starts
        // inside the wipe. With in-place awards, wait for a clear board.
        prepareClassicJury(voter);
        if(theme==='2010'&&!isMobile())opening=open();
      }else if(theme==='2025')prepareBaselJury(voter,contest.juryVotes[voter.id]);
      else opening=open();
    }
    setStatus(voter.name+' · Next national jury');
    const completed=await link.play({theme,stage,voter,previous:contest.voters[index-1],
      index,total:contest.voters.length,mobile:isMobile(),clock,handoff,
      voters:contest.voters,combined:contest.format==='combined'});
    if(token!==runToken)return;
    if(!completed)throw new Error('Interrupted jury transition for '+theme);
    handoff();
    await (opening||open());
  }
  async function advance(recap=false) {
    if(busy||cursor>=events.length)return;
    busy=true;updateControls();const token=runToken,clock=motion;
    const event=heldRace||recap||raceDue()?{type:'race'}:pendingBoard||events[cursor];
    if(pendingBoard)$('conceptPreview').replaceChildren();
    if(event.type==='jury-small')ballotTheme=document.documentElement.dataset.theme;
    const link=juryLink(event);
    if(event.type==='jury-small'&&!reduced)positionJuryLink();
    if(event.type==='jury-small'&&!link){
      // These transitions change delegation behind the outgoing artwork.
      if(!['2021','2022','2023','2023-v2','2024','2024-v2','2025-v2'].includes(ballotTheme)||event.index===0){
        onAirJury=event.index;clearInset();updateProgress();
      }
    }
    if(!event.type.startsWith('jury-')){
      if(event.type!=='public'||!bv2.visible())clearInset();
      if((mv2Visible()||bv2.visible()||v2Visible()&&event.type==='public-start')&&event.type!=='public'){refreshGeometry();layout();}
    }
    const turinCue=event.type.startsWith('jury-')&&ballotTheme==='2022';
    const bv2Cue=event.type.startsWith('jury-')&&ballotTheme==='2025-v2';
    const mv2Cue=event.type.startsWith('jury-')&&ballotTheme==='2024-v2';
    const malmo24Cue=event.type.startsWith('jury-')&&ballotTheme==='2024';
    const baselCue=event.type.startsWith('jury-')&&ballotTheme==='2025';
    const rotterdamCue=event.type.startsWith('jury-')&&ballotTheme==='2021';
    const liverpoolV2Cue=event.type.startsWith('jury-')&&ballotTheme==='2023-v2';
    const liverpoolCue=event.type.startsWith('jury-')&&ballotTheme==='2023';
    const telavivCue=event.type.startsWith('jury-')&&ballotTheme==='2019';
    const lisbonCue=event.type.startsWith('jury-')&&ballotTheme==='2018';
    const kyivCue=event.type.startsWith('jury-')&&ballotTheme==='2017';
    const publicTheme=document.documentElement.dataset.theme;
    const modernPublic=event.type==='public'&&['2017','2018'].includes(publicTheme);
    const stagedCue=event.type.startsWith('jury-')&&!usesStudio(ballotTheme)&&!['2016','2017','2018','2019','2021','2022','2023','2023-v2','2024','2024-v2','2025','2025-v2'].includes(ballotTheme);
    // Four canonical units keep theme changes from repeating or losing votes.
    // Stockholm consumes 1–7, 8 and 10 in its single opening reveal.
    let consumed=event.type==='jury-board'||event.type==='jury-small'&&!stagedCue?3:1;
    const runCue=()=>(usesStudio(publicTheme)?performStudio(event,token,clock):bv2Cue?performBV2(event,token,clock,!!link):mv2Cue?performMV2(event,token,clock,!!link):
      event.type==='public'&&['2024-v2','2025-v2'].includes(publicTheme)?performConceptPublic(event,token,clock):
      event.type==='public'&&publicTheme==='2023-v2'?performLiverpoolV2Public(event,token,clock):liverpoolV2Cue?performLiverpoolV2(event,token,clock,!!link):['public','public-start'].includes(event.type)&&publicTheme==='2024'?performMalmo24Public(event,token,clock):malmo24Cue?performMalmo24(event,token,clock):event.type==='public'&&publicTheme==='2025'?performBaselPublic(event,token,clock):baselCue?performBasel(event,token,clock,Boolean(link)):event.type==='public'&&publicTheme==='2022'?performTurinPublic(event,token,clock):turinCue?performTurin(event,token,clock):event.type==='public'&&publicTheme==='2021'?performRotterdamPublic(event,token,clock):rotterdamCue?performRotterdam(event,token,clock):event.type==='public'&&publicTheme==='2023'?performLiverpoolPublic(event,token,clock):liverpoolCue?performLiverpool(event,token,clock):event.type==='public'&&publicTheme==='2019'?performTelAvivPublic(event,token,clock):telavivCue?performTelAviv(event,token,clock):modernPublic?performModernPublic(event,token,clock,publicTheme):kyivCue?performKyiv(event,token,clock,!!link):lisbonCue?performLisbon(event,token,clock,!!link):stagedCue?(ballotTheme==='2009'?performMoscow(event,token,clock,!!link):ballotTheme==='2011'?performDusseldorf(event,token,clock):ballotTheme==='2010'?performOslo(event,token,clock,!!link):ballotTheme==='2012'?performBaku(event,token,clock):ballotTheme==='2013'?performMalmo(event,token,clock):performStaged(event,token,clock,Boolean(link))):perform(event,token,clock));
    try {
      if(link)await playJuryLink(link,event,clock,token,runCue);
      else await runCue();
    } catch(error) {console.error(error);if(token!==runToken)return;setStatus('The reveal was interrupted. Restart voting to try again.');playing=false;busy=false;clock.pause();updateControls();return;}
    if(token!==runToken)return;
    if(event.type==='race'||event.type==='jury-small'&&pendingBoard)consumed=0;
    if(ballotTheme==='2014'&&event.type==='jury-small'&&!reduced)
      window.ESCCopenhagenLink.prepare($('broadcast'),contest.voters[event.index+1]);
    cursor+=consumed;busy=false;
    if(event.type==='jury-twelve'||!event.type.startsWith('jury-'))applyQueuedTheme();
    refreshGeometry();layout();updateProgress();
    if(cursor>=events.length)playing=false;
    if(!playing)clock.pause();updateControls();
    const gap=usesStudio(publicTheme)?(pendingBoard?studioMix.hold:window.ESCStudioPlayback.gap):1000;
    if(playing&&await clock.wait(gap)&&token===runToken&&playing)advance();
  }
  function pause() {playing=false;motion.pause();soundPlayer.stop();updateControls();}
  function togglePlay() {
    if(heldRace&&!busy)return;
    if(!contest){openSettings();return;}
    if(playing||(busy&&!motion.paused)){pause();return;}
    if(cursor>=events.length)reset(contest.settings);
    playing=true;
    if(!busy)motion.cancel();
    motion.resume();updateControls();if(!busy)advance();
  }
  function step() {
    if(!contest)return;
    if(busy&&!motion.paused)return;
    playing=false;
    if(!busy)motion.cancel();
    motion.resume();updateControls();if(!busy)advance();
  }
  function removeJuryLinks({keepBackdrop=false}={}){
    if(!keepBackdrop)$('viennaLanding').replaceChildren();
    document.querySelectorAll('.jury-link,.lv2-country-transition').forEach(n=>n.remove());
  }
  function reset(options) {
    soundPlayer.stop();
    runToken++;motion.cancel();motion=new window.ESCMotion.Controller({rate:Number($('speed').value),reduced,commitStyles:false});playing=false;busy=false;
    window.ESCCopenhagenLink.prepare();
    removeJuryLinks();document.querySelectorAll('.flying-tile').forEach(n=>n.remove());
    if(bv2.visible())bv2Art.clear($('broadcast'));
    lastRace=-1;heldRace=null;pendingBoard=null;
    if(options.mode==='upload')queuedTheme='asc';
    applyQueuedTheme();
    clearInset();syncBackdrop(true);onAirJury=0;
    contest=engine.createContest(data,options);refreshGeometry();const {mode,seed}=contest; scores=Object.fromEntries(contest.contestants.map(c=>[c.id,0]));
    order=[...contest.contestants];cursor=0;juryCount=0;publicCount=0;$('broadcast').dataset.malmo24PublicOrdinal='1';$('broadcast').dataset.baselPublicOrdinal='1';$('broadcast').dataset.liverpoolPublicOrdinal='1';phase='jury';active=new Set();revealed=new Set();
    events=contest.voters.flatMap((v,i)=>[{type:'jury-small',index:i},{type:'jury-single',amount:8,index:i},{type:'jury-single',amount:10,index:i},{type:'jury-twelve',index:i}]);
    if(contest.format!=='combined')events.push({type:'public-start'},...contest.televoteOrder.map(id=>({type:'public',id})));
    events.push({type:'winner'});
    $('broadcast').dataset.mv2View='overview';$('broadcast').dataset.v2Overview='true';buildRows();layout();$('scoreboard').scrollTop=0;$('pointsTray').replaceChildren();
    points.forEach(n=>{const el=document.createElement('span');el.className='point-chip';el.textContent=n;$('pointsTray').append(el);});
    $('pointsTray').style.visibility='visible';$('winnerBanner').hidden=true;
    setFeatured(contest.voters[0],mode==='historical'?`${contest.city} ${contest.year}`:'Your contest',(contest.format==='combined'?'NATIONAL VOTE':'NATIONAL JURY'));
    if(bv2.visible())bv2Delegation(contest.voters[0]);
    if(mv2Visible())mv2Delegation(contest.voters[0]);
    if(v2Visible())v2PrepareMap(contest.voters[0]);
    $('countryCaption').textContent=contest.voters[0].name;
    $('detailLabel').textContent='JURY VOTING';$('detailText').textContent=contest.voters[0].name;
    $('lastAwards').replaceChildren();
    $('modeLabel').textContent=mode==='upload'?'ASC · IMPORTED VOTES':mode==='historical'?`${contest.year} ${contest.modified?'WHAT-IF':'REPLAY'}`:'SIMULATED CONTEST';
    const orderStatus=contest.settings.juryOrder==='super-suspense'?' · Super suspense voting order':contest.settings.juryOrder==='suspense'?' · Suspense voting order':'';
    setStatus(mode==='upload'?'ASC · Imported totals · 54 presentation ballots'+orderStatus:mode==='historical'?contest.modified?`Alternate ${contest.year} replay · ${contest.settings.omittedIds.length} omitted · Only their awards redistributed${orderStatus} · Seed: ${seed}`:`Ready · Original ${contest.year} votes${orderStatus||' and voting order'}${contest.year===2019?' · EBU-corrected results':''}`:`Simulation${orderStatus} · Surprises ${contest.settings.surprise}% · Jury/public disagreement ${contest.settings.split}% · Seed: ${seed}`);
    document.documentElement.classList.toggle('reduced-motion',reduced);
    if(usesStudio()){
      window.ESCStudioScene.clear($('studioLive'));
      showStudioBoard();
    }
    motion.pause();updateProgress();updateControls();
  }
  async function skip() {
    if(!contest||busy)return;
    pause();heldRace=null;pendingBoard=null;applyQueuedTheme();
    // The V2 overview is its own ranked entrance. Let public-start clear
    // the jury and position the rows once, before its first visible frame.
    const overview=phase==='jury'&&contest.format!=='combined'&&
      (lv2OverviewEnabled()||mv2OverviewEnabled()||bv2OverviewEnabled());
    if(!overview)clearInset();
    $('broadcast').dataset.v2Overview='false';runToken++;motion.cancel();motion.resume();removeJuryLinks({keepBackdrop:true});
    const token=runToken,clock=motion;busy=true;updateControls();
    if(!overview&&(mv2Visible()||bv2.visible())){refreshGeometry();layout();}
    if(phase==='jury') {
      scores={...contest.juryTotals};juryCount=contest.voters.length;
      if(!overview)clearAwards();
      const custom=usesStudio();
      if(overview||custom)order=ranked();
      contest.contestants.forEach(c=>numberTo(c.id,scores[c.id]));
      if(!overview&&!custom&&!await batchReorder(clock,token))return;
      phase='public';
      cursor=contest.format==='combined'?events.length-1:events.findIndex(event=>event.type==='public-start');
    } else {
      scores=Object.fromEntries(contest.contestants.map(c=>[c.id,contest.juryTotals[c.id]+contest.televoteTotals[c.id]]));
      publicCount=contest.contestants.length;revealed=new Set(contest.contestants.map(c=>c.id));
      clearAwards();
      contest.contestants.forEach(c=>numberTo(c.id,scores[c.id]));
      cursor=events.length-1;
    }
    busy=false;updateProgress();advance();
  }
  const oddsNodes=new Map();
  let draftAppeal={},draftVoterMode='finalists',draftOddsSeed='',draftJuryOrder='suspense',loadingSetup=false,setupStep='countries';
  const setupStorageKey='eurovision-contest-setup-v1';
  const upload=window.ASCUpload.create(data,engine);
  let uploadOrder='original';
  function setupStepTo(step){
    setupStep=step;$('rosterSection').hidden=step!=='countries';$('favouritesPanel').hidden=step!=='favourites';
    $('countriesTab').setAttribute('aria-pressed',String(step==='countries'));$('favouritesTab').setAttribute('aria-pressed',String(step==='favourites'));
    $('setupNext').hidden=step==='favourites'||document.querySelector('input[name="mode"]:checked').value!=='random';
  }
  function filterOdds(){
    const query=String($('oddsSearch').value||'').toLocaleLowerCase().trim();let count=0;
    oddsNodes.forEach((node,id)=>{node.row.hidden=!(node.country.name.toLocaleLowerCase().includes(query)||id.includes(query));if(!node.row.hidden)count++;});
    $('oddsEmpty').hidden=count>0;$('oddsEmpty').textContent=draftFinalistIds.length?'No entrants match that search.':'Add countries on the Countries step to set their favourites.';
  }
  function updateOddsView(){
    const decimal=$('oddsView').value==='decimal';
    oddsNodes.forEach(node=>{node.input.hidden=!decimal;node.level.hidden=decimal;});
    $('oddsColumnTitle').textContent=decimal?'Decimal odds':'Level';
  }
  function marketMap(){return $('oddsMarket').value==='jury'?draftJuryOdds:$('oddsMarket').value==='televote'?draftTelevoteOdds:draftOdds;}
  function marketOdds(){return {...draftOdds,...marketMap()};}
  function setDraftProfile(profile){draftOdds=profile.odds;draftJuryOdds=profile.juryOdds;draftTelevoteOdds=profile.televoteOdds;}
  function refreshOddsSummary(){
    const odds=marketOdds(),shares=engine.oddsShares(odds,draftFinalistIds);
    oddsNodes.forEach((node,id)=>{node.weight.textContent=`${((shares[id]||0)*100).toFixed(1)}%`;node.level.value=engine.oddsTier(Number(odds[id])||draftFinalistIds.length,draftFinalistIds.length);});
    const countries=draftCountries(),favourites=[...countries].sort((a,b)=>odds[a.id]-odds[b.id]).slice(0,3);
    const equal=countries.every(c=>odds[c.id]===odds[draftFinalistIds[0]]);
    $('favouritesSummary').textContent=!countries.length?'':equal?'An even field. Every entrant starts with the same support.':`Leading the field: ${favourites.map(c=>c.name).join(', ')}.`;
    $('setupSummary').textContent=draftFinalistIds.length?`${draftFinalistIds.length} finalists · ${draftVoterIds.length} voting countries`:'Choose your countries';
  }
  function buildOddsEditor(){
    $('oddsRows').replaceChildren();oddsNodes.clear();
    const countries=draftCountries(),sort=$('oddsSort').value,prices=marketOdds(),market=marketMap();
    if(sort==='name')countries.sort((a,b)=>a.name.localeCompare(b.name));
    else if(sort!=='order')countries.sort((a,b)=>prices[a.id]-prices[b.id]||a.name.localeCompare(b.name));
    countries.forEach(country=>{
      const row=document.createElement('tr'),name=document.createElement('td'),odds=document.createElement('td'),weight=document.createElement('td'),appealCell=document.createElement('td');
      flag(country.id,name);name.append(document.createTextNode(country.name));
      const input=document.createElement('input');input.type='number';input.min='1.01';input.max='1000000';input.step='0.01';input.required=true;input.value=prices[country.id];input.dataset.odds=country.id;input.setAttribute('aria-label',`${country.name} decimal odds`);
      const level=document.createElement('select');level.setAttribute('aria-label',`${country.name} favourite level`);
      engine.TIERS.forEach(t=>{const option=document.createElement('option');option.value=t.id;option.textContent=t.label;level.append(option);});
      const fallback=document.createElement('small');fallback.className='odds-inherited';fallback.textContent='From overall';fallback.hidden=$('oddsMarket').value==='overall'||Object.hasOwn(market,country.id);
      const edit=()=>{fallback.hidden=true;$('preset').value='custom';$('oddsValidation').textContent='';updatePresetNote();refreshOddsSummary();};
      input.addEventListener('input',()=>{market[country.id]=Number(input.value);edit();});
      level.addEventListener('change',()=>{market[country.id]=engine.tierOdds(level.value,draftFinalistIds.length);input.value=market[country.id];edit();});
      const appeal=document.createElement('select');appeal.setAttribute('aria-label',`${country.name} appeal`);
      for(const [value,label] of [[0,'Both'],[60,'Jury'],[-60,'Public']]){const option=document.createElement('option');option.value=String(value);option.textContent=label;appeal.append(option);}
      appeal.value=String(draftAppeal[country.id]||0);appeal.addEventListener('change',()=>{draftAppeal[country.id]=Number(appeal.value);});
      odds.append(input,level,fallback);weight.dataset.weight=country.id;appealCell.append(appeal);row.append(name,odds,weight,appealCell);$('oddsRows').append(row);
      oddsNodes.set(country.id,{row,country,input,level,weight,appeal});
    });
    $('marketNote').textContent='Overall, jury and televote odds all apply together. This menu only changes which values you edit. “From overall” means no separate stage price is set.';
    refreshOddsSummary();updateOddsView();filterOdds();
  }
  const archiveGroup=document.createElement('optgroup');archiveGroup.label='Eurovisionworld archived odds';
  Object.keys(engine.oddsArchives).sort((a,b)=>b-a).forEach(year=>{const option=document.createElement('option');option.value=`eurovisionworld-${year}`;option.textContent=`${year} · Eurovisionworld`;archiveGroup.append(option);});
  $('preset').append(archiveGroup);
  function updatePresetNote(){
    const notes={'2016-inspired':'Uses the 2016 results as a starting point; new countries receive neutral support.',even:'Equal starting support. Individual ballots can still differ.',reverse:'The 2016 underdogs lead this field.',random:'A fresh spread of favourites and outsiders, independent of 2016 results.',open:'A close field with no overwhelming favourite.',frontrunner:'One clear favourite faces several strong challengers. Reroll keeps the same odds.',custom:'Your own levels and odds. Adding a country keeps your existing choices.'};
    const archive=engine.getOddsArchive($('preset').value);
    $('archiveTools').hidden=!archive;
    if(archive){
      const matched=draftFinalistIds.filter(id=>Object.hasOwn(archive.odds,id)).length,missing=draftFinalistIds.length-matched;
      $('presetNote').textContent=`${archive.year} archived winner market. Median listed bookmaker price per country. ${matched} of ${draftFinalistIds.length} entrants matched.${missing?` ${missing} unlisted: neutral odds ${archive.neutralOdds.toFixed(2)}.`:''} ${archive.markets.jury&&archive.markets.televote?'Separate jury and televote markets included.':'Overall only: separate jury and televote archives unavailable.'} Works with any theme.`;
      for(const [kind,id] of [['jury','archiveJurySource'],['televote','archiveTeleSource']]){const market=archive.markets[kind];$(id).hidden=!market;if(market)$(id).href=market.source;}
      $('archiveSource').href=archive.source;$('archiveSource').textContent=`View ${archive.year} odds on Eurovisionworld`;
      $('loadArchiveLineup').textContent=`Use ${archive.year} finalists (${archive.finalistIds.length})`;
    }else $('presetNote').textContent=notes[$('preset').value]||notes.custom;
    $('shuffleOdds').hidden=!['random','open','frontrunner'].includes($('preset').value);
    // Leave accepted odds alone on load, restart and seed changes. Offer the
    // new distribution only when the saved draw still identifies the favourite.
    $('rebalanceOdds').hidden=true;
    if($('preset').value==='frontrunner' && draftFinalistIds.length>=11 &&
        !Object.keys(draftJuryOdds).length && !Object.keys(draftTelevoteOdds).length){
      const updated=engine.getOddsPreset(data,'frontrunner',draftOddsSeed,draftFinalistIds);
      const favourite=draftFinalistIds.reduce((a,b)=>updated[a]<updated[b]?a:b);
      if(draftFinalistIds.every(id=>id===favourite || draftOdds[favourite]<draftOdds[id]) &&
          draftFinalistIds.some(id=>draftOdds[id]!==updated[id])){
        $('presetNote').textContent='This field uses earlier odds. Rebalance to keep the same favourite and give challengers a better chance.';
        $('rebalanceOdds').hidden=false;
      }
    }
  }
  function renderReplayCountries(){
    const source=engine.getReplayArchive(data,draftReplay.replayYear),absent=new Set(draftReplay.omittedIds);
    $('replayCountries').replaceChildren();
    for(const country of source.contestants){
      const label=document.createElement('label');label.className='replay-country';label.dataset.country=country.id;label.dataset.search=country.name.toLocaleLowerCase();
      const input=document.createElement('input');input.type='checkbox';input.checked=!absent.has(country.id);input.setAttribute('aria-label','Include '+country.name);
      const flagSlot=document.createElement('span');flag(country.id,flagSlot);
      const name=document.createElement('span');name.textContent=country.name;
      label.append(input,flagSlot,name);label.classList.toggle('is-omitted',!input.checked);
      input.addEventListener('change',()=>{const ids=new Set(draftReplay.omittedIds);input.checked?ids.delete(country.id):ids.add(country.id);draftReplay.omittedIds=[...ids].sort();label.classList.toggle('is-omitted',!input.checked);updateMode();});
      $('replayCountries').append(label);
    }
    filterReplayCountries();
  }
  function filterReplayCountries(){
    const query=String($('replaySearch').value||'').toLocaleLowerCase().trim();
    for(const row of $('replayCountries').children)row.hidden=!row.dataset.search.includes(query)&&!row.dataset.country.includes(query);
  }
  function updateReplay(){
    const source=engine.getReplayArchive(data,draftReplay.replayYear),archive=engine.getOddsArchive(source.year),count=source.contestants.length-draftReplay.omittedIds.length;
    $('replaySourceNote').textContent=`${source.city} ${source.year} · ${source.contestants.length} finalists · ${source.voters.length} voting delegations${source.year>=2023?' + Rest of the World public vote':''}. ${source.note}${source.format==='combined'?' Combined national points; no separate public reveal.':''}`;
    $('replaySelection').textContent=draftReplay.omittedIds.length?`${count} included · Omitted: ${source.contestants.filter(c=>draftReplay.omittedIds.includes(c.id)).map(c=>c.name).join(', ')}`:'Everyone included — the official result is unchanged.';
    $('replayRedistribution').hidden=!draftReplay.omittedIds.length;
    $('replayOddsNote').textContent=source.format==='combined'?'Combined ballots use the archived overall market.':archive.markets?.jury&&archive.markets?.televote?'This year has overall, jury and televote markets. Each stage uses its matching market.':'Separate jury/public odds are unavailable for this year; both stages use its archived overall market.';
    $('replayValidation').textContent=count<11?'Keep at least 11 finalists for complete ballots without self-voting.':'';
    $('replayResultsSource').href=source.sources.at(-1);$('replayOddsSource').href=archive.source;
    return count;
  }
  function updateVotingOrderHelp(){
    const descriptions={
      original:'Keep the selected or official delegation order. Every ballot and final score stays the same.',
      suspense:'Keep the eventual jury winner hidden for longer by balancing their progress against rivals. Every ballot and final score stays the same.',
      'super-suspense':'Reveal ballots giving the eventual jury winner the fewest points first: 0, 1, 2… up to 12. Equal-point ballots keep their original order. Every vote and final score stays the same.'
    };
    $('votingOrderHelp').textContent=descriptions[$('juryOrder').value];
  }
  function updateMode(){
    const mode=document.querySelector('input[name="mode"]:checked').value;
    const historical=mode==='historical',importing=mode==='upload';
    $('juryOrder').value=(importing?uploadOrder:historical?draftReplay.juryOrder:draftJuryOrder)||'original';
    updateVotingOrderHelp();
    $('simulationControls').disabled=$('oddsControls').disabled=$('rosterControls').disabled=mode!=='random';
    $('replayNote').hidden=!historical;$('customSetup').hidden=mode!=='random';
    $('ascUpload').hidden=!importing;
    $('setupHint').hidden=importing;
    if(importing){upload.refresh();return;}
    $('setupSaveNote').textContent='Your accepted setup is remembered on this device.';
    const replayCount=updateReplay();
    $('startContest').disabled=historical?replayCount<11:!rosterEditor||!rosterEditor.valid();
    $('startContest').textContent=historical?`Load ${draftReplay.replayYear} ${draftReplay.omittedIds.length?'what-if':'replay'}`:'Start contest';
    $('setupSummary').textContent=historical?`${replayCount} finalists · ${engine.getReplayArchive(data,draftReplay.replayYear).voters.length} voting countries`:draftFinalistIds.length?`${draftFinalistIds.length} finalists · ${draftVoterIds.length} voting countries`:'Choose your countries';
    setupStepTo(setupStep);
  }
  function updateSliders(){
    const value=Number($('surprise').value),split=Number($('split').value);
    $('surpriseValue').textContent=`${value} · ${value<25?'Low':value<65?'Balanced':'High'}`;
    $('splitValue').textContent=`${split} · ${split<25?'Aligned':split<65?'Mixed':'Divided'}`;
  }
  function openSettings(request){
    const saved=contest?.mode==='upload'?contest.settings:null;
    upload.load(saved);
    uploadOrder=saved?.juryOrder||'original';
    pause();draftJuryOrder=simulation.juryOrder||'original';draftReplay={...replay,omittedIds:[...replay.omittedIds]};$('replayYear').value=String(draftReplay.replayYear);$('replaySeed').value=draftReplay.seed;$('replaySearch').value='';renderReplayCountries();$('freshContest').hidden=!contest;draftOdds={...simulation.odds};draftJuryOdds={...simulation.juryOdds};draftTelevoteOdds={...simulation.televoteOdds};draftAppeal={...simulation.appeal};draftOddsSeed=simulation.oddsSeed||simulation.seed;
    document.querySelector(`input[name="mode"][value="${request==='upload'?'upload':contest?.mode||'random'}"]`).checked=true;
    $('preset').value=simulation.preset;$('seed').value=simulation.seed;$('surprise').value=simulation.surprise;$('split').value=simulation.split;$('reducedMotion').checked=reduced;
    $('oddsValidation').textContent='';$('drawError').textContent='';
    loadingSetup=true;rosterEditor.load(simulation);loadingSetup=false;
    const ascRoster=simulation.voterMode==='asc'||simulation.finalistIds.some(id=>id.startsWith('us-'));
    if(ascRoster||(!simulation.finalistIds.length&&$('theme').value==='asc')){
      $('drawPool').value='asc';
      rosterEditor.setScope('asc');
    }else if($('drawPool').value==='asc')$('drawPool').value='eurovision';
    setupStepTo('countries');buildOddsEditor();updateMode();updatePresetNote();updateSliders();$('settingsDialog').showModal();
  }
  function applyPreset(reshuffle=false){
    const key=$('preset').value;if(key==='custom'){updatePresetNote();return;}
    if(reshuffle)draftOddsSeed=freshSeed();
    setDraftProfile(engine.getOddsProfile(data,key,draftOddsSeed,draftFinalistIds));if(engine.getOddsArchive(key))$('oddsView').value='decimal';buildOddsEditor();updatePresetNote();$('oddsValidation').textContent='';
  }
  function beginEmptyContest(){
    runToken++;soundPlayer.stop();motion.cancel();motion.pause();playing=false;busy=false;removeJuryLinks();
    document.querySelectorAll('.flying-tile').forEach(n=>n.remove());clearInset();
    contest=null;heldRace=null;pendingBoard=null;scores={};order=[];events=[];cursor=0;juryCount=0;publicCount=0;onAirJury=0;active.clear();revealed.clear();
    rows.clear();$('scoreboard').replaceChildren();$('pointsTray').replaceChildren();$('lastAwards').replaceChildren();
    if(usesStudio())window.ESCStudioScene.clear($('studioLive'));
    phase='setup';applyQueuedTheme();$('broadcast').dataset.phase='setup';$('broadcast').dataset.playback='paused';$('broadcast').classList.remove('roster-overflow');
    $('winnerBanner').hidden=true;$('photoCredit').hidden=true;$('timelineFill').style.width='0%';
    $('play').querySelector('.play-symbol').textContent='▶';updateControls();syncBackdrop(true);setStatus('Choose your countries to create a contest.');
  }
  function leaveLinkedDraw(){
    if(!draw&&!importLink)return;
    window.history?.replaceState(null,'',window.location.pathname);
    draw=null;
  }
  function saveSetup(){
    leaveLinkedDraw();
    try{localStorage.setItem(setupStorageKey,JSON.stringify({version:1,active:contest.settings,simulation,replay}));$('setupSaveNote').textContent='Your accepted setup is remembered on this device.';}
    catch{$('setupSaveNote').textContent='This browser cannot save settings. Your contest works for this session.';}
  }
  $('play').addEventListener('click',togglePlay);
  $('next').addEventListener('click',step);
  $('race').addEventListener('click',requestRecap);
  $('restart').addEventListener('click',()=>{if(contest)reset(contest.settings);});
  $('skip').addEventListener('click',skip);
  $('speed').addEventListener('change',()=>{motion.setRate(Number($('speed').value));syncBackdrop();});
  $('theme').addEventListener('change',()=>chooseTheme($('theme').value));
  $('sound').addEventListener('click',async()=>{sound=!sound;$('sound').textContent=sound?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',String(sound));if(!sound){soundPlayer.disable();return;}try{const ready=await soundPlayer.enable();if(ready&&sound)tone('small',document.documentElement.dataset.theme);}catch{sound=false;soundPlayer.disable();$('sound').textContent='Sound unavailable';$('sound').setAttribute('aria-pressed','false');}});
  $('settingsButton').addEventListener('click',openSettings);
  $('createContest').addEventListener('click',openSettings);
  $('freshContest').addEventListener('click',()=>{
    leaveLinkedDraw();simulation=emptySimulation();beginEmptyContest();
    try{localStorage.setItem(setupStorageKey,JSON.stringify({version:1,active:null,simulation}));}catch{}
    $('settingsDialog').close();openSettings();
  });
  $('countriesTab').addEventListener('click',()=>setupStepTo('countries'));
  $('favouritesTab').addEventListener('click',()=>setupStepTo('favourites'));
  $('setupNext').addEventListener('click',()=>setupStepTo('favourites'));
  $('oddsSearch').addEventListener('input',filterOdds);
  for(const id of ['countrySearch','oddsSearch'])$(id).addEventListener('keydown',event=>{if(event.key==='Enter')event.preventDefault();});
  $('oddsSort').addEventListener('change',buildOddsEditor);
  $('oddsView').addEventListener('change',updateOddsView);
  $('oddsMarket').addEventListener('change',buildOddsEditor);
  $('drawPool').value='eurovision';$('drawCount').value='26';$('oddsSort').value='strength';$('oddsView').value='levels';$('oddsMarket').value='overall';
  $('drawLineup').addEventListener('click',()=>{
    try{const pool=$('drawPool').value,draw=engine.drawLineup(data,{pool,count:Number($('drawCount').value),seed:freshSeed()});
      $('drawError').textContent='';rosterEditor.load({...draw,voterMode:pool==='world'?'finalists':pool});
    }catch(error){$('drawError').textContent=error.message;}
  });
  $('shuffleLineup').addEventListener('click',()=>rosterEditor.shuffle(freshSeed()));
  $('referenceButton').addEventListener('click',()=>{pause();$('referenceDialog').showModal();});
  document.querySelectorAll('.close-dialog').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
  document.querySelectorAll('input[name="mode"]').forEach(input=>input.addEventListener('change',updateMode));
  $('juryOrder').addEventListener('change',()=>{
    const value=$('juryOrder').value;
    const mode=document.querySelector('input[name="mode"]:checked').value;
    if(mode==='upload'){uploadOrder=value;upload.refresh();}
    else if(mode==='historical')draftReplay.juryOrder=value;
    else draftJuryOrder=value;
    updateVotingOrderHelp();
  });
  $('preset').addEventListener('change',()=>applyPreset(true));
  $('shuffleOdds').addEventListener('click',()=>applyPreset(true));
  $('rebalanceOdds').addEventListener('click',()=>applyPreset());
  $('loadArchiveLineup').addEventListener('click',()=>{
    const archive=engine.getOddsArchive($('preset').value);if(!archive)return;
    rosterEditor.load({finalistIds:engine.getArchiveLineup($('preset').value,$('seed').value.trim()||simulation.seed),voterIds:[...draftVoterIds],voterMode:draftVoterMode});
    applyPreset();updatePresetNote();
  });
  $('surprise').addEventListener('input',updateSliders);$('split').addEventListener('input',updateSliders);
  $('newSeed').addEventListener('click',()=>{$('seed').value=freshSeed();});
  $('settingsForm').addEventListener('submit',e=>{
    e.preventDefault();const mode=new FormData(e.currentTarget).get('mode');
    if(mode==='upload'){
      const settings=upload.settings();
      if(!settings)return;
      reset(settings);saveSetup();$('settingsDialog').close();
      return;
    }
    if(mode==='random'&&!rosterEditor.valid()){setupStepTo('countries');return;}
    if(mode==='random'){
      const invalidEntry=[['overall',draftOdds],['jury',draftJuryOdds],['televote',draftTelevoteOdds]].flatMap(([market,values])=>draftFinalistIds.filter(id=>(market==='overall'||Object.hasOwn(values,id))&&(!Number.isFinite(values[id])||values[id]<1.01||values[id]>1000000)).map(id=>({id,market})))[0];
      const invalid=invalidEntry?.id;
      if(invalid){$('oddsMarket').value=invalidEntry.market;buildOddsEditor();$('oddsValidation').textContent='Enter decimal odds from 1.01 to 1,000,000, or choose a quick level.';setupStepTo('favourites');$('oddsSearch').value='';filterOdds();$('oddsView').value='decimal';updateOddsView();oddsNodes.get(invalid)?.input.focus?.();return;}
      simulation={juryOrder:$('juryOrder').value,preset:$('preset').value,odds:Object.fromEntries(draftFinalistIds.map(id=>[id,draftOdds[id]])),juryOdds:Object.fromEntries(draftFinalistIds.filter(id=>Object.hasOwn(draftJuryOdds,id)).map(id=>[id,draftJuryOdds[id]])),televoteOdds:Object.fromEntries(draftFinalistIds.filter(id=>Object.hasOwn(draftTelevoteOdds,id)).map(id=>[id,draftTelevoteOdds[id]])),appeal:Object.fromEntries(draftFinalistIds.map(id=>[id,draftAppeal[id]||0])),oddsSeed:draftOddsSeed,
        finalistIds:[...draftFinalistIds],voterIds:[...draftVoterIds],voterMode:draftVoterMode,surprise:Number($('surprise').value),split:Number($('split').value),seed:$('seed').value.trim()||freshSeed()};
    }
    reduced=$('reducedMotion').checked;
    if(mode==='historical'){
      if(updateReplay()<11)return;
      replay={...draftReplay,juryOrder:$('juryOrder').value,omittedIds:[...draftReplay.omittedIds],seed:$('replaySeed').value.trim()||`replay-${draftReplay.replayYear}`};
    }
    reset(mode==='random'?{mode,...simulation}:{mode,...replay});saveSetup();$('settingsDialog').close();
  });
  $('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{setStatus('Fullscreen is not available in this browser.');}});
  document.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]')||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
    if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();togglePlay();}
    if(e.key.toLowerCase()==='n'&&!e.metaKey&&!e.ctrlKey&&!e.altKey){e.preventDefault();if(!e.repeat)step();}
    if(e.key.toLowerCase()==='r'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.repeat&&canRecap()){
      e.preventDefault();requestRecap();
    }
    if(e.key.toLowerCase()==='f')$('fullscreen').click();
  });
  // A held list can hide the board entirely. Listen for rotation even
  // when ResizeObserver sees a zero-sized board on both sides.
  matchMedia('(max-width:650px)').addEventListener?.('change',()=>{
    updateRaceControl();
    if(contest&&!busy){sizeBoard();layout();}
  });
  new ResizeObserver(()=>{if(contest&&!busy){sizeBoard();layout();}syncBackdrop();}).observe($('scoreboard'));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  for(const source of Object.values(engine.replayArchives).sort((a,b)=>b.year-a.year)){
    const option=document.createElement('option');option.value=String(source.year);option.textContent=`${source.year} · ${source.city}${source.year===2019?' (corrected)':''}`;$('replayYear').append(option);
  }
  $('replayYear').value='2016';$('replaySeed').value=replay.seed;
  $('replayYear').addEventListener('change',()=>{draftReplay={juryOrder:draftReplay.juryOrder,replayYear:Number($('replayYear').value),omittedIds:[],seed:`replay-${$('replayYear').value}`};$('replaySeed').value=draftReplay.seed;$('replaySearch').value='';renderReplayCountries();updateMode();});
  $('replaySearch').addEventListener('input',filterReplayCountries);
  $('replayRestore').addEventListener('click',()=>{draftReplay.omittedIds=[];renderReplayCountries();updateMode();});
  $('replayReroll').addEventListener('click',()=>{$('replaySeed').value=freshSeed();});
  rosterEditor=window.ESCRosterEditor.create({catalog:data.catalog,ascIds:engine.contestPool(data,'asc'),defaults:{finalists:data.contestants.map(c=>c.id),voters:data.voters.map(c=>c.id)},eurovisionIds:engine.contestPool(data),flag,onChange:selection=>{
    const changed=selection.finalistIds.join(',')!==draftFinalistIds.join(',');
    draftFinalistIds=selection.finalistIds;draftVoterIds=selection.voterIds;draftVoterMode=selection.voterMode;
    const preset=$('preset').value||'random';
    if(changed&&!loadingSetup&&preset!=='custom')setDraftProfile(engine.getOddsProfile(data,preset,draftOddsSeed||simulation.oddsSeed,draftFinalistIds));
    else for(const id of draftFinalistIds)if(draftOdds[id]===undefined)draftOdds[id]=engine.tierOdds('mix',draftFinalistIds.length);
    buildOddsEditor();updateMode();updatePresetNote();
  }});
  const openStudio=launchParams.get('studio')==='1';
  let draw=linkedDraw(window.location?.search);
  if(draw){
    simulation=draw;
    reset(draw);
    if(openStudio)$('studioButton').click();
    return;
  }
  let restored=false;
  try{
    const saved=JSON.parse(localStorage.getItem(setupStorageKey));
    if(saved?.version===1&&saved.active&&saved.simulation){
      // Validate stored IDs and inputs before any user-controlled value reaches assets.
      if(!['random','historical','upload'].includes(saved.active.mode))throw new Error('Invalid saved mode');
      const savedActive=engine.createContest(data,saved.active);
      const savedReplay=saved.active.mode==='historical'?savedActive.settings:saved.replay;
      if(savedReplay){const validated=engine.createContest(data,{...savedReplay,mode:'historical'}).settings;replay={replayYear:validated.replayYear,omittedIds:validated.omittedIds,seed:validated.seed,juryOrder:validated.juryOrder};}
      const stored=saved.simulation,known=new Set(data.catalog.map(c=>c.id));
      for(const key of ['finalistIds','voterIds'])if(!Array.isArray(stored[key])||new Set(stored[key]).size!==stored[key].length||stored[key].some(id=>!known.has(id)))throw new Error('Invalid saved roster');
      if(!['finalists','eurovision','all','asc','custom'].includes(stored.voterMode))throw new Error('Invalid voting mode');
      // Repair the old importer only when a saved lineup is still in the
      // archive table's exact order. Keep deliberate custom running orders.
      const archive=engine.getOddsArchive(stored.preset);
      if(archive && saved.active.mode==='random' && saved.active.preset===undefined)saved.active.preset=stored.preset;
      const tableOrder=ids=>archive&&Array.isArray(ids)&&ids.length===archive.finalistIds.length&&ids.every((id,i)=>id===archive.finalistIds[i]);
      let repairedOrder=false;
      if(archive&&!Object.hasOwn(stored,'juryOdds')&&!Object.hasOwn(stored,'televoteOdds')){
        for(const settings of [stored,...(saved.active.mode==='random'?[saved.active]:[])]){const profile=engine.getOddsProfile(data,stored.preset,settings.seed,settings.finalistIds);settings.juryOdds=profile.juryOdds;settings.televoteOdds=profile.televoteOdds;}
        repairedOrder=true;
      }
      for(const settings of [stored,...(saved.active.mode==='random'?[saved.active]:[])])if(tableOrder(settings.finalistIds)){
        settings.finalistIds=engine.getArchiveLineup(stored.preset,settings.seed);
        if(stored.voterMode==='finalists'&&tableOrder(settings.voterIds))settings.voterIds=[...settings.finalistIds];
        repairedOrder=true;
      }
      const normalized=stored.finalistIds.length?engine.createContest(data,{...stored,mode:'random'}).settings:simulation;
      if(!engine.isOddsPreset(saved.simulation.preset))throw new Error('Invalid preset');
      simulation={...normalized,preset:stored.preset,voterMode:stored.voterMode,oddsSeed:String(stored.oddsSeed||normalized.seed)};reset(saved.active);restored=true;if(repairedOrder)saveSetup();
    }
  }catch{}
  // A result seed alone cannot reproduce shuffled favourites. A draw link
  // supplies independent seeds and either the 2016 field or a seeded ASC draw.
  // Loading it is temporary and never writes to the saved contest.
  function linkedDraw(search) {
    if(!search)return null;
    const params=new URLSearchParams(search);
    const asc=params.get('draw')==='asc';
    if(asc){
      const defaults={preset:'random',seed:'atlantic-city',surprise:'45',split:'35'};
      for(const [key,value] of Object.entries(defaults))if(!params.has(key))params.set(key,value);
    }
    const preset=params.get('preset'),seed=params.get('seed'),oddsSeed=params.get('oddsSeed')??seed;
    if((!asc&&params.get('draw')!=='2016')||!['random','frontrunner','open'].includes(preset))return null;
    if(![seed,oddsSeed].every(value=>value&&/^[\w-]{1,80}$/.test(value)))return null;
    const sliders=['surprise','split'].map(key=>params.get(key));
    if(!sliders.every(value=>value&&/^([0-9]{1,2}|100)$/.test(value)))return null;
    const {finalistIds,voterIds}=asc?engine.drawLineup(data,{pool:'asc',count:26,seed}):
      {finalistIds:data.contestants.map(c=>c.id),voterIds:data.voters.map(c=>c.id)};
    return {mode:'random',preset,seed,oddsSeed,finalistIds,voterIds,voterMode:asc?'asc':'custom',
      juryOrder:'suspense',appeal:{},surprise:+sliders[0],split:+sliders[1],
      ...engine.getOddsProfile(data,preset,oddsSeed,finalistIds)};
  }
  if(importLink){
    if(!restored)beginEmptyContest();
    openSettings('upload');
    return;
  }
  if(!restored){
    beginEmptyContest();
    if(!openStudio)openSettings();
  }
  if(openStudio){
    if(!restored)$('studio').addEventListener('close',()=>{if(!contest)openSettings();},{once:true});
    $('studioButton').click();
  }
})();
