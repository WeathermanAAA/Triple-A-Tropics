// UA:PBC 2017, RTP 2018 and KAN 2019. Every track uses elapsed broadcast
// time, including the handover, so a paused frame never changes underneath.
(function(root){
  'use strict';
  const timing={
    '2017':{duration:560,swap:0},'2018':{duration:1720,swap:1200},
    '2019':{duration:4880,swap:3840}
  };
  const has=theme=>Object.hasOwn(timing,theme);
  function element(parent,cls,tag='div'){
    const el=document.createElement(tag);
    el.className=cls;
    parent.append(el);
    return el;
  }
  const ramp=(ms,a,b)=>Math.min(1,Math.max(0,(ms-a)/(b-a)));
  const smooth=t=>t*t*(3-2*t);
  // Native-frame samples, interpolated on the same clock as the board.
  // Keep the tangent continuous at each sample and stop at extrema.
  function sample(track,ms){
    let i=0;
    while(i<track.length-2&&ms>track[i+1][0])i++;
    const a=track[i],b=track[i+1],dt=b[0]-a[0],t=ramp(ms,a[0],b[0]);
    const value=[];
    for(let k=1;k<a.length;k++){
      function slope(j){
        const p=track[j-1],q=track[j],r=track[j+1];
        return !p||!r||(q[k]-p[k])*(r[k]-q[k])<=0?0:(r[k]-p[k])/(r[0]-p[0]);
      }
      value.push(a[k]+(b[k]-a[k])*smooth(t)+dt*t*(1-t)*((1-t)*slope(i)-t*slope(i+1)));
    }
    return value;
  }
  function random(seed){
    // Independent of contest generation. No random calls during playback.
    return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  }
  function bitmap(w,h){
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    return c;
  }
  function surface(layer,mobile){
    const aspect=mobile?layer.clientHeight/layer.clientWidth||2:9/16;
    // Scale both axes together on long mobile boards. Capping only the
    // height stretches the bokeh into vertical streaks when the list grows.
    const width=Math.max(1,Math.min(mobile?1080:1920,Math.floor(4096/aspect),
      Math.round((layer.clientWidth||1280)*(root.devicePixelRatio||1))));
    const canvas=bitmap(width,Math.round(width*aspect));
    layer.append(canvas);
    const ctx=canvas.getContext('2d');
    if(!ctx?.createRadialGradient)return null;
    ctx.setTransform(width/1920,0,0,width/1920,0,0);
    return {ctx,h:aspect*1920};
  }
  function disc(size,stops){
    const c=bitmap(size,size),ctx=c.getContext('2d'),r=size/2;
    const g=ctx.createRadialGradient(r,r,0,r,r,r);
    for(const [t,colour] of stops)g.addColorStop(t,colour);
    ctx.fillStyle=g;ctx.fillRect(0,0,size,size);
    return c;
  }
  // Kyiv, 98.84–99.40. A curved lattice of opening squares.
  // Clip the previous artwork itself so the holes show live incoming video.
  let serial=0;
  function kyiv({stage,layer,mobile}){
    const outgoing=element(layer,'kyiv-outgoing');
    // Hold the frame already on air. Returning to the poster changes the
    // positions of the beads a frame before any of the apertures open.
    const film=stage.querySelector('.kyiv-background');
    if(!mobile&&film?.readyState>=2&&film.videoWidth){
      const still=bitmap(film.videoWidth,film.videoHeight);
      still.className='kyiv-background';
      still.getContext('2d').drawImage(film,0,0);
      outgoing.append(still);
    }
    for(const source of [stage.querySelector('.broadcast-content'),stage.querySelector('.broadcast-bottom')]){
      if(!source)continue;
      const board=source.querySelector('.scoreboard');
      const trim=board&&(mobile||stage.classList.contains('roster-overflow'));
      const copy=source.cloneNode(!trim);
      if(trim){
        // On phones the unchanged live rows stay underneath the two caller
        // panels. Keep their layout space without cloning hundreds of flags.
        for(const child of source.children){
          if(child!==board){copy.append(child.cloneNode(true));continue;}
          const windowCopy=board.cloneNode(false);
          copy.append(windowCopy);
          if(mobile)continue;
          // On a scrolling desktop only the old visible ranks are on air.
          // Preserve the full scroll range for a ballot near the bottom.
          const {top,bottom}=board.getBoundingClientRect();
          const extent=element(windowCopy,'kyiv-scroll-extent');
          extent.style.height=board.scrollHeight+'px';
          for(const row of board.children){
            const rect=row.getBoundingClientRect();
            if(rect.bottom>=top&&rect.top<=bottom)windowCopy.append(row.cloneNode(true));
          }
        }
      }
      copy.removeAttribute('id');
      for(const el of copy.querySelectorAll('[id]'))el.removeAttribute('id');
      for(const el of copy.querySelectorAll('video'))el.remove();
      outgoing.append(copy);
      if(board)copy.querySelector('.scoreboard').scrollTop=board.scrollTop;
    }
    if(!document.createElementNS)return;
    const svg=name=>document.createElementNS('http://www.w3.org/2000/svg',name);
    const mask=svg('svg'),clip=svg('clipPath'),path=svg('path');
    mask.setAttribute('width',0);mask.setAttribute('height',0);
    clip.id='kyiv-grid-'+(++serial);
    clip.setAttribute('clipPathUnits','objectBoundingBox');
    clip.append(path);mask.append(clip);layer.append(mask);
    outgoing.style.clipPath='url(#'+clip.id+')';
    // Four 25 fps cuts (61.28, 98.84, 152.04 and 199.36). The outer
    // ribbons curl back at the top corners. Fit the grid once per wipe,
    // then move only the cut points on the sides of each cell.
    const aspect=layer.clientHeight/layer.clientWidth||2;
    function node(u,v){
      if(mobile)return [.5+u*.115+v*.03,.5+(v*.115-u*.03)/aspect];
      const uu=u*u,uv=u*v,vv=v*v;
      return [
        (477.7724+52.69445*u+10.21573*v+.143744*uu-1.40348*uv-.003124*vv
          -.054370*uu*u-.002714*uu*v-.112268*u*vv-.013490*vv*v
          +.0000944*uu*uu+.0007118*uu*uv+.0001806*uu*vv-.0004415*uv*vv-.0003358*vv*vv)/960,
        (438.3513-10.38965*u+51.94699*v+.851882*uu+.280877*uv+.132598*vv
          +.011416*uu*u-.043470*uu*v+.025976*u*vv-.052178*vv*v
          -.0007043*uu*uu+.0000374*uu*uv-.0022514*uu*vv+.0003289*uv*vv-.0008143*vv*vv)/540
      ];
    }
    // Time at which adjacent apertures touch. The lower left leads,
    // the upper right is last. Leave 145 ms for the last diamond to close.
    function halfTime(x,y){
      const a=2*x-1,b=2*y-1;
      return Math.min(415,267.36+120*a-15.78*b+6.67*a*a+4.41*a*b-.36*b*b
        +10.48*a*a*a+2.89*a*a*b+11.04*a*b*b+2.74*b*b*b);
    }
    const cells=[],rows=mobile?Math.ceil(aspect*4.6)+4:16;
    // During the link a phone changes only the caller and its footer.
    // Skip the empty area, leaving a full cell above the visible edge.
    const air=mobile&&outgoing.querySelector('.on-air');
    const firstY=air?(air.getBoundingClientRect().top-layer.getBoundingClientRect().top
      -.16*layer.clientWidth)/layer.clientHeight:-.12;
    const corner=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];
    // A tall roster needs the grid centred on each tilted scan line.
    // Otherwise the upper-right and lower-left corners run out of cells.
    const span=mobile?6:12;
    const point=(x,y)=>Math.round(x*1e5)+','+Math.round(y*1e5)+' ';
    for(let v=-rows;v<=(mobile?rows:5);v++)for(let i=-span;i<=span;i++){
      const u=mobile?i-Math.round(v*.03/.115):i;
      const [x,y]=node(u,v);
      if(x<-.11||x>1.11||y<firstY||y>1.12)continue;
      const points=corner.map(([a,b])=>node(u+a,v+b));
      const mid=points.map(([px,py],i)=>[(px+points[(i+1)%4][0])/2,(py+points[(i+1)%4][1])/2]);
      const closed='M'+points.map(([px,py])=>point(x+(px-x)*1.016,y+(py-y)*1.016)).join('')+'Z';
      cells.push({x,y,points,mid,half:halfTime(x,y),closed});
    }
    // Integer coordinates keep SVG parsing light. A fractional overlap
    // closes antialiasing cracks while adjacent cells still share sides.
    path.setAttribute('transform','scale(.00001)');
    let last;
    return ms=>{
      if(ms===last)return;
      last=ms;
      let d='';
      for(const {x,y,points,mid,half,closed} of cells){
        if(ms<=0||ms<=half-145){d+=closed;continue;}
        if(ms>=half+145)continue;
        // Fit the measured opening and closure with a smooth, symmetric
        // curve. Start fully opaque even in the cells off the left edge.
        const r=(ms-half)/160;
        const t=Math.max(0,Math.min(ms/160,.5+r*(.7456+r*r*(-.3796+.1769*r*r))));
        if(t>=1)continue;
        const s=1.016*Math.min(1,2-2*t),cut=Math.min(1,t*2);
        d+='M';
        for(let i=0;i<4;i++){
          const a=points[i];
          for(let j=t<.5?-1:0;j<=0;j++){
            const b=mid[(i+j+4)%4];
            d+=point(x+(a[0]-x+(b[0]-a[0])*cut)*s,y+(a[1]-y+(b[1]-a[1])*cut)*s);
          }
        }
        d+='Z';
      }
      path.setAttribute('d',d);
    };
  }
  // Lisbon, 109.32–111.04. The little lights climb first. One enormous
  // defocused disc passes from below the left edge to above the right.
  function lisbon({layer,mobile}){
    const view=surface(layer,mobile);
    if(!view)return;
    const {ctx,h}=view,rng=random(2018);
    // Track the first solid rim independently from the softer peach halo.
    // The centre rises ~300 px per frame through the middle of this shot.
    const big=disc(768,[
      [0,'#f3e6d3'],[.6,'#f7e9d6'],[.73,'#f6e6d2'],[.77,'#f3decb'],
      [.81,'#f9d8caeb'],[.835,'#f9cdc8dc'],[.848,'#f9c6c7ca'],[.861,'#f9bec7b0'],
      [.873,'#f9c2d08d'],[.886,'#f9c5d663'],[.899,'#fac9d83a'],[.924,'#efc0d510'],[.96,'#e998e300']
    ]);
    const rose=disc(512,[[0,'#ff6f8a'],[.7,'#ff6283'],[.825,'#fc6f90c8'],[1,'#e998e300']]);
    const warm=disc(128,[[0,'#fff1da'],[.72,'#ffebdc'],[.82,'#f5bfbe7c'],[1,'#ffc4d100']]);
    const glint=disc(96,[[0,'#fff'],[.11,'#fff'],[.28,'#fff9dd62'],[1,'#fff6e400']]);
    const cool=disc(72,[[0,'#fff'],[.15,'#4ef4ffba'],[1,'#365aff00']]);
    const haze=disc(192,[[0,'#3898e24b'],[1,'#3150bb00']]);
    const bloom=disc(160,[[0,'#ffabbe72'],[.68,'#ffa3ad58'],[1,'#ff97b000']]);
    const violet=disc(96,[[0,'#abb6ff'],[.72,'#8e9bffbf'],[1,'#7b83fa00']]);
    const lemon=disc(32,[[0,'#fff'],[.36,'#fff89c'],[.52,'#fce65cbd'],[1,'#e4ca3200']]);
    // Two banks of fine points are in focus on the first frame. The warm
    // points drift outwards independently as the camera loses focus.
    const dust=Array.from({length:320},(_,i)=>{
      const left=i<134;
      return {x:(left?550:1610)+(rng()+rng()-1)*355,y:(left?900:940)+(rng()+rng()-1)*195,
        dx:24+80*rng(),dy:(left?-1:1)*(20+56*rng()),size:3+rng()**3*15,
        end:310+360*rng(),alpha:.26+rng()*.7,sprite:i%3?cool:glint};
    });
    const sparks=[[561,889,31,-25],[617,891,25,-26],[467,940,28,-19],[623,914,26,-23],
      [1317,986,50,20],[1590,973,42,17],[1632,893,47,23],[1715,986,51,12],[1514,868,40,18]];
    // In, bright, dim, gone, x/y at peak and fade, diameter, peak.
    const flares=[
      [220,320,520,660,1108,734,1100,750,60,.91,cool],
      [510,640,880,1000,1497,610,1475,652,78,.96,cool],
      [640,760,1040,1150,1200,855,1225,877,80,.87,cool],
      [980,1080,1280,1380,1228,882,1239,886,222,.94,glint],
      [1030,1160,1280,1390,1435,705,1435,732,386,1,glint],
      [1310,1400,1670,1720,1679,155,1531,34,141,.94,glint],
      [1310,1400,1660,1720,1337,265,1392,251,64,.83,glint]
    ];
    // These defocused lights cross the main rim independently. Keep the
    // clusters on the right and let each light refocus at its own pace.
    // In, bright, dim, gone, initial x/y, final x/y, diameter, peak.
    const near=[
      [190,330,552,775,1466,1011,1375,1000,107,1],
      [216,288,605,824,1712,1015,1614,913,54,1],
      [380,526,593,795,1193,1058,952,984,105,1],
      [728,834,870,1010,976,994,840,940,99,.98],
      [650,752,795,897,1773,1075,1775,1006,127,.95],
      [822,919,967,1085,1775,1029,1776,966,123,.85],
      [753,888,1016,1267,1643,918,1773,945,110,.72],
      [795,933,1276,1405,1724,788,1940,447,235,1],
      [1060,1230,1286,1436,1742,990,1809,846,125,.44],
      [1210,1344,1366,1450,1778,928,1802,854,124,1],
      [1470,1570,1610,1710,1802,846,1812,779,121,.46],
      [1220,1350,1377,1490,1574,914,1554,890,49,1],
      [1520,1600,1635,1710,1552,900,1534,896,46,.83],
      [760,1040,1240,1480,940,1005,724,873,99,.32],
      [1032,1250,1320,1490,954,1022,1456,960,108,.44],
      [1006,1270,1340,1560,528,811,406,441,62,.24],
      [1240,1340,1372,1550,982,713,1069,580,58,.34],
      [1350,1470,1510,1632,1660,198,1532,-90,508,.33,bloom],
      [746,876,980,1120,656,820,597,776,101,.28,violet],
      [874,1050,1130,1260,1616,895,1736,777,89,.36,violet],
      [1260,1360,1630,1720,649,882,585,785,99,.27,violet],
      [975,1100,1240,1430,1665,704,1492,438,68,.27,violet],
      [1350,1490,1620,1720,1032,721,959,649,54,.38,violet]
    ];
    // x/y, solid radius and intensity of the trailing top-right wash.
    const path=[
      [940,196,2690,1020,1],[1000,365,2170,1020,1],[1040,470,1840,919,1],[1080,562,1490,932,1],
      [1120,648,1222,995,1],[1160,746,923,1009,1],[1200,843,618,980,1],[1240,955,327,954,1],
      [1280,1046,43,954,1],[1320,1141,-197,947,1],[1360,1227,-403,954,.924],
      [1400,1303,-634,935,.56],[1440,1377,-836,921,.15],[1480,1453,-1030,919,0]
    ];
    const scale=Math.max(1,h/1080);
    function paint(sprite,x,y,size,alpha){
      ctx.globalAlpha=alpha;
      ctx.drawImage(sprite,x-size/2,y-size/2,size,size);
    }
    return ms=>{
      ctx.clearRect(0,0,1920,h);
      const hazeLevel=smooth(ramp(ms,260,1000))*(1-ramp(ms,1340,1720));
      ctx.globalAlpha=hazeLevel;
      ctx.drawImage(haze,-50,h*(.72-ms*.00020),2380,1100*scale);
      const pulse=(inAt,peak,fade,out)=>smooth(ramp(ms,inAt,peak))*(1-smooth(ramp(ms,fade,out)));
      paint(bloom,1475-.055*ms,h*(1.25-.00048*ms),520,pulse(750,947,1240,1420));
      if(ms>940&&ms<1480){
        const [x,y,r,a]=sample(path,ms);
        // The handoff lands under the solid core at frame 30. On tall
        // boards the lowest and highest rows must both be inside it.
        const radius=mobile?r*Math.hypot(1920,h)/2203*1.28:r;
        const diameter=2*radius/.81,cy=h*.5+(y-540)*scale;
        // Tint the exit as it thins, preserving the measured opacity.
        const blush=.5*a*smooth(ramp(ms,1310,1410));
        paint(big,x,cy,diameter,(a-blush)/(1-blush));
        if(blush)paint(rose,x,cy,diameter,blush);
      }
      // A pale blue reflection adds light over the wash. Source-over
      // otherwise leaves dark blue spots on the cream centre.
      for(const [start,peak,fade,end,x,y,x2,y2,size,alpha,sprite=warm] of near){
        if(ms<=start||ms>=end)continue;
        const p=(ms-start)/(end-start);
        if(sprite===violet)ctx.globalCompositeOperation='screen';
        paint(sprite,x+(x2-x)*p,h*(y+(y2-y)*p)/1080,size,alpha*pulse(start,peak,fade,end));
      }
      ctx.globalCompositeOperation='screen';
      if(ms<880){
        for(const p of dust){
          if(ms>=p.end)continue;
          paint(p.sprite,p.x+p.dx*ms/480,(p.y+p.dy*ms/480)*h/1080,p.size,p.alpha*(1-smooth(ms/p.end)));
        }
        sparks.forEach(([x,y,dx,dy],i)=>{
          const alpha=1-smooth(ramp(ms,260+i*50,560+i*40));
          if(alpha)paint(lemon,x+dx*ms/480,(y+dy*ms/480)*h/1080,9+2*(i%4),alpha);
        });
      }
      for(const [start,peak,fade,end,x,y,x2,y2,size,alpha,sprite] of flares){
        if(ms<=start||ms>=end)continue;
        const p=(ms-peak)/(fade-peak);
        paint(sprite,x+(x2-x)*p,(y+(y2-y)*p)*h/1080,size,alpha*pulse(start,peak,fade,end));
      }
      ctx.globalCompositeOperation='source-over';
    };
  }
  // Tel Aviv. Sample the real country silhouette once, then move the
  // points with a shared camera, retaining independent scintillation.
  function countryLights(id,rng){
    const outline=root.ESCTelAvivMap?.countries[id];
    if(!outline||!root.Path2D)return [];
    const c=bitmap(241,241),ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.fill(new Path2D(outline));
    const pixels=ctx.getImageData(0,0,241,241).data,land=[];
    let left=240,top=240,right=0,bottom=0;
    for(let i=0;i<pixels.length/4;i++)if(pixels[4*i+3]){
      const x=i%241,y=Math.floor(i/241);
      land.push([x,y]);right=Math.max(right,x);bottom=Math.max(bottom,y);
      left=Math.min(left,x);top=Math.min(top,y);
    }
    if(!land.length)return [];
    return Array.from({length:Math.max(540,Math.min(1024,land.length/20))},()=>{
      const [x,y]=land[Math.floor(rng()*land.length)];
      return {x:x-(left+right)*.5,y:y-(top+bottom)*.5,phase:rng()*6.28,size:6+15*rng()**3};
    });
  }
  // The common coastline costs tens of milliseconds on a cold canvas.
  // Render a few thousand points per idle slice while this theme is on
  // air. An immediate handoff finishes that same deterministic sequence.
  let earth,coast,queued=false;
  function prepare(theme){
    if(theme!=='2019'||earth||queued||!root.ESCTelAvivMap||!root.Path2D)return;
    queued=true;
    const work=()=>{
      queued=false;
      if(document.documentElement.dataset.theme!=='2019'){coast=null;return;}
      if(!horizon(true))prepare(theme);
    };
    if(root.requestIdleCallback)root.requestIdleCallback(work,{timeout:250});
    else root.setTimeout(work,16);
  }
  function horizon(slice=false){
    if(earth)return earth;
    if(!coast)coast=buildHorizon();
    do{
      const next=coast.next();
      if(next.done){
        coast=null;
        earth=next.value;
        return earth;
      }
    }while(!slice);
  }
  function* buildHorizon(){
    const c=bitmap(2120,680),ctx=c.getContext('2d'),rng=random(19);
    if(!root.ESCTelAvivMap||!root.Path2D)return {sharp:c,soft:c};
    const map=bitmap(1440,720),g=map.getContext('2d',{willReadFrequently:true});
    g.fill(new Path2D(root.ESCTelAvivMap.land));
    const pixels=g.getImageData(0,0,1440,720).data;
    const light=disc(28,[[0,'#deffff'],[.17,'#63f5ff'],[.43,'#39acff88'],[1,'#168aff00']]);
    // Low grazing view. Compress the far coastline towards the horizon.
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<56000;i++){
      if(i%2400===0)yield;
      const x=2120*rng(),v=rng();
      const mx=Math.floor(800+(x-1060)*.22),my=Math.floor(80+201*v);
      const land=pixels[4*(my*1440+mx)+3];
      if(!land)continue;
      const y=47+(x-1060)**2*.000162+505*v*v+55*v+rng()*23;
      // Distance blur is baked once. Foreground pinpricks resolve below
      // the far rim, and stay out of the title's patch of negative space.
      const blur=1-smooth(ramp(v,.14,.38)),s=4+rng()**3*18+blur*20;
      const focus=smooth(ramp(x,666,920))*(1-smooth(ramp(x,1180,2030)));
      const edge=smooth(ramp(x,630,970))*(1-smooth(ramp(x,1250,1435)));
      ctx.globalAlpha=(.05+.28*focus)*(.18+rng())*(1-smooth(ramp(v,.24,.43+.53*edge)))
        *Math.min(1,v*6)*(1-.89*blur)*(1-.66*smooth(ramp(x,1340,1550)));
      ctx.drawImage(light,x,y,s,s);
    }
    const soft=bitmap(264,85);
    soft.getContext('2d').drawImage(c,0,0,264,85);
    return {sharp:c,soft};
  }
  function telaviv({stage,layer,voter,mobile}){
    const sky=element(layer,'link-sky'),edge=element(sky,'link-orbit'),view=surface(sky,mobile);
    const flash=element(sky,'link-flash'),title=element(layer,'link-title');
    // Malta 51.52s. Five vertical slices of the outgoing picture lose
    // contrast from the right. The caller later returns under a single
    // fading sky, without fading the points that have already landed.
    const ingress=[[0,0,0,0,0,0],[40,.21,.67,.85,.89,.96],[80,.75,.98,1,1,1],[120,1,1,1,1,1]];
    const reveal=[[3840,1],[3960,.89],[4080,.77],[4200,.63],[4320,.46],
      [4440,.33],[4560,.20],[4680,.11],[4760,.05],[4880,0]];
    const exposure=[[0,0],[40,.61],[80,.81],[120,.97],[160,1],[200,.96],
      [320,.74],[480,.44],[640,.16],[800,.052],[960,0]];
    const name=voter.name.toUpperCase().trim();
    // Break at a word boundary near the middle so long delegation
    // names do not shrink to a single long line and one orphaned word.
    let split=-1;
    if(name.length>10)for(let i=1;i<name.length-1;i++){
      if(name[i]===' '&&Math.abs(i-name.length/2)<Math.abs(split-name.length/2))split=i;
    }
    title.textContent=split<0?name:name.slice(0,split)+'\n'+name.slice(split+1);
    const length=Math.max(...title.textContent.split('\n').map(s=>s.length));
    title.style.fontSize=(mobile?10:6.7)+'cqw';
    const titleWidth=title.offsetWidth/layer.clientWidth||length*.055;
    const maxZoom=(mobile ? .86 : .71)/titleWidth;
    const meteor=element(layer,'link-meteor');
    const facet=element(meteor,'link-facet');
    const source=stage.querySelector('.points-tray'),tray=source?.cloneNode(true);
    if(tray){
      tray.removeAttribute('id');
      for(const chip of tray.children)chip.classList.remove('used');
      layer.append(tray);
    }
    const chips=tray?Array.from(tray.children):[];
    for(const chip of chips)chip.style.opacity=0;
    const rng=random(2019);
    const globe=view&&horizon(),lights=view&&countryLights(voter.id,rng);
    const sparks=Array.from({length:815},()=>({x:rng()*1920,y:rng(),r:3+Math.pow(rng(),5)*53,s:rng()}));
    const gold=view&&disc(36,[[0,'#fff'],[.14,'#fffee8'],[.32,'#ffeeb592'],[1,'#ffeba500']]);
    const glimmer=view&&disc(64,[[0,'#fffccc'],[.12,'#fff4cb90'],[.35,'#ffd9774a'],[1,'#ffcc4200']]);
    const blue=view&&disc(36,[[0,'#fff'],[.15,'#92feff'],[.4,'#48cdff88'],[1,'#1997fe00']]);
    // Malta at 51.52s. The camera pulls away steeply and continues
    // rising through the horizon as focus passes to the 12-point shard.
    // Columns are title left, baseline centre, type scale and map centre Y.
    const camera=[
      [320,-100,1070,1.92,1630],[440,0,850,1.69,1390],[600,135,750,1.39,1190],
      [800,229,683,1.20,1042],[1000,278,643,1.09,989],[1200,305,617,1.04,940],
      [1520,328,595,.99,864],[1840,339,583,.94,811],[2160,351,571,.91,762],
      [2480,369,553,.87,702],[2760,413,519,.77,629],[3000,456,472,.65,518],
      [3240,540,400,.44,378],[3400,601,341,.3,315]
    ];
    // The triangle reaches a turning point near x=960, opens out, then
    // races *back* to the left. It becomes the leading plate in one frame.
    const shard=[
      [2160,665,824,-45,24],[2400,764,838,22,33],[2600,852,847,86,36],
      [2800,910,872,162,36],[3000,953,905,243,41],[3080,957,921,256,47],
      [3160,912,941,241,56],[3200,879,947,240,60],[3240,833,952,240,66],
      [3280,765,957,240,74],[3320,652,958,240,90]
    ];
    // Left edge of 12, right edge of 1, stride and stride increment.
    // Starting from the right, the blue tiles accelerate *individually*
    // from behind 12. The spacing peaks around 3560 before closing up.
    const edges=[
      [3280,723,813,104,0],[3320,607,740,106,0],[3360,509,750,108,0],
      [3400,415,766,113,0],[3440,351,785,115.5,-1],[3480,304,807,119,-1.2],
      [3520,269,829,120,-1.3],[3560,241,852,120,-.2],[3640,199,893,117.5,1.3],
      [3720,160,944,113.5,1.4],[3840,139,982,109.2,1.25],[3960,127,1012,106,1.2],
      [4080,120,1035,104,1],[4200,120,1052,102.1,.89],[4320,120,1069,100.8,.57],
      [4440,120,1077,99.9,.45],[4560,120,1084,98.8,.25],[4680,120,1087,98.2,.14],
      [4760,120,1090,97.8,0]
    ];
    const clouds=Array.from({length:135},()=>({x:rng()*2240-160,y:rng(),radius:25+169*rng(),speed:rng()}));
    const mist=view&&disc(96,[[0,'#65ecff88'],[.24,'#46a1ff4d'],[1,'#105eff00']]);
    const bokeh=view&&disc(64,[[0,'#34c1ffbf'],[.54,'#276cdf70'],[1,'#105eff00']]);
    const dust=Array.from({length:140},()=>({x:rng()**2,y:rng(),s:rng()}));
    // The gold facets rise with the silhouette until one breaks away.
    // The shards are physical solids, distinct from the halos around them.
    const facets=[[-108,-90,142,23],[119,-91,44,25],[-76,6,-34,14],
      [32,119,19,31],[116,111,42,9],[-9,-55,12,16]];
    const focus=[
      // ms, crest Y, sharp halo, depth blur, foreground dust
      [0,445,0,1,0],[320,439,.03,1,0],[800,397,.43,.48,0],
      [1200,377,.77,.22,0],[1600,349,.92,0,0],[2100,338,.92,0,.05],
      [2420,305,.88,.24,.21],[2620,284,.71,.66,.41],[2850,246,.37,.99,.65],
      [3180,215,.04,1,.84],[3360,190,0,1,1]
    ];
    function particles(ms,pose){
      const {ctx,h}=view;
      const pull=ramp(ms,280,3180),withdraw=smooth(ramp(ms,2140,3210));
      const stars=smooth(ramp(ms,0,112))*(1-smooth(ramp(ms,246,1140)));
      const zoom=pose[2]*1.13*(mobile?2:1);
      const [crest,alpha,blur,dustLevel]=sample(focus,ms);
      ctx.clearRect(0,0,1920,h);
      ctx.globalCompositeOperation='lighter';
      if(alpha>0){
        const w=(2290-365*pull)*(mobile?1.48:1),y=h*crest/1080;
        if(blur<1){
          ctx.globalAlpha=alpha*(1-blur);
          ctx.drawImage(globe.sharp,960-w*.5,y,w,w*.32);
        }
        if(blur>0){
          ctx.globalAlpha=alpha*blur;
          ctx.drawImage(globe.soft,960-w*.5,y,w,w*.32);
        }
      }
      if(stars>0){
        const rush=1-smooth(ramp(ms,210,675));
        for(const p of clouds){
          const radius=p.radius*(1+stars);
          ctx.globalAlpha=.39*stars;
          ctx.drawImage(mist,p.x+p.speed*stars*170-radius,p.y*h-radius,radius*2,radius*2);
        }
        // An inward rush of short streaks resolves to pinpoints over
        // about nine frames. Stretch the glints along their own radius.
        for(const p of sparks){
          const depth=stars*p.s;
          const u=(p.x-704)*(1+depth*.70),v=(p.y-.32)*(1+depth*.7)*h;
          const x=u+704,y=v+.32*h,s=p.r*(.23+stars);
          if(x<-s||x>1920+s||y<-s||y>h+s)continue;
          ctx.globalAlpha=stars*(.32+.68*p.s);
          if(p.s>.58&&rush>0){
            ctx.save();
            ctx.translate(x,y);
            ctx.rotate(Math.atan2(v,u));
            const width=s+58*rush*p.s;
            ctx.drawImage(p.s>.94?gold:blue,-width*.5,-s*.5,width,s);
            ctx.restore();
          }else ctx.drawImage(p.s>.94?gold:blue,x-s*.5,y-s*.5,s,s);
        }
      }
      if(dustLevel>0){
        for(const p of dust){
          const x=p.x*1660-260+145*dustLevel,y=h*(.98-p.y*(.25+.4*p.x));
          const s=7+67*p.s**4*(1-p.x);
          ctx.globalAlpha=dustLevel*(.12+.47*p.s);
          ctx.drawImage(p.s>.6?bokeh:blue,x,y,s,s);
        }
      }
      const x=mobile?855:589+66*pull;
      const y=mobile?h*.52+(pose[3]-525)*1.84:pose[3]-10;
      const strength=ramp(ms,555,930)*(1-smooth(ramp(ms,2300,3400)));
      if(!strength)return;
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(.42+.36*pull);
      ctx.scale(1.26*zoom,.98*zoom);
      for(const p of lights){
        const size=p.size*(1+withdraw*.67);
        ctx.globalAlpha=(.48+.29*Math.sin(p.phase+ms*.009))*strength;
        ctx.drawImage(gold,p.x-size*.5,p.y-size*.5,size,size);
      }
      ctx.restore();
      ctx.fillStyle='#fff6cd';
      for(const [u,v,a,s] of facets){
        ctx.save();ctx.translate(x+u*zoom,y+v*zoom);
        ctx.rotate(a/57.296+ms*.0006);ctx.scale(zoom*s,zoom*s);
        ctx.globalAlpha=strength*.63;
        ctx.drawImage(glimmer,-1.52,-1.52,3.04,3.04);
        ctx.globalAlpha=strength;
        ctx.beginPath();ctx.moveTo(-.22,.4);ctx.lineTo(.49,.1);ctx.lineTo(-.13,-.65);ctx.fill();
        ctx.restore();
      }
    }
    return ms=>{
      const pose=sample(camera,ms);
      if(ms<120){
        const stops=sample(ingress,ms).map((a,i)=>'rgba(0,0,0,'+a+') '+(10+20*i)+'%');
        sky.style.maskImage='linear-gradient(90deg,'+stops.join(',')+')';
      }else if(sky.style.maskImage)sky.style.maskImage='';
      const [fade]=sample(reveal,ms);
      sky.style.opacity=fade;
      edge.style.opacity=smooth(ramp(ms,1450,3420));
      flash.style.opacity=sample(exposure,ms)[0];
      if(view&&fade)particles(ms,pose);
      title.style.opacity=ramp(ms,300,535)*(1-smooth(ramp(ms,2420,3020)));
      const scale=Math.min(pose[2],maxZoom);
      const titleX=mobile?Math.min(98-96*titleWidth*scale,17+(pose[0]-328)/24):(pose[0]-5)/19.2;
      const titleY=mobile?47+(pose[1]-590)/17:(pose[1]+8)/10.8;
      title.style.transform='translate('+titleX+'cqw,'+(titleY-50)+'%) scale('+scale*.956+','+scale*1.035+')';
      const [x,y,angle,width]=sample(shard,ms);
      meteor.style.opacity=ramp(ms,2160,2400)*(1-ramp(ms,3300,3320));
      // The rotating triangle broadens into a five-sided facet over the
      // last five frames. Shorten the tip before it becomes the gold box.
      const turn=smooth(ramp(ms,3100,3320));
      if(turn){
        const shoulder=50*turn;
        facet.style.clipPath='polygon(50% 0,'+(50+shoulder)+'% '+(38*turn)+'%,100% 100%,0 100%,'+(50-shoulder)+'% '+(38*turn)+'%)';
      }
      const height=mobile?'calc(var(--link-height,60svh) * '+(y/1080)+')':y/19.2+'cqw';
      const shardX=mobile?9+(x-120)*1.62/19.2:x/19.2;
      const rotation=angle-(ms>=3160?240:0);
      meteor.style.transform='translate('+shardX+'cqw,'+height+') translate(-50%,'+(-66.66667+16.66667*turn)+'%) rotate('+rotation+'deg) scale('+width/36+','+width/36*(1-.33*turn)+')';
      if(!chips.length)return;
      if(ms>205&&!tray.classList.contains('link-rail-open'))tray.classList.add('link-rail-open');
      if(ms<=3280)return;
      const [lead,tail,stride,step]=sample(edges,ms);
      const opacity=ramp(ms,3290,3320)*(mobile?1-smooth(ramp(ms,4190,4510)):1);
      for(const [i,chip] of chips.entries()){
        const left=i===9?lead:tail-89.8-i*stride-i*(i-1)*.5*step;
        if((i!==9&&left<=lead)||(ms>3840&&source.children[i]?.classList.contains('used'))){
          chip.style.opacity=0;continue;
        }
        const offset=left-(120+(9-i)*97.8);
        chip.style.opacity=opacity;
        chip.style.transform='translateX('+offset/19.2+'cqw)';
      }
    };
  }
  async function play(args){
    const {stage,theme,clock,handoff}=args;
    if(!has(theme)||clock.reduced){handoff();return true;}
    const {duration,swap}=timing[theme];
    const layer=element(stage,'jury-link modern-link link-'+theme);
    layer.setAttribute('aria-hidden','true');
    try{
      const draw=({'2017':kyiv,'2018':lisbon,'2019':telaviv})[theme]({...args,layer});
      draw?.(0);
      // Lisbon's handoff has to share a paint with the centre of the disc.
      // At high rates a separate finished promise can lead the canvas by
      // an entire refresh. Sample the covered pose even on a skipped frame.
      if(theme==='2018'){
        let switched=false;
        return await clock.animate(layer,[],{duration,commitStyles:false,onFrame:ms=>{
          if(!switched&&ms>=swap){
            switched=true;
            draw?.(swap);
            handoff();
          }else draw?.(ms);
        }});
      }
      const change=async()=>{
        if(swap&&!await clock.animate(layer,[],{duration:swap,commitStyles:false}))return false;
        handoff();
        return true;
      };
      const results=await Promise.all([clock.animate(layer,[],{duration,onFrame:draw,commitStyles:false}),change()]);
      return results.every(Boolean);
    }finally{layer.remove();}
  }
  root.ESCModernLinks=Object.freeze({play,has,prepare});
})(typeof window==='undefined'?globalThis:window);
