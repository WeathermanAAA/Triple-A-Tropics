/* Copenhagen, DR 2014. Clip times and measured anchors are in TIMING.txt.
   All positions below are in a 640 × 360 camera frame. Only the glass and
   light move independently of the camera. No draw loop for the coast mesh. */
(function(root){
  'use strict';
  const rad=Math.PI/180, {sin,cos,sqrt}=Math;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const layer=(parent,name,tag='div')=>{
    const item=document.createElement(tag);
    item.className=name;parent.append(item);return item;
  };
  // Interpolate the measured poses without a velocity kink at each key.
  // A flat key or a change in direction must stay inside its two endpoints.
  function slope(a,b,c,k){
    const incoming=(b[k]-a[k])/(b[0]-a[0]),outgoing=(c[k]-b[k])/(c[0]-b[0]);
    return incoming*outgoing>0?2*incoming*outgoing/(incoming+outgoing):0;
  }
  function frame(t,keys){
    if(t<=keys[0][0])return keys[0].slice(1);
    for(let i=1;i<keys.length;i++){
      const a=keys[i-1],b=keys[i];
      if(t>b[0])continue;
      const dt=b[0]-a[0],u=(t-a[0])/dt;
      return a.slice(1).map((v,k)=>{
        const d=b[k+1]-v;
        const m=keys[i-2]?dt*slope(keys[i-2],a,b,k+1):d;
        const n=keys[i+1]?dt*slope(a,b,keys[i+1],k+1):d;
        return v+d*u*u*(3-2*u)+u*(1-u)*(m*(1-u)-n*u);
      });
    }
    return keys.at(-1).slice(1);
  }

  // A pinhole camera looking down at a sphere. Resolve the tangent plane
  // at the selected capital against the camera axis, then project both
  // city lights and coasts through the same lens. Reject the back surface.
  function camera(id){
    // On the Germany call the lens centres on the interior, with
    // Berlin visible above and to the right. Keep every other approach
    // anchored to the delegation's actual location, even for islands.
    const [lon,lat]=id==='de' ? [9.59,51.38] : root.ESCLiverpoolV2Geography.locations[id]||[12.57,55.68];
    const east=lon>19&&lon<95,roll=east?-14:6;
    const [x,y,cx,cy,radius]=east?[320,229,635,1054,1042]:[300,211,781,1072,1092];
    const d=east?1.16:1.14,f=sqrt(d*d-1),r=Math.hypot(cx-x,cy-y),q=r/radius;
    const beta=Math.asin(d*q/sqrt(f*f+q*q))-Math.atan2(q,f);
    const rx=(x-cx)/r,ry=(y-cy)/r,c=cos(beta),s=sin(beta);
    const cl=cos(lat*rad),sl=sin(lat*rad),heading=(east?9:15)*rad,a=cos(heading),b=sin(heading);
    function project(longitude,latitude){
      const dl=(longitude-lon)*rad,phi=latitude*rad,m=cos(phi),z0=m*cos(dl);
      const h=sin(phi),normal=z0*cl+h*sl;
      if(normal<.70)return null;
      const e=m*sin(dl),n=h*cl-z0*sl;
      const dx=e*a+n*b,dy=e*b-n*a;
      const u=rx*dx+ry*dy,v=rx*dy-ry*dx;
      const depth=normal*c-u*s;
      if(depth<1/d)return null;
      const k=radius*f/(d-depth),j=normal*s+u*c;
      return [cx+k*(rx*j-ry*v),cy+k*(ry*j+rx*v)];
    }
    return {id,project,cx,cy,radius,x,y,roll,east,lon,lat};
  }

  // Some large countries straddle the limb. Clip their coast to the
  // visible hemisphere and follow the rim across each hidden stretch.
  // A straight line between the two crossings would cut through the map.
  function traceLand(brush,view,ring){
    const {cx,cy,radius,project}=view;
    const points=ring.map(([lon,lat])=>project(lon,lat));
    const first=points.findIndex(Boolean);
    if(first<0)return;
    function crossing(inside,outside){
      let [x,y]=ring[inside],[u,v]=ring[outside],point=points[inside];
      for(let i=0;i<10;i++){
        const a=(x+u)/2,b=(y+v)/2,p=project(a,b);
        if(p){x=a;y=b;point=p;}else{u=a;v=b;}
      }
      return Math.atan2(point[1]-cy,point[0]-cx);
    }
    let exit;
    brush.moveTo(...points[first]);
    for(let i=1;i<=points.length;i++){
      const k=(first+i)%points.length,prev=(k+points.length-1)%points.length;
      if(!points[k]){
        if(points[prev])exit=crossing(prev,k);
        continue;
      }
      if(!points[prev]){
        const enter=crossing(k,prev);
        brush.arc(cx,cy,radius,exit,enter,sin(enter-exit)<0);
      }
      brush.lineTo(...points[k]);
    }
    brush.closePath();
  }

  // Restore the coordinates of the shared Natural Earth outlines. Bake
  // the light once, on a smaller diffuse plate, so the illuminated land
  // and the fine coastline move through the same camera on every frame.
  function countryLight(pen,view,margin){
    const atlas=root.ESCTelAvivMap,grid=atlas?.grid?.[view.id];
    if(!grid)return;
    const [west,north,dx,dy]=grid;
    const mask=document.createElement('canvas');
    mask.width=352;mask.height=180+margin;
    const brush=mask.getContext('2d');
    brush.setTransform(.5,0,0,.5,16,margin/2);
    brush.beginPath();
    for(const part of atlas.countries[view.id].split('M')){
      if(!part)continue;
      const ring=part.slice(0,-1).split(' ').map(pair=>{
        const [i,j]=pair.split(',');
        return [west+i*dx,north+j*dy];
      });
      traceLand(brush,view,ring);
    }
    brush.fillStyle=view.east?'#0558c7':'#112f9a';brush.fill();
    brush.clip();
    // Rows of cyan lights following the sloping face of the globe.
    const {x,y,east}=view;
    brush.translate(x,y);brush.rotate(east?-.26:.12);
    brush.globalCompositeOperation='lighter';
    for(let j=-41;j<37;j++){
      const step=3.35+j*.031;
      brush.fillStyle='rgba(55,180,255,'+(.59+.22*cos(j*.19))+')';
      for(let i=-84;i<84;i++)brush.fillRect(i*step,j*step,1.55,1.26);
    }
    // Blur in the small buffer, independently of the screen density.
    const soft=document.createElement('canvas');
    soft.width=mask.width;soft.height=mask.height;
    const ctx=soft.getContext('2d');
    ctx.filter='blur(4px)';ctx.drawImage(mask,0,0);
    pen.globalAlpha=east ? .42 : .28;pen.drawImage(soft,-32,-margin,704,mask.height*2);
    pen.globalAlpha=.10;pen.drawImage(mask,-32,-margin,704,mask.height*2);
    pen.globalAlpha=1;
  }

  function paint(canvas,view,margin){
    const pen=canvas.getContext('2d');
    if(!pen?.createRadialGradient||!root.ESCCopenhagenEarth)return;
    const {project,cx,cy,radius,x,y,east,lon,lat}=view;
    const {coasts,cities}=root.ESCCopenhagenEarth;
    const k=canvas.width/704;
    pen.setTransform(k,0,0,k,32*k,margin*k);
    let seed=324121;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function glow(ax,ay,size,colour,alpha=1){
      const g=pen.createRadialGradient(ax,ay,0,ax,ay,size);
      g.addColorStop(0,colour);g.addColorStop(.28,colour+'80');g.addColorStop(1,colour+'00');
      pen.globalAlpha=alpha;pen.fillStyle=g;pen.fillRect(ax-size,ay-size,2*size,2*size);pen.globalAlpha=1;
    }
    const body=pen.createRadialGradient(cx,cy,0,cx,cy,radius+80);
    for(const [p,col] of [[0,'#010108'],[.58,'#03051c'],[.82,'#030316'],[.926,'#070e25'],[.958,'#070d38'],
      [.984,'#131d83'],[.994,'#3f72f2'],[.9975,'#c8edff'],[1,'#edffff'],[1.002,'#474aff'],[1.012,'#101162'],[1.03,'#060622'],[1.065,'#02020c']]){
      body.addColorStop(p*radius/(radius+80),col);
    }
    pen.fillStyle=body;pen.fillRect(-32,-margin,704,360+2*margin);
    pen.globalCompositeOperation='lighter';
    glow(-6,313,225,'#830897',.63);
    if(east){
      glow(91,38,103,'#4987f6',.8);
      pen.save();pen.translate(106,74);pen.rotate(-.65);pen.scale(1,.48);
      glow(0,0,34,'#ff31da',.78);pen.restore();
    }
    glow(80,260,280,'#1d21c0',east ? .08 : .18);
    // Rim shafts are individually aligned with the curve of the Earth.
    for(let i=0;i<155;i++){
      const t=rad*(220+rand()*52),l=6+rand()**3*46;
      pen.save();pen.translate(cx+radius*cos(t),cy+radius*sin(t));
      pen.rotate(t);pen.scale(l,1+rand()*6);glow(.15,0,1,'#6d94ff',.045+rand()*.15);pen.restore();
    }
    pen.save();pen.beginPath();pen.arc(cx,cy,radius-1.5,0,Math.PI*2);pen.clip();
    countryLight(pen,view,margin);
    glow(x,y,148,'#173683',.14);
    // Slant the blue pools towards the horizon, keeping dark water
    // between the blooms. Bake them once into the moving coast plate.
    pen.save();pen.translate(x-(east?0:40),y);pen.rotate(east?-.23:-.4);pen.scale(1,east ? .73 : .55);
    for(let i=0;i<55;i++){
      const u=(rand()-(east ? .44 : .5))*(east?313:428),v=(rand()-.51)*223;
      glow(u,v,17+rand()*59,i%3?'#1d6fe1':'#095dff',.035+rand()*.135);
    }
    pen.restore();
    // The dot spacing and the light scatter fall away towards the limb.
    const rot=view.roll*rad;
    pen.save();pen.translate(x,y);pen.rotate(rot);
    // Taper the near edge of the mesh outside the wide shot. The
    // extended portrait camera can see several more rows below it.
    for(let row=-156;row<76;row++){
      pen.globalAlpha=clamp((76-row)/24);
      const scale=1/(1-row*.0064),z=3*scale,py=row*z*.85;
      pen.fillStyle='rgba(92,151,255,'+(.067+.083*scale)+')';
      for(let i=Math.floor(-400/z);i<400/z;i++){
        const px=i*z;
        if(px*px+py*py>146000)continue;
        pen.fillRect(px,py+.00032*px*px,1.15*scale,.43*scale);
      }
    }
    pen.restore();
    for(let i=0;i<6400;i++){
      const px=rand()*704-32,py=rand()*480-18;
      const sz=.24+.97*rand()**5;
      pen.fillStyle=i%5?'#7899ef':'#caeaff';
      pen.globalAlpha=.11+.85*rand()**2;
      pen.fillRect(px,py,sz,sz*.83);
    }
    pen.globalAlpha=1;
    // Night haze gathers just inland from the rim. Scatter luminous
    // pinpoints without changing the city or coastline coordinates.
    pen.save();pen.translate(cx,cy);
    const edge=pen.createRadialGradient(0,0,radius-82,0,0,radius);
    edge.addColorStop(0,'#003eb900');edge.addColorStop(.78,'#0059f827');edge.addColorStop(1,'#8adaff8a');
    pen.fillStyle=edge;pen.fillRect(-cx-32,-cy-margin,704,360+2*margin);
    for(let i=0;i<2400;i++){
      const a=rad*(224+rand()*46),r=radius-4-68*rand()**2;
      pen.fillStyle=i%5?'#6593ff54':'#caddff8e';
      pen.fillRect(r*cos(a),r*sin(a),.64+rand(),.55);
    }
    pen.restore();
    pen.beginPath();
    for(const strip of coasts){
      let active=false;
      for(let j=0;j<strip.length;j+=2){
        const point=project(strip[j]/100,strip[j+1]/100);
        if(!point){active=false;continue;}
        if(active)pen.lineTo(...point);else pen.moveTo(...point);
        active=true;
      }
    }
    for(const [size,col] of [[3,'#1289fe12'],[.86,'#1f94ff4b'],[.33,'#abfeffb0']]){
      pen.lineWidth=size;pen.strokeStyle=col;pen.stroke();
    }
    const nodes=[];
    for(const [lng,lt,rank] of cities){
      const p=project(lng/100,lt/100);
      if(!p||p[0]<-42||p[0]>682||p[1]<-28||p[1]>388)continue;
      nodes.push([...p,rank]);
    }
    // Fine local links between cities, with separate white cores and violet spill.
    pen.lineWidth=.36;pen.strokeStyle='#66b4ff39';pen.beginPath();
    const bright=nodes.filter(p=>p[2]>=10);
    // Pick a handful of real city lights to catch a blue-white glint
    // as the camera pulls back. Keep the text clear of the streaks.
    view.beacons=[];
    for(const [u,v] of bright){
      if(view.beacons.length<6&&u>38&&u<602&&v>42&&v<314&&Math.abs(v-y)>25&&
        view.beacons.every(([x,y])=>(x-u)**2+(y-v)**2>4900))view.beacons.push([u,v]);
      let dist=160**2,target;
      for(const o of bright){
        const r=(u-o[0])**2+(v-o[1])**2;
        if(r>9&&r<dist){target=o;dist=r;}
      }
      if(target){pen.moveTo(u,v);pen.lineTo(target[0],target[1]);}
    }
    pen.stroke();
    for(const [u,v,rank] of nodes){
      const power=clamp((rank-6)/7),pink=rand()>.76,hue=pink?'#ed147e':'#208df8';
      const w=(.28+power**2*(1.2+rand()*2.45))*(east ? .65 : 1);
      const near=Math.hypot(x-u,(y-v)*1.45)<188;
      pen.save();pen.translate(u,v);pen.rotate(rand()-.6);pen.scale(1,.58);
      glow(0,0,w*7,hue,(near ? .25 : .14)+.29*power);
      if(rank>=10)glow(0,0,w*17,hue,near ? .25 : .1);
      glow(0,0,w*2.4,'#c7f7ff',.59+power*.4);
      for(let j=0;j<rank*5;j++){
        const a=rand()*6.28,r=w*8*rand()**2;
        pen.fillStyle=r<w*2?'#ecffffbe':pink?'#f759ff8e':'#88dcffad';
        pen.fillRect(cos(a)*r,sin(a)*r,.4+rand()*1.3,.82);
      }
      pen.restore();
    }
    // Short clusters of small-scale reflections around the brightest lights.
    for(const [u,v,rank] of bright){
      if(rank<12||Math.hypot(x-u,y-v)>202)continue;
      const angle=rand()-.6,pink=rand()<.4;
      pen.save();pen.translate(u,v);pen.rotate(angle);pen.scale(1,.67);
      for(let j=0;j<9;j++){
        const a=rand()*6.28,r=rand()**.7*24;
        const px=cos(a)*r,py=sin(a)*r;
        glow(px,py,7+rand()*9,pink?'#c735f6':'#167eee',.12+rand()*.22);
        for(let k=0;k<15;k++) {
          pen.fillStyle=pink?'#fc99ff93':'#befaff94';
          pen.fillRect(px+rand()*9-4,py+rand()*4-2,.7+rand(),.63);
        }
      }
      pen.restore();
    }
    // Illuminate the destination even for a small island absent from the atlas.
    const [u,v]=project(lon,lat);
    for(let i=0;i<18;i++){
      const a=rand()*6.28,r=rand()**.6;
      glow(u+cos(a)*r*113,v+sin(a)*r*61,22+rand()*39,'#1eb0f7',.06+rand()*.09);
    }
    // Keep the lower-left light banks from washing out the coast on
    // dense ballots such as Berlin. The horizon remains outside this mask.
    pen.globalCompositeOperation='source-over';
    if(!east){
      pen.save();pen.translate(93,274);pen.rotate(-.45);pen.scale(1,.68);
      glow(0,0,287,'#09022f',.96);
      pen.restore();
    }
    pen.restore();
    if(east){
      glow(123,288,165,'#0b022d',.46);
    }else{
      glow(537,182,178,'#141063',.18);
      glow(399,136,108,'#170b38',.36);
    }
    const sx=east?158:397,sy=cy-sqrt(radius*radius-(sx-cx)**2);
    glow(sx,sy-10,210,'#a37be9',.51);glow(sx,sy-4,57,'#e2b5ff',.74);
    glow(sx,sy-6,24,'#ffdbff');glow(sx,sy-6,14,'#ffffff');
    pen.save();pen.translate(sx,sy-4);pen.scale(1,.025);glow(0,0,116,'#a3daff',.51);pen.restore();
    pen.globalCompositeOperation='source-over';
  }

  function crystal(parent){
    const holder=layer(parent,'dr-flight'),cube=layer(holder,'dr-cube');
    for(const face of ['top','bottom','left','right','back','front'])layer(cube,'dr-face dr-'+face);
    layer(holder,'dr-flare');
    return (pos,light,opacity)=>{
      const [x,y,size,yaw,pitch,roll]=pos;
      holder.style.transform='translate3d('+x/640*100+'cqw,'+y/640*100+'cqw,0) translate(-50%,-50%) scale('+size/24+')';
      holder.style.opacity=opacity;
      cube.style.transform='rotateZ('+roll+'deg) rotateX('+pitch+'deg) rotateY('+yaw+'deg)';
      holder.lastElementChild.style.opacity=light;
    };
  }

  const rise=[
    [0,304,150,5,-3,18,-16],[40,302,146,7,-4,21,-17],[240,292,131,10,-9,26,-19],
    [500,278,110,13,-7,33,-21],[800,256,80,18,-4,39,-23],
    [1080,232,44,22,-9,38,-25],[1360,204,4,25,-15,35,-26],[1480,191,-16,26,-20,33,-26]
  ];
  const descent=[
    [0,481,280,21,-19,44,-38],[40,472,274,21.3,-16,43,-34],[120,454,263,21.5,-9,41,-26],
    [240,428,249,21.6,0,35,-14],[440,385,235,21.8,15,22,12],[640,345,234,22,27,8,29],
    [840,306,245,23,40,10,17],
    [1040,269,262,24,58,12,-6],[1200,245,275,24,77,9,-6],[1340,224,288,24,86,4,0],
    [1520,204,299,24,90,0,0],[1600,202,301,24,90,0,0]
  ];
  // The night map is expensive to paint. Keep at most the next call's
  // finished canvas, including its exact camera and raster dimensions.
  // A new request or reset invalidates both a pending job and its result.
  let nextMap=null, cancelPaint=null;
  function mapSize(stage){
    const phone=root.matchMedia?.('(max-width:650px)')?.matches;
    const margin=phone?270:18;
    const density=root.devicePixelRatio||1;
    const width=stage.getBoundingClientRect().width*(phone?1.9:1)*density*1.1;
    return {width:Math.round(Math.min(phone?1760:2464,Math.max(1056,width))),margin};
  }
  function mapPlate(id,{width,margin}){
    const canvas=document.createElement('canvas'),view=camera(id);
    canvas.className='dr-planet';
    canvas.width=width;
    canvas.height=Math.round(width*(360+2*margin)/704);
    canvas.style.height=(100+margin/1.8)+'%';
    canvas.style.top=-margin/3.6+'%';
    paint(canvas,view,margin);
    return {id,width,margin,canvas,view};
  }
  function prepare(stage,voter){
    cancelPaint?.();
    cancelPaint=null;
    nextMap=null;
    if(!stage||!voter||!root.HTMLCanvasElement)return;
    function paintNext(){
      cancelPaint=null;
      if(stage.isConnected)nextMap=mapPlate(voter.id,mapSize(stage));
    }
    if(root.requestIdleCallback){
      const job=root.requestIdleCallback(paintNext);
      cancelPaint=()=>root.cancelIdleCallback(job);
    }else{
      const job=root.setTimeout(paintNext,80);
      cancelPaint=()=>root.clearTimeout(job);
    }
  }

  async function play({stage,voter,clock,handoff}){
    const size=mapSize(stage);
    const cached=nextMap?.id===voter.id&&nextMap.width===size.width&&nextMap.margin===size.margin?nextMap:null;
    prepare();
    const {canvas,view}=cached||mapPlate(voter.id,size);
    const shot=layer(stage,'jury-link dr-shot');
    shot.setAttribute('aria-hidden','true');
    const field=layer(shot,'dr-field'),earth=layer(field,'dr-earth');
    // Reframe the whole orbit on a phone so the title still lands over
    // its own country, with room for perspective on either side.
    field.style.setProperty('--dr-focus',(100*view.x/640)+'%');
    earth.append(canvas);
    const glints=(view.beacons||[]).map(([x,y])=>{
      const light=layer(earth,'dr-beacon');
      light.style.left=x/6.4+'%';
      light.style.top=y/3.6+'%';
      return light;
    });
    const title=layer(field,'dr-title'),label=layer(title,'dr-label');
    const labelText=voter.name.toUpperCase();
    label.textContent=labelText;
    const pen=canvas.getContext('2d');
    if(pen?.measureText)pen.font='620 100px LisbonMontserrat, Montserrat, Arial';
    const widthOf=text=>pen?.measureText?.(text).width/100||text.length*.7;
    const em=widthOf(labelText),longest=Math.max(...labelText.split(' ').map(widthOf));
    title.style.fontSize=Math.min(view.east?6.29:5.87,70/em)+'cqw';
    // Allow two balanced lines for long names on the cropped camera.
    const phone=em>9.5 ? Math.min(4.15,62/em,34.5/longest) : 34.5/em;
    label.style.setProperty('--dr-phone',phone+'cqw');
    title.style.left=view.x/6.4+'%';title.style.top=view.y/3.6+'%';
    earth.style.transformOrigin=title.style.left+' '+(view.east?'0%':title.style.top);
    const halo=layer(field,'dr-city-glow');
    halo.style.left=view.x/6.4+'%';halo.style.top=view.y/3.6+'%';
    // The pin lights lag the crystal. Each group traces a slightly
    // older sample instead of moving as a single attached texture.
    const trails=[78,211,364].map(delay=>({delay,node:layer(field,'dr-trail')}));
    function lift(a){
      const pos=frame(a,rise);
      pos[0]+=view.x-300;
      pos[1]+=(view.east?25:0)*(1-clamp(a/1360));
      return pos;
    }
    const fly=crystal(field);
    const step=(t)=>{
      const u=t/2840,s=1-u,a=t-1440;
      // The horizon descends on the German pullback. On the eastern
      // camera it stays near the top as the coastline rises underneath.
      const scale=1+s*(view.east ? .113 : .123);
      const dx=view.east ? 0 : -s*.95,dy=view.east ? s*2.32 : -s*.42;
      const tx=view.east?-.49:-.85-.38*s,ty=view.east?dy-.74-.32*s:-.81+.7*s;
      const anchor='translate(-50%,-50%) translate('+tx+'cqw,'+ty+'cqw)';
      earth.style.transform='translate3d('+dx+'%,'+(view.east?0:dy)+'cqw,0) scale('+scale+')';
      title.style.transform=anchor+' perspective(65cqw) rotateZ('+(view.east?-17.1+s*.67:10.35)+'deg) rotateX(31deg) rotateY('+(view.east?4:-6)+'deg) skewX('+(view.east?4:-18)+'deg) scale('+(scale*(view.east ? .986 : .996))+','+scale+')';
      halo.style.opacity=.34+.09*sin(t*.005)+.32*clamp(1-Math.abs(a)/240);
      halo.style.transform=anchor+' scale('+scale+')';
      glints.forEach((light,i)=>{
        const phase=.5+.5*sin(t*.005+i*3.8);
        light.style.opacity=.13+.45*phase*phase;
        light.style.transform='translate(-50%,-50%) scaleX('+(.36+.64*phase)+')';
      });
      const pos=lift(a);
      fly(pos,.7+.24*cos(a*.016),clamp(a/50));
      for(const {delay,node} of trails){
        const [x,y]=lift(a-delay);
        node.style.transform='translate3d('+x/6.4+'cqw,'+y/6.4+'cqw,0) rotate('+(-20-delay*.022)+'deg)';
        node.style.opacity=clamp((a-delay)/145)*(.85-delay*.0014)*(.83+.17*cos((a+delay)*.018));
      }
    };
    try{
      step(0);
      if(!await clock.animate(shot,[],{duration:2840,onFrame:step,commitStyles:false}))return false;
      return handoff()!==false;
    }finally{shot.remove();}
  }

  // Studio cut. Each half of the rail unfolds from the very same moving
  // glass face. The ten live chips remain in place for the existing flights.
  async function arrive(stage,tray,clock){
    const shot=layer(stage,'jury-link dr-return');
    shot.setAttribute('aria-hidden','true');
    const fly=crystal(shot);
    const reflection=layer(shot,'dr-rail-light');
    const chips=Array.from(tray.children);
    const panel=stage.querySelector('.on-air'),counter=stage.querySelector('.broadcast-progress');
    let raised=false,blended=false;
    function step(t){
      // DR cuts onto a lit diamond. Keep the centre lit as the cyan
      // facet turns into view, then open the two sides of the rail.
      const [light]=frame(t,[[0,.94],[40,1],[420,.72],[640,.68],[1120,.42],[1480,.86],[1600,.24]]);
      fly(frame(t,descent),light,clamp((1620-t)/120));
      if(!t||(!blended&&t>=1000)){
        const f=clamp((1700-t)/700);
        stage.style.setProperty('--dr-studio-blend',f*f*(3-2*f));
        blended=t>=1700;
      }
      if(!raised){
        const aperture=frame(t,[[0,0],[360,0],[440,.045],[640,.254],[840,.556],[1040,.83],[1200,.964],[1320,1]])[0];
        panel.style.setProperty('--dr-lift',(1-aperture)*100+'%');
        const caption=clamp((t-400)/200);
        panel.style.setProperty('--dr-caption',caption);
        counter.style.setProperty('--dr-caption',caption);
        panel.style.setProperty('--dr-title-lift',-.64*(1-clamp((t-640)/680))+'cqw');
        counter.style.setProperty('--dr-count',clamp((t-620)/220));
        raised=t>=1320;
      }
      // Until the glass lands, leave the ten stationary tiles alone.
      if(t>0&&t<1500)return;
      // The two reflecting faces lead the split. Let each number appear
      // behind its face in turn, so stacked digits never shine through.
      const spread=frame(t,[[0,0],[1500,0],[1600,.076],[1760,.38],[1960,.78],[2120,.98],[2200,1]])[0];
      // The leading edges are solid glass with a continuous translucent
      // bridge behind them. This fades as the ten real number tiles separate.
      reflection.style.transform='translate(-50%,-50%) scaleX('+(.083+.917*spread)+')';
      reflection.style.opacity=clamp((t-1480)/120)*clamp((1970-t)/235);
      tray.style.setProperty('--dr-wing',spread*20.625+'cqw');
      tray.style.setProperty('--dr-gleam',clamp((t-1500)/80)*clamp((2160-t)/160));
      tray.style.setProperty('--dr-return-light',clamp((t-1500)/80)*clamp((2040-t)/260));
      tray.style.setProperty('--dr-white',clamp((t-1600)/260));
      const bias=frame(t,[[0,0],[1600,0],[1760,5.4],[1960,.4],[2120,0]])[0];
      // In tile pitches the leading glass clears the middle two numbers
      // by +1760 ms. At +1960 ms the outermost pair is still hidden.
      const clearEdge=5.5*spread-.6;
      for(const [i,chip] of chips.entries()){
        const d=i-4.5,edge=Math.abs(d)/4.5;
        // Numbers coast a little behind the separating glass. Freeze each
        // once it reaches its own slot, with the middle pair arriving first.
        const travel=clamp(spread/edge)*(.87+.13*spread);
        const offset=-d*(1-travel)*127.56+bias/23*100;
        chip.style.setProperty('--dr-offset',offset+'%');
        chip.style.setProperty('--dr-opacity',clamp((clearEdge-Math.abs(d))/.4));
        chip.style.setProperty('--dr-sheen',clamp((edge+.09-spread)*3.3)*clamp((2140-t)/156));
      }
    }
    try {
      step(0);
      return await clock.animate(shot,[],{duration:2200,onFrame:step,commitStyles:false});
    } finally {
      shot.remove();
      panel.style.removeProperty('--dr-lift');panel.style.removeProperty('--dr-caption');
      panel.style.removeProperty('--dr-title-lift');
      counter.style.removeProperty('--dr-count');counter.style.removeProperty('--dr-caption');
      stage.style.removeProperty('--dr-studio-blend');
      for(const name of ['wing','gleam','return-light','white'])tray.style.removeProperty('--dr-'+name);
      for(const chip of chips)for(const name of ['offset','opacity','sheen'])chip.style.removeProperty('--dr-'+name);
    }
  }
  // The floor still shows through the ten tiles on the last return frame.
  // Darken it during the existing hold, before any number leaves the rail.
  async function settleTray(tray,clock){
    tray.style.setProperty('--dr-rail','0');
    try{
      return await clock.animate(tray,[],{duration:420,commitStyles:false,onFrame(t){
        const u=clamp(t/360);tray.style.setProperty('--dr-rail',u*u*(3-2*u));
      }});
    }finally{
      tray.style.removeProperty('--dr-rail');
    }
  }
  root.ESCCopenhagenLink=Object.freeze({has:theme=>theme==='2014',play,arrive,prepare,settleTray});
})(typeof window==='undefined'?globalThis:window);
