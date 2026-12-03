(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCTurin=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // RAI/EBU final VhyLh5sGRRI, source10945s + local times in TIMING.txt.
  // Rows keep their flags. A narrow green award plate arrives beside the total.
  const timing=Object.freeze({stingIn:600,stingRead:1600,stingOut:650,intro:200,
    listIn:800,listStagger:100,listRead:700,hostOut:430,boardDelay:400,
    boardIn:900,boardStagger:90,read:600,move:700,hold:500,
    twelve:1600,badge:430,badgeDelay:230,scoreDelay:300,twelveRead:450,
    twelveMove:600,retire:400,easing:'cubic-bezier(.3,0,.2,1)'});
  const publicTiming=Object.freeze({read:600,reveal:1600,awardRead:700,move:700,hold:600,retire:430});
  function entryFrames(){return [{clipPath:'inset(0 100% 0 0)',opacity:1},{clipPath:'inset(0)',opacity:1}];}
  function waveFrames(){return [
    {offset:0,transform:'translate3d(-86%,0,0)',opacity:0},
    {offset:.09,opacity:1},{offset:.76,opacity:1},
    {offset:1,transform:'translate3d(100%,0,0)',opacity:0}
  ];}
  function badgeFrames(){return [{transform:'translate3d(220%,0,0)',opacity:0},{offset:.14,opacity:1},{transform:'translate3d(0,0,0)',opacity:1}];}
  function rankFrames(track,from,to,mobile=false){
    return [{transform:track.transformAt(from,mobile),opacity:1},{transform:track.transformAt(to,mobile),opacity:1}];
  }
  // Fine interlaced curves, kept transparent so the live flag/name/score remain
  // part of the same bar. No raster snapshot or duplicate scoreboard lettering.
  function waveImage(colours=['#d8f6ff','#91c8e1'],bright=false){
    const palette=colours.filter(c=>/^#[\da-f]{3,8}$/i.test(c));if(!palette.length)palette.push('#a6d6e5');
    let paths='';
    for(let i=0;i<38;i++){
      const phase=i*.11,points=[];
      for(let x=0;x<=600;x+=10){
        const envelope=Math.sin(Math.PI*x/600);
        const y=50+Math.sin(x/88+phase)*envelope*(20+i*.56);
        points.push(`${x},${y.toFixed(2)}`);
      }
      paths+=`<path d="M${points.join(' L')}" stroke="${i%5===0?'#f8ffff':palette[i%palette.length]}" stroke-opacity="${bright?.8:.65}"/>`;
    }
    return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 100" preserveAspectRatio="none"><g fill="none" stroke-width="${bright?1.05:.7}">${paths}</g></svg>`);
  }
  return Object.freeze({timing,publicTiming,entryFrames,waveFrames,badgeFrames,rankFrames,waveImage});
});
