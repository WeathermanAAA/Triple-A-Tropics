(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCTelAviv=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // KAN/EBU official final, Portugal ballot 11477–11509s, 25fps.
  // Dialogue/reaction holds are shortened; graphic movement is frame-fitted.
  const timing=Object.freeze({intro:440,listIn:320,listRead:1280,
    plateDelay:400,plateIn:560,totalDelay:760,totalIn:320,railDelay:600,railOut:520,
    hostOut:480,hostDelay:160,boardDelay:280,boardIn:560,boardStagger:80,count:560,read:360,
    reactionDelay:0,reaction:400,reactionEase:'cubic-bezier(.35,0,.65,1)',
    flight:680,fill:440,twelveFill:440,twelveInkDelay:160,twelveInk:280,twelveCount:80,goldParticles:1080,goldEmission:640,twelveMove:680,twelveRead:800,dimDelay:120,dim:400,move:1040,hold:800,retire:440,twelveRankEase:'cubic-bezier(.3,0,.7,1)',rankEase:'cubic-bezier(.32,0,.69,1)',easing:'cubic-bezier(.25,.1,.25,1)'});
  // The same 1760ms before the count hold, distributed over the actual
  // falling badge and fifteen-frame withdrawal instead of holding still.
  const publicTiming=Object.freeze({badgeIn:560,read:600,wash:600,countDelay:240,count:640,move:1040,hold:640,retire:200});
  function flightFrames(start,end){
    const x=(start.left-end.left)/end.width*100,y=(start.top-end.top)/end.height*100;
    const sx=start.width/end.width,sy=start.height/end.height;
    // 25fps source 106.80–107.48. Track the tile centre independently
    // of its projected face: the far side stays readable after the half-turn.
    const travel=[0,.024,.084,.139,.196,.275,.352,.43,.503,.57,.633,.703,.772,.828,.902,.949,.98,1];
    const n=value=>Number(value.toFixed(5));
    const slopes=travel.map((v,i)=>i===0?0:i===17?0:(travel[i+1]-travel[i-1])/2);
    return Array.from({length:69},(_,i)=>{
      const t=i/68,k=Math.min(16,Math.floor(t*17)),q=t*17-k;
      const u=(2*q**3-3*q*q+1)*travel[k]+(q**3-2*q*q+q)*slopes[k]+(-2*q**3+3*q*q)*travel[k+1]+(q**3-q*q)*slopes[k+1];
      return {offset:t,transform:i===68?'translate3d(0,0,0) scale(1,1) rotate(0deg)':
        `translate3d(${n(x*(1-u))}%,${n(y*(1-u))}%,0) scale(${n(sx+(1-sx)*u)},${n(sy+(1-sy)*u)}) rotate(0deg)`};
    });
  }
  function flightTurnFrames(){
    // Portugal 106.80–107.48, one sample per 25fps frame. The half-turn
    // happens in the middle of the flight, then the open plate glides home.
    // A projected shear tilts the top edge while keeping the side edges
    // upright, as in the source plate. Hermite interpolation avoids
    // changes of angular velocity at the source-frame boundaries.
    const yaw=[0,0,0,0,15,49,82,90,96,118,141,158,173,180,180,180,180,180];
    const bank=[0,-1.5,-3.5,-6.5,-9.5,-15,-20,0,20,20,8.5,4,1,0,0,0,0,0];
    const at=(values,t)=>{
      const k=Math.min(16,Math.floor(t*17)),q=t*17-k;
      const slope=i=>i===0||i===17||values[i]===values[i-1]||values[i]===values[i+1]?0:(values[i+1]-values[i-1])/2;
      return (2*q**3-3*q*q+1)*values[k]+(q**3-2*q*q+q)*slope(k)+(-2*q**3+3*q*q)*values[k+1]+(q**3-q*q)*slope(k+1);
    };
    return Array.from({length:69},(_,i)=>({offset:i/68,
      transform:`skewY(${Number(at(bank,i/68).toFixed(4))}deg) rotateY(${-Number(at(yaw,i/68).toFixed(4))}deg)`}));
  }
  // KAN, Malta and North Macedonia. The right column follows the left
  // down the page. These offsets are measured from the first ten.
  const delays=[0,40,110,160,230,300,350,410,470];
  function compactDelay(index){return delays[index];}
  // Greece 24 / Norway 291, KAN public excerpt at 00:00 and 00:18.
  // The plate descends through a stationary aperture. Counter-clip its top
  // edge locally instead of clipping the whole flag slot or the particle glow.
  function publicBadgeFrames(){
    return [
      {offset:0,transform:'translate3d(0,-100%,0)',clipPath:'inset(100% 0 0)',easing:'cubic-bezier(.36,.12,.6,1)'},
      {offset:1,transform:'translate3d(0,0,0)',clipPath:'inset(0)'}
    ];
  }
  // Track the back and front boundaries separately across the 452px bar.
  // Sample each pair four times between native frames. Monotone slopes
  // prevent a second flash when the front meets the end of the score box.
  const back=[0,4,12,24,46,72,101,146,201,261,316,360,395,421,438,452];
  const front=[90,94,108,130,164,208,270,352,443,452,452,452,452,452,452,452];
  function edgeFrames(frame){
    const at=(values,k,q)=>{
      const slope=i=>{
        if(!i||i===values.length-1)return 0;
        const a=values[i]-values[i-1],b=values[i+1]-values[i];
        return a*b>0?2*a*b/(a+b):0;
      };
      return (1+q*q*(2*q-3))*values[k]+q*(1-q)**2*slope(k)
        +q*q*(3-2*q)*values[k+1]+q*q*(q-1)*slope(k+1);
    };
    return Array.from({length:61},(_,i)=>{
      const k=Math.min(14,Math.floor(i/4)),q=i/4-k;
      return {offset:i/60,...frame(at(back,k,q),at(front,k,q))};
    });
  }
  function sweepFrames(travel){
    return edgeFrames((left,right)=>{
      const x=travel*left/452;
      const width=Math.max(0,100+(right-90)*(travel-100)/362-x)/100;
      return {transform:`translate3d(${Number(x.toFixed(6))}%,0,0) scaleX(${Number(width.toFixed(6))})`};
    });
  }
  function publicFillFrames(){
    return edgeFrames(left=>({transform:`scaleX(${Number((left/452).toFixed(6))})`}));
  }
  function publicExitFrames(travel=100*476/94){
    return edgeFrames(left=>({clipPath:`inset(0 0 0 ${Number(Math.min(100,left*travel/452).toFixed(5))}%)`}));
  }
  // Azerbaijan's gold row, source 11563.66–11564.34. Track ink x715→221;
  // its neighbors share the same progress. Fit the final two source frames
  // explicitly rather than adding a bounce or snapping from an approximate ease.
  const rankTimes=[0,20,60,100,140,180,220,260,300,340,380,420,460,500,540,580,620,660,680];
  const rankPixels=[0,1,13,33,59,92,128,167,207,249,290,331,370,406,437,464,483,493,494];
  function rankProgress(time){
    const t=Math.max(0,Math.min(680,time));let k=0;
    while(k<rankTimes.length-2&&rankTimes[k+1]<t)k++;
    const slope=i=>{
      if(i===0||i===rankTimes.length-1)return 0;
      const a=(rankPixels[i]-rankPixels[i-1])/(rankTimes[i]-rankTimes[i-1]);
      const b=(rankPixels[i+1]-rankPixels[i])/(rankTimes[i+1]-rankTimes[i]);
      return 2*a*b/(a+b);
    };
    const h=rankTimes[k+1]-rankTimes[k],u=(t-rankTimes[k])/h;
    return ((2*u**3-3*u*u+1)*rankPixels[k]+(u**3-2*u*u+u)*h*slope(k)+(-2*u**3+3*u*u)*rankPixels[k+1]+(u**3-u*u)*h*slope(k+1))/494;
  }
  function rowFrames(track,from,to,mobile,settle=false){
    const start=track.transformAt(from,mobile),end=track.transformAt(to,mobile);
    if(!settle)return [{transform:start,opacity:1},{transform:end,opacity:1}];
    const xy=transform=>transform.match(/[-\d.]+(?=%)/g).map(Number),a=xy(start),b=xy(end);
    return Array.from({length:69},(_,i)=>{
      const u=rankProgress(i*10),position=a.map((v,j)=>Number((v+(b[j]-v)*u).toFixed(8)));
      return {offset:i/68,opacity:1,transform:i===0?start:i===68?end:`translate(${position[0]}%, ${position[1]}%)`};
    });
  }
  return Object.freeze({timing,publicTiming,flightFrames,flightTurnFrames,rowFrames,rankProgress,compactDelay,sweepFrames,publicBadgeFrames,publicFillFrames,publicExitFrames});
});
