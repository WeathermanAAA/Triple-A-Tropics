(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.ESCMoscow=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // Official 2009 final, Spain and Switzerland. See TIMING.txt.
  const timing=Object.freeze({colour:440,anticipate:200,flight:520,read:280,move:1000,
    stagger:100,bandIn:80,listLead:1560,listIn:1080,listRead:1400,listColour:280,launch:80,headerFlight:320,drop:220,fold:1440,foldLead:120,delivery:1120,smallRead:360,hold:520});
  const fold=Object.freeze({sections:11,turn:640,stagger:80,easing:'cubic-bezier(.42,0,.58,1)'});
  // Shape-preserving Hermite interpolation keeps the measured 25fps landmarks
  // without a velocity corner at every source frame (or an overshoot in travel).
  function curve(samples){
    const slopes=samples.slice(1).map((p,i)=>(p[1]-samples[i][1])/(p[0]-samples[i][0]));
    const tangents=samples.map((p,i)=>{
      if(i===0)return slopes[0];
      if(i===samples.length-1)return slopes.at(-1);
      const a=slopes[i-1],b=slopes[i];
      if(a*b<=0)return 0;
      const before=p[0]-samples[i-1][0],after=samples[i+1][0]-p[0];
      const w1=2*after+before,w2=after+2*before;
      return (w1+w2)/(w1/a+w2/b);
    });
    return t=>{
      let i=0;while(i<samples.length-2&&t>samples[i+1][0])i++;
      const [x,y]=samples[i],[end,value]=samples[i+1],h=end-x,u=(t-x)/h;
      return (2*u**3-3*u*u+1)*y+(u**3-2*u*u+u)*h*tangents[i]
        +(-2*u**3+3*u*u)*value+(u**3-u*u)*h*tangents[i+1];
    };
  }
  // Switzerland, 29.72–29.92 and 45.76–46.28 on the ballot clip. The seven
  // short throws grow later and turn over faster than the high awards.
  const drop={travel:[0,.23,.45,.65,.83,1],size:[1,1.24,1.74,2,1.24]};
  const high={travel:[0,.05,.146,.235,.327,.414,.501,.577,.65,.727,.798,.867,.934,1],
    size:[1,1.21,1.325,1.445,1.575,1.66,1.77,1.575,1.39,1.15,.935,.704,.556]};
  function pillFrames(start,end,descending=false){
    const dx=(start.left+start.width/2-end.left-end.width/2)/end.width*100;
    const dy=(start.top+start.height/2-end.top-end.height/2)/end.height*100;
    const {travel,size}=descending?drop:high,steps=travel.length-1;
    const sample=values=>curve(values.map((value,i)=>[i/steps,value]));
    const position=sample(travel);
    const scale=ratio=>sample([...size.map(value=>value*ratio),1]);
    const width=scale(start.width/end.width),height=scale(start.height/end.height);
    // Include each source frame with five interpolated samples between them.
    return Array.from({length:steps*6+1},(_,i)=>{
      const offset=i/(steps*6),remaining=1-position(offset);
      return {offset,transform:`translate3d(${dx*remaining}%,${dy*remaining}%,0) scale(${width(offset)},${height(offset)})`};
    });
  }
  function tintFrames(){
    // A larger orange copy closes over the blue pill and settles before launch.
    return [[0,0,2.06],[120,.4,1.73],[200,.7,1.53],[280,.94,1.30],[360,1,1.13],[440,1,1]]
      .map(([ms,opacity,scale])=>({offset:ms/timing.colour,opacity,transform:`scale(${scale})`}));
  }
  function crossing(path,exit,entry){
    return path.map((frame,i)=>i===0||i===5?frame:{...frame,offset:i<3?exit:entry});
  }
  function rowFrames(track,from,to,mobile,promoted=true){
    const path=track.buildTileFrames(from,to,mobile);
    if(mobile||from===to)return path;
    if(path.length===6){
      // UK 23→1 has left the right column by frame 11 and re-enters
      // beneath the left at frame 13. Keep both legs for short crossings.
      const exit=path[1].offset;
      return crossing(path,exit,exit+Math.min(.08,(1-exit)/2));
    }
    if(!promoted)return path;
    // Portugal, 8321.52–8322.52. Its name moves 7px towards the left
    // edge of the 448px plate while passing in front of the other rows.
    const lean=curve([[0,0],[.48,-7/448*100],[1,0]]);
    return [{...path[0],translate:'none'},...Array.from({length:24},(_,i)=>{
      const offset=(i+1)/25;
      return {offset,translate:`${lean(offset)}%`};
    }),{...path[1],translate:'none'}];
  }
  function neighborFrames(track,from,to,oldIndex,newIndex,mobile){
    // All displaced rows move one full pitch together for the entire
    // second. Only the boundary row disappears at the top/bottom handoff.
    const path=track.buildTileFrames(oldIndex,newIndex,mobile);
    return path.length===6?crossing(path,.25,.75):path;
  }
  // The rising pills reach the header at 240ms, then settle their 2.2x
  // overshoot for 80ms. Measured from the source's 40ms frames, not a bounce.
  function headerFrames(start,end){
    const dx=(start.left+start.width/2-end.left-end.width/2)/end.width*100;
    const dy=(start.top+start.height/2-end.top-end.height/2)/end.height*100;
    const rx=start.width/end.width,ry=start.height/end.height;
    const samples=[[0,0,0,1],[.125,.04,.14,1.02],[.25,.25,.36,1.25],
      [.375,.46,.57,1.60],[.5,.67,.76,1.94],[.625,.89,.93,2.20],
      [.75,1,1,2.06],[.875,1,1,1.44],[1,1,1,1]];
    const curves=[1,2,3].map(column=>curve(samples.map(sample=>[sample[0],sample[column]])));
    return Array.from({length:65},(_,i)=>{
      const offset=i/64,x=curves[0](offset),y=curves[1](offset),size=curves[2](offset);
      return {offset,transform:`translate3d(${dx*(1-x)}%,${dy*(1-y)}%,0) scale(${size*(rx+(1-rx)*offset)},${size*(ry+(1-ry)*offset)})`};
    });
  }
  function foldTracks(index,count=fold.sections){
    if(!Number.isInteger(count)||count<1||!Number.isInteger(index)||index<0||index>=count)throw new RangeError('Invalid fold section.');
    const turn=fold.turn/timing.fold,start=index/(Math.max(1,count-1))*(1-turn),end=start+turn;
    const at=p=>start+p*turn;
    // A quarter-turn about the horizontal axis exposes a full-depth upper
    // face. Perspective belongs to the entire board, so adjacent sections
    // share the same vanishing point instead of separate section cameras.
    const rotation=[{transform:'rotateX(0deg)',visibility:'visible',offset:0},
      {transform:'rotateX(0deg)',visibility:'visible',offset:start,easing:fold.easing},
      {transform:'rotateX(-90deg)',visibility:'visible',offset:end},
      {transform:'rotateX(-90deg)',visibility:'hidden',offset:end},
      {transform:'rotateX(-90deg)',visibility:'hidden',offset:1}];
    const outgoing=[{opacity:1,offset:0},{opacity:1,offset:start},{opacity:0,offset:at(.12)},{opacity:0,offset:1}];
    // At 28.56 the neighbouring blade is already shading the left edge of
    // the next silver face. The dark seam grows with the exposed side, then
    // thins again as the old face turns edge-on. Keep this on the vote clock.
    const lead=Math.min(start,fold.stagger/timing.fold),edge=index===0?.42:1;
    const shade=[{opacity:0,offset:0},{opacity:0,offset:start-lead},
      {opacity:lead?.23:0,offset:start},{opacity:.52*edge,offset:at(.26)},
      {opacity:.78*edge,offset:at(.51)},{opacity:.54*edge,offset:at(.78)},
      {opacity:.3*edge,offset:end},{opacity:.3*edge,offset:1}];
    // The type becomes readable on the last three frames of each turn.
    // Fade the incoming silver face alone so the slat retains its depth.
    const incoming=[{opacity:1,offset:0},{opacity:1,offset:at(520/fold.turn)},
      {opacity:.55,offset:at(560/fold.turn)},{opacity:0,offset:at(600/fold.turn)},{opacity:0,offset:1}];
    return {rotation,outgoing,incoming,shade};
  }
  function boardRevealFrames(){
    // The first flags appear around 520ms, as the first pleat flattens.
    // Without this mask, perspective exposes the next board through the
    // upper-left gaps before the broadcast's intended change of view.
    return [{clipPath:'inset(0 100% 0 0)',offset:0},
      {clipPath:'inset(0 100% 0 0)',offset:520/timing.fold},
      {clipPath:'inset(0)',offset:1400/timing.fold},
      {clipPath:'inset(0)',offset:1}];
  }
  return Object.freeze({timing,fold,pillFrames,tintFrames,rowFrames,neighborFrames,headerFrames,foldTracks,boardRevealFrames});
});
