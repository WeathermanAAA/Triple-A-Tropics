(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCLiverpoolV2=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // Erwin Rietveld, aohd5OugvYM, 1920×1080/30fps. List 22.15–24.0;
  // list-to-board 30.15–31.8; reaction 41.0–41.5; twelve 41.6–43.5.
  const timing=Object.freeze({intro:850,list:1450,stagger:100,read:350,media:650,mediaWait:1200,map:3100,board:1000,boardStagger:2000/30,boardIn:900,boardDelay:250,entryStagger:1000/30,hostOut:500,
    reaction:600,flight:1200,washStart:14000/30,wash:21000/30,totalOut:23000/30,totalWait:200,number:5000/30,move:13000/30,hold:760,retire:320,country:3100,swap:1900,
    ease:'cubic-bezier(.4,0,.2,1)',rankEase:'cubic-bezier(.42,0,.58,1)'});
  // Leaning core traced from the native 20.2s frame, in a144×192 viewBox.
  const heart='M74 18C54-8 27-5 12 28C-9 66-2 117 19 155C28 172 38 184 49 192C94 165 127 125 140 83C151 46 143 16 121 7C106 0 87 6 74 18Z';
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
    [['#fef902',0,10000/30],['#fe008c',2000/30,10000/30],['#04025d',4000/30,10000/30],['#0440ff',6000/30,10000/30],['#fe008c',11000/30,10000/30]]:
    [['#fef902',0,390],['#fe008c',100,390],['#04025d',200,390],['#0440ff',340,560]]
  ).map(([colour,delay,duration])=>({colour,delay,duration}));}
  function ribbonFrames(twelve=false){
    if(!twelve)return [{transform:'translate3d(-110%,0,0)'},{transform:'translate3d(0%,0,0)'}];
    // Source edge across the530px name plate: a slow curved lead-in followed
    // by a rapid sweep. Every subsequent colour follows the same trajectory.
    return smoothSamples([0,6,14,24,36,54,80,120,306,490,556].map((x,i)=>[i*1000/30,x]),10000/30,([x])=>({
      transform:`translate3d(${+((x/530-1.2)/1.2*100).toFixed(5)}%,0,0)`
    }));
  }
  // Native20.2s bounding boxes. The echoes are deliberately offset and
  // unequally spaced, rather than scaled copies sharing one centre.
  function countryLayers(colours){
    const [a,b,c]=colours,w='#fff';
    return [
      [-1200,-140,5000,5600,b],[-850,-100,4300,5000,w],[-430,-50,3400,4400,a],
      [-100,0,2700,3800,c],[145,-170,1900,3000,w],[220,-600,1500,2600,c],
      [340,-450,1200,2200,b],[520,-300,850,1800,a],[650,-120,600,1400,b],
      [654,248,578,632,c],[670,254,525,625,b],
      [690,275,443,553,a],[710,282,408,510,w],[716,313,346,461,c],
      [722,348,290,386,a],[726,368,254,338,w],[731,390,216,287,b],[758,434,144,192,a]
    ].map(([x,y,width,height,colour],i,all)=>({x,y,width,height,colour,scale:width/144,delay:(all.length-1-i)*12,core:i===all.length-1}));
  }
  function countryLayerFrames(scale,delay,core=false){
    // Geometry is in the element; only its compositor transform animates.
    // The outer echoes accelerate out from the small central mark first.
    return [
      {offset:0,transform:'scale(.001)',opacity:0},
      {offset:delay/3100,transform:'scale(.001)',opacity:0,easing:'cubic-bezier(.55,0,.22,1)'},
      {offset:(1050+delay)/3100,transform:'scale(1)',opacity:1},
      {offset:1,transform:'scale(1)',opacity:1}
    ];
  }
  function countryGrowth(ms,delay){
    const t=Math.max(0,Math.min(1,(ms-delay)/1050));
    // Invert cubic(.55,0,.22,1) so canvas and the title clock use real time.
    let lo=0,hi=1,u=t;
    for(let i=0;i<12;i++){const x=3*(1-u)*(1-u)*u*.55+3*(1-u)*u*u*.22+u*u*u;if(x<t)lo=u;else hi=u;u=(lo+hi)/2;}
    return t===0?0:t===1?1:3*(1-u)*u*u+u*u*u;
  }
  function countryClearScale(ms){
    if(ms<=1900)return 0;
    const samples=[[1900,0],[2033,1],[2167,3],[2300,8],[2433,28]];
    if(ms>=2433)return 28;
    let i=0;while(ms>samples[i+1][0])i++;
    const [a,x]=samples[i],[b,y]=samples[i+1];return x+(y-x)*(ms-a)/(b-a);
  }
  function drawHeart(ctx){
    ctx.moveTo(74,18);ctx.bezierCurveTo(54,-8,27,-5,12,28);ctx.bezierCurveTo(-9,66,-2,117,19,155);
    ctx.bezierCurveTo(28,172,38,184,49,192);ctx.bezierCurveTo(94,165,127,125,140,83);
    ctx.bezierCurveTo(151,46,143,16,121,7);ctx.bezierCurveTo(106,0,87,6,74,18);ctx.closePath();
  }
  function paintCountry(ctx,width,height,layers,ms){
    const sx=width/1920,sy=height/1080,clear=countryClearScale(ms);
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,width,height);ctx.save();
    if(clear){
      ctx.beginPath();ctx.rect(0,0,width,height);
      ctx.setTransform(sx*clear,0,0,sy*clear,(830-72*clear)*sx,(530-96*clear)*sy);
      drawHeart(ctx);ctx.clip('evenodd');
    }
    for(const layer of layers){
      const g=countryGrowth(ms,layer.delay);if(!g)continue;
      ctx.setTransform(sx*layer.width/144*g,0,0,sy*layer.height/192*g,(830+(layer.x-830)*g)*sx,(530+(layer.y-530)*g)*sy);
      ctx.beginPath();drawHeart(ctx);ctx.fillStyle=layer.colour;ctx.fill();
    }
    ctx.restore();
  }
  function countryFrames(){return {
    heart:countryLayerFrames(1,0),
    title:[{offset:0,clipPath:'inset(0 100% 0 0)'},{offset:1200/3100,clipPath:'inset(0 100% 0 0)',easing:'cubic-bezier(.25,0,.25,1)'},{offset:1700/3100,clipPath:'inset(0)'},{offset:2600/3100,clipPath:'inset(0)'},{offset:1,clipPath:'inset(0 0 0 100%)'}],
    face:[{offset:0,clipPath:'inset(0)'},{offset:2250/3100,clipPath:'inset(0)'},{offset:2750/3100,clipPath:'inset(0 100% 0 0)'},{offset:1,clipPath:'inset(0 100% 0 0)'}],
    veil:[{offset:0,opacity:0},{offset:350/3100,opacity:0},{offset:900/3100,opacity:1},{offset:1900/3100,opacity:1},{offset:2350/3100,opacity:0},{offset:1,opacity:0}]
  };}
  function entryLayers(colours,finalColour='#0440ff'){
    // Same voting-country palette across all nine plates, ending in blue.
    return [colours[1],'#fff',colours[0],colours[2],finalColour].map((colour,i)=>({colour,delay:i*100,duration:650}));
  }
  function entryFrames(){
    // 22.2s: successive curved fronts are224px apart on a530px plate.
    // Short acceleration, a fast middle, then a long settling tail.
    return smoothSamples([[0,-110],[100,-100],[200,-84],[300,-42],[400,0],[500,7],[650,10]],650,([x])=>({transform:`translate3d(${(x-10)/1.1}%,0,0)`}));
  }
  function curvedReveal(){return [
    {clipPath:'polygon(0 0,0 0,0 20%,0 40%,0 60%,0 80%,0 100%,0 100%)'},
    {clipPath:'polygon(0 0,120% 0,119% 20%,116% 40%,112% 60%,107% 80%,100% 100%,0 100%)'}
  ];}
  function wrapFrames(track,from,to){
    const down=to>from,step=112.5,curve=rankFrames(track,0,1,false);
    const outBase=track.transformAt(from).match(/-?[\d.]+/g).map(Number),inBase=track.transformAt(to).match(/-?[\d.]+/g).map(Number);
    const outgoing=curve.map(f=>{const y=Number(f.transform.match(/, ([^%]+)/)[1])*(down?1:-1);return {offset:f.offset,transform:`translate(${outBase[0]}%, ${outBase[1]+y}%)`,clipPath:`inset(${down?0:Math.min(100,-y)}% 0 ${down?Math.min(100,y):0}% 0)`};});
    const incoming=curve.map(f=>{const y=Number(f.transform.match(/, ([^%]+)/)[1])*(down?1:-1),remain=y-(down?step:-step);return {offset:f.offset,transform:`translate(${inBase[0]}%, ${inBase[1]+remain}%)`,clipPath:`inset(${down?Math.min(100,-remain):0}% 0 ${down?0:Math.min(100,remain)}% 0)`};});
    return {outgoing,incoming};
  }
  return Object.freeze({timing,heart,entrance,colourFront,flight,flightInk,flightSamples,transferFrames,transferSamples,rankFrames,ribbonLayers,ribbonFrames,countryFrames,countryLayers,countryLayerFrames,paintCountry,countryGrowth,countryClearScale,curvedReveal,entryLayers,entryFrames,wrapFrames});
});
