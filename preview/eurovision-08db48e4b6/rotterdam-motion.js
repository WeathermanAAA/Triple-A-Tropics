(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCRotterdam=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // NPO/EBU jury upload pfS6SrGS7Bk: Israel, 73.64–86.00 and
  // 110.32–113.52. Movement reconstructed from 25fps frames; dialogue cut.
  const timing=Object.freeze({intro:280,listIn:800,listStagger:80,listRead:900,
    hostOut:840,boardDelay:520,boardIn:800,boardStagger:60,read:900,
    move:600,twelveMove:600,lift:800,scoreSwap:560,awardRead:1120,settle:560,hold:560,retire:320,
    easing:'cubic-bezier(.22,.65,.25,1)'});
  const publicTiming=Object.freeze({read:560,lift:800,awardRead:1200,move:840,settle:560,hold:640,retire:360,reactionIn:320,reactionOut:200});
  // 73.56–74.36: the face rises through its bottom edge. Flag/name width
  // relaxes independently of the growing outer edge; nothing scales vertically.
  // [ms, vertical offset in px, visible width in px, horizontal face scale].
  const entryTrack=[[0,60,320,1.5],[40,57,321,1.5],[80,50,327,1.5],
    [160,40,341,1.433333],[240,32,360,1.366667],[320,22,381,1.3],
    [400,14,403,1.233333],[480,8,429,1.166667],[560,4,456,1.116667],
    [640,1,474,1.066667],[720,0,480,1.016667],[800,0,480,1]];
  // The mask and the printed face share one sampled trajectory. WAAPI
  // copies these read-only keyframes into independent timelines, so opening
  // a board no longer constructs several thousand objects before frame one.
  const shared=frames=>Object.freeze(frames.map(Object.freeze));
  const entry=poseSamples(entryTrack,timing.boardIn);
  const maskFrames=shared(entry.map(([ms,y,w])=>({offset:ms/timing.boardIn,opacity:1,clipPath:`inset(0 ${100-w/480*100}% 0 0)`,easing:'linear'})));
  const faceFrames=shared(entry.map(([ms,y,w,s])=>({offset:ms/timing.boardIn,transform:`translate3d(0,${y/60*100}%,0) scaleX(${s})`,easing:'linear'})));
  const tileFrames=shared(poseSamples([[0,226.666667,0,1],[400,226.666667,0,1],[480,180,0,1],[560,100,0,1],[640,28,0,1],[720,0,0,1],[800,0,0,1]],timing.boardIn).map(([ms,x])=>({offset:ms/timing.boardIn,transform:`translate3d(${x}%,0,0)`,opacity:1,easing:'linear'})));
  function barFrames(){return maskFrames;}
  function entryFaceFrames(){return faceFrames;}
  function entryBadgeFrames(){return tileFrames;}
  function entryTotalFrames(){return [{offset:0,opacity:0},{offset:.64,opacity:0},{offset:.8,opacity:1},{offset:1,opacity:1}];}
  // Israel/Switzerland,110.44–111.24: overshoot then a flat16px lift.
  // The row does not remain enlarged or in perspective after the award.
  const liftTrack=[[0,0,0,1],[80,2,0,1],[160,-32,-10,1.035],[240,-80,-24,1.12],[320,-94,-32,1.12],[400,-94,-32,1.10],[480,-68,-28,1.075],[560,-40,-22,1.045],[640,-30,-20,1.035],[720,-20,-18,1.015],[800,-16,-16,1]];
  const pose=(x,y,s)=>`translate3d(${x/480*100}%,${y/60*100}%,0) scale(${s})`;
  // Shape-preserving cubic interpolation keeps measured landmarks while
  // avoiding velocity corners between the source's 40/80ms samples.
  function poseSamples(track,duration){
    const slopes=Array.from({length:3},(_,column)=>track.map((p,i)=>{
      if(!i)return (track[1][column+1]-p[column+1])/(track[1][0]-p[0]);
      if(i===track.length-1)return (p[column+1]-track[i-1][column+1])/(p[0]-track[i-1][0]);
      const before=(p[column+1]-track[i-1][column+1])/(p[0]-track[i-1][0]),after=(track[i+1][column+1]-p[column+1])/(track[i+1][0]-p[0]);
      return before*after<=0?0:2*before*after/(before+after);
    }));
    return Array.from({length:duration/10+1},(_,n)=>{
      const ms=n*10;let i=0;while(i<track.length-2&&track[i+1][0]<ms)i++;
      const a=track[i],b=track[i+1],h=b[0]-a[0],u=(ms-a[0])/h;
      return [ms,...[0,1,2].map(c=>(2*u**3-3*u*u+1)*a[c+1]+(u**3-2*u*u+u)*h*slopes[c][i]+(-2*u**3+3*u*u)*b[c+1]+(u**3-u*u)*h*slopes[c][i+1])];
    });
  }
  function liftFrames(mobile=false,reach=1){return poseSamples(liftTrack,800).map(([ms,x,y,s])=>({offset:ms/800,transform:mobile?pose(0,y/8,1):pose(x*reach,y,1+(s-1)*reach),easing:'linear'}));}
  // The arrival has a second, smaller forward impulse before the plate docks.
  // Source 112.88–113.44, sampled every40ms; it is not a straight return.
  const settleTrack=[[0,-16,-16,1],[40,-16,-16,1],[80,-19,-18,1.005],
    [120,-24,-18,1.01],[160,-28,-20,1.02],[200,-33,-22,1.025],
    [240,-43,-24,1.04],[280,-60,-30,1.06],[320,-70,-33,1.075],
    [360,-60,-29,1.065],[400,-45,-22,1.05],[440,-15,-7,1.015],
    [480,-4,-1,1],[520,0,0,1],[560,0,0,1]];
  function settleFrames(mobile=false,reach=1){return poseSamples(settleTrack,560).map(([ms,x,y,s])=>({offset:ms/560,transform:mobile?pose(0,y/8,1):pose(x*reach,y,1+(s-1)*reach),easing:'linear'}));}
  function depthFrames(out=false,face='silhouette',reach=1){
    const shape=(x,y,s)=>{
      // In narrow custom margins, keep both side faces attached to the lift.
      x*=reach;
      s=1+(s-1)*reach;
      const right=x+480*s,bottom=y+60*s;
      const vertices=face==='bottom'?[[x,bottom],[right,bottom],[480,60],[0,60]]:
        face==='right'?[[right,y],[480,0],[480,60],[right,bottom]]:
        [[x,bottom],[right,bottom],[right,y],[480,0],[480,60],[0,60]];
      return `polygon(${vertices.map(([a,b])=>`${(a+96)/672*100}% ${(b+36)/108*100}%`).join(',')})`;
    };
    return poseSamples(out?settleTrack:liftTrack,out?560:800).map(([ms,x,y,s])=>({offset:ms/(out?560:800),clipPath:shape(x,y,s),opacity:out?(ms>=520?0:1):(ms?1:0),easing:'linear'}));
  }
  // The pink face travels independently of the raised card. Preserve the
  // measured stops, but interpolate its velocity continuously as for the card.
  const badgeTrack=[[0,226,0,1],[80,226,0,1],[160,195,0,1],[240,160,0,1],
    [320,135,0,1],[400,108,0,1],[560,48,0,1],[720,2,0,1],[800,0,0,1]];
  function badgeFrames(){return poseSamples(badgeTrack,800).map(([ms,x])=>({offset:ms/800,transform:`translate3d(${x}%,0,0)`,opacity:1,easing:'linear'}));}
  function badgeInkFrames(){return poseSamples([[0,110,0,1],[560,110,0,1],[600,80,0,1],[640,39,0,1],[680,10,0,1],[720,0,0,1],[800,0,0,1]],800).map(([ms,y])=>({offset:ms/800,transform:`translateY(${y}%)`,easing:'linear'}));}
  function totalOutFrames(){return poseSamples([[0,0,0,1],[240,0,0,1],[320,-8,0,1],[400,-28,0,1],[480,-56,0,1],[560,-75,0,1]],560).map(([ms,y])=>({offset:ms/560,opacity:ms<=240?1:1-(ms-240)/320,transform:`translateY(${y}%)`,easing:'linear'}));}
  // Flag/name template tracking in both 85.32–85.92 and112.28–112.88
  // gives the same normalized path on both axes. Preserve the source's
  // steady middle travel and short braking tail, without a new ease-in.
  const rankPositions=[0,35,74,115,158,202,246,289,330,369,404,435,460,480,492,496];
  function rankProgress(t){
    const v=Math.min(1,Math.max(0,t))*15,i=Math.min(14,Math.floor(v)),u=v-i;
    const p=rankPositions,m=j=>j===0?rankPositions[1]:j===15?0:(p[j+1]-p[j-1])/2;
    return ((2*u**3-3*u*u+1)*p[i]+(u**3-2*u*u+u)*m(i)+(-2*u**3+3*u*u)*p[i+1]+(u**3-u*u)*m(i+1))/496;
  }
  function rowFrames(track,from,to,mobile){
    const xy=index=>track.transformAt(index,mobile).match(/[-\d.]+/g).map(Number),a=xy(from),b=xy(to);
    return Array.from({length:61},(_,i)=>{const t=i/60,p=rankProgress(t);return {offset:t,transform:i===0?track.transformAt(from,mobile):i===60?track.transformAt(to,mobile):`translate(${a[0]+(b[0]-a[0])*p}%, ${a[1]+(b[1]-a[1])*p}%)`,opacity:1,easing:'linear'};});
  }
  // NPO/EBU 110.44–114.20, sampled at 25fps. Each colour is a band
  // travelling through a fixed folded plane, with a leading depth lip.
  // The second impulse is staggered: the broad right face follows the
  // narrow national stripes. These are stage coordinates, not row bounds.
  const backdropTiming=Object.freeze({duration:1760,fold:1120,
    repeat:Object.freeze({left:1720,centre:1680,right:1960,pink:1680})});
  const backdropPlanes=Object.freeze({
    left:[[1421,800],[1423,800],[1338,1200],[1233,1200]],
    centre:[[1419,820],[1421,820],[1691,1200],[1616,1200]],
    right:[[1450,840],[2120,975],[2300,1300],[1899,1300]],
    pink:[[642,0],[830,0],[1407,814]]
  });
  const polygon=points=>`polygon(${points.map(([x,y])=>`${x/1920*100}% ${y/1080*100}%`).join(',')})`;
  function backdropClip(part){return polygon(backdropPlanes[part]);}
  const bandFront=[[0,840],[280,840],[360,910],[400,960],[440,1020],
    [480,1080],[560,1180],[720,1360],[1760,1500]];
  const bandBack=[[0,840],[840,840],[880,880],[920,925],[960,975],
    [1000,1030],[1040,1090],[1120,1220],[1280,1400],[1760,1500]];
  const pinkFront=[[0,700],[360,700],[440,675],[520,630],[600,550],
    [680,430],[760,325],[840,215],[920,130],[1000,50],[1080,-25],
    [1160,-100],[1240,-175],[1320,-250],[1440,-360],[1760,-400]];
  const pinkBack=[[0,700],[940,700],[1000,640],[1080,555],[1160,460],
    [1240,370],[1320,280],[1400,210],[1480,170],[1560,110],[1640,50],[1720,4],[1760,-40]];
  const samples=track=>poseSamples(track.map(([ms,y])=>[ms,y,0,1]),1760).map(p=>p[1]);
  const fronts=samples(bandFront),backs=samples(bandBack),pinkFronts=samples(pinkFront),pinkBacks=samples(pinkBack);
  const bandFrames=new Map();
  function backdropFrames(part,edge=false){
    const key=part+(edge?'-edge':'');
    if(bandFrames.has(key))return bandFrames.get(key);
    const pink=part==='pink',slope={left:.27,centre:-.6,right:-1.05,pink:-.85}[part];
    const xAt=y=>part==='left'?1797-.47*y:part==='centre'?992.48+.52*y:part==='right'?625+.98*y:642+.94*y;
    const frames=shared(Array.from({length:89},(_,n)=>{
      const i=n*2;
      const sample=Math.max(0,Math.min(176,i+(part==='centre'?-16:part==='right'?6:0)));
      const front=pink?pinkFronts[i]:fronts[sample],back=pink?pinkBacks[i]:backs[Math.max(0,Math.min(176,i+(part==='centre'?-12:0)))];
      const cut=y=>[-1000,3000].map(x=>[x,y+slope*(x-xAt(y))]);
      // A narrow shaded leading face passes with the colour. It does not
      // darken the whole national stripe or fade an entire screen rectangle.
      // A raised rim only exists once the band is open. At a held start
      // the old fixed offset left a detached dark dash near the hinge.
      const rim=Math.min(24,Math.abs(front-back));
      const a=cut(front),b=cut(edge?front+(pink?-rim:rim):back);
      return {offset:i/176,clipPath:polygon([a[0],a[1],b[1],b[0]]),
        opacity:i===0||i===176?0:1,easing:'linear'};
    }));
    bandFrames.set(key,frames);
    return frames;
  }
  // Upper fold edges measured at y=4 (then projected to y=0). The matrix
  // hinges the entire navy/blue fold around its vanishing point, so its
  // ridges stay attached rather than sliding over a separate static picture.
  const foldEdges=[[0,1036,1144],[80,1018,1126],[160,962,1080],
    [240,876,994],[320,760,910],[400,706,876],[560,670,844],
    [800,652,840],[960,643,840],[1120,642,840]];
  function backdropFoldFrames(close=false){
    const frames=poseSamples(foldEdges.map(([ms,a,b])=>[ms,a,b-a,1]),1120).map(([ms,a,width])=>{
      const sx=width/108,skew=(1450+sx*(1036-1450)-a)/860;
      return {offset:ms/1120,transform:`matrix(${sx},0,${skew},1,0,0)`,easing:'linear'};
    });
    return close?frames.reverse().map((f,i)=>({...f,offset:i/112})):frames;
  }
  return Object.freeze({timing,publicTiming,backdropTiming,backdropClip,backdropFrames,backdropFoldFrames,barFrames,entryFaceFrames,entryBadgeFrames,entryTotalFrames,badgeFrames,badgeInkFrames,totalOutFrames,liftFrames,settleFrames,depthFrames,rowFrames,rankProgress});
});
