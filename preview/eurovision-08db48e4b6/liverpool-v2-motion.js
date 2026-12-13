(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./liverpool-v2-country.js'));else root.ESCLiverpoolV2=factory(root.ESCLiverpoolV2Country);
})(typeof globalThis!=='undefined'?globalThis:this,function(contours){
  'use strict';
  // Erwin Rietveld, aohd5OugvYM, 1920×1080/30fps. List 21.65–23.65;
  // list-to-board 30.15–31.8; reaction 41.0–41.5; twelve 41.6–43.5.
  const timing=Object.freeze({intro:750,list:1450,stagger:2000/30,read:350,map:2700,board:1000,boardStagger:2000/30,boardIn:900,boardDelay:250,entryStagger:1000/30,hostOut:500,boardLead:550,settleDelay:3150,settleColumn:350,settle:1300,
    reaction:600,flight:1300,washStart:400,wash:23000/30,totalOut:23000/30,totalWait:100,number:5000/30,move:13000/30,rankLead:2000/30,recipientLag:100,awardHold:1000,hold:760,retire:320,country:3100,swap:1900,
    ease:'cubic-bezier(.4,0,.2,1)',rankEase:'cubic-bezier(.42,0,.58,1)'});
  // Leaning core traced from the native 20.2s frame, in a144×192 viewBox.
  const heart='M74 18C54-8 27-5 12 28C-9 66-2 117 19 155C28 172 38 184 49 192C94 165 127 125 140 83C151 46 143 16 121 7C106 0 87 6 74 18Z';
  function entrance(){return [{clipPath:'inset(0 100% 0 0)',opacity:1},{clipPath:'inset(0 0% 0 0)',opacity:1}];}
  function colourFront(lag=0){return [{offset:0,transform:'translate3d(-120%,0,0) skewX(-18deg)'},{offset:lag,transform:'translate3d(-120%,0,0) skewX(-18deg)'},{offset:1,transform:'translate3d(140%,0,0) skewX(-18deg)'}];}
  // Native frame measurements (41.61–42.91). X and Y are independent:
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
    [866.667,1025,229.5,126,96],[933.333,1027,212,120,92],
    [1000,1030,200,116,90],[1033.333,1031,193.5,116,88],
    [1066.667,1032,189.5,110,84],[1100,1032,186,102,78],
    [1133.333,1032,183,93,74],[1166.667,1032,181,84,69],
    [1200,1032,179.5,80,65],[1233.333,1032,178.5,78,64],[1300,1032,178,78,64]
  ].map(Object.freeze));
  // Shape-preserving Hermite tangents shared by the flight and plate wipes.
  function tangents(samples,axis){
    const d=samples.slice(1).map((s,i)=>(s[axis]-samples[i][axis])/(s[0]-samples[i][0]));
    return samples.map((s,i)=>{
      if(!i||i===samples.length-1||d[i-1]*d[i]<=0)return 0;
      const before=s[0]-samples[i-1][0],after=samples[i+1][0]-s[0],w1=2*after+before,w2=after+2*before;
      return (w1+w2)/(w1/d[i-1]+w2/d[i]);
    });
  }
  function smoothSamples(samples,duration,paint){
    const dimensions=samples[0].length-1;
    const slopes=Array.from({length:dimensions},(_,i)=>tangents(samples,i+1));
    // Source times rounded to thousandths (233.333 etc.) describe exactly
    // the same tick as the 120 Hz grid. Avoid sub-microsecond WAAPI segments.
    const times=Array.from({length:Math.ceil(duration*120/1000)},(_,i)=>i*1000/120);
    times.push(duration);
    for(const [ms] of samples){
      if(Math.abs(times[Math.round(ms*120/1000)]-ms)>.001)times.push(ms);
    }
    times.sort((a,b)=>a-b);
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
  function flightInk(sx,sy,plate=flight(0,0,sx,sy)){
    // The source's pink plate grows around the numeral. Its white ink stays
    // about49px tall through the turn, then contracts to34px near the row.
    const ink=[[0,49],[800,49],[866.667,47],[933.333,44],[1000,39],[1066.667,37],[1133.333,34],[1300,34]];
    const scales=smoothSamples(ink,timing.flight,([h])=>({height:h}));
    return plate.map(frame=>{
      const offset=frame.offset;
      let i=0;while(i<scales.length-2&&scales[i+1].offset<frame.offset)i++;
      const a=scales[i],b=scales[i+1],t=(frame.offset-a.offset)/(b.offset-a.offset);
      const h=a.height+(b.height-a.height)*t;
      const [x,y]=frame.transform.match(/scale\(([^)]+)\)/)[1].split(',').map(Number);
      return {offset,transform:`scale(${+(h/34/x).toFixed(6)},${+(h/34/y).toFixed(6)})`};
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
  function ribbonLayers(){
    return ['#fef902','#fe008c','#04025d','#0440ff','#fe008c'].map((colour,i)=>({
      colour,delay:[0,2,4,6,11][i]*1000/30,duration:400
    }));
  }
  // Edge positions at the top of a 530px name plate. The curved bottom
  // trails by 25px. Carry it completely off the plate before clearing.
  function sheetFrames(positions){
    // One native cubic per measured interval instead of 4 linear pieces.
    // x(t)=t and the endpoint slopes reproduce the original Hermite trace
    // at every refresh rate. A full board can start 85 sheets together.
    const speed=tangents(positions.map((x,i)=>[i,x]),1);
    return positions.map((x,i)=>{
      const frame={offset:i/(positions.length-1),transform:`translate3d(${+((x/636-1)*100).toFixed(5)}%,0,0)`};
      const span=positions[i+1]-x;
      if(span)frame.easing=`cubic-bezier(.33333333,${speed[i]/(3*span)},.66666667,${1-speed[i+1]/(3*span)})`;
      return frame;
    });
  }
  function ribbonFrames(){
    return sheetFrames([0,5,11,19,29,42,60,85,125,309,495,535,558]);
  }
  // Frames 1289–1294. The new total rises into a narrow horizontal
  // opening. The displaced row starts to move while the ink resolves.
  function totalFrames(){
    return [0,3,12,18,22,24].map((height,i)=>{
      const dy=[12,10,6,4,2,0][i],edge=height===24?0:32-height/2;
      return {opacity:1,clipPath:`inset(${(edge-dy)/.64}% 0 ${(edge+dy)/.64}%)`,transform:`translate3d(0,${dy/.64}%,0)`};
    });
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
      [1,796,359,434,459,472,'red'],[3,788,338,420,452,448,'white'],
      [0,716,280,476,596,424,'gold'],[2,684,249,496,615,400,'black'],
      [1,703,257,456,592,368,2025],[0,692,277,440,550,321,2120],
      [3,710,283,407,507,287,2145],[2,717,315,345,458,240,2151,19],
      [0,724,349,289,384,202,2168,22],[3,728,370,252,334,160,2173,23],
      [1,732,391,215,285,117,'edge',25],[0,759,435,144,191,67,'core',26]
    ].map(([index,x,y,w,h,delay,exit,outline],i)=>({
      colour:palette[index],x:x+w/2,y:y+h/2,w,h,delay,scale:w/144,
      peak:(20-i)*1000/30,
      ring:contours[outline]?.rings[0],
      // Follow the continuous outer four bands and the core through the
      // zoom. The intermediate bands disappear behind them, outside in.
      exit:typeof exit==='string'?exit:null,closeAt:typeof exit==='number'?exit:null
    }));
    layers.palette=palette;
    return layers;
  }
  function countryGrowth(ms,delay=0){
    const t=Math.max(0,Math.min(1,(ms-delay)/(1050-delay)));
    return t*t*t*(t*(t*6-15)+10);
  }
  // The first 120px-wide crest is at 19.30s. Each larger shell peaks
  // one source frame later, recoils, then catches up in the second pulse.
  // Widths measured on the 144px centre. Sample the curve between source
  // frames so at 60/120Hz the two beats retain their asymmetric shape.
  const pulse=smoothSamples([0,5,32,58,84,104,116,120,114,90,79,75,73,73,73,80,96,110,118,121]
    .map((width,i)=>[i*1000/30,width]),19000/30,([width])=>({width}));
  function pulseWidth(ms){
    const t=Math.max(0,Math.min(pulse.length-1,ms*120/1000)),i=Math.floor(t);
    return pulse[i].width+(pulse[Math.min(i+1,pulse.length-1)].width-pulse[i].width)*(t-i);
  }
  function countryLayerFrames(scale,delay=0){return [
    {offset:0,transform:'scale(.001)',opacity:0},
    {offset:delay/timing.country,transform:'scale(.001)',opacity:0},
    {offset:1050/timing.country,transform:'scale(1)',opacity:1},
    {offset:1,transform:'scale(1)',opacity:1}
  ];}
  // X control coordinates for 300px round-ended strokes. Y runs from
  // -200 to 1280, reversed on the right. The curves are followed by start
  // and end times in ms, then an optional horizontal lead-in in pixels.
  const leftStrokes=[
    [2,110,154,100,80,897,1050],
    [1,500,-110,-420,-460,886,1060],[3,680,-100,-360,-440,926,1080],
    [1,770,-35,-245,-210,873,1070],[0,927,45,-219,-78,875,1110],
    [2,835,354,4,183,803,1060],[3,884,378,173,374,690,1025],
    [2,963,337,275,536,726,1038],[1,980,485,373,662,605,950],
    [0,935,721,414,1122,839,1050],[1,1101,752,571,1376,849,1069],
    [1,1176,922,694,1350,894,1090]
  ];
  const rightStrokes=[
    [2,1990,2050,1990,1550,899,1055,0,380],[1,2150,2210,1600,1060,874,1090],
    [0,1973,1992,1861,532,736,1170],[3,1696,1872,1621,510,694,1085],
    [2,1577,1697,1484,498,689,1008,145],[1,1278,1472,1433,562,656,993,166],
    [0,1146,1310,1217,448,869,1160],[2,1134,1294,1207,288,598,953,325]
  ];
  function drawBands(ctx,palette,ms,strokes,direction,shift){
    ctx.lineCap='round';
    for(const [index,a,b,c,d,start,finish,leadIn=0,width=305] of strokes){
      if(ms<=start)continue;
      const p=Math.min(1,(ms-start)/(finish-start)),q=1-p;
      // Subdivide the actual curve at the leading end, preserving its
      // tangent. A masked, already-complete field gives sliced-off tips.
      const x0=direction===1?a:d+leadIn*(1-countryGrowth((ms-648)*3.4)),x1=direction===1?b:c;
      const x2=direction===1?c:b,x3=direction===1?d:a;
      const y=direction===1?-200:1280,h=direction*1480*p;
      const lead=x0*q+x1*p,mid=lead*q+(x1*q+x2*p)*p;
      const tip=mid*q+(x1*q*q+2*x2*p*q+x3*p*p)*p;
      ctx.beginPath();ctx.moveTo(x0+shift,y);
      ctx.bezierCurveTo(lead+shift,y+h/3,mid+shift,y+h*2/3,tip+shift,y+h);
      ctx.strokeStyle=palette[index];ctx.lineWidth=width;ctx.stroke();
    }
  }
  // Source 21.00–21.50s. Widths in the native 1920px frame, from the
  // transparent hole to the outermost band. Colour names identify traces
  // in the Germany reference only. Painting uses the active jury palette.
  const clearSamples=smoothSamples([
    [0,0,152.64,227.9,525.76,504.56,445.2,460.04],[2000,0,152.64,227.9,525.76,504.56,445.2,460.04],
    [2067,0,153,228,478,485,443,478],[2100,0,153,228,440,458,511,694],
    [2133,0,153,228,421,498,660,1015],[2167,0,209,264,473,763,1050,1448],
    [2200,0,365,406,784,1168,1480,1876],[2233,0,550,572,1200,1610,1890,2210],
    [2267,327,772,629,1645,1980,2260,2590],[2300,559,1014,640,2000,2300,2650,2920],
    [2333,875,1260,640,2300,2660,2920,3230],[2367,1225,1508,640,2630,2910,3290,3560],
    [2400,1586,1723,640,2880,3200,3550,3840],[2433,1930,1960,640,3090,3410,3790,4030],
    [2467,2340,2340,640,3280,3620,4020,4240],[2500,2760,2760,640,3410,3860,4190,4420],
    [3100,2760,2760,640,3410,3860,4190,4420]
  ],timing.country,([hole,core,edge,black,gold,white,red])=>({hole,core,edge,black,gold,white,red}));
  function clearPose(ms){
    if(ms<=2000)return clearSamples[0];
    if(ms>=2500)return clearSamples[clearSamples.length-1];
    let i=Math.max(0,Math.min(clearSamples.length-2,Math.floor(ms/1000*120)));
    const time=ms/timing.country;
    while(i<clearSamples.length-2&&clearSamples[i+1].offset<time)i++;
    const a=clearSamples[i],b=clearSamples[i+1],p=Math.max(0,Math.min(1,(time-a.offset)/(b.offset-a.offset)));
    const value=key=>a[key]+(b[key]-a[key])*p;
    return {hole:value('hole'),core:value('core'),edge:value('edge'),black:value('black'),
      gold:value('gold'),white:value('white'),red:value('red')};
  }
  function countryClearScale(ms){return clearPose(ms).hole/19.2;}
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
  // The contours never change between ballots. Cache their vector paths,
  // leaving the canvas transform to position them at device resolution.
  const heartPaths=new Map();
  function fillHeart(ctx,ring){
    if(typeof Path2D==='function'){
      let path=heartPaths.get(ring);
      if(!path){
        path=new Path2D();
        if(ring)drawOutline(path,ring);else drawHeart(path);
        heartPaths.set(ring,path);
      }
      ctx.fill(path);
    }else{
      ctx.beginPath();
      if(ring)drawOutline(ctx,ring);else drawHeart(ctx);
      ctx.fill();
    }
  }
  function paintCountry(ctx,width,height,layers,ms){
    const sx=width/1920,sy=height/1080,{palette}=layers;
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,width,height);
    if(ms<67||ms>=2500)return;
    ctx.save();
    const pose=clearPose(ms);
    if(pose.hole){
      ctx.beginPath();ctx.rect(0,0,width,height);
      const scale=pose.hole/144;
      // Use the same contour on both edges of the shrinking rim.
      const core=layers[layers.length-1];
      ctx.setTransform(sx*scale,0,0,sy*scale,(830-core.x*scale)*sx,(530+pose.hole/8-core.y*scale)*sy);
      drawOutline(ctx,core.ring);ctx.clip('evenodd');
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
      const taper=1-countryGrowth((ms-790)*3.4),edge=-drift-68*taper;
      ctx.save();ctx.beginPath();ctx.moveTo(1049+edge,0);
      ctx.bezierCurveTo(1218+edge-144*taper,360,1069+edge-144*taper,720,735+edge,1080);
      ctx.lineTo(1920,1080);ctx.lineTo(1920,0);ctx.closePath();ctx.clip();
      drawBands(ctx,palette,ms,rightStrokes,-1,-drift);
      ctx.restore();
    }
    const settleX=countryGrowth(ms-150),hold=countryGrowth(ms-955);
    for(const layer of layers){
      const age=ms-layer.delay;if(age<=0)continue;
      const phase=ms-layer.peak,depth=(layer.peak-300)/(11000/30);
      const settle=Math.max(0,Math.min(1,(phase-400)/(800-layer.peak)));
      // The shells do not all have the same lead-in. Sample from zero at
      // each actual entrance instead of jumping to an already-wide heart.
      // Keep each crest and all subsequent pulse landmarks at source time.
      const pulseTime=phase<0 ? age/(layer.peak-layer.delay)*(7000/30) : phase+7000/30;
      let scale=pulseWidth(pulseTime)/144+23/144*settle+.06*hold;
      if(!scale)continue;
      let x=layer.x+21*(1-settleX)*(1-.6*depth),y=layer.y-layer.h*Math.min(.05,Math.max(0,.12*(.94-scale)));
      if(ms>2000){
        if(layer.exit){
          const w=pose[layer.exit],pull=countryGrowth((ms-2100)*5.7);
          scale=w/layer.w;
          x+=(830-x)*pull;
          if(layer.exit==='edge')x+=52*countryGrowth((ms-2110)*10);
          y+=(530+w/8-y)*countryGrowth((ms-2070)*8);
        }else{
          const close=countryGrowth((ms-layer.closeAt)*12);
          if(close===1)continue;
          scale*=1-close;x+=(830-x)*close;
        }
      }
      if(layer.ring){
        ctx.setTransform(sx*scale,0,0,sy*scale,(x-layer.x*scale)*sx,(y-layer.y*scale)*sy);
      }else{
        const w=layer.w*scale,h=layer.h*scale;
        ctx.setTransform(sx*w/144,0,0,sy*h/192,(x-w/2)*sx,(y-h/2)*sy);
      }
      ctx.fillStyle=layer.colour;fillHeart(ctx,layer.ring);
    }
    ctx.restore();
  }
  function countryFrames(){
    // The white plate arrives before the black lettering. It retracts
    // separately to expose white type over the map, then the right edge
    // crosses the word back towards the first letter at 21.90–22.07s.
    const offset=ms=>ms/timing.country;
    const cut=(l,r)=>`inset(0 ${100-r}% 0 ${l}%)`;
    // The leading edge starts at screen x=0. Move the plate from the
    // edge to x=118 before the first letter appears, then keep ink fixed.
    const title=[[0,0,0,-118],[1210,0,0,-118],[1233,0,2,-118],
      [1267,0,12,-118],[1300,0,25,-88],[1333,0,37,-14],[1367,8,56],
      [1400,14,72],[1433,14.5,82],[1467,12,88],[1500,8,92],[1533,5,95],
      [1567,3,97],[1600,1,99],[1667,0,100],[2533,0,100],[2667,-100,100],
      [2933,-100,100],[2967,-100,81],[3000,-100,56],[3033,-100,33],
      [3067,-100,12],[3100,-100,0]]
      .map(([ms,l,r,dx=0])=>({offset:offset(ms),clipPath:cut(l,r),transform:`translate3d(${dx/19.2}cqw,0,0)`}));
    for(const [ms,l,r] of [[0,0,100],[2533,0,100],[2567,.7,99.3],[2600,3,97],
      [2633,6,94],[2667,8,88],[2700,7,75],[2733,0,54],[2767,0,27],[2800,0,0],[3100,0,0]]){
      title.push({offset:offset(ms),backgroundImage:'linear-gradient(white,white)',backgroundRepeat:'no-repeat',
        backgroundPosition:`${l/(100-r+l||1)*100}% 0`,backgroundSize:`${r-l}% 100%`});
    }
    // With the last black letter gone, the face carries the white tail
    // past the left edge while the white country name stays registered.
    const face=[[0,0,0],[1433,0,0],[1467,0,19],[1500,0,30],[1533,0,49],
      [1567,0,68],[1600,0,85],[1633,0,100],[2633,0,100],[2667,20,88],
      [2700,42,75],[2725,54,54],[2729,54,54],[2733,0,54],[2767,0,39,-82],
      [2800,0,30,-178],[2833,0,22,-232],[2867,0,0,-250],[3100,0,0,-250]]
      .map(([ms,l,r,dx=0])=>({offset:offset(ms),clipPath:cut(l,r),transform:`translate3d(${dx/19.2}cqw,0,0)`,
        color:ms<2729?'#080808':'white',backgroundColor:ms<2729?'transparent':'white'}));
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
  // Native 24.26–25.36. Each edge has its own clock. The incoming jury
  // picture is uncovered by the blue trailing edge. Hosts use a plain wipe.
  function mediaFrames(){
    const shift=x=>({transform:`translate3d(${x/5.04}%,0,0)`});
    const exit=[0,18,56,106,168,238,306,366,414,450,476,492,501,504];
    return {
      yellow:[0,32,102,198,300,386,444,480,498,504].map(x=>shift(x-504)),
      blue:[0,3,83,172,257,333,397,449,489,504].map(x=>shift(x-504)),
      clear:exit.map(shift),
      hosts:[0,3,8,16,26,41,60,86,120,166,230,328,483,646,734,778,801,812,816]
        .map(x=>({clipPath:`inset(0 ${100-x/8.16}% 0 0)`}))
    };
  }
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
    return sheets.map((colour,i)=>({colour,delay:i*2000/30,duration:11000/30}));
  }
  function entryFrames(){
    return sheetFrames([0,7,15,25,39,56,81,121,307,491,531,558]);
  }
  // The small flags unfurl from the top left. Preserve the downward
  // sweep instead of stretching the contour when the first pixels appear.
  function flagFrames(){
    return [[0,0,0,0,0],[10,0,0,0,0],[23,12,0,0,0],[38,28,12,0,0],
      [54,48,34,13,0],[72,66,56,40,18],[90,86,79,66,50],[106,104,100,94,78],[120,118,115,108,100]]
      .map(([a,b,c,d,e])=>({opacity:1,clipPath:`polygon(0 0,${a}% 0,${b}% 25%,${c}% 50%,${d}% 75%,${e}% 100%,0 100%)`}));
  }
  function wrapFrames(track,from,to){
    const down=to>from,curve=rankFrames(track,0,1,false);
    // Jury and overview rows have different pitches in the Malmö concept.
    const step=Number(curve.at(-1).transform.match(/, ([^%]+)/)[1]);
    const outBase=track.transformAt(from).match(/-?[\d.]+/g).map(Number),inBase=track.transformAt(to).match(/-?[\d.]+/g).map(Number);
    const outgoing=curve.map(f=>{const y=Number(f.transform.match(/, ([^%]+)/)[1])*(down?1:-1);return {offset:f.offset,easing:f.easing||'linear',transform:`translate(${outBase[0]}%, ${outBase[1]+y}%)`,clipPath:`inset(${down?0:-y}% 0 ${down?y:0}% 0)`};});
    const incoming=curve.map(f=>{const y=Number(f.transform.match(/, ([^%]+)/)[1])*(down?1:-1),remain=y-(down?step:-step);return {offset:f.offset,easing:f.easing||'linear',transform:`translate(${inBase[0]}%, ${inBase[1]+remain}%)`,clipPath:`inset(${down?-remain:0}% 0 ${down?0:remain}% 0)`};});
    return {outgoing,incoming};
  }
  return Object.freeze({timing,heart,entrance,colourFront,flight,flightInk,flightSamples,transferFrames,transferSamples,rankFrames,ribbonLayers,ribbonFrames,countryFrames,countryLayers,countryLayerFrames,paintCountry,countryGrowth,countryClearScale,flagFrames,totalFrames,listDelay,splitFrames,mediaFrames,boardEntry,entryLayers,entryFrames,wrapFrames});
});
