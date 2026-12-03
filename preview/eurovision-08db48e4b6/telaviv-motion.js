(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCTelAviv=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // KAN/EBU official final, Portugal ballot 11477–11509s, 25fps.
  // Dialogue/reaction holds are shortened; graphic movement is frame-fitted.
  const timing=Object.freeze({intro:480,listIn:520,listStagger:80,listRead:1280,
    hostOut:480,hostDelay:160,boardDelay:280,boardIn:560,boardStagger:80,count:560,read:360,
    flight:600,fill:440,twelveFill:440,twelveInkDelay:160,twelveInk:280,twelveCount:80,move:1000,hold:800,retire:440,easing:'cubic-bezier(.25,.1,.25,1)'});
  const publicTiming=Object.freeze({badgeIn:240,read:1000,wash:520,countDelay:240,count:640,move:1000,hold:640,retire:200});
  function flightFrames(start,end){
    const x=(start.left-end.left)/end.width*100,y=(start.top-end.top)/end.height*100;
    const sx=start.width/end.width,sy=start.height/end.height;
    // 25fps source: 106.84–107.44. The face turns edge-on at 107.08,
    // opens from the other side and settles squarely over the flag inlet.
    // A positive projected width keeps the reverse face's ink readable.
    const n=value=>Number(value.toFixed(5));
    return Array.from({length:31},(_,i)=>{
      const t=i/30,u=t*t*(3-2*t),bank=Math.sin(Math.PI*t);
      const turn=t<.4?t/.4*.5:.5+(t-.4)/.6*.5;
      const face=Math.max(.025,Math.abs(Math.cos(Math.PI*turn)));
      return {offset:t,transform:i===30?'translate3d(0,0,0) scale(1,1) rotate(0deg)':
        `translate3d(${n(x*(1-u))}%,${n(y*(1-t))}%,0) scale(${n((sx+(1-sx)*u)*face)},${n(sy+(1-sy)*u+bank*.08)}) skewY(${n(-18*Math.sin(2*Math.PI*turn))}deg) rotate(${n(-4*bank)}deg)`};
    });
  }
  function compactDelay(index){return (index%5)*timing.listStagger;}
  function sweepFrames(travel){return [
    {offset:0,transform:'translate3d(0,0,0) scaleX(1)'},
    {offset:.28,transform:`translate3d(${travel*.2}%,0,0) scaleX(1.8)`},
    {offset:.72,transform:`translate3d(${travel*.8}%,0,0) scaleX(1.3)`},
    {offset:1,transform:`translate3d(${travel}%,0,0) scaleX(1)`}
  ];}
  function rowFrames(track,from,to,mobile){return [{transform:track.transformAt(from,mobile),opacity:1},{transform:track.transformAt(to,mobile),opacity:1}];}
  return Object.freeze({timing,publicTiming,flightFrames,rowFrames,compactDelay,sweepFrames});
});
