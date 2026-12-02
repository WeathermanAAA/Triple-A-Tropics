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
    hold:720,retire:600,easing:'cubic-bezier(.25,.1,.35,1)'});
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
  function flightFrames(start,end,board,small=false){
    const sx=start.left+start.width/2,sy=start.top+start.height/2;
    const ex=end.left+end.width/2,ey=end.top+end.height/2;
    // Gold starts left immediately, dips only slightly, then curls upward.
    // Scale the dip independently so low-ranked/custom recipients still get
    // the same shallow arc instead of reversing it above the starting disc.
    const goldHeight=curve(goldY.map(p=>sy+(ey-sy)*Math.max(0,p)
      +Math.max(Math.abs(ey-sy),board.height*.24)*Math.max(0,-p)));
    return Array.from({length:61},(_,i)=>{
      const t=i/60,p=t*t*(3-2*t);
      const x=lerp(sx,ex,small?pinkTravel(t):goldX(t));
      const y=small?lerp(sy,ey,pinkTravel(t)):goldHeight(t);
      const bulge=1+(small?.04:.12)*Math.sin(Math.PI*t);
      const rx=lerp(start.width/end.width,1,p)*bulge,ry=lerp(start.height/end.height,1,p)*bulge;
      return {offset:t,transform:`translate3d(${(x-ex)/end.width*100}%,${(y-ey)/end.height*100}%,0) scale(${rx},${ry})`};
    });
  }
  function plateFrames(incoming=true){return incoming?
    [{transform:'perspective(900px) rotateX(-88deg) scaleX(.98)',opacity:0,offset:0},
      {opacity:1,offset:.2},
      {transform:'perspective(900px) rotateX(0deg)',opacity:1,offset:1}]:
    [{transform:'perspective(900px) rotateX(0deg) translateY(0)',opacity:1,offset:0},
      {transform:'perspective(900px) rotateX(28deg) translateY(-4%) scaleX(.995)',opacity:1,offset:.3},
      {transform:'perspective(900px) rotateX(72deg) translateY(-12%) scaleX(.985)',opacity:.7,offset:.75},
      {transform:'perspective(900px) rotateX(90deg) translateY(-16%) scaleX(.98)',opacity:0,offset:1}];}
  function rowFrames(track,from,to,mobile){
    // The illuminated complete row travels, including its name and total.
    // Column crossings wrap vertically at the board edges.
    return track.buildTileFrames(from,to,mobile);
  }
  function neighborFrames(track,from,to,oldIndex,newIndex,mobile){
    return track.buildTileFrames(oldIndex,newIndex,mobile);
  }
  return Object.freeze({timing,flightFrames,plateFrames,rowFrames,neighborFrames});
});
