(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.ESCMoscow=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // Official 2009 final, Spain and Switzerland. See TIMING.txt.
  const timing=Object.freeze({colour:400,anticipate:280,flight:480,read:280,move:1000,
    stagger:100,listIn:280,listRead:1400,headerFlight:320,fold:1440,foldLead:120,delivery:1120,smallRead:360,hold:520});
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
  function pillFrames(start,end){
    const sx=start.left+start.width/2,sy=start.top+start.height/2,ex=end.left+end.width/2,ey=end.top+end.height/2;
    const at=(p,x,y)=>`translate3d(${(sx-ex)*(1-p)/end.width*100}%,${(sy-ey)*(1-p)/end.height*100}%,0) scale(${x},${y})`;
    const rx=start.width/end.width,ry=start.height/end.height;
    // The original carries the pill continuously through its size peak. Two
    // independent ease-in/out segments introduced a visible mid-flight stop.
    const width=curve([[0,rx],[.38,rx*1.46],[1,1]]);
    const height=curve([[0,ry],[.38,ry*1.46],[1,1]]);
    return Array.from({length:65},(_,i)=>({offset:i/64,transform:at(i/64,width(i/64),height(i/64))}));
  }
  function rowFrames(track,from,to,mobile){
    // Complete rows travel vertically. A column crossing is hidden above
    // the right column and below the left; no diagonal name flight or wipe.
    return track.buildTileFrames(from,to,mobile);
  }
  function neighborFrames(track,from,to,oldIndex,newIndex,mobile){
    const frames=track.buildNeighborFrames(from,to,oldIndex,newIndex,mobile);
    const boundary=frames.findIndex(frame=>frame.clipPath!=='inset(0)');
    if(mobile||boundary<0)return frames;
    // A boundary neighbour slides off the bottom and back in at the top.
    // Stockholm's horizontal wipe creates a distracting flash in silver rows.
    const start=frames[Math.max(0,boundary-1)].offset,end=frames.at(-2).offset;
    return [
      {transform:track.transformAt(oldIndex,mobile),opacity:1,offset:0},
      ...track.buildTileFrames(oldIndex,newIndex,mobile).map(frame=>({...frame,offset:start+frame.offset*(end-start)})),
      {transform:track.transformAt(newIndex,mobile),opacity:1,offset:1}
    ];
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
    return {rotation,outgoing,shade};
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
  return Object.freeze({timing,fold,pillFrames,rowFrames,neighborFrames,headerFrames,foldTracks,boardRevealFrames});
});
