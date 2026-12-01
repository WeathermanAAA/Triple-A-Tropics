(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCTelAviv=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // KAN/EBU official final, Portugal ballot 11477–11509s, 25fps.
  // Dialogue/reaction holds are shortened; graphic movement is frame-fitted.
  const timing=Object.freeze({intro:480,listIn:520,listStagger:80,listRead:1280,
    hostOut:480,boardDelay:160,boardIn:560,boardStagger:80,count:560,read:360,
    flight:600,fill:440,twelveFill:440,twelveFillEase:'cubic-bezier(.25,.1,.25,1)',twelveCountDelay:0,twelveCount:560,move:640,hold:800,retire:440,easing:'cubic-bezier(.25,.1,.25,1)'});
  const publicTiming=Object.freeze({badgeIn:240,read:1000,wash:600,count:560,move:720,hold:640,retire:200});
  function flightFrames(start,end){
    const x=(start.left-end.left)/end.width*100,y=(start.top-end.top)/end.height*100;
    const sx=start.width/end.width,sy=start.height/end.height;
    // A continuous shallow arc avoids a velocity corner midway through flight.
    const n=value=>Number(value.toFixed(5)),arc=Math.min(90,Math.abs(y)*.1+24);
    return Array.from({length:31},(_,i)=>{
      const t=i/30;
      return {offset:t,transform:i===30?'translate3d(0,0,0) scale(1,1) rotate(0deg)':
        `translate3d(${n(x*(1-t))}%,${n(y*(1-t)-arc*4*t*(1-t))}%,0) scale(${n(sx+(1-sx)*t)},${n(sy+(1-sy)*t)}) rotate(${n(-12*Math.sin(Math.PI*t))}deg)`};
    });
  }
  function rowFrames(track,from,to,mobile){return [{transform:track.transformAt(from,mobile),opacity:1},{transform:track.transformAt(to,mobile),opacity:1}];}
  return Object.freeze({timing,publicTiming,flightFrames,rowFrames});
});
