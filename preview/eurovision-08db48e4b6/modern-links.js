// UA:PBC 2017, RTP 2018 and KAN 2019. Every track uses elapsed broadcast
// time, including the handover, so a paused frame never changes underneath.
(function(root){
  'use strict';
  const timing={
    '2017':{duration:560,swap:0},'2018':{duration:1720,swap:1200},
    '2019':{duration:4400,swap:3920}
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
    const width=Math.min(mobile?1080:1920,Math.round((layer.clientWidth||1280)*(root.devicePixelRatio||1)));
    const aspect=mobile?Math.min(3,layer.clientHeight/layer.clientWidth||2):9/16;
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
  // Kyiv, 98.84–99.40. A curved lattice of little rotating squares.
  // Clip the previous artwork itself so the holes show live incoming video.
  let serial=0;
  function kyiv({stage,layer,mobile}){
    const outgoing=element(layer,'kyiv-outgoing');
    for(const source of [stage.querySelector('.broadcast-content'),stage.querySelector('.broadcast-bottom')]){
      if(!source)continue;
      const copy=source.cloneNode(true);
      copy.removeAttribute('id');
      for(const el of copy.querySelectorAll('[id]'))el.removeAttribute('id');
      for(const el of copy.querySelectorAll('video'))el.remove();
      outgoing.append(copy);
    }
    if(!document.createElementNS)return;
    const svg=name=>document.createElementNS('http://www.w3.org/2000/svg',name);
    const mask=svg('svg'),clip=svg('clipPath'),path=svg('path');
    mask.setAttribute('width',0);mask.setAttribute('height',0);
    clip.id='kyiv-grid-'+(++serial);
    clip.setAttribute('clipPathUnits','objectBoundingBox');
    clip.append(path);mask.append(clip);layer.append(mask);
    outgoing.style.clipPath='url(#'+clip.id+')';
    const aspect=mobile?(layer.clientHeight/layer.clientWidth||2):9/16;
    const pitch=mobile ? .081 : .039,dy=pitch/aspect;
    const grid=[];
    // The reveal travels over the grid. Shared corners at rest avoid seams.
    const slant=.425;
    for(let i=-2-(slant*aspect/pitch|0);i<1.2/pitch;i++)for(let j=-3;j<(aspect+.6)/pitch;j++){
      const u=i*pitch,v=j*pitch,x=u+v*slant,y=(v-u*slant)/aspect;
      if(x<-.1||x>1.1||y<-.1||y>1.1)continue;
      grid.push({x,y,delay:x*242+Math.pow(y-.45,2)*75});
    }
    return ms=>{
      let d='';
      for(const {x,y,delay} of grid){
        const t=ramp(ms,delay,delay+294);
        if(t===1)continue;
        const k=(1-t)*.524,angle=-t*.36,a=Math.cos(angle)*k,b=Math.sin(angle)*k;
        const ux=(a+b*slant)*pitch,uy=(b-a*slant)*dy;
        const vx=(a*slant-b)*pitch,vy=(a+b*slant)*dy;
        d+='M'+(x-ux-vx)+','+(y-uy-vy)+'l'+(2*ux)+','+(2*uy)+' '+(2*vx)+','+(2*vy)+' '+(-2*ux)+','+(-2*uy)+'Z';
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
    const big=disc(768,[[0,'#f8ead4'],[.67,'#f9ecd8'],[.815,'#faead4'],[.86,'#ffc2c5bd'],[.92,'#ffadde33'],[1,'#e998e300']]);
    const warm=disc(96,[[0,'#fff1da'],[.67,'#ffebdc'],[.79,'#f5bfbe9a'],[1,'#ffc4d100']]);
    const cool=disc(72,[[0,'#e1fcff'],[.15,'#4ef4ffba'],[1,'#365aff00']]);
    const haze=disc(192,[[0,'#3898e24b'],[1,'#3150bb00']]);
    const lights=Array.from({length:175},(_,i)=>({
      x:rng()*2020,y:h*(.83+rng()*.28),v:h*(.1+rng()*.45),
      size:i<24?20+Math.pow(rng(),3)*110:5+rng()*24,
      start:rng()*820,alpha:.16+rng()*.8,sprite:i<24?warm:cool
    }));
    const span=Math.max(1920,h);
    const bloom=disc(160,[[0,'#ffdada72'],[.7,'#ffd4df50'],[1,'#ffb4cd00']]);
    return ms=>{
      ctx.clearRect(0,0,1920,h);
      const t=ramp(ms,0,1720);
      ctx.globalAlpha=smooth(ramp(t,.22,.62))*(1-ramp(t,.74,1));
      ctx.drawImage(haze,-50,h*(.8-t*.32),2380,1100);
      for(const light of lights){
        const age=ramp(ms,light.start,1720);
        if(!age||age===1)continue;
        const size=light.size*(.5+age);
        ctx.globalAlpha=Math.sin(age*Math.PI)*light.alpha;
        ctx.drawImage(light.sprite,light.x-age*90,light.y-light.v*age,size,size);
      }
      ctx.globalAlpha=smooth(ramp(ms,750,1050))*(1-ramp(ms,1300,1660));
      ctx.drawImage(bloom,1120,h*1.1-t*1120,506,506);
      ctx.drawImage(warm,1674,h*.99-t*590,208,208);
      const p=(ms-1200)/400;
      const x=915+930*p,y=h*.49-p*(h*.55+1150);
      const diameter=Math.hypot(1920,h)*1.29;
      ctx.globalAlpha=1-ramp(ms,1270,1500);
      ctx.drawImage(big,x-diameter/2,y-diameter/2,diameter,diameter);
      ctx.globalAlpha=Math.sin(t*Math.PI)*.72;
      ctx.drawImage(warm,1610,h*(1.3-t*.85),span*.12,span*.12);
    };
  }
  // Tel Aviv. Sample the real country silhouette once, then move the
  // points with a shared camera, retaining independent scintillation.
  function countryLights(id,rng){
    const outline=root.ESCTelAvivMap?.countries[id];
    if(!outline||!root.Path2D)return [];
    const c=bitmap(241,241),ctx=c.getContext('2d');
    ctx.fill(new Path2D(outline));
    const pixels=ctx.getImageData(0,0,241,241).data,land=[];
    let right=0,bottom=0;
    for(let i=0;i<pixels.length/4;i++)if(pixels[4*i+3]){
      const x=i%241,y=Math.floor(i/241);
      land.push([x,y]);right=Math.max(right,x);bottom=Math.max(bottom,y);
    }
    if(!land.length)return [];
    return Array.from({length:Math.max(340,Math.min(1080,land.length/23))},()=>{
      const [x,y]=land[Math.floor(rng()*land.length)];
      return {x:x-right/2,y:y-bottom/2,phase:rng()*6.28,size:5+12*rng()**3};
    });
  }
  let earth;
  function horizon(){
    if(earth)return earth;
    const c=bitmap(2120,680),ctx=c.getContext('2d'),rng=random(19);
    if(!root.ESCTelAvivMap||!root.Path2D)return c;
    const map=bitmap(1440,720),g=map.getContext('2d');
    g.fill(new Path2D(root.ESCTelAvivMap.land));
    const pixels=g.getImageData(0,0,1440,720).data;
    const light=disc(28,[[0,'#c8ffff'],[.15,'#60e3ff'],[.43,'#39a6ff91'],[1,'#168aff00']]);
    // Low grazing view. Compress the far coastline towards the horizon.
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<82000;i++){
      const x=2120*rng(),v=rng();
      const mx=Math.floor(800+(x-1060)*.22),my=Math.floor(80+201*v);
      const land=pixels[4*(my*1440+mx)+3];
      if(!land&&rng()>.07)continue;
      const y=47+(x-1060)**2*.000165+505*v*v+55*v+rng()*23;
      const s=5+rng()**3*16+(v<.12?5:0);
      ctx.globalAlpha=(land ? .235 : .015)*(.2+rng())*(1-v*v)*Math.min(1,v*5);
      ctx.drawImage(light,x,y,s,s);
    }
    earth=c;return c;
  }
  function telaviv({stage,layer,voter,mobile}){
    const sky=element(layer,'link-sky'),view=surface(layer,mobile);
    const flash=element(layer,'link-flash'),title=element(layer,'link-title');
    const name=voter.name.toUpperCase().trim();
    title.textContent=name.length>10?name.replace(/ (?!.* )/,'\n'):name;
    const length=Math.max(...title.textContent.split('\n').map(s=>s.length));
    title.style.fontSize=Math.min(mobile?8:6.35,93/length)+'cqw';
    const meteor=element(layer,'link-meteor');
    const tray=stage.querySelector('.points-tray')?.cloneNode(true);
    if(tray){
      tray.removeAttribute('id');
      for(const chip of tray.children)chip.classList.remove('used');
      layer.append(tray);
    }
    const chips=tray?Array.from(tray.children):[];
    const rng=random(2019);
    const globe=view&&horizon(),lights=view&&countryLights(voter.id,rng);
    const sparks=Array.from({length:620},()=>({x:rng()*1920,y:rng(),r:3+Math.pow(rng(),5)*60,s:rng()}));
    const gold=view&&disc(36,[[0,'#fff'],[.14,'#fffee8'],[.32,'#ffeeb592'],[1,'#ffeba500']]);
    const blue=view&&disc(36,[[0,'#fff'],[.15,'#92feff'],[.4,'#48cdff88'],[1,'#1997fe00']]);
    function particles(ms){
      const {ctx,h}=view;
      const pull=ramp(ms,280,3180),withdraw=smooth(ramp(ms,2200,3290));
      const stars=1-ramp(ms,80,1340),zoom=(1.25-.49*pull)*(mobile?1.6:1);
      ctx.clearRect(0,0,1920,h);
      ctx.globalCompositeOperation='lighter';
      ctx.globalAlpha=ramp(ms,280,1190)*(1-withdraw);
      const w=(2200-180*pull)*(mobile?1.6:1);
      ctx.drawImage(globe,960-w*.5,h*(.36-.06*pull),w,w*.32);
      for(const p of sparks){
        const x=(p.x-690)*(1+stars*.65)+690,y=(p.y-.32)*(1+stars*.74)*h+.32*h;
        const s=p.r*(.2+stars);
        ctx.globalAlpha=Math.min(1,(.05+stars)*p.s);
        ctx.drawImage(p.s>.92?gold:blue,x,y,s,s);
      }
      const x=607+30*pull;
      const y=mobile?h*.52+Math.min(h,1800)*(.58-.48*pull**.65-.24*withdraw):h*(1.13-.48*pull**.65-.24*withdraw);
      const strength=ramp(ms,450,1100)*(1-withdraw);
      if(!strength)return;
      for(const p of lights){
        const size=p.size*zoom;
        ctx.globalAlpha=(.55+.4*Math.sin(p.phase+ms*.008))*strength;
        ctx.drawImage(gold,x+p.x*zoom-size*.5,y+p.y*zoom-size*.5,size,size);
      }
      ctx.globalAlpha=strength*.16;
      ctx.drawImage(gold,x-220,y-220,440,440);
    }
    return ms=>{
      const t=ramp(ms,320,3010),retire=smooth(ramp(ms,2220,3220));
      const fade=1-ramp(ms,3920,4400);
      sky.style.opacity=ramp(ms,0,110)*fade;
      flash.style.opacity=ramp(ms,0,90)*(1-ramp(ms,120,880));
      if(view){
        view.ctx.canvas.style.opacity=fade;
        particles(ms);
      }
      title.style.opacity=ramp(ms,310,600)*(1-retire);
      title.style.transform='translate('+(-48*(1-t)**8+9*t)+'%,-50%) scale('+Math.min(1.28-.36*t-.3*retire,11/length)+')';
      const dive=smooth(ramp(ms,2270,3360));
      meteor.style.opacity=ramp(ms,2210,2550)*(1-ramp(ms,3240,3360));
      meteor.style.transform='translate('+(-640+640*dive)+'%,'+(-560+560*dive)+'%) rotate('+(dive*380)+'deg)';
      for(const [i,chip] of chips.entries()){
        // The gold 12 leads from the centre. Blue chips emerge behind it.
        const t=ramp(ms,3300,4380);
        const lead=756*(1-t);
        const slot=(9-i)*108.98; // chip pitch, including the 8px gutter
        const tail=slot-225*(1-t);
        chip.style.opacity=ramp(ms,3280,3350);
        chip.style.transform='translateX('+(i===9?lead:Math.max(lead,tail)-slot)+'%)';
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
      const change=async()=>{
        if(swap&&!await clock.animate(layer,[],{duration:swap,commitStyles:false}))return false;
        handoff();
        return true;
      };
      const results=await Promise.all([clock.animate(layer,[],{duration,onFrame:draw,commitStyles:false}),change()]);
      return results.every(Boolean);
    }finally{layer.remove();}
  }
  root.ESCModernLinks=Object.freeze({play,has});
})(typeof window==='undefined'?globalThis:window);
