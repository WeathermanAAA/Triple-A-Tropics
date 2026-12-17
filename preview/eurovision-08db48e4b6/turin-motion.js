(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCTurin=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // RAI/EBU final VhyLh5sGRRI, source10945s + local times in TIMING.txt.
  // Rows keep their flags. A narrow green award plate arrives beside the total.
  const timing=Object.freeze({stingIn:900,stingRead:2040,stingOut:640,stingList:400,intro:200,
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
    const radii=[[0,0],[.2,330],[.44,525],[.72,800],[1,1180]];
    // Keep the measured ring positions. Share the tangent on each side of
    // a sample so the opening never lurches at the edge of the title disc.
    const speeds=[1650,1100,890,1150,1400];
    return radii.map(([offset,r],index)=>{
      const pts=['0% 0%','100% 0%','100% 100%','0% 100%','0% 0%'];
      for(let i=0;i<=72;i++){const a=i/72*Math.PI*2;pts.push(`${(50+Math.cos(a)*r/19.2).toFixed(4)}% ${(50+Math.sin(a)*r/10.8).toFixed(4)}%`);}
      const next=radii[index+1],scale=next?(next[0]-offset)/(3*(next[1]-r)):0;
      const easing=next?`cubic-bezier(.333333,${speeds[index]*scale},.666667,${1-speeds[index+1]*scale})`:'linear';
      return {offset,opacity:[1,.94,.7,.18,0][index],clipPath:`polygon(evenodd,${pts.join(',')})`,easing};
    });
  }
  // Netherlands 6.47–10.05. The mesh is already moving in the source
  // plate. A travelling, slightly scalloped edge reveals it over the picture.
  // The type comes into focus later and stays above the outgoing aperture.
  function countryFrames(){
    const {stingIn,stingRead,stingOut}=timing;
    const hold=stingIn+stingRead,duration=hold+stingOut;
    function rim(radius,angle){
      const points=[];
      for(let i=0;i<144;i++){
        const a=i*Math.PI/72;
        const r=radius*(1+.033*Math.sin(a*12+angle)+.018*Math.cos(a*24-angle));
        points.push((50+r*Math.cos(a)/19.2).toFixed(3)+'% '+(50+r*Math.sin(a)/10.8).toFixed(3)+'%');
      }
      return 'polygon('+points.join(',')+')';
    }
    const enter=[[0,0,0],[130,240,.42],[230,420,.67],[330,545,.79],[470,653,.93],
      [570,726,1],[660,823,1],[780,979,1],[900,1180,1]]
      .map(([ms,r,opacity])=>({offset:ms/stingIn,clipPath:rim(r,ms*.009),opacity}));
    // The existing wire footage already contains the last part of the
    // zoom. Its wings clear the top of the frame at about 400ms.
    const mesh=[[0,.23],[130,.51],[230,.7],[380,.9],[540,.968],[700,.99],[900,1],
      [hold,1],[hold+150,1.05],[hold+320,1.24],[duration,1.78]]
      .map(([ms,s])=>({offset:ms/duration,transform:'scale('+s+')'}));
    // Netherlands spans 42, 51, 59 and 64 pixels on the 272-wide study.
    // The lettering outruns the disc just as the next presenter appears.
    const title=[[0,0,.4],[150,0,.43],[210,.28,.5],[300,.58,.56],[400,.86,.63],
      [500,1,.68],[620,1,.74],[800,1,.79],[1100,1,.83],[1520,1,.855],[hold,1,.855],
      [hold+60,1,.93],[hold+160,.8,1],[hold+260,.53,1.23],[hold+360,.15,1.52],[hold+425,0,1.67],[duration,0,1.67]]
      .map(([ms,opacity,s])=>({offset:ms/duration,opacity,transform:'scale('+s+')'}));
    // The outer silver ring leads the dissolving mesh by about 120ms.
    const ring=[[0,.98,0],[60,1.51,.36],[160,2.07,.54],[260,2.58,.48],[360,3.13,.28],[465,3.75,0],[640,4.6,0]]
      .map(([ms,s,opacity])=>({offset:ms/stingOut,opacity,transform:'scale('+s+')'}));
    return {enter,mesh,title,ring,duration};
  }
  function badgeFrames(){
    // Greece 57.13–57.60. The leading edge clears the counter at x434,
    // then decelerates to x350. Keep the terminal hold under the wire light.
    const stops=[[0,482],[40,464],[108,434],[148,407],[188,384],[228,366],[268,354],[310,350],[360,350]];
    const speed=stops.map(([ms,x],i)=>{
      if(i===0)return -.45;
      if(i>=stops.length-2)return 0;
      return (stops[i+1][1]-stops[i-1][1])/(stops[i+1][0]-stops[i-1][0]);
    });
    return stops.map(([ms,x],i)=>{
      const next=stops[i+1],factor=next&&x!==next[1]?(next[0]-ms)/(3*(next[1]-x)):0;
      const easing=factor?`cubic-bezier(.333333,${speed[i]*factor},.666667,${1-speed[i+1]*factor})`:'linear';
      return {offset:ms/timing.badge,opacity:1,easing,
        transform:x===350?'translate3d(0,0,0)':`translate3d(${(x-350)/.6}%,0,0)`};
    });
  }
  function rankFrames(track,from,to,mobile=false){
    const start=track.transformAt(from,mobile),end=track.transformAt(to,mobile);
    const values=t=>t.match(/[-\d.]+(?=%)/g).map(Number),a=values(start),b=values(end);
    // 25fps flag displacements. Interpolate both axes with one continuous
    // tangent at each native frame, including zero speed at the two ends.
    const path=[0,12,47,102,172,248,325,394,449,484,496];
    const slope=i=>i===0||i===10?0:(path[i+1]-path[i-1])/2;
    return Array.from({length:41},(_,i)=>{
      const offset=i/40,j=Math.min(9,Math.floor(i/4)),u=i/4-j;
      const p=(path[j]+(path[j+1]-path[j])*u*u*(3-2*u)+u*(1-u)*((1-u)*slope(j)-u*slope(j+1)))/496;
      const transform=i===0?start:i===40?end:`translate(${a.map((v,k)=>(v+(b[k]-v)*p).toFixed(8)+'%').join(', ')})`;
      return {offset,transform,opacity:1};
    });
  }
  const preparedWaves=new WeakMap();
  function waveScale(texture){const scale=texture?.naturalWidth/3402;return scale===1||scale===2?scale:0;}
  // Match the physical display pixels, avoiding a fixed-size intermediate
  // surface followed by a second browser resize. The light extends 10px above
  // and below the native 60px bar; changing density never changes bar geometry.
  function waveSize(width,height,dpr=1){
    const density=Math.max(1,Math.min(4,Number.isFinite(dpr)?dpr:1));
    return {width:Math.max(1,Math.ceil(width*density)),height:Math.max(1,Math.ceil(height*4/3*density))};
  }
  function prepareWave(texture,makeBitmap=typeof createImageBitmap==='function'?createImageBitmap:null){
    if(!texture||!makeBitmap)return Promise.resolve(false);
    const cached=preparedWaves.get(texture);if(cached)return cached.ready;
    const entry={frames:null,ready:null};preparedWaves.set(texture,entry);
    entry.ready=(async()=>{
      const frames=[];let source;
      try{
        if(typeof texture.decode==='function')await texture.decode();
        const scale=waveScale(texture);if(!scale){preparedWaves.delete(texture);return false;}
        source=await makeBitmap(texture);
        for(let i=0;i<49;i++)frames.push(await makeBitmap(source,(i%7*486+2)*scale,(Math.floor(i/7)*84+2)*scale,482*scale,80*scale));
        entry.frames=frames;return true;
      }catch{for(const f of frames)f.close?.();preparedWaves.delete(texture);return false;}
      finally{source?.close?.();}
    })();return entry.ready;
  }
  const waveTints=new WeakMap();
  function countryField(colours){return `linear-gradient(110deg,${colours.map((c,i)=>`${c} ${Math.round(i/(colours.length-1)*100)}%`).join(',')})`;}
  function colourField(ctx,w,h,colours){
    const cached=waveTints.get(ctx);
    if(cached?.w===w&&cached.h===h&&cached.colours===colours)return cached.gradient;
    const gradient=ctx.createLinearGradient(0,0,w*.45,h);
    const palette=[...colours,...colours.slice().reverse()];
    palette.forEach((colour,i)=>gradient.addColorStop(i/(palette.length-1),colour));
    waveTints.set(ctx,{w,h,colours,gradient});return gradient;
  }
  // The 30fps recording repeats native 25fps images. Blend unique SOURCE
  // images on an even clock; do not invent a travelling shape or translate
  // the pixels using the speed of the discarded procedural reconstruction.
  const sourceFrames=Object.freeze({
    entry:Object.freeze(Array.from({length:49},(_,i)=>i).filter(i=>![5,11,12,17,23,29,35,41,47].includes(i))),
    award:Object.freeze(Array.from({length:49},(_,i)=>i).filter(i=>![1,7,13,19,25,31,37,43].includes(i)))
  });
  // The full board can have two columns of simultaneous wire extracts.
  // Sample the prepared pair directly without allocating arrays per row.
  function waveCell(ctx,texture,frames,i,alpha,scale,w,h){
    const frame=frames?.[i];
    ctx.globalAlpha=alpha;
    if(frame)ctx.drawImage(frame,0,0,482*scale,80*scale,0,0,w,h);
    else ctx.drawImage(texture,(i%7*486+2)*scale,(Math.floor(i/7)*84+2)*scale,482*scale,80*scale,0,0,w,h);
  }
  function drawWave(ctx,p,w,h,texture,tint){
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);
    const scale=waveScale(texture);if(p<=0||p>=1||!scale)return;
    const sequence=tint?sourceFrames.entry:sourceFrames.award;
    const f=p*(sequence.length-1),at=Math.floor(f),a=sequence[at],b=sequence[Math.min(sequence.length-1,at+1)],mix=f-at;
    ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.globalCompositeOperation='lighter';
    const frames=preparedWaves.get(texture)?.frames;
    waveCell(ctx,texture,frames,a,1-mix,scale,w,h);
    if(mix>0)waveCell(ctx,texture,frames,b,mix,scale,w,h);
    if(tint){ctx.globalCompositeOperation='source-atop';ctx.globalAlpha=.82;ctx.fillStyle=colourField(ctx,w,h,tint);ctx.fillRect(0,0,w,h);}
    ctx.restore();
  }
  function flagLightFrames(bright=true){return [{offset:0,filter:'brightness(1)'},{offset:.18,filter:'brightness(1)'},{offset:.38,filter:`brightness(${bright?2.1:1.12})`},{offset:.7,filter:`brightness(${bright?1.15:1.04})`},{offset:1,filter:'brightness(1)'}];}
  return Object.freeze({timing,publicTiming,entryFrames,entryInkFrames,hostFrames,apertureFrames,countryFrames,badgeFrames,rankFrames,prepareWave,drawWave,waveSize,flagLightFrames});
});
