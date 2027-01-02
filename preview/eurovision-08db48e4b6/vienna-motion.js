(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.ESCVienna=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // Reconstructed from Montenegro's opening ballot in the official 2015
  // final. See TIMING.txt for observed intervals and measurement limits.
  const timing=Object.freeze({flight:480,
    // Montenegro f446–488. Each 1–7 disc flies for 18 frames, with
    // text and score entry starting 8 and 12 frames into its flight.
    compactFlight:720,compactEase:'cubic-bezier(.4,0,.6,1)',compactAppear:320,compactCountDelay:480,
    // ORF Montenegro twelve, 97.60–98.60. The disc moves 300px in 25 frames.
    twelveFlight:1000,twelveEase:'cubic-bezier(.4,0,.6,1)',fill:400,countDelay:240,count:480,read:160,move:1200,crossMove:1600,restingOpacity:.24,
    settle:400,stagger:160,smallRead:720,hold:400,
    hostOut:320,expandLead:240,expand:1200,expandStagger:80,
    neighborGlide:400,easing:'linear'});
  const stepEase='cubic-bezier(.42,0,.58,1)';
  function rowFrames(track,from,to,mobile){
    // Vienna carries the complete pill, flag, country and total across the
    // board in a straight glide. There is no erased name or column wrap.
    // Independent fits for the eight/ten diagonals and twelve climb. Keep
    // easing on this track only. Applying a global ease to neighbours as
    // well doubles their acceleration and bunches them near the middle.
    const diagonal=moveDuration(track,from,to,mobile)===timing.crossMove;
    const easing=diagonal?'cubic-bezier(.404,0,.601,1)':'cubic-bezier(.404,0,.567,1)';
    return [{transform:track.transformAt(from,mobile),offset:0,easing},
      {transform:track.transformAt(to,mobile),offset:1}];
  }
  function moveDuration(track,from,to,mobile){
    const n=track.geometry.rowsPerColumn;
    return !mobile&&Math.floor(from/n)!==Math.floor(to/n)?timing.crossMove:timing.move;
  }
  function yieldWindow(track,from,to,oldIndex,mobile){
    // Montenegro 63.60–65.20 in the local extract. Each flag travels a
    // single pitch in ~10 frames. Consecutive flag midpoints are 48ms
    // apart over 25 positions (61.5ms across the 13-place twelve climb).
    const duration=moveDuration(track,from,to,mobile);
    const distance=Math.abs(to-from);
    const travel=Math.max(timing.neighborGlide,duration/distance);
    const delay=(Math.abs(from-oldIndex)-1)*(duration-travel)/distance;
    return [delay/duration,(delay+travel)/duration];
  }
  function wrapFrames(track,from,to,oldIndex,newIndex,mobile){
    const n=track.geometry.rowsPerColumn,distance=Math.abs(to-from),direction=to<from?1:-1;
    const affected=to<from?oldIndex>=to&&oldIndex<from:oldIndex>from&&oldIndex<=to;
    if(mobile||!distance||!affected||newIndex!==oldIndex+direction||Math.floor(oldIndex/n)===Math.floor(newIndex/n))return null;
    const [start,end]=yieldWindow(track,from,to,oldIndex,mobile);
    const step=100/track.geometry.visibleRows/track.geometry.rowFraction;
    const old=track.transformAt(oldIndex,false),next=track.transformAt(newIndex,false);
    const out=`${old} translateY(${direction*step}%)`,enter=`${next} translateY(${-direction*step}%)`;
    const hiddenOut=direction>0?'inset(0 0 100% 0)':'inset(100% 0 0 0)';
    const hiddenIn=direction>0?'inset(100% 0 0 0)':'inset(0 0 100% 0)';
    // Two edge-clipped copies occupy the adjoining column slots during the
    // handoff. The recipient itself still takes the uninterrupted diagonal.
    const frames=(a,b,clipA,clipB)=>[
      {transform:a,clipPath:clipA,offset:0},
      {transform:a,clipPath:clipA,offset:start,easing:stepEase},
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
    const [start,end]=yieldWindow(track,from,to,oldIndex,mobile);
    return [{transform:track.transformAt(oldIndex,mobile),offset:0},
      {transform:track.transformAt(oldIndex,mobile),offset:start,easing:stepEase},
      {transform:track.transformAt(newIndex,mobile),offset:end},
      {transform:track.transformAt(newIndex,mobile),offset:1}];
  }
  return Object.freeze({timing,rowFrames,neighborFrames,moveDuration,wrapFrames});
});
