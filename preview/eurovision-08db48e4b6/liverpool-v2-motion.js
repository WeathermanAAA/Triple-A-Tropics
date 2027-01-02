(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./liverpool-v2-country.js'));else root.ESCLiverpoolV2=factory(root.ESCLiverpoolV2Country);
})(typeof globalThis!=='undefined'?globalThis:this,function(contours){
  'use strict';
  // Erwin Rietveld, aohd5OugvYM, 1920×1080/30fps. List 21.65–23.65;
  // list-to-board 30.15–31.8; reaction 41.0–41.5; twelve 41.6–43.5.
  const timing=Object.freeze({intro:26000/30,readLead:750,list:1450,stagger:2000/30,read:350,map:2700,board:1000,boardStagger:2000/30,boardIn:900,boardDelay:11500/30,entryStagger:1000/30,hostOut:500,boardLead:550,settleDelay:116500/30,settleColumn:400,settle:1000,
    reaction:600,flight:1300,washStart:400,wash:23000/30,totalOut:23000/30,totalWait:100,number:5000/30,move:13000/30,rankLead:2000/30,recipientLag:100,awardHold:1000,hold:760,retire:320,country:3100,swap:1900,
    ease:'cubic-bezier(.4,0,.2,1)',rankEase:'cubic-bezier(.42,0,.58,1)'});
  // Source Sans 3 Bold uppercase advances with cv01's barred I, in
  // 1000 units per em. Reserve the points lane even on idle rows. No
  // layout reads or late font measurements in the middle of a wipe.
  const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZ .-'";
  const widths=[573,605,582,635,548,524,638,674,396,509,614,518,762,665,684,596,684,613,556,556,665,556,813,567,525,541,200,300,332,300];
  function advance(name){
    const letters=String(name).toUpperCase().normalize('NFD').replace(/\p{M}/gu,'');
    let units=0;
    for(const letter of letters)units+=widths[alphabet.indexOf(letter)]??850;
    return Math.max(1,units/1000);
  }
  // The public award rides over the rank block, keeping the full name
  // lane open between the leading block and the running score (f370).
  function labelFit(name,overview=false){return Math.min(1,(overview?318:316)/(36*advance(name)));}
  function titleSize(name){return Math.min(7.5,72/advance(name));}
  const cityGap=59;
  function locationSize(city,markerX){
    const space=Math.min(.26*1920,1870-markerX-cityGap);
    return Math.min(3.8,Math.max(1,space-4)/(19.2*advance(city)));
  }
  // Leaning core traced from the native 20.2s frame, in a144×192 viewBox.
  const heart='M74 18C54-8 27-5 12 28C-9 66-2 117 19 155C28 172 38 184 49 192C94 165 127 125 140 83C151 46 143 16 121 7C106 0 87 6 74 18Z';
  function entrance(){
    // Carry the same 25px curved leading edge as the jury sheets across
    // the public row. Clear both lower corners before the score rolls.
    return [0,558].map(front=>({
      opacity:1,clipPath:'polygon(0 0,'+[0,2,6,10,14,20,25].map((dx,i)=>
        ((front-dx)/5.3)+'% '+(i*100/6)+'%').join(',')+',0 100%)'
    }));
  }
  function colourFront(lag=0){return [{offset:0,transform:'translate3d(-120%,0,0) skewX(-18deg)'},{offset:lag,transform:'translate3d(-120%,0,0) skewX(-18deg)'},{offset:1,transform:'translate3d(140%,0,0) skewX(-18deg)'}];}
  // Native frame measurements (41.61–42.91). X and Y are independent:
  // the tile swells at the dock, accelerates right, then turns upward and
  // decelerates into the points column. Interpolation remains continuous.
  const flightSamples=Object.freeze([
    [0,446,941,116,86],[33.333,446.5,940.5,123,96],[66.667,449,938.5,134,106],
    [100,452,936,144,116],[133.333,458,928,156,124],[166.667,468,919,164,128],
    [200,483,908,170,132],[233.333,506,894,172,134],[266.667,539,877,170,134],
    [300,589.5,851,169,134],[333.333,664,815,168,130],
    [366.667,761,751,166,130],[400,847,668,166,128],
    [433.333,904,589,164,126],[466.667,938,526,160,124],
    [500,960.5,475,159,122],[533.333,976,432,156,120],
    [600,996,366,152,116],[666.667,1008,318,144,112],
    [733.333,1016,281,138,106],[800,1021.5,252,131,100],
    [866.667,1025,229.5,126,94],[933.333,1027,212,120,88],
    [1000,1030,200,116,86],[1033.333,1031,193.5,115,85],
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
    let i=0;
    return times.map(ms=>{
      while(i<samples.length-2&&ms>samples[i+1][0])i++;
      const a=samples[i],b=samples[i+1],h=b[0]-a[0],t=(ms-a[0])/h,t2=t*t,t3=t2*t;
      const v=slopes.map((m,j)=>(2*t3-3*t2+1)*a[j+1]+(t3-2*t2+t)*h*m[i]+(-2*t3+3*t2)*b[j+1]+(t3-t2)*h*m[i+1]);
      return {offset:ms/duration,...paint(v)};
    });
  }
  // Follow coast features back from the Hamburg pin in f706. The camera
  // holds under the opening, crosses its destination, then moves north.
  // Offsets are in the 1920 x 1080 frame. Move the pin with the land.
  const mapPath=smoothSamples([
    [626,1275,621,.4265,-2.06],[642,1275,621,.4265,-2.06],
    [650,1273,619,.4272,-2.03],[656,1274,615,.4334,-1.97],
    [662,1291,613,.4573,-1.83],[666,1367,621,.5407,-1.53],
    [668,1410,627,.5848,-1.45],[670,1503,634,.6911,-1.23],
    [672,1538,629,.7416,-1.12],[674,1576,597,.8313,-.87],
    [676,1581,548,.8992,-.62],[678,1577,524,.9242,-.52],
    [682,1552,462,.9694,-.3],[686,1514,406,.990,-.14],
    [690,1494,382,.9953,-.07],[694,1483,367,.9978,-.04],
    [700,1474,357,.9998,0],[706,1472,354,1,0],[707,1472,354,1,0]
  ].map(([frame,...pose])=>[(frame-626)*1000/30,...pose]),timing.map,
    ([x,y,zoom,angle])=>({x,y,zoom,angle})).filter((_,i)=>i%4===0 && (!i||i>=16*4));
  function mapFrames(camera,portrait=false){
    const [mx,my]=camera.initialMarker;
    return mapPath.map(({offset,x,y,zoom,angle:roll})=>{
      // A tall camera extends beyond the tilted sheet. Keep north up there.
      const angle=portrait?0:roll+camera.bearing;
      const scale=zoom*camera.planeEnd.scale;
      const rad=angle*Math.PI/180,a=scale*Math.cos(rad),b=scale*Math.sin(rad);
      const dx=x+(camera.marker[0]-1472)*zoom-mx*a+my*b;
      const dy=y+(camera.marker[1]-354)*zoom-mx*b-my*a;
      return {offset,transform:'translate3d('+dx/19.2+'cqw,'+dy/19.2+'cqw,0) rotate('+angle+'deg) scale('+scale+')'};
    });
  }
  function flightScale(size,start,nativeStart,nativeEnd,weight){
    // Carry the measured swell relative to the dock, changing to the
    // permanent tile's units as the ink resolves. Extrapolating the gap
    // between DOM sizes also amplified subpixel rounding at the crest.
    return size/nativeEnd*(1+weight*(start*nativeEnd/nativeStart-1));
  }
  // Only the dock and landing differ between ballots. Build the 120 Hz
  // carrier and independent ink envelopes once, before the first reveal.
  const carrier=smoothSamples(flightSamples,timing.flight,([x,y,w,h])=>({run:(1032-x)/586,rise:(y-178)/763,w,h}));
  const inkHeights=smoothSamples([[0,49],[800,49],[866.667,48],[933.333,46],[1000,41],[1066.667,37],[1133.333,34],[1300,34]],timing.flight,([height])=>({height}));
  function flight(dx,dy,sx,sy){
    // France receives the twelve high in the left bank. Stretching its X
    // trace unchanged to the far bank made the plate race horizontally
    // and almost stop while shrinking. For flatter routes carry more of
    // the tracked rise into the run, retaining both measured endpoints.
    const flat=dx?Math.max(0,1-Math.abs(dy/dx)*586/763):0;
    return carrier.map(({offset,run,rise,w,h},i)=>{
      const across=run+.63*flat*(rise-run);
      const weight=(inkHeights[i].height-34)/15;
      const x=flightScale(w,sx,116,78,weight),y=flightScale(h,sy,86,64,weight);
      return {offset,transform:`translate3d(${+(dx*across).toFixed(5)}px,${+(dy*rise).toFixed(5)}px,0) scale(${+x.toFixed(6)},${+y.toFixed(6)})`};
    });
  }
  function flightInk(sx,sy,plate=flight(0,0,sx,sy)){
    // The source's pink plate grows around the numeral. Its white ink stays
    // about 49px tall through the turn, then contracts to 34px near the row.
    let i=0;
    return plate.map(frame=>{
      const offset=frame.offset;
      while(i<inkHeights.length-2&&inkHeights[i+1].offset<offset)i++;
      const a=inkHeights[i],b=inkHeights[i+1],t=(offset-a.offset)/(b.offset-a.offset);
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
  function transferFrames(base,dx,dy,unit='px',easing=transferEase){return [
    {offset:0,transform:`${base} translate3d(${dx}${unit},${dy}${unit},0)`,easing},
    {offset:1,transform:`${base} translate3d(0${unit},0${unit},0)`}
  ];}
  // The film shows a mid-contest board. On the first ballot the nine
  // recipients fill consecutive slots on the left instead. Let the upper
  // five lift clear before the lower four travel across. Keep each theme's
  // original launch stagger and landing time, including the folding faces.
  function listTransfer(base,origin,end,groupIndex=-1,fold=false,perBank=5){
    const dx=100*(origin.left-end.left)/(end.width||1);
    const dy=100*(origin.top-end.top)/(end.height||1);
    const pose=(x,y)=>({transform:base+' translate3d('+(dx*x)+'%,'+(dy*y)+'%,0)'});
    if(groupIndex<0)return transferFrames(base,dx,dy,'%',fold?'cubic-bezier(.5573,0,.44317,1)':transferEase);
    const remain=(t,from,to)=>{
      const p=Math.min(1,Math.max(0,(t-from)/(to-from)));
      return 1-p*p*(3-2*p);
    };
    return Array.from({length:61},(_,i)=>{
      const t=i/60;
      if(groupIndex<perBank){
        const y=remain(t,0,.75);
        return pose(y,y);
      }
      // A six-row bank has one more plate to clear at the inside
      // corner. Lift the second group just before it turns across.
      return perBank===6 ? pose(remain(t,.56,1),remain(t,.49,1))
        : pose(remain(t,.44,1),remain(t,.27,1));
    });
  }
  // A one-rank exchange takes the same time anywhere in a climb. Spread
  // the spare travel time along the route, including both halves of a wrap.
  // A simultaneous resort after the lower awards has no single recipient.
  function displacement(frames,from,to,start,end,step,duration){
    const span=Math.abs(end-start),dir=Math.sign(end-start),distance=(from-start)*dir;
    if(!Number.isFinite(start)||span<=1||to-from!==-dir||distance<1||distance>span||duration<=step)return frames;
    const first=(distance-1)/(span-1)*(1-step/duration);
    const last=distance===span?1:first+step/duration;
    const [a,b]=frames;
    return [...(first>0?[a]:[]),{...a,offset:first},{...b,offset:last},...(last<1?[b]:[])];
  }
  function rankFrames(track,from,to,mobile){return [
    {offset:0,transform:track.transformAt(from,mobile),opacity:1,easing:rankEase},
    {offset:1,transform:track.transformAt(to,mobile),opacity:1}
  ];}
  // Static curved apertures ride GPU transforms. Successive sheets cover one
  // another under the live country lettering; no canvas/raster score copies.
  function ribbonLayers(){
    return ['var(--v2-yellow)','var(--v2-pink)','var(--v2-navy)','var(--v2-blue)','var(--v2-pink)'].map((colour,i)=>({
      colour,delay:[0,2,4,6,11][i]*1000/30,duration:400
    }));
  }
  // Monotone cubic slopes through the measured 30 Hz positions. Web
  // Animations evaluates between samples at the display refresh rate. No
  // explicit offsets here as the two blue window passes share one end pose.
  function tracedFrames(positions,pose){
    const speed=tangents(positions.map((x,i)=>[i,x]),1);
    return positions.map((x,i)=>{
      const frame=pose(x,i),span=positions[i+1]-x;
      if(span)frame.easing=`cubic-bezier(.33333333,${speed[i]/(3*span)},.66666667,${1-speed[i+1]/(3*span)})`;
      return frame;
    });
  }
  // Edge positions at the top of a 530px name plate. The curved bottom
  // trails by 25px. Carry it completely off the plate before clearing.
  function sheetFrames(positions){
    return tracedFrames(positions,(x,i)=>({
      offset:i/(positions.length-1),transform:`translate3d(${+((x/636-1)*100).toFixed(5)}%,0,0)`
    }));
  }
  const leftSweep=[0,5,11,19,29,42,60,85,125,309,495,535,558];
  const listSweep=[0,7,15,25,39,56,81,121,307,491,531,558];
  function ribbonFrames(){return sheetFrames(leftSweep);}
  // Frames 1289–1294. The new total rises into a narrow horizontal
  // opening. The displaced row starts to move while the ink resolves.
  function totalFrames(){
    return tracedFrames([0,3,12,18,22,24],(height,i)=>{
      const dy=[12,10,6,4,2,0][i],edge=height===24?0:32-height/2;
      return {opacity:1,clipPath:`inset(${(edge-dy)/.64}% 0 ${(edge+dy)/.64}%)`,transform:`translate3d(0,${dy/.64}%,0)`};
    });
  }
  // Individually traced silhouettes, not differently stretched copies of a
  // symmetrical heart. Edge-reaching ribbons enter behind the small heart.
  // Keep native contours at the covered handoff, then accelerate the camera
  // through the core with continuous velocity (21.1–21.45 in the source).
  // Reconnect the partially occluded outer lobes on f605. Their centres
  // and tips lean independently as they recede behind the central pulse.
  // As the outside bands come forward, each exposes a different cleft.
  // Normalise the exposed crowns on f633–636 into the layer's own box.
  function crown(x,y,w,h,top){
    return [...top,[145,41],[141,82],[129,114],[106,147],[79,173],
      [52,192],[52,192],[34,171],[20,150],[6,114],[-2,73],[1,47]]
      .map(([u,v])=>[x+u*w/144,y+v*h/192]);
  }
  const outerHearts={
    outerRed:crown(796,359,434,459,[[10,24],[26,11],[46,9],[65,24],[65,24],
      [84,6],[105,-4],[123,-2],[140,12]]),
    outerWhite:crown(788,338,420,452,[[10,23],[21,10],[38,4],[52,10],
      [62,21],[62,21],[81,4],[102,-7],[118,-7],[134,0],[142,16]]),
    outerGold:crown(716,280,476,596,[[10,27],[21,16],[35,12],[49,17],
      [59,27],[59,27],[78,10],[97,-1],[114,-2],[130,4],[142,18]]),
    // The black shell peeks out on the left at y322, then runs behind
    // the gold lobe. Its right shoulder reaches higher. A scaled copy
    // of the small centre leaves an extra crest above the left shoulder.
    black:[[896,333],[896,333],[869,301],[817,297],[774,309],[746,322],[710,364],[696,396],[684,456],[684,503],[696,575],[718,647],[751,717],[792,791],[855,863],[855,863],[900,837],[1000,761],[1084,670],[1123,611],[1160,530],[1176,467],[1179,385],[1163,323],[1149,300],[1114,263],[1095,256],[1046,250],[1019,256],[996,264],[938,296]],
    white:[[914,331],[892,304],[866,285],[830,280],[797,292],[761,323],[736,365],[717,416],[707,477],[710,533],[726,596],[747,644],[778,696],[815,745],[851,790],[851,790],[906,758],[966,714],[1028,651],[1075,584],[1103,513],[1117,446],[1114,389],[1097,337],[1060,303],[1019,290],[975,295],[935,314]],
    gold:[[912,325],[876,290],[840,276],[800,281],[770,300],[730,350],[701,414],[689,484],[697,564],[717,633],[754,703],[792,756],[848,828],[848,828],[917,782],[980,735],[1050,656],[1097,579],[1126,499],[1135,420],[1124,357],[1090,312],[1046,290],[1008,288],[966,294],[932,309]],
    red:[[909,322],[861,282],[822,274],[781,285],[743,320],[715,386],[700,460],[705,550],[724,638],[757,714],[804,797],[850,849],[850,849],[920,804],[990,749],[1051,681],[1102,610],[1134,543],[1159,459],[1163,390],[1148,329],[1123,286],[1084,261],[1049,253],[1010,257],[961,280]]
  };
  function countryLayers(colours){
    const palette=[...colours,'#fff'];
    // Full silhouettes in back-to-front order. The innermost five have
    // closed outlines in the source trace. Use the outer ring only so
    // independent motion never opens a seam where two colours meet.
    const layers=[
      [1,796,359,434,459,472,'red','outerRed'],[3,788,338,420,452,448,'white','outerWhite'],
      [0,716,280,476,596,424,'gold','outerGold'],[2,684,249,496,615,400,'black','black'],
      [1,703,257,456,592,368,2025,'red'],[0,692,277,440,550,321,2120,'gold'],
      [3,710,283,407,507,287,2145,'white'],[2,717,315,345,458,240,2151,19],
      [0,724,349,289,384,202,2168,22],[3,728,370,252,334,160,2173,23],
      [1,732,391,215,285,117,'edge',25],[0,759,435,144,191,67,'core',26]
    ].map(([index,x,y,w,h,delay,exit,outline],i)=>({
      colour:palette[index],x:x+w/2,y:y+h/2,w,h,delay,scale:w/144,
      peak:(20-i)*1000/30,
      ring:contours[outline]?.rings[0]||outerHearts[outline],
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
  const pulse=smoothSamples([0,14,35,59,86,106,117,120,114,90,79,75,73,73,73,80,96,110,118,121]
    .map((width,i)=>[i*1000/30,width]),19000/30,([width])=>({width}));
  function pulseWidth(ms){
    const t=Math.max(0,Math.min(pulse.length-1,ms*120/1000)),i=Math.floor(t);
    return pulse[i].width+(pulse[Math.min(i+1,pulse.length-1)].width-pulse[i].width)*(t-i);
  }
  // On the rebound the two back layers lead the rest by about three
  // frames. At f595 the white rim is still 80px beyond the next shell.
  const rebound={
    red:edgeProfile([276,274,282,326,366,386,395,403,410,414,418,423,428,432,436]),
    white:edgeProfile([258,262,301,347,368,379,385,390,394,398,403,407,412,416,422])
  };
  function countryLayerFrames(scale,delay=0){return [
    {offset:0,transform:'scale(.001)',opacity:0},
    {offset:delay/timing.country,transform:'scale(.001)',opacity:0},
    {offset:1050/timing.country,transform:'scale(1)',opacity:1},
    {offset:1,transform:'scale(1)',opacity:1}
  ];}
  // Distance from the edge to the rounded tip at each frame, Germany
  // f587–604. The crest speeds up through the middle of the shot. At
  // the two ends the centreline extends 200px off screen, radius 152.5.
  function tip(first,...values){
    const curve=edgeProfile(values.map(y=>(y+47.5)/1480));
    return ms=>curve((ms*.03-(first-569))/(values.length-1));
  }
  function linearTip(start,end){return ms=>Math.min(1,(ms-start)/(end-start));}
  // The round tips spread out sideways before the two banks settle.
  // Horizontal corrections in source pixels, one sample per 30 Hz frame.
  function spread(first,...xs){
    const curve=edgeProfile(xs);
    return ms=>curve((ms*.03-(first-569))/(xs.length-1));
  }
  // X control coordinates for round-ended strokes. Y runs from -200
  // to 1280, reversed on the right. Followed by a tip path, horizontal
  // lead-in, thickness, relative speed and an optional bend at the tip.
  // Centre lines fitted to the visible coloured edges every 135px
  // down f605. Shift each family at its own rate during the title hold.
  const leftStrokes=[
    [1,-50,-80,-200,-520,linearTip(1110,1360),0,470,.3],
    [1,405,-225,-508,-470,linearTip(1028,1200),0,305,1.1],
    [3,474,-245,-536,-464,linearTip(1090,1210),0,305,1.3],
    [1,597,-131,-413,-341,linearTip(963,1160),spread(597,-65,-53,-44,-30,-15,0),305,1.35],
    [0,938,15,-193,-90,tip(597,-47.5,145,327,490,650,830,1030,1240,1432.5),spread(597,-140,-140,-118,-70,-38,-18,0),305,1.28],
    [2,819,367,21,103,linearTip(788,1060),spread(594,-91,-102,-103,-94,-75,-52,-34,-12,0),305,.84],
    [3,843,443,124,397,tip(589,-47.5,38,180,285,407,559,714,888,1060,1250,1432.5),spread(590,-62,-57,-55,-51,-44,-36,-31,-25,-20,-15,-10,-6,0),305,.85,0,0,spread(590,0,2,-6,-16,-18,-20,-28,-20,-10,-4,0)],
    [2,928,397,227,562,tip(591,-47.5,100,268,452,644,820,976,1140,1294,1432.5),-56],
    [1,949,536,331,686,tip(587,-47.5,80,184,316,476,652,832,1000,1160,1300,1432.5),spread(587,-91,-85,-79,-77,-68,-60,-53,-54,-55,-53,-49,-41,-32,-11,0),305,.83,0,spread(589,0,20,42,56,68,70,55,40,36,48,50,24,0),spread(589,0,3,15,25,28,37,38,50,52,39,12,0)],
  ];
  const insideStrokes=[
    [0,923,739,391,1141,tip(593,-47.5,80,221,380,564,736,888,1004,1150,1296,1432.5),spread(593,-99,-80,-65,-53,-50,-46,-39,-26,-12,-4,0),305,.92,0,spread(593,101,104,102,100,94,80,68,44,19,0),spread(593,0,0,-21,-49,-67,-51,-34,0)],
    [1,1070,799,521,1421,tip(594,-47.5,126,290,490,677,844,1026,1220,1432.5),spread(594,-17,-32,-30,-12,8,10,6,0),305,1,0,spread(594,135,142,116,74,45,14,0)],[1,1176,922,694,1350,tip(595,-47.5,164,365,535,753,942,1150,1314,1432.5)]
  ];
  const rightStrokes=[
    [1,2280,2160,2180,1920,linearTip(1110,1360),0,430,.4],
    [2,1990,2050,1990,1550,linearTip(912,1095),0,380],
    [1,1730,1995,1725,1162,linearTip(915,1120),0,305,1.15],
    [0,1850,1889,2043,374,tip(592,-47.5,98,220,370,510,654,786,904,1052,1198,1330,1432.5),spread(592,66,67,70,69,58,44,30,20,12,5,0),305,1.27],
    [3,1680,1900,1592,500,tip(591,-47.5,140,302,449,594,746,892,1016,1168,1308,1432.5),spread(591,89,100,110,91,67,49,40,29,16,8,0),305,1,0,0,spread(591,0,6,35,27,21,17,11,7,3,0)],
    [2,1569,1717,1469,485,linearTip(689,1008),0,305,1,145],
    [1,1272,1478,1432,540,linearTip(649,993),0,305,1,124],
    [0,1134,1277,1209,480,linearTip(869,1160)],
    [2,1120,1324,1172,289,linearTip(598,953),spread(590,-21,-38,-42,-31,-12,14,19,8,0),305,1,341]
  ];
  // The two banks begin still. The upper right edge goes from x1352
  // at f612 to x1240 at f631. The opposite bank opens out at the foot.
  const bankTurn=spread(590,-24,0,24,31,39,45,48,46,36,21,11,0);
  const bankDrift=edgeProfile([0,0,0,4,4,8,8,12,16,20,24,28,36,40,48,60,68,80,96,112,136,164,194,220,240]);
  function drawBands(ctx,palette,ms,strokes,direction,shift){
    ctx.lineCap='round';
    const slide=1-countryGrowth((ms-706)*3.18),bend=1-countryGrowth((ms-648)*3.4);
    const fan=direction===1?Math.max(0,shift)*.35:0;
    for(const [index,a,b,c,d,advance,leadIn=0,width=305,rate=1,hook=0,taper,turn] of strokes){
      const p=advance(ms),q=1-p;
      if(p<=0)continue;
      // Subdivide the actual curve at the leading end, preserving its
      // tangent. A masked, already-complete field gives sliced-off tips.
      const x0=direction===1?a-fan*.75:d+hook*bend,x1=direction===1?b-fan*.42:c;
      const x2=direction===1?c-fan*.08:b,x3=direction===1?d+fan*.25:a;
      const y=direction===1?-200:1280,h=direction*1480*p;
      const lead=x0*q+x1*p,mid=lead*q+(x1*q+x2*p)*p;
      const tip=mid*q+(x1*q*q+2*x2*p*q+x3*p*p)*p;
      // On entry the red and yellow bands present their narrow edge.
      // Keep the nose on its sampled path as the body turns face on.
      const trim=taper?taper(ms):0;
      const dx=shift*rate+(typeof leadIn==='function'?leadIn(ms):leadIn*slide);
      ctx.beginPath();ctx.moveTo(x0+dx,y);
      ctx.bezierCurveTo(lead+dx,y+h/3,mid+dx,y+h*2/3,tip+dx+(turn?turn(ms):0),y+h+direction*trim/2);
      ctx.strokeStyle=palette[index];ctx.lineWidth=width-trim;ctx.stroke();
    }
  }
  // Source 21.00–21.50s. Widths in the native 1920px frame, from the
  // transparent hole to the outermost band. Colour names identify traces
  // in the Germany reference only. Painting uses the active jury palette.
  const clearSamples=smoothSamples([
    [0,0,152.64,227.9,525.76,504.56,445.2,460.04],[2000,0,152.64,227.9,525.76,504.56,445.2,460.04],
    [2067,0,153,228,478,485,443,478],[2100,0,153,228,440,458,500,706],
    [2133,0,153,228,421,498,664,1054],[2167,0,209,228,492,763,1068,1478],
    [2200,0,365,398,786,1168,1490,1914],[2233,0,550,554,1182,1610,1910,2260],
    [2267,327,772,629,1632,1980,2260,2590],[2300,559,1014,640,1980,2300,2650,2920],
    [2333,884,1274,640,2300,2660,2920,3230],[2367,1250,1540,640,2630,2910,3290,3560],
    [2400,1620,1770,640,2880,3200,3550,3840],[2433,1970,1970,640,3090,3410,3790,4030],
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
  // During the punch-in the far rings have different vanishing points.
  // Fit their centres to the exposed rims, f629–639, instead of pinning
  // every layer to the small heart. The outer pair lead by two frames.
  function centres(xs,ys){return {x:edgeProfile(xs),y:edgeProfile(ys)};}
  const zoom={
    red:centres([1013,1013,1013,1010,998,965,931,904,875,845,830],
                [588.5,588.5,596,624,668,709,774,858,891,912,934]),
    white:centres([998,998,998,995,986,963,928,893,864,840,830],
                  [564,564,570,585,633,678,723,796,850,876,895]),
    gold:centres([954,954,954,951,944,921,893,861,838,830,830],
                 [578,578,578,575,578,620,680,764,818,847,863]),
    black:centres([932,932,932,925,921,916,898,872,844,830,830],
                  [556.5,556.5,556.5,555,551,565,607,676,754,796,818]),
    edge:centres([839.5,839.5,839.5,839.5,840,844,948,945,842,830,830],
                 [533.5,533.5,533.5,533.5,534,542,585,645,610,610,610])
  };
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
      // Retain the hard notch and tip. Even a few pixels of rounding
      // here become a conspicuous flat spot on the full-screen aperture.
      const ux=px-x,uy=py-y,vx=ex-x,vy=ey-y;
      if(ux*vx+uy*vy>-.45*Math.hypot(ux,uy)*Math.hypot(vx,vy)){
        ctx.lineTo(x,y);ctx.lineTo(ex,ey);
      }else ctx.bezierCurveTo(px+(x-px)*2/3,py+(y-py)*2/3,ex+(x-ex)*2/3,ey+(y-ey)*2/3,ex,ey);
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
  const countryPaints=new WeakMap();
  function paintCountry(ctx,width,height,layers,ms){
    const sx=width/1920,sy=height/1080,{palette}=layers;
    let last=countryPaints.get(ctx);
    if(!last||last.layers!==layers||last.width!==width||last.height!==height){
      last={layers,width,height,ms:-1};
      countryPaints.set(ctx,last);
    }
    const prev=last.ms;
    if(ms===prev)return;
    last.ms=ms;
    ctx.setTransform(1,0,0,1,0,0);
    if(ms<67||ms>=2500){
      if(prev<0||(prev>=67&&prev<2500))ctx.clearRect(0,0,width,height);
      return;
    }
    const pose=clearPose(ms);
    ctx.save();ctx.setTransform(sx,0,0,sy,0,0);
    // The outer fans keep drifting during the title hold. Once they enter,
    // clear the entire frame so the moving edges never meet a stale crop.
    if(ms>=34000/30){
      // Wait for the last left tip to reach the edge on f603. An
      // earlier opaque backing flashes through the narrow opening.
      ctx.fillStyle=palette[2];ctx.fillRect(0,0,1920,1080);
    }else if(ms<=598&&prev>=0&&prev<=598)ctx.clearRect(540,140,820,850);
    else ctx.clearRect(0,0,1920,1080);
    if(ms>598&&ms<2333){
      // Keep the outside moving during the title hold. Opposing banks
      // glide past one another while the small central hearts breathe.
      const drift=-68+68*countryGrowth(ms,615)+bankDrift((ms*.03-43)/24);
      drawBands(ctx,palette,ms,leftStrokes,1,drift);
      // On f594–600 the leading gold tip passes behind the red bank.
      // Release the shared edge as it drops out below the title.
      if(ms>800){
        const lip=190*countryGrowth((ms-1010)*6);
        ctx.save();ctx.beginPath();ctx.moveTo(678-lip,0);
        ctx.bezierCurveTo(600-lip,180,549-lip,360,535-lip,540);
        ctx.bezierCurveTo(523-lip,720,559-lip,900,687-lip,1080);
        ctx.lineTo(1920,1080);ctx.lineTo(1920,0);ctx.closePath();ctx.clip();
        drawBands(ctx,palette,ms,insideStrokes,1,drift);
        ctx.restore();
      }
      // The right-hand fan narrows to a fine point at the lower edge.
      // Let the rounded tips clear it first, then bring the inner edge in.
      const taper=1-countryGrowth((ms-790)*3.4),edge=-drift-68*taper+bankTurn(ms);
      ctx.save();ctx.beginPath();ctx.moveTo(1049+edge,0);
      ctx.bezierCurveTo(1218+edge-144*taper,360,1069+edge-144*taper,720,735+edge,1080);
      ctx.lineTo(1920,1080);ctx.lineTo(1920,0);ctx.closePath();ctx.clip();
      drawBands(ctx,palette,ms,rightStrokes,-1,-drift);
      ctx.restore();
    }
    const settleX=countryGrowth(ms-150),hold=countryGrowth(ms-955);
    const driftX=9*countryGrowth((ms-495)*5)*countryGrowth((1190-ms)*3.5);
    const core=layers[layers.length-1];
    for(const layer of layers){
      const age=ms-layer.delay;if(age<=0)continue;
      const phase=ms-layer.peak,depth=(layer.peak-300)/(11000/30);
      const settle=Math.max(0,Math.min(1,(phase-400)/(800-layer.peak)));
      // The shells do not all have the same lead-in. Sample from zero at
      // each actual entrance instead of jumping to an already-wide heart.
      // Keep each crest and all subsequent pulse landmarks at source time.
      const pulseTime=phase<0 ? age/(layer.peak-layer.delay)*(7000/30) : phase+7000/30;
      let scale=pulseWidth(pulseTime)/144+23/144*settle+.06*hold;
      const lead=rebound[layer.exit];
      if(lead&&ms>680&&ms<1250){
        const weight=countryGrowth((ms-680)*20)*countryGrowth((1250-ms)*21);
        scale+=(lead((ms*.03-22)/14)/layer.w-scale)*weight;
      }
      if(!scale)continue;
      let x=layer.x+19*(1-settleX)*(1-.6*depth)+driftX,y=layer.y-layer.h*Math.min(.103,Math.max(0,.13*(.83-scale)));
      if(ms>2000){
        if(layer.exit){
          const w=pose[layer.exit],centre=zoom[layer.exit];
          scale=w/layer.w;
          if(centre){
            const t=(ms-2000)*.003;
            x=centre.x(t);y=centre.y(t);
          }else{
            x+=(830-x)*countryGrowth((ms-2100)*5.7);
            y+=(530+w/8-y)*countryGrowth((ms-2070)*8);
          }
        }else{
          const close=countryGrowth((ms-layer.closeAt)*12);
          if(close===1)continue;
          scale*=1-close;x+=(830-x)*close;
        }
      }
      // The last white and dark rims pass between the red edge and the
      // aperture on f635. Grow them from *behind* the moving core, then
      // let it overtake them before the transparent window opens.
      if(layer===core&&Math.abs(ms-2200)<1000/30){
        const crest=countryGrowth(1050-31.5*Math.abs(ms-2200));
        for(const index of [3,2]){
          const size=scale*(.7+.3*crest),dx=(index===3?62:42)*crest;
          ctx.setTransform(sx*size,0,0,sy*size,(x+dx-layer.x*size)*sx,(y-6*crest-layer.y*size)*sy);
          ctx.fillStyle=palette[index];fillHeart(ctx,layer.ring);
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
    if(pose.hole){
      // Open the map with one cached contour after all of the ribbons
      // instead of clipping every individual stroke to a giant moving path.
      const scale=pose.hole/144;
      ctx.setTransform(sx*scale,0,0,sy*scale,(830-core.x*scale)*sx,(530+pose.hole/8-core.y*scale)*sy);
      ctx.globalCompositeOperation='destination-out';
      ctx.fillStyle='#000';
      fillHeart(ctx,core.ring);
    }
    ctx.restore();
  }
  function countryFrames(){
    // Germany, f569–662. The 746px white plate travels independently
    // beneath two registered passes of type. Its left edge reaches the
    // screen edge even on a short delegation name.
    const offset=f=>(f-569)/93;
    const percent=x=>+(x/7.46).toFixed(5);
    // Each edge changes speed independently. Preserve the sampled
    // coordinates at 30 Hz while easing the subframes and the reversals.
    // Do not allocate hundreds of duplicate poses during the long hold.
    function masks(samples,frame){
      const keys=smoothSamples(samples.map(([f,...xy])=>[(f-569)*1000/30,...xy]),
        timing.country,xy=>({xy}));
      return keys.flatMap(({offset,xy},i)=>{
        if(i&&i+1<keys.length&&xy.every((x,k)=>
          Math.abs(x-keys[i-1].xy[k])<1e-6&&Math.abs(x-keys[i+1].xy[k])<1e-6))return [];
        return [{offset,...frame(...xy)}];
      });
    }
    const plate=masks([
      [569,0,0],[605,0,0],[606,0,18],[607,0,92],[608,30,215],[609,104,376],
      [610,181,537],[611,222,656],[612,227,732],[613,207,775],[614,180,800],
      [615,158,824],[616,140,840],[617,128,854],[618,122,860],[619,118,864],
      [645,118,864],[646,123,859],[647,138,844],[648,162,820],[649,181,772],
      [650,170,676],[651,116,520],[652,35,325],[653,-52,159],[654,-127,50],
      [655,-180,-180],[662,-180,-180]
    ],(l,r)=>({
      transform:l<118?'translate3d('+((l-118)/19.2)+'cqw,0,0)':'translate3d('+percent(l-118)+'%,0,0)',
      clipPath:'inset(0 '+(100-percent(r-l))+'% 0 0)'
    }));
    const face=masks([[569,0,0],[612,0,0],[613,0,143],[614,0,227],[615,0,363],
      [616,0,508],[617,0,634],[618,0,746],[648,0,746],[649,148,746],
      [650,312,746],[651,480,746],[652,591,746],[653,746,746],[662,746,746]],
      (l,r)=>({clipPath:'inset(0 '+percent(746-r)+'% 0 '+percent(l)+'%)'}));
    // The black pass lifts from the left. The white pass stays still,
    // retracting from the right only once the map is fully exposed.
    const title=[[569,746],[647,746],[648,746],[657,746],[658,590],
      [659,414],[660,248],[661,105],[662,0]].map(([f,r])=>({
        offset:offset(f),color:f<648?'transparent':'white',
        clipPath:'inset(0 '+percent(746-r)+'% 0 -6.15cqw)'
      }));
    return {heart:countryLayerFrames(1,0),title,face,plate};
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
    // The two margins of the blue edge are also the two window masks.
    // Share the midpoint's timing to prevent seams between source ticks.
    const midpoint=edges.map((y,i)=>(y+edges[Math.max(0,i-1)])/2);
    const cadence=tracedFrames(midpoint,()=>({}));
    edges.forEach((y,i)=>{
      const trail=edges[Math.max(0,i-1)];
      upper.push({...cadence[i],clipPath:`inset(0 0 ${100-top(y)}% 0)`});
      lower.push({...cadence[i],clipPath:`inset(${Math.max(0,trail-610)/3.75}% 0 0)`});
      // Cover fractional clip pixels without changing the 25px resting
      // gap. The lip disappears with the blue edge on its final tick.
      const lip=Math.min(1,(trail-y)/2);
      blue.push({...cadence[i],clipPath:`inset(${top(y-lip)}% 0 ${100-top(trail+lip)}% 0)`});
    });
    return {upper,lower,blue};
  }
  // Native 24.26–25.36. Each edge has its own clock. The incoming jury
  // picture is uncovered by the blue trailing edge. Hosts use a plain wipe.
  function mediaFrames(){
    const shift=x=>({transform:`translate3d(${x/5.04}%,0,0)`});
    const exit=[0,18,56,106,168,238,306,366,414,450,476,492,501,504];
    return {
      yellow:tracedFrames([0,32,102,198,300,386,444,480,498,504],x=>shift(x-504)),
      blue:tracedFrames([0,3,83,172,257,333,397,449,489,504],x=>shift(x-504)),
      clear:tracedFrames(exit,shift),
      hosts:tracedFrames([0,3,8,16,26,41,60,86,120,166,230,328,483,646,734,778,801,812,816],
        x=>({clipPath:`inset(0 ${100-x/8.16}% 0 0)`}))
    };
  }
  function boardEntry(index,rowsPerColumn){
    // Switzerland starts moving on frame 900, 16.5 frames after the hosts
    // begin clearing. The left names roll in over five ticks, the right
    // over eleven. The last right flag completes on frame 963.
    const right=index>=rowsPerColumn;
    const row=Math.min(12,index%rowsPerColumn),reverse=Math.min(12,rowsPerColumn-1-row);
    const at=frame=>(frame-883.5)*1000/30;
    return {
      right,face:timing.boardDelay+reverse*timing.entryStagger+(right?700:0),
      name:at(right?925+row*11/12:919+row*5/12),nameDuration:20000/30,
      total:at(right?941+row*11/12:936+row/3),
      flag:at(right?944+row*11/12:940+row/4)
    };
  }
  // Frames 926–932, Georgia: a diagonal mask travels at a steady 22px
  // per tick. A full-width eased inset made short names pop into view.
  function boardNameFrames(){
    return [-8,101].map(x=>({opacity:1,clipPath:`polygon(0 0,${x}% 0,${x+8}% 100%,0 100%)`}));
  }
  // Unlike the left bank's repeated sweep, the right bank enters with a
  // broad blue stroke. Successive fronts get narrower. The last blue
  // sheet accelerates through the middle and eases out to the left.
  // Widths from the lower edge of Georgia's 530px plate (frames 929–946).
  const rightSweeps=[
    [0,306,393,447,486,513,533,548,558],
    [0,301,387,441,479,507,523,538,550,558],
    [0,293,379,433,471,501,519,535,548,558],
    [0,281,367,421,461,489,511,529,543,553,558],
    [0,7,17,33,57,95,267,439,476,499,515,527,540,551,558]
  ];
  const rightOffsets=[1,3,5,7,5];
  function boardFrames(right=false,layer=0){
    return right?sheetFrames(rightSweeps[layer]):ribbonFrames();
  }
  const boardColours=['#083af3','#faff0b','#e70083','#030059','#083af3'];
  function entryLayers(colours,right=false){
    // The compact list uses the voter's palette. Both board entrances
    // share the same pure colours, but differ in their overall opacity.
    const sheets=colours?[colours[1],'#fff',colours[0],colours[2],boardColours[4]]:boardColours;
    return sheets.map((colour,i)=>{
      const flipped=right&&!colours;
      return {colour,delay:(flipped?rightOffsets[i]:i*2)*1000/30,
        duration:(flipped?rightSweeps[i].length-1:colours?11:12)*1000/30};
    });
  }
  function entryFrames(){return sheetFrames(listSweep);}
  // A full board used 130 independently masked compositor layers just for
  // the five overlapping bands. Paint each 530 × 64 plate as one surface.
  // Text, flags, badges and totals stay in the native DOM above that plate.
  // Use the exact Hermite polynomial behind tracedFrames at any refresh rate.
  function edgeProfile(values){
    const m=tangents(values.map((value,i)=>[i,value]),1);
    return t=>{
      if(t<=0)return values[0];
      if(t>=1)return values[values.length-1];
      const time=t*(values.length-1),i=Math.floor(time),p=time-i;
      const span=values[i+1]-values[i];
      return values[i]+p*(m[i]+p*(3*span-2*m[i]-m[i+1]+p*(m[i]+m[i+1]-2*span)));
    };
  }
  const leftEdge=edgeProfile(leftSweep),listEdge=edgeProfile(listSweep),rightEdges=rightSweeps.map(edgeProfile);
  // Exact edge of .lv2-entry-sheet, expressed in 636 × 64 coordinates.
  const edgeX=[0,1.9716,5.9784,9.9852,13.992,19.9704,24.9948];
  function paintEntry(surface,clock,{colours,cue,lead=0,overview=false}={}){
    const canvas=document.createElement('canvas');
    canvas.className='lv2-entry-sheet lv2-entry-paint';
    surface.append(canvas);
    const right=!!cue?.right;
    const layers=entryLayers(colours,right);
    const duration=Math.max(...layers.map(layer=>layer.delay+layer.duration));
    layers.forEach((layer,i)=>{
      layer.edge=colours?listEdge:right?rightEdges[i]:leftEdge;
    });
    let ctx,last=0;
    const draw=elapsed=>{
      const ms=clock.reduced?duration:elapsed;
      // The controller samples observers during delays and once on pause.
      // Allocate a backing store only on the first visible frame.
      if(ms===last)return;
      last=ms;
      let first=0;
      for(let i=0;i<layers.length;i++){
        const layer=layers[i];
        layer.x=layer.edge((ms-layer.delay)/layer.duration);
        if(layer.x>=555)first=i;
      }
      if(!ctx){
        if(!layers[0].x)return;
        const scale=Math.min(2,Math.max(1,(window.innerWidth||1920)*(window.devicePixelRatio||1)/1920));
        canvas.width=Math.round(530*scale);canvas.height=Math.round(64*scale);
        ctx=canvas.getContext('2d');
        ctx.setTransform(canvas.width/530,0,0,canvas.height/64,0,0);
      }
      if(layers[first].x<555)ctx.clearRect(0,0,530,64);
      for(let i=first;i<layers.length;i++){
        const {x,colour}=layers[i];
        if(x<=0)continue;
        ctx.fillStyle=colour;
        if(x>=555){ctx.fillRect(0,0,530,64);continue;}
        ctx.beginPath();ctx.moveTo(0,0);
        for(let k=0;k<edgeX.length;k++)ctx.lineTo(x-edgeX[k],k*64/6);
        ctx.lineTo(0,64);ctx.closePath();ctx.fill();
      }
    };
    // The five passes form one translucent graphic (Georgia f930–949).
    // The final blue must show the identical moving backdrop beneath it
    // as --v2-plate when this canvas is removed. List and recap are solid.
    const opacity=overview||colours?1:.3;
    return clock.animate(canvas,[{opacity},{opacity}],{
      delay:cue?.face??lead,duration,easing:'linear',commitStyles:false,onFrame:draw
    });
  }
  // Georgia at frames 944–952. Follow the rounded edge every eight
  // pixels down the native flag; keep the artwork rigid under the mask.
  function flagFrames(){
    return [
      [0,0,0,0,0,0,0,0,0],[14,5,0,0,0,0,0,0,0],[27,21,12,6,0,0,0,0,0],
      [41,37,32,24,15,5,0,0,0],[57,54,49,44,36,29,18,4,0],
      [76,73,70,65,59,53,42,34,23],[94,92,90,87,82,78,71,63,53],
      [109,108,107,105,103,100,96,90,81],[123,122,121,119,117,114,110,106,100]
    ].map(edge=>({opacity:1,clipPath:`polygon(0 0,${edge.map((x,i)=>x+'% '+(i*12.5)+'%').join(',')},0 100%)`}));
  }
  function wrapFrames(track,from,to,bleed=0){
    const down=to>from,curve=rankFrames(track,0,1,false);
    const step=Number(curve.at(-1).transform.match(/, ([^%]+)/)[1]);
    const position=i=>track.transformAt(i).match(/-?[\d.]+/g).map(Number);
    const start=position(from),end=position(to);
    // The heart silhouette in Basel and the top and bottom of the Malmö
    // point box protrude beyond a face. Let both ends of the wrap retain
    // the full silhouette, then consume the margin as the face exits.
    const edge=n=>n-bleed*(1-n/step);
    function half(incoming){
      const [x,y]=incoming?end:start;
      return curve.map(f=>{
        const distance=(incoming?1-f.offset:f.offset)*step;
        const upward=incoming===down;
        return {offset:f.offset,easing:f.easing||'linear',
          transform:'translate('+x+'%, '+(y+(upward?-distance:distance))+'%)',
          clipPath:'inset('+edge(upward?distance:0)+'% 0 '+edge(upward?0:distance)+'% 0)'};
      });
    }
    return {outgoing:half(false),incoming:half(true)};
  }
  return Object.freeze({timing,labelFit,titleSize,locationSize,cityGap,mapFrames,heart,entrance,colourFront,flight,flightInk,flightSamples,transferFrames,listTransfer,transferSamples,rankFrames,displacement,ribbonLayers,ribbonFrames,countryFrames,countryLayers,countryLayerFrames,paintCountry,countryGrowth,countryClearScale,flagFrames,totalFrames,listDelay,splitFrames,mediaFrames,boardEntry,boardNameFrames,boardFrames,entryLayers,entryFrames,paintEntry,wrapFrames});
});
