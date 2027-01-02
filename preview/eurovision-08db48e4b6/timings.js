(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.ESCTiming=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const frame=40; // Official reference upload: 25 frames per second.
  const ms=frames=>frames*frame;
  // Source timestamps and measurement limits are recorded in TIMING.txt.
  // These are graphic cue timings; presenter dialogue is not simulated.
  const jury=Object.freeze({
    // Austria camera split 48.80–49.52. The tile leaves five frames later.
    split:ms(18),splitLead:ms(5),flight:ms(18),landing:ms(2),fill:ms(12),read:ms(21),
    flightEase:'cubic-bezier(.585,0,.414,1)',fillEase:'cubic-bezier(.70,0,.22,1)',
    erase:ms(13),tail:ms(17),settle:ms(1),reopen:ms(13),hold:700,retire:400,
    easing:'cubic-bezier(.29,0,.47,1)'
  });
  const publicVote=Object.freeze({
    tileIn:ms(6),fill:ms(13),read:ms(21),erase:ms(13),tail:ms(18),
    settle:0,reopen:ms(14),retireDelay:ms(2),retire:ms(19),
    easing:'cubic-bezier(.44,0,.52,1)'
  });
  // The short SVT lights move up to 170px in one frame. Interpolate
  // the scans at quarter frames, sharing the same front with the emitter.
  function scan(samples){
    const delta=samples.slice(1).map((v,i)=>v-samples[i]);
    const slope=samples.map((_,i)=>{
      const a=delta[i-1],b=delta[i];
      return a*b>0?2*a*b/(a+b):0;
    });
    const path=[];
    delta.forEach((step,i)=>{
      for(let t=0;t<1;t+=.25){
        path.push(samples[i]+step*t*t*(3-2*t)+t*(1-t)*((1-t)*slope[i]-t*slope[i+1]));
      }
    });
    path.push(samples.at(-1));
    return Object.freeze(path);
  }
  const small=Object.freeze({tileIn:ms(6),fill:ms(13),read:ms(21),hold:400,
    // Iceland call, f1548 onward. Each track starts at the first visible
    // 15px sliver. The 388px bars fill before their white cores run out.
    listStarts:Object.freeze([0,5,10,14,19,23,28,32,37].map(ms)),
    listTray:Object.freeze([8,11,15,18,22,26,29,33,37].map(ms)),
    listFront:scan([15,22,33,52,80,131,300,364,388]),
    listCore:scan([-42,-38,-26,-8,12,54,211,295,327,347,361,372,382,403]),
    listFill:ms(8),listGlitter:ms(27),listFade:ms(10),
    hostOut:640,entryLead:240,entry:320,entryStagger:100,boardRead:480,
    // SVT Russia crossing the centre seam, 44.68 through 45.72.
    boardRank:ms(26),boardRankEase:'cubic-bezier(.575,0,.395,1)'});
  return Object.freeze({fps:25,frame,jury,publicVote,small});
});
