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
  const frame=(t,keys)=>{
    for(let i=1;i<keys.length;i++){
      const a=keys[i-1],b=keys[i];
      if(t<=b[0])return a.slice(1).map((v,k)=>v+(b[k+1]-v)*clamp((t-a[0])/(b[0]-a[0])));
    }
    return keys.at(-1).slice(1);
  };

  // A pinhole camera looking down at a sphere. Resolve the tangent plane
  // at the selected capital against the camera axis, then project both
  // city lights and coasts through the same lens. Reject the back surface.
  function camera(id){
    const [lon,lat]=root.ESCLiverpoolV2Geography.locations[id]||[12.57,55.68];
    const east=lon>19&&lon<95,roll=east?-14:6;
    const [x,y,cx,cy,radius]=east?[320,232,637,1090,1060]:[300,211,787,1064,1092];
    const d=1.14,f=sqrt(d*d-1),r=Math.hypot(cx-x,cy-y),q=r/radius;
    const beta=Math.asin(d*q/sqrt(f*f+q*q))-Math.atan2(q,f);
    const rx=(x-cx)/r,ry=(y-cy)/r,c=cos(beta),s=sin(beta);
    const cl=cos(lat*rad),sl=sin(lat*rad),a=cos(roll*rad),b=sin(roll*rad);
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
    return {project,cx,cy,radius,x,y,roll,east,lon,lat};
  }

  function paint(canvas,view){
    const pen=canvas.getContext('2d');
    if(!pen?.createRadialGradient||!root.ESCCopenhagenEarth)return;
    const {project,cx,cy,radius,x,y,east,lon,lat}=view;
    const {coasts,cities}=root.ESCCopenhagenEarth;
    const k=canvas.width/704;
    pen.setTransform(k,0,0,k,32*k,18*k);
    let seed=324121;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function glow(ax,ay,size,colour,alpha=1){
      const g=pen.createRadialGradient(ax,ay,0,ax,ay,size);
      g.addColorStop(0,colour);g.addColorStop(.28,colour+'80');g.addColorStop(1,colour+'00');
      pen.globalAlpha=alpha;pen.fillStyle=g;pen.fillRect(ax-size,ay-size,2*size,2*size);pen.globalAlpha=1;
    }
    const body=pen.createRadialGradient(cx,cy,0,cx,cy,radius+80);
    for(const [p,col] of [[0,'#010108'],[.58,'#03051c'],[.82,'#040922'],[.926,'#0c1741'],[.958,'#070e49'],
      [.984,'#131d83'],[.994,'#3f72f2'],[.9975,'#c8edff'],[1,'#edffff'],[1.002,'#474aff'],[1.012,'#101162'],[1.03,'#060532'],[1.065,'#020213']]){
      body.addColorStop(p*radius/(radius+80),col);
    }
    pen.fillStyle=body;pen.fillRect(-32,-18,704,396);
    pen.globalCompositeOperation='lighter';
    glow(12,338,250,'#590666',.53);
    glow(80,260,280,'#1d21c0',.18);
    // Rim shafts are individually aligned with the curve of the Earth.
    for(let i=0;i<115;i++){
      const t=rad*(220+rand()*52),l=4+rand()**3*46;
      pen.save();pen.translate(cx+radius*cos(t),cy+radius*sin(t));
      pen.rotate(t);pen.scale(l,.45+rand()*5);glow(.15,0,1,'#6991ff',.03+rand()*.13);pen.restore();
    }
    pen.save();pen.beginPath();pen.arc(cx,cy,radius-1.5,0,Math.PI*2);pen.clip();
    glow(x,y,148,'#173683',.68);
    // The dot spacing and the light scatter fall away towards the limb.
    const rot=view.roll*rad;
    pen.save();pen.translate(x,y);pen.rotate(rot);
    for(let row=-156;row<60;row++){
      const scale=1/(1-row*.0064),z=3*scale,py=row*z*.85;
      pen.fillStyle='rgba(92,151,255,'+(.10+.25*scale)+')';
      for(let i=Math.floor(-400/z);i<400/z;i++){
        const px=i*z;
        if(px*px+py*py>146000)continue;
        pen.fillRect(px,py+.00032*px*px,.71*scale,.52*scale);
      }
    }
    pen.restore();
    for(let i=0;i<6400;i++){
      const px=rand()*704-32,py=rand()*396-18;
      const sz=.24+.97*rand()**5;
      pen.fillStyle=i%5?'#708ede':'#caeaff';
      pen.globalAlpha=.08+.74*rand()**2;
      pen.fillRect(px,py,sz,sz*.83);
    }
    pen.globalAlpha=1;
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
    for(const [size,col] of [[3,'#1289fe20'],[.85,'#1f94ff55'],[.38,'#abfeffbc']]){
      pen.lineWidth=size;pen.strokeStyle=col;pen.stroke();
    }
    const nodes=[];
    for(const [lng,lt,rank] of cities){
      const p=project(lng/100,lt/100);
      if(!p||p[0]<-42||p[0]>682||p[1]<-28||p[1]>388)continue;
      nodes.push([...p,rank]);
    }
    // Fine local links between cities, with separate white cores and violet spill.
    pen.lineWidth=.36;pen.strokeStyle='#66b4ff52';pen.beginPath();
    const bright=nodes.filter(p=>p[2]>=10);
    for(const [u,v] of bright){
      let dist=160**2,target;
      for(const o of bright){
        const r=(u-o[0])**2+(v-o[1])**2;
        if(r>9&&r<dist){target=o;dist=r;}
      }
      if(target){pen.moveTo(u,v);pen.lineTo(target[0],target[1]);}
    }
    pen.stroke();
    for(const [u,v,rank] of nodes){
      const power=clamp((rank-6)/7),hue=rand()>.82?'#ec279c':'#218df8';
      const w=.34+power**2*2.75;
      glow(u,v,w*7,hue,.26+.50*power);
      if(rank>=10)glow(u,v,w*18,hue,.2);
      glow(u,v,w*2.3,'#c7f7ff',.65+power*.33);
      pen.fillStyle='#efffff';pen.fillRect(u-w*.52,v-w*.40,w,w*.8);
      for(let j=0;j<rank*4.9;j++){
        const a=rand()*6.28,r=w*7*rand()**2;
        pen.fillStyle=j%3?'#ccffff99':'#788fffc8';
        pen.fillRect(u+cos(a)*r,v+sin(a)*r*.64,.3+rand()*.7,.52);
      }
    }
    // Illuminate the destination even for a small island absent from the atlas.
    const [u,v]=project(lon,lat);
    for(let i=0;i<32;i++){
      const a=rand()*6.28,r=rand()**.6;
      glow(u+cos(a)*r*113,v+sin(a)*r*61,20+rand()*43,'#2185f7',.11+rand()*.18);
    }
    pen.restore();
    const sx=east?149:397,sy=cy-sqrt(radius*radius-(sx-cx)**2);
    glow(sx,sy,143,'#8663f5',.25);glow(sx,sy,49,'#e2b5ff',.58);glow(sx,sy,15,'#ffffff');
    pen.save();pen.translate(sx,sy);pen.scale(1,.025);glow(0,0,167,'#a3daff',.51);pen.restore();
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
    [0,304,170,2,-4,0,0],[240,297,146,9,-18,12,-8],[500,284,120,14,-29,19,-9],
    [760,265,95,18,-35,23,-13],[1080,237,52,23,-44,25,-17],[1320,213,17,25,-50,25,-21],
    [1480,195,-20,25,-53,26,-24]
  ];
  const descent=[
    [0,481,280,24,-51,24,-28],[120,454,263,24,-41,15,-25],[240,428,249,24,-34,24,-12],
    [440,385,235,24,-10,27,9],[640,346,234,24,17,19,24],[840,306,245,24,40,10,17],
    [1040,269,262,24,58,12,-6],[1200,245,275,24,77,9,-6],[1340,224,288,24,86,4,0],
    [1520,204,299,24,90,0,0],[1600,202,301,24,90,0,0]
  ];
  async function play({stage,voter,clock,handoff}){
    const shot=layer(stage,'jury-link dr-shot');
    shot.setAttribute('aria-hidden','true');
    const field=layer(shot,'dr-field'),earth=layer(field,'dr-earth');
    const canvas=layer(earth,'dr-planet','canvas'),view=camera(voter.id);
    canvas.width=Math.round(Math.min(2464,Math.max(1056,stage.getBoundingClientRect().width*(root.devicePixelRatio||1)*1.1)));
    canvas.height=Math.round(canvas.width*9/16);
    const title=layer(field,'dr-title'),label=layer(title,'dr-label');
    const labelText=voter.name.toUpperCase();
    label.textContent=labelText;
    const pen=canvas.getContext('2d');
    if(pen?.measureText)pen.font='740 100px LisbonMontserrat, Montserrat, Arial';
    const em=pen?.measureText?.(labelText).width/100||labelText.length*.7;
    title.style.fontSize=Math.min(5.92,70/em)+'cqw';
    label.style.setProperty('--dr-phone',46/em+'cqw');
    title.style.left=view.x/6.4+'%';title.style.top=view.y/3.6+'%';
    const halo=layer(field,'dr-city-glow');
    halo.style.left=view.x/6.4+'%';halo.style.top=view.y/3.6+'%';
    const fly=crystal(field);
    const trail=layer(field,'dr-trail');
    const step=(t)=>{
      const u=t/2840,s=1-u,a=t-1440;
      earth.style.transform='translate('+-s*.9+'%,'+-s*1.9+'%) rotate('+s*3.8+'deg) scale('+(1+s*.145)+')';
      title.style.transform='translate(-50%,-50%) perspective(65cqw) rotateZ('+(view.roll+(view.east?-3:5.4)+s*1.8)+'deg) rotateX(43deg) rotateY('+(view.east?4:-6)+'deg) skewX('+(view.east?4:-21)+'deg) scale('+(1+s*.14)+')';
      halo.style.opacity=.56+.14*sin(t*.005)+.25*clamp(1-Math.abs(a)/240);
      const pos=frame(a,rise);
      const alpha=clamp(a/200);
      fly(pos,.7+.29*sin(a*.012),alpha);
      trail.style.transform='translate('+pos[0]/6.4+'cqw,'+pos[1]/6.4+'cqw) rotate(-24deg) scaleY('+clamp(a/480)+')';
      trail.style.opacity=alpha;
    };
    try{
      paint(canvas,view);
      step(0);
      if(!await clock.animate(shot,[],{duration:2840,onFrame:step,commitStyles:false}))return false;
      handoff();
      return true;
    }finally{shot.remove();}
  }

  // Studio cut. Each half of the rail unfolds from the very same moving
  // glass face. The ten live chips remain in place for the existing flights.
  async function arrive(stage,tray,clock){
    const shot=layer(stage,'jury-link dr-return');
    shot.setAttribute('aria-hidden','true');
    const fly=crystal(shot);
    const chips=Array.from(tray.children);
    const panel=stage.querySelector('.on-air'),counter=stage.querySelector('.broadcast-progress');
    const windows=stage.querySelector('.broadcast-content');
    let raised=false;
    function step(t){
      fly(frame(t,descent),.53+.34*cos(t*.016),clamp((1660-t)/145));
      if(!raised){
        const aperture=frame(t,[[0,0],[360,0],[440,.045],[640,.254],[840,.556],[1040,.83],[1200,.964],[1320,1]])[0];
        panel.style.setProperty('--dr-lift',(1-aperture)*100+'%');
        panel.style.setProperty('--dr-caption',clamp((t-400)/280));
        counter.style.setProperty('--dr-count',clamp((t-620)/220));
        raised=t>=1320;
      }
      if(t>=1100)windows?.style.setProperty('--dr-blend',clamp((1700-t)/600));
      // Until the glass lands, leave the ten stationary tiles alone.
      if(t>0&&t<1500)return;
      const spread=frame(t,[[0,0],[1500,0],[1600,.076],[1740,.38],[1840,.55],[1960,.78],[2120,.98],[2200,1]])[0];
      for(const [i,chip] of chips.entries()){
        const d=i-4.5,edge=Math.abs(d)/4.5;
        const travel=clamp(spread*(1.4-.4*edge));
        const alpha=clamp((t-1500-edge*76)/75);
        chip.style.setProperty('--dr-offset',-d*(1-travel)*127.56+'%');
        chip.style.setProperty('--dr-opacity',alpha);
        chip.style.setProperty('--dr-sheen',clamp((.28+edge*.69-spread)*3));
      }
    }
    try {
      step(0);
      return await clock.animate(shot,[],{duration:2200,onFrame:step,commitStyles:false});
    } finally {
      shot.remove();
      panel.style.removeProperty('--dr-lift');panel.style.removeProperty('--dr-caption');
      counter.style.removeProperty('--dr-count');
      windows?.style.removeProperty('--dr-blend');
      for(const chip of chips)for(const name of ['offset','opacity','sheen'])chip.style.removeProperty('--dr-'+name);
    }
  }
  root.ESCCopenhagenLink=Object.freeze({has:theme=>theme==='2014',play,arrive});
})(typeof window==='undefined'?globalThis:window);
