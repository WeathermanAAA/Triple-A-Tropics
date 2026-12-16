/* Malmö 2024 — SVT/EBU jury reference uy7sSQIb7TQ, 77–84 / 120–126s.
   All cue motion uses ESCMotion; ambient light panels use independent CSS. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCMalmo2024=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const timing=Object.freeze({cover:760,clear:1080,entry:1200,stagger:96,columnDelay:180,read:760,settle:160,twelve:1760,count:240,awardRead:640,destination:1320,hold:260,retire:360});
  const publicTiming=Object.freeze({read:550,badge:520,count:650,awardRead:600,hold:600,retire:500});
  const palette=Object.freeze({purple:'#4b1587',pink:'#be2bb9',lime:'#d8ffdb',cyan:'#4ae5d4'});
  const curtainColours=Object.freeze([['#d7ab4c','#e9e021','#edb151'],['#ece21e','#eec140','#f07e88'],['#efcd36','#f18d76','#ef48ba'],['#f29b6e','#f555b5','#ee32c5'],['#f0679d','#ef2bd5','#f04297'],['#f034d1','#f13ea6','#f15467'],['#f039b5','#f14f78','#f16738'],['#4484cb','#5447b9','#611dae'],['#5055bb','#631fb0','#583fb7'],['#6025b1','#5b30b5','#486ec1'],['#5e23af','#515dc1','#3d9bd1'],['#554fbd','#468bcc','#30c8dd'],['#4581c9','#31bdd6','#59d5b0'],['#34b0d2','#49d4bf','#8cdc7d']].map(Object.freeze));
  // Column edges measured in the fully covered 77.20s frame (1920px source).
  const curtainWidths=Object.freeze([105,115,126,137,147,159,179,163,158,147,138,126,114,106]);
  // Fixed light columns change colour as the wave passes. Crossfade prepainted
  // gradients; only opacity and transforms animate, never a full-screen repaint.
  const curtainCover=Object.freeze([['#ef32c2','#ef409d','#f14e79'],['#ef419a','#f14f76','#f25c4b'],['#f15072','#f25c4b','#f16c27'],['#f15f48','#f16d22','#f2701a'],['#f16d23','#f2701c','#f16041'],['#f26f1f','#f16041','#f15469'],['#f26f1d','#f26144','#f1536a'],['#5547b8','#486ec1','#3e93cc'],['#5547b8','#4a6dc1','#4092cc'],['#4770c2','#3b96cd','#30bcd5'],['#3997cd','#31bfd7','#40d2c7'],['#31bfd7','#45d3c7','#6bd79d'],['#48d3c0','#6fd79c','#95da70'],['#70d599','#96d270','#b8cc4f']].map(Object.freeze));
  const curtainClear=Object.freeze([['#eae126','#f09a70','#ef35c6'],['#eae126','#f09a70','#ef35c6'],['#eae126','#f09a70','#ef35c6'],['#eae126','#f09a70','#ef35c6'],['#eae126','#f09a70','#ef35c6'],['#eae126','#f09a70','#ef35c6'],['#ebe31e','#f07490','#f13fa1'],['#c8e147','#3fd2ca','#4e61c0'],['#85d984','#39a4d0','#6025b1'],['#43d4c7','#4b69c3','#5d2db4'],['#35add0','#5c2cb4','#4b6ac4'],['#4c6bc5','#5e28b2','#38a7d2'],['#5b32b4','#4c63c1','#40d1ca'],['#6122b1','#3aa1ce','#7fdb88']].map(Object.freeze));
  const curtainTail=Object.freeze(curtainClear.map((colours,i)=>Object.freeze(i<7 ? [...colours] : [
    ['#dfe52a','#a7df6a','#35ccd5'],['#dfe52a','#a7df6a','#35ccd5'],['#dfe52a','#a7df6a','#35ccd5'],['#dfe52a','#a7df6a','#35ccd5'],['#dfe52a','#66d3a9','#4e5ebe'],['#bbdf57','#2dc2d6','#5e1dad'],['#85db84','#437dc6','#543fb4']
  ][i-7])));
  const curtainClearWidths=Object.freeze([130,132,134,137,140,142,147,142,141,139,138,135,131,132]);
  function paneTransform(index,widths){
    const unit=1920/14,left=widths.slice(0,index).reduce((a,b)=>a+b,0);
    return `translate3d(${(left/unit-index)*100}%,0,0) scaleX(${widths[index]/unit})`;
  }
  function curtainPaneFrames(index,clearing=false){
    const from=paneTransform(index,clearing?curtainWidths:Array(14).fill(1920/14));
    const to=paneTransform(index,clearing?curtainClearWidths:curtainWidths);
    const duration=clearing?timing.clear:timing.cover;
    const start=index*(clearing?64:45)/duration,end=(index*(clearing?64:45)+(clearing?248:175))/duration;
    // Every column is fully opaque at the handoff; the new jury is never seen
    // through the cover. Broad overlapping fades create the soft clearing edge.
    // WAAPI interpolates each property independently. Only the opacity
    // envelope is staggered. All fourteen columns brake and turn together
    // at the covered frame, keeping adjacent edges in exact registration.
    const before=clearing?1:0,after=1-before;
    const easing=clearing?'cubic-bezier(.333333,0,.666667,.666667)':'cubic-bezier(.333333,.333333,.666667,1)';
    const frames=[{offset:0,opacity:before,transform:from,easing}];
    if(start>0)frames.push({offset:start,opacity:before});
    if(end<1)frames.push({offset:end,opacity:after});
    frames.push({offset:1,opacity:after,transform:to});
    return frames;
  }
  function curtainColourFrames(phase){
    const start=phase===1?.60:phase===2?0:.28,end=phase===1?1:phase===2?.28:.80;
    return [{opacity:0,offset:0},{opacity:0,offset:start},{opacity:1,offset:end},{opacity:1,offset:1}];
  }
  function entryDelay(index,rows){return (index%rows)*timing.stagger+Math.floor(index/rows)*timing.columnDelay;}
  function entryFrames(){return [{opacity:0,clipPath:'inset(0 100% 0 0)',offset:0},{opacity:1,clipPath:'inset(0 80% 0 0)',offset:.06},{opacity:1,clipPath:'inset(0)',offset:.36},{opacity:1,clipPath:'inset(0)',offset:1}];}
  function entryLightFrames(){return [{transform:'translate3d(-66.666667%,0,0)',offset:0},{transform:'translate3d(-66.666667%,0,0)',offset:.16},{transform:'translate3d(0,0,0)',offset:1}];}
  // Least-squares fit to Ukraine y175→711 and Ireland y108→175 at 40ms
  // intervals. Both give .718 with the landing tangent constrained to zero.
  const easeOut='cubic-bezier(.333333,.718,.666667,1)';
  const easeIn='cubic-bezier(.333333,0,.666667,.333333)';
  // SVT 80.36–84.22 / 122.68–125.88: remove scored bars, pack the
  // remaining rows bottom-up, then return the scored bars from the left.
  // A scored row participates even when its rank has not changed.
  function rankPlan(before,after,awarded,{batch=false,rows=13,mobile=false,stationary=true}={}){
    const old=new Map(before.map((id,i)=>[id,i])),scored=new Set(awarded);
    const cues=after.map((id,to)=>({id,from:old.get(id),to,kind:scored.has(id)?'award':!mobile&&Math.floor(old.get(id)/rows)!==Math.floor(to/rows)?'cross':'glide'})).filter(c=>stationary&&c.kind==='award'||c.from!==c.to);
    const faded=cues.filter(c=>c.kind!=='glide').sort((a,b)=>b.from-a.from);
    const packed=cues.filter(c=>c.kind!=='award').sort((a,b)=>b.to-a.to);
    const returned=cues.filter(c=>c.kind==='award').sort((a,b)=>b.to-a.to);
    const gap=(max,span,length)=>Math.min(max,span/Math.max(1,length-1));
    if(batch){
      faded.forEach((c,i)=>{c.out=i*gap(80,960,faded.length);c.fade=400;});
      packed.forEach((c,i)=>{c.start=560+i*gap(80,1120,packed.length);if(c.kind==='cross')c.start=Math.max(c.start,c.out+c.fade+80);c.travel=c.kind==='cross'?500:320;});
      const base=Math.max(0,...faded.map(c=>c.out+c.fade+240),...packed.map(c=>c.start+80));
      returned.forEach((c,i)=>{c.start=base+i*gap(200,1600,returned.length);c.travel=500;});
    }else{
      returned.forEach(c=>{c.out=0;c.fade=320;});
      packed.forEach((c,i)=>{
        const start=800+i*gap(20,400,packed.length);
        if(c.kind==='cross'){c.out=start-240;c.fade=400;c.start=start+240;c.travel=500;}
        else{c.start=start;c.travel=320;}
      });
      const base=Math.max(1880,...packed.map(c=>c.start+c.travel+(c.kind==='cross'?180:360)));
      returned.forEach(c=>{c.start=base;c.travel=500;});
    }
    return {duration:Math.max(1,...cues.map(c=>c.start+c.travel)),cues};
  }
  function shifted(transform,x,y){
    return transform.replace(/translate\(([-.\d]+)%, ([-.\d]+)%\)/,(_,a,b)=>`translate(${Number((Number(a)+x).toFixed(8))}%, ${Number((Number(b)+y).toFixed(8))}%)`);
  }
  function reorderFrames(from,to,cue,duration){
    const at=ms=>Math.min(1,ms/duration);
    if(cue.kind==='glide')return [
      {transform:from,opacity:1,offset:0},
      {transform:from,opacity:1,offset:at(cue.start),easing:easeOut},
      {transform:to,opacity:1,offset:at(cue.start+cue.travel)},
      {transform:to,opacity:1,offset:1}];
    const inset=cue.kind==='award'?[-67/491*100,0]:[0,-67/56*100];
    const frames=[{transform:from,opacity:1,offset:0},
      {transform:from,opacity:1,offset:at(cue.out),easing:easeIn},
      {transform:from,opacity:0,offset:at(cue.out+cue.fade)},
      {transform:shifted(to,...inset),opacity:0,offset:at(cue.out+cue.fade+1)}];
    // Native keyframes interpolate continuously between these measured 20ms
    // samples: quadratic translation with a separate linear opacity envelope.
    for(let i=0;i<=25;i++){
      const u=i/25,remaining=(1-u)*(1-u);
      frames.push({transform:i===25?to:shifted(to,inset[0]*remaining,inset[1]*remaining),opacity:u,offset:at(cue.start+cue.travel*u)});
    }
    frames.push({transform:to,opacity:1,offset:1});return frames;
  }
  function twelveFrames(){return [{transform:'translate3d(-100%,0,0)'},{transform:'translate3d(20%,0,0)'}];}
  // Swiss caption, 120.0–121.5. The last few pixels of the rise take
  // longer than the first half. The exit accelerates under the yellow wash.
  function twelveLabelFrames(){
    const frame=(ms,x,y,opacity=1,easing='linear')=>({offset:ms/timing.twelve,opacity,easing,
      transform:`translate3d(${x/4.91}%,${y/.56}%,0)`});
    return [
      frame(0,0,42,0),frame(100,0,42,0,easeOut),frame(180,0,18,1,easeOut),
      frame(420,0,0),frame(1000,0,0,1,easeIn),
      {offset:1300/timing.twelve,opacity:1},frame(1500,244,0,0),
      frame(timing.twelve,244,0,0)
    ];
  }
  function countProgress(p,publicVote=false){
    const u=Math.max(0,Math.min(1,p));
    return publicVote?u:u*u*(3-2*u);
  }
  return Object.freeze({timing,publicTiming,palette,curtainColours,curtainWidths,curtainCover,curtainClear,curtainTail,curtainClearWidths,curtainPaneFrames,curtainColourFrames,entryDelay,entryFrames,entryLightFrames,rankPlan,reorderFrames,twelveFrames,twelveLabelFrames,countProgress});
});
