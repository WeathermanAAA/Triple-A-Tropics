(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.ESCCopenhagen=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // Germany's ten points to Poland in the official 2014 final.
  // Crystal transfer, rolling total, then a complete-row diagonal move.
  // Re-measured from decoded broadcast frames, including the 720ms glide.
  // Original footage repeats each 25fps graphic frame in its 50fps stream.
  const timing=Object.freeze({flight:760,fill:200,countDelay:0,count:400,read:200,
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
  function neighborFrames(track,from,to,oldIndex,newIndex,mobile){
    // The awarded plate crosses diagonally. A displaced neighbour at the
    // column boundary exits below the board and enters above the next column.
    const distance=Math.abs(to-from),direction=to<from?1:-1;
    const affected=to<from?oldIndex>=to&&oldIndex<from:oldIndex>from&&oldIndex<=to;
    if(!distance||!affected||newIndex!==oldIndex+direction)return rowFrames(track,oldIndex,newIndex,mobile);
    const passed=Math.abs(from-oldIndex)-1;
    // The observed five-row wave starts every 40ms. Compress only the wave
    // spacing for longer custom-roster moves; each neighbour still gets 600ms.
    const delay=passed*Math.min(40,160/Math.max(1,distance-1));
    const offset=t=>(delay+t)/timing.neighborMove;
    const start=track.transformAt(oldIndex,mobile),end=track.transformAt(newIndex,mobile);
    const crossing=!mobile&&Math.floor(oldIndex/track.geometry.rowsPerColumn)!==Math.floor(newIndex/track.geometry.rowsPerColumn);
    const path=crossing?track.buildTileFrames(oldIndex,newIndex,false):null;
    const at=p=>!path?interpolate(start,end,p):p<.5?interpolate(start,path[1].transform,p*2):interpolate(path[3].transform,end,(p-.5)*2);
    return [{transform:start,offset:0},
      {transform:start,offset:offset(0),easing:easeIn},
      {transform:at(2/11),offset:offset(160),easing:'linear'},
      ...(path?path.slice(1,-1).map(frame=>({...frame,offset:offset(300)})):[]),
      {transform:at(9/11),offset:offset(440),easing:easeOut},
      {transform:end,offset:offset(600)},
      {transform:end,offset:1}];
  }
  return Object.freeze({timing,rowFrames,neighborFrames});
});
