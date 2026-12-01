(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCKyiv=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // UA:PBC/EBU final: Sweden/Azerbaijan ballots, 10083–10164s, 25fps.
  const timing=Object.freeze({intro:600,smallFlight:500,stagger:40,listIn:480,listRead:960,
    hostOut:320,listOut:240,listOutDelay:360,boardIn:320,boardDelay:160,boardStagger:40,
    nameIn:280,nameDelay:880,totalIn:240,totalDelay:1160,boardRead:240,
    smallRead:320,flagReturn:240,flight:680,fill:480,read:400,count:640,
    move:560,hold:640,retire:440,easing:'cubic-bezier(.333333,.666667,.666667,1)'});
  // The opening boxes keep their tray x-coordinate during the upward leg.
  // Measured 25fps y samples: 896,862,812,768,726,690,659,632,610,592,579,570,566.
  function riseFrames(start,end){
    const from=`translate3d(0,${(start.top-end.top)/end.height*100}%,0)`;
    return [{transform:from,offset:0},{transform:from,offset:.03,easing:timing.easing},
      {transform:'translate3d(0,0,0)',offset:1}];
  }
  // One mounted box owns both legs; no DOM/texture handoff at the corner.
  function openingFrames(start,end){
    const x=(start.left-end.left)/end.width*100,y=(start.top-end.top)/end.height*100;
    const duration=timing.smallFlight+timing.listIn,from=`translate3d(${x}%,${y}%,0)`;
    return [{transform:from,offset:0},{transform:from,offset:15/duration,easing:timing.easing},
      {transform:`translate3d(${x}%,0,0)`,offset:timing.smallFlight/duration,easing:timing.easing},
      {transform:'translate3d(0,0,0)',offset:1}];
  }
  function sideFrames(offset){return [{transform:`translate3d(${offset}%,0,0)`},{transform:'translate3d(0,0,0)'}];}
  function inkFrames(){return [{transform:'translate3d(0,100%,0)'},{transform:'translate3d(0,0,0)'}];}
  const publicTiming=Object.freeze({badgeIn:160,read:640,wash:360,count:640,move:720,hold:360,retire:160});
  function flightFrames(start,end){return [
    {transform:`translate3d(${(start.left-end.left)/end.width*100}%,${(start.top-end.top)/end.height*100}%,0) scale(${start.width/end.width},${start.height/end.height})`},
    {transform:'translate3d(0,0,0) scale(1,1)'}
  ];}
  function rowFrames(track,from,to,mobile){return [{transform:track.transformAt(from,mobile),opacity:1},{transform:track.transformAt(to,mobile),opacity:1}];}
  return Object.freeze({timing,publicTiming,riseFrames,openingFrames,sideFrames,inkFrames,flightFrames,rowFrames});
});
