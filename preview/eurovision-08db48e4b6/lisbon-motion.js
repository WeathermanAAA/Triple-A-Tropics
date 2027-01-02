(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.ESCLisbon=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // RTP/EBU final, Ukraine and Azerbaijan ballots, 10450–10519s, 25fps.
  // 10449.48–10449.96: the ten rises slowly at first and crosses 124px
  // in its fastest frame. 10516.20–10516.80: Albania's complete bar crosses
  // 516px. Match its symmetric travel within the simulator's 560ms rank cue.
  const timing=Object.freeze({intro:480,rise:480,riseEase:'cubic-bezier(.641,.115,0,1)',listStagger:120,
    // The studio rise above is a separate, single-axis animation.
    linkedIntro:800,trayStagger:80,trayRise:600,listIn:1280,countDelay:360,countStagger:40,
    count:400,fill:360,listRead:960,out:440,hostOut:280,hostDelay:200,boardDelay:80,boardIn:640,boardStagger:40,
    badgeIn:200,badgeStagger:40,read:720,flight:560,twelveFill:320,twelveCountDelay:800,twelveCount:560,twelveRead:160,
    // RTP Albania: lower feed 134.72–135.24, rank 136.20–136.80.
    reactionDelay:920,reaction:520,reactionEase:'cubic-bezier(.22,0,.71,1)',
    twelveMove:600,twelveMoveEase:'cubic-bezier(.5,0,.5,1)',flightEase:'cubic-bezier(.896,.009,.137,.932)',twelveFillEase:'cubic-bezier(.276,.041,.051,.977)',
    move:560,hold:600,retire:440,easing:'cubic-bezier(.25,.1,.25,1)',moveEase:'cubic-bezier(.495,0,.502,1)'});
  const publicTiming=Object.freeze({badgeIn:160,read:1000,wash:640,count:560,move:560,hold:400,retire:160});
  // 1026px across the tray, ten 100px boxes and nine equal seams.
  // The four right-hand rows are already 516px from the tray origin.
  function trayOffset(i){return (i+1)*926/9-(i>=5?516:0);}
  // RTP 117.92–118.52. The same travel curve repeats sideways, with
  // the steepest part between frames 7 and 8 on each axis.
  const remaining=[1,.9975,.9905,.975,.9495,.907,.826,.614,.247,.136,.078,.043,.021,.009,.002,0];
  function riseFrames(x,y=300,fromTray=false){
    if(fromTray){
      const frames=remaining.map((r,i)=>({
        opacity:1,transform:`translate3d(${x}%,${r*y}%,0)`,offset:i/(remaining.length-1)
      }));
      smoothTrack(frames,remaining);
      return frames;
    }
    return [
      {opacity:0,transform:`translate3d(${x}%,${y}%,0)`,offset:0},
      {opacity:1,offset:.16},
      {opacity:1,transform:`translate3d(${x}%,0,0)`,offset:1}
    ];
  }
  // Leave two CSS pixels beyond a closed edge. Coincident transformed
  // overflow edges can otherwise expose a subpixel hairline in WebKit.
  function clippedTransform(percent,axis='x',overscan=percent/50){
    if(percent===0&&overscan===0)return 'translate3d(0,0,0)';
    const n=value=>Number(value.toFixed(6));
    const value=`calc(${n(percent)}% + ${n(overscan)}px)`;
    return axis==='y'?`translate3d(0,${value},0)`:`translate3d(${value},0,0)`;
  }
  // Monotone Hermite interpolation matches every measured frame while
  // joining velocities continuously between the 25fps reference samples.
  function smoothTrack(frames,values){
    const d=values.slice(1).map((value,i)=>value-values[i]),curves=[];
    const m=values.map((_,i)=>i===0?0:i===values.length-1?0:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));
    for(let i=0;i<d.length;i++){
      if(!d[i]){m[i]=m[i+1]=0;continue;}
      const length=Math.hypot(m[i]/d[i],m[i+1]/d[i]);
      if(length>3){m[i]*=3/length;m[i+1]*=3/length;}
    }
    for(let i=0;i<d.length;i++){
      const y1=d[i]?m[i]/d[i]/3:0,y2=d[i]?1-m[i+1]/d[i]/3:1;
      curves.push([y1,y2]);
      frames[i].easing=`cubic-bezier(.333333,${y1.toFixed(6)},.666667,${y2.toFixed(6)})`;
    }
    return curves;
  }
  // Start the turn on the exact frame the point reaches its row.
  // One native animation avoids an extra paint between the two axes.
  function trayFrames(x,y,slide){
    const turn=timing.trayRise/(timing.trayRise+timing.listIn);
    return [
      ...riseFrames(x,y,true).slice(0,-1).map(f=>({...f,offset:f.offset*turn})),
      ...slide.map(f=>({...f,opacity:1,offset:turn+f.offset*(1-turn)}))
    ];
  }
  // RTP 118.52–119.80, sampled every 40ms.
  // Keep the moving box, mint wipe and extending bar on the same clock.
  function listFrames(x){
    // Widths and text lag in source pixels. The label continues after
    // the plate has opened. Keep the number and its background together.
    const mint=[0,0,1,5,12,27,54,71,81,88,92,95,96,98,99,99];
    const opening=[0,0,0,0,0,0,0,0,66,212,303,353,383,400,409,412,412];
    const ink=[100,100,100,100,100,100,96,78,63,54,47,40,36,31,28,24,21,18,16,14,12,10,8,7,6,5,4,3,2,2,1,1,0];
    const frames={badge:[],face:[],mask:[],surface:[],mintMask:[],mintInk:[]},values={badge:[],face:[],mask:[],surface:[],mintMask:[],mintInk:[]};
    ink.forEach((drift,i)=>{
      const offset=i/(ink.length-1),position=x*(remaining[i]??0),tint=(mint[i]??99)/99;
      const open=Math.min((opening[i]??412)/412,Math.max(0,1-position/410));
      const add=(key,value,overscan=0)=>{values[key].push(value);frames[key].push({offset,transform:overscan?clippedTransform(value,'x',overscan):`translate3d(${Number(value.toFixed(6))}%,0,0)`});};
      add('badge',position);add('face',position/4.1);
      add('mask',-(1-open)*100,-(1-open)*2);add('surface',(1-open)*100+drift*100/412,(1-open)*2);
      add('mintMask',-(1-tint)*100,-(1-tint)*2);add('mintInk',(1-tint)*100,(1-tint)*2);
    });
    for(const key of Object.keys(frames))smoothTrack(frames[key],values[key]);
    return frames;
  }
  // RTP Sweden, 12790.72–12791.36. The amount is wiped off in place.
  // The leading edge then runs ahead of the powder-blue plate and folds
  // into a thin line. All horizontal coordinates are on a 510px strip.
  function sweepFrames(travel){
    const left=[0,5,12,22,34,48,66,109,196,381,435,461,481,494,502,507,510];
    const right=[100,100,100,100,100,100,126,223,352,419,455,477,494,502,507,510,510];
    const delta=[0,0,0,0,0,0,136,114,86,65,43,27,17,9,4,1,0];
    const frames={tile:[],fill:[],flag:[],trail:[],number:[]};
    // Mobile uses a fixed-width inlet, so the travelling body must reach
    // the same endpoint without resizing its text or changing its origin.
    const ratio=travel/510;
    const n=v=>Number(v.toFixed(6));
    const tail=[],ink=[];
    for(let i=0;i<left.length;i++){
      const offset=i/(left.length-1),x=left[i]*ratio;
      const edge=100+(right[i]-100)*(travel-100)/410;
      const width=Math.max(0,edge-x)/100;
      frames.tile.push({offset,transform:`translate3d(${n(x)}%,0,0) scaleX(${n(width)})`});
      frames.fill.push({offset,transform:`scaleX(${n(left[i]/510)})`});
      frames.flag.push({offset,transform:i===left.length-1?'none':`translate3d(${n(delta[i]*ratio/56*100)}%,0,0)`,opacity:i<7?0:i===7?.76:1});
      ink.push(Math.min(100,x*1.56));
      frames.number.push({offset,clipPath:`inset(0 0 0 ${n(ink[i])}%)`,opacity:i<6?1:0});
      tail.push(-100+left[i]/510*100/.3);
      frames.trail.push({offset,transform:`translate3d(${n(tail[i])}%,0,0)`,opacity:Math.min(1,i/4,(16-i)/4)});
    }
    smoothTrack(frames.tile,left);
    smoothTrack(frames.fill,left);
    smoothTrack(frames.flag,delta);
    smoothTrack(frames.number,ink);
    const curves=smoothTrack(frames.trail,tail);
    // Shared particle emission reads the same continuous curve as WAAPI.
    frames.anchor=time=>{
      const progress=Math.max(0,Math.min(16,time/publicTiming.wash*16));
      const i=Math.min(15,Math.floor(progress)),u=progress-i;
      const v=curves[i],y=3*(1-u)**2*u*v[0]+3*(1-u)*u*u*v[1]+u**3;
      return [tail[i]+(tail[i+1]-tail[i])*y,0];
    };
    return frames;
  }
  function badgeFrames(){return [{transform:clippedTransform(-100,'y')},{transform:'translate3d(0,0,0)'}];}
  function rowFrames(track,from,to,mobile){
    // Complete horizontal bars cross directly between columns, without
    // clipping, squashing text or erasing the country before it moves.
    return [
      {transform:track.transformAt(from,mobile),opacity:1},
      {transform:track.transformAt(to,mobile),opacity:1}
    ];
  }
  function flightFrames(start,end){return [
    {transform:`translate3d(${(start.left-end.left)/end.width*100}%,${(start.top-end.top)/end.height*100}%,0) scale(${start.width/end.width},${start.height/end.height})`},
    {transform:'translate3d(0,0,0) scale(1,1)'}
  ];}
  return Object.freeze({timing,publicTiming,clippedTransform,trayOffset,riseFrames,trayFrames,listFrames,sweepFrames,badgeFrames,rowFrames,flightFrames});
});
