(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.ESCBaku=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // İTV/EBU official 2012 final: Albania's ballot, 8958–8997s, 25fps.
  // Dialogue is shortened; tile, panel and ranking phases remain independent.
  const timing=Object.freeze({intro:1000,smallFlight:1760,stagger:80,listDelay:440,listIn:640,
    hostOut:320,smallRead:1000,expand:1080,anticipate:360,flight:1120,fill:200,read:160,
    move:840,neighborMove:840,hold:600,settle:400,retire:440,
    listEasing:'cubic-bezier(.35,0,.35,1)',easing:'cubic-bezier(.38,.32,.8,.85)'});
  const smooth=t=>t*t*(3-2*t),lerp=(a,b,t)=>a+(b-a)*t;
  // Normalised centres of the eight leaving the tray and settling on
  // F.Y.R. Macedonia. Keep 29 sample positions on the shared 1120ms cue.
  const goldFlight=[0,.012,.028,.055,.097,.155,.232,.325,.43,.536,.624,
    .701,.771,.825,.866,.9,.929,.945,.963,.977,.991,.996,1,1,1,1,1,1,1];
  // Albania's twelve to Greece, 8995.04–8996.32. The larger tile
  // reaches the inlet early but retains its size until the final three frames.
  const twelveFlight=[0,.012,.028,.055,.097,.155,.232,.328,.430,.532,.624,
    .698,.766,.814,.850,.887,.915,.939,.956,.972,.988,.996,1];
  function flightFrames(start,end,small=false,amount=8){
    const sx=start.left+start.width/2,sy=start.top+start.height/2,ex=end.left+end.width/2,ey=end.top+end.height/2;
    const frames=[],path=amount===12?twelveFlight:goldFlight;
    const count=amount===12?32:28,shrink=amount===12?29/32:.86;
    for(let i=0;i<=count;i++){
      const t=i/count,p=small?smooth(Math.min(1,t/.86)):path[i]??1;
      const settle=t===1?1:smooth(Math.max(0,(t-shrink)/(1-shrink)));
      // The face stays upright and tray-sized through the bright crossing,
      // then contracts onto the flag inlet. No rotating or squashed lettering.
      const x=(lerp(sx,ex,p)-ex)/end.width*100,y=(lerp(sy,ey,p)-ey)/end.height*100;
      frames.push({offset:t,transform:`translate3d(${x}%,${y}%,0) scale(${lerp(start.width/end.width,1,settle)},${lerp(start.height/end.height,1,settle)})`});
    }
    return frames;
  }
  function rowFrames(track,from,to,mobile){return [{transform:track.transformAt(from,mobile)},{transform:track.transformAt(to,mobile)}];}
  function neighborFrames(track,from,to,oldIndex,newIndex,mobile){return rowFrames(track,oldIndex,newIndex,mobile);}
  // 8996.64–8997.56. Greece and the displaced boundary row travel on
  // reciprocal diagonals. The sampled distance controls both axes and
  // also keeps the one-place shifts in step with the crossing.
  const crossing=[379,384,395,410,427,446,467,489,513,537,562,588,615,642,667,691,714,737,758,777,794,809,820,825];
  function twelveRowFrames(track,from,to,mobile){
    const start=track.transformAt(from,mobile),end=track.transformAt(to,mobile);
    const [x0,y0]=start.match(/-?[\d.]+/g).map(Number),[x1,y1]=end.match(/-?[\d.]+/g).map(Number);
    return crossing.map((x,i)=>{
      const p=(x-379)/446,offset=i/(crossing.length-1);
      return {offset,transform:offset===0?start:offset===1?end:`translate(${lerp(x0,x1,p)}%, ${lerp(y0,y1,p)}%)`};
    });
  }
  const twelve=Object.freeze({
    timing:Object.freeze({...timing,flight:1280,move:920,neighborMove:920,easing:'linear'}),
    rowFrames:twelveRowFrames,
    neighborFrames:(track,from,to,oldIndex,newIndex,mobile)=>twelveRowFrames(track,oldIndex,newIndex,mobile)
  });
  function rankLightFrames(){
    // Only light the gold material, keeping the live name and score sharp.
    return [{filter:'brightness(1)',offset:0},{filter:'brightness(1.13)',offset:.18},
      {filter:'brightness(1.24)',offset:.42},{filter:'brightness(1.15)',offset:.73},
      {filter:'brightness(1)',offset:1}];
  }
  // Monotone cubic interpolation keeps measured poses smooth without overshoot.
  function at(poses,t,column){
    let i=0;while(i<poses.length-2&&t>poses[i+1][0])i++;
    const a=poses[i],b=poses[i+1],h=b[0]-a[0],u=Math.max(0,Math.min(1,(t-a[0])/h));
    const sec=j=>(poses[j+1][column]-poses[j][column])/(poses[j+1][0]-poses[j][0]);
    const slope=j=>{if(j===0||j===poses.length-1)return 0;const l=sec(j-1),r=sec(j);return l*r<=0?0:2*l*r/(l+r);};
    return (2*u**3-3*u*u+1)*a[column]+(u**3-2*u*u+u)*h*slope(i)+(-2*u**3+3*u*u)*b[column]+(u**3-u*u)*h*slope(i+1);
  }
  // Whole-chain poses measured at 25fps, 8958.68–8959.80s. Columns are 7→1.
  // Unlike seven independent diagonals, the lower tiles curl under the stack.
  const smallPoses=[
    [0,[1076,945,814,683,552,421,290],[882,882,882,882,882,882,882]],
    [240,[1065,945,814,683,552,421,290],[864,882,882,882,882,882,882]],
    [400,[988,927,814,683,552,421,290],[794,862,882,882,882,882,882]],
    [560,[777,762,729,664,552,421,290],[585,687,784,862,882,882,882]],
    [720,[553,552,545,526,485,410,290],[367,469,572,675,773,855,882]],
    [880,[381,381,380,375,365,342,290],[194,289,384,479,576,674,768]],
    [1040,[297,297,297,297,296,295,291],[112,199,286,373,460,548,635]],
    [1120,[293,293,293,293,293,293,293],[108,195,282,369,456,543,630]]
  ];
  function smallFlightFrames(start,end,amount){
    const index=7-amount;if(index<0||index>6)throw new RangeError('Small points must be 1–7.');
    const poses=smallPoses.map(([t,x,y])=>[t,x[index],y[index]]),last=poses.at(-1),first=poses[0];
    const frames=[];
    for(let ms=0;ms<=timing.smallFlight;ms+=40){
      const px=(at(poses,Math.min(ms,1120),1)-first[1])/(last[1]-first[1]);
      const py=(at(poses,Math.min(ms,1120),2)-first[2])/(last[2]-first[2]);
      const x=lerp(start.left+start.width/2,end.left+end.width/2,px),y=lerp(start.top+start.height/2,end.top+end.height/2,py);
      // These faces have the same dimensions in the tray and list. Keep the
      // same ink and glass face through arrival; only a tiny metric correction.
      const settled=smooth(Math.min(1,ms/1120));
      frames.push({offset:ms/timing.smallFlight,transform:`translate3d(${(x-end.left-end.width/2)/end.width*100}%,${(y-end.top-end.height/2)/end.height*100}%,0) scale(${lerp(start.width/end.width,1,settled)},${lerp(start.height/end.height,1,settled)})`});
    }
    frames[frames.length-1].transform='translate3d(0%,0%,0) scale(1,1)';return frames;
  }
  function smallLightFrames(amount){
    const delay=(7-amount)*80,d=timing.smallFlight;
    return [{opacity:0,offset:0},...(delay?[{opacity:0,offset:delay/d}]:[]),
      {opacity:1,offset:(delay+160)/d},{opacity:1,offset:(1040+delay*.5)/d},
      {opacity:0,offset:(1280+delay)/d},...(amount===1?[]:[{opacity:0,offset:1}])];
  }
  function panelFrames(){
    const poses=[[0,0],[80,.026],[240,.176],[400,.43],[560,.65],[720,.80],[880,.927],[1040,.994],[1080,1]],incoming=[],outgoing=[];
    for(let ms=0;ms<=timing.expand;ms+=40){
      const progress=at(poses,ms,1),remaining=(1-progress)*100;
      // Translation and clipping share the same sampled edge: no gap, no
      // sliding crop through a stationary board and no shrinking row widths.
      incoming.push({offset:ms/timing.expand,transform:`translate3d(${remaining}%,0,0)`,clipPath:`inset(0 ${remaining}% 0 0)`});
      outgoing.push({offset:ms/timing.expand,transform:`translate3d(${-progress*100}%,0,0)`});
    }
    incoming[incoming.length-1].clipPath='inset(0)';return {incoming,outgoing};
  }
  return Object.freeze({timing,flightFrames,smallFlightFrames,smallLightFrames,rowFrames,neighborFrames,panelFrames,rankLightFrames,twelve});
});
