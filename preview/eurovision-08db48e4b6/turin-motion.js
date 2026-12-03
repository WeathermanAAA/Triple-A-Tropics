(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCTurin=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // RAI/EBU final VhyLh5sGRRI, source10945s + local times in TIMING.txt.
  // Rows keep their flags. A narrow green award plate arrives beside the total.
  const timing=Object.freeze({stingIn:600,stingRead:1600,stingOut:650,intro:200,
    listIn:1100,listStagger:100,listRead:700,hostOut:330,boardDelay:730,
    boardIn:1400,boardStagger:65,read:600,move:700,hold:500,
    twelve:1600,badge:430,badgeDelay:230,scoreDelay:300,twelveRead:450,
    twelveMove:600,retire:400,easing:'cubic-bezier(.3,0,.2,1)'});
  const publicTiming=Object.freeze({read:600,reveal:1600,awardRead:700,move:700,hold:600,retire:430});
  function entryFrames(){return [{offset:0,clipPath:'inset(0 100% 0 0)',opacity:1},{offset:.43,clipPath:'inset(0)',opacity:1},{offset:1,clipPath:'inset(0)',opacity:1}];}
  function waveFrames(){return [
    {offset:0,transform:'translate3d(-95%,0,0)',opacity:0},
    {offset:.12,transform:'translate3d(-76%,0,0)',opacity:.9},
    {offset:.45,transform:'translate3d(-19%,0,0)',opacity:1},
    {offset:.7,transform:'translate3d(25%,0,0)',opacity:1},
    {offset:1,transform:'translate3d(80%,0,0)',opacity:0}
  ];}
  function scanFrames(){return [{transform:'translate3d(-100%,0,0)',opacity:0},{offset:.1,opacity:1},{offset:.85,opacity:1},{transform:'translate3d(1250%,0,0)',opacity:0}];}
  function washFrames(){return [{offset:0,opacity:0},{offset:.24,opacity:0},{offset:.55,opacity:.32},{offset:.78,opacity:.2},{offset:1,opacity:0}];}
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
  function badgeFrames(){return [{transform:'translate3d(100%,0,0)',opacity:0},{offset:.14,opacity:1},{transform:'translate3d(0,0,0)',opacity:1}];}
  function rankFrames(track,from,to,mobile=false){
    return [{transform:track.transformAt(from,mobile),opacity:1},{transform:track.transformAt(to,mobile),opacity:1}];
  }
  // Fine interlaced curves, kept transparent so the live flag/name/score remain
  // part of the same bar. No raster snapshot or duplicate scoreboard lettering.
  const waveCache=new Map();
  function waveImage(colours=['#d8f6ff','#91c8e1'],bright=false){
    const palette=colours.filter(c=>/^#[\da-f]{3,8}$/i.test(c));if(!palette.length)palette.push('#a6d6e5');
    const key=palette.join(',')+bright;if(waveCache.has(key))return waveCache.get(key);
    let paths='';
    for(let i=0;i<28;i++){
      const phase=(i-13.5)*.12,points=[];
      for(let j=0;j<=128;j++){
        const a=j/128*Math.PI*2;
        const x=300+225*Math.cos(a)+63*Math.cos(3*a+phase);
        const y=50+(32+i*.35)*Math.sin(a)-25*Math.sin(3*a+phase);
        points.push(`${x.toFixed(2)},${y.toFixed(2)}`);
      }
      paths+=`<path d="M${points.join(' L')}Z" stroke="${i%3===0?'#f8ffff':palette[i%palette.length]}" stroke-opacity="${bright?.74:.55}"/>`;
    }
    const uri='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 100" preserveAspectRatio="none"><g fill="none" stroke-width="${bright?.75:.6}">${paths}</g></svg>`);
    waveCache.set(key,uri);return uri;
  }
  return Object.freeze({timing,publicTiming,entryFrames,waveFrames,scanFrames,washFrames,hostFrames,apertureFrames,badgeFrames,rankFrames,waveImage});
});
