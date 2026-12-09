(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCLiverpoolV2=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // Erwin Rietveld, aohd5OugvYM, 1920×1080/30fps. List 22.15–24.0;
  // list-to-board 30.15–31.8; reaction 41.0–41.5; twelve 41.6–43.5.
  const timing=Object.freeze({intro:180,list:680,stagger:125,read:350,board:1000,boardStagger:2000/30,boardIn:900,boardDelay:250,entryStagger:1000/30,hostOut:500,
    reaction:600,flight:1200,washStart:14000/30,wash:21000/30,totalOut:23000/30,totalWait:200,number:5000/30,move:13000/30,hold:760,retire:320,country:2900,swap:1950,
    ease:'cubic-bezier(.4,0,.2,1)',rankEase:'cubic-bezier(.42,0,.58,1)'});
  const heart='M500 190C360 10 90 50 90 310C90 545 330 740 500 900C670 740 910 545 910 310C910 50 640 10 500 190Z';
  function entrance(){return [{clipPath:'polygon(0 0,0 0,0 100%,0 100%)',opacity:1},{clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)',opacity:1}];}
  function colourFront(lag=0){return [{offset:0,transform:'translate3d(-120%,0,0) skewX(-18deg)'},{offset:lag,transform:'translate3d(-120%,0,0) skewX(-18deg)'},{offset:1,transform:'translate3d(140%,0,0) skewX(-18deg)'}];}
  // Native frame measurements (41.567–42.767). X and Y are independent:
  // the tile swells at the dock, accelerates right, then turns upward and
  // decelerates into the points column. Interpolation remains continuous.
  const flightSamples=Object.freeze([
    [0,446,941,116,86],[100,452,936,144,116],[200,484,908,168,132],
    [233.333,506,894,172,132],[266.667,539,877,170,134],
    [300,589.5,851,169,134],[333.333,664,815,168,130],
    [366.667,761,751,166,130],[400,847,668,166,128],
    [433.333,904,589,164,126],[466.667,938,526,160,124],
    [500,960.5,475,159,122],[533.333,976,432,156,120],
    [600,996,366,152,116],[666.667,1008,318,144,112],
    [733.333,1016,281,138,106],[800,1021.5,252,131,100],
    [866.667,1025,228,126,96],[933.333,1027,210,118,92],
    [1000,1030,197,116,90],[1066.667,1032,187,108,84],
    [1133.333,1032,178,86,68],[1200,1032,178,78,64]
  ].map(Object.freeze));
  // Shape-preserving Hermite interpolation keeps velocity continuous through
  // the measured 30fps samples, rendered as subpixel120Hz compositor frames.
  function smoothSamples(samples,duration,paint){
    const dimensions=samples[0].length-1;
    const slopes=Array.from({length:dimensions},(_,axis)=>{
      const d=samples.slice(1).map((s,i)=>(s[axis+1]-samples[i][axis+1])/(s[0]-samples[i][0]));
      return samples.map((s,i)=>{
        if(!i||i===samples.length-1||d[i-1]*d[i]<=0)return 0;
        const before=s[0]-samples[i-1][0],after=samples[i+1][0]-s[0],w1=2*after+before,w2=after+2*before;
        return (w1+w2)/(w1/d[i-1]+w2/d[i]);
      });
    });
    const times=[...new Set([...samples.map(s=>s[0]),...Array.from({length:Math.ceil(duration/1000*120)},(_,i)=>i*1000/120),duration])].sort((a,b)=>a-b);
    return times.map(ms=>{
      let i=0;while(i<samples.length-2&&ms>samples[i+1][0])i++;
      const a=samples[i],b=samples[i+1],h=b[0]-a[0],t=(ms-a[0])/h,t2=t*t,t3=t2*t;
      const v=slopes.map((m,j)=>(2*t3-3*t2+1)*a[j+1]+(t3-2*t2+t)*h*m[i]+(-2*t3+3*t2)*b[j+1]+(t3-t2)*h*m[i+1]);
      return {offset:ms/duration,...paint(v)};
    });
  }
  function flightScale(size,start,end,nativeStart,nativeEnd){
    // Preserve both actual DOM endpoints, including fractional responsive
    // dimensions. A forced final scale(1) creates a visible last-frame snap.
    return end+(start-end)*(size-nativeEnd)/(nativeStart-nativeEnd);
  }
  function flight(dx,dy,sx,sy){return smoothSamples(flightSamples,timing.flight,([x,y,w,h])=>({
    transform:`translate3d(${+(dx*(1032-x)/586).toFixed(5)}px,${+(dy*(y-178)/763).toFixed(5)}px,0) scale(${+flightScale(w,sx,1,116,78).toFixed(6)},${+flightScale(h,sy,1,86,64).toFixed(6)})`
  }));}
  function flightInk(sx,sy){
    // The source's pink plate grows around the numeral. Its white ink stays
    // about49px tall through the turn, then contracts to34px near the row.
    const ink=[[0,49],[800,49],[866.667,47],[933.333,45],[1000,42],[1066.667,40],[1133.333,36],[1200,34]];
    const scales=smoothSamples(ink,timing.flight,([h])=>({height:h}));
    const plate=flight(0,0,sx,sy);
    return plate.map(frame=>{
      const ms=frame.offset*timing.flight;
      let i=0;while(i<scales.length-2&&scales[i+1].offset<frame.offset)i++;
      const a=scales[i],b=scales[i+1],t=(frame.offset-a.offset)/(b.offset-a.offset);
      const h=a.height+(b.height-a.height)*t;
      const [x,y]=frame.transform.match(/scale\(([^)]+)\)/)[1].split(',').map(Number);
      return {offset:ms/timing.flight,transform:`scale(${+(h/34/x).toFixed(6)},${+(h/34/y).toFixed(6)})`};
    });
  }
  // Switzerland's complete plate y633→75, sampled every two source frames.
  // Its acceleration is later and its settling tail longer than ease-in-out.
  const transferSamples=Object.freeze([633,631,619,599,567,523,463,393,317,247,187,143,111,91,79,75]);
  function transferFrames(base,dx,dy){return smoothSamples(transferSamples.map((y,i)=>[i*2000/30,(y-75)/558]),timing.board,([left])=>({
    transform:`${base} translate3d(${+(dx*left).toFixed(5)}px,${+(dy*left).toFixed(5)}px,0)`
  }));}
  function rankFrames(track,from,to,mobile){
    const a=track.transformAt(from,mobile).match(/-?[\d.]+/g).map(Number);
    const b=track.transformAt(to,mobile).match(/-?[\d.]+/g).map(Number);
    // France 43.133–43.567, y148→76. Same clock for displaced neighbors.
    const samples=[0,2,4,6,12,20,31,42,52,60,66,70,72,72];
    return smoothSamples(samples.map((y,i)=>[i*1000/30,y]),timing.move,([y])=>({transform:`translate(${a[0]+(b[0]-a[0])*y/72}%, ${a[1]+(b[1]-a[1])*y/72}%)`,opacity:1}));
  }
  // Static curved apertures ride GPU transforms. Successive sheets cover one
  // another under the live country lettering; no canvas/raster score copies.
  function ribbonLayers(twelve=true){return (twelve?
    [['#f6fc00',0,10000/30],['#ed008c',2000/30,10000/30],['#080844',4000/30,10000/30],['#1039fa',6000/30,10000/30],['#ed008c',11000/30,10000/30]]:
    [['#f6fc00',0,390],['#ed008c',100,390],['#080844',200,390],['#1039fa',340,560]]
  ).map(([colour,delay,duration])=>({colour,delay,duration}));}
  function ribbonFrames(twelve=false){
    if(!twelve)return [{transform:'translate3d(-110%,0,0)'},{transform:'translate3d(0%,0,0)'}];
    // Source edge across the530px name plate: a slow curved lead-in followed
    // by a rapid sweep. Every subsequent colour follows the same trajectory.
    return smoothSamples([0,6,14,24,36,54,80,120,306,490,556].map((x,i)=>[i*1000/30,x]),10000/30,([x])=>({
      transform:`translate3d(${+((x/530-1.2)/1.2*100).toFixed(5)}%,0,0)`
    }));
  }
  function countryFrames(){return {
    heart:[{offset:0,transform:'translate3d(-10%,16%,0) rotate(-18deg) scale(.03)',opacity:0},{offset:.12,transform:'translate3d(-7%,13%,0) rotate(-16deg) scale(.32)',opacity:1},{offset:.42,transform:'translate3d(0,0,0) rotate(-12deg) scale(1)',opacity:1},{offset:.63,transform:'translate3d(0,0,0) rotate(-12deg) scale(1)',opacity:1},{offset:1,transform:'translate3d(0,-15%,0) rotate(-8deg) scale(9)',opacity:1}],
    title:[{offset:0,clipPath:'inset(0 100% 0 0)',opacity:1},{offset:.37,clipPath:'inset(0 100% 0 0)',opacity:1},{offset:.51,clipPath:'inset(0)',opacity:1},{offset:.83,clipPath:'inset(0)',opacity:1},{offset:1,clipPath:'inset(0 0 0 100%)',opacity:1}],
    veil:[{offset:0,opacity:0},{offset:.2,opacity:0},{offset:.42,opacity:1},{offset:.67,opacity:1},{offset:1,opacity:0}]
  };}
  return Object.freeze({timing,heart,entrance,colourFront,flight,flightInk,flightSamples,transferFrames,transferSamples,rankFrames,ribbonLayers,ribbonFrames,countryFrames});
});
