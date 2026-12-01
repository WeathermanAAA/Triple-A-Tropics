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
  function flightFrames(start,end,small=false){
    const sx=start.left+start.width/2,sy=start.top+start.height/2;
    const ex=end.left+end.width/2,ey=end.top+end.height/2;
    const frames=[];
    for(let i=0;i<=30;i++){
      const t=i/30,travel=Math.min(1,t/(small?.91:.76));
      const p=travel*travel*(3-2*travel);
      // Keep the large tray-sized tile in flight, then fold it down in place.
      const settle=t===1?1:Math.max(0,(t-(small?.91:.76))/(small?.09:.24));
      const scaleX=lerp(start.width/end.width,1,settle);
      const scaleY=lerp(start.height/end.height,1,settle);
      const x=(lerp(sx,ex,p)-ex)/end.width*100,y=(lerp(sy,ey,p)-ey)/end.height*100;
      const tilt=t===1?0:small?Math.sin(t*Math.PI*2)*-9:Math.sin(t*Math.PI*3)*-20*(1-t);
      frames.push({offset:t,transform:`translate3d(${x}%,${y}%,0) scale(${scaleX},${scaleY}) perspective(400px) rotateY(${tilt}deg)`});
    }
    return frames;
  }
  function rowFrames(track,from,to,mobile){
    // Unlike 2009, the complete illuminated row crosses directly between columns.
    return [{transform:track.transformAt(from,mobile),offset:0,easing:'cubic-bezier(.25,.1,.35,1)'},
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
  function panelFrames(){return {
    incoming:[{transform:'translateY(100%)',clipPath:'inset(0 0 100% 0)'},{transform:'translateY(0)',clipPath:'inset(0)'}],
    outgoing:[{transform:'translateY(0)'},{transform:'translateY(-122.622951%)'}]
  };}
  return Object.freeze({timing,flightFrames,rowFrames,neighborFrames,panelFrames});
});
