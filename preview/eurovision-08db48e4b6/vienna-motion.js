(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.ESCVienna=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // Reconstructed from Montenegro's opening ballot in the official 2015
  // final. See TIMING.txt for observed intervals and measurement limits.
  const timing=Object.freeze({flight:480,fill:400,countDelay:240,count:480,read:160,move:1200,crossMove:1600,restingOpacity:.24,
    settle:400,stagger:160,smallRead:720,hold:400,
    hostOut:320,expandLead:240,expand:1200,expandStagger:80,
    easing:'cubic-bezier(.42,0,.58,1)'});
  function rowFrames(track,from,to,mobile){
    // Vienna carries the complete pill, flag, country and total across the
    // board in a straight glide. There is no erased name or column wrap.
    return [{transform:track.transformAt(from,mobile),offset:0},
      {transform:track.transformAt(to,mobile),offset:1}];
  }
  function moveDuration(track,from,to,mobile){
    const n=track.geometry.rowsPerColumn;
    return !mobile&&Math.floor(from/n)!==Math.floor(to/n)?timing.crossMove:timing.move;
  }
  function wrapFrames(track,from,to,oldIndex,newIndex,mobile){
    const n=track.geometry.rowsPerColumn,distance=Math.abs(to-from),direction=to<from?1:-1;
    const affected=to<from?oldIndex>=to&&oldIndex<from:oldIndex>from&&oldIndex<=to;
    if(mobile||!distance||!affected||newIndex!==oldIndex+direction||Math.floor(oldIndex/n)===Math.floor(newIndex/n))return null;
    const passed=to<from?from-oldIndex:oldIndex-from,center=(passed-.5)/distance;
    const half=Math.max(1/distance,.18),start=Math.max(0,center-half),end=Math.min(1,center+half);
    const step=100/track.geometry.visibleRows/track.geometry.rowFraction;
    const old=track.transformAt(oldIndex,false),next=track.transformAt(newIndex,false);
    const out=`${old} translateY(${direction*step}%)`,enter=`${next} translateY(${-direction*step}%)`;
    const hiddenOut=direction>0?'inset(0 0 100% 0)':'inset(100% 0 0 0)';
    const hiddenIn=direction>0?'inset(100% 0 0 0)':'inset(0 0 100% 0)';
    // Two edge-clipped copies occupy the adjoining column slots during the
    // handoff. The recipient itself still takes the uninterrupted diagonal.
    const frames=(a,b,clipA,clipB)=>[
      {transform:a,clipPath:clipA,offset:0},
      {transform:a,clipPath:clipA,offset:start,easing:'cubic-bezier(.35,0,.65,1)'},
      {transform:b,clipPath:clipB,offset:end},
      {transform:b,clipPath:clipB,offset:1}
    ];
    return {outgoing:frames(old,out,'inset(0)',hiddenOut),incoming:frames(enter,next,hiddenIn,'inset(0)')};
  }
  function neighborFrames(track,from,to,oldIndex,newIndex,mobile){
    const distance=Math.abs(to-from),direction=to<from?1:-1;
    const affected=to<from?oldIndex>=to&&oldIndex<from:oldIndex>from&&oldIndex<=to;
    // Countback can also reorder an unrelated tie after the final jury.
    // Those rows are not part of this award's one-slot displacement wave.
    if(!distance||!affected||newIndex!==oldIndex+direction)return rowFrames(track,oldIndex,newIndex,mobile);
    const passed=to<from?from-oldIndex:oldIndex-from;
    const center=(passed-.5)/distance;
    // The neighboring pills yield in rank order. Overlapping windows avoid
    // tiny per-row snaps while retaining the observed bottom-to-top wave.
    const half=Math.max(1/distance,.09),start=Math.max(0,center-half),end=Math.min(1,center+half);
    return [{transform:track.transformAt(oldIndex,mobile),offset:0},
      {transform:track.transformAt(oldIndex,mobile),offset:start,easing:'cubic-bezier(.35,0,.65,1)'},
      {transform:track.transformAt(newIndex,mobile),offset:end},
      {transform:track.transformAt(newIndex,mobile),offset:1}];
  }
  return Object.freeze({timing,rowFrames,neighborFrames,moveDuration,wrapFrames});
});
