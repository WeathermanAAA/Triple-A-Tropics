(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCParticles=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const clamp=x=>Math.max(0,Math.min(1,x));
  function random(seed){
    let h=2166136261;
    for(const c of String(seed))h=Math.imul(h^c.charCodeAt(0),16777619);
    return ()=>{h+=0x6D2B79F5;let n=h;n=Math.imul(n^n>>>15,n|1);n^=n+Math.imul(n^n>>>7,n|61);return ((n^n>>>14)>>>0)/4294967296;};
  }
  const curves=new Map();
  function easing(value,curve='linear'){
    const t=clamp(value);
    if(curve==='linear'||t===0||t===1)return t;
    let numbers=curves.get(curve);
    if(!numbers){
      numbers=curve.match(/^cubic-bezier\(([^)]+)\)$/)?.[1].split(',').map(Number);
      if(numbers?.length!==4)return t;
      if(curves.size>=64)curves.clear();
      curves.set(curve,numbers);
    }
    const [x1,y1,x2,y2]=numbers,at=(u,a,b)=>3*(1-u)*(1-u)*u*a+3*(1-u)*u*u*b+u*u*u;
    let lo=0,hi=1;
    for(let i=0;i<18;i++){const mid=(lo+hi)/2;if(at(mid,x1,x2)<t)lo=mid;else hi=mid;}
    return t===0||t===1?t:at((lo+hi)/2,y1,y2);
  }
  // Sample the existing badge track, including its per-segment velocity fit.
  // This lets emitted dust stay behind in space when the badge slides away.
  function translateAt(frames,progress){
    const t=clamp(progress),position=f=>f.transform.match(/translate3d\(\s*([-.\d]+)%?,\s*([-.\d]+)%?,\s*0\)/).slice(1).map(Number);
    let i=0;while(i<frames.length-2&&frames[i+1].offset<t)i++;
    const a=frames[i],b=frames[i+1],p=position(a),q=position(b),u=easing((t-a.offset)/(b.offset-a.offset),a.easing);
    return p.map((v,j)=>v+(q[j]-v)*u);
  }
  // Sizes are broadcast pixels at 1920px, not CSS-sized glowing beads.
  // The dense appearance comes from independent subpixel grains and brief
  // streaks; no repeated clusters, box shadows, or shared particle motion.
  const profiles=Object.freeze({
    telavivGold:{count:1800,color:'#fff4d3',life:[220,580],size:[.65,2.1],brightness:1.5},
    telaviv:{count:360,color:'#89e6ff',life:[90,240],size:[.6,1.9],brightness:1.25},
    rise:{count:620,color:'#b4f6ff',life:[300,720],size:[.8,2.1],brightness:1.2},
    stockholmList:{count:1350,color:'#e4ffff',life:[180,470],size:[.85,2.2],brightness:1.4},
    stockholm:{count:720,color:'#efffff',life:[200,450],size:[.7,1.9],brightness:1.2},
    flight:{count:220,color:'#b4fff0',life:[180,360],size:[.45,1.5],brightness:.65},
    gold:{count:260,color:'#fffddd',life:[110,260],size:[.4,1.4],brightness:.8},
    public:{count:360,color:'#b4fff0',life:[180,380],size:[.45,1.6],brightness:.8}
  });
  // KAN 2019: a moving cream front sheds a fine wake, then the right rim
  // continues to sparkle briefly. Emission and decay have separate clocks;
  // finishing the bar must not cut the remaining grains off in one frame.
  function goldField({seed,duration,width,height,emission,scale,mobile,sweep=440,inlet=.19747899}){
    const profile=profiles.telavivGold,rand=random(seed),count=Math.round(profile.count*(mobile?.5:1));
    return Array.from({length:count},(_,i)=>{
      const birth=Math.min(emission,duration-1)*(i+rand()*.8)/count;
      const u=clamp(birth/sweep),edge=(inlet+(1-inlet)*u)*width;
      const y=(rand()*1.12-.06)*height,side=y<height*.5?-1:1;
      const size=(profile.size[0]+rand()**2*(profile.size[1]-profile.size[0]))*scale;
      const glint=rand()<.22;
      return {birth,life:Math.min(duration-birth,220+rand()*360),
        x:edge+(rand()-.7)*12*scale,y,dx:(rand()-.58)*18*scale,
        dy:side*(4+rand()*20)*scale,eddy:(rand()-.5)*12*scale,
        width:size*(glint?1.4:1),height:size,
        peak:(.55+rand()*.5)*profile.brightness,phase:rand()*Math.PI*2,frequency:1+rand()*3,
        glint,color:profile.color};
    });
  }
  // A short moving emitter followed by a stationary, gradually thinning
  // shower over the new total. Keep each particle in local row coordinates.
  function stockholmListField({seed,duration,width,height,scale,sweep,front}){
    const p=profiles.stockholmList,rand=random(seed);
    return Array.from({length:p.count},(_,i)=>{
      const phase=(i+rand()*.8)/p.count;
      const birth=phase<.445 ? sweep*Math.pow(phase/.445,.39) :
        sweep+(duration-sweep)*.98*(1-Math.pow((1-phase)/.555,.295));
      const u=clamp(birth/sweep)*(front.length-1),j=Math.min(Math.floor(u),front.length-2);
      const edge=(front[j]+(front[j+1]-front[j])*(u-j))/front.at(-1);
      const size=(p.size[0]+rand()**2*(p.size[1]-p.size[0]))*scale;
      const life=Math.min(duration-birth,p.life[0]+rand()*(p.life[1]-p.life[0]));
      const glint=rand()<.12;
      return {birth,life,x:(edge-rand()*.064)*width,y:rand()*height,
        dx:-rand()*width*.165,dy:(rand()-.5)*height*.36,eddy:width*.015*rand(),
        width:size*(glint?1.65:1.04),height:size,peak:(.6+rand()*.4)*p.brightness,
        phase:rand()*Math.PI*2,frequency:2+rand()*5,glint,color:p.color};
    });
  }
  function build({kind,seed,duration,width,height,emission=duration*.8,anchor,scale=1,mobile=false,sweep,inlet,front}){
    const profile=profiles[kind];if(!profile)throw new RangeError('Unknown particle profile');
    if(![duration,width,height,scale].every(v=>Number.isFinite(v)&&v>0))throw new RangeError('Particle geometry and duration must be positive');
    if(kind==='stockholmList')return stockholmListField({seed,duration,width,height,scale,sweep,front});
    if(kind==='telavivGold')return goldField({seed,duration,width,height,emission,scale,mobile,sweep,inlet});
    const rand=random(seed),count=Math.round(profile.count*(mobile?.5:1)),particles=[];
    for(let i=0;i<count;i++){
      const birth=Math.min(emission,duration-1)*Math.pow((i+rand()*.7)/count,kind==='rise'?1.25:1);
      const life=Math.min(duration-birth,profile.life[0]+rand()*(profile.life[1]-profile.life[0]));
      const origin=anchor?anchor(birth):[0,0],rising=kind==='rise';
      const x=(rising?5+rand()*90:96+rand()*4)*width/100+origin[0]*width/100;
      const y=(rising?rand()*1.5:rand()*100)*height/100+origin[1]*height/100;
      const dx=rising?(rand()-.5)*width*.5:-(.025+rand()*.14)*width;
      const dy=rising?(-.015+rand()*.14)*height:(rand()-.5)*height*.28;
      const size=(profile.size[0]+Math.pow(rand(),2)*(profile.size[1]-profile.size[0]))*scale;
      const glint=rand()<.07,stretch=glint?1+rand()*2.5:1+rand()*.8;
      particles.push({birth,life,x,y,dx,dy,eddy:(rand()-.5)*width*(rising?.1:.02),
        width:size*(rising?1:stretch),height:size*(rising?stretch:1),
        peak:(.5+rand()*.5)*profile.brightness,phase:rand()*Math.PI*2,frequency:2+rand()*5,
        glint,color:profile.color});
    }
    return particles;
  }
  function sample(p,time,shift=[0,0],out={}){
    const u=clamp((time-p.birth)/p.life);
    const eddy=Math.sin(Math.PI*u)*Math.sin(p.phase+u*4)*p.eddy;
    out.x=p.x+p.dx*u+eddy-shift[0];out.y=p.y+p.dy*u+u*u*p.dy*.25-shift[1];
    const fade=Math.min(1,u/.055)*Math.pow(1-u,1.15);
    const shimmer=.55+.45*Math.pow(Math.sin(p.phase+u*p.frequency*Math.PI),4);
    out.alpha=time<=p.birth||time>=p.birth+p.life?0:clamp(p.peak*fade*shimmer);
    out.width=p.width;out.height=p.height;return out;
  }
  // Bound each grain analytically. The badge can turn, so include the
  // complete anchor range for the grain's lifetime. All grains share one
  // sampled path. Drawing still uses the exact sub-frame anchor and time.
  function bounds(specs,box,options){
    const {anchor,duration}=options;
    const steps=Math.ceil(duration*120/1000);
    const path=anchor?Array.from({length:steps+1},(_,i)=>{
      const [x,y]=anchor(duration*i/steps);
      return [x*box.width/100,y*box.height/100];
    }):null;
    let left=0,top=0,right=box.width,bottom=box.height;
    for(const p of specs){
      let minX=0,minY=0,maxX=0,maxY=0;
      if(path){
        const begin=Math.floor(steps*p.birth/duration);
        const end=Math.min(steps,Math.ceil(steps*(p.birth+p.life)/duration));
        minX=maxX=path[begin][0];minY=maxY=path[begin][1];
        for(let i=begin+1;i<=end;i++){
          const x=path[i][0],y=path[i][1];
          if(x<minX)minX=x;else if(x>maxX)maxX=x;
          if(y<minY)minY=y;else if(y>maxY)maxY=y;
        }
      }
      const curl=Math.abs(p.eddy);
      left=Math.min(left,p.x+Math.min(0,p.dx)-curl-maxX);
      right=Math.max(right,p.x+Math.max(0,p.dx)+curl+p.width-minX);
      top=Math.min(top,p.y+Math.min(0,1.25*p.dy)-maxY);
      bottom=Math.max(bottom,p.y+Math.max(0,1.25*p.dy)+p.height-minY);
    }
    return {left,top,right,bottom};
  }
  // One small transparent canvas per emitter replaces hundreds of animated
  // DOM layers. Geometry is measured once; draws only sample native time.
  async function play(parent,clock,options){
    if(clock.reduced)return true;
    if(options.delay&&!await clock.wait(options.delay))return false;
    const box=parent.getBoundingClientRect();if(!box.width||!box.height)return true;
    const scale=Math.max(options.scale||1,options.mobile?.55:0);
    const specs=build({...options,scale,width:box.width,height:box.height});
    const canvas=document.createElement('canvas');canvas.className='esc-particle-field';canvas.dataset.kind=options.kind;canvas.setAttribute('aria-hidden','true');
    const dpr=Math.min(2,typeof devicePixelRatio==='number'?devicePixelRatio:1);
    // Include the full wake, even after its tile slides sideways. A canvas
    // cannot overflow its bitmap like the old DOM particles could.
    let {left,top,right,bottom}=bounds(specs,box,options);
    left=Math.floor(left-5*scale);top=Math.floor(top-5*scale);
    const width=Math.ceil(right-left+5*scale),height=Math.ceil(bottom-top+5*scale);
    canvas.width=Math.ceil(width*dpr);canvas.height=Math.ceil(height*dpr);
    Object.assign(canvas.style,{left:`${left}px`,top:`${top}px`,width:`${width}px`,height:`${height}px`});
    const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return true;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    parent.append(canvas);
    const point={},shift=[0,0];
    const draw=time=>{
      ctx.clearRect(0,0,width,height);ctx.fillStyle=profiles[options.kind].color;
      ctx.globalCompositeOperation=options.kind==='telavivGold'?'lighter':'source-over';
      const offset=options.anchor?options.anchor(time):[0,0];shift[0]=offset[0]*box.width/100;shift[1]=offset[1]*box.height/100;
      // Birth times are ordered. Skip the untouched tail as well as
      // extinguished sparks before doing any trigonometry.
      for(const p of specs){
        if(p.birth>time)break;
        if(time>=p.birth+p.life)continue;
        sample(p,time,shift,point);if(point.alpha<.012)continue;
        const x=point.x-left,y=point.y-top;
        ctx.globalAlpha=point.alpha;
        ctx.fillRect(x,y,Math.max(.35*scale,point.width),Math.max(.35*scale,point.height));
        // Rare, very low-opacity halos soften bright pinpoints, not clusters.
        if(p.glint&&point.alpha>.3){
          const warm=options.kind==='telavivGold',radius=(warm?2:1.1)*scale;
          ctx.globalAlpha=point.alpha*(warm?.11:.065);
          ctx.fillRect(x-radius,y-radius,point.width+radius*2,point.height+radius*2);
        }
      }
      ctx.globalAlpha=1;
    };
    try{return await clock.animate(canvas,[{opacity:1},{opacity:1}],{duration:options.duration,easing:'linear',onFrame:draw});}
    finally{canvas.remove();}
  }
  return Object.freeze({build,play,sample,easing,translateAt,bounds});
});
