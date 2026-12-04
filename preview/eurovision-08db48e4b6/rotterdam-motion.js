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
  function barFrames(){return poseSamples(entryTrack,800).map(([ms,y,w])=>({offset:ms/800,opacity:1,clipPath:`inset(0 ${100-w/480*100}% 0 0)`,easing:'linear'}));}
  function entryFaceFrames(){return poseSamples(entryTrack,800).map(([ms,y,w,s])=>({offset:ms/800,transform:`translate3d(0,${y/60*100}%,0) scaleX(${s})`,easing:'linear'}));}
  function entryBadgeFrames(){return poseSamples([[0,226.666667,0,1],[400,226.666667,0,1],[480,180,0,1],[560,100,0,1],[640,28,0,1],[720,0,0,1],[800,0,0,1]],800).map(([ms,x])=>({offset:ms/800,transform:`translate3d(${x}%,0,0)`,opacity:1,easing:'linear'}));}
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
  function liftFrames(mobile=false){return poseSamples(liftTrack,800).map(([ms,x,y,s])=>({offset:ms/800,transform:mobile?pose(0,y/8,1):pose(x,y,s),easing:'linear'}));}
  // The arrival has a second, smaller forward impulse before the plate docks.
  // Source 112.88–113.44, sampled every40ms; it is not a straight return.
  const settleTrack=[[0,-16,-16,1],[40,-16,-16,1],[80,-19,-18,1.005],
    [120,-24,-18,1.01],[160,-28,-20,1.02],[200,-33,-22,1.025],
    [240,-43,-24,1.04],[280,-60,-30,1.06],[320,-70,-33,1.075],
    [360,-60,-29,1.065],[400,-45,-22,1.05],[440,-15,-7,1.015],
    [480,-4,-1,1],[520,0,0,1],[560,0,0,1]];
  function settleFrames(mobile=false){return poseSamples(settleTrack,560).map(([ms,x,y,s])=>({offset:ms/560,transform:mobile?pose(0,y/8,1):pose(x,y,s),easing:'linear'}));}
  function depthFrames(out=false,face='silhouette'){
    const shape=(x,y,s)=>{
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
  // NPO/EBU 110.44–112.16: national-colour planes fan out below the
  // reaction, followed by the pink diagonal. The docking repeats the cue.
  // All coordinates describe the full 1920×1080 stage, behind the bars.
  function backdropFrames(part){
    const shapes={
      left:[[1285,1080],[1400,840],[1440,890],[1360,1080]],
      centre:[[1420,820],[1470,820],[1606,1080],[1561,1080]],
      right:[[1500,700],[1920,946],[1920,1080],[1680,1080]],
      pink:[[642,0],[830,0],[1270,600],[1200,600]]
    };
    const shape=shapes[part],pink=part==='pink',pivot=pink?[1250,600]:[1450,920];
    const track=pink?[[0,0],[360,0],[600,.25],[920,.9],[1120,1],[1320,1],[1480,.55],[1720,0]]:
      [[0,0],[240,0],[400,.35],[600,1],[840,1],[1040,.85],[1240,0],[1720,0]];
    return track.map(([ms,scale])=>{
      // The trailing edge retreats in the direction of travel, rather than
      // fading a whole rectangle or reversing the entrance.
      const end=pink&&ms>1320?[660,-40]:!pink&&ms>840?[1950,1070]:pivot;
      const points=shape.map(([x,y])=>[end[0]+(x-end[0])*scale,end[1]+(y-end[1])*scale]);
      return {offset:ms/1720,clipPath:`polygon(${points.map(([x,y])=>`${x/1920*100}% ${y/1080*100}%`).join(',')})`,opacity:1,easing:'cubic-bezier(.25,.1,.25,1)'};
    });
  }
  return Object.freeze({timing,publicTiming,backdropFrames,barFrames,entryFaceFrames,entryBadgeFrames,entryTotalFrames,badgeFrames,badgeInkFrames,totalOutFrames,liftFrames,settleFrames,depthFrames,rowFrames,rankProgress});
});
