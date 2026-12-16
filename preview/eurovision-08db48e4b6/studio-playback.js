// The editor and simulator share a scene, cue sheet and resting pose.
// This module never commits scores or advances the contest.
window.ESCStudioPlayback = (() => {
  'use strict';
  const gap = 1000;
  const {render} = window.ESCStudioScene;

  function rest(stage,mix,scene,spent=false) {
    const view=render(stage,mix,scene);
    if(spent)for(const [amount,chip] of view.chips){
      if(amount===12)chip.style.opacity='0';
      else chip.classList.add('used');
    }
    return view;
  }

  // Reconstruct the same unanimated board the simulator leaves at a manual
  // stop. The sample is immutable, so dragging backwards can rebuild the cue.
  function settle(stage,mix,scene) {
    const {kind,awards,after}=scene;
    const scores={...scene.scores},revealed=new Set(scene.revealed);
    for(const [id,points] of Object.entries(awards)){
      scores[id]+=points;
      if(kind==='public')revealed.add(id);
    }
    const view=rest(stage,mix,{...scene,order:after,scores,revealed,awards:{},
      kind:kind==='winner'?'winner':'idle',prior:kind==='jury'?awards:{},
      count:scene.count+Number(kind==='public'||kind==='twelve')},kind==='twelve');
    if(kind==='twelve'||kind==='public')view.focus(Object.keys(awards)[0],after);
    return view;
  }

  // Keep both clocks on the same static reading pose. Take the last key of
  // the reveal and settle tracks, before the clear, so reduced motion still
  // shows the points, updated total and any recipient card.
  function endpoint({frames,node,duration,onFrame}) {
    const last=frames.at(-1);
    if(last)for(const [key,value] of Object.entries(last)){
      if(!['offset','easing','composite'].includes(key))node.style[key]=value;
    }
    onFrame?.(duration);
  }
  function still(plan,scene,mix) {
    const hold=scene.kind==='winner'?900:mix.hold;
    const clear=plan.segments.find(([name])=>name==='Clear')?.[1]??Infinity;
    if(scene.kind!=='intro'){
      for(const track of plan.tracks)if(track.delay<clear)endpoint(track);
    }
    const card=plan.staticCard && {...plan.staticCard,start:hold};
    const segments=[['Hold',0]];
    if(card)segments.push(['Card',hold]);
    return {tracks:[],duration:hold+(card?.duration||0),segments,soundAt:0,staticCard:card};
  }

  function outgoing(stage) {
    return [stage.querySelector('.ts-field'),stage.querySelector('.ts-footer')];
  }

  function prepare(stage,mix,scene,previous) {
    const view=render(stage,mix,scene);
    if(scene.kind==='intro'&&scene.reduced&&mix.intro!=='none'){
      return {view,plan:{tracks:[],segments:[['Hold',0]],duration:mix.hold,soundAt:0}};
    }
    const plan=window.ESCStudioMotion.plan(view,scene);
    if(!plan.duration){
      if(view.intro)view.intro.hidden=true;
      return {view,plan};
    }
    if(scene.reduced)return {view,plan:still(plan,scene,mix)};

    // One reversible cut for both players. Swap the physical panel and rail
    // only while the intro conceals them. The empty effect owns the cut.
    if(scene.kind==='intro'&&previous?.every(Boolean)){
      const cover=plan.segments.find(([name])=>name==='Hold')?.[1];
      if(cover>0){
        const frame=stage.querySelector('.ts-frame');
        const incoming=outgoing(stage);
        let current=incoming;
        const cut=ms=>{
          const next=ms>=1?incoming:previous;
          if(current===next)return;
          current.forEach(node=>node.remove());
          frame.append(...next);
          current=next;
        };
        cut(0);
        plan.tracks.push({node:view.intro,frames:[],duration:1,delay:cover-1,onFrame:cut});
      }
    }
    return {view,plan};
  }

  // The clock, sound and score commit survive a phone rotation. Recreate
  // only the geometry-dependent effects, seeking them to the master time.
  // ID filtering leaves the continuous backdrop and native themes alone.
  async function live(stage,mix,scene,clock,sound) {
    const previous=scene.kind==='intro'&&scene.index>0&&!scene.reduced?outgoing(stage):null;
    let {view,plan}=prepare(stage,mix,scene,previous);
    if(!plan.duration)return true;
    if(scene.reduced){
      sound?.();
      const card=plan.staticCard;
      if(!await clock.wait(card?.start??plan.duration))return false;
      if(card){
        card.node.style.opacity='1';
        if(!await clock.wait(card.duration))return false;
      }
      return true;
    }
    const jobs=[];
    let failure;
    // Handle a rejected visual track immediately, even during a long hold.
    // The master clock still owns cancellation and the commit boundary.
    const watch=job=>jobs.push(job.catch(error=>{failure??=error;return false;}));
    const play=(tracks,offset)=>{
      const batch={};
      batch.done=Promise.all(tracks.map(track=>{
        const {node,frames,duration,delay=0,easing='linear',onFrame}=track;
        if(offset>=delay+duration){endpoint(track);return true;}
        return clock.animate(node,frames,{id:'studio-track',duration,delay:delay-offset,
          easing,onFrame,commitStyles:false});
      })).then(results=>batch.replaced||results.every(Boolean));
      watch(batch.done);
      return batch;
    };
    const duration=plan.duration;
    const master=clock.animate(stage,[],{id:'studio-time',duration,commitStyles:false});
    let batch=play(plan.tracks,0);
    if(sound)watch(clock.wait(plan.soundAt).then(ok=>{if(ok)sound();return ok;}));
    const size=()=>stage.clientWidth+'x'+stage.clientHeight;
    let last=size();
    const resize=stage.getAnimations&&window.ResizeObserver&&new ResizeObserver(()=>{
      if(!stage.clientWidth||size()===last)return;
      const time=stage.getAnimations().find(a=>a.id==='studio-time')?.currentTime;
      if(time==null||time>=duration)return;
      last=size();
      batch.replaced=true;
      for(const effect of stage.getAnimations({subtree:true})){
        if(effect.id==='studio-track')effect.cancel();
      }
      ({view,plan}=prepare(stage,mix,scene,previous));
      batch=play(plan.tracks,time);
    });
    resize?.observe(stage);
    let completed;
    try{completed=await master;}
    finally{resize?.disconnect();}
    const ok=(await Promise.all(jobs)).every(Boolean);
    if(!completed)return false;
    if(failure)throw failure;
    if(!ok)return false;
    if(scene.kind==='twelve'||scene.kind==='public')view.focus(Object.keys(scene.awards)[0],scene.after);
    return true;
  }
  return {prepare,rest,settle,outgoing,live,gap};
})();
