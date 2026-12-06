(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCBasel=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // SRG/EBU sjS_fUBdmFU, 85.12–88.08 and 163.80–167.20 (25fps).
  // Public S3x6K5PzEu0, 60.20–64.00. The recipient dissolves out/in;
  // it does NOT shrink, flip, or travel visibly through neighbouring rows.
  const timing=Object.freeze({intro:200,listIn:520,listStagger:280,listRead:640,
    boardIn:640,boardStagger:24,read:640,move:1200,award:640,
    awardRead:720,hold:640,retire:320,easing:'cubic-bezier(.25,.1,.25,1)'});
  const publicTiming=Object.freeze({read:560,badge:440,count:320,awardRead:240,move:960,hold:640,resolve:560});
  const heart='polygon(50% 13%,62% 3%,80% 3%,96% 19%,100% 37%,92% 56%,50% 100%,8% 56%,0% 37%,4% 19%,20% 3%,38% 3%)';
  function entryFrames(){return [{opacity:0,clipPath:'inset(0 100% 0 0)',offset:0},{opacity:1,clipPath:'inset(0 78% 0 0)',offset:.25},{opacity:1,clipPath:'inset(0)',offset:1}];}
  function heartFrames(){return [{clipPath:heart,transform:'scale(.16)',opacity:0,offset:0},{clipPath:heart,transform:'scale(1)',opacity:1,offset:.52},{clipPath:'polygon(50% 0%,62% 0%,80% 0%,100% 0%,100% 37%,100% 56%,100% 100%,0% 100%,0% 37%,0% 0%,20% 0%,38% 0%)',transform:'scale(1)',opacity:1,offset:1}];}
  function rankFrames(track,from,to,mobile=false,featured=false){
    const start=track.transformAt(from,mobile),end=track.transformAt(to,mobile);
    if(from===to)return [{transform:start,opacity:1},{transform:end,opacity:1}];
    if(featured)return [{transform:start,opacity:1,offset:0},{transform:start,opacity:1,offset:.08},{transform:start,opacity:0,offset:.24},{transform:end,opacity:0,offset:.7},{transform:end,opacity:1,offset:.88},{transform:end,opacity:1,offset:1}];
    // Non-winning entries make space while the promoted bar is off screen.
    const cross=!mobile&&Math.floor(from/track.geometry.rowsPerColumn)!==Math.floor(to/track.geometry.rowsPerColumn);
    if(cross)return [{transform:start,opacity:1,offset:0},{transform:start,opacity:0,offset:.24},{transform:end,opacity:0,offset:.7},{transform:end,opacity:1,offset:1}];
    return [{transform:start,opacity:1,offset:0},{transform:start,opacity:1,offset:.22,easing:'cubic-bezier(.3,0,.25,1)'},{transform:end,opacity:1,offset:.82},{transform:end,opacity:1,offset:1}];
  }
  function badgeFrames(twelve=false){return twelve?
    [{transform:'scale(.15)',opacity:0,offset:0},{transform:'scale(1)',opacity:1,offset:.65},{transform:'scale(1)',opacity:1,offset:1}]:
    [{transform:'translateY(100%)',opacity:0},{transform:'translateY(0)',opacity:1}];}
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
  return Object.freeze({timing,publicTiming,heart,entryFrames,heartFrames,rankFrames,badgeFrames,heartPosition,createBackdrop});
});
