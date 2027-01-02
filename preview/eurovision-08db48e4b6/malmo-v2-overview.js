(function(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ESCMalmoV2Overview = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';

  // bSGDzc_eVnI, f246–420. Fixed slots begin at (304,82) and (962,82).
  // The camera advances once for both banks. The turn at the end of
  // the push travels down each column at a row per frame.
  const frame=1001/30, origin=246;
  const unit=px=>px/19.2+'cqw';
  const shift=(x,y)=>'translate3d('+unit(x)+','+unit(y)+',0)';
  const path=(keys,pose)=>keys.map(([f,...values])=>({
    offset:(f-keys[0][0])/(keys.at(-1)[0]-keys[0][0]),...pose(...values)
  }));

  // Frame, first rank x/y and pitch in the left and right banks.
  const push=[
    [252,478,207,57,1009,207,57],[257,468,213,57,1003,213,57],
    [262,467,211,57.6,1000,213,57],[268,463,194,59.25,1000,209,57.8],
    [272,455,179,60.9,1000,195,59.4],[276,437,162,62.9,1001,173,62.6],
    [278,415,145,65,1003,153,65.5],[279,395,129,67.5,1004,137,68],
    [280,377,115,69.4,1006,122,70.3],[282,360,102,71,1008,108,72.2],
    [285,352,94,71.6,1008,99,72.8],[288,350,92,71.5,1008,95,72.3],
    [294,350,92,71.15,1008,92,71.6],[297,350,92,71.5,1008,92,71.5]
  ];
  function camera(f,right,poses) {
    const i=right?4:1;
    let j=1;
    while(j<poses.length-1&&poses[j][0]<f)j++;
    const a=poses[j-1],b=poses[j];
    const k=Math.max(0,Math.min(1,(f-a[0])/(b[0]-a[0])));
    return [i,i+1,i+2].map(n=>a[n]+(b[n]-a[n])*k);
  }

  // The white rank and blue return share an edge from f298 to f304.
  // Each pose describes the left and right vertical edges, top and height.
  const unfold=[
    [297,483,74,40,484,92,65],[298,434,75,40,478,92,65],
    [299,386,75,41,570,91,65],[300,343,77,42,640,89,61],
    [301,319,79,45,695,88,59],[302,307,80,48,724,86,57],
    [303,303,81,51,744,85,56],[304,291,81,54,775,83,57],
    [305,282,81,58,805,82,59],[306,286,80,60,820,81,61],
    [307,292,80,61,834,80,62],[308,300,80,62,846,80,63],
    [310,316,81,63,867,81,64],[312,329,81,64,882,81,64],
    [315,344,82,64,899,82,64],[317,348,82,64,904,82,64],
    [319,351,82,64,907,82,64]
  ];
  function plate(x,y,h,r,top,far,extra=0) {
    // In CSS perspective the projected far edge is divided by h/far.
    // Solve for its unprojected width first. Underlap the white end by
    // two master pixels so antialiasing never opens a line of background.
    // Retract that underlap with the end cap. It must be gone by f304,
    // or the settled row shrinks when its temporary transform is released.
    const width=r-x+Math.min(2,Math.max(0,(775-r)/15)),ratio=h/far;
    const tilt=Math.atan((top-y)/width),angle=Math.atan((1-far/h)*576/width);
    return {transform:shift(x-351-extra,y-82)+' skewY('+tilt+'rad) perspective(30cqw) rotateY('+
      angle+'rad) scale('+width*ratio/((556-extra)*Math.cos(angle))+','+h/64+')',opacity:r-x<=1?0:1};
  }

  // Near edge-on, linear interpolation of rotation and scale moves the
  // hinge off the end cap. Sample that short part of the turn more closely.
  // Trace the shared edge in source space, then project the blue
  // surface and white end from the same x, top, height and cap width.
  function entrance(trace,faceWidth=556) {
    const caps=[66,65,55,45,20,10,4,0];
    const turn=trace(unfold.map((pose,i)=>[...pose,caps[i]||0]),4);
    // A wider flag shortens the printed face. Keep the shared edge pinned
    // to the cap, moving the other edge onto the new hinge as the face opens.
    const extra=556-faceWidth;
    const plates=extra ? turn.map(([f,x,y,h,r,top,far])=>{
      const t=(f-297)/22;
      return [f,x+extra*t*t*(3-2*t),y,h,r,top,far,extra];
    }) : turn.map(a=>a.slice(0,7));
    return {
      push:trace(push),
      plate:path(plates,plate),
      end:turn.filter(([f])=>f>=298&&f<=304)
        .map(([f,,,,r,y,h,w])=>[f,r-304,y-82,w,h,0,0]),
      pearl:path(trace([[300,100,0],[301,95.3,.95],[302,92,.89],[303,88.6,.85],
        [304,83.7,.8],[305,76.1,.75],[306,44.6,.61],[307,13.5,.24],[309,0,0]]),
        (x,opacity)=>({transform:'translateX('+x+'%)',opacity}))
    };
  }

  function ranks(slot,right,lag,poses) {
    const keys=[];
    const sample=(f,dx,dy,w,h,tail,rise)=>{
      const [x,y,pitch]=camera(f+lag,right,poses.push);
      keys.push([f,x-(right?962:304)+dx,y-82+(pitch-71.5)*slot+dy,w,h,tail,rise]);
    };
    for(const a of poses.rankEntry || [[246,54,-43,1,6,60,30],[249,42,-43,6,11,68,26],
      [250,34,-44,13,17,73,27],[251,9,-45,38,40,82,15],[252,0,0,48,52,85,-60]])sample(...a);
    // Absolute frame numbers prevent the two columns zooming out of sync.
    const stops=new Set([253,257,289,...poses.push.map(([at])=>at-lag).filter(f=>f>253&&f<289)]);
    for(const f of [...stops].sort((a,b)=>a-b)){
      const k=Math.max(0,Math.min(1,(camera(f+lag,right,poses.push)[2]-57)/14.5));
      sample(f,0,0,54+12*k,51+13*k,91+22*k,-72+52*k);
    }
    for(const [f,x,tail] of [[292,357,110],[294,363,104],[295,371,99],[296,387,83],[297,418,39]]){
      sample(f,x-350,0,66,65,tail,-20);
    }
    return keys.concat(poses.end);
  }

  function geometry({row,layer,play,body,flag=row.querySelector('.flag-slot')},rank,slot,right,lag,poses){
    const side=layer(row,'rank-side'),light=layer(side,'rank-reflection');
    const face=layer(row,'rank-end',String(rank)),tab=layer(row,'rank-tab');
    const pearl=layer(body,'rank-pearl');
    const keys=ranks(slot,right,lag,poses);
    const back=keys.filter(([f])=>f<=298);
    // The far end of the box is narrower. Change its angle within
    // the moving bank while keeping its near edge behind the number.
    const sideShape=(x,y,w,h,tail,rise)=>{
      const point=(a,b)=>unit(a)+' '+unit(b+80);
      const far=tail+.62*w,top=rise+slot*1.15;
      return {transform:shift(x,y),opacity:tail&&w>1?1:0,clipPath:'polygon('+
        [point(0,0),point(tail,top),point(far,top),point(far,top+h*.62),point(w,h),point(0,h)].join(',')+')'};
    };
    const scale=(x,y,w,h)=>({transform:shift(x,y)+' scale('+w/66+','+h/64+')',opacity:w<=1?0:1});
    return [
      play(face,0,58,path(keys,scale)),
      play(side,0,52,path(back,sideShape)),
      // The reflection reaches the leading corner first, then fills
      // the entire side at f274 before dropping back to indigo.
      play(light,16,50,path([[262,0,-100],[266,.22,-85],[269,.87,-53],[274,.94,0],
        [278,.83,0],[281,.62,0],[286,.43,0],[291,.2,0],[296,0,0]],
        (opacity,x)=>({opacity,transform:'translateX('+x+'%)'}))),
      play(body,51,73,poses.plate),
      play(pearl,54,63,poses.pearl),
      // Follow the moving hinge. Sweden's cross emerges at x324, swings
      // out to x306, then recoils 5px as the reverse side folds away.
      play(tab,71,109,path([[317,0],[319,11],[321,17],[325,23],[328,27],
        [331,34],[335,41],[338,45],[339,31],[341,9],[346,6],[355,0]],
        w=>({transform:'scaleX('+w/47+')'}))),
      play(flag,80,109,path([[326,326,0,46],[328,324,1,44],[330,320,4,43],
        [333,313,10,41],[335,310,15,38],[337,307,22,37],[338,306,27,35],
        [339,309,34,35],[341,311,33,35],[343,311,34,35],[345,310,36,37],
        [349,307,42,42],[353,304,47,46],[355,304,47,47]],
        (x,w,h)=>poses.pinFlag
          ? {transform:'translateX('+100*(1-w/47)+'%) scaleX('+w/47+')'}
          : {transform:'translateX('+(x-304)*100/47+'%) scale('+w/47+','+h/47+')'}))
    ];
  }

  // A thin white stroke draws counterclockwise, then yields to the
  // actual progress ring. Keep its public count at zero until an award.
  function progressFrames(ring,copy,cue) {
    const draw=p=>{
      const points=['50% 50%','50% 0%'];
      for(let i=1;i<=32;i++){
        const a=Math.min(p,i/32)*Math.PI*2;
        points.push((50-72*Math.sin(a))+'% '+(50-72*Math.cos(a))+'%');
      }
      return {clipPath:'polygon('+points.join(',')+')',opacity:p?1:0};
    };
    const shape=path([[394,0],[397,.03],[400,.1],[402,.27],[404,.53],[406,.85],[409,.98],[411,1]],draw);
    return [
      cue(ring,394,17,shape),
      cue(ring,404,16,[{filter:'brightness(4) grayscale(1)'},{filter:'brightness(1) grayscale(0)'}]),
      cue(copy,394,11,path([[394,0,16,1.1],[396,.08,14,1.09],[398,.95,5,1.04],[401,1,1,1.01],[405,1,0,1]],
        (opacity,y,w)=>({transform:'translateY('+unit(y)+') scaleX('+w+')',opacity})))
    ];
  }
  async function progressIn(progress,clock) {
    const ring=progress.querySelector('i'),copy=progress.querySelector('span');
    if(!ring||!copy)return true;
    const cue=(el,start,duration,frames)=>clock.animate(el,frames,{
      delay:(start-origin)*frame,duration:duration*frame,easing:'linear',commitStyles:false
    });
    ring.style.opacity=copy.style.opacity='0';
    ring.style.filter='brightness(4) grayscale(1)';
    try{
      return !(await Promise.all(progressFrames(ring,copy,cue))).includes(false);
    }finally{
      Object.assign(ring.style,{opacity:'',clipPath:'',filter:''});
      Object.assign(copy.style,{opacity:'',transform:''});
    }
  }

  async function enter(rows,clock,progress,motion){
    const split=Math.ceil(rows.length/2),poses=entrance(motion.trace);
    const jobs=rows.map((row,i)=>{
      const slot=i%split,right=i>=split,lag=slot+(right?7:0);
      // The long side of each rank passes behind the number above it.
      // DOM order still reflects the running order, not the jury rank.
      const z=row.style.zIndex;
      row.style.zIndex=String(split-slot);
      row.classList.add('mv2-overview-entering');
      return motion.overviewRow(row,clock,lag,fx=>geometry(fx,i+1,slot,right,lag,poses))
        .finally(()=>{
          row.classList.remove('mv2-overview-entering');
          row.style.zIndex=z;
        });
    });
    jobs.push(progressIn(progress,clock));
    return !(await Promise.all(jobs)).includes(false);
  }
  return Object.freeze({enter,entrance,geometry,progressFrames,origin});
});
