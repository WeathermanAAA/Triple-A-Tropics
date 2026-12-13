(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./liverpool-v2-country.js'));else root.ESCLiverpoolV2=factory(root.ESCLiverpoolV2Country);
})(typeof globalThis!=='undefined'?globalThis:this,function(contours){
  'use strict';
  // Erwin Rietveld, aohd5OugvYM, 1920×1080/30fps. List 21.65–23.65;
  // list-to-board 30.15–31.8; reaction 41.0–41.5; twelve 41.6–43.5.
  const timing=Object.freeze({intro:750,list:1450,stagger:2000/30,read:350,media:1200,mediaWait:150,map:2800,board:1000,boardStagger:2000/30,boardIn:900,boardDelay:250,entryStagger:1000/30,hostOut:500,boardLead:550,settleDelay:3150,settleColumn:350,settle:1300,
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
    // Full silhouettes in back-to-front order. The innermost five have
    // closed outlines in the source trace. Use the outer ring only so
    // independent motion never opens a seam where two colours meet.
    const layers=[
      [1,796,359,434,459,472],[3,788,338,420,452,448],
      [0,716,280,476,596,424],[2,684,249,496,615,400],
      [1,703,257,456,592,368],[0,692,277,440,550,321],
      [3,710,283,407,507,287],[2,717,315,345,458,240,19],
      [0,724,349,289,384,202,22],[3,728,370,252,334,160,23],
      [1,732,391,215,285,117,25],[0,759,435,144,191,67,26]
    ].map(([index,x,y,w,h,delay,outline])=>({
      colour:palette[index],x:x+w/2,y:y+h/2,w,h,delay,scale:w/144,
      ring:contours[outline]?.rings[0]
    }));
    layers.palette=palette;
    return layers;
  }
  function countryGrowth(ms,delay=0){
    const t=Math.max(0,Math.min(1,(ms-delay)/(1050-delay)));
    return t*t*t*(t*(t*6-15)+10);
  }
  function countryLayerFrames(scale,delay=0){return [
    {offset:0,transform:'scale(.001)',opacity:0},
    {offset:delay/timing.country,transform:'scale(.001)',opacity:0},
    {offset:1050/timing.country,transform:'scale(1)',opacity:1},
    {offset:1,transform:'scale(1)',opacity:1}
  ];}
  // X control coordinates for 300px round-ended strokes. Y runs from
  // -200 to 1280, reversed on the right. The last two columns are when
  // each tip starts and finishes sweeping the screen, in source ms.
  const leftStrokes=[
    [2,110,154,100,80,825,1050],
    [1,500,-110,-420,-460,813,1060],[3,680,-100,-360,-440,850,1080],
    [1,770,-35,-245,-210,817,1070],[0,927,45,-219,-78,800,1060],
    [2,835,354,4,183,760,1010],[3,884,378,173,374,647,1000],
    [2,963,337,275,536,676,1016],[1,980,485,373,662,603,904],
    [0,935,721,414,1122,812,1030],[1,1101,752,571,1376,832,1055],
    [1,1176,922,694,1350,864,1090]
  ];
  const rightStrokes=[
    [2,2150,2100,2010,1570,846,1080],[1,2150,2210,1600,1060,822,1060],
    [0,1973,1992,1861,532,715,1070],[3,1696,1872,1621,510,682,1040],
    [2,1577,1697,1484,498,661,983],[1,1278,1472,1433,562,627,975],
    [0,1146,1310,1217,448,849,1140],[2,1134,1294,1207,288,581,921]
  ];
  function drawBands(ctx,palette,ms,strokes,direction,shift){
    ctx.lineCap='round';
    for(const [index,a,b,c,d,start,finish] of strokes){
      if(ms<=start)continue;
      const p=Math.min(1,(ms-start)/(finish-start)),q=1-p;
      // Subdivide the actual curve at the leading end, preserving its
      // tangent. A masked, already-complete field gives sliced-off tips.
      const x0=direction===1?a:d,x1=direction===1?b:c;
      const x2=direction===1?c:b,x3=direction===1?d:a;
      const y=direction===1?-200:1280,h=direction*1480*p;
      const lead=x0*q+x1*p,mid=lead*q+(x1*q+x2*p)*p;
      const tip=mid*q+(x1*q*q+2*x2*p*q+x3*p*p)*p;
      ctx.beginPath();ctx.moveTo(x0+shift,y);
      ctx.bezierCurveTo(lead+shift,y+h/3,mid+shift,y+h*2/3,tip+shift,y+h);
      ctx.strokeStyle=palette[index];ctx.lineWidth=305;ctx.stroke();
    }
  }
  // Width of the actual map opening as a percentage of the screen.
  // The inner yellow rim and its outer black surround move separately.
  const clearSamples=smoothSamples([[0,0,0,0],[2100,0,0,0],[2167,0,11,22],
    [2200,0,19,40],[2233,5,28.5,60],[2267,17,40,85],[2300,30,53,104],
    [2333,46,65,132],[2367,64,79,150],[2400,82,89,165],
    [2433,101,104,180],[2467,122,123,195],[2500,145,145,210],[3100,145,145,210]],
    timing.country,([hole,rim,outer])=>({hole,rim,outer}));
  function clearPose(ms){
    let i=Math.max(0,Math.min(clearSamples.length-2,Math.floor(ms/1000*120)));
    const time=ms/timing.country;
    while(i<clearSamples.length-2&&clearSamples[i+1].offset<time)i++;
    const a=clearSamples[i],b=clearSamples[i+1],p=Math.max(0,Math.min(1,(time-a.offset)/(b.offset-a.offset)));
    return {hole:a.hole+(b.hole-a.hole)*p,rim:a.rim+(b.rim-a.rim)*p,outer:a.outer+(b.outer-a.outer)*p};
  }
  function countryClearScale(ms){return clearPose(ms).hole;}
  function drawHeart(ctx){
    ctx.moveTo(74,18);ctx.bezierCurveTo(54,-8,27,-5,12,28);ctx.bezierCurveTo(-9,66,-2,117,19,155);
    ctx.bezierCurveTo(28,172,38,184,49,192);ctx.bezierCurveTo(94,165,127,125,140,83);
    ctx.bezierCurveTo(151,46,143,16,121,7);ctx.bezierCurveTo(106,0,87,6,74,18);ctx.closePath();
  }
  function drawOutline(ctx,ring){
    const last=ring[ring.length-1],first=ring[0];let px=(last[0]+first[0])/2,py=(last[1]+first[1])/2;
    ctx.moveTo(px,py);
    for(let i=0;i<ring.length;i++){
      const [x,y]=ring[i],next=ring[(i+1)%ring.length],ex=(x+next[0])/2,ey=(y+next[1])/2;
      ctx.bezierCurveTo(px+(x-px)*2/3,py+(y-py)*2/3,ex+(x-ex)*2/3,ey+(y-ey)*2/3,ex,ey);
      px=ex;py=ey;
    }
    ctx.closePath();
  }
  function paintCountry(ctx,width,height,layers,ms){
    const sx=width/1920,sy=height/1080,{palette}=layers;
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,width,height);
    if(ms<67||ms>=2500)return;
    ctx.save();
    const {hole,rim,outer}=clearPose(ms);
    function aperture(percent){
      const scale=percent/100*1920/144;
      ctx.setTransform(sx*scale,0,0,sy*scale,(830-72*scale)*sx,(530-78*scale)*sy);
      drawHeart(ctx);
    }
    if(hole){
      ctx.beginPath();ctx.rect(0,0,width,height);aperture(hole);ctx.clip('evenodd');
    }
    ctx.setTransform(sx,0,0,sy,0,0);
    if(ms>=1050){
      ctx.fillStyle=palette[2];ctx.fillRect(0,0,1920,1080);
    }
    if(ms<2333){
      // Keep the outside moving during the title hold. Opposing banks
      // glide past one another while the small central hearts breathe.
      const drift=-68+68*countryGrowth(ms,615)+32*countryGrowth(ms-900)+97*countryGrowth((ms-1720)*2.15);
      drawBands(ctx,palette,ms,leftStrokes,1,drift);
      // The right-hand fan narrows to a fine point at the lower edge.
      // Let the rounded tips clear it first, then bring the inner edge in.
      const edge=-drift-430*(1-countryGrowth((ms-790)*3.4));
      ctx.save();ctx.beginPath();ctx.moveTo(1049+edge,0);
      ctx.bezierCurveTo(1218+edge,360,1069+edge,720,735+edge,1080);
      ctx.lineTo(1920,1080);ctx.lineTo(1920,0);ctx.closePath();ctx.clip();
      drawBands(ctx,palette,ms,rightStrokes,-1,-drift);
      ctx.restore();
    }
    const settleX=countryGrowth(ms-90),hold=countryGrowth(ms-955);
    if(ms<2240)for(const layer of layers){
      const age=ms-layer.delay;if(age<=0)continue;
      const crest=countryGrowth(age*5.7),dip=countryGrowth((age-180)*5.6);
      const settle=countryGrowth((age-365)*4.8);
      const scale=.85*crest-.34*dip+.38*settle+.11*settleX+.06*hold;
      const x=layer.x+23*(1-settleX),y=layer.y;
      ctx.beginPath();
      if(layer.ring){
        ctx.setTransform(sx*scale,0,0,sy*scale,(x-layer.x*scale)*sx,(y-layer.y*scale)*sy);
        drawOutline(ctx,layer.ring);
      }else{
        const w=layer.w*scale,h=layer.h*scale;
        ctx.setTransform(sx*w/144,0,0,sy*h/192,(x-w/2)*sx,(y-h/2)*sy);drawHeart(ctx);
      }
      ctx.fillStyle=layer.colour;ctx.fill();
    }
    if(outer){
      for(const [index,size] of [[1,outer*1.55],[3,outer*1.36],[0,outer*1.16],[2,outer],[0,rim]]){
        ctx.beginPath();aperture(size);ctx.fillStyle=palette[index];ctx.fill();
      }
    }
    ctx.restore();
  }
  function countryFrames(){
    // The white plate arrives before the black lettering. It retracts
    // separately to expose white type over the map, then the right edge
    // crosses the word back towards the first letter at 21.90–22.07s.
    const title=[[0,0,0],[1190,0,0],[1267,0,13],[1333,8,56],[1400,14,82],
      [1467,8,92],[1533,3,97],[1633,0,100],[2900,0,100],[2933,0,81],
      [2967,0,56],[3000,0,33],[3033,0,12],[3067,0,0],[3100,0,0]]
      .map(([ms,l,r])=>({offset:ms/timing.country,clipPath:`inset(0 ${100-r}% 0 ${l}%)`}));
    for(const [ms,l,r] of [[0,0,100],[2500,0,100],[2567,3,97],[2633,8,88],[2667,7,75],[2700,0,54],[2733,0,28],[2767,0,6],[2800,0,0],[3100,0,0]]){
      title.push({offset:ms/timing.country,backgroundImage:'linear-gradient(white,white)',backgroundRepeat:'no-repeat',backgroundPosition:`${l/(100-r+l||1)*100}% 0`,backgroundSize:`${r-l}% 100%`});
    }
    const face=[[0,0,0],[1400,0,0],[1467,0,30],[1533,0,68],[1600,0,100],
      [2600,0,100],[2633,20,100],[2667,42,75],[2700,54,54],[3100,54,54]]
      .map(([ms,l,r])=>({offset:ms/timing.country,clipPath:`inset(0 ${100-r}% 0 ${l}%)`,backgroundColor:'transparent'}));
    return {heart:countryLayerFrames(1,0),title:title.sort((a,b)=>a.offset-b.offset),face,veil:[{offset:0,opacity:0},{offset:1,opacity:0}]};
  }
  // First visible national-colour fronts:21.755,21.822,…22.289s.
  // Two source frames per row, continuing into the right column.
  function listDelay(index){return index*2000/30;}
  // 40.91–41.31s. The blue leading edge and the incoming picture advance
  // one source frame apart. Both coordinates refer to the 95..985 window.
  function splitFrames(){
    const edges=[985,980,965,936,887,821,749,683,635,605,589,585,585];
    const top=y=>(y-95)/8.9;
    const upper=[],lower=[],blue=[];
    edges.forEach((y,i)=>{
      const trail=edges[Math.max(0,i-1)];
      upper.push({clipPath:`inset(0 0 ${100-top(y)}% 0)`});
      lower.push({clipPath:`inset(${Math.max(0,trail-610)/3.75}% 0 0)`});
      blue.push({clipPath:`inset(${top(y)}% 0 ${100-top(trail)}% 0)`});
    });
    return {upper,lower,blue};
  }
  function mediaFrames(){return [
    {offset:0,transform:'translate3d(-100%,0,0)'},
    {offset:.48,transform:'translate3d(0,0,0)',easing:'cubic-bezier(.4,0,.2,1)'},
    {offset:1,transform:'translate3d(100%,0,0)'}
  ];}
  function boardEntry(index,rowsPerColumn){
    // The two banks run bottom-up, first from the left edge and then from
    // the right. Ink, totals and flags follow their own top-down clocks.
    const right=index>=rowsPerColumn;
    const row=Math.min(12,index%rowsPerColumn),reverse=Math.min(12,rowsPerColumn-1-row);
    return {
      right,face:timing.boardDelay+reverse*timing.entryStagger+(right?700:0),
      name:right?1260+row*30:930+row*15,
      total:right?1810+row*32:1660+row*12,
      flag:right?1910+row*33:1780+row*13
    };
  }
  function entryLayers(colours){
    // The compact list uses the voter's palette. Returning board faces
    // have a subdued blue/yellow/pink/navy wave behind the white type.
    const sheets=colours?[colours[1],'#fff',colours[0],colours[2],'#0440ff']:
      ['#0b0d86','#4c4c42','#460065','#04025d','#0b0d86'];
    return sheets.map((colour,i)=>({colour,delay:i*2000/30,duration:500}));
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
  return Object.freeze({timing,heart,entrance,colourFront,flight,flightInk,flightSamples,transferFrames,transferSamples,rankFrames,ribbonLayers,ribbonFrames,countryFrames,countryLayers,countryLayerFrames,paintCountry,countryGrowth,countryClearScale,curvedReveal,listDelay,splitFrames,mediaFrames,boardEntry,entryLayers,entryFrames,wrapFrames});
});
