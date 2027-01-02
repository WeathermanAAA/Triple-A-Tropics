(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCTurin=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // RAI/EBU final VhyLh5sGRRI, source10945s + local times in TIMING.txt.
  // Rows keep their flags. A narrow green award plate arrives beside the total.
  const timing=Object.freeze({stingIn:900,stingRead:2040,stingOut:640,stingList:60,intro:200,
    listIn:1600,listStagger:40,listScores:2010,listSlide:320,listRead:700,hostOut:330,boardDelay:730,
    boardIn:1400,boardStagger:65,read:600,move:400,hold:500,
    twelve:1600,badge:360,badgeDelay:160,scoreDelay:520,twelveRead:300,
    twelveMove:400,retire:400,easing:'cubic-bezier(.3,0,.2,1)'});
  const publicTiming=Object.freeze({read:600,reveal:1600,awardRead:700,move:400,hold:600,retire:430});
  function entryFrames(){return [{offset:0,clipPath:'inset(0 100% 0 0)',opacity:1},{offset:.43,clipPath:'inset(0)',opacity:1},{offset:1,clipPath:'inset(0)',opacity:1}];}
  function entryInkFrames(name){return [{offset:0,opacity:0},{offset:name?.45:.7,opacity:0},{offset:name?.65:.87,opacity:1},{offset:1,opacity:1}];}
  // The nine compact wires run down the left column and then the right.
  // Uncover the flag with the first filament. The name follows the pinch
  // of the second wave, while the two sets of digits travel as one plate.
  function listRowFrames(){
    return wireTrack([[0,0,-30],[80,122,-24],[120,222,-20],[160,313,-16],[200,398,-12],
      [245,482,-8],[680,482,14],[1040,482,64],[1280,482,100],[timing.listIn,482,100]],
      timing.listIn,(_,x,fill)=>({clipPath:'inset(0 '+(482-x)/4.82+'% 0 0)',opacity:1,'--turin-fill':fill+'%'}));
  }
  function listNameFrames(){
    return wireTrack([[0,0],[680,0],[730,20],[800,52],[900,76],[1020,100],[timing.listIn,100]],
      timing.listIn,(_,x)=>({clipPath:'inset(0 '+(100-x)+'% 0 0)',opacity:1}));
  }
  function listScoreFrames(){
    // The 30 Hz capture repeats poses around 5100 and 5300 ms.
    // Interpolate the unique leading-edge samples on the native clock.
    return wireTrack([[0,482],[23,468],[68,440],[118,414],[158,392],[192,374],
      [225,361],[259,354],[timing.listSlide,350]],timing.listSlide,
      (_,x)=>({transform:'translateX('+(x-350)/4.82+'%)'}));
  }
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
      // Feather only outside the open iris. Its live centre must remain
      // fully transparent as the incoming camera and score bars appear.
      const edge=r+(index===0?0:132);
      return {offset,opacity:[1,.94,.7,.18,0][index],clipPath:`polygon(evenodd,${pts.join(',')})`,
        maskSize:'181.25% 322.2222%, '+edge/9.6+'% '+edge/5.4+'%',easing};
    });
  }
  // Keep a common velocity at either side of a measured pose. The harmonic
  // mean also brings the mesh to rest where the direction changes.
  function wireTrack(samples, duration, pose) {
    const slopes = samples.slice(1).map(([t,x],i)=>(x-samples[i][1])/(t-samples[i][0]));
    const speed = samples.map((_,i)=>{
      const a=slopes[i-1], b=slopes[i];
      if(i===0)return b;
      if(i===slopes.length)return a;
      return a*b>0 ? 2*a*b/(a+b) : 0;
    });
    return samples.map(([ms,x,...coords],i)=>{
      const d=slopes[i]*3;
      const easing=d?`cubic-bezier(.333333,${speed[i]/d},.666667,${1-speed[i+1]/d})`:'linear';
      return {offset:ms/duration,easing,...pose(ms,x,...coords)};
    });
  }

  // The RAI plate begins after the first wave. Its leading silver filament
  // is separate from the opening matte, then runs ahead of the exit iris.
  // Keep its stroke thin as it expands, even when the whole circle is larger
  // than the viewport. All poses use matching vertices and a sharp centre.
  function wireEdge(ms,r,opacity,amplitude) {
    const outer=[],inner=[],scale=r/315,phase=ms*.009;
    const thickness=Math.min(9,(2.5+amplitude*3.4)/scale);
    for(let i=0;i<=168;i++){
      const a=i*Math.PI/84;
      const ripple=.044*Math.sin(12*a+phase)+.018*Math.cos(24*a-phase)+.009*Math.cos(34*a+phase)+.006*Math.sin(65*a-phase);
      const b=315*(1+amplitude*ripple);
      const point=d=>(50+Math.cos(a)*d/6.8).toFixed(3)+'% '+(50+Math.sin(a)*d/6.8).toFixed(3)+'%';
      outer.push(point(b));inner.push(point(b-thickness));
    }
    return {transform:'scale('+scale+')',opacity,
      clipPath:'polygon(evenodd,'+outer.join(',')+','+inner.reverse().join(',')+')'};
  }

  // Netherlands 6.47–10.05. The incoming light spreads much further than
  // the solid centre. The source retains its own, slower disc enlargement.
  let wireFrames;
  function countryFrames(){
    if(wireFrames)return wireFrames;
    const {stingIn,stingRead,stingOut}=timing;
    const hold=stingIn+stingRead,duration=hold+stingOut;
    const enter=wireTrack([[0,40,0],[130,483,.76],[230,722,.97],[330,902,1],
      [470,981,1],[570,1110,1],[660,1275,1],[780,1480,1],[900,1740,1]],
      stingIn,(_,r,opacity)=>({maskSize:r/9.6+'% '+r/5.4+'%, 0% 0%',opacity}));
    // The filmed plate starts at 7.40s, with a 600ms head. Correct the extra
    // 330ms of disc growth without seeking the video or changing its speed.
    const mesh=wireTrack([[0,.28,1,1.32],[130,.66,1,1.44],[230,.99,1,1.4],[330,1.29,1,1.27],
      [420,1.34,1,1.12],[540,1.18,.94],[660,.958,.57],[810,.879,.1],[945,.882,0],
      [1130,.919,0],[1330,.943,0],[1530,.967,0],[1730,.99,0],[1930,1,0],
      [hold,1,0],[hold+150,1.05,0],[hold+320,1.24,0],[duration,1.78,0]],
      duration,(_,s,glow,light=1)=>({transform:'scale('+s+')','--turin-haze':String(glow),
        filter:light===1?'none':'brightness('+light+')'}));
    // The title resolves out of the soft central light at about 470ms.
    const title=wireTrack([[0,.4,0,.28],[120,.43,0,.25],[210,.5,.5,.185],[300,.56,.78,.145],
      [400,.63,.86,.1],[500,.68,1,0],[620,.74,1,0],[800,.79,1,0],[1100,.83,1,0],
      [1520,.855,1,0],[hold,.855,1,0],[hold+60,.93,1,0],[hold+160,1,.8,.016],
      [hold+260,1.23,.69,.05],[hold+360,1.52,.22,.1],[hold+425,1.67,0,.12],[duration,1.67,0,.12]],
      duration,(ms,s,opacity,b)=>({opacity,transform:'scale('+s+')',filter:'blur('+b+'cqw)',
        '--turin-readable':ms<=hold+60?'1':ms<=hold+160?'.08':'0'}));
    const ring=wireTrack([[0,1,0,0],[65,14,.21,0],[100,40,.45,0],[130,78,.47,0],
      [200,173,.37,.87],[300,273,.38,1],[400,395,.32,1],[500,536,.37,1],
      [630,779,.39,.84],[730,921,.32,.81],[880,1150,0,.73],[881,329,0,0],
      [hold,330,0,0],[hold+60,512,.36,0],[hold+160,702,.54,0],
      [hold+260,877,.48,0],[hold+360,1064,.28,0],[hold+465,1275,0,0],[duration,1564,0,0]],
      duration,wireEdge);
    // A second corrugated edge trails the smooth guide as the next
    // picture breaks through. It is visible only during the opening.
    const echo=wireTrack([[0,325,0,0],[hold+120,348,0,0],[hold+185,493,.26,.48],
      [hold+267,737,.38,.68],[hold+360,895,.36,.63],[hold+490,1160,0,.3],[duration,1280,0,0]],
      duration,wireEdge);
    const clearTitle=title.map(({filter,...pose})=>pose);
    // The incoming host picture is already faintly visible inside the
    // medallion before the opening cuts through it. Ease in that light
    // without displacing the measured hard edge of the iris.
    const open=apertureFrames().map((pose,i)=>({...pose,
      offset:(120+pose.offset*(stingOut-120))/stingOut,'--turin-iris':i?'1':'.48'
    }));
    open[0].maskSize='181.25% 322.2222%, 34.375% 61.1111%';
    const closed={...open[0],offset:0,'--turin-iris':'0',easing:'linear'};
    open.unshift(closed,{...closed,offset:65/stingOut,easing:'ease-in'});
    wireFrames={enter,open,mesh,title,clearTitle,ring,echo,duration};
    return wireFrames;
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
  return Object.freeze({timing,publicTiming,entryFrames,entryInkFrames,listRowFrames,listNameFrames,listScoreFrames,hostFrames,apertureFrames,countryFrames,badgeFrames,rankFrames,prepareWave,drawWave,waveSize,flagLightFrames});
});
