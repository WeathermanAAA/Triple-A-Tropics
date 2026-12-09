(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./liverpool-v2-country.js'));else root.ESCLiverpoolV2=factory(root.ESCLiverpoolV2Country);
})(typeof globalThis!=='undefined'?globalThis:this,function(contours){
  'use strict';
  // Erwin Rietveld, aohd5OugvYM, 1920×1080/30fps. List 21.65–23.65;
  // list-to-board 30.15–31.8; reaction 41.0–41.5; twelve 41.6–43.5.
  const timing=Object.freeze({intro:750,list:1450,stagger:2000/30,read:350,media:1200,mediaWait:150,map:2800,board:1000,boardStagger:2000/30,boardIn:900,boardDelay:250,entryStagger:1000/30,hostOut:500,settleDelay:3150,settleColumn:350,settle:1300,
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
  // Fit one continuous native curve to the source poses. Following each
  // rounded video-frame coordinate introduced velocity ripples on long climbs.
  // Maximum source error: transfer1.61px/558px; rank1.39px/72px.
  const transferEase='cubic-bezier(.51,0,.49,1)',rankEase='cubic-bezier(.5,0,.49,1)';
  function transferFrames(base,dx,dy){return [
    {offset:0,transform:`${base} translate3d(${dx}px,${dy}px,0)`,easing:transferEase},
    {offset:1,transform:`${base} translate3d(0px,0px,0)`}
  ];}
  function rankFrames(track,from,to,mobile){return [
    {offset:0,transform:track.transformAt(from,mobile),opacity:1,easing:rankEase},
    {offset:1,transform:track.transformAt(to,mobile),opacity:1}
  ];}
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
  // Individually traced silhouettes, not differently stretched copies of a
  // symmetrical heart. Edge-reaching ribbons enter behind the small heart.
  // Keep native contours at the covered handoff, then accelerate the camera
  // through the core with continuous velocity (21.1–21.45 in the source).
  function countryLayers(colours){
    const palette=[...colours,'#fff'];
    const layers=contours.map((shape,i)=>({...shape,colour:palette[shape.colour],
      scale:shape.bounds[2]/144,delay:shape.outer?400+(i%4)*45:Math.max(0,(shape.bounds[2]-144)*.45),
      core:shape.bounds[2]===144&&shape.bounds[3]===191}));
    layers.background=colours[2];return layers;
  }
  function countryGrowth(ms,delay=0){
    const t=Math.max(0,Math.min(1,(ms-delay)/(1050-delay)));
    // Smooth start/stop without the former cubic inversion every paint.
    return t*t*t*(t*(t*6-15)+10);
  }
  function countryLayerFrames(scale,delay=0){return [
    {offset:0,transform:'scale(.001)',opacity:0},
    {offset:delay/timing.country,transform:'scale(.001)',opacity:0},
    {offset:1050/timing.country,transform:'scale(1)',opacity:1},
    {offset:1,transform:'scale(1)',opacity:1}
  ];}
  const clearSamples=smoothSamples([[0,0],[1900,0],[2000,.1],[2067,.35],[2133,1],[2200,3.4],[2267,10],[2333,30],[2400,60],[3100,60]],3100,([scale])=>({scale}));
  function countryClearScale(ms){
    if(ms<=1900)return 0;if(ms>=2400)return 60;
    const n=Math.max(0,Math.min(clearSamples.length-1,Math.floor(ms/3100*(clearSamples.length-1))));
    // Source knots are included in the120Hz table, so find the neighboring
    // timestamps rather than assuming they are uniformly spaced.
    let i=n;while(i>0&&clearSamples[i].offset*3100>ms)i--;
    while(i<clearSamples.length-2&&clearSamples[i+1].offset*3100<ms)i++;
    const a=clearSamples[i],b=clearSamples[Math.min(i+1,clearSamples.length-1)];
    return a.scale+(b.scale-a.scale)*Math.max(0,Math.min(1,(ms/3100-a.offset)/(b.offset-a.offset||1)));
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
    // A single curved aperture exposes the outer field. Independently moving
    // frame-cropped strips would reveal their off-screen joins as flat ends.
    const escape=1+clear*.9;
    function trace(ring){
      const last=ring[ring.length-1],first=ring[0];let px=(last[0]+first[0])/2,py=(last[1]+first[1])/2;
      ctx.moveTo(px,py);
      ring.forEach(([x,y],i)=>{
        const next=ring[(i+1)%ring.length],ex=(x+next[0])/2,ey=(y+next[1])/2;
        ctx.bezierCurveTo(px+(x-px)*2/3,py+(y-py)*2/3,ex+(x-ex)*2/3,ey+(y-ey)*2/3,ex,ey);px=ex;py=ey;
      });ctx.closePath();
    }
    function draw(layer,scale){
      ctx.setTransform(sx*scale,0,0,sy*scale,830*(1-scale)*sx,530*(1-scale)*sy);
      ctx.beginPath();layer.rings.forEach(trace);
      ctx.fillStyle=layer.colour;ctx.fill('evenodd');ctx.strokeStyle=layer.colour;ctx.lineWidth=1.2;ctx.lineJoin='round';ctx.stroke();
    }
    const field=countryGrowth(ms,280)*24;
    if(field){
      ctx.save();ctx.beginPath();
      ctx.setTransform(sx*field,0,0,sy*field,(830-72*field)*sx,(530-96*field)*sy);
      drawHeart(ctx);ctx.clip();
      ctx.setTransform(sx,0,0,sy,0,0);ctx.fillStyle=layers.background;ctx.fillRect(0,0,1920,1080);
      for(const layer of layers)if(layer.outer)draw(layer,escape);
      ctx.restore();
    }
    for(const layer of layers){
      if(layer.outer)continue;
      const g=countryGrowth(ms,layer.delay);if(g)draw(layer,g*escape);
    }
    ctx.restore();
  }
  function countryFrames(){return {
    heart:countryLayerFrames(1,0),
    title:[{offset:0,clipPath:'inset(0 100% 0 0)'},{offset:1200/3100,clipPath:'inset(0 100% 0 0)',easing:'cubic-bezier(.25,0,.25,1)'},{offset:1700/3100,clipPath:'inset(0)'},{offset:2600/3100,clipPath:'inset(0)'},{offset:1,clipPath:'inset(0 0 0 100%)'}],
    face:[{offset:0,clipPath:'inset(0)'},{offset:2250/3100,clipPath:'inset(0)'},{offset:2750/3100,clipPath:'inset(0 100% 0 0)'},{offset:1,clipPath:'inset(0 100% 0 0)'}],
    veil:[{offset:0,opacity:0},{offset:1,opacity:0}]
  };}
  // First visible national-colour fronts:21.755,21.822,…22.289s.
  // Two source frames per row, continuing into the right column.
  function listDelay(index){return index*2000/30;}
  function mediaFrames(){return [
    {offset:0,transform:'translate3d(-100%,0,0)'},
    {offset:.48,transform:'translate3d(0,0,0)',easing:'cubic-bezier(.4,0,.2,1)'},
    {offset:1,transform:'translate3d(100%,0,0)'}
  ];}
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
    const outgoing=curve.map(f=>{const y=Number(f.transform.match(/, ([^%]+)/)[1])*(down?1:-1);return {offset:f.offset,easing:f.easing||'linear',transform:`translate(${outBase[0]}%, ${outBase[1]+y}%)`,clipPath:`inset(${down?0:-y}% 0 ${down?y:0}% 0)`};});
    const incoming=curve.map(f=>{const y=Number(f.transform.match(/, ([^%]+)/)[1])*(down?1:-1),remain=y-(down?step:-step);return {offset:f.offset,easing:f.easing||'linear',transform:`translate(${inBase[0]}%, ${inBase[1]+remain}%)`,clipPath:`inset(${down?-remain:0}% 0 ${down?0:remain}% 0)`};});
    return {outgoing,incoming};
  }
  return Object.freeze({timing,heart,entrance,colourFront,flight,flightInk,flightSamples,transferFrames,transferSamples,rankFrames,ribbonLayers,ribbonFrames,countryFrames,countryLayers,countryLayerFrames,paintCountry,countryGrowth,countryClearScale,curvedReveal,listDelay,mediaFrames,entryLayers,entryFrames,wrapFrames});
});
