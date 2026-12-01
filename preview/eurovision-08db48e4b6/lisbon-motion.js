(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.ESCLisbon=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // RTP/EBU final, Ukraine and Azerbaijan ballots, 10450–10519s, 25fps.
  // Graphic durations fitted to decoded frames; dialogue holds compressed.
  const timing=Object.freeze({intro:480,rise:480,tileRead:160,listIn:520,listStagger:120,countStagger:40,
    count:400,fill:360,listRead:960,out:440,hostOut:280,hostDelay:200,boardDelay:80,boardIn:640,boardStagger:40,
    badgeIn:200,badgeStagger:40,read:720,flight:560,twelveFill:320,twelveCountDelay:800,twelveCount:560,twelveRead:240,flightEase:'cubic-bezier(.896,.009,.137,.932)',twelveFillEase:'cubic-bezier(.276,.041,.051,.977)',
    move:560,hold:600,retire:440,easing:'cubic-bezier(.25,.1,.25,1)',moveEase:'cubic-bezier(.42,0,.25,1)'});
  const publicTiming=Object.freeze({badgeIn:160,read:1000,wash:640,count:560,move:560,hold:400,retire:160});
  function riseFrames(x,y=300){return [
    {opacity:0,transform:`translate3d(${x}%,${y}%,0)`,offset:0},
    {opacity:1,offset:.16},
    {opacity:1,transform:`translate3d(${x}%,0,0)`,offset:1}
  ];}
  // Leave two CSS pixels beyond a closed edge. Coincident transformed
  // overflow edges can otherwise expose a subpixel hairline in WebKit.
  function clippedTransform(percent,axis='x',overscan=percent/50){
    if(percent===0&&overscan===0)return 'translate3d(0,0,0)';
    const n=value=>Number(value.toFixed(6));
    const value=`calc(${n(percent)}% + ${n(overscan)}px)`;
    return axis==='y'?`translate3d(0,${value},0)`:`translate3d(${value},0,0)`;
  }
  // Monotone Hermite interpolation matches every measured frame while
  // joining velocities continuously between the 25fps reference samples.
  function smoothTrack(frames,values){
    const d=values.slice(1).map((value,i)=>value-values[i]);
    const m=values.map((_,i)=>i===0?0:i===values.length-1?0:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));
    for(let i=0;i<d.length;i++){
      if(!d[i]){m[i]=m[i+1]=0;continue;}
      const length=Math.hypot(m[i]/d[i],m[i+1]/d[i]);
      if(length>3){m[i]*=3/length;m[i+1]*=3/length;}
    }
    for(let i=0;i<d.length;i++){
      const y1=d[i]?m[i]/d[i]/3:0,y2=d[i]?1-m[i+1]/d[i]/3:1;
      frames[i].easing=`cubic-bezier(.333333,${y1.toFixed(6)},.666667,${y2.toFixed(6)})`;
    }
  }
  // First ten-point box: 10450.04–10450.56, sampled every 40ms.
  // Keep the moving box, mint wipe and extending bar on the same clock.
  function listFrames(x){
    const remaining=[1,.98,.95,.91,.82,.62,.25,.135,.077,.048,.019,.01,0,0];
    const mint=[0,.04,.12,.27,.54,.71,.81,.88,.92,.94,.97,.98,1,1];
    const opening=[0,0,0,0,0,0,.16,.51,.74,.86,.93,.97,.995,1];
    const frames={badge:[],face:[],mask:[],surface:[],mintMask:[],mintInk:[]},values={badge:[],face:[],mask:[],surface:[],mintMask:[],mintInk:[]};
    remaining.forEach((r,i)=>{
      const offset=i/(remaining.length-1),position=x*r,open=Math.min(opening[i],Math.max(0,1-position/410));
      const add=(key,value,overscan=0)=>{values[key].push(value);frames[key].push({offset,transform:overscan?clippedTransform(value,'x',overscan):`translate3d(${Number(value.toFixed(6))}%,0,0)`});};
      add('badge',position);add('face',position/4.1);
      add('mask',-(1-open)*100,-(1-open)*2);add('surface',(1-open)*162,(1-open)*2);
      add('mintMask',-(1-mint[i])*100,-(1-mint[i])*2);add('mintInk',(1-mint[i])*100,(1-mint[i])*2);
    });
    for(const key of Object.keys(frames))smoothTrack(frames[key],values[key]);
    return frames;
  }
  function badgeFrames(){return [{transform:clippedTransform(-100,'y')},{transform:'translate3d(0,0,0)'}];}
  function rowFrames(track,from,to,mobile){
    // Complete horizontal bars cross directly between columns, without
    // clipping, squashing text or erasing the country before it moves.
    return [
      {transform:track.transformAt(from,mobile),opacity:1},
      {transform:track.transformAt(to,mobile),opacity:1}
    ];
  }
  function flightFrames(start,end){return [
    {transform:`translate3d(${(start.left-end.left)/end.width*100}%,${(start.top-end.top)/end.height*100}%,0) scale(${start.width/end.width},${start.height/end.height})`},
    {transform:'translate3d(0,0,0) scale(1,1)'}
  ];}
  return Object.freeze({timing,publicTiming,clippedTransform,riseFrames,listFrames,badgeFrames,rowFrames,flightFrames});
});
