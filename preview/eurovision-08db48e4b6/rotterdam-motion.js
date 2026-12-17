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
  // NPO 119.00–122.92 (Poland) and 71.00–73.64 (Israel), 25fps.
  // All paths use one 256 × 144 coordinate system. The incoming folds
  // hide the jury swap and then pinch in towards the centre of the name.
  // The exit folds turn about a different hinge, low and to the right.
  const countryTiming=Object.freeze({duration:3920,swap:1160});
  function countryFrames(){
    const duration=countryTiming.duration;
    const clip=(ms,points)=>({offset:ms/duration,clipPath:polygon(points.map(([x,y])=>[x*7.5,y*7.5]))});
    const full=[[-1,-1],[257,-1],[257,145],[-1,145]];
    // Poland f94–98. The first open window sits to the right of the
    // pivot. Keep the title on the near plane until its upper edge turns.
    const field=[
      {...clip(0,full),opacity:0},{...clip(480,full),opacity:0},
      {...clip(560,full),opacity:1},clip(3720,full),
      clip(3760,[[-1,-1],[164,-1],[179,127],[-1,145]]),
      clip(3800,[[-1,-1],[124,-1],[187,132],[-1,145]]),
      clip(3840,[[-1,69],[-1,69],[175,132],[-1,145]]),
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
    // [time, hinge x/y, top x, right y, lower edge y, lower-left y, upper-left x]
    const poses=[
      [1410,138,-1,142,-2,-1,154,-5],[1480,138,18,142,10,20,154,-5],[1560,138,42,150,27,44,135,-4],
      [1680,139,73,173,50,66,119,0],[1840,142,105,182,58,74,120,24],
      [2040,145,115,184,61,77,122,39],[2360,148,117,182,57,73,129,45],
      [2760,149,118,177,49,64,141,48],[3160,150,119,171,42,56,146,47],
      [3440,151,120,168,39,51,150,45],[3560,152,121,145,21,38,160,38],
      [3600,154,123,136,0,30,166,33],[3640,157,125,117,-26,14,168,29],
      [3680,161,127,92,-82,-17,176,16],[3720,169,128,44,-120,-25,182,0],
      [3760,179,127,-26,-180,-60,195,-12],[3800,187,132,-130,-210,-80,215,-20]
    ];
    // The title and these five planes are inside the outgoing matte.
    const title=(colour,paint)=>add(colour,poses.map(([ms,...args])=>[ms,...paint(...args)]));
    title('texture',(x,y,top,r,lower)=>[[x,y],[top,-1],[257,-1],[257,lower]]);
    title('primary',(x,y,top,r,lower)=>[[x+(top-x)*Math.min(1,(lower-r)/Math.max(1,y)),Math.max(-1,y-(lower-r))],[top,-1],[257,-1],[257,r]]);
    // The foot opens separately. At f46 the tip is still below the
    // upper blade; by f52 the two diagonals align across the hinge.
    add('primary',[[1400,[-1,146],[92,148],[88,162],[-1,162]],
      [1520,[-1,137],[91,145],[85,162],[-1,162]],
      [1600,[-1,121],[98,134],[88,162],[-1,162]],
      [1680,[-1,118],[109,126],[96,162],[-1,162]],
      [1760,[-1,118],[124,120],[112,162],[-1,162]],
      [1840,[-1,119],[138,119],[125,162],[-1,162]],
      ...poses.slice(5).map(([ms,x,y,top,r,lower,left])=>[ms,[-1,left],[x,y],[x-(top-x)*(162-y)/y,162],[-1,162]])]);
    title('edge',(x,y,top,r,lower,left,corner)=>[[-1,-1],[corner,-1],[-1,corner*1.47]]);
    title('accent',(x,y,top,r,lower,left,corner)=>[[256-corner*1.34,145],[257,145],[257,145-corner*.87]]);
    // The textured bevel swivels behind the lettering. The red face
    // narrows against it before the lower counterweight passes the lens.
    add('primary',[
      [3600,[154,123],[137,-2],[137,-2],[154,123]],
      [3640,[157,125],[116,-2],[226,-2],[157,125]],
      [3680,[161,127],[91,-2],[187,-2],[161,127]],
      [3720,[169,128],[27,-2],[161,-2],[169,128]],
      [3760,[179,127],[-2,38],[-2,-2],[86,-2]],
      [3800,[187,132],[-2,121],[-2,65],[-2,65]],
      [3840,[175,132],[-2,157],[-2,155],[-2,155]]
    ]);
    add('texture',[
      [3600,[154,123],[249,-2],[249,-2]],
      [3640,[157,125],[222,-2],[260,-2]],
      [3680,[161,127],[180,-2],[231,-2]],
      [3720,[169,128],[142,-2],[192,-2]],
      [3760,[179,127],[86,-2],[165,-2]],
      [3800,[187,132],[-2,-2],[124,-2]],
      [3840,[175,132],[-2,157],[-2,68]],
      [3880,[174,146],[-2,155],[-2,155]]
    ]);
    const under=layers.splice(0);
    // [time, left seam, right seam, two outer edges, exposed height].
    // Each pair defines one side of the hinge. Shared controls avoid
    // opening a sliver of the scoreboard between the two planes.
    const book=[
      [0,0,62,28,62,60,67,0],[40,-1,62,111,63,43,101,0],[80,-1,62,178,64,32,146,0],
      [160,-1,62,247,67,-14,182,0],[240,-1,60,289,68,-27,209,0],
      [400,-1,56,296,67,-78,230,0],[560,-1,48,273,57,-120,238,0],
      [720,-1,38,188,47,-100,216,40],[800,-1,38,93,44,-86,172,41],
      [880,-1,38,168,80,-123,242,92],[960,-1,43,123,64,-99,221,114],
      [1040,-1,39,105,58,-123,191,124],[1200,-1,36,98,55,-120,202,122],
      [1280,-1,34,80,57,-97,169,109],[1360,-1,20,104,69,-51,151,80],
      [1440,-1,10,110,70,-56,147,42],[1520,-1,12,111,72,-26,127,23],
      [1600,-1,19,113,71,-5,112,15],[1680,-1,28,114,71,29,98,10],
      [1760,0,29,116,71,38,87,5],[1840,35,39,116,71,52,74,0],
      [1920,99,66,116,71,65,73,0],[1960,116,71,116,71,71,71,0]
    ];
    // Once the spine starts turning, both leaves collapse at the hinge,
    // not at the edge of the screen. The outer ends still sweep upwards.
    const tips=new Map([
      [1360,[-60,122,85,17,120,139]], [1440,[-73,84,106,55,110,84]],
      [1520,[-63,73,111,72,111,72]], [1600,[-40,68,113,71,113,71]],
      [1680,[-5,63,114,71,114,71]], [1760,[29,57,116,71,116,71]],
      [1840,[39,49,116,71,116,71]], [1920,[64,68,116,71,116,71]],
      [1960,[71,71,116,71,116,71]]
    ]);
    const wing=(colour,paint)=>add(colour,book.map(([ms,x,y,h,k,top,bottom,s])=>{
      const [upper,lower,a,b,c,d]=tips.get(ms)||[y-s,y+s,h-s*.16,top,h+s*.24,bottom];
      return [ms,...paint(x,y,h,k,upper,lower,a,b,c,d,ms)];
    }));
    wing('primary',(x,y,h,k,u,l,a,b,c,d)=>[[x,y],[h,k],[c,d],[x,l]]);
    wing('shade',(x,y,h,k,u,l,a,b,c,d,ms)=>{
      const f=ms<800?.9:ms<880?.81:1;
      const top=ms<=800?.25:0,bottom=ms<=800?.9:.69;
      return [[x,y+(l-y)*top],[h,k+(d-k)*top],[h+(c-h)*f,k+(d-k)*f],[x,y+(l-y)*bottom]];
    });
    wing('edge',(x,y,h,k,u,l,a,b)=>[[x,y+.35],[h,k+.35],[a,b],[x,u]]);
    wing('texture',(x,y,h,k,u,l,a,b,c,d,ms)=>{
      const f=ms<=800?.51:ms>=880?0:.25;
      return [[x,y],[h+(a-h)*f,k+(b-k)*f],[a,b],[x,u]];
    });
    // A second leaf shares the fold at full cover. Its inner edge then
    // retracts into the pivot, revealing the country between the two fans.
    const crease=ms=>Math.max(0,Math.min(1,(1440-ms)/160));
    const far=[
      [560,273,57,273,57,57,57],[720,188,47,271,97,-53,206],
      [800,93,44,268,116,-3,259],[880,168,80,263,84,-94,236],
      [960,123,64,271,82,-79,226],[1040,105,58,267,76,-96,224],
      [1200,98,55,273,87,-62,219],[1280,80,57,271,114,-19,221],
      [1360,104,69,271,133,50,214],[1440,110,70,268,141,78,211],
      [1520,111,72,270,149,94,209],[1600,113,71,270,142,109,193],
      [1680,114,71,267,134,117,168],[1760,116,71,248,137,118,141],
      [1840,116,71,215,126,105,126],[1920,116,71,139,84,76,84],
      [1960,116,71,116,71,71,71]
    ];
    const hinge=layers.length;
    add('primary',far.map(([ms,x,y,r,m,top,bottom])=>{
      const fold=book.find(p=>p[0]===ms);
      const tip=tips.get(ms);
      return [ms,[x,y],[r,m],[r,bottom],tip?tip.slice(4):[x+fold[7]*.24,fold[6]]];
    }));
    add('edge',far.map(([ms,x,y,r,m,top])=>{
      const fold=book.find(p=>p[0]===ms);
      const tip=tips.get(ms);
      return [ms,[x,y],tip?tip.slice(2,4):[x-fold[7]*.16,fold[5]],[r,top],[r,m+.35]];
    }));
    // The shared subpixel clip edges antialias independently. Give
    // the second leaf a narrow overlap instead of a hairline gap.
    for(const leaf of layers.slice(hinge))leaf.overlap=true;
    // The turning face carries fine red waves. The dark red foot
    // separates from the white face as the corner opens around 120.4.
    add('waves',far.map(([ms,x,y,r,m,top,bottom])=>{
      const fold=book.find(p=>p[0]===ms);
      const f=crease(ms);
      return [ms,[x,y],[r,m],[r,m+(bottom-m)*f],[x+fold[7]*.24*f,y+(fold[6]-y)*f]];
    }));
    add('shade',[[1280,[80,57],[271,221],[271,221]],
      [1360,[104,69],[271,166],[271,209]],
      [1440,[110,70],[268,166],[268,205]],
      [1520,[111,72],[238,182],[223,191]],
      [1600,[113,71],[193,163],[170,162]],
      [1680,[114,71],[159,134],[147,140]],
      [1760,[116,71],[124,90],[119,94]],
      [1840,[116,71],[116,71],[116,71]]]);
    add('edge',[[1640,[110,72],[110,72],[110,72]],
      [1720,[114,71],[95,60],[91,63]],
      [1800,[116,71],[49,62],[47,70]],
      [1840,[116,71],[39,64],[39,72]],
      [1920,[116,71],[84,64],[84,69]],
      [1960,[116,71],[116,71],[116,71]]]);
    add('edge',[[1880,[261,-4],[261,-4],[261,-4]],
      [1920,[171,30],[200,-2],[229,-2]],[1960,[146,53],[205,-2],[218,13]],
      [2000,[130,60],[170,20],[177,34]],[2040,[124,66],[155,36],[160,44]],
      [2080,[123,68],[144,50],[147,55]],[2160,[123,69],[123,69],[123,69]]]);
    add('edge',[[1720,[105,100],[105,100],[105,100]],
      [1760,[104,97],[82,151],[69,149]],[1840,[106,79],[91,114],[87,111]],
      [1920,[116,71],[101,91],[103,89]],[1960,[116,71],[116,71],[116,71]]]);
    // Narrow spokes withdraw after the main fold has opened.
    add('pink',[[1480,[114,71],[0,157],[0,157]],[1600,[114,71],[20,152],[33,168]],
      [1680,[110,76],[41,111],[55,130]],[1760,[116,71],[78,88],[85,99]],[1840,[116,71],[116,71],[116,71]]]);
    add('blue',[[1480,[260,-4],[260,-4],[260,-4]],
      [1520,[188,38],[248,-3],[260,6]],[1600,[145,49],[198,26],[203,34]],
      [1680,[114,71],[153,55],[157,61]],[1760,[116,71],[116,71],[116,71]]]);
    add('indigo',[[1520,[145,-2],[145,-2],[145,-2]],
      [1600,[123,45],[127,-2],[133,-2]],[1680,[118,57],[129,13],[135,15]],
      [1760,[116,71],[119,53],[122,56]],[1840,[116,71],[116,71],[116,71]]]);
    // Counterweight below the blue wedge at the outgoing hinge.
    add('primary',[[3720,[170,129],[257,178],[257,178]],
      [3760,[179,127],[257,146],[257,170]],[3800,[187,132],[257,118],[257,170]],
      [3840,[197,129],[257,99],[257,143]],[3880,[220,134],[257,112],[257,142]],
      [3920,[257,132],[257,132],[257,132]]]);
    return {field,under,layers};
  }
  return Object.freeze({timing,publicTiming,countryTiming,countryFrames,backdropTiming,backdropClip,backdropFrames,backdropFoldFrames,barFrames,entryFaceFrames,entryBadgeFrames,entryTotalFrames,badgeFrames,badgeInkFrames,totalOutFrames,liftFrames,settleFrames,depthFrames,rowFrames,rankProgress});
});
