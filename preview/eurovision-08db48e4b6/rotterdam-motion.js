(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCRotterdam=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // NPO/EBU jury upload pfS6SrGS7Bk: Israel, 73.64–86.00 and
  // 110.32–113.52. Movement reconstructed from 25fps frames; dialogue cut.
  const timing=Object.freeze({intro:280,listIn:800,listStagger:64,listRead:900,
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
  // NPO 119.00–122.92 (Poland) and 71.00–73.64 (Israel), 25fps.
  // All paths use one 256 × 144 coordinate system. The incoming folds
  // hide the jury swap and then pinch in towards the centre of the name.
  // The exit folds turn about a different hinge, low and to the right.
  const countryTiming=Object.freeze({duration:3920,swap:1160});
  // Poland, frame 2975 + n. The presenters open downwards, the
  // delegation opens sideways and the lower third follows later. Anchor
  // all three to the covered change, including the portion after the fan.
  function arrivalTrack(samples,paint){
    const duration=samples.at(-1)[0]-countryTiming.swap;
    const frames=samples.map(([ms,value])=>({
      offset:(ms-countryTiming.swap)/duration,...paint(value)
    }));
    return Object.freeze({duration,frames:shared([{...frames[0],offset:0},...frames])});
  }
  const widen=w=>({clipPath:`inset(0 ${(580-w)/5.8}% 0 0)`});
  const rise=y=>({transform:`translate3d(0,${y/19.2}cqw,0)`});
  const arrival=Object.freeze({
    host:arrivalTrack([[3640,0],[3760,379],[3840,415],[3920,446],[4000,477],
      [4080,504],[4120,513],[4160,518]],h=>({clipPath:`inset(0 0 ${(518-h)/5.18}% 0)`})),
    caller:arrivalTrack([[3680,0],[3800,66],[3880,110],[3920,134],[4000,188],
      [4080,258],[4200,339],[4320,422],[4440,496],[4520,535],[4600,564],
      [4680,579],[4720,580]],widen),
    footer:arrivalTrack([[3960,0],[4000,14],[4080,64],[4160,136],[4240,194],
      [4320,242],[4440,334],[4560,428],[4680,503],[4800,555],[4960,580]],widen),
    highlight:arrivalTrack([[4120,60],[4200,46],[4280,30],[4360,13],[4440,3],[4480,0]],rise),
    name:arrivalTrack([[4280,78],[4400,62],[4520,45],[4640,28],
      [4760,13],[4880,3],[4960,0]],rise),
    counter:arrivalTrack([[4560,36],[4680,24],[4800,12],[5000,3],[5160,0]],y=>({
      ...rise(y),clipPath:`inset(0 0 ${Math.max(0,y-9)/19.2}cqw 0)`
    })),
    numbers:Object.freeze(Array.from({length:10},(_,i)=>{
      const start=4280+i*40;
      return arrivalTrack([[start,45],[start+120,27],[start+240,11],[start+360,2],[start+440,0]],rise);
    }))
  });
  // The lettering recedes continuously as the fan opens. A second,
  // faster pull starts at f87. Sample the ink independently from the
  // foreground, so the right edge swallows the last letters in order.
  // [time, visible width of Poland in 1920, cap height]
  const titleTrack=shared([
    [0,563,124],[1440,563,124],[1520,549,121],[1600,537,119],
    [1680,526,116],[1760,516,114],[1920,504,111],[2080,498,110],
    [2240,494,108],[2400,491,107],[2560,487,107],[2720,485,107],
    [2880,482,105],[3040,480,105],[3440,478,105],[3520,476,104],
    [3560,473,103],[3600,470,102],[3640,465,101],[3680,457,100],
    [3720,449,98],[3760,429,95],[3800,421,93],[3840,411,90],[3920,411,90]
  ].map(([ms,w,h])=>({
    offset:ms/countryTiming.duration,
    transform:`translateX(-.16cqw) scale(${w/465},${h/106})`
  })));
  function countryTitleFrames(){return titleTrack;}
  function countryFrames(){
    const duration=countryTiming.duration;
    const clip=(ms,points)=>({offset:ms/duration,clipPath:polygon(points.map(([x,y])=>[x*7.5,y*7.5]))});
    const full=[[-1,-1],[257,-1],[257,145],[-1,145]];
    // Poland f94–98. The first open window sits to the right of the
    // pivot. Keep the title on the near plane until its upper edge turns.
    const field=[
      // The navy backing follows the leading edge across the old feed.
      // A full-frame fade here would turn both exposed corners blue.
      {...clip(0,[[-1,65],[3,65],[3,65],[-1,65]]),opacity:0},
      {...clip(120,[[-1,62],[75,51],[75,91],[-1,65]]),opacity:0},
      {...clip(200,[[-1,58],[178,8],[178,154],[-1,70]]),opacity:1},
      clip(280,[[-1,48],[257,-39],[257,220],[-1,74]]),
      clip(400,[[-1,33],[257,-55],[257,220],[-1,81]]),
      clip(480,[[-1,21],[257,-69],[257,227],[-1,89]]),
      clip(560,[[-1,-1],[257,-65],[257,259],[-1,116]]),
      clip(600,full),clip(3720,full),
      clip(3760,[[-1,-1],[164,-1],[179,127],[-1,151]]),
      clip(3800,[[-1,-1],[95,-1],[187,132],[-1,145]]),
      clip(3840,[[-1,69],[-1,69],[171,124],[-1,167]]),
      clip(3880,[[-1,146],[-1,146],[174,146],[-1,146]]),
      {...clip(duration,[[-1,146],[-1,146],[174,146],[-1,146]]),opacity:1}
    ];
    const layers=[];
    function add(colour,keys){
      const frames=keys.map(([ms,...points])=>clip(ms,points));
      if(keys[0][0]>0)frames.unshift({...frames[0],offset:0});
      if(keys.at(-1)[0]<duration)frames.push({...frames.at(-1),offset:1});
      layers.push({colour,frames});
    }
    // Upper blade, bevel, foot and counterweight pivot about the same point.
    // [time, hinge x/y, top x, right y, lower edge y, lower-left y]
    const poses=[
      [1410,151,-1,158,-2,-1,154],[1480,146,-1,156,-2,10,154],
      [1560,135,43,162,25,40,135],[1600,134,57,168,36,49,130],
      [1640,135,68,173,43,56,119],[1680,139,79,176,49,62,119],
      [1720,140,85,178,54,66,118],[1760,141,89,180,58,70,118],
      [1800,142,94,181,60,73,118],[1840,142,99,182,63,76,119],
      [1920,144,104,183,66,78,120],
      [2040,145,115,184,69,81,122],[2280,148,117,182,70,81,128],
      [2400,149,118,181,68,80,130],[2720,149,119,176,64,76,138],
      [2960,150,119,173,61,73,144],[3240,150,120,170,58,71,148],
      [3440,151,121,168,54,69,154],[3480,151,121,167,45,68,158],
      [3520,152,122,163,34,63,167],[3560,153,123,156,16,54,176],
      [3600,154,124,144,-12,40,192],[3640,157,126,127,-64,15,205],
      [3680,161,128,101,-106,-75,235],[3720,169,128,55,-137,-130,310],
      [3760,179,127,-53,-181,-170,345],[3800,187,132,-132,-210,-205,410]
    ];
    // Keep a constant-depth hinge. The bevel at the far edge grows
    // rapidly during exit, but the near one stays 16 units high.
    // The last four recorded frames cross two edges of the image.
    // Bring the tops around the pivot rather than interpolating through it.
    const turn=[
      // ms, pivot, bevel tip, outside edge, inside edge, front and back of blade
      [3560,[153,123],[153,106],[258,55],[258,27],[258,14],[156,-2]],
      [3600,[154,124],[153,107],[258,39],[258,2],[244,-2],[144,-2]],
      [3640,[157,126],[154,108],[258,15],[227,-2],[209,-2],[127,-2]],
      [3680,[161,128],[154,110],[237,-2],[192,-2],[174,-2],[101,-2]],
      [3720,[169,128],[155,114],[203,-2],[151,-2],[124,-2],[54,-2]],
      [3760,[179,127],[159,117],[146,-2],[89,-2],[31,-2],[-2,36]],
      [3800,[187,132],[158,130],[96,-2],[-2,35],[-2,86],[-2,134]],
      [3840,[171,124],[150,150],[-2,68],[-2,155],[-2,165],[-2,175]]
    ];
    add('flank',[[3480,[151,121],[258,68],[258,68]],
      ...turn.map(([ms,p,b,out])=>[ms,p,out,[257,57]])]);
    add('wine',[[3520,[152,122],[164,-2],[164,-2]],
      [3600,[154,124],[135,-2],[144,-2]],[3640,[157,126],[115,-2],[127,-2]],
      [3680,[161,128],[81,-2],[101,-2]],[3720,[169,128],[12,-2],[54,-2]],
      [3760,[179,127],[-2,78],[-2,36]],[3800,[187,132],[-2,158],[-2,134]],
      [3840,[171,124],[-2,175],[-2,175]]]);
    const beforeTurn=poses.filter(([ms])=>ms<3560);
    add('texture',[
      ...beforeTurn.map(([ms,x,y,top,r,lower])=>[ms,[x,y],[top,-1],[257,-1],[257,-1],[257,lower]]),
      ...turn.map(([ms,p,b,out,inside])=>[ms,p,b,inside,ms===3800?[-2,-2]:inside,out])
    ]);
    add('primary',[
      ...beforeTurn.map(([ms,x,y,top,r])=>[ms,[x+(top-x)*Math.min(1,16/Math.max(1,y)),Math.max(-1,y-16)],[top,-1],[257,-1],[257,r]]),
      ...turn.map(([ms,p,b,out,inside,front,back])=>[ms,b,back,ms===3560?[258,-2]:ms===3760?[-2,-2]:front,front])
    ]);
    add('burnish',[[3440,[153,104],[258,55],[258,55]],
      ...turn.map(([ms,p,b,out,inside,front])=>[ms,b,inside,front])]);
    // The foot opens separately. At f46 the tip is still below the
    // upper blade; by f52 the two diagonals align across the hinge.
    add('primary',[[1400,[-1,146],[92,148],[88,162],[-1,162]],
      [1520,[-1,137],[91,145],[85,162],[-1,162]],
      [1560,[-1,128],[92,139],[80,162],[-1,162]],
      [1600,[-1,123],[96,135],[84,162],[-1,162]],
      [1640,[-1,120],[106,133],[92,162],[-1,162]],
      [1680,[-1,119],[113,129],[99,162],[-1,162]],
      [1760,[-1,118],[122,125],[108,162],[-1,162]],
      [1800,[-1,118],[128,125],[114,162],[-1,162]],
      [1840,[-1,119],[132,124],[119,162],[-1,162]],
      [1920,[-1,120],[138,121],[126,162],[-1,162]],
      ...poses.filter(([ms])=>ms>1920).map(([ms,x,y,top,r,lower,left])=>[ms,[-1,left],[x,y],[x-(top-x)*(162-y)/y,162],[-1,162]])]);
    const paper=[
      [1700,[-1,-1],[-1,-1],[-1,-1]], [1760,[-1,-1],[21,-1],[-1,16]],
      [1840,[-1,-1],[31,-1],[-1,28]],[1920,[-1,-1],[38,-1],[-1,40]],
      [2000,[-1,-1],[44,-1],[-1,48]], [2280,[-1,-1],[47,-1],[-1,60]],
      [2720,[-1,-1],[47,-1],[-1,68]], [3240,[-1,-1],[46,-1],[-1,75]],
      [3480,[-1,-1],[45,-1],[-1,78]], [3520,[-1,-1],[44,-1],[-1,85]],
      [3560,[-1,-1],[42,-1],[-1,100]], [3600,[-1,-1],[37,-1],[-1,124]],
      [3640,[-1,-1],[29,-1],[-1,203]], [3680,[-1,-1],[16,-1],[26,146]],
      [3720,[-1,36],[-1,36],[40,146]], [3760,[-1,91],[-1,91],[49,146]],
      [3800,[-1,146],[-1,146],[-1,146]]
    ];
    add('paper',paper.map(([ms,p,b,c])=>[ms,p,b,c,ms>=3680?[-1,146]:c]));
    add('accent',[[2000,[257,145],[257,145],[257,145]],
      [2280,[203,145],[257,145],[257,118]],[2960,[200,145],[257,145],[257,111]],
      [3480,[200,145],[257,145],[257,107]],[3560,[213,145],[257,145],[257,107]],
      [3640,[233,145],[257,145],[257,113]],[3720,[249,145],[257,145],[257,128]],
      [3760,[257,145],[257,145],[257,145]]]);
    // The back of the fold is visible between the two moving tips.
    // Anchor its corner on the paper so the deep blue never leaks through.
    add('burnish',[[1600,[4,-1],[4,-1],[113,71],[113,71]],
      [1640,[-1,19],[19,6],[113,71],[-1,37]],
      [1680,[-1,32],[-1,32],[114,71],[114,71]]]);
    const under=layers.splice(0);
    // Two *different* creases pass through the frame in succession.
    // Trace the intervening plane at 25 fps. Endpoints of its central
    // seam are A and B, with upper and lower endpoints A', B', B", A".
    // Both neighbours use these exact vertices, even as B passes A.
    //     ms, Ax,Ay, Bx,By, A'x,A'y, B'x,B'y, B"x,B"y, A"x,A"y
    const book=[
      [560,273,57,300,84,277,-2,301,-2,316,163,267,164],
      [600,251,56,293,91,256,-2,284,-2,301,162,243,151],
      [640,235,52,288,93,240,-2,280,-2,296,162,227,149],
      [680,216,49,283,96,220,-2,275,-2,291,162,207,149],
      [720,188,47,276,103,192,-2,267,43,284,168,181,149],
      [760,150,45,268,113,153,-2,256,55,274,189,146,151],
      [800,93,44,260,116,93,-2,249,24,268,214,92,112],
      [840,12,42,216,98,10,-2,203,-2,224,237,14,96],
      [880,-1,46,171,79,-1,-2,160,-2,183,199,-1,106],
      [920,-1,45,143,70,-1,-2,132,-2,160,202,-1,118],
      [960,-1,43,124,64,-1,-2,116,-2,143,202,-1,127],
      [1000,-1,41,112,60,-1,-2,104,-2,132,205,-1,136],
      [1040,-1,39,105,58,-1,-2,97,-2,123,200,-1,141],
      [1080,-1,38,101,56,-1,-2,94,-2,119,201,-1,146],
      [1120,-1,38,99,55,-1,-2,91,-2,116,201,-1,149],
      [1160,-1,37,98,55,-1,-2,90,-2,115,201,-1,150],
      [1200,-1,36,98,55,-1,-2,90,-2,115,201,-1,152],
      [1240,-1,39,76,57,-1,-2,69,-2,90,162,-1,158],
      [1280,-1,33,80,57,-1,-2,72,-2,90,151,-1,148],
      [1320,-1,24,90,62,-1,-2,83,-2,97,141,-1,140],
      [1360,-1,18,104,69,56,-2,102,32,107,119,-1,119],
      [1400,-1,15,108,70,55,-2,106,50,110,98,-1,95],
      [1440,-1,11,110,71,56,-2,109,61,111,83,-1,81],
      [1480,-1,9,111,71,57,-2,111,67,111,77,-1,74],
      [1520,-1,6,112,72,58,-2,112,72,112,72,-1,65],
      [1560,-1,2,112,72,61,-2,112,72,112,72,-1,61],
      [1600,4,-1,113,71,63,-2,113,71,113,71,-1,53],
      [1640,-1,18,113,71,66,-2,113,71,113,71,-1,50],
      [1680,-1,32,114,71,102,55,114,71,114,71,-1,55],
      [1720,-1,28,115,71,-1,28,115,71,115,71,-1,52],
      [1760,-1,23,116,71,-1,23,116,71,116,71,-1,49],
      [1800,-1,20,116,71,-1,20,116,71,116,71,-1,35],
      [1840,35,43,116,71,35,43,116,71,116,71,45,39],
      [1880,97,65,116,71,97,65,116,71,116,71,96,66],
      [1920,116,71,116,71,116,71,116,71,116,71,116,71],
      [1960,116,71,116,71,116,71,116,71,116,71,116,71]
    ];
    // Left and right termini of the low shadow, then upper border of
    // the texture. The latter sweeps through the top of frame twice.
    const seams=[
      [560,137,152,-1,-1],[600,121,149,-2,-2],[640,123,147,-2,-2],
      [680,119,147,-2,-2],[720,114,144,-2,54],[760,100,156,-2,75],
      [800,79,175,11,56],[840,72,178,16,20],[880,83,174,10,-9],
      [920,89,169,-2,-2],[960,92,172,-2,-2],[1000,94,180,-2,-2],
      [1040,96,179,-2,-2],[1080,96,179,-2,-2],[1120,97,178,-2,-2],
      [1160,99,181,-2,-2],[1200,101,180,-2,-2],[1240,114,155,-2,-2],
      [1280,114,145,-2,-2],[1320,103,126,-2,-2],[1360,72,92,-2,38],
      [1400,62,81,-2,52],[1440,56,76,-2,61],[1480,51,74,-2,67],
      [1520,47,72,-2,72],[1560,43,72,-2,72],[1600,40,71,-2,71],
      [1640,37,71,6,71],[1680,47,71,55,71],[1720,43,71,28,71],
      [1760,39,71,23,71],[1800,34,71,20,71],[1840,42,71,43,71],
      [1880,65,71,65,71],[1920,71,71,71,71],[1960,71,71,71,71]
    ];
    const folds=new Map(book.map(p=>[p[0],p]));
    const wing=(colour,paint)=>add(colour,seams.map(([ms,...cuts])=>
      [ms,...paint(...folds.get(ms).slice(1),...cuts,ms)]));
    wing('primary',(x,y,h,k,u,v,a,b,c,d,e,f)=>[[x,y],[h,k],[c,d],[e,f]]);
    wing('shade',(x,y,h,k,u,v,a,b,c,d,e,f,l,r,p,q,ms)=>ms<1680?[[x,y],[h,k],
      [h+(c-h)*Math.min(1,(r-k)/(d-k||1)),Math.min(r,d)],[e,l]]:
      [[x,l],[h,k],[c,d],[e,f]]);
    wing('edge',(x,y,h,k,u,v,a,b,c,d,e,f,l,r,p,q,ms)=>[[ms===1640?18:ms===1680?92:x,ms===1640?6:ms===1680?63:y+.35],
      [h,k+.35],[a,b],[ms===720?234:ms===760?194:u+(ms>=1360&&ms<=1520?21:0),v],
      [ms>=1360&&ms<1600?x:u,v]]);
    wing('texture',(x,y,h,k,u,v,a,b,c,d,e,f,l,r,p,q,ms)=>[[ms===1640?18:ms===1680?92:x,ms===1640?6:ms===1680?63:y],[h,k],
      [h+(a-h)*Math.min(1,(k-q)/(k-b||1)),Math.max(b,q)],[u,ms===1640?v:Math.max(v,p)],
      [ms===1640?30:ms>=1360&&ms<1600?x:u,ms===1640?-2:Math.max(v,p)]]);
    // Far leaf. The white upper band and the paper bevel turn separately.
    // ms, outer x, upper edge, red seam, lower edge, bevel thickness.
    const far=[
      [560,315,0,102,170,0],[600,316,0,102,170,0],[640,316,0,107,170,0],
      [680,316,0,107,170,0],[720,316,0,112,170,0],[760,302,0,116,170,0],
      [800,280,30,119,166,9],[840,257,14,102,166,28],[880,257,14,88,168,24],
      [920,257,16,83,168,21],[960,257,18,81,168,20],[1000,257,20,80,168,19],
      [1040,257,21,80,168,19],[1080,257,22,80,168,18],[1120,257,21,81,168,19],
      [1160,257,19,82,168,20],[1200,257,15,85,168,23],
      [1240,257,22,98,172,25],[1280,257,12,110,172,32],[1320,257,18,121,174,34],
      [1360,257,51,126,178,24],[1400,257,64,130,183,20],[1440,257,71,133,189,19],
      [1480,257,76,137,189,18],[1520,257,81,141,188,17],[1560,257,85,145,145,17],
      [1600,257,89,149,149,17],[1640,257,110,154,154,0],[1680,257,115,159,159,0],
      [1720,257,120,161,161,0],[1760,257,125,166,166,0],
      [1800,257,130,173,173,0],[1840,215,118,139,139,0],[1880,153,93,100,100,0],
      [1920,139,76,84,84,0],[1960,116,71,71,71,0]
    ];
    const leaf=(colour,paint)=>add(colour,far.map(([ms,...right])=>{
      const [,,,x,y,,,a,b,c,d]=folds.get(ms);
      return [ms,...paint(x,y,a,b,c,d,...right,ms)];
    }));
    const hinge=layers.length;
    leaf('primary',(x,y,a,b,c,d,r,t,m,l)=>[[x,y],[r,m],[r,l],[c,d]]);
    leaf('edge',(x,y,a,b,c,d,r,t,m,l,s,ms)=>[[x,y],[a,b],
      [ms>=880&&ms<=1320?r-29:a,b],[r,t],[r-(ms===1840?18:0),m+.35]]);
    for(const side of layers.slice(hinge))side.overlap=true;
    leaf('paper',(x,y,a,b,c,d,r,t,m,l,s,ms)=>[[ms>=880&&ms<=1320?r-29:a,b],[r,t],[r,t+s],
      [ms>=880&&ms<=1320?r-81:a+(x-a)*.1,b+(ms>=1360?(y-b)*.3:0)]]);
    leaf('waves',(x,y,a,b,c,d,r,t,m,l,s,ms)=>{
      const amount=Math.max(0,Math.min(1,(1480-ms)/160));
      return [[x,y],[r,m],[r,m+(l-m)*amount],[x+(c-x)*amount,y+(d-y)*amount]];
    });
    // The lower sheet is still visible under the departing bevel for
    // three more frames. Its far corner crosses the bottom of the shot.
    add('glaze',[[1520,[112,72],[256,141],[256,141],[112,72]],
      [1560,[112,72],[213,121],[196,155],[124,84]],
      [1600,[113,71],[134,82],[129,88],[119,78]],
      [1640,[113,71],[113,71],[113,71],[113,71]]]);
    add('lip',[[1560,[112,72],[257,85],[257,85]],
      [1600,[113,71],[243,89],[237,104]],
      [1640,[113,71],[207,85],[201,96]],
      [1680,[114,71],[175,80],[171,89]],
      [1720,[115,71],[141,75],[137,81]],
      [1760,[116,71],[116,71],[116,71]]]);
    // The first leaf is out in front. Its white tip leads the paper,
    // red tip, then the two lower faces. All five share the moving spine
    // A from 600 to 840 ms, when they pass the left edge of frame.
    // ms, four left y values, white x/y/top, paper x/top, red x,
    // lower x, two shadow edges at left and right, bottom at right.
    const nose=[
      [0,65,65,65,65,29,66,60,0,65,0,0,65,65,65,65,65],
      [40,64,64,65,65,111,67,46,0,64,0,0,65,65,65,65,65],
      [80,62,63,65,69,179,68,34,38,49,50,29,66,69,70,79,83],
      [120,60,62,64,69,220,68,26,129,16,149,111,66,68,81,111,125],
      [160,59,61,63,69,246,68,21,192,-8,207,178,65,68,90,137,161],
      [200,58,60,62,69,264,68,17,230,-23,241,218,64,68,96,154,182],
      [240,56,58,61,69,275,68,15,254,-32,262,241,64,68,99,164,196],
      [280,54,57,60,70,285,68,13,268,-36,275,264,63,68,102,173,210],
      [320,51,55,59,71,291,67,10,280,-43,286,282,62,68,104,182,220],
      [400,46,51,56,72,296,66,8,296,-52,296,296,60,68,107,189,232],
      [480,38,46,52,75,290,64,3,290,-57,290,290,59,69,105,190,233],
      [520,34,42,50,76,281,61,1,281,-58,281,281,58,70,105,188,232],
      [560,28,38,48,78,273,58,-5,273,-64,273,273,57,71,107,187,229],
      [600,23,32,45,80,251,56,-17,255,-65,251,251,60,72,121,177,219],
      [640,16,26,43,83,235,52,-21,240,-64,235,235,62,73,123,172,209],
      [680,10,19,40,86,216,49,-22,220,-61,216,216,62,74,121,165,200],
      [720,4,15,38,88,188,47,-21,192,-57,188,188,63,76,114,153,185],
      [760,4,14,36,80,150,45,-12,153,-45,150,150,60,72,100,127,161],
      [800,9,18,38,76,93,44,11,93,-5,93,93,58,67,79,95,112],
      [840,4,16,40,89,12,42,16,10,3,12,12,66,77,72,82,96],
      [850,2,13,41,92,-1,41,13,-1,2,-1,-1,70,81,70,81,92]
    ];
    const front=(colour,paint)=>add(colour,nose.map(([ms,...p])=>[ms,...paint(...p,ms)]));
    // At full extension the spine leans with the following fold.
    const spine=(ms,x,y)=>{
      if(ms<600||ms>840)return x;
      const [,px,py,,,u,v,,,,,e,f]=folds.get(ms);
      const dx=y>py?(e-px)/(f-py):(u-px)/(v-py);
      return px+(y-py)*dx+.25;
    };
    front('primary',(a,b,y,f,x,k,t,u,v,w,z,l,r,p,q,s,ms)=>
      [[-1,y],[spine(ms,z,k),k],[spine(ms,z,s),s],[-1,f]]);
    front('shade',(a,b,y,f,x,k,t,u,v,w,z,l,r,p,q,s,ms)=>
      [[-1,l],[spine(ms,z,p),p],[spine(ms,z,q),q],[-1,r]]);
    front('primary',(a,b,y,f,x,k,t,u,v,w,z,l,r,p,q,s,ms)=>
      [[-1,y],[spine(ms,w,k),k],[spine(ms,w,p),p+(w-z)*.14],[-1,l+.25]]);
    front('contour',(a,b,y,f,x,k,t,u,v,w,z,l,r,p,q,s,ms)=>
      [[-1,a],[spine(ms,u,v),v],[spine(ms,x,k),k],[-1,y]]);
    front('edge',(a,b,y,f,x,k,t,u,v,w,z,l,r,p,q,s,ms)=>
      [[-1,b],[spine(ms,x,t),t],[spine(ms,x,k)+.25,k+.35],[-1,y+.35]]);
    // Two thin folds continue across the spine behind the red face.
    // Their points travel separately from the main page corners.
    add('shade',[[760,[146,152],[146,152],[146,152]],
      [800,[92,111],[166,146],[144,146]],
      [840,[14,95],[100,146],[79,146]],[880,[-1,97],[76,146],[47,146]],
      [960,[-1,114],[49,146],[-1,146]],[1120,[-1,124],[31,146],[-1,146]],
      [1200,[-1,131],[22,146],[-1,146]],[1240,[-1,146],[-1,146],[-1,146]]]);
    add('shade',[[880,[258,147],[258,147],[258,147]],
      [920,[258,134],[217,147],[258,147]],[1040,[258,123],[168,147],[258,147]],
      [1120,[258,123],[162,147],[258,147]],[1200,[258,134],[183,147],[258,147]],
      [1240,[258,147],[258,147],[258,147]]]);
    // The red spoke separates from the far edge of the lower plane.
    // Its shadow trails the edge until the two close at the centre.
    add('primary',[[1480,[111,72],[199,151],[199,151]],
      [1520,[112,72],[175,151],[198,151]],[1560,[112,72],[163,146],[181,146]],
      [1600,[113,71],[160,146],[175,146]],[1680,[114,71],[154,146],[168,146]],
      [1720,[115,71],[156,146],[165,146]],[1760,[116,71],[150,146],[160,146]],
      [1800,[116,71],[116,71],[116,71]],[1840,[116,71],[116,71],[116,71]]]);
    add('shade',[[1320,[90,62],[271,172],[271,172]],
      [1360,[104,69],[271,166],[271,209]],
      [1440,[110,70],[268,166],[268,205]],
      [1520,[111,72],[238,182],[223,191]],
      [1600,[113,71],[191,146],[174,146]],
      [1680,[114,71],[181,146],[167,146]],
      [1720,[115,71],[176,146],[166,146]],
      [1760,[116,71],[168,146],[159,146]],
      [1800,[116,71],[116,71],[116,71]],
      [1840,[116,71],[116,71],[116,71]]]);
    add('burnish',[[1760,[116,71],[116,71],[116,71]],
      [1800,[116,71],[12,51],[23,43]],
      [1840,[116,71],[35,43],[45,39]],
      [1880,[116,71],[116,71],[116,71]]]);
    add('edge',[[1680,[-1,73],[-1,73],[-1,73]],
      [1720,[38,73],[-1,69],[-1,78]],
      [1760,[69,71],[-1,64],[-1,77]],
      [1800,[88,71],[24,62],[24,74]],
      [1840,[101,71],[52,64],[52,73]],
      [1880,[110,71],[71,64],[71,72]],
      [1920,[116,71],[84,66],[84,71]],
      [1960,[116,71],[116,71],[116,71]]]);
    add('edge',[[1880,[261,-4],[261,-4],[261,-4]],
      [1920,[171,30],[200,-2],[229,-2]],[1960,[146,53],[205,-2],[218,13]],
      [2000,[130,60],[170,20],[177,34]],[2040,[124,66],[155,36],[160,44]],
      [2080,[123,68],[144,50],[147,55]],[2160,[123,69],[123,69],[123,69]]]);
    add('edge',[[1680,[105,100],[105,100],[105,100]],
      [1720,[94,111],[82,149],[76,148]],
      [1760,[104,97],[82,151],[69,149]],[1800,[105,89],[85,133],[81,131]],
      [1840,[106,79],[91,114],[87,111]],
      [1920,[116,71],[101,91],[103,89]],[1960,[116,71],[116,71],[116,71]]]);
    // Narrow spokes withdraw after the main fold has opened.
    add('pink',[[1480,[-1,157],[-1,157],[-1,157]],[1560,[43,128],[-1,149],[16,160]],
      [1600,[68,111],[10,144],[39,150]],[1640,[86,95],[16,129],[41,155]],
      [1680,[97,85],[43,110],[58,129]],[1720,[103,80],[64,95],[74,110]],
      [1760,[107,77],[83,87],[90,97]],[1840,[116,71],[116,71],[116,71]]]);
    add('blue',[[1440,[260,-4],[260,-4],[260,-4]],
      [1480,[223,14],[258,-6],[258,0]],
      [1520,[188,38],[248,-3],[260,6]],[1560,[162,49],[241,9],[244,17]],
      [1600,[136,58],[201,30],[205,38]],
      [1640,[128,65],[175,44],[178,49]],
      [1680,[114,71],[153,55],[157,61]],[1760,[116,71],[116,71],[116,71]]]);
    add('indigo',[[1520,[145,-2],[145,-2],[145,-2]],
      [1600,[123,45],[127,-2],[133,-2]],[1640,[119,52],[131,-2],[138,-2]],[1680,[118,57],[129,13],[135,15]],
      [1760,[116,71],[119,53],[122,56]],[1840,[116,71],[116,71],[116,71]]]);
    // Counterweight below the blue wedge at the outgoing hinge.
    add('primary',[[3720,[170,129],[257,178],[257,178]],
      [3760,[179,127],[257,146],[257,170]],[3800,[187,132],[257,118],[257,170]],
      [3840,[197,129],[257,99],[257,143]],[3880,[220,134],[257,112],[257,142]],
      [3920,[257,132],[257,132],[257,132]]]);
    return {field,under,layers};
  }
  return Object.freeze({timing,publicTiming,countryTiming,arrival,countryFrames,countryTitleFrames,backdropTiming,backdropClip,backdropFrames,backdropFoldFrames,barFrames,entryFaceFrames,entryBadgeFrames,entryTotalFrames,badgeFrames,badgeInkFrames,totalOutFrames,liftFrames,settleFrames,depthFrames,rowFrames,rankProgress});
});
