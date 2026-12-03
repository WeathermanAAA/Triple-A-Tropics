(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCTurin=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // RAI/EBU final VhyLh5sGRRI, source10945s + local times in TIMING.txt.
  // Rows keep their flags. A narrow green award plate arrives beside the total.
  const timing=Object.freeze({stingIn:600,stingRead:1600,stingOut:650,intro:200,
    listIn:1100,listStagger:100,listRead:700,hostOut:330,boardDelay:730,
    boardIn:1400,boardStagger:65,read:600,move:400,hold:500,
    twelve:1600,badge:360,badgeDelay:160,scoreDelay:520,twelveRead:300,
    twelveMove:400,retire:400,easing:'cubic-bezier(.3,0,.2,1)'});
  const publicTiming=Object.freeze({read:600,reveal:1600,awardRead:700,move:400,hold:600,retire:430});
  function entryFrames(){return [{offset:0,clipPath:'inset(0 100% 0 0)',opacity:1},{offset:.43,clipPath:'inset(0)',opacity:1},{offset:1,clipPath:'inset(0)',opacity:1}];}
  function entryInkFrames(name){return [{offset:0,opacity:0},{offset:name?.45:.7,opacity:0},{offset:name?.65:.87,opacity:1},{offset:1,opacity:1}];}
  function hostFrames(){return [{clipPath:'inset(0)'},{clipPath:'inset(0 0 100% 0)'}];}
  // Even-odd aperture reveals the actual next jury, without a duplicate UI or
  // raster screenshot. Every vertex interpolates on the shared native clock.
  function apertureFrames(){
    return [[0,0],[.2,330],[.44,525],[.72,800],[1,1180]].map(([offset,r])=>{
      const pts=['0% 0%','100% 0%','100% 100%','0% 100%','0% 0%'];
      for(let i=0;i<=72;i++){const a=i/72*Math.PI*2;pts.push(`${(50+Math.cos(a)*r/19.2).toFixed(4)}% ${(50+Math.sin(a)*r/10.8).toFixed(4)}%`);}
      return {offset,clipPath:`polygon(evenodd,${pts.join(',')})`};
    });
  }
  function badgeFrames(){return [{offset:0,transform:'translate3d(220%,0,0)',opacity:1},{offset:.3,transform:'translate3d(140%,0,0)',opacity:1},{offset:.86,transform:'translate3d(0,0,0)',opacity:1},{offset:1,transform:'translate3d(0,0,0)',opacity:1}];}
  function rankFrames(track,from,to,mobile=false){
    const start=track.transformAt(from,mobile),end=track.transformAt(to,mobile);
    const values=t=>t.match(/[-\d.]+(?=%)/g).map(Number),a=values(start),b=values(end);
    // Source flag positions trace a symmetric cosine glide over ten 25fps frames.
    return Array.from({length:41},(_,i)=>{
      const offset=i/40,p=(1-Math.cos(Math.PI*offset))/2;
      const transform=i===0?start:i===40?end:`translate(${a.map((v,k)=>(v+(b[k]-v)*p).toFixed(8)+'%').join(', ')})`;
      return {offset,transform,opacity:1};
    });
  }
  // Optical geometry is live vector artwork: no source badge, score, or name
  // can survive inside it. One cached surface moves on the compositor per bar.
  const opticalSurfaces=new Map();
  function opticalSvg(colours,bright=false){
    const clean=(colours||[]).filter(c=>/^#[0-9a-f]{3,6}$/i.test(c));
    const key=[bright,...clean].join('|');if(opticalSurfaces.has(key))return opticalSurfaces.get(key);
    const a=bright?'#e7faff':clean[0]||'#b4dacd',b=bright?'#8fdcef':clean.at(-1)||a;
    const paths=[];
    for(let i=0;i<64;i++){
      const angle=i/64*Math.PI*2,a=37*Math.sin(angle),b=7*Math.cos(angle),v=n=>n.toFixed(2);
      paths.push(`<path d="M0,30 C80,${v(30+a+b)} 160,${v(30+a-b)} 241,30 C322,${v(30-a+b)} 402,${v(30-a-b)} 482,30"/>`);
    }
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 482 60" preserveAspectRatio="none"><defs><linearGradient id="thread"><stop stop-color="${a}" stop-opacity="0"/><stop offset=".16" stop-color="${a}" stop-opacity=".35"/><stop offset=".49" stop-color="${bright?'#fff':a}" stop-opacity=".85"/><stop offset=".68" stop-color="${b}" stop-opacity=".5"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></linearGradient><radialGradient id="light"><stop stop-color="${bright?'#fff':a}" stop-opacity="${bright?'.5':'.2'}"/><stop offset=".35" stop-color="${b}" stop-opacity=".17"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></radialGradient></defs><ellipse cx="244" cy="30" rx="190" ry="30" fill="url(#light)"/><g fill="none" stroke="url(#thread)" stroke-width=".58">${paths.join('')}</g></svg>`;
    const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);opticalSurfaces.set(key,url);return url;
  }
  function opticalFrames(){return [
    {offset:0,transform:'translate3d(-100%,0,0)',opacity:0},
    {offset:.08,opacity:1},
    {offset:.88,opacity:1},
    {offset:1,transform:'translate3d(100%,0,0)',opacity:0}
  ];}
  function countryFilter(colours){
    const rgb=c=>{const h=c.slice(1);return (h.length===3?h.split('').map(c=>c+c).join(''):h).match(/../g).map(v=>parseInt(v,16)/255);};
    const palette=colours.slice().reverse().map(rgb),base=[20/255,11/255,42/255];
    const targets=[palette[0],palette.at(-1),palette.length>2?palette[1]:[1,1,1]],gains=[.3,.22,.6];
    const inverse=[[3.20855615,-4.70588235,1.4973262],[-.53475936,-5.88235294,6.4171123],[.06238859,2.35294118,-.7486631]];
    const result={},serial=m=>m.map(v=>Number(v.toFixed(8))).join(' ');
    ['Red','Blue','Silver'].forEach((key,k)=>{
      const c=inverse[k],bias=-c.reduce((n,v,i)=>n+v*base[i],0),channel=[...c,0,bias];
      // Separate nonnegative light channels before tinting. A single matrix
      // let negative red cancel highlights and leave blue/grey source residue.
      result[key+'Channel']=serial([...channel,...channel,...channel,0,0,0,1,0]);
      result[key+'Tint']=serial(targets[k].flatMap(v=>[v*gains[k],0,0,0,0]).concat([0,0,0,1,0]));
    });return result;
  }
  function flagLightFrames(bright=true){return [{offset:0,filter:'brightness(1)'},{offset:.18,filter:'brightness(1)'},{offset:.38,filter:`brightness(${bright?2.1:1.12})`},{offset:.7,filter:`brightness(${bright?1.15:1.04})`},{offset:1,filter:'none'}];}
  return Object.freeze({timing,publicTiming,entryFrames,entryInkFrames,hostFrames,apertureFrames,badgeFrames,rankFrames,countryFilter,opticalSvg,opticalFrames,flagLightFrames});
});
