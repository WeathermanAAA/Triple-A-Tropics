(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.ESCOslo=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // NRK/EBU 2010 final, Turkey ballot, 9034–9064s, 25fps. See TIMING.txt.
  const timing=Object.freeze({intro:1100,plate:320,plateStagger:40,tray:240,trayStart:440,trayStagger:40,
    smallStart:940,smallFlight:600,stagger:55,smallRead:1100,badgeOut:320,badgeStagger:40,
    fold:440,foldStagger:40,boardIn:240,boardStagger:20,
    anticipate:320,flight:1200,land:400,read:80,move:520,neighborMove:520,
    hold:720,retire:600,easing:'linear'});
  const lerp=(a,b,t)=>a+(b-a)*t;
  // Shape-preserving cubic interpolation through the source's 25fps samples.
  // Shared tangents avoid a velocity corner at each measured landmark.
  function curve(values){
    const slopes=values.slice(1).map((v,i)=>(v-values[i])*10);
    const tangents=values.map((v,i)=>{
      if(i===0||i===values.length-1)return 0;
      const a=slopes[i-1],b=slopes[i];
      return a*b<=0?0:2*a*b/(a+b);
    });
    return t=>{
      const i=Math.min(9,Math.floor(t*10)),u=t*10-i;
      return (2*u**3-3*u*u+1)*values[i]+(u**3-2*u*u+u)*.1*tangents[i]
        +(-2*u**3+3*u*u)*values[i+1]+(u**3-u*u)*.1*tangents[i+1];
    };
  }
  const goldX=curve([0,.0385,.1474,.3077,.489,.663,.805,.905,.96,.99,1]);
  const goldY=[0,-.026,-.0868,-.1245,-.117,-.015,.204,.49,.766,.951,1];
  // 9035.96–9036.76: the pink wave takes almost straight paths. The
  // observed curvature belongs to the arrangement of the seven endpoints,
  // not a separate hooked arc on every disc. Shared measured acceleration
  // keeps the wave together, with approximately 55ms between departures.
  const pinkTravel=curve([0,.01884,.08761,.20334,.35265,.51793,.68023,.82143,.92628,.9852,1]);
  function flightFrames(start,end,board,small=false,maxDip=Infinity){
    const sx=start.left+start.width/2,sy=start.top+start.height/2;
    const ex=end.left+end.width/2,ey=end.top+end.height/2;
    // Gold starts left immediately, dips only slightly, then curls upward.
    // Scale the dip independently so low-ranked/custom recipients still get
    // the same shallow arc instead of reversing it above the starting disc.
    // An optional bound keeps the underside of the arc in a custom safe area.
    const distance=Math.min(Math.max(Math.abs(ey-sy),board.height*.24),maxDip / -Math.min(...goldY));
    const goldHeight=curve(goldY.map(p=>sy+(ey-sy)*Math.max(0,p)
      +distance*Math.max(0,-p)));
    return Array.from({length:61},(_,i)=>{
      const t=i/60,p=t*t*(3-2*t);
      const x=lerp(sx,ex,small?pinkTravel(t):goldX(t));
      const y=small?lerp(sy,ey,pinkTravel(t)):goldHeight(t);
      const bulge=1+(small?.04:.12)*Math.sin(Math.PI*t);
      const rx=lerp(start.width/end.width,1,p)*bulge,ry=lerp(start.height/end.height,1,p)*bulge;
      return {offset:t,transform:`translate3d(${(x-ex)/end.width*100}%,${(y-ey)/end.height*100}%,0) scale(${rx},${ry})`};
    });
  }
  function plateFrames(incoming=true){
    // Both turns show the lower lip towards camera. Scale the lens with
    // the broadcast frame so the near edge stays put in a narrow preview.
    const turn=(offset,angle,opacity)=>({offset,opacity,
      transform:`perspective(90cqw) rotateX(${angle}deg)`});
    if(incoming)return [turn(0,89,0),turn(.26,64,.84),turn(.55,32,1),turn(1,0,1)];
    return [turn(0,0,1),turn(.2,17,1),turn(.375,39,1),turn(.545,64,.94),
      turn(.68,79,.73),turn(.82,88,.38),turn(1,90,0)];
  }
  function rowFrames(track,from,to,mobile){
    const path=track.buildTileFrames(from,to,mobile);
    if(mobile||from===to||path.length!==2)return path;
    // 9052.68–9053.20: the gold eight leaves the column by ~10px to
    // pass in front. Its vertical speed and the displaced rows are nearly
    // uniform. Only bow the independent horizontal axis on a direct pass.
    const bow=Math.min(10,5*Math.abs(to-from))/474*100;
    return [{...path[0],translate:'none'},...Array.from({length:12},(_,i)=>{
      const offset=(i+1)/13;
      return {offset,translate:`${-bow*Math.sin(Math.PI*offset)}%`};
    }),{...path[1],translate:'none'}];
  }
  function neighborFrames(track,from,to,oldIndex,newIndex,mobile){
    return track.buildTileFrames(oldIndex,newIndex,mobile);
  }
  return Object.freeze({timing,flightFrames,plateFrames,rowFrames,neighborFrames});
});
