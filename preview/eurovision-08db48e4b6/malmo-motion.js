(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCMalmo=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // SVT source9550+25.72–26.44: the last thin facets finish clearing at720ms.
  // Source40.32–41.52: list dissolves in place; both columns arrive row by row.
  // Source52.64–55.28: crystalline erase, cascading row shift, rebuild.
  // Motion uses the measured source durations at Broadcast pace.
  // Short reading pauses replace presenter dialogue; manual N holds stay separate.
  const timing=Object.freeze({intro:560,presenterOffset:0,presenterRate:1,crystalDelay:160,crystal:720,crystalBlend:40,
    smallFlight:680,smallRead:760,labelStart:680,labelStagger:80,listIn:440,glint:325,plateCrystal:800,
    expandOut:240,expandIn:1200,rankStagger:40,flight:560,fill:200,count:400,read:760,anticipation:240,
    collapse:880,rankSettle:80,rank:640,reopen:1360,returnReflection:1040,hold:600,retire:400,
    easing:'cubic-bezier(.36,0,.38,1)'});
  // Every point was tracked at40ms source intervals. The 80ms source cascade
  // and individual X/Y ease curves run on the same source-time clock as the crystal.
  const smallPaths={"1":{"x":[0,0.058823529411764705,0.11764705882352941,0.17647058823529413,0.23529411764705882,0.29411764705882354,0.35294117647058826,0.4117647058823529,0.47058823529411764,0.5294117647058824,0.5882352941176471,0.6470588235294118,0.7058823529411765,0.7647058823529411,0.8235294117647058,0.8823529411764706,0.9411764705882353,1],"y":[0,0.00588,0.01176,0.02941,0.06471,0.11765,0.20588,0.32941,0.5,0.67059,0.79412,0.87647,0.93529,0.96471,0.98824,0.99412,1,1]},"2":{"x":[0,0,0.01667,0.03333,0.06667,0.11667,0.2,0.31667,0.5,0.66667,0.78333,0.88333,0.93333,0.96667,0.98333,1,1,1],"y":[0,0,0.00889,0.02667,0.06222,0.12,0.20444,0.32889,0.49778,0.67111,0.79556,0.88,0.93333,0.96889,0.98667,0.99556,0.99556,1]},"3":{"x":[0,0,0.00833,0.025,0.05833,0.11667,0.2,0.325,0.49167,0.66667,0.79167,0.875,0.93333,0.96667,0.98333,1,1,1],"y":[0,0.00356,0.01423,0.03203,0.06406,0.121,0.20285,0.3274,0.50178,0.6726,0.79359,0.879,0.93594,0.96797,0.98577,0.99644,0.99644,1]},"4":{"x":[0,0,0.01111,0.02778,0.06111,0.11667,0.2,0.32222,0.49444,0.66667,0.79444,0.87778,0.93333,0.96667,0.98333,0.99444,1,1],"y":[0,0.00298,0.00893,0.02976,0.0625,0.11905,0.20238,0.32738,0.5,0.67262,0.79464,0.88095,0.93452,0.96726,0.9881,0.99405,0.99702,1]},"5":{"x":[0,0.00415,0.01245,0.0332,0.06639,0.12033,0.20332,0.3278,0.49793,0.6722,0.79253,0.87967,0.93361,0.9668,0.98755,0.99585,1,1],"y":[0,0.00256,0.01023,0.02813,0.06138,0.11765,0.20205,0.32737,0.49872,0.67008,0.7954,0.8798,0.9335,0.96931,0.98721,0.99488,0.99744,1]},"6":{"x":[0,0.00332,0.01329,0.0299,0.06312,0.1196,0.20266,0.32558,0.49834,0.6711,0.79402,0.8804,0.93355,0.96678,0.98671,0.99336,1,1],"y":[0,0.00224,0.01119,0.02908,0.06264,0.11857,0.20358,0.32662,0.49888,0.67114,0.79418,0.87919,0.93512,0.96868,0.98658,0.99553,0.99776,1]},"7":{"x":[0,0,0.00554,0.01939,0.04432,0.08864,0.15512,0.25762,0.40443,0.5928,0.73684,0.83934,0.90859,0.95291,0.97784,0.99169,0.99723,1],"y":[0,0.00199,0.00797,0.01992,0.04582,0.08765,0.15936,0.26295,0.40837,0.59163,0.74104,0.84263,0.91235,0.95418,0.98008,0.99402,1,1]}};
  const smallFades={"1":[0,0.1206,0.1895,0.3029,0.3739,0.5583,0.6049,0.7305,0.8166,0.8967,0.9757,0.999,1],"2":[0,0.1235,0.1606,0.2721,0.3815,0.5361,0.5934,0.761,0.8062,0.8855,0.9618,1],"3":[0,0.1024,0.2088,0.2882,0.4137,0.5241,0.6305,0.742,0.8333,0.9428,1],"4":[0,0.091,0.171,0.271,0.427,0.49,0.677,0.761,0.856,0.95,1],"5":[0,0.1054,0.1837,0.2851,0.3715,0.5171,0.6175,0.7279,0.8414,0.9167,0.9839,1],"6":[0,0.0733,0.1355,0.2992,0.3755,0.5311,0.6205,0.757,0.8353,0.9317,0.9829,1],"7":[0,0.0896,0.2054,0.282,0.3555,0.5428,0.5962,0.7704,0.8318,0.9235,1]};
  function smallSchedule(amount){
    const index=7-amount;
    return {launch:index*80,travel:timing.smallFlight,
      label:timing.labelStart+index*timing.labelStagger,
      labelDuration:(smallFades[amount].length-1)*40,glint:920+index*80};
  }
  function smallLabelFrames(amount){
    return Array.from({length:61},(_,i)=>({offset:i/60,opacity:measuredProgress(smallFades[amount],i/60)}));
  }
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>{const p=clamp(x);return p*p*(3-2*p);};
  // Shape-preserving interpolation through measured40ms positions. Its first
  // derivative is continuous and it cannot overshoot either docking position.
  function measuredProgress(values,t){
    const n=values.length-1,x=clamp(t)*n,i=Math.min(n-1,Math.floor(x)),u=x-i;
    const slope=j=>{if(j===0||j===n)return 0;const a=values[j]-values[j-1],b=values[j+1]-values[j];return a*b>0?2*a*b/(a+b):0;};
    return (2*u**3-3*u*u+1)*values[i]+(u**3-2*u*u+u)*slope(i)+(-2*u**3+3*u*u)*values[i+1]+(u**3-u*u)*slope(i+1);
  }
  // Independently tracked SVT flights; the tile reaches its final size
  // before the main travel finishes, rather than shrinking on touchdown.
  const highPaths={"8":{"x":[-0.0,0.00236,0.01655,0.03546,0.07092,0.12057,0.19858,0.31206,0.45626,0.61702,0.74232,0.83452,0.89835,0.94326,0.96927,0.98582,0.99291,1.0,1.0,1.0],"y":[-0.0,0.00398,0.01992,0.03984,0.0757,0.12351,0.1992,0.31076,0.45418,0.61753,0.74104,0.83665,0.9004,0.94422,0.97211,0.98805,0.99602,1.0,1.0,1.0]},"10":{"x":[-0.0,-0.0,0.00543,0.02174,0.03804,0.07065,0.125,0.20109,0.30978,0.45109,0.61957,0.74457,0.83696,0.89674,0.94022,0.97283,0.9837,0.99457,1.0,1.0],"y":[-0.0,0.00394,0.00789,0.0217,0.04142,0.07298,0.12623,0.20316,0.30966,0.45562,0.61933,0.74556,0.83629,0.89941,0.9428,0.97041,0.98817,0.99606,1.0,1.0]},"12":{"x":[-0.0,0.00823,0.02469,0.04938,0.09053,0.15638,0.24691,0.37037,0.53909,0.68313,0.79012,0.86831,0.92181,0.95885,0.97942,0.99177,0.99588,1.0],"y":[-0.0,0.01136,0.02273,0.04545,0.09091,0.15341,0.24432,0.36932,0.53409,0.68182,0.78977,0.86932,0.92045,0.96023,0.98295,0.99432,0.99432,1.0]}};
  function flightDuration(start,end,stageWidth=1280,amount=8){return amount===12?680:760;}
  // The whole bar lights underneath the approaching tile. SVT green-channel
  // samples at 40 ms intervals, excluding the flag, ink and moving face.
  // The 8, 10 and 12 start at clip times 50.84, 62.04 and 78.04 respectively.
  const arrivalLight={
    8:[24,24,24,24,24,24,24,33,37,49,62,76,89,103,109,117,117,117,117,117],
    10:[19,19,19,19,19,19,19,20,26,34,46,60,74,87,101,107,115,115,115,115],
    12:[25,25,25,25,25,25,31,38,45,58,70,83,95,105,115,118,118,118]
  };
  function arrivalFrames(amount){
    const samples=arrivalLight[amount]||arrivalLight[8],base=samples[0],peak=samples[samples.length-1];
    return Array.from({length:97},(_,i)=>({
      offset:i/96,clipPath:'inset(0)',opacity:clamp((measuredProgress(samples,i/96)-base)/(peak-base))
    }));
  }
  function flightFrames(start,end,amount=8){
    const dx=(start.left-end.left)/end.width*100,dy=(start.top-end.top)/end.height*100,sx=start.width/end.width,sy=start.height/end.height;
    return Array.from({length:97},(_,i)=>{const t=i/96,path=highPaths[amount]||highPaths[8],x=measuredProgress(path.x,t),y=measuredProgress(path.y,t),size=smooth(t/.42);
      return {offset:t,transform:i===96?'translate3d(0%,0%,0) scale(1,1)':`translate3d(${dx*(1-x)}%,${dy*(1-y)}%,0) scale(${sx+(1-sx)*size},${sy+(1-sy)*size})`,opacity:1,easing:'linear'};});
  }
  function smallFlightFrames(start,end,amount=7){
    const dx=(start.left-end.left)/end.width*100,dy=(start.top-end.top)/end.height*100;
    return Array.from({length:113},(_,i)=>{
      const t=i/112,path=smallPaths[amount],x=measuredProgress(path.x,t),y=measuredProgress(path.y,t),p=(x+y)/2;
      return {offset:t,transform:i===112?'translate3d(0%,0%,0) scale(1,1)':`translate3d(${dx*(1-x)}%,${dy*(1-y)}%,0) scale(${start.width/end.width+(1-start.width/end.width)*p},${start.height/end.height+(1-start.height/end.height)*p})`,opacity:1};
    });
  }
  // Follow the diagonal reflection from the stationary chip onto the moving
  // plate. In the 8 and 10 it crosses the ink just before launch. For the
  // 12 the trailing edge has already reached the top right of the tray.
  const glintTrack={
    8:[84,81,76,71,66,60,54,48,41,34,28,21,15,8,0],
    10:[82,78,73,68,63,57,51,44,37,30,23,17,11,5,0],
    12:[25,20,14,8,2,0,0,0,0,0,0,0,0,0,0]
  };
  function glintFrames(amount,airborne){
    const path=glintTrack[amount]||glintTrack[8];
    const from=airborne?timing.anticipation:0,duration=airborne?timing.glint:timing.anticipation;
    return Array.from({length:33},(_,i)=>{
      const x=measuredProgress(path,(from+i/32*duration)/((path.length-1)*40));
      return {offset:i/32,backgroundPosition:`${x}% ${100-x}%,center,center`};
    });
  }
  function anticipationFrames(amount){return glintFrames(amount,false);}
  function plateGlintFrames(amount){return glintFrames(amount,true);}
  function travelDuration(){return timing.rank;}
  // Interpolate the last subpixel of travel between rounded 25 fps samples.
  const rankProgress=[0,0,0,0,0,.027027,.081081,.162162,.27027,.432432,.648649,.783784,.891892,.945946,.972973,.9926,1];
  function rankFrames(track,from,to,mobile=false){
    const old=track.transformAt(from,mobile),next=track.transformAt(to,mobile);
    const a=old.match(/-?[\d.]+/g).map(Number),b=next.match(/-?[\d.]+/g).map(Number);
    return Array.from({length:65},(_,i)=>{const p=measuredProgress(rankProgress,i/64);
      return {offset:i/64,transform:i===64?next:`translate(${a[0]+(b[0]-a[0])*p}%, ${a[1]+(b[1]-a[1])*p}%)`,clipPath:'inset(0)'};});
  }
  // 9603.44 and 9630.80. The midpoint of the glide propagates one
  // row per source frame, beginning with the vacated place. Keep the
  // spread within the recorded long move even on very large boards.
  function rankDelay(from,to,index){
    const count=Math.max(1,Math.abs(from-to)-1);
    return Math.max(0,Math.abs(from-index)-1)*Math.min(timing.rankStagger,840/count);
  }
  function rankEntryFrames(track,from,to){
    const base=track.transformAt(to),direction=to>from?-1:1,pitch=37/36*100;
    return Array.from({length:65},(_,i)=>{
      const remaining=1-measuredProgress(rankProgress,i/64),cut=clamp((remaining*37-1)/36)*100;
      return {offset:i/64,opacity:1,transform:`${base} translateY(${direction*remaining*pitch}%)`,
        clipPath:direction<0?`inset(${cut}% 0 0 0)`:`inset(0 0 ${cut}% 0)`};
    });
  }
  function rankExitFrames(track,from,to){
    const base=track.transformAt(from),direction=to>from?1:-1,pitch=37/36*100;
    return Array.from({length:65},(_,i)=>{const p=measuredProgress(rankProgress,i/64),cut=clamp((p*37-1)/36)*100;
      return {offset:i/64,transform:`${base} translateY(${direction*p*pitch}%)`,clipPath:direction>0?`inset(0 0 ${cut}% 0)`:`inset(${cut}% 0 0 0)`};});
  }
  const panelProfiles=[{"opacity":[0.0,0.0439,0.0741,0.1208,0.1803,0.2499,0.3271,0.4084,0.4985,0.5892,0.6751,0.7734,0.8313,0.8919,0.95,0.9915,1.0],"y":[-33.3333,-27.7778,-22.5694,-18.2292,-15.9722,-13.7153,-11.4583,-9.2014,-6.9444,-4.6875,-2.7778,-2.7778,-2.7778,-1.2153,0.0,0.0,0.0]},{"opacity":[0.0,0.0422,0.0815,0.1315,0.1984,0.2667,0.3419,0.4366,0.532,0.6182,0.6978,0.7743,0.8346,0.889,0.9381,0.9764,1.0],"y":[-33.3333,-22.2222,-20.8912,-18.6053,-16.3194,-14.0336,-11.7477,-9.4618,-7.1759,-5.5556,-5.3819,-3.0961,-0.8102,0.0,0.0,0.0,0.0]},{"opacity":[0.0,0.045,0.1057,0.1635,0.206,0.2718,0.3723,0.472,0.5597,0.6382,0.714,0.7773,0.844,0.9095,0.9613,0.9888,1.0],"y":[-33.3333,-22.2222,-21.2963,-18.9815,-16.6667,-14.3519,-12.037,-9.7222,-7.4074,-5.0926,-2.7778,-2.7778,-0.9259,0.0,0.0,0.0,0.0]},{"opacity":[0.0,0.054,0.1069,0.1657,0.2383,0.3223,0.4112,0.5104,0.6108,0.6871,0.7326,0.8149,0.8776,0.9208,0.9498,0.97,1.0],"y":[-33.3333,-22.2222,-21.7014,-19.3576,-17.0139,-14.6701,-12.3264,-9.9826,-7.6389,-5.5556,-5.5556,-3.3854,-1.0417,0.0,0.0,0.0,0.0]},{"opacity":[0.0,0.0587,0.1083,0.1758,0.268,0.3528,0.4491,0.5481,0.624,0.6858,0.7584,0.8317,0.8923,0.9361,0.9662,0.9878,1.0],"y":[-33.3333,-27.2569,-24.7685,-20.0231,-17.3611,-14.9884,-12.6157,-10.2431,-7.8704,-5.4977,-3.125,-2.7778,-2.7778,-1.5625,0.0,0.0,0.0]},{"opacity":[0.0,0.058,0.1124,0.192,0.2769,0.3752,0.473,0.5525,0.6218,0.6918,0.7415,0.8177,0.869,0.9055,0.9446,0.9752,1.0],"y":[-33.3333,-27.691,-25.2894,-20.7755,-17.7083,-15.3067,-12.9051,-10.5035,-8.1019,-5.7002,-3.2986,-2.7778,-2.7778,-1.6493,0.0,0.0,0.0]},{"opacity":[0.0,0.0669,0.13,0.209,0.2985,0.3813,0.4558,0.5451,0.63,0.6668,0.7643,0.82,0.8625,0.9061,0.9403,0.9636,1.0],"y":[-33.3333,-27.7778,-25.6944,-21.5278,-18.0556,-15.625,-13.1944,-10.7639,-8.3333,-5.9028,-3.4722,-2.7778,-2.7778,-1.7361,0.0,0.0,0.0]},{"opacity":[0.0,0.0704,0.1353,0.2164,0.3081,0.3982,0.4779,0.5612,0.6241,0.7086,0.7644,0.82,0.8641,0.9006,0.9452,0.9768,1.0],"y":[-33.3333,-27.7778,-26.0995,-22.2801,-18.4028,-15.9433,-13.4838,-11.0243,-8.5648,-6.1053,-3.6458,-2.7778,-2.7778,-1.8229,0.0,0.0,0.0]},{"opacity":[0.0,0.0641,0.1303,0.2137,0.2995,0.3807,0.4649,0.5491,0.6267,0.6804,0.7406,0.7935,0.8408,0.8909,0.9343,0.9605,1.0],"y":[-33.3333,-27.7778,-26.5046,-23.0324,-18.75,-16.2616,-13.7731,-11.2847,-8.7963,-6.3079,-5.5556,-4.1088,-2.7778,-1.9097,0.0,0.0,0.0]},{"opacity":[0.0,0.0505,0.1101,0.1908,0.2691,0.3504,0.4501,0.5355,0.5853,0.6587,0.7135,0.7708,0.8299,0.8662,0.9083,0.947,1.0],"y":[-33.3333,-30.5556,-28.8194,-23.7847,-19.0972,-16.5799,-14.0625,-11.5451,-9.0278,-6.5104,-5.5556,-4.2535,-1.7361,0.0,0.0,0.0,0.0]},{"opacity":[0.0,0.058,0.1225,0.1975,0.28,0.3698,0.468,0.5363,0.6157,0.6855,0.7445,0.801,0.8477,0.8858,0.9382,0.9801,1.0],"y":[-33.3333,-32.6389,-29.6296,-24.7685,-22.2222,-17.1296,-14.3519,-11.8056,-9.2593,-6.713,-5.5556,-4.3981,-2.7778,-2.0833,0.0,0.0,0.0]},{"opacity":[0.0,0.0432,0.0947,0.1717,0.2513,0.3462,0.4472,0.5367,0.6077,0.6794,0.7464,0.8042,0.8559,0.8875,0.9391,0.982,1.0],"y":[-33.3333,-27.7778,-27.7199,-25.1447,-20.1389,-17.2164,-14.6412,-12.066,-9.4907,-6.9155,-5.5556,-4.5428,-1.9676,0.0,0.0,0.0,0.0]},{"opacity":[0.0,0.042,0.1034,0.1713,0.26,0.3455,0.4286,0.5149,0.6,0.6768,0.743,0.7964,0.843,0.9079,0.97,0.984,1.0],"y":[-33.3333,-33.3333,-30.9028,-26.0417,-22.9167,-18.4028,-14.9306,-12.3264,-9.7222,-7.1181,-5.5556,-4.6875,-2.0833,0.0,0.0,0.0,0.0]}];
  function panelSchedule(slot){const i=Math.min(12,slot);return {delay:200+i*100/3,duration:520+i*20/3};}
  // Dequantise the one-pixel stair steps in the recorded 36px-high strips.
  // Preserve the first and final poses, measured opacity and per-row delay.
  const panelMotion=panelProfiles.map(({y})=>y.map((v,i)=>{
    if(i===0||i===y.length-1)return v;
    return ((y[i-2]??y[0])+4*y[i-1]+6*v+4*y[i+1]+(y[i+2]??0))/16;
  }));
  function panelRowFrames(track,index){
    const slot=Math.min(12,index%track.geometry.rowsPerColumn),profile=panelProfiles[slot],base=track.transformAt(index);
    return Array.from({length:65},(_,i)=>({offset:i/64,opacity:measuredProgress(profile.opacity,i/64),transform:i===64?base:`${base} translateY(${measuredProgress(panelMotion[slot],i/64)}%)`}));
  }
  function panelFrames(){return {
    outgoing:Array.from({length:33},(_,i)=>({offset:i/32,opacity:measuredProgress([1,.901,.711,.499,.273,.067,0],i/32),transform:'none'})),
    incoming:[{opacity:0},{opacity:1}]
  };}
  // The bar edge follows the crystal, rather than a separate generic wipe.
  // Erase centres and return trailing-edge positions are sampled from SVT.
  function rowEdge(p,opening){
    return opening?clamp((clamp(p)*1040-400)/640):measuredProgress([0,.04,.10,.19,.36,.60,.82,.90,1],p);
  }
  function rowInkOpacity(p,opening,point=false){return opening?1:1-smooth((clamp(p)*.88-(point?.02:.08))/(point?.18:.32));}
  function totalOpacity(p,opening){return opening?smooth((p-.08)/.36):1-smooth((p-.22)/.30);}
  function rowMask(edge,opening,feather=1.35){
    if(edge<=0)return opening?'linear-gradient(transparent,transparent)':'none';
    if(edge>=100)return opening?'none':'linear-gradient(transparent,transparent)';
    return `linear-gradient(90deg,${opening?'#000':'transparent'} ${Math.max(0,edge-feather)}%,${opening?'transparent':'#000'} ${Math.min(100,edge+feather)}%)`;
  }
  function rowWipeFrames(opening,flagFraction=45/294){
    const body=[],flag=[],crystal=[];
    for(let i=0;i<=60;i++){
      const p=i/60,edge=rowEdge(p,opening)*100,flagEdge=clamp(edge/100/flagFraction)*100;
      const clip=opening?`inset(0 ${100-edge}% 0 0)`:`inset(0 0 0 ${edge}%)`;
      const flagClip=opening?`inset(0 ${100-flagEdge}% 0 0)`:`inset(0 0 0 ${flagEdge}%)`;
      // Wide clip leaves the soft optical edge to the mask during movement.
      body.push({offset:p,clipPath:i===60?clip:'inset(0)'});
      flag.push({offset:p,clipPath:i===60?flagClip:'inset(0)'});
      crystal.push({offset:p,opacity:Math.min(1,p*10,(1-p)*8)});
    }
    return {body,flag,crystal};
  }
  // Each padded atlas cell is an optical transmission matte measured from
  // the broadcast. Align the flag/point slot with the same full-row pixels.
  function rowSurfaceMask(p,opening,fraction=1){
    const last=opening?136:88,rows=opening?23:15,index=Math.round(clamp(p)*last);
    const width=294*Math.max(.01,fraction),height=rows*38;
    return {maskImage:p>=1?(opening?'none':'linear-gradient(transparent,transparent)'):
      `url("backgrounds/malmo-2013-row-${opening?'return':'erase'}-mask.webp")`,
      maskSize:`${1776/width*100}% ${height/36*100}%`,
      maskPosition:`${(index%6*296+1)/(1776-width)*100}% ${(Math.floor(index/6)*38+1)/(height-36)*100}%`,maskRepeat:'no-repeat'};
  }
  function drawRowCrystal(ctx,p,w,h,texture,opening=false){
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);
    if(p<0||p>=1||!texture||texture.naturalWidth!==1788)return;
    const last=opening?136:88,f=clamp(p)*last,a=Math.floor(f),b=Math.min(last,a+1),mix=f-a;
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(const [index,alpha] of [[a,1-mix],[b,mix]])if(alpha>0){ctx.globalAlpha=alpha;ctx.drawImage(texture,index%6*298+2,Math.floor(index/6)*40+2,294,36,0,0,w,h);}
    ctx.restore();
  }
  function drawPlateCrystal(ctx,p,w,h,texture){
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);
    if(p<0||p>=1||!texture||texture.naturalWidth!==448)return;
    const f=clamp(p)*60,a=Math.floor(f),b=Math.min(60,a+1),mix=f-a;
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(const [index,alpha] of [[a,1-mix],[b,mix]])if(alpha>0){ctx.globalAlpha=alpha;ctx.drawImage(texture,index%8*56+2,Math.floor(index/8)*44+2,52,40,0,0,w,h);}
    ctx.restore();
  }
  // The source-derived optical surface has no point faces or lettering.
  // Native tiles remain above it from launch to landing, at display resolution.
  // The mesh is a fallback while the broadcast-derived material is unavailable.
  const cols=10,rows=12,grid=[];
  for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++)grid.push({u:x/cols+(x&&x<cols?Math.sin(x*37+y*19)*.018:0),v:y/rows+(y&&y<rows?Math.cos(x*13+y*43)*.018:0)});
  const triangles=[];
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const a=y*(cols+1)+x,b=a+1,c=a+cols+1,d=c+1;
    triangles.push([a,b,c],[b,d,c]);
  }
  function crystalPose(p,w,h){
    const q=clamp(p),left=(1.14-q*2.6)*w;
    return grid.map(({u,v})=>({
      x:left+u*w*1.28+Math.sin(v*29+u*9+q*5)*w*.031+Math.sin(v*11-q*8)*w*.025,
      y:v*h+Math.sin(u*16+v*7+q*8)*Math.sin(v*Math.PI)*h*.04,u,v
    }));
  }
  // Caption ink clears with the leading crystal, before the last facets.
  // SVT samples every40ms, with moving point-box occlusions excluded.
  function hostLabelOpacity(p){
    return measuredProgress([1,.972,.91,.802,.632,.492,.349,.201,.071,0,0,0,0,0,0,0,0,0,0],p);
  }
  function isCrystalAtlas(texture){return texture&&texture.naturalWidth===4848;}
  // Decoding the image alone does not prepare its first canvas draw. A 27MP
  // sprite sheet can trigger a large upload during the first moving frame.
  // Prepare independent visible-frame bitmaps while the theme is idle, so a
  // playback paint only needs one 602x550 image rather than the whole atlas.
  const crystalFrames=new WeakMap();
  function prepareCrystal(texture,makeBitmap=typeof createImageBitmap==='function'?createImageBitmap:null){
    if(!texture||!makeBitmap)return Promise.resolve(false);
    const cached=crystalFrames.get(texture);if(cached)return cached.ready;
    const entry={frames:null,ready:null};crystalFrames.set(texture,entry);
    entry.ready=(async()=>{
      const frames=[];let source;
      try{
        if(typeof texture.decode==='function')await texture.decode();
        if(!isCrystalAtlas(texture)){crystalFrames.delete(texture);return false;}
        source=await makeBitmap(texture);
        for(let i=0;i<=72;i++)frames.push(await makeBitmap(source,i%8*606+2,Math.floor(i/8)*554+2,602,550));
        entry.frames=frames;return true;
      }catch{for(const frame of frames)frame.close?.();crystalFrames.delete(texture);return false;}
      finally{source?.close?.();}
    })();return entry.ready;
  }

  function hostClip(p){
    const right=clamp((clamp(p)*2.6-.99))*100;
    return `inset(0 ${right}% 0 0)`;
  }
  function drawCrystal(ctx,p,w,h,texture){
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);
    if(p<0||p>=1)return;
    if(isCrystalAtlas(texture)){
      // The offline atlas runs at100 source samples per Broadcast second.
      // Each sample contains only glass; native point
      // tiles follow their own continuous, clock-synchronized trajectories.
      const index=Math.round(clamp(p)*72);
      ctx.save();ctx.globalAlpha=1;
      const frame=crystalFrames.get(texture)?.frames?.[index];
      if(frame)ctx.drawImage(frame,0,0,602,550,0,0,w,h);
      else ctx.drawImage(texture,index%8*606+2,Math.floor(index/8)*554+2,602,550,0,0,w,h);
      ctx.restore();return;
    }
    if(p===0)return;
    const pose=crystalPose(p,w,h),textured=texture&&texture.naturalWidth>0;
    for(const indexes of triangles){
      const vertices=indexes.map(i=>pose[i]);
      if(vertices.every(v=>v.x<0)||vertices.every(v=>v.x>w))continue;
      const [a,b,c]=vertices,cx=(a.x+b.x+c.x)/3,cy=(a.y+b.y+c.y)/3;
      if(textured)ctx.save();
      ctx.beginPath();vertices.forEach((v,i)=>{const dx=v.x-cx,dy=v.y-cy,len=Math.hypot(dx,dy)||1;ctx[i?'lineTo':'moveTo'](v.x+dx/len*.65,v.y+dy/len*.65);});ctx.closePath();
      if(textured){
        ctx.clip();
        const tw=texture.naturalWidth,th=texture.naturalHeight;
        const u0=a.u*tw,v0=a.v*th,u1=b.u*tw,v1=b.v*th,u2=c.u*tw,v2=c.v*th;
        const det=(u1-u0)*(v2-v0)-(u2-u0)*(v1-v0);
        const A=((b.x-a.x)*(v2-v0)-(c.x-a.x)*(v1-v0))/det,B=((b.y-a.y)*(v2-v0)-(c.y-a.y)*(v1-v0))/det;
        const C=((c.x-a.x)*(u1-u0)-(b.x-a.x)*(u2-u0))/det,D=((c.y-a.y)*(u1-u0)-(b.y-a.y)*(u2-u0))/det;
        ctx.transform(A,B,C,D,a.x-A*u0-C*v0,a.y-B*u0-D*v0);ctx.drawImage(texture,0,0);ctx.restore();
      }else{ctx.fillStyle=`hsl(${186+indexes[0]%44} 35% ${68+indexes[0]%29}%)`;ctx.fill();}
    }
  }
  return Object.freeze({timing,smallSchedule,smallLabelFrames,measuredProgress,flightDuration,flightFrames,arrivalFrames,smallFlightFrames,anticipationFrames,plateGlintFrames,travelDuration,rankFrames,rankDelay,rankEntryFrames,rankExitFrames,panelSchedule,panelRowFrames,panelFrames,rowEdge,totalOpacity,rowInkOpacity,rowMask,rowWipeFrames,rowSurfaceMask,drawRowCrystal,drawPlateCrystal,crystalPose,hostLabelOpacity,isCrystalAtlas,prepareCrystal,hostClip,drawCrystal});
});
