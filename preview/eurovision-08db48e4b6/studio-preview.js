// This fixed rehearsal has both a six-place jump and a cross-column televote.
// It deliberately has no access to the seed, contest or voting controller.
window.ESCStudioPreview = (() => {
  'use strict';
  const get=id=>document.getElementById('ts'+id);
  const lineup='se ch fr it fi ua au no es gr pt gb nl ie de is be at pl lv cz dk hr lt il ee'.split(' ');
  const jury=[183,169,168,167,166,164,162,159,155,152,149,143,136,130,118,114,98,94,88,85,71,65,61,53,38,24];
  const tele=[428,403,389,374,332,309,278,242,226,205,188,176,171,154,151,144,123,119,101,97,82,66,57,53,42,36];
  const small={se:10,fr:7,fi:8,ua:6,es:5,pt:4,ie:3,pl:2,lv:1};

  function sample(kind,entries,reduced,juryId='dk',publicPoints=251){
    const pub=kind==='public',winner=kind==='winner';
    const scores=Object.fromEntries(lineup.map((id,i)=>[id,(pub||winner?tele:jury)[i]-
      (kind==='jury'||kind==='intro' ? small[id]||0 : 0)]));
    if(winner)scores.is+=publicPoints;
    // Let authors try every flag and long country name. Swap the rehearsal
    // roles when a chosen voter would otherwise receive its own points.
    const swap=id=>id===juryId?'dk':id==='dk'?juryId:id;
    const field=lineup.map(swap);
    [scores[juryId],scores.dk]=[scores.dk,scores[juryId]];
    if(scores.dk===undefined)delete scores.dk;
    const lower=Object.fromEntries(Object.entries(small).map(([id,p])=>[swap(id),p]));
    const awards=pub?{[swap('is')]:publicPoints}:kind==='jury'?lower:kind==='twelve'?{[swap('no')]:12}:{};
    const total=id=>scores[id]+(awards[id]||0);
    const order=field.sort((a,b)=>scores[b]-scores[a]);
    return {kind, entries, reduced, scores, order, awards, prior:kind==='twelve'?lower:{},
      voterIds:order,
      after:[...order].sort((a,b)=>total(b)-total(a)),
      voter:winner?null:entries.get(pub?swap('is'):juryId),phase:pub?'public':winner?'final':'jury',
      revealed:new Set(pub?order.slice(16):winner?order:[]), voters:37,index:23,count:pub?10:winner?26:23};
  }

  function create(catalog, getMix, prefersReduced){
    const entries=new Map(catalog.map(c=>[c.id,c]));
    const stage=get('Preview'), seek=get('Seek'), play=get('Play'), segments=get('Segments');
    let kind='twelve',playing=false,time=0,duration=1,effects=[],painters=[],steps=[],frame,active=-1;
    const dialog=document.getElementById('studio'),voter=get('Voter'),points=get('Points');
    for(const entry of [...catalog].sort((a,b)=>a.name.localeCompare(b.name,'en'))){
      voter.add(new Option(entry.name,entry.id));
    }
    voter.value='dk';
    let tour=false,size,resizeFrame,open=false;
    // Plans capture the actual tray, column and mask dimensions. Resizing a
    // window mid-flight requires retargeting the plan, even for paused frames.
    const observer=window.ResizeObserver && new ResizeObserver(()=>{
      if(!open || size===dimensions())return;
      cancelAnimationFrame(resizeFrame);
      resizeFrame=requestAnimationFrame(()=>{if(open&&size!==dimensions())render();});
    });
    const dimensions=()=>stage.clientWidth+'x'+stage.clientHeight;
    const sequence=()=>[...(getMix().intro==='none'?[]:['intro']),'jury','twelve','public','winner'];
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
      effects=[];painters=[];
    }
    function update(){
      for(const {onFrame,delay=0,duration} of painters)onFrame(Math.min(duration,Math.max(0,time-delay)));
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
      cancelAnimationFrame(frame);
      time=Math.min(duration,Math.max(0,t));
      playing=resume;
      const speed=Number(get('Rate').value), start=document.timeline.currentTime-time/speed;
      for(const effect of effects){
        effect.playbackRate=speed;
        if(!playing)effect.pause();
        effect.currentTime=time;
        if(playing)effect.startTime=start;
      }
      play.setAttribute('aria-label',playing?'Pause preview':'Play preview');
      play.innerHTML='<svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor"><path d="'+
        (playing?'M2 1H6V15H2ZM10 1H14V15H10Z':'M3 1L15 8L3 15Z')+'"/></svg>';
      update();
      if(playing)frame=requestAnimationFrame(tick);
    }
    function render(scene=kind,reset=false){
      // Preserve the fraction of the active cue rather than absolute time
      // when comparing motions of different lengths.
      const i=steps.findLastIndex(([,offset])=>offset<=time);
      const cue=steps[i]?.[0];
      const phase=time/duration;
      const fraction=i<0?0:(time-steps[i][1])/Math.max(1,(steps[i+1]?.[1]??duration)-steps[i][1]);
      const preserve=scene===kind&&!reset&&i>=0;
      kind=scene;
      stop();
      size=dimensions();
      const mix=getMix();
      const sampleFrame=sample(kind,entries,prefersReduced(),voter.value,Number(points.value));
      get('Sample').hidden=kind==='public'||kind==='winner';
      get('PublicSample').hidden=kind!=='public';
      get('WinnerSample').hidden=kind!=='winner';
      const outgoing=[];
      if(kind==='intro' && mix.intro!=='none' && !sampleFrame.reduced){
        // Preserve the exhausted jury rail behind the curtain just as the
        // player does. Both poses are seekable in either direction.
        const previous=window.ESCStudioScene.render(stage,mix,{...sampleFrame,kind:'idle',
          voter:entries.get(voter.value==='it'?'fr':'it'),index:sampleFrame.index-1});
        for(const [n,chip] of previous.chips){
          if(n===12)chip.style.opacity='0';
          else chip.classList.add('used');
        }
        outgoing.push(stage.querySelector('.ts-field'),previous.footer);
      }
      const view=window.ESCStudioScene.render(stage,mix,sampleFrame);
      const plan=window.ESCStudioMotion.plan(view,sampleFrame);
      const cover=plan.segments.find(([name])=>name==='Hold')?.[1];
      if(kind==='intro' && !plan.duration)view.intro.hidden=true;
      if(outgoing.length && cover>0){
        const frame=stage.querySelector('.ts-frame');
        const incoming=[frame.querySelector('.ts-field'),view.footer];
        frame.append(...outgoing);
        for(const node of outgoing)node.hidden=true;
        plan.tracks.push({duration:plan.duration,onFrame(ms){
          if(incoming[0].hidden===(ms<cover))return;
          for(const node of incoming)node.hidden=ms<cover;
          for(const node of outgoing)node.hidden=ms>=cover;
        }});
      }
      duration=plan.duration||1800;
      steps=plan.duration?plan.segments:[[kind==='winner'?'Final result':'Cut',0]];
      const tracks=[{node:null,frames:[],duration},...plan.tracks];
      painters=tracks.filter(track=>track.onFrame);
      effects=tracks.filter(track=>track.frames).map(({node,frames,duration,delay=0,easing='linear',fill='both'})=>{
        const animation=new Animation(new KeyframeEffect(node,frames,{duration,delay,easing,fill}),document.timeline);
        // Later settle cues replace the same properties. Retain the earlier
        // lifts and ink for reverse seeking and for every subsequent loop.
        animation.persist?.();
        return animation;
      });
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
      jump(mapped??(!playing&&hold?hold[1]:0),playing);
    }
    voter.onchange=()=>render();
    points.onchange=()=>render();
    play.onclick=()=>jump(time>=duration?0:time,!playing);
    get('BackFrame').onclick=()=>jump(time-40);
    get('NextFrame').onclick=()=>jump(time+40);
    get('Device').onclick=()=>{
      const phone=dialog.classList.toggle('ts-phone');
      get('Device').setAttribute('aria-pressed',phone);
      get('Device').title=phone?'Return to widescreen':'Preview phone layout';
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
        get('Full').setAttribute('aria-label','Expand preview');
        window.ESCStudioScene.clear(stage);
      },
      render,
      design(key){
        // A fullscreen intro or winner can conceal the author's edits. Show
        // the relevant board, preserving a paused playhead on the same scene.
        const rail=['rail','shape','hi','lo'].includes(key);
        const target=key==='done'?'public':kind==='intro'||kind==='winner'||(kind==='public'&&rail)?'twelve':kind;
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
