(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCLiverpool=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // BBC/EBU official jury clip: 137–141, 174–178 and 180.2–183 seconds.
  // Graphic time is retained; spoken introductions/reaction holds are shortened.
  const timing=Object.freeze({intro:400,listIn:1440,listStagger:320,listRead:720,
    hostOut:760,boardDelay:120,boardIn:2680,boardStagger:40,boardRead:220,
    badgeIn:400,count:520,read:400,twelve:1820,move:1120,hold:800,retire:360,
    easing:'cubic-bezier(.33,0,.67,1)',moveEase:'linear'});
  const publicTiming=Object.freeze({intro:520,reveal:1600,swap:600,read:640,move:1120,hold:1100,retire:480,complete:240});
  function wipeFrames(out=false){
    const zero='translate3d(0,0,0)',left='translate3d(calc(-100% - 2px),0,0)',right='translate3d(calc(100% + 2px),0,0)';
    return out?{mask:[{transform:zero},{transform:right}],ink:[{transform:zero},{transform:left}]}:
      {mask:[{transform:left},{transform:zero}],ink:[{transform:right},{transform:zero}]};
  }
  // Monotone Hermite segments retain the measured positions without speed
  // discontinuities at sample boundaries. All offsets use unwarped time.
  function tangents(samples){
    const d=samples.slice(1).map((p,i)=>(p[1]-samples[i][1])/(p[0]-samples[i][0]));
    const m=samples.map((_,i)=>i===0?d[0]:i===samples.length-1?0:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));
    return {d,m};
  }
  function sampled(samples,duration,paint){
    const {d,m}=tangents(samples);
    return samples.map(([time,value],i)=>({offset:time/duration,...paint(value),easing:i<d.length&&d[i]?`cubic-bezier(.333333,${m[i]/d[i]/3},.666667,${1-m[i+1]/d[i]/3})`:'linear'}));
  }
  function barFrames(board=false){
    // The upload doubles 25fps graphics into 50fps frames. Fit the continuous
    // aperture (136.98–138.14), rather than replaying uneven sample velocities.
    const mask=board?sampled([[0,0],[100,.205],[200,.321],[300,.449],[400,.621],[500,.733],[600,.895],[700,1],[timing.boardIn,1]],timing.boardIn,p=>({transform:`translate3d(${Number(((p-1)*100).toFixed(6))}%,0,0)`})):
      [{offset:0,transform:'translate3d(-100%,0,0)',easing:'cubic-bezier(.333333,.337028,.666667,.880257)'},{offset:1,transform:'translate3d(0%,0,0)'}];
    const ink=mask.map(frame=>({...frame,transform:`translate3d(${Number((-Number(frame.transform.match(/translate3d\((-?[\d.]+)/)[1])*1.04166667).toFixed(6))}%,0,0)`}));
    return {mask,ink};
  }
  function boardLayers(awarded=false){
    // White leading edge at y=25: 148,194,263,305,368,409,440px.
    // It then retreats from the 446px overshoot to the 412px score-cap join.
    // The right-hand curve is shared by the 84px tab and the white face.
    // At rest their top edges meet at x356, and the score begins at x420.
    const white=[[0,-510],[100,-420],[200,-380],[300,-375],[400,-323.5],[500,-277.5],[600,-208.5],[700,-165.5],[800,-103.5],[900,-63.5],[1000,-31.5],[1100,-27.5],[1200,-28.5],[1300,-32.5],[1400,-37.5],[1600,-48],[1900,-60],...(awarded?[[2000,-65],[2100,-91],[2200,-122],[2300,-140],[2400,-144],[2520,-134],[2680,-124]]:[[timing.boardIn,-60]])];
    const pink=[[0,-572.5],[100,-512.5],[200,-442.5],[300,-358.5],[400,-261.5],[500,-207.5],[600,-127.5],[700,-75.5],[800,-5.5],[900,0],[timing.boardIn,0]];
    const frames=points=>sampled(points,timing.boardIn,x=>({transform:`translate3d(${x/4.8}%,0,0)`}));
    return {white:frames(white),pink:sampled(pink,timing.boardIn,x=>({transform:`translate3d(${x/5}%,0,0)`}))};
  }
  function boardEdgeFrames(){
    // Top/middle/bottom edges from the 173.86 entrance, in 1920px space.
    // The early front leans forward, becomes upright, then bows backwards.
    const profile=(width,centre,stages)=>stages.map(([ms,top,bottom])=>({
      offset:ms/timing.boardIn,
      clipPath:`polygon(0 0,${edge([centre+top,centre,centre+bottom]).map(([x,y])=>`${+(x/width*100).toFixed(6)}% ${y*2}%`).join(',')},0 100%)`,easing:'linear'
    }));
    const white=[[0,-10,10],[200,-10,10],[300,-7,6],[400,-4,0],[500,1,0],[600,2,-4],[700,4,-6],[800,5,-7],[900,6,-8],[1000,7,-9],[1100,8,-8],[1400,7,-10],[1900,7.5,-12.5],[2680,7.5,-12.5]];
    const pink=[[0,-10,10],[200,-10,10],[300,7,11],[400,2,-2],[500,2,-4],[600,6,-6],[700,6,-8],[900,7.5,-12.5],[2680,7.5,-12.5]];
    const blue=[[0,10,-10],[100,10,-10],[200,-1,3],[300,0,-2],[400,3,-4],[500,5,-5],[600,6,-7],[700,7.5,-12.5],[2680,7.5,-12.5]];
    return {white:profile(480,472.5,white),pink:profile(500,492.5,pink),mask:profile(500,492.5,blue)};
  }
  // Jury 177.24–178.28: vertical rows land at 880ms and crossing rows at
  // 1040ms, independently. The twelve recipient follows the same geometry.
  function rowFrames(track,from,to,mobile,echo=-1){
    const plan=publicRankPlan(track,from,to,mobile);
    return publicRankFrames(track,from,to,mobile,plan,echo);
  }
  function boardAwardFrames(){
    const f=(ms,transform,opacity=1,easing='linear')=>({offset:ms/timing.boardIn,transform,opacity,easing});
    return {
      total:[f(0,'translate3d(100%,0,0)',0,'steps(1,end)'),f(1700,'translate3d(100%,0,0)',1,'cubic-bezier(.333333,0,.666667,1)'),f(2200,'translate3d(0,0,0)'),f(2680,'translate3d(0,0,0)')],
      badge:[f(0,'translate3d(76.190476%,0,0)',0,'steps(1,end)'),f(1800,'translate3d(76.190476%,0,0)',1,'cubic-bezier(.333333,0,.666667,1)'),f(2400,'translate3d(-16.666667%,0,0)',1,'cubic-bezier(.333333,0,.666667,1)'),f(2680,'translate3d(0,0,0)')]
    };
  }
  // Public Germany118.32–119.44 and Poland159.00–160.12, sampled at50fps.
  // A vertical climb lands at880ms; a column exchange lands at1040ms.
  // Every displaced row shares the awarded bar's clock. Trails finish at1120ms.
  function publicRankPlan(track,from,to,mobile){
    const columns=track.geometry.rowsPerColumn;
    const crossing=!mobile&&Math.floor(from/columns)!==Math.floor(to/columns);
    return {crossing,move:crossing?1040:880,duration:1120};
  }
  function publicRankFrames(track,from,to,mobile,plan,echo=-1){
    const first=track.transformAt(from,mobile),last=track.transformAt(to,mobile);
    const a=first.match(/-?[\d.]+/g).map(Number),b=last.match(/-?[\d.]+/g).map(Number);
    const paint=p=>({transform:`translate(${a[0]+(b[0]-a[0])*p}%, ${a[1]+(b[1]-a[1])*p}%)`,opacity:1});
    if(echo<0||plan.crossing){
      const delay=echo<0?0:40*(echo+1),end=(delay+plan.move)/plan.duration;
      const frames=[{offset:0,...paint(0)}];
      if(delay)frames.push({offset:delay/plan.duration,...paint(0)});
      frames.at(-1).easing='cubic-bezier(.333333,0,.666667,1)';
      frames.push({offset:end,...paint(1)});
      if(end<1)frames.push({offset:1,...paint(1)});
      frames[0].transform=first;frames.at(-1).transform=last;return frames;
    }
    // Independent trailing edges, including the brief catch-up after landing.
    // These are positional colour sheets, not transparent copies of country ink.
    const positions=echo===0?[0,0,13,37,73,113,155,195,231,259,279,291,300,300,300]:
      [0,0,3,23,51,92,136,179,211,239,260,275,284,295,300];
    const frames=sampled(positions.map((p,i)=>[i*80,p/300]),plan.duration,paint);
    frames[0].transform=first;frames.at(-1).transform=last;return frames;
  }
  // The source is kinetic type with held sizes and editorial cuts, not a
  // continuously shrinking word. Each 20ms sample was checked at 50fps.
  function held(stages){
    return stages.map(([ms,opacity,x=0,scale=1])=>({offset:ms/timing.twelve,opacity,transform:`translate3d(${x}%,0,0) scale(${scale})`,easing:'steps(1,end)'}));
  }
  function twelveFrames(){return {
    plate:held([[0,1],[1360,0],[1820,0]]),
    points:held([[0,1],[1000,0],[1820,0]]),
    pointsEcho:held([[0,0,0,5],[800,1,0,5],[960,0,0,5],[1320,1,-42,5],[1400,0,-42,5],[1820,0,-42,5]]),
    pointsDark:held([[0,0,0,3.2],[960,1,0,3.2],[1000,0,0,3.2],[1280,1,10,2.1],[1320,0,10,2.1],[1820,0,10,2.1]]),
    name:held([[0,0,-3.3,4.2],[1000,1,-3.3,4.2],[1160,0,-3.3,4.2],[1400,1,-3.3,4.2],[1520,0,-3.3,4.2],[1820,0,-3.3,4.2]]),
    namePink:held([[0,0,4.2,2.05],[1120,1,4.2,2.05],[1280,0,4.2,2.05],[1440,1,4.2,2.05],[1600,0,4.2,2.05],[1820,0,4.2,2.05]]),
    nameBlue:held([[0,0,20,1.2],[1200,1,20,1.2],[1280,0,20,1.2],[1520,1,20,1.2],[1660,0,20,1.2],[1820,0,20,1.2]])
  };}
  // A front is sampled at the top/middle/bottom of a 50px row. Polygon
  // vertices follow its quadratic bow; the number of vertices never changes.
  function edge(front){
    const [top,mid,bottom]=front,control=2*mid-(top+bottom)/2;
    return Array.from({length:13},(_,i)=>{const t=i/12;return [(1-t)*(1-t)*top+2*(1-t)*t*control+t*t*bottom,t*50];});
  }
  function band(left,right){
    const a=edge(left),b=edge(right).reverse();
    return `polygon(${a.concat(b).map(([x,y])=>`${+(x/4.8).toFixed(4)}% ${+(y*2).toFixed(4)}%`).join(',')})`;
  }
  const flat=x=>[x,x,x];
  let twelveSweep;
  function twelveSweepFrames(){
    if(twelveSweep)return twelveSweep;
    // Source 180.16–180.66, measured every40ms. The leading edge rolls
    // forward at the foot, passes upright, then bows back near the exit.
    const times=[0,40,60,80,120,160,200,240,280,320,360,400,440,500];
    const pink=[flat(-100),flat(-50),[-20,18,42],[119,125,125],[209,209,207],[249,253,246],[330,327,321],[408,402,395],[480,472,460],[550,540,525],[620,608,590],[690,676,657],[760,744,723],flat(850)];
    const blue=[flat(-200),flat(-150),flat(-90),[-30,-2,23],[103,109,113],[151,153,151],[231,232,229],[309,305,301],[381,377,373],[417,411,405],[485,479,473],[550,542,532],[615,605,593],flat(710)];
    const tail=[flat(-340),flat(-290),flat(-230),flat(-170),flat(-90),[-35,-4,21],[90,97,99],[169,169,169],[239,239,235],[275,273,267],[339,337,329],[401,399,389],[461,457,445],flat(520)];
    const outer=[flat(-100),flat(-50),[-20,18,42],[120,126,126],[210,210,208],[294,290,280],[360,354,345],[440,432,420],flat(510),flat(520),flat(520),flat(520),flat(520),flat(520)];
    // Independent velocities for the head, waist and foot of each ribbon.
    // Resample once for all ballots. The blue/pink seam shares a single contour.
    const roll=samples=>{
      const velocity=[0,1,2].map(k=>tangents(times.map((ms,i)=>[ms,samples[i][k]])).m);
      const points=[];
      for(let i=0;i<times.length-1;i++){
        const length=times[i+1]-times[i];
        for(let ms=0;ms<length;ms+=10){
          const u=ms/length;
          points.push(samples[i].map((x,k)=>x+(samples[i+1][k]-x)*u*u*(3-2*u)+
            length*u*(1-u)*((1-u)*velocity[k][i]-u*velocity[k][i+1])));
        }
      }
      return points.concat([samples.at(-1)]);
    };
    const frames=(left,right)=>Object.freeze(right.map((edge,i)=>Object.freeze({
      offset:i/(right.length-1),clipPath:band(left[i],edge)
    })));
    const seam=roll(blue),face=roll(outer);
    twelveSweep=Object.freeze({plate:frames(face.map(()=>flat(-10)),face),pink:frames(seam,roll(pink)),blue:frames(roll(tail),seam)});
    return twelveSweep;
  }
  const countryTiming=Object.freeze({duration:4480,swap:3000});
  let countryTracks;
  function countryFrames(){
    if(countryTracks)return countryTracks;
    const duration=countryTiming.duration;
    const point=(x,y)=>`${+(x/19.2).toFixed(4)}% ${+(y/10.8).toFixed(4)}%`;
    const polygon=points=>`polygon(${points.map(([x,y])=>point(x,y)).join(',')})`;
    const key=(ms,paint,easing='linear')=>({offset:ms/duration,...paint,easing});
    const cubic=(a,b,c,d,n=24)=>Array.from({length:n},(_,i)=>{
      const t=i/(n-1),u=1-t;return [u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0],u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1]];
    });
    // Outer lobe fitted to source195.88–196.10. It grows and curls upward;
    // the three inner fronts follow60ms apart, rather than sliding flat bars.
    const lobes=[[0,-260,990,170,290,10],[40,-125,894,207,372,12],[80,-64,859,287,484,16.5],[120,17,816,352,586,19.3],[160,116,763,408,678,20.6],[200,244,681,450,742,19.3],[240,389,574,485,794,16],[280,515,470,510,850,14],[320,680,345,550,930,12],[360,850,190,580,1040,10],[400,1040,30,610,1160,8],[440,1260,-140,650,1280,6],[480,1500,-340,700,1430,4],[540,1880,-650,800,1650,2],[620,2600,-1050,1100,2200,0],[700,3400,-1500,1500,3000,0]];
    const lobe=(entry,ms)=>{
      const [,cx,cy,rx,ry,degrees]=entry,theta=degrees*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta);
      const close=Math.min(1,Math.max(0,(ms-240)/120));
      // Parametric samples preserve the same place on the curve across
      // frames. Scanline sampling made the advancing tip develop little
      // corners whenever a new row crossed the top of the lobe.
      return polygon(Array.from({length:97},(_,i)=>{
        const angle=-Math.PI/2+i*Math.PI*2/96,u=Math.cos(angle),v=Math.sin(angle);
        return [cx+rx*u*c-ry*v*s-6000*close*Math.max(0,-u),cy+rx*u*s+ry*v*c];
      }));
    };
    // Once the crest has passed the top of the frame the four boundaries
    // bow independently. Source crossings at y=0,540,1080, outer to inner.
    // Keeping an ellipse past this point used to reopen a white strip below
    // the board and make the bottom of the flag abruptly change direction.
    const sweep=[
      [280,[1044,1052,818]],
      [320,[1242,1211,956],[902,936,701]],
      [360,[1428,1367,1094],[1096,1080,828],[708,793,590]],
      [400,[1607,1515,1232],[1276,1226,956],[911,936,707],[398,655,477]],
      [440,[1776,1662,1365],[1447,1367,1081],[1088,1073,824],[694,779,584]],
      [480,[1930,1804,1497],[1608,1503,1205],[1254,1204,939],[883,915,692]],
      [520,[2070,1940,1623],[1761,1634,1326],[1406,1333,1054],[1046,1040,797]],
      [560,[2195,2070,1738],[1903,1760,1440],[1552,1454,1164],[1197,1160,901]],
      [600,[2295,2170,1835],[2031,1872,1547],[1687,1572,1270],[1335,1275,1003]],
      [640,[2340,2250,1900],[2120,1968,1636],[1808,1676,1368],[1464,1380,1100]],
      [680,[2360,2260,1940],[2140,2020,1696],[1909,1760,1451],[1579,1481,1187]],
      [720,[2390,2260,1990],[2180,2050,1724],[1988,1820,1505],[1675,1560,1263]],
      [760,[2430,2260,2050],[2200,2060,1744],[2022,1851,1531],[1738,1616,1313]],
      [800,[2460,2260,2090],[2220,2070,1754],[2020,1860,1548],[1769,1650,1338]],
      [840,[2470,2260,2110],[2230,2070,1756],[2009,1862,1558],[1778,1655,1347]],
      [880,[2480,2260,2120],[2241,2070,1757],[2029,1880,1556],[1793,1670,1358]]
    ];
    const sweepPath=([top,mid,bottom])=>polygon(Array.from({length:97},(_,i)=>{
      const theta=i*Math.PI/48;
      const t=.5-.60*Math.cos(theta);
      const x=top*(1-t)**2+2*t*(1-t)*(2*mid-(top+bottom)/2)+bottom*t*t;
      return [i<=48?x:x-6100*Math.abs(Math.sin(theta)),1080*t];
    }));
    const entrance=lag=>{
      const column=1+lag/60, frames=[key(0,{clipPath:lobe(lobes[0],0)})];
      const first=sweep.find(row=>row[column])[0];
      for(const entry of lobes){
        const ms=entry[0]+lag;
        if(ms>0&&ms<first)frames.push(key(ms,{clipPath:lobe(entry,entry[0])}));
      }
      for(const row of sweep){
        if(row[column])frames.push(key(row[0],{clipPath:sweepPath(row[column])}));
      }
      if(lag===180){
        const full=sweepPath([2300,2300,2300]);
        frames.at(-1).offset=879.9/duration;
        frames.at(-1).easing='steps(1,end)';
        frames.push(key(879.99,{clipPath:full}));
      }
      frames.push({...frames.at(-1),offset:1});
      return frames;
    };
    const at=(p,t)=>(1-t)**2*p[0]+2*(1-t)*t*(2*p[1]-(p[0]+p[2])/2)+t*t*p[2];
    const boundary=p=>Array.from({length:49},(_,i)=>[at(p,i/48),i*1080/48]);
    // Italy199.02–199.30: blue outer/inner edges at y=0,540,1080.
    // The navy strip belongs to the same ribbon. Its trailing edge, rather
    // than an unrelated centre wipe, uncovers the next jury.
    const clearances=[
      [3140,[770,670,713],[998,889,1057],[1234,1254,1050],[1493,1467,1050]],
      [3180,[697,570,615],[920,790,901],[1347,1338,1250],[1602,1556,1250]],
      [3220,[645,474,492],[843,696,767],[1451,1421,1206],[1705,1641,1470]],
      [3260,[566,384,378],[769,606,646],[1552,1500,1275],[1803,1722,1540]],
      [3300,[489,295,268],[696,520,532],[1645,1578,1343],[1895,1800,1610]],
      [3340,[415,210,166],[625,437,428],[1732,1649,1408],[1980,1872,1674]],
      [3380,[343,130,71],[556,357,329],[1813,1716,1468],[2060,1940,1730]],
      [3420,[277,56,-15],[491,283,237],[1882,1775,1522],[2130,1999,1780]],
      [3460,[215,-15,-105],[429,213,153],[1949,1820,1562],[2195,2044,1820]],
      [3540,[147,-120,-230],[333,106,24],[2000,1869,1608],[2240,2090,1865]],
      [3620,[104,-170,-320],[288,55,-70],[2040,1900,1641],[2280,2120,1900]],
      [3780,[44,-250,-440],[225,-30,-180],[2100,1960,1700],[2340,2180,1960]],
      [3940,[-20,-330,-540],[160,-110,-280],[2180,2040,1780],[2420,2260,2040]],
      [4100,[-90,-420,-650],[90,-200,-390],[2280,2140,1890],[2520,2360,2150]],
      [4260,[-230,-580,-820],[-50,-360,-560],[2400,2260,2060],[2640,2480,2320]],
      [4480,[-430,-870,-1160],[-250,-650,-900],[2600,2460,2400],[2840,2680,2660]]
    ];
    const navyLeft=[180,230,300],navyRight=[250,220,200];
    const opening=entry=>{
      const left=entry[2].map((x,i)=>x+navyLeft[i]),right=entry[3].map((x,i)=>x-navyRight[i]);
      const l=[],r=[];
      for(let i=0;i<=48;i++){
        const t=i/48,y=t*1080,a=at(left,t),b=at(right,t),mid=(a+b)/2;
        // At first the aperture is a pointed lens, closed at top and bottom.
        // Clamping prevents crossed polygon edges from revealing stray slits.
        l.push([Math.min(a,mid),y]);r.push([Math.max(b,mid),y]);
      }
      return {l,r};
    };
    const outside=[[0,0],[2400,0],[2400,1080],[0,1080],[0,0]];
    const aperture=entry=>{const {l,r}=opening(entry);return `polygon(evenodd,${outside.concat(l,r.slice().reverse(),[l[0],[0,0]]).map(([x,y])=>point(x,y)).join(',')})`;};
    const exit=[key(0,{clipPath:aperture(clearances[0])}),...clearances.map(entry=>key(entry[0],{clipPath:aperture(entry)}))];
    const tail=(side,entry)=>{
      const {l,r}=opening(entry),points=side==='left'?boundary(entry[2]).concat(l.slice().reverse()):r.concat(boundary(entry[3]).reverse());
      return polygon(points);
    };
    const tails=['left','right'].map(side=>[key(0,{clipPath:tail(side,clearances[0]),opacity:0}),key(3060,{clipPath:tail(side,clearances[0]),opacity:0}),...clearances.map(entry=>key(entry[0],{clipPath:tail(side,entry),opacity:1}))]);
    // The oversized cuts use the printed cap centre. Scaling the line box
    // directly moves the baseline down by up to 64px on the giant echoes.
    const type=stages=>{
      const frames=stages.map(([ms,opacity,scale=1,x=0,y=0])=>{
        const transform=`translate3d(${x}%,${y-scale*1.05}%,0) scale(${scale*1.013},${scale})`;
        // Keep an editorial cut on its frame even when a fractional WAAPI
        // offset is rounded to float precision by the browser.
        return key(ms?ms-.01:0,{opacity,transform},'steps(1,end)');
      });
      return frames.concat({...frames.at(-1),offset:1});
    };
    // Italy, 195.84 + ms. These two groups never stop moving during
    // the country name. Fit the left crown and the diagonal's intersections
    // with y=0 and 1080 separately. Keep each group on a single transform.
    const left=[[0,-1100,510],[540,-720,345],[600,-546,240],[660,-279,184],
      [700,-129,148],[740,-75,95],[780,-45,63],[820,-29,43],[860,-17,30],
      [900,-10,20],[980,-2,11],[1060,0,9],[1140,-2,11],[1220,-6,16],
      [1380,-21,29],[1540,-35,42],[1700,-45,52],[1860,-51,58],[2020,-48,56],
      [2180,-38,46],[2340,-24,30],[2420,-15,22],[2500,-7,15],[2580,-1,10],
      [2660,0,9],[2740,-4,20],[2820,-25,38],[2900,-79,82],[2980,-369,234],
      [3020,-501,410],[3060,-606,530],[duration,-606,530]];
    const right=[[900,-29,-21],
      [980,-10,-6],[1060,0,2],[1140,4,5],[1220,5,6],[1380,-2,0],[1540,-14,-10],
      [1700,-30,-22],[1860,-45,-34],[2020,-58,-45],[2180,-66,-51],[2340,-62,-48],
      [2420,-52,-40],[2500,-33,-25],[2580,0,2],[2620,29,25],[2660,82,69],
      [2700,151,129],[2740,230,196],[2780,316,269],[2860,527,450],
      [2940,755,653],[duration,755,653]];
    // The crown and its foot follow different arcs. Share each coordinate's
    // velocity across the marks, including the brief reversal during the hold.
    const glide=(samples,paint)=>{
      const mx=tangents(samples).m;
      const my=tangents(samples.map(([t,,y])=>[t,y])).m;
      const out=[];
      for(let i=0;i<samples.length-1;i++){
        const [t,x,y]=samples[i],[u,a,b]=samples[i+1];
        const span=u-t;
        const count=x===a&&y===b?1:Math.ceil(span/20);
        for(let j=0;j<count;j++){
          const k=j/count;
          const position=(from,to,m)=>from+(to-from)*k*k*(3-2*k)+
            span*k*(1-k)*((1-k)*m[i]-k*m[i+1]);
          out.push(key(t+span*k,{transform:paint(position(x,a,mx),position(y,b,my))}));
        }
      }
      out.push({...out.at(-1),offset:1});
      return out;
    };
    const rightPose=(top,bottom)=>
      `translate3d(${(top+bottom)/49.92}%,0,0) skewX(${Math.atan((bottom-top)/1080)}rad)`;
    const corners=[
      glide(left,(x,y)=>`translate3d(${x/19.2}%,${y/10.8}%,0)`),
      // Until the takeover the right bank is the moving outer front.
      [key(0,{opacity:0,transform:rightPose(-37,-27)},'steps(1,end)'),
        ...glide([[879.99,-37,-27],...right],rightPose).map(f=>({...f,opacity:1}))]
    ];
    return countryTracks={ribbons:[entrance(0),entrance(60),entrance(120)],field:entrance(180),exit,
      loops:[],tails,corners,
      // Source has hard editorial size/colour cuts, including the extra white
      // exit echo. Giant type sits ABOVE the incoming cover, as in196.12.
      title:type([[0,0],[840,1],[2680,0],[3840,0]]),
      white:type([[0,0],[520,1,6.55,-48.4],[680,0],[3840,0]]),
      primary:type([[0,0],[520,1,2.52,1.45,29],[680,0],[2360,1,1.76,3.65],[2520,0],[2760,1,6.8,-20.4],[2960,0],[3840,0]]),
      secondary:type([[0,0],[280,1,6.55,.05],[520,0],[680,1,4.83,-.65],[880,0],[2520,1,.88,8.05,7.65],[2760,0],[3840,0]]),
      whiteExit:type([[0,0],[2680,1,4.83,26],[2840,0],[3840,0]])};
  }
  // National colours for the title sting, ordered outer-to-inner. These are
  // distinct from the two ranking echoes, which intentionally omit some ink.
  const countryPalettes={at:['#ed1424','#fff','#ed1424'],is:['#eb173b','#fff','#0646ac'],it:['#ec0000','#fff','#00d449'],lv:['#9e1635','#fff','#9e1635'],ua:['#fff000','#1248ff','#fff000'],gb:['#e61b32','#fff','#153cca'],fr:['#eb1737','#fff','#1644d8'],nl:['#1644d8','#fff','#ec173c'],de:['#ffdf00','#e60000','#090909'],be:['#ee183b','#ffe500','#080808'],ie:['#ff8500','#fff','#00b65a'],se:['#ffe000','#1466d9','#ffe000'],fi:['#fff','#1648b8','#fff'],dk:['#e50030','#fff','#e50030'],no:['#e6193b','#fff','#113cc2'],ch:['#ee132f','#fff','#ee132f'],pl:['#e91234','#fff','#e91234'],cz:['#e91938','#fff','#124bc5'],au:['#ef173e','#fff','#123dbb'],us:['#e8243e','#fff','#153db9'],ca:['#e91a34','#fff','#e91a34'],jp:['#e31a3b','#fff','#e31a3b'],tr:['#ee142f','#fff','#ee142f'],il:['#fff','#1648d8','#fff'],gr:['#fff','#1368cd','#fff'],es:['#e51c26','#ffdf00','#e51c26'],pt:['#eb1728','#ffe300','#009b4b'],bg:['#ec1934','#fff','#009d75'],hu:['#e62338','#fff','#009d59'],ee:['#080808','#fff','#1374e5'],lt:['#e51b34','#00ae62','#ffda00'],ro:['#e91e36','#ffe100','#1643c6'],md:['#e91e36','#ffe100','#1643c6'],rs:['#e91c38','#fff','#194bba'],hr:['#e71b32','#fff','#1242d4'],si:['#ed163a','#fff','#174cdd'],sk:['#ed163a','#fff','#174cdd'],ru:['#ee1738','#1949d2','#fff'],al:['#ed1429','#080808','#ed1429'],am:['#ff9b00','#1241cb','#ec1637'],az:['#00a34d','#ed1645','#13b7e4'],ge:['#ed1b30','#fff','#ed1b30'],cy:['#ef9824','#fff','#178744'],mt:['#e91a33','#fff','#e91a33'],sm:['#2dc2f3','#fff','#2dc2f3'],mk:['#ef1830','#ffe000','#ef1830'],me:['#ee1729','#ffd000','#ee1729'],by:['#ed1232','#fff','#00a452'],ba:['#123bea','#ffe000','#fff'],br:['#ffe100','#0953cd','#00ad5c']};
  // Named SVG fills, inline styles and the default black stroke were
  // previously missed on a number of two-colour and non-ESC flags.
  Object.assign(countryPalettes,{
    cd:['#007fff','#f7d618','#ce1021'],ve:['#ffcc00','#00247d','#cf142b'],
    eg:['#ce1126','#fff','#000000'],ye:['#ce1126','#fff','#000000'],
    bw:['#6da9d2','#fff','#000000'],th:['#a51931','#fff','#2d2a4a'],
    in:['#ff6820','#fff','#046a38'],vn:['#ff0000','#ffeb00','#ff0000'],
    kg:['#ff0000','#ffff00','#ff0000'],cn:['#ee1c25','#ffff00','#ee1c25'],
    jm:['#007749','#ffb81c','#000000'],ar:['#74acdf','#fff','#74acdf']
  });
  function countryColours(id){
    if(countryPalettes[id])return countryPalettes[id].slice();
    const [first,second]=flagColours(id);
    return [first,second,second==='#fff'?first:'#fff'];
  }
  function completionFrames(){
    // Albania 230.26–230.50: linear 200ms face/ink dissolve, with the
    // pink-to-blue cap beginning 20ms sooner and settling 20ms later.
    const f=(ms,opacity)=>({offset:ms/publicTiming.complete,opacity,easing:'linear'});
    return {face:[f(0,0),f(20,0),f(220,1),f(240,1)],
      cap:[f(0,0),f(20,.05),f(40,.1),f(200,.9),f(220,.95),f(240,1)]};
  }
  function publicFrames(){
    // White advances past the old total, holds while it changes, then pulls
    // back over the total and public award in two distinct stages.
    const face=[[0,420],[80,423],[160,438],[240,454],[320,473],[400,495],[520,505],[600,505],[640,500],[720,485],[800,463],[880,442],[960,425],[1000,420],[1040,418],[1120,393],[1200,368],[1280,349],[1360,342],[1440,340],[1600,340]];
    const cover=sampled(face,publicTiming.reveal,x=>({clipPath:band(flat(-10),[x,x-7.5,x-20])}));
    // Decimal text retains its final size; only the tab shifts under the cover.
    const badge=[{offset:0,opacity:0,transform:'translate3d(47.619048%,0,0)',easing:'steps(1,end)'},{offset:.625,opacity:1,transform:'translate3d(47.619048%,0,0)',easing:'cubic-bezier(.25,0,.3,1)'},{offset:.9,opacity:1,transform:'translate3d(0,0,0)'},{offset:1,opacity:1,transform:'translate3d(0,0,0)'}];
    const retire=sampled([[0,340],[80,344],[160,358],[260,390],[360,414],[480,420]],publicTiming.retire,x=>({clipPath:band(flat(-10),[x,x-7.5,x-20])}));
    return {cover,badge,retire};
  }
  const palettes=Object.freeze({"hn":["#00bce4","#fff"],"dm":["#046a38","#ffcd00"],"fr":["#002395","#ed2939"],"dz":["#006633","#d21034"],"ga":["#3a75c4","#fcd116"],"ph":["#fcd116","#0038a8"],"ss":["#00914c","#e22028"],"rw":["#fad201","#00a3e0"],"sd":["#d21034","#007229"],"se":["#006aa7","#fecc00"],"sr":["#377e3f","#b40a2d"],"eh":["#007a3d","#c4111b"],"gw":["#fcd116","#009e49"],"jp":["#bc002d","#fff"],"hm":["#00008b","#ff0000"],"je":["#cf142b","#fff"],"gu":["#c62139","#00297b"],"gb":["#012169","#c8102e"],"pk":["#01411c","#fff"],"sg":["#ed2939","#fff"],"facets":["#001746","#000e34"],"ru":["#d52b1e","#0039a6"],"do":["#002d62","#ce1126"],"gt":["#4997d0","#fff"],"kw":["#007a3d","#ce1126"],"il":["#0038b8","#fff"],"gg":["#e8112d","#f9dd16"],"gp":["#002488","#fcdd09"],"dk":["#c8102e","#fff"],"sb":["#215b33","#0051ba"],"py":["#0038a8","#d52b1e"],"pn":["#012169","#c8102e"],"st":["#009739","#ffd100"],"sc":["#d22730","#fed141"],"dj":["#6ab2e7","#12ad2b"],"gq":["#e32118","#3e9a00"],"gf":["#078930","#fcdd09"],"kr":["#cd2e3a","#0047a0"],"im":["#cf142b","#f9dd16"],"ke":["#006600","#bb0000"],"kg":["#ff0000","#ffff00"],"hk":["#ee1c25","#fff"],"kp":["#034da2","#ec1d25"],"io":["#012169","#c8102e"],"gd":["#ce1126","#007a5e"],"gs":["#012169","#c8102e"],"sa":["#005430","#fff"],"re":["#3366ff","#ffff00"],"pm":["#cc0000","#08672f"],"sv":["#0047ab","#ffcc00"],"rs":["#0c4076","#c6363c"],"pl":["#dc143c","#fff"],"gr":["#0d5eaf","#fff"],"ge":["#ff0000","#fff"],"in":["#07038d","#ff6820"],"mv":["#007e3a","#d21034"],"lr":["#bf0a30","#002868"],"ma":["#c1272d","#006233"],"nz":["#012169","#c8102e"],"au":["#012169","#e4002b"],"bn":["#f7e017","#cf1126"],"by":["#ce1720","#007c30"],"tt":["#da1a35","#000000"],"ug":["#fcdc04","#d90000"],"tc":["#002868","#ce1126"],"ye":["#ce1126","#000000"],"ck":["#012169","#c8102e"],"bo":["#00702d","#f0e53c"],"at":["#ed2939","#fff"],"ls":["#001489","#009a44"],"mw":["#ce1126","#339e35"],"nl":["#21468b","#ae1c28"],"mu":["#00a551","#ffd500"],"ci":["#009e60","#f77f00"],"bm":["#c8102e","#012169"],"bz":["#d90f19","#171696"],"tw":["#fe0000","#000094"],"us":["#b31942","#0a3161"],"vi":["#369443","#010002"],"tv":["#fedd00","#012169"],"bl":["#ce0f25","#221b0f"],"aw":["#418fde","#ffd100"],"ch":["#ed1c24","#fff"],"mc":["#ce1126","#fff"],"mt":["#cf142b","#fff"],"no":["#ba0c2f","#00205b"],"lc":["#66ccff","#fcd116"],"mg":["#007e3a","#fc3d32"],"lt":["#fdb913","#00c956"],"mp":["#0033a1","#dcdcdc"],"ad":["#d50032","#10069f"],"cl":["#0032a0","#da291c"],"as":["#000066","#bd1021"],"bh":["#da291c","#fff"],"ua":["#005bbb","#ffd500"],"tr":["#e30a17","#fff"],"yt":["#d42e12","#dfdfdf"],"td":["#c60c30","#fecb00"],"bi":["#c8102e","#43b02a"],"ar":["#74acdf","#f6b40e"],"cm":["#ce1126","#007a5e"],"ae":["#00843d","#c8102e"],"cz":["#d7141a","#11457e"],"mq":["#231f1e","#00a650"],"lu":["#00a1de","#ed2939"],"mf":["#ce1126","#002654"],"lb":["#d31624","#008c3e"],"md":["#cc092f","#ffd200"],"ms":["#012169","#c8102e"],"ag":["#fcd116","#0072c6"],"cx":["#012169","#0db02b"],"co":["#ffcd00","#003087"],"tf":["#214d9b","#eb2e2e"],"vn":["#ff0000","#ffeb00"],"zm":["#de2010","#ef7d00"],"tg":["#006a4e","#ffce00"],"cn":["#ee1c25","#ffff00"],"bj":["#e8112d","#fcd116"],"aq":["#009edb","#fff"],"cy":["#d67900","#4d5b2d"],"af":["#d32011","#007a36"],"lv":["#9d2235","#fff"],"om":["#007e3c","#df1a23"],"mr":["#d01c1f","#00a95c"],"ni":["#0067c6","#c8a400"],"la":["#ce1126","#002868"],"me":["#e30000","#ffc000"],"mh":["#dd7500","#003893"],"cc":["#ffe000","#802000"],"bg":["#00966e","#d62612"],"tj":["#006600","#cc0000"],"vu":["#d21034","#009543"],"wf":["#ce1126","#002654"],"uy":["#0038a8","#fcd116"],"za":["#e03c31","#001489"],"zw":["#006400","#ffd200"],"vc":["#fcd022","#002674"],"tk":["#012169","#ffd100"],"bf":["#009e49","#ef2b2d"],"bq":["#101820","#003087"],"cu":["#002a8f","#cb1515"],"ne":["#0db02b","#e05206"],"nr":["#002b7f","#ffc61e"],"mk":["#f8e92e","#d82126"],"np":["#003893","#dc143c"],"ng":["#008751","#fff"],"bs":["#00778b","#ffc72c"],"cw":["#002b7f","#f9e814"],"bd":["#006a4e","#f42a41"],"um":["#b31942","#0a3161"],"va":["#ffe000","#fff"],"uz":["#308738","#3081f7"],"xk":["#244aa5","#d0a650"],"ws":["#ce1126","#002b7f"],"th":["#a51931","#2d2a4a"],"ca":["#ff0000","#fff"],"be":["#fdda24","#ef3340"],"cv":["#003893","#cf2027"],"ai":["#012169","#c8102e"],"br":["#009440","#ffcb00"],"ly":["#239e46","#e70013"],"nf":["#007934","#fff"],"my":["#cc0000","#000066"],"mn":["#ffd300","#da2031"],"nu":["#012169","#c8102e"],"az":["#509e2f","#ef3340"],"ba":["#002395","#fecb00"],"bv":["#ba0c2f","#00205b"],"am":["#f2a800","#0033a0"],"cr":["#001489","#da291c"],"tl":["#da291c","#ffc72c"],"tm":["#00843d","#d22630"],"tz":["#1eb53a","#00a3dd"],"ve":["#ffcc00","#00247d"],"al":["#e41e20","#080808"],"bw":["#6da9d2","#000000"],"cd":["#007fff","#ce1021"],"lk":["#ffbe29","#eb7400"],"mo":["#ffde23","#0f7562"],"mx":["#ce1126","#006847"],"nc":["#0035ad","#ed4135"],"na":["#003580","#009543"],"mz":["#007168","#fce100"],"li":["#002b7f","#ce1126"],"mm":["#fecb00","#34b233"],"cf":["#003082","#ffce00"],"bb":["#00267f","#ffc726"],"vg":["#012169","#c8102e"],"to":["#c10000","#fff"],"tn":["#e70013","#fff"],"ao":["#cc092f","#ffcb00"],"bt":["#ffcd00","#ff671f"],"ax":["#0064ad","#ffd300"],"cg":["#009543","#fbde4a"],"ml":["#ce1126","#fcd116"],"jo":["#007a3d","#ce1126"],"it":["#009246","#ce2b37"],"gh":["#006b3f","#fcd116"],"sm":["#5eb6e4","#f1bf31"],"pa":["#da121a","#072357"],"sz":["#3e5eb9","#ffd900"],"pw":["#0099ff","#ffff00"],"sl":["#0072c6","#1eb53a"],"de":["#ffce00","#d00"],"gi":["#da000c","#f8d80e"],"fm":["#75b2dd","#fff"],"kh":["#032ea1","#e00025"],"et":["#da121a","#fcdd09"],"fo":["#005eb8","#ef3340"],"ec":["#ed1c24","#034ea2"],"sn":["#e31b23","#fdef42"],"sy":["#007a3d","#ce1126"],"sx":["#173d89","#ba0c0c"],"pt":["#006600","#ffff00"],"so":["#418fde","#fff"],"jm":["#007749","#ffb81c"],"hr":["#171796","#0093dd"],"ki":["#c81010","#f8d000"],"kz":["#00abc2","#ffec2d"],"ie":["#169b62","#ff883e"],"km":["#ffd100","#ef3340"],"ir":["#da0000","#239f40"],"gy":["#2a936a","#ffc20e"],"gn":["#ce1126","#fcd116"],"fj":["#012169","#c8102e"],"pg":["#ce1126","#fcd116"],"sk":["#ee1c25","#0b4ea2"],"ro":["#002b7f","#fcd116"],"sj":["#ba0c2f","#00205b"],"pf":["#ce1126","#ff9c10"],"fk":["#012169","#c8102e"],"eg":["#ce1126","#000000"],"is":["#02529c","#dc1e35"],"id":["#ff0000","#fff"],"ky":["#012169","#c8102e"],"iq":["#cd1125","#017b3d"],"kn":["#009739","#c8102e"],"hu":["#477050","#ce2939"],"ee":["#0072ce","#000"],"er":["#e4002b","#43b02a"],"fi":["#003580","#fff"],"gm":["#ce1126","#0c1c8c"],"sh":["#012169","#c8102e"],"ps":["#009639","#ed2e38"],"pr":["#ee0000","#0044ff"],"si":["#0000ff","#ffff00"],"pe":["#d91023","#fff"],"qa":["#8a1538","#fff"],"gl":["#c8102e","#fff"],"es":["#ad1519","#fabd00"],"ht":["#d21034","#00209f"]});
  const juryPalettes={ee:['#0072ce','#000'],pl:['#fff','#dc143c'],si:['#0000ff','#d00']};
  const flagColours=id=>juryPalettes[id]||palettes[id]||['#123bf3','#ef008f'];
  const publicFlagColours=id=>id==='de'?['#df0000','#ffce00']:id==='pl'?['#fff','#e00000']:flagColours(id);
  return Object.freeze({publicRankPlan,publicRankFrames,publicFlagColours,flagColours,barFrames,boardLayers,boardEdgeFrames,boardAwardFrames,twelveSweepFrames,completionFrames,countryFrames,countryTiming,countryColours,publicFrames,timing,publicTiming,wipeFrames,rowFrames,twelveFrames});
});
