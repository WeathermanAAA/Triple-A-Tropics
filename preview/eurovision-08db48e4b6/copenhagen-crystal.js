(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.ESCCrystal2014=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const duration=760;
  // DR's waiting twelve, 4.22–5.34 in the Germany/Poland extract. The
  // stationary numeral is inside the cube. The light peaks four frames
  // after the silhouette opens, passing across it as the cube closes.
  const trayDuration=1120;
  const trayTurn=[0,0,.04,.08,.14,.18,.24,.31,.38,.47,.56,.67,.79,.9,1,.97,.88,.76,.63,.49,.36,.25,.16,.09,.03,0,0,0,0];
  const trayLight=[0,.02,.04,.05,.06,.08,.08,.09,.1,.11,.13,.15,.16,.15,.16,.24,.41,.64,.92,.87,.78,.56,.29,.14,.08,.05,.035,.02,0];
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
  const lerp=(a,b,t)=>a+(b-a)*t;
  const round=x=>Math.round(x*10000)/10000;
  const corners=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
  const faces=[
    {name:'back',indices:[0,1,2,3],color:'#1642b4',alpha:.1},
    {name:'left',indices:[0,3,7,4],color:'#5442e9',alpha:.18},
    {name:'bottom',indices:[3,2,6,7],color:'#7bfff0',alpha:.13},
    {name:'right',indices:[1,5,6,2],color:'#27e8f6',alpha:.12},
    {name:'top',indices:[0,4,5,1],color:'#8efff5',alpha:.13},
    {name:'front',indices:[4,7,6,5],color:'#0872b4',alpha:.04}
  ];
  const edges=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
  // Source 11082.78–11083.54: 120ms acceleration, 520ms constant
  // velocity, 120ms braking. The centre follows a straight flight path.
  function progress(t){
    const ms=clamp(t)*duration,accel=120,cruise=duration-accel;
    if(ms<accel)return ms*ms/(2*accel*cruise);
    if(ms>cruise)return 1-(duration-ms)**2/(2*accel*cruise);
    return (ms-accel/2)/cruise;
  }
  function flightFrames(start,end){
    const dx=(start.left+start.width/2-end.left-end.width/2)/end.width*100;
    const dy=(start.top+start.height/2-end.top-end.height/2)/end.height*100;
    return [
      {transform:`translate3d(${dx}%,${dy}%,0)`,offset:0,easing:'cubic-bezier(.333333,0,.666667,.333333)'},
      {transform:`translate3d(${dx*(1-3/32)}%,${dy*(1-3/32)}%,0)`,offset:3/19,easing:'linear'},
      {transform:`translate3d(${dx*3/32}%,${dy*3/32}%,0)`,offset:16/19,easing:'cubic-bezier(.333333,.666667,.666667,1)'},
      {transform:'translate3d(0,0,0)',offset:1}
    ];
  }
  function shape(t,dimensions,trayFrame=null){
    const {startHeight,startWidth=startHeight,endHeight,endWidth}=dimensions;
    const tray=trayFrame!==null;
    const rise=smooth((t-.13)/.37),fall=1-smooth((t-.61)/.35),turn=tray?trayTurn[trayFrame]:rise*fall;
    const yaw=turn*Math.PI/4,pitch=-turn*Math.PI/4;
    // The original grows into a clear cube; it does not spin the number
    // edge-on. Its numerals stay readable on a separately facing glass plane.
    // 1.82–2.46 of the close study. Peak silhouette is about 142 × 173
    // for a 70px tray tile. The side facets remain open past halfway, then
    // flatten before the pane eases into the narrower scoreboard slot.
    const growth=smooth(t/.52)*(1-smooth((t-.52)/.45));
    // Large-font and scrolling layouts keep the destination row at 31px.
    // Limit the extra lift there rather than clipping the cube at its peak.
    const lift=Math.min(startHeight*.545,Math.max(0,2.17*endHeight-(startHeight+endHeight)/2));
    const unit=tray?startHeight:lerp(startHeight,endHeight,smooth(t))+lift*growth;
    const aspect=lerp(lerp(startWidth/startHeight,1,rise),endWidth/endHeight,smooth((t-.78)/.22));
    const depth=turn,cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch);
    const vertices=corners.map(([a,b,c])=>{
      const x=a*unit*aspect/2,y=b*unit/2,z=c*unit*depth/2;
      const rx=x*cy+z*sy,rz=-x*sy+z*cy;
      const ry=y*cx-rz*sx,zz=y*sx+rz*cx;
      const perspective=1/(1-zz/(startHeight*12));
      return [rx*perspective,ry*perspective];
    });
    // The leading edge tips clockwise, levels out as the cube opens,
    // and counter-rolls a little at the trailing edge before docking.
    const tilt=tray ?
      -4*smooth(t/.43)*(1-smooth((t-.43)/.1))+13*smooth((t-.53)/.14)*(1-smooth((t-.67)/.22))
      :18*smooth((t-.035)/.27)*(1-smooth((t-.33)/.18))
      -9*smooth((t-.54)/.19)*(1-smooth((t-.73)/.21));
    return {vertices,unit,aspect,turn,tilt};
  }
  function tracks(dimensions,tray=false){
    for(const key of ['startHeight','endHeight','endWidth'])if(!Number.isFinite(dimensions[key])||dimensions[key]<=0)throw new RangeError('Crystal dimensions must be positive.');
    const {endWidth,endHeight}=dimensions;
    // An oversized canvas keeps every bevel and glow inside its paint box;
    // projected polygons never rely on painting outside a clipped element.
    const polygon=points=>'polygon('+points.map(([x,y])=>`${round(50+x/endWidth*25)}% ${round(50+y/endHeight*25)}%`).join(',')+')';
    const layers=faces.map(f=>({name:f.name,color:f.color,frames:[]}));
    const bevelStart=layers.length;
    faces.forEach((f,i)=>{for(let edge=0;edge<4;edge++)layers.push({name:'bevel',color:['#1644cf','#41fff5','#201ca9','#22d8ef'][(edge+i)%4],frames:[]});});
    const glintStart=layers.length;
    for(let i=0;i<3;i++)layers.push({name:'glint',color:i===1?'#44e8ff':'#9affef',frames:[]});
    const edgeStart=layers.length;
    for(let i=0;i<edges.length;i++)layers.push({name:'edge',color:i<4?'#638dff':'#80fff9',frames:[]});
    const rotation=[],number=[],window=[],flare=[];
    const shine=t=>smooth((t-.07)/.18)*(1-smooth((t-.31)/.17));
    const steps=tray?trayTurn.length-1:38;
    for(let frame=0;frame<=steps;frame++){
      const t=frame/steps,offset=t,{vertices,unit,aspect,turn,tilt}=shape(t,dimensions,tray?frame:null);
      faces.forEach((f,i)=>layers[i].frames.push({clipPath:polygon(f.indices.map(index=>vertices[index])),opacity:f.alpha*(tray?turn:.35+.65*turn),offset}));
      faces.forEach((f,i)=>{
        const quad=f.indices.map(index=>vertices[index]);
        const center=quad.reduce((p,q)=>[p[0]+q[0]/4,p[1]+q[1]/4],[0,0]);
        const inner=quad.map(p=>[lerp(center[0],p[0],.88),lerp(center[1],p[1],.88)]);
        for(let edge=0;edge<4;edge++){
          const next=(edge+1)%4;
          layers[bevelStart+i*4+edge].frames.push({clipPath:polygon([quad[edge],quad[next],inner[next],inner[edge]]),opacity:turn*[.28,.82,.24,.65][(edge+i)%4],offset});
        }
      });
      [4,3,2].forEach((faceIndex,i)=>{
        const quad=faces[faceIndex].indices.map(index=>vertices[index]);
        const center=quad.reduce((p,q)=>[p[0]+q[0]/4,p[1]+q[1]/4],[0,0]);
        const a=quad[i],b=quad[(i+1)%4],c=quad[(i+3)%4];
        // The specular reflection migrates from the upper to lower
        // bevel as the cube approaches. Keep it attached to each face.
        const gleam=Math.cos(Math.PI*(t-.42-.16*i))**8;
        const reach=.38+.4*gleam;
        layers[glintStart+i].frames.push({clipPath:polygon([a,[lerp(a[0],b[0],reach),lerp(a[1],b[1],reach)],center,[lerp(a[0],c[0],reach),lerp(a[1],c[1],reach)]]),opacity:turn*(.27+.55*gleam),offset});
      });
      edges.forEach(([a,b],i)=>{
        const p=vertices[a],q=vertices[b],dx=q[0]-p[0],dy=q[1]-p[1],length=Math.hypot(dx,dy)||1;
        const thickness=unit*.009,nx=-dy/length*thickness,ny=dx/length*thickness;
        layers[edgeStart+i].frames.push({clipPath:polygon([[p[0]+nx,p[1]+ny],[q[0]+nx,q[1]+ny],[q[0]-nx,q[1]-ny],[p[0]-nx,p[1]-ny]]),opacity:.57*turn,offset});
      });
      rotation.push({transform:`rotate(${round(tilt)}deg)`,offset});
      // End the number at the same 57%-of-height em used by the badge.
      // The figure stays in front of the internal, receding glass plane.
      number.push({transform:`scale(${round(unit/endHeight*(1-.08*turn))})`,offset});
      window.push({transform:`scale(${round(unit*aspect/endWidth*(1+.02*turn))},${round(unit/endHeight*(1+.02*turn))})`,opacity:1,offset});
      // A broad specular face rolls across the glass early in the flight,
      // then clears before the fully opened crystal approaches the recipient.
      const glint=tray?trayLight[frame]:shine(t)*.85;
      flare.push({transform:`scale(${round(unit*aspect/endWidth)},${round(unit/endHeight)})`,opacity:glint,offset});
    }
    return {layers,rotation,number,window,flare};
  }
  return Object.freeze({duration,trayDuration,progress,flightFrames,shape,tracks});
});
