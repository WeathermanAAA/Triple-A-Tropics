(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCKyiv=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // UA:PBC/EBU final: Sweden/Azerbaijan ballots, 10083–10164s, 25fps.
  const timing=Object.freeze({intro:600,linkedIntro:1560,smallFlight:500,trayHold:20,stagger:40,listIn:400,listRead:960,
    hostOut:320,listOut:240,listOutDelay:360,boardIn:320,boardDelay:160,boardStagger:40,
    nameIn:280,nameDelay:880,totalIn:240,totalDelay:1160,boardRead:240,
    smallRead:320,flagReturn:240,flight:680,fill:480,count:640,
    // Belarus: touchdown 140.80, count 141.72, flag 141.80, rank 142.72.
    twelveRead:440,twelveCount:720,flagDelay:80,twelveRankDelay:280,
    reactionDelay:80,reaction:360,reactionEase:'cubic-bezier(.333333,.666667,.666667,1)',
    move:560,hold:640,retire:440,easing:'cubic-bezier(.333333,.666667,.666667,1)',
    flightEase:'linear',moveEase:'linear'});
  // The opening boxes keep their tray x-coordinate during the upward leg.
  // Measured 25fps y samples: 896,869,818,773,732,695,663,635,613,594,580,571,567,566.
  function riseFrames(start,end){
    const from=`translate3d(0,${(start.top-end.top)/end.height*100}%,0)`;
    return [{transform:from,offset:0},{transform:from,offset:timing.trayHold/timing.smallFlight,easing:timing.easing},
      {transform:'translate3d(0,0,0)',offset:1}];
  }
  // One mounted box owns both legs; no DOM/texture handoff at the corner.
  function openingFrames(start,end){
    const x=(start.left-end.left)/end.width*100,y=(start.top-end.top)/end.height*100;
    // The tray tile is 98px, the inlet 100px. Carry its original width
    // up to the corner and let the two pixels grow on the sideways leg.
    const scale=`scale(${start.width/end.width},${start.height/end.height})`;
    const duration=timing.smallFlight+timing.listIn,from=`translate3d(${x}%,${y}%,0) ${scale}`;
    return [{transform:from,offset:0},{transform:from,offset:timing.trayHold/duration,easing:timing.easing},
      {transform:`translate3d(${x}%,0,0) ${scale}`,offset:timing.smallFlight/duration,easing:timing.easing},
      {transform:'translate3d(0,0,0)',offset:1}];
  }
  function sideFrames(offset){return [{transform:`translate3d(${offset}%,0,0)`},{transform:'translate3d(0,0,0)'}];}
  function inkFrames(){return [{transform:'translate3d(0,100%,0)'},{transform:'translate3d(0,0,0)'}];}
  const publicTiming=Object.freeze({badgeIn:160,read:640,wash:360,count:640,move:720,hold:360,retire:160});
  // The red box and the moving row were tracked independently in the
  // Azerbaijan ballot. Both traverse x188…704 in 12 frames at 25fps,
  // with displacements 0,83,158,226,288,340,387,426,460,484,502,512,516.
  // Keep the cue envelopes. The flight begins with a short tray hold,
  // and the completed rank settles for two frames before the read.
  const motion=480;
  function flightFrames(start,end){
    const origin=`translate3d(${(start.left-end.left)/end.width*100}%,${(start.top-end.top)/end.height*100}%,0) scale(${start.width/end.width},${start.height/end.height})`;
    return [{transform:origin,offset:0},
      {transform:origin,offset:1-motion/timing.flight,easing:timing.easing},
      {transform:'translate3d(0,0,0) scale(1,1)',offset:1}];
  }
  function fillFrames(){
    // The first 100px are already covered by the landed tile. The red
    // continuation grows out of its right edge, never out of the flag.
    return [{transform:'scaleX(0.19607843)',offset:0,easing:timing.easing},
      {transform:'scaleX(1)',offset:400/timing.fill},{transform:'scaleX(1)',offset:1}];
  }
  function rowFrames(track,from,to,mobile){
    const end=track.transformAt(to,mobile);
    return [{transform:track.transformAt(from,mobile),opacity:1,offset:0,easing:timing.easing},
      {transform:end,opacity:1,offset:motion/timing.move},{transform:end,opacity:1,offset:1}];
  }
  return Object.freeze({timing,publicTiming,riseFrames,openingFrames,sideFrames,inkFrames,flightFrames,fillFrames,rowFrames});
});
