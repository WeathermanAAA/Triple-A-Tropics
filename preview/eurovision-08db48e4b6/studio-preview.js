// Rehearse with the example cast or a copy of the lineup. Neither path
// reads the contest's odds, seed, ballots or standings.
window.ESCStudioPreview = (() => {
  'use strict';
  const get=id=>document.getElementById('ts'+id);
  const lineup='se ch fr it fi ua au no es gr pt gb nl ie de is be at pl lv cz dk hr lt il ee'.split(' ');
  const jury=[183,169,168,167,166,164,162,159,155,152,149,143,136,130,118,114,98,94,88,85,71,65,61,53,38,24];
  const tele=[428,403,389,374,332,309,278,242,226,205,188,176,171,154,151,144,123,119,101,97,82,66,57,53,42,36];
  const small={se:10,fr:7,fi:8,ua:6,es:5,pt:4,ie:3,pl:2,lv:1};
  const rank=(field,scores)=>[...field].sort((a,b)=>scores[b]-scores[a]);

  function example(juryId,publicStage){
    // Let authors try every flag and long country name. Swap the rehearsal
    // roles when a chosen voter would otherwise receive its own points.
    const swap=id=>id===juryId?'dk':id==='dk'?juryId:id;
    const field=lineup.map(swap);
    const voterIds=['cy','rs',...lineup,...'mt az am md ro si al bg ge'.split(' ')].map(swap);
    const lower=Object.fromEntries(Object.entries(small).map(([id,p])=>[swap(id),p]));
    const scores=Object.fromEntries(field.map((id,i)=>[id,publicStage?tele[i]:jury[i]-(lower[id]||0)]));
    return {scores,field,voterIds,lower,twelve:swap('no'),recipient:swap('is'),seen:field.slice(16)};
  }

  function currentLineup({finalistIds:field,voterIds},juryId,publicStage){
    const scores=Object.fromEntries(field.map(id=>[id,0]));
    const index=voterIds.indexOf(juryId);
    // Rotate the top six awards through a close lead group and spread
    // the others across the field. Each prior jury contributes 58 points.
    const rotate=(ids,n)=>ids.slice(n).concat(ids.slice(0,n));
    const leaders=field.slice(0,11),rest=field.slice(11);
    function ballot(i){
      const eligible=id=>id!==voterIds[i];
      const front=rotate(leaders,i*7%11).filter(eligible);
      const back=rotate(rest,i*5%Math.max(1,rest.length)).filter(eligible);
      const picks=[...front.slice(0,6),...back,...front.slice(6)];
      [12,10,8,7,6,5,4,3,2,1].forEach((n,j)=>scores[picks[j]]+=n);
    }
    for(let i=0;i<index;i++)ballot(i);
    // Keep the rehearsed awards on the first screen in both columns,
    // even if the remaining countries occupy a long scrolling board.
    const pitch=Math.ceil(field.length/2);
    const order=rank(field,scores);
    const visible=order.filter((id,i)=>id!==juryId&&i%pitch<13);
    // During early ballots the lower points can push the recipient nine
    // rows down. Start nearer the top until it has a ten-point cushion.
    const [twelve]=visible.splice(scores[visible[6]]<10?2:6,1);
    const lower=Object.fromEntries([1,2,3,4,5,6,7,8,10].map((n,i)=>
      [visible[Math.round(i*(visible.length-1)/8)],n]));
    if(!publicStage)return {scores,field:order,voterIds,lower,twelve};

    for(const [id,n] of Object.entries(lower))scores[id]+=n;
    scores[twelve]+=12;
    for(let i=index+1;i<voterIds.length;i++)ballot(i);
    // Rehearse an unrevealed second-column score with several completed
    // neighbours. The last award remains adjustable, including zero.
    const seen=rank(order,scores).slice(-Math.min(10,Math.floor(field.length*.4)));
    seen.forEach((id,i)=>scores[id]+=Math.min(i*7,10*(voterIds.length-Number(voterIds.includes(id)))));
    const sorted=rank(order,scores);
    const recipient=sorted.slice(pitch).find(id=>!seen.includes(id)&&id!==juryId)
      ||sorted.find(id=>!seen.includes(id)&&id!==juryId);
    return {scores,field:sorted,voterIds,recipient,seen};
  }

  function sample(kind,entries,reduced,juryId='dk',publicPoints=251,roster=null,fromJury=false){
    const overview=kind==='public-start',pub=kind==='public',winner=kind==='winner',combined=!!roster?.combined;
    // The entrance and the rest of its tour pick up the exact standings left
    // by the twelve. The standalone televote still rehearses a later award.
    const first=overview||(fromJury&&!combined&&(pub||winner));
    const includeTwelve=first||(winner&&combined);
    const publicStage=!first&&(pub||(winner&&!combined));
    if(roster&&!roster.voterIds.includes(juryId))juryId=roster.voterIds[0];
    const cast=roster
      ?currentLineup(roster,juryId,publicStage):example(juryId,publicStage);
    const {scores,field,voterIds,lower,twelve}=cast;
    const index=voterIds.indexOf(juryId);
    let order=rank(field,scores);
    if(kind==='twelve'||includeTwelve){
      for(const [id,n] of Object.entries(lower))scores[id]+=n;
      order=rank(order,scores);
    }
    if(includeTwelve){
      scores[twelve]+=12;
      order=rank(order,scores);
    }
    const recipient=first?order.at(-1):cast.recipient,seen=first?[]:cast.seen;
    if(winner&&!combined){
      scores[recipient]+=publicPoints;
      order=rank(order,scores);
    }
    const awards=pub?{[recipient]:publicPoints}:kind==='jury'?lower:kind==='twelve'?{[twelve]:12}:{};
    // Keep the last public panel through the winner cut. Play all jumps
    // from the first award to the result, so only that row is blue so far.
    const revealed=new Set(pub?seen:winner?order:[]);
    if(winner&&!combined){
      revealed.delete(recipient);
      revealed.add(recipient);
    }
    const total=id=>scores[id]+(awards[id]||0);
    return {kind, entries, reduced, scores, order, awards, prior:kind==='twelve'?lower:{},combined,voterIds,
      after:[...order].sort((a,b)=>total(b)-total(a)),
      voter:winner||overview?null:entries.get(pub?recipient:juryId),phase:pub||overview?'public':winner?'final':'jury',
      revealed,...(winner&&first?{previousRevealed:new Set([recipient])}:{}),
      voters:voterIds.length,index,count:pub||overview?seen.length:winner?order.length:index};
  }

  function create(catalog, getMix, prefersReduced, getRoster=()=>null){
    const entries=new Map(catalog.map(c=>[c.id,c]));
    const stage=get('Preview'), seek=get('Seek'), play=get('Play'), segments=get('Segments');
    let kind='twelve',playing=false,time=0,duration=1,effects=[],painters=[],steps=[],frame,active=-1;
    let pending=[],nextTrack=0;
    const dialog=document.getElementById('studio'),voter=get('Voter'),points=get('Points');
    const playback=window.ESCStudioPlayback, lineupToggle=get('Lineup');
    const all=[...catalog].sort((a,b)=>a.name.localeCompare(b.name,'en'));
    let roster=null,available=null,parkAt,resting,scene,mix,states,chosenJury;
    // The map needs a U.S. delegation even when Studio opens without a
    // contest. Keep the sample independent of the user's lineup and votes.
    function rehearsal(mix){
      if(roster)return roster;
      const local=mix.intro==='asc' && entries.has('us-nj');
      voter.value=chosenJury||(local?'us-nj':'dk');
      if(!local)return null;
      if(!states){
        const {finalistIds,voterIds}=window.ESC2016Engine.drawLineup(
          {catalog,contestants:[],voters:[]},{pool:'asc',seed:'atlantic-city'});
        states={finalistIds,voterIds:[...new Set([...finalistIds,...voterIds])]};
      }
      return states.voterIds.includes(voter.value)?states:null;
    }
    const portrait=matchMedia('(max-width:650px) and (orientation:portrait)');
    let deviceOverride=false;
    function setDevice(phone){
      dialog.classList.toggle('ts-phone',phone);
      get('Device').setAttribute('aria-pressed',phone);
      get('Device').title=phone?'Return to widescreen':'Preview phone layout';
    }
    portrait.addEventListener('change',()=>{
      if(open&&!deviceOverride)setDevice(portrait.matches);
    });
    const loadVoters=()=>{
      roster=lineupToggle.checked?available:null;
      const ids=roster?.voterIds;
      const selected=voter.value||'dk';
      voter.replaceChildren();
      for(const entry of all)if(!ids||ids.includes(entry.id))voter.add(new Option(entry.id==='us-ga'&&!ids?'Georgia (U.S.)':entry.name,entry.id));
      voter.value=ids&&!ids.includes(selected)?ids[0]:selected;
      get('Guide').textContent=roster?'Sample scores · '+roster.finalistIds.length+' finalists':'Drag to scrub · ← → step 40 ms';
      get('LineupOption').title=roster?'Using your lineup with fictional scores.':'Rehearse your lineup with sample scores.';
    };
    lineupToggle.onchange=()=>{
      setTour(false);
      loadVoters();
      render(roster?.combined&&kind==='public'?'winner':kind);
    };
    const overviewButton=[...get('Scenes').children].find(b=>b.dataset.scene==='public-start');
    let tour=false,fullShot=false,size,resizeFrame,open=false;
    // Plans capture the actual tray, column and mask dimensions. Resizing a
    // window mid-flight requires retargeting the plan, even for paused frames.
    const observer=window.ResizeObserver && new ResizeObserver(()=>{
      if(!open || size===dimensions())return;
      cancelAnimationFrame(resizeFrame);
      resizeFrame=requestAnimationFrame(()=>{if(open&&size!==dimensions())render();});
    });
    const dimensions=()=>stage.clientWidth+'x'+stage.clientHeight;
    function linked(mix){
      const asc=window.ESCStudioASC;
      return stage.clientWidth>=stage.clientHeight &&
        asc.supports(mix,{kind:'jury',reduced:prefersReduced()}) && asc.links(mix,voter.value);
    }
    function overviewEnabled(mix){
      return !roster?.combined && window.ESCStudioASC.overviewEnabled(mix,{
        order:roster?.finalistIds||lineup,reduced:prefersReduced(),combined:!!roster?.combined
      },stage);
    }
    function sequence(){
      const mix=getMix();
      rehearsal(mix);
      return [...(mix.intro==='none'||linked(mix)?[]:['intro']),'jury','twelve',
        ...(overviewEnabled(mix)?['public-start']:[]),...(roster?.combined?[]:['public']),'winner'];
    }
    function setTour(enabled){
      tour=enabled;
      get('Tour').setAttribute('aria-pressed',enabled);
      get('Tour').textContent=enabled?'Stop all':'Play all';
      get('Tour').setAttribute('aria-label',enabled?'Stop all':'Play all');
    }
    const seconds=t=>(t/1000).toFixed(2)+' s';
    function stop(){
      cancelAnimationFrame(frame);
      effects.forEach(animation=>animation.cancel());
      effects=[];painters=[];pending=[];
    }
    function animation({node,frames,duration,delay=0,easing='linear'}){
      const a=new Animation(new KeyframeEffect(node,frames,{duration,delay,easing,fill:'forwards'}),document.timeline);
      // Keep earlier lifts and ink for reverse seeks and subsequent loops.
      a.persist?.();
      return a;
    }
    function position(effect,speed,start){
      effect.playbackRate=speed;
      if(!playing)effect.pause();
      effect.currentTime=time;
      if(playing)effect.startTime=start;
    }
    // ASC can carry hundreds of delayed effects. As in live playback, mount
    // each one ahead of its cue, on the original clock. An arbitrary seek
    // activates every needed effect before the browser paints that frame.
    function warm(){
      if(!pending.length)return;
      const master=effects[0],count=Math.ceil(pending.length*time/(scene.linked?2400:700));
      while(nextTrack<pending.length && (nextTrack<count || pending[nextTrack].at<=time+150)){
        const effect=animation(pending[nextTrack++].track);
        position(effect,master.playbackRate,master.startTime);
        effects.push(effect);
      }
      if(nextTrack===pending.length)pending=[];
    }
    function update(){
      if(!resting&&time>=parkAt){
        playback.settle(stage,mix,scene);
        // The parked scene has its own real rows. Free the detached map,
        // ink and mask targets, retaining only the clock for the gap.
        for(const effect of effects.splice(1))effect.cancel();
        painters=[];pending=[];
        resting=true;
      }else if(!resting){
        warm();
        for(const track of painters){
          const position=Math.min(track.duration,Math.max(0,time-(track.delay||0)));
          if(track.sampled===position)continue;
          track.sampled=position;
          track.onFrame(position);
        }
      }
      seek.value=time;
      const back=get('BackFrame'),forward=get('NextFrame');
      if(back.disabled!==(time<=0))back.disabled=time<=0;
      if(forward.disabled!==(time>=duration))forward.disabled=time>=duration;
      get('Needle').style.left=time/duration*100+'%';
      get('Now').textContent=seconds(time);
      seek.setAttribute('aria-valuetext',seconds(time)+' of '+seconds(duration));
      const i=steps.findLastIndex(([,offset])=>offset<=time);
      if(i!==active){
        active=i;
        get('Chapter').textContent=steps[i]?.[0]||'';
        [...segments.children].forEach((s,j)=>s.classList.toggle('ts-now',j===i));
      }
    }
    function tick(){
      time=Math.min(duration,effects[0].currentTime??0);
      if(time>=duration-.05){
        if(tour){
          const scenes=sequence(),next=scenes[scenes.indexOf(kind)+1];
          if(next||get('Loop').checked)return render(next||scenes[0],true);
          setTour(false);
        }
        if(get('Loop').checked)jump(0,true);
        else jump(duration,false);
        return;
      }
      update();
      frame=requestAnimationFrame(tick);
    }
    function jump(t,resume=false){
      if(!effects.length)return;
      if(resting&&t<parkAt){
        playing=resume;
        return render(kind,false,t);
      }
      cancelAnimationFrame(frame);
      time=Math.min(duration,Math.max(0,t));
      playing=resume;
      const speed=Number(get('Rate').value), start=document.timeline.currentTime-time/speed;
      for(const effect of effects)position(effect,speed,start);
      play.setAttribute('aria-label',playing?'Pause preview':'Play preview');
      play.innerHTML='<svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor"><path d="'+
        (playing?'M2 1H6V15H2ZM10 1H14V15H10Z':'M3 1L15 8L3 15Z')+'"/></svg>';
      update();
      if(playing)frame=requestAnimationFrame(tick);
    }
    function render(target=kind,reset=false,seekTo=null){
      // Preserve the fraction of the active cue rather than absolute time
      // when comparing motions of different lengths.
      const i=steps.findLastIndex(([,offset])=>offset<=time);
      const cue=steps[i]?.[0];
      const phase=time/duration;
      const fraction=i<0?0:(time-steps[i][1])/Math.max(1,(steps[i+1]?.[1]??duration)-steps[i][1]);
      mix=getMix();
      const overview=overviewEnabled(mix);
      if(overviewButton)overviewButton.hidden=!overview;
      if(target==='public-start'&&!overview)target=roster?.combined?'winner':'public';
      const preserve=target===kind&&!reset&&i>=0;
      const afterTwelve=tour&&reset&&target==='public-start'&&kind==='twelve'&&resting;
      // Stop all changes transport only. A reverse seek, resize or edit
      // must retain the linked map, its time origin and the reading gap.
      fullShot=tour||preserve&&fullShot&&mix.bars==='asc';
      kind=target;
      stop();
      size=dimensions();
      const cast=rehearsal(mix);
      scene=sample(kind,entries,prefersReduced(),voter.value,Number(points.value),cast,overview&&fullShot);
      // A combined contest goes straight from the last jury to the result.
      // No public scores have been read, so the other plates stay white.
      if(kind==='winner'&&scene.combined&&mix.bars==='asc')scene.revealed.clear();
      if(fullShot&&kind==='jury'&&linked(mix))scene.linked=true;
      get('Sample').hidden=scene.phase!=='jury';
      get('PublicSample').hidden=kind!=='public';
      get('WinnerSample').hidden=kind!=='winner';
      get('PublicSample').title=roster?.combined?'Sample only. This contest uses a combined vote.':'';
      let previous;
      if(kind==='public-start'){
        // Play all can retire the exact field already on screen. A direct
        // rehearsal or reverse seek reconstructs the same post-twelve shot.
        if(!afterTwelve)playback.rest(stage,mix,{...scene,kind:'idle',phase:'jury',
          voter:entries.get(scene.voterIds[scene.index]),count:scene.index+1},true);
        previous=playback.outgoing(stage);
      }else if((scene.linked||kind==='intro'&&(scene.index>0||linked(mix)))&&mix.intro!=='none'&&!scene.reduced){
        const index=Math.max(0,scene.index-1);
        const outgoing={...scene,kind:'idle',linked:false,awards:{},voter:entries.get(scene.voterIds[index]),index};
        playback.rest(stage,mix,outgoing,scene.index>0);
        previous=playback.outgoing(stage);
      }
      const {plan}=playback.prepare(stage,mix,scene,previous);
      resting=false;
      duration=parkAt=plan.duration||1800;
      steps=plan.duration?[...plan.segments]:[['Cut',0]];
      if(fullShot&&kind!=='intro'&&kind!=='winner'){
        steps.push(['Next',duration]);
        duration+=playback.gap;
      }
      if(plan.staticCard){
        const {node,start}=plan.staticCard;
        plan.tracks.push({duration:parkAt,onFrame(ms){
          node.style.opacity=ms>=start?'1':'0';
        }});
      }
      const tracks=plan.tracks.filter(track=>track.frames?.length);
      painters=plan.tracks.filter(track=>track.onFrame);
      effects=[animation({node:null,frames:[],duration})];
      if(mix.bars==='asc' && tracks.length>64){
        // Preserve authored replacement order on every face, even where
        // two overlapping property tracks were declared out of time order.
        const first=new Map();
        for(const {node,delay=0} of tracks)first.set(node,Math.min(first.get(node)??Infinity,delay));
        pending=tracks.map(track=>({track,at:first.get(track.node)})).sort((a,b)=>a.at-b.at);
        nextTrack=0;
      }else effects.push(...tracks.map(animation));
      for(const b of get('Scenes').children)b.setAttribute('aria-pressed',b.dataset.scene===kind);
      segments.replaceChildren();
      steps.forEach(([name,offset],j)=>{
        const span=document.createElement('span'), length=(steps[j+1]?.[1]??duration)-offset;
        span.style.flex=String(length);
        // Short sections are too narrow to label on phones. The transport
        // also names the section under the playhead, even while paused.
        const label=document.createElement('b');
        label.textContent=name;
        span.append(label);
        span.title=name+' · '+Math.round(length)+' ms';
        segments.append(span);
      });
      active=-1;
      seek.max=Math.ceil(duration);
      get('End').textContent='/ '+seconds(duration);
      const j=steps.findIndex(([name])=>name===cue);
      const mapped=!preserve?null:j<0?phase*duration:
        steps[j][1]+fraction*((steps[j+1]?.[1]??duration)-steps[j][1]);
      const hold=steps.find(([n])=>n==='Hold');
      jump(seekTo??mapped??(!playing&&hold?hold[1]:0),playing);
    }
    voter.onchange=()=>{
      chosenJury=voter.value;
      render();
    };
    points.onchange=()=>render();
    play.onclick=()=>jump(time>=duration?0:time,!playing);
    get('BackFrame').onclick=()=>jump(time-40);
    get('NextFrame').onclick=()=>jump(time+40);
    get('Device').onclick=()=>{
      deviceOverride=true;
      setDevice(!dialog.classList.contains('ts-phone'));
      render();
    };
    get('Again').onclick=()=>jump(0,true);
    get('Rate').onchange=()=>jump(time,playing);
    seek.oninput=()=>jump(+seek.value);
    get('Full').onclick=()=>{
      const enlarged=dialog.classList.toggle('ts-expanded');
      get('Full').setAttribute('aria-label',enlarged?'Restore editor':'Expand preview');
      get('Full').setAttribute('aria-pressed',enlarged);
      render();
    };
    get('Tour').onclick=()=>{
      setTour(!tour);
      if(tour){playing=true;render(sequence()[0],true);}
      else jump(time);
    };
    for(const b of get('Scenes').children)b.onclick=()=>{
      setTour(false);
      playing=!prefersReduced();
      render(b.dataset.scene,true);
    };
    document.getElementById('studio').addEventListener('keydown',e=>{
      if(e.ctrlKey||e.altKey||e.metaKey||e.target!==seek&&e.target.matches('input,select,textarea'))return;
      if(e.code==='Space'&&!e.target.matches('button')){e.preventDefault();play.click();}
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        e.preventDefault();jump(time+(e.key==='ArrowRight'?40:-40));
      }
    });
    return {
      open(){
        open=true;
        if(!deviceOverride)setDevice(portrait.matches);
        available=getRoster();
        get('LineupOption').hidden=!available;
        if(!available)lineupToggle.checked=false;
        loadVoters();
        observer?.observe(stage);
        setTour(false);
        playing=!prefersReduced();
        render('twelve',true);
      },
      close(){
        open=false;
        observer?.disconnect();
        cancelAnimationFrame(resizeFrame);
        stop();playing=false;
        available=roster=scene=mix=null;
        get('Full').setAttribute('aria-label','Expand preview');
        window.ESCStudioScene.clear(stage);
      },
      render,
      design(key){
        // A fullscreen intro or winner can conceal the author's edits. Show
        // the relevant board, preserving a paused playhead on the same scene.
        const rail=['rail','shape','hi','lo'].includes(key);
        const target=key==='done'?'public':kind==='intro'||kind==='winner'||((kind==='public'||kind==='public-start')&&rail)?'twelve':kind;
        const covered=kind==='twelve'&&getMix().reaction==='bv2'&&
          ['Clear','Card','Return'].includes(steps[active]?.[0]);
        setTour(false);
        render(target,covered);
        if(covered || (!playing && key==='hi' && !['Lift','Fill','Hold','Move','Settle'].includes(steps[active]?.[0]))){
          const hold=steps.find(([name])=>name==='Hold');
          if(hold)jump(hold[1],false);
        }
      },
      replay(){playing=!prefersReduced();render(tour?sequence()[0]:kind,true);},
      motion(key,force=false){
        setTour(false);
        playing=force||!prefersReduced();
        const target={intro:'intro',batch:'jury',flight:'twelve',reaction:'twelve',badge:'public'}[key]||
          (kind==='intro'||kind==='winner'?'twelve':kind);
        render(target,true);
        const chapter=steps.find(([name])=>name===({reaction:'Card',rank:'Move',lift:'Lift'})[key]);
        if(chapter)jump(Math.max(0,chapter[1]-(playing?220:0)),playing);
      }
    };
  }
  return {create,sample};
})();
