(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.ESCDusseldorf=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // Official 2011 final, Bulgaria's ballot, 8965–8987s (25fps).
  // The picture/list cuts and presenter pauses are adapted for continuous UI.
  const timing=Object.freeze({intro:1100,smallFlight:920,stagger:80,listIn:800,
    smallRead:700,expand:880,anticipate:240,flight:1160,fill:200,read:240,
    move:600,neighborMove:600,settle:400,hold:600,restingOpacity:.25,easing:'linear'});
  const lerp=(a,b,p)=>a+(b-a)*p;
  const smooth=t=>t*t*(3-2*t);
  // Horizontal centres of the pink eight from 8976.84 to 8977.80,
  // normalized to the tray/flag distance. The ten follows the same route.
  // The seven lavender tiles have a gentler, nearly symmetric acceleration.
  const pink=[0,.010,.037,.074,.132,.218,.318,.423,.522,.599,.676,.736,
    .787,.829,.867,.893,.922,.939,.956,.970,.980,.986,.993,.996,1];
  function pinkProgress(t){
    const x=t*(pink.length-1),i=Math.min(pink.length-2,Math.floor(x)),f=x-i;
    const left=i===0?0:(pink[i+1]-pink[i-1])/2;
    const right=i===pink.length-2?0:(pink[i+2]-pink[i])/2;
    return lerp(pink[i],pink[i+1],smooth(f))+f*(1-f)*((1-f)*left-f*right);
  }
  function flightFrames(start,end,small=false){
    const sx=start.left+start.width/2,sy=start.top+start.height/2;
    const ex=end.left+end.width/2,ey=end.top+end.height/2;
    const frames=[];
    for(let i=0;i<=64;i++){
      const t=i/64,travel=Math.min(1,t/(small?.94:.75));
      const p=small?smooth(travel):pinkProgress(travel);
      // The high tile briefly covers the flag at tray size before contracting.
      const settle=t===1?1:smooth(Math.max(0,(t-(small?.86:.81))/(small?.14:.19)));
      const scaleX=lerp(start.width/end.width,1,settle);
      const scaleY=lerp(start.height/end.height,1,settle);
      const x=(lerp(sx,ex,p)-ex)/end.width*100,y=(lerp(sy,ey,p)-ey)/end.height*100;
      const tilt=t===1?0:-Math.sin(travel*Math.PI)*(small?2:4);
      frames.push({offset:t,transform:`translate3d(${x}%,${y}%,0) scale(${scaleX},${scaleY}) perspective(400px) rotateY(${tilt}deg)`});
    }
    return frames;
  }
  function glintFrames(small){
    const shine=(offset,x,opacity)=>({offset,opacity,transform:`translateX(${x}%)`});
    // The glass catches the light on departure. Only the large travelling
    // tile picks up a second diagonal reflection while reducing to a badge.
    const launch=[shine(0,-45,.2),shine(.065,-14,.93),shine(.17,26,.72),shine(.26,60,0)];
    return small?[...launch,shine(1,60,0)]:[...launch,shine(.78,-60,0),
      shine(.86,-24,.76),shine(.91,4,.83),shine(1,58,0)];
  }
  function settleFrames(){
    return [{opacity:1,clipPath:'inset(0)',offset:0,easing:'cubic-bezier(.42,0,.58,1)'},
      {opacity:1,clipPath:'inset(0 83% 0 0)',offset:.92},
      {opacity:.25,clipPath:'inset(0 84% 0 0)',offset:1}];
  }
  function rowFrames(track,from,to,mobile){
    // Unlike 2009, the complete illuminated row crosses directly between columns.
    return [{transform:track.transformAt(from,mobile),offset:0,easing:'cubic-bezier(.27,.2,.71,.85)'},
      {transform:track.transformAt(to,mobile),offset:1}];
  }
  function neighborFrames(track,from,to,oldIndex,newIndex,mobile){
    const start=track.transformAt(oldIndex,mobile),end=track.transformAt(newIndex,mobile);
    const affected=to<from?oldIndex>=to&&oldIndex<from:oldIndex>from&&oldIndex<=to;
    if(!affected||Math.abs(newIndex-oldIndex)!==1)return rowFrames(track,oldIndex,newIndex,mobile);
    const distance=Math.abs(from-to),passed=Math.abs(from-oldIndex)-1;
    const delay=passed*Math.min(40,160/Math.max(1,distance-1))/timing.move;
    const cross=!mobile&&Math.floor(oldIndex/track.geometry.rowsPerColumn)!==Math.floor(newIndex/track.geometry.rowsPerColumn);
    const path=cross?track.buildTileFrames(oldIndex,newIndex,false):[{transform:start,offset:0},{transform:end,offset:1}];
    return [{transform:start,offset:0},...path.map(frame=>({...frame,offset:delay+frame.offset*(1-delay)}))];
  }
  function panelFrames(){
    // The list clears first. Keep the entering board's clip edge on the
    // bottom rail while the top edge follows it up through the opening.
    const lift=(offset,y)=>({transform:`translateY(${y}%)`,offset});
    const board=(offset,y)=>({...lift(offset,y),clipPath:y?`inset(0 0 ${y}% 0)`:'inset(0)'});
    return {
      incoming:[board(0,100),board(.226,82.4),board(.518,45.5),board(.777,22),board(1,0)],
      outgoing:[lift(0,0),lift(.226,-40),lift(.518,-86),lift(1,-157)]
    };
  }
  return Object.freeze({timing,flightFrames,glintFrames,settleFrames,rowFrames,neighborFrames,panelFrames});
});
