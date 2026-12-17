// UA:PBC 2017, RTP 2018 and KAN 2019. Every track uses elapsed broadcast
// time, including the handover, so a paused frame never changes underneath.
(function(root){
  'use strict';
  const timing={
    '2017':{duration:560,swap:0},'2018':{duration:1720,swap:1200},
    '2019':{duration:4760,swap:3840}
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
  // Kyiv, 98.84–99.40. A curved lattice of opening squares.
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
      if(source.classList.contains('broadcast-content')){
        const board=copy.querySelector('.scoreboard');
        if(board)board.scrollTop=source.querySelector('.scoreboard').scrollTop;
      }
    }
    if(!document.createElementNS)return;
    const svg=name=>document.createElementNS('http://www.w3.org/2000/svg',name);
    const mask=svg('svg'),clip=svg('clipPath'),path=svg('path');
    mask.setAttribute('width',0);mask.setAttribute('height',0);
    clip.id='kyiv-grid-'+(++serial);
    clip.setAttribute('clipPathUnits','objectBoundingBox');
    clip.append(path);mask.append(clip);layer.append(mask);
    outgoing.style.clipPath='url(#'+clip.id+')';
    // 25 fps, Sweden to Azerbaijan. Fit a warped grid to centres measured
    // across frames 3–10. A new square opens at every *corner* first.
    // At half travel neighbouring apertures touch. The remaining diamonds
    // then contract around the cell centres with the opposite polarity.
    const aspect=layer.clientHeight/layer.clientWidth||2;
    function node(u,v){
      if(mobile)return [.5+u*.115+v*.03,.5+(v*.115-u*.03)/aspect];
      return [
        (476.51+52.73*u+10.20*v+.157*u*u-1.396*u*v+.048*v*v
          -.0565*u*u*u-.0016*u*u*v-.1094*u*v*v-.004*v*v*v)/960,
        (437.50-10.37*u+51.91*v+.821*u*u+.212*u*v+.183*v*v
          +.0089*u*u*u-.030*u*u*v+.0145*u*v*v-.0387*v*v*v)/540
      ];
    }
    const cells=[],rows=mobile?Math.ceil(aspect*4.6)+4:16;
    const corner=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];
    for(let u=-12;u<=12;u++)for(let v=-rows;v<=(mobile?rows:5);v++){
      const [x,y]=node(u,v);
      if(x<-.11||x>1.11||y<-.12||y>1.12)continue;
      const points=corner.map(([a,b])=>node(u+a,v+b));
      const mid=points.map(([px,py],i)=>[(px+points[(i+1)%4][0])/2,(py+points[(i+1)%4][1])/2]);
      const delay=Math.min(300,14+195*x+71*x*x);
      cells.push({x,y,points,mid,delay});
    }
    // Integer coordinates keep SVG parsing light. A fractional overlap
    // closes antialiasing cracks while adjacent cells still share sides.
    path.setAttribute('transform','scale(.00001)');
    return ms=>{
      let d='';
      for(const {x,y,points,mid,delay} of cells){
        const t=ramp(ms,delay,delay+250);
        if(t===1)continue;
        const s=1.016*Math.min(1,2-2*t),cut=Math.min(1,t*2);
        d+='M';
        for(let i=0;i<4;i++){
          const a=points[i];
          for(let j=(t>0&&t<.5?-1:0);j<=0;j++){
            const b=mid[(i+j+4)%4];
            d+=Math.round((x+(a[0]-x+(b[0]-a[0])*cut)*s)*1e5)+','+
              Math.round((y+(a[1]-y+(b[1]-a[1])*cut)*s)*1e5)+' ';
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
    const big=disc(768,[[0,'#f9ead7'],[.72,'#f9ecd9'],[.81,'#faead4'],[.86,'#ffc2c5bb'],[.92,'#ffadde36'],[1,'#e998e300']]);
    const warm=disc(96,[[0,'#fff1da'],[.67,'#ffebdc'],[.79,'#f5bfbe9a'],[1,'#ffc4d100']]);
    const cool=disc(72,[[0,'#fff'],[.15,'#4ef4ffba'],[1,'#365aff00']]);
    const haze=disc(192,[[0,'#3898e24b'],[1,'#3150bb00']]);
    const bloom=disc(160,[[0,'#ffdada72'],[.7,'#ffd4df50'],[1,'#ffb4cd00']]);
    // The sharp lights begin in two small pools. Only the later defocused
    // layer drifts over the whole picture. A few sparks sit above the wipe.
    const lights=Array.from({length:240},(_,i)=>{
      const far=i<175;
      return {x:far?(i<45?630:1580)+(rng()+rng()-1)*340:rng()*1980,
        y:h*(.95+rng()*.14),v:h*(.10+rng()*(far ? .24 : .48)),
        size:far?3+rng()**3*13:9+rng()**3*105,start:far?rng()*510-225:rng()*570+510,
        alpha:.18+rng()*.76,sprite:far&&i%4?cool:warm};
    });
    const path=[
      [960,260,2510],[1000,365,2170],[1040,470,1840],[1080,562,1490],
      [1120,650,1185],[1160,725,907],[1200,817,629],[1240,928,315],
      [1280,1072,22],[1320,1180,-203],[1360,1290,-406],[1400,1370,-630],[1440,1440,-850]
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
      paint(warm,1480-.095*ms,h*(1.036-.000167*ms),108,pulse(230,400,565,745));
      paint(warm,1080-.1*ms,h*(1.11-.000212*ms),95,pulse(380,540,625,730));
      paint(warm,1718-.05*ms,h*(1.01-.000170*ms),54,pulse(260,325,675,835));
      paint(bloom,1475-.055*ms,h*(1.25-.00048*ms),520,pulse(750,947,1270,1600));
      if(ms>960&&ms<1440){
        const [x,y]=sample(path,ms);
        paint(big,x,h*.5+(y-540)*scale,2440*Math.hypot(1920,h)/2203,1-smooth(ramp(ms,1280,1440)));
      }
      paint(warm,1570+ms*.26,h*(1.155-ms*.00054),222,pulse(840,920,1300,1470));
      paint(warm,1690+ms*.075,h*(1.44-ms*.000402),128,.83*pulse(1040,1260,1360,1710));
      for(const light of lights){
        const age=ramp(ms,light.start,1720);
        if(!age||age===1)continue;
        paint(light.sprite,light.x-age*90,light.y-light.v*age,light.size*(.5+age),
          Math.sin(age*Math.PI)*light.alpha*(ms<1000?1:.78));
      }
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
    title.style.fontSize=Math.min(mobile?8:6.7,93/length)+'cqw';
    const meteor=element(layer,'link-meteor');
    const tray=stage.querySelector('.points-tray')?.cloneNode(true);
    if(tray){
      tray.removeAttribute('id');
      for(const chip of tray.children)chip.classList.remove('used');
      layer.append(tray);
    }
    const chips=tray?Array.from(tray.children):[];
    for(const chip of chips)chip.style.opacity=0;
    const rng=random(2019);
    const globe=view&&horizon(),lights=view&&countryLights(voter.id,rng);
    const sparks=Array.from({length:620},()=>({x:rng()*1920,y:rng(),r:3+Math.pow(rng(),5)*60,s:rng()}));
    const gold=view&&disc(36,[[0,'#fff'],[.14,'#fffee8'],[.32,'#ffeeb592'],[1,'#ffeba500']]);
    const blue=view&&disc(36,[[0,'#fff'],[.15,'#92feff'],[.4,'#48cdff88'],[1,'#1997fe00']]);
    // Malta at 51.52s. The camera pulls away steeply and continues
    // rising through the horizon as focus passes to the 12-point shard.
    // Columns are title left, baseline centre, type scale and map centre Y.
    const camera=[
      [320,-100,1070,1.92,1630],[440,0,850,1.69,1500],[600,150,750,1.39,1340],
      [800,229,683,1.20,1180],[1000,278,643,1.09,1070],[1200,305,617,1.04,945],
      [1520,328,595,.99,875],[1840,339,583,.94,809],[2160,351,571,.91,760],
      [2480,369,553,.87,696],[2760,413,519,.77,610],[3000,456,472,.65,498],
      [3240,540,400,.44,378],[3400,601,341,.3,315]
    ];
    // The triangle reaches a turning point near x=960, opens out, then
    // races *back* to the left. It becomes the leading plate in one frame.
    const shard=[
      [2160,665,824,-45,24],[2400,764,838,22,33],[2600,852,847,86,36],
      [2800,910,872,162,36],[3000,953,905,243,41],[3080,957,921,256,47],
      [3160,912,941,241,54],[3240,833,952,240,64],[3280,767,957,240,72],
      [3320,652,958,240,88]
    ];
    // Horizontal edges of the gold 12 and blue 1. The space between
    // opens at both ends. The left edge settles 17 frames before the right.
    const edges=[
      [3280,723,813],[3320,607,740],[3360,509,750],[3400,415,766],
      [3440,351,785],[3480,304,807],[3520,269,829],[3560,241,874],
      [3640,199,893],[3680,184,912],[3720,160,944],[3800,144,970],
      [3880,133,993],[3960,127,1012],[4080,120,1035],[4240,120,1057],
      [4400,120,1075],[4560,120,1084],[4760,120,1090]
    ];
    const clouds=Array.from({length:100},()=>({x:rng()*2240-160,y:rng(),radius:30+160*rng(),speed:rng()}));
    const mist=view&&disc(96,[[0,'#65ecff68'],[.21,'#46a1ff33'],[1,'#105eff00']]);
    function particles(ms,pose){
      const {ctx,h}=view;
      const pull=ramp(ms,280,3180),withdraw=smooth(ramp(ms,2140,3210));
      const stars=1-smooth(ramp(ms,100,1160)),zoom=pose[2]*1.08*(mobile?1.6:1);
      ctx.clearRect(0,0,1920,h);
      ctx.globalCompositeOperation='lighter';
      ctx.globalAlpha=ramp(ms,280,850)*(1-withdraw);
      const w=(2210-180*pull)*(mobile?1.6:1);
      ctx.drawImage(globe,960-w*.5,h*(.343-.047*pull),w,w*.32);
      if(stars>0){
        for(const p of clouds){
          const radius=p.radius*(1+stars);
          ctx.globalAlpha=.52*stars;
          ctx.drawImage(mist,p.x+p.speed*stars*170-radius,p.y*h-radius,radius*2,radius*2);
        }
      }
      for(const p of sparks){
        const depth=stars*p.s;
        const x=(p.x-690)*(1+depth*.65)+690,y=(p.y-.32)*(1+depth*.74)*h+.32*h;
        const s=p.r*(.17+stars);
        ctx.globalAlpha=Math.min(1,(.05+stars)*p.s);
        ctx.drawImage(p.s>.92?gold:blue,x,y,s,s);
      }
      const x=mobile?618:567+97*pull;
      const y=mobile?h*.52+(pose[3]-580)*1.62:pose[3];
      const strength=ramp(ms,560,1060)*(1-smooth(ramp(ms,2340,3360)));
      if(!strength)return;
      for(const p of lights){
        const size=p.size*zoom*(1+withdraw*1.1);
        ctx.globalAlpha=(.61+.37*Math.sin(p.phase+ms*.008))*strength;
        ctx.drawImage(gold,x+p.x*zoom-size*.5,y+p.y*zoom-size*.5,size,size);
      }
      ctx.globalAlpha=strength*.17;
      ctx.drawImage(gold,x-220,y-220,440,440);
    }
    return ms=>{
      const pose=sample(camera,ms);
      const fade=1-smooth(ramp(ms,3840,4560));
      sky.style.opacity=ramp(ms,0,130)*fade;
      flash.style.opacity=ramp(ms,0,110)*(1-smooth(ramp(ms,120,715)));
      if(view){
        view.ctx.canvas.style.opacity=fade;
        particles(ms,pose);
      }
      title.style.opacity=ramp(ms,300,495)*(1-smooth(ramp(ms,2420,3220)));
      const titleX=mobile?9+(pose[0]-328)/25:pose[0]/19.2;
      const titleY=mobile?52+(pose[1]-590)/17:pose[1]/10.8;
      const scale=Math.min(pose[2],(mobile?13:14)/length);
      title.style.transform='translate('+titleX+'cqw,'+(titleY-50)+'%) scale('+scale+')';
      const [x,y,angle,width]=sample(shard,ms);
      meteor.style.opacity=ramp(ms,2160,2400)*(1-ramp(ms,3280,3320));
      const height=mobile?y/10.8+'%':y/19.2+'cqw';
      if(mobile)meteor.style.top=height;
      meteor.style.transform='translate('+x/19.2+'cqw,'+(mobile?'0px':height)+') translate(-50%,-50%) rotate('+angle+'deg) scale('+width/36+')';
      if(!chips.length||mobile||ms<=3280)return;
      const [lead,tail]=sample(edges,ms);
      for(const [i,chip] of chips.entries()){
        const offset=i===9?lead-120:Math.max(lead-120-(9-i)*97.8,tail-1090);
        chip.style.opacity=ramp(ms,3280,3320);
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
