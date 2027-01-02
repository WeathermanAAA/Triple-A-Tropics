(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.ESCCopenhagen=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // Germany's ten points to Poland in the official 2014 final.
  // Crystal transfer, rolling total, then a complete-row diagonal move.
  // Re-measured from decoded broadcast frames, including the 720ms glide.
  // Original footage repeats each 25fps graphic frame in its 50fps stream.
  // Stagger the three long right-column flights by six source frames.
  // Three frames suffice on the left. The final departure stays at 960 ms.
  const timing=Object.freeze({insetLaunch:Object.freeze([0,240,480,600,720,840,960]),flight:760,fill:200,countDelay:0,count:400,read:200,
    move:720,neighborMove:760,settle:40,stagger:160,smallRead:560,hold:600,expand:600,
    restingOpacity:1,easing:'linear'});
  const easeIn='cubic-bezier(.333333,0,.666667,.333333)';
  const easeOut='cubic-bezier(.333333,.666667,.666667,1)';
  function interpolate(start,end,p){
    const coordinates=value=>value.match(/-?[\d.]+(?=%)/g).map(Number);
    const a=coordinates(start),b=coordinates(end);
    return `translate(${a[0]+(b[0]-a[0])*p}%, ${a[1]+(b[1]-a[1])*p}%)`;
  }
  function rowFrames(track,from,to,mobile){
    const start=track.transformAt(from,mobile),end=track.transformAt(to,mobile);
    const at=p=>interpolate(start,end,p);
    // 160ms acceleration, 400ms constant velocity, 160ms deceleration.
    // Poland travelled 435px horizontally: 62px, 311px, then 62px.
    return [{transform:start,offset:0,easing:easeIn},
      {transform:at(1/7),offset:2/9,easing:'linear'},
      {transform:at(6/7),offset:7/9,easing:easeOut},
      {transform:end,offset:1}];
  }
  function displaced(from,to,oldIndex,newIndex){
    const direction=to<from?1:-1;
    const affected=to<from?oldIndex>=to&&oldIndex<from:oldIndex>from&&oldIndex<=to;
    return affected&&newIndex===oldIndex+direction;
  }
  function waveDelay(from,to,oldIndex){
    // In the five-row sample each neighbour follows 40ms after the last.
    // Montenegro, Italy, Finland, Iceland and Spain move 53px in 14
    // intervals: four accelerating, six linear, four braking. The last
    // displaced slat docks at 720ms, leaving a 40ms stationary tail.
    // Longer custom rosters compress the starts into the same 160ms.
    return (Math.abs(from-oldIndex)-1)*Math.min(40,160/Math.max(1,Math.abs(to-from)-1));
  }
  function wrapFrames(track,from,to,oldIndex,newIndex,mobile){
    const {rowsPerColumn:n}=track.geometry;
    if(mobile||!displaced(from,to,oldIndex,newIndex)||Math.floor(oldIndex/n)===Math.floor(newIndex/n))return null;
    // These contiguous slats roll through both edges together. A single
    // element jumping columns halfway through exposes a half-height gap.
    const down=newIndex>oldIndex,delay=waveDelay(from,to,oldIndex);
    const path=track.buildTileFrames(oldIndex,newIndex,false);
    const edgeFrames=(start,end,entering)=>{
      const frame=(ms,p,easing)=>{
        const hidden=(entering?1-p:p)*100;
        const clipPath=entering===down?`inset(${hidden}% 0 0 0)`:`inset(0 0 ${hidden}% 0)`;
        return {transform:p===0?start:p===1?end:interpolate(start,end,p),
          clipPath,offset:ms/timing.neighborMove,easing};
      };
      return [frame(0,0,'linear'),frame(delay,0,easeIn),frame(delay+160,1/5,'linear'),
        frame(delay+400,4/5,easeOut),frame(delay+560,1,'linear'),frame(timing.neighborMove,1,'linear')];
    };
    return {outgoing:edgeFrames(path[0].transform,path[1].transform,false),
      incoming:edgeFrames(path.at(-2).transform,path.at(-1).transform,true)};
  }
  function neighborFrames(track,from,to,oldIndex,newIndex,mobile){
    // The awarded plate crosses diagonally. A displaced neighbour at the
    // column boundary exits below the board and enters above the next column.
    if(!displaced(from,to,oldIndex,newIndex))return rowFrames(track,oldIndex,newIndex,mobile);
    const delay=waveDelay(from,to,oldIndex);
    const offset=t=>(delay+t)/timing.neighborMove;
    const start=track.transformAt(oldIndex,mobile),end=track.transformAt(newIndex,mobile);
    const crossing=!mobile&&Math.floor(oldIndex/track.geometry.rowsPerColumn)!==Math.floor(newIndex/track.geometry.rowsPerColumn);
    const path=crossing?track.buildTileFrames(oldIndex,newIndex,false):null;
    const at=p=>!path?interpolate(start,end,p):p<.5?interpolate(start,path[1].transform,p*2):interpolate(path[3].transform,end,(p-.5)*2);
    return [{transform:start,offset:0},
      {transform:start,offset:offset(0),easing:easeIn},
      {transform:at(1/5),offset:offset(160),easing:'linear'},
      ...(path?path.slice(1,-1).map(frame=>({...frame,offset:offset(280)})):[]),
      {transform:at(4/5),offset:offset(400),easing:easeOut},
      {transform:end,offset:offset(560)},
      {transform:end,offset:1}];
  }
  return Object.freeze({timing,rowFrames,neighborFrames,wrapFrames});
});
