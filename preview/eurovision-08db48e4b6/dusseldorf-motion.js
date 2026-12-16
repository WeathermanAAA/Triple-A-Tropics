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
  // Bulgaria's twelve, 8993.24–8996.40. After crossing for 24 frames
  // the full-size face holds for three frames before shrinking in six.
  const twelveTiming=Object.freeze({...timing,flight:1320,fill:80,read:80,
    move:840,neighborMove:840,afterMove:160,settle:680});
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
  function flightFrames(start,end,small=false,amount=8){
    const sx=start.left+start.width/2,sy=start.top+start.height/2;
    const ex=end.left+end.width/2,ey=end.top+end.height/2;
    const frames=[],count=amount===12?132:64;
    const reach=small?.94:amount===12?960/twelveTiming.flight:.75;
    const shrink=small?.86:amount===12?1080/twelveTiming.flight:.81;
    for(let i=0;i<=count;i++){
      const t=i/count,travel=Math.min(1,t/reach);
      const p=small?smooth(travel):pinkProgress(travel);
      // The high tile briefly covers the flag at tray size before contracting.
      const settle=t===1?1:smooth(Math.max(0,(t-shrink)/(1-shrink)));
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
  function settleFrames(amount=8){
    // Right edge of the retreating pink light in the 444px wide plate.
    if(amount===12){
      const widths=[444,437,414,384,346,310,277,242,212,185,160,140,122,108,98,86,78,71];
      return widths.map((width,i)=>({offset:i/(widths.length-1),opacity:i===widths.length-1?timing.restingOpacity:1,
        clipPath:`inset(0 ${(444-width)/444*100}% 0 0)`}));
    }
    return [{opacity:1,clipPath:'inset(0)',offset:0,easing:'cubic-bezier(.42,0,.58,1)'},
      {opacity:1,clipPath:'inset(0 83% 0 0)',offset:.92},
      {opacity:.25,clipPath:'inset(0 84% 0 0)',offset:1}];
  }
  function rowFrames(track,from,to,mobile){
    // Unlike 2009, the complete illuminated row crosses directly between columns.
    return [{transform:track.transformAt(from,mobile),offset:0},
      {transform:track.transformAt(to,mobile),offset:1}];
  }
  function neighborFrames(track,from,to,oldIndex,newIndex,mobile){
    // The displaced rows glide at the same time as the pink plate.
    return track.buildTileFrames(oldIndex,newIndex,mobile);
  }
  function panelFrames(){
    // 8971.00–8972.16. The last name in the list and the first name on
    // the scoreboard share one vertical track. Keep the gap between them
    // fixed rather than easing each panel independently.
    const rise=[0,4,14,30,54,87,131,186,251,322,394,461,521,574,620,660,
      694,723,749,770,789,805,818,829,838,846,852,856,859,861];
    const lift=(i,y)=>({transform:`translateY(${y}%)`,offset:i/(rise.length-1)});
    return {
      duration:280+timing.expand,
      incoming:rise.map((shift,i)=>{
        const y=Math.min(100,(861-shift)/748*100);
        return {...lift(i,y),clipPath:y?`inset(0 0 ${y}% 0)`:'inset(0)'};
      }),
      outgoing:rise.map((shift,i)=>lift(i,-shift/610*100))
    };
  }
  const twelve=Object.freeze({timing:twelveTiming,rowFrames,neighborFrames});
  return Object.freeze({timing,flightFrames,glintFrames,settleFrames,rowFrames,neighborFrames,panelFrames,twelve});
});
