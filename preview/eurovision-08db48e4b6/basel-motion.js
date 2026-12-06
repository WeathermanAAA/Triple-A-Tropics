(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCBasel=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // SRG/EBU sjS_fUBdmFU, 84.96–88.08 and 163.76–168.44 (25fps).
  // Public S3x6K5PzEu0, 60.20–64.00. The recipient dissolves out/in;
  // it does NOT shrink, flip, or travel visibly through neighbouring rows.
  const palette=Object.freeze({purple:'#5b12b0',pink:'#ab00bc',cyan:'#1ceed4'});
  const timing=Object.freeze({intro:200,listIn:800,listStagger:280,listRead:640,
    boardIn:760,boardStagger:24,read:640,move:2000,award:360,count:400,
    awardRead:240,wash:640,heart:760,heartDelay:440,hold:960,retire:360,
    easing:'cubic-bezier(.25,.1,.25,1)'});
  const publicTiming=Object.freeze({read:560,badge:360,count:400,awardRead:240,move:960,hold:640,resolve:560});
  const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
  const smooth=n=>{n=clamp(n);return n*n*(3-2*n);};
  // Curved contours sampled once; flag/badge morphs keep the same point count.
  const curves=[[32,59,25,50,3,36,3,20],[3,20,3,0,24,-1,32,13],[32,13,43,-2,62,2,61,20],[61,20,60,35,42,51,32,59]];
  const outline=curves.flatMap(c=>Array.from({length:16},(_,i)=>{const t=i/16,u=1-t;return [u*u*u*c[0]+3*u*u*t*c[2]+3*u*t*t*c[4]+t*t*t*c[6],u*u*u*c[1]+3*u*u*t*c[3]+3*u*t*t*c[5]+t*t*t*c[7]];}));
  const polygon=points=>'polygon('+points.map(([x,y])=>`${(x/64*100).toFixed(3)}% ${(y/64*100).toFixed(3)}%`).join(',')+')';
  const heart=polygon(outline);
  const square=polygon(outline.map(([x,y])=>{const dx=x-32,dy=y-32,k=32/Math.max(Math.abs(dx),Math.abs(dy));return [32+dx*k,32+dy*k];}));
  function entryFrames(){return [{opacity:0,offset:0},{opacity:0,offset:.28},{opacity:1,offset:.52},{opacity:1,offset:1}];}
  function heartFrames(){return [{clipPath:heart,transform:'scale(.2)',opacity:0,offset:0},{clipPath:heart,transform:'scale(.82)',opacity:1,offset:.18},{clipPath:heart,transform:'scale(.88)',opacity:1,offset:.62},{clipPath:square,transform:'scale(1)',opacity:1,offset:1}];}
  function rankFrames(track,from,to,mobile=false,featured=false,batch=false){
    const start=track.transformAt(from,mobile),end=track.transformAt(to,mobile);
    if(from===to)return [{transform:start,opacity:1},{transform:end,opacity:1}];
    const cross=!mobile&&Math.floor(from/track.geometry.rowsPerColumn)!==Math.floor(to/track.geometry.rowsPerColumn);
    // Jury source165.00–166.96: old lower slots dissolve first; new lower
    // slots fill first. Awarded rows can fall as well as rise in this group.
    const slots=Math.min(13,mobile?track.geometry.count:track.geometry.rowsPerColumn);
    const local=n=>Math.min(slots-1,n%(mobile?track.geometry.count:track.geometry.rowsPerColumn));
    const out=batch?(slots-1-local(from))*.02:.08;
    const back=batch?.52+(slots-1-local(to))*.024:.7;
    if(featured||cross)return [{transform:start,opacity:1,offset:0},{transform:start,opacity:1,offset:out},{transform:start,opacity:0,offset:out+.08},{transform:end,opacity:0,offset:back},{transform:end,opacity:1,offset:back+(batch?.08:.12)},{transform:end,opacity:1,offset:1}];
    // 25fps tracking: Norway 511→865px in280ms; France/Finland/Austria
    // follow the same fast launch and soft landing, staggered by destination.
    const begin=batch?.452+(slots-1-local(to))*.028+(from===0?.04:0):.22,finish=batch?begin+.14:.82;
    return [{transform:start,opacity:1,offset:0},{transform:start,opacity:1,offset:begin,easing:batch?'cubic-bezier(.199,.016,.326,1)':'cubic-bezier(.4,0,.2,1)'},{transform:end,opacity:1,offset:finish},{transform:end,opacity:1,offset:1}];
  }
  function badgeFrames(){return [{transform:'none',clipPath:'inset(0 0 100% 0)',opacity:0},{transform:'none',clipPath:'inset(0)',opacity:1}];}
  function twelveHeartFrames(){return [
    {transform:'scale(.04) rotateY(45deg) rotate(-10deg)',opacity:0,offset:0},
    {transform:'scale(.30) rotateY(38deg) rotate(-10deg)',opacity:1,offset:.16},
    {transform:'scale(.68) rotateY(24deg) rotate(-10deg)',opacity:1,offset:.32},
    {transform:'scale(1.05) rotateY(12deg) rotate(-10deg)',opacity:1,offset:.53},
    {transform:'scale(1.48) rotateY(0deg) rotate(-8deg)',opacity:1,offset:.69},
    {transform:'scale(2.2) rotateY(0deg) rotate(-4deg)',opacity:1,offset:.86},
    {transform:'scale(3.4) rotateY(0deg) rotate(0deg)',opacity:1,offset:1}
  ];}
  function twelveNumberFrames(){return [
    {color:palette.purple,opacity:1,offset:0},
    {color:palette.purple,opacity:1,offset:.14},
    {color:palette.pink,opacity:.15,offset:.24},
    {color:'#fff',opacity:.35,offset:.32},
    {color:'#fff',opacity:1,offset:.58},
    {color:'#fff',opacity:1,offset:1}
  ];}
  // Source-sized optical material only: country names and score ink stay DOM
  // text. Hearts grow into the plate rather than flying above or outside it.
  function surfaceFrame(progress,width=316,reverse=false){
    const p=clamp(progress),front=-160+(width+200)*p,solid=clamp(front-30,0,width),hearts=[];
    if(p>0&&p<1)for(let r=0;r<4;r++)for(let c=0;c<=Math.ceil(width/16);c++){
      const x=c*16+(r%2)*4,growth=smooth((front+160-x)/190),size=29*growth*growth;
      if(size<.1||x<solid-20||x>width+15)continue;
      hearts.push({x:reverse?width-x:x,y:r*16+6,size});
    }
    return {solid:p===1?width:solid,left:reverse?width-(p===1?width:solid):0,hearts};
  }
  // The point cap seeds its own heart grid while the name plate is still
  // forming. It is not the last 60px of one long wipe (source85.24–85.72).
  function capFrame(progress){
    const p=clamp(progress),solid=60*smooth((p-.65)/.25),hearts=[];
    if(p>0&&p<.9)for(let r=0;r<4;r++)for(let c=0;c<4;c++){
      const x=6+c*16,growth=smooth((p-.22-(c+(r%2))*.018)/.55),size=44*growth*growth;
      if(size>.1&&x>solid-20)hearts.push({x,y:6+r*16,size});
    }
    return {solid,left:0,hearts};
  }
  function surfaceLayers(progress,width,{points=false,awarded=false,reverse=false,colour=palette.cyan}={}){
    if(!points)return [{left:0,right:width,colour,frame:surfaceFrame(progress,width,reverse)}];
    const face=width-(awarded?120:60),layers=[{left:0,right:face,colour,frame:surfaceFrame(clamp((progress-.12)/.78),face)}];
    if(awarded)layers.push({left:face,right:width-60,colour:palette.pink,frame:capFrame(progress)});
    layers.push({left:width-60,right:width,colour:'#fff',frame:capFrame(progress)});return layers;
  }
  const surfaceStamps=new Map();
  function createSurface(canvas,{width=316,reverse=false,points=false,awarded=false,colour=palette.cyan}={}){
    const rect=canvas.getBoundingClientRect(),density=Math.min(3,typeof devicePixelRatio==='number'?devicePixelRatio:1);
    if(rect.height>0)width=rect.width*60/rect.height;
    canvas.width=Math.max(1,Math.ceil(rect.width*density));canvas.height=Math.max(1,Math.ceil(rect.height*density));
    const ctx=canvas.getContext('2d'),stamps=surfaceStamps;
    function stamp(colour){
      if(stamps.has(colour))return stamps.get(colour);
      const image=document.createElement('canvas');image.width=64;image.height=64;const c=image.getContext('2d');c.fillStyle=colour;c.beginPath();
      const rotate=(x,y)=>[32+(x-32)*Math.cos(-.12)-(y-32)*Math.sin(-.12),32+(x-32)*Math.sin(-.12)+(y-32)*Math.cos(-.12)];
      c.moveTo(...rotate(32,59));for(const v of curves)c.bezierCurveTo(...rotate(v[2],v[3]),...rotate(v[4],v[5]),...rotate(v[6],v[7]));c.fill();stamps.set(colour,image);return image;
    }
    return progress=>{
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.setTransform(canvas.width/width,0,0,canvas.height/60,0,0);
      for(const layer of surfaceLayers(progress,width,{points,awarded,reverse,colour})){
        const f=layer.frame;ctx.save();ctx.beginPath();ctx.rect(layer.left,0,layer.right-layer.left,60);ctx.clip();
        ctx.fillStyle=layer.colour;if(f.solid>0)ctx.fillRect(layer.left+f.left,0,f.solid,60);
        for(const h of f.hearts)ctx.drawImage(stamp(layer.colour),layer.left+h.x-h.size/2,h.y-h.size/2,h.size,h.size);
        ctx.restore();
      }
    };
  }
  // A continuous, closed 24s surface, not a translated still of particles.
  // Each heart is carried by two smooth travelling waves on a perspective grid.
  function heartPosition(column,row,time){
    const u=column/79,v=row/35,angle=time*Math.PI*2/24;
    const x=-.08+u*1.17+.035*Math.sin(v*9+angle+u*2);
    const wave=Math.sin(u*6.6+angle+v*.9)*(.08+.08*v)+Math.sin(u*11-angle+v*3)*.026;
    const y=.20+v*.86+wave+(1-u)*.055*Math.sin(v*6+angle);
    const size=(.0023+.0068*v)*(1.1-.52*u);
    return {x,y,size,alpha:(.21+.46*v)*(.72+.28*Math.cos(u*8+v*5-angle)),rotation:Math.sin(u*6+angle)*.2};
  }
  function createBackdrop(canvas){
    if(typeof requestAnimationFrame!=='function')return {sync(){}};
    const ctx=canvas.getContext('2d',{alpha:false});let handle=null,running=false,reduced=false,visible=false;
    const stamp=document.createElement('canvas');stamp.width=64;stamp.height=64;
    const ink=stamp.getContext('2d');ink.fillStyle='#ae46dc';ink.beginPath();
    ink.moveTo(32,59);ink.bezierCurveTo(25,50,3,36,3,20);ink.bezierCurveTo(3,0,24,-1,32,13);ink.bezierCurveTo(43,-2,62,2,61,20);ink.bezierCurveTo(60,35,42,51,32,59);ink.fill();
    function paint(ms){
      handle=null;if(!visible)return;
      const bounds=canvas.getBoundingClientRect(),width=Math.max(1,Math.min(2560,Math.round(bounds.width*Math.min(devicePixelRatio||1,2)))),height=Math.max(1,Math.round(width*bounds.height/Math.max(1,bounds.width)));
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
      ctx.globalAlpha=1;ctx.fillStyle='#000';ctx.fillRect(0,0,width,height);
      const t=reduced?0:ms/1000;
      for(let j=0;j<36;j++)for(let i=0;i<80;i++){
        const p=heartPosition(i,j,t),s=p.size*width;
        ctx.globalAlpha=p.alpha;ctx.setTransform(Math.cos(p.rotation),Math.sin(p.rotation),-Math.sin(p.rotation),Math.cos(p.rotation),p.x*width,p.y*height);ctx.drawImage(stamp,-s/2,-s/2,s,s);
      }
      ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;
      if(running)handle=requestAnimationFrame(paint);
    }
    return {sync(show,reduce=false){visible=show;reduced=reduce;running=show&&!reduce;
      if(!show||reduce){if(handle!==null)cancelAnimationFrame(handle);handle=null;}
      if(show&&handle===null)handle=requestAnimationFrame(paint);
    }};
  }
  return Object.freeze({palette,timing,publicTiming,heart,entryFrames,heartFrames,rankFrames,badgeFrames,twelveHeartFrames,twelveNumberFrames,surfaceFrame,capFrame,surfaceLayers,createSurface,heartPosition,createBackdrop});
});
