/* ORF Vienna 2015. Positions are measured in the 953 × 536 player.
   See TIMING.txt for the source frames and camera conventions. */
(function(root){
  'use strict';
  const W=953,H=536,rad=Math.PI/180;
  const {cos,sin,sqrt,acos,atan2,hypot}=Math;
  const mix=(a,b,t)=>a+(b-a)*t;
  const clamp=t=>Math.max(0,Math.min(1,t));
  const smooth=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u);};
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const combine=(a,b,s,t)=>[a[0]*s+b[0]*t,a[1]*s+b[1]*t,a[2]*s+b[2]*t];
  const normal=(x,y)=>[sin(rad*x)*cos(rad*y),-sin(rad*y),cos(rad*x)*cos(rad*y)];
  const east=x=>[cos(rad*x),0,-sin(rad*x)];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=a=>a.map(v=>v/(hypot(...a)||1));
  const through=(p,a,b,c)=>[dot(p,a),dot(p,b),dot(p,c)];

  // Hermite interpolation with zero velocity at extrema. Keep the slow
  // drift between measurements without a kink on each 40 ms boundary.
  function sample(keys,t){
    let i=0;
    while(i<keys.length-2&&t>keys[i+1][0])i++;
    const a=keys[i],b=keys[i+1],dt=b[0]-a[0],u=clamp((t-a[0])/dt);
    function slope(i,k){
      const p=keys[i-1],q=keys[i],r=keys[i+1];
      if(!p||!r)return 0;
      const m=(q[k]-p[k])/(q[0]-p[0]),n=(r[k]-q[k])/(r[0]-q[0]);
      return m*n>0?2*m*n/(m+n):0;
    }
    const value=[];
    for(let k=1;k<a.length;k++)
      value.push(mix(a[k],b[k],u*u*(3-2*u))+dt*u*(1-u)*((1-u)*slope(i,k)-u*slope(i+1,k)));
    return value;
  }

  // Invert the pinhole projection on the near side of a sphere. The
  // horizon is a circle, specified by centre x, top y and pixel radius.
  function surface(u,v,cx,hy,r,d){
    const a=(u-cx)/r,b=(v-hy-r)/r,q=Math.min(1,hypot(a,b));
    const f=sqrt(d*d-1),k=(d*f-sqrt(Math.max(0,(1-q*q)*f*f)))/(f*f+q*q);
    const x=a*k,y=b*k;
    return [x,y,sqrt(Math.max(0,1-x*x-y*y))];
  }
  function basis(p){
    const [x,y,z]=p;
    return [[1-x*x/(1+z),-x*y/(1+z),-x],[-x*y/(1+z),1-y*y/(1+z),-y]];
  }
  function lens(location,x,y,cx,hy,r,d,roll){
    const c=normal(...location),a=east(location[0]),b=cross(c,a);
    const n=surface(x,y,cx,hy,r,d),[u,v]=basis(n);
    const e=combine(u,v,cos(roll),sin(roll)),s=cross(n,e);
    const [X,Y,Z]=[0,1,2].map(i=>combine(combine(a,b,e[i],s[i]),c,1,n[i]));
    const cy=hy+r,f=r*sqrt(d*d-1);
    const project=p=>{
      const depth=dot(Z,p),k=f/(d-depth);
      return [cx+dot(X,p)*k,cy+dot(Y,p)*k,depth>=1/d,smooth(depth,1/d,1/d+Math.min(.009,(1-1/d)*.16))];
    };
    return {cx,cy,hy,r,d,f,X,Y,Z,project};
  }
  // At the widest frame, solve the camera distance so both capitals
  // sit on the surface at the intended screen positions. This also
  // handles links across the date line without spinning the long way.
  function midpoint(start,end,where,angle){
    const [x,y,tx,ty,cx,hy,r]=where;
    let lo=1.00000001,hi=80;
    for(let k=0;k<33;k++){
      const d=(lo+hi)*.5;
      if(dot(surface(x,y,cx,hy,r,d),surface(tx,ty,cx,hy,r,d))>cos(angle))lo=d;
      else hi=d;
    }
    const n=surface(x,y,cx,hy,r,hi),m=surface(tx,ty,cx,hy,r,hi),[u,v]=basis(n);
    const a=east(start[0]),b=cross(normal(...start),a),target=normal(...end);
    const roll=atan2(dot(m,v),dot(m,u))-atan2(dot(target,b),dot(target,a));
    const l=lens(start,x,y,cx,hy,r,hi,roll);
    const tangent=through(east(end[0]),l.X,l.Y,l.Z),[p,q]=basis(m);
    return {d:hi,roll:atan2(sin(roll),cos(roll)),turn:atan2(dot(tangent,q),dot(tangent,p))};
  }
  // Malta, frames 0–158. Vienna x/y, horizon x/y/radius, lens
  // distance in Earth radii and roll. Fit to the ridge, lettering,
  // Valletta light and the coasts of Sicily, Italy and the Adriatic.
  const malta=[
    [0,550,258,552,88,1719,1.213,1],[200,545,248,555,90,1716,1.215,.85],
    [440,540,228,561,93,1696,1.221,.35],[680,537,209,570,98,1659,1.227,-.3],
    [960,539,194,582,105,1592,1.236,-1.25],[1280,544,176,599,111,1561,1.25,-1.97],
    [1600,550,162,617,115,1553,1.266,-2.65],[1920,556,151,634,117,1553,1.323,-2.95],
    [2240,564,144,648,116,1570,1.364,-3.05],[2560,570,140,660,117,1597,1.376,-3.62],
    [2880,577,138,669,118,1625,1.371,-4.04],[3200,584,138,677,119,1673,1.354,-4.28],
    [3520,591,137,685,120,1709,1.330,-4.56],[3840,597,137,695,122,1784,1.304,-5.00],
    [4160,603,137,702,122,1832,1.288,-5.29],[4480,608,137,709,123,1884,1.263,-5.71],
    [4800,613,137,715,124,1939,1.2415,-6.07],[5120,616,137,721,124,1983,1.227,-6.40],
    [5440,619,137,725,125,2020,1.211,-6.63],[5760,622,137,728,125,2040,1.205,-6.61],
    [6040,622,137,728,125,2043,1.204,-6.63],[6320,622,137,727,124,2039,1.203,-6.61]
  ];
  // The Finland shot starts wide, with Vienna in the foreground. Anchor
  // this lens on Helsinki, which stays visible after Vienna leaves frame.
  // The first sample is an extrapolation. The matching lens reflections
  // put 10781.00 at about +920 ms, with samples every 400 ms thereafter.
  const finland=[
    [0,580,222,466,205,1460,1.408,-11.15],[920,580,217,456,198,1485,1.428,-11.05],
    [1320,579,215,449,196,1523,1.431,-10.8],[1720,579,213,441,194,1569,1.42,-10.6],
    [2120,577,213,431,195,1641,1.4,-10.4],[2520,576,218,424,199,1703,1.39,-10],
    [2920,574,225,415,209,1798,1.323,-9.96],[3320,572,242,406,223,1932,1.30,-9.25],
    [3720,568,263,403,239,1991,1.277,-8.6],[4120,563,295,399,255,2040,1.26,-7.7],
    [4520,555,338,395,273,2076,1.25,-6.7],[4920,546,393,391,288,2146,1.24,-5.7],
    [5320,534,451,386,297,2253,1.235,-5],[5720,524,491,384,300,2270,1.235,-4.5],
    [6120,522,494,387,299,2200,1.235,-4.4]
  ];
  function journey(id,locations){
    const start=locations.at||[16.364693,48.201961],end=locations[id]||start;
    const a=normal(...start),b=normal(...end),e=east(start[0]);
    const angle=acos(Math.min(1,Math.max(-1,dot(a,b)))),length=angle/rad;
    const bearing=unit([dot(e,b),dot(cross(a,e),b)]);
    const [dx,dy]=bearing,north=dy<-.35,close=length<.05;
    const fromRight=dx<0||id==='mt'||close;
    const x0=fromRight?550:408;
    // The pull-out leaves enough space for both names. In the second
    // half pan into the destination, keeping the horizon behind it.
    const span=clamp((length-12)/32),compact=clamp(length/4);
    const midX=477-dx*238,midY=297-dy*118;
    let middle=[midX,midY,477+dx*238,297+dy*100,477-dx*103,132,1460-1000*span];
    if(north)middle=[477-dx*195,411,477+dx*203,226,405,202,1460-950*span];
    if(length<6){
      // Neighbouring capitals must remain nearby. Forcing them to the
      // opposite edges would magnify the quarter-degree lights enormously.
      const span=34+length*27;
      middle=[477-dx*span,297-dy*span*.55,477+dx*span,297+dy*span*.55,477,144,1430];
    }
    if(id==='me')middle=[471,235,626,368,560,181,1580];
    let fit=midpoint(start,end,middle,Math.max(.0009,angle));
    const outside=([x,y,tx,ty,cx,hy,r])=>Math.max(hypot(x-cx,y-hy-r),hypot(tx-cx,ty-hy-r))>=r;
    if(length<=44&&(fit.d>3||outside(middle))){
      // Keep European routes framed across the horizon. Back off the
      // lens before resorting to a view of the entire planet.
      const radius=980-460*span;
      middle=[477-dx*285,308-dy*128,477+dx*285,308+dy*128,477,101,radius];
      fit=midpoint(start,end,middle,angle);
    }
    const wide=length>44||fit.d>3||outside(middle);
    if(wide){
      // On longer routes the horizon has to recede far enough to see
      // both points at once. Keep the long arc centred during the turn.
      const radius=Math.max(230,Math.min(270,13600/length));
      const extent=radius*Math.min(.999,Math.max(178/radius,sin(angle/2)+.12));
      middle=[W/2-dx*extent,275-dy*extent,W/2+dx*extent,275+dy*extent,W/2,275-radius,radius];
      fit=midpoint(start,end,middle,angle);
    }
    const [x,y,tx,ty,cx,hy,r]=middle;
    const toLeft=id==='me'||(!north&&dx>.15&&length>=6&&length<35);
    const landX=toLeft?816:north?514:535;
    const pull=[
      [0,x0,258,fromRight?552:401,88,1719,fieldAngle(1.213),0],
      [2920,x,y,cx,hy,r,fieldAngle(fit.d),fit.roll]
    ];
    const push=[
      [2920,tx,ty,cx,hy,r,fieldAngle(fit.d),fit.turn],
      [5970,landX,north?490:477,toLeft?663:390,north?295:229,1910,fieldAngle(north?1.27:.075*compact+1.072),0]
    ];
    // Use angular field of view rather than interpolating the zoom factor.
    function fieldAngle(distance){return acos(1/distance);}
    function camera(t){
      if(id==='mt'||id==='fi'){
        const [vx,vy,xh,yh,R,d,roll]=sample(id==='mt'?malta:finland,t);
        return lens(id==='mt'?start:end,vx,vy,xh,yh,R,d,roll*rad);
      }
      if(close)return lens(start,535,268,540,90,1650,1.235+.19*sin(clamp(t/6100)*Math.PI)**2,0);
      const departing=t<=2920;
      const [vx,vy,xh,yh,R,view,roll]=sample(departing?pull:push,t);
      return lens(departing?start:end,vx,vy,xh,yh,R,1/cos(view),roll);
    }
    return {a,b,angle,close,wide,north,fromRight,toLeft,camera};
  }


  // The map texture is read once. Store unit vectors in small patches
  // instead of doing trigonometry for each light on every video frame.
  let patches,coasts;
  function prepare(land){
    if(patches)return;
    coasts??=(root.ESCCopenhagenEarth?.coasts||[]).map(line=>{
      const out=new Float32Array(line.length*1.5);
      for(let i=0;i<line.length;i+=2)out.set(normal(line[i]*.01,line[i+1]*.01),i*1.5);
      return out;
    });
    if(!land)return;
    patches=[];
    const meridians=Array.from({length:1440},(_,x)=>normal(x/4-180,0));
    for(let y=0;y<720;y+=24)for(let x=0;x<1440;x+=24){
      // Group every second, fourth and eighth sample, for wider lenses.
      const detail=[[],[],[],[]];
      for(let j=y;j<y+24;j++){
        const lat=rad*(90-j/4),radius=cos(lat),h=-sin(lat);
        for(let i=x;i<x+24;i++){
          const idx=j*1440+i,code=land[idx];
          if(!code&&((i|j)&1))continue;
          // Hash both coordinates. A linear index alone creates visible
          // bright meridians as adjacent rows converge at the horizon.
          let hash=Math.imul(idx^(idx>>>16),0x7feb352d);
          hash=Math.imul(hash^(hash>>>15),0x846ca68b);
          const rand=((hash^(hash>>>16))>>>0)/4294967296;
          const bits=i|j,level=bits&1?0:bits&2?1:bits&4?2:3;
          const point=meridians[i];
          detail[level].push(point[0]*radius,h,point[2]*radius,rand,code);
        }
      }
      if(detail.some(group=>group.length))patches.push({
        centre:normal((x+12)/4-180,90-(y+12)/4),
        levels:detail.map(group=>new Float32Array(group))
      });
    }
  }
  function gradient(ctx,colours){
    const g=ctx.createLinearGradient(0,0,W,0);
    colours.forEach((c,i)=>g.addColorStop([0,.19,.35,.52,.68,.86,1][i],c));
    return g;
  }
  function glow(ctx,x,y,r,col,alpha){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(.34,col+'6a');g.addColorStop(1,col+'00');
    ctx.fillStyle=g;ctx.globalAlpha=clamp(alpha);ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  function spark(col){
    const s=document.createElement('canvas');s.width=s.height=40;
    const ctx=s.getContext('2d');
    glow(ctx,20,20,20,col,.82);glow(ctx,20,20,7,'#fff5ef',.95);
    ctx.fillStyle='#fff';ctx.fillRect(18,18,4,4);
    return s;
  }
  function scenery(ctx,at,to,pad=0){
    const height=H+2*pad;
    const edge=gradient(ctx,['#1899e8','#7796ff','#ff54df','#ff2434','#ff4832','#ffba30','#fff733']);
    const earth=gradient(ctx,['#094064','#162854','#431232','#58070b','#470a06','#543608','#797606']);
    const lights=gradient(ctx,['#b1ecff','#c6cfff','#ffdbfe','#ffc6c7','#ffcfba','#ffe7a2','#fffb9a']);
    // Tint a continuous band in screen space. Respacing a ring of sprites
    // every time the radius changes makes the horizon flicker on the push.
    const halo=document.createElement('canvas');
    halo.width=W;halo.height=height;
    const mask=halo.getContext('2d');
    if(pad)mask.translate(0,pad);
    // A broad, pale blue reflection on the western rim, with a much
    // thinner amber strip on the eastern limb of the same horizon.
    const glint=gradient(ctx,['#040e1c','#4d3c57','#742c5b','#410b09','#220e08','#1f210d','#23283b']);
    const pool=document.createElement('canvas');
    pool.width=pool.height=48;
    glow(pool.getContext('2d'),24,24,24,'#ffffff',1);
    const star=spark('#ffe2d2');
    return (camera,t)=>{
      const {X,Y,Z,cx,cy,r,f,d}=camera;
      const zenith=cy-r;
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
      ctx.fillStyle='#000';ctx.fillRect(0,-pad,W,height);
      ctx.beginPath();ctx.arc(cx,cy,r,0,2*Math.PI);
      ctx.fillStyle=earth;ctx.fill();
      ctx.save();ctx.clip();
      const shadow=ctx.createLinearGradient(0,zenith,0,H);
      shadow.addColorStop(0,'#01010a88');shadow.addColorStop(.27,'#04010d45');shadow.addColorStop(.98,'#020005a9');
      ctx.fillStyle=shadow;ctx.fillRect(0,-pad,W,height);
      ctx.restore();
      ctx.globalCompositeOperation='lighter';
      mask.clearRect(0,-pad,W,height);
      const rim=mask.createRadialGradient(cx,cy,r-108,cx,cy,r+108);
      for(const [offset,a] of [[0,0],[.25,.13],[.43,.58],[.49,.775],[.5,.85],[.51,.85],[.57,.64],[.7,.14],[.865,0]])
        rim.addColorStop(offset,'rgba(255,255,255,'+a+')');
      mask.fillStyle=rim;mask.fillRect(0,-pad,W,height);
      ctx.strokeStyle=glint;
      for(const [width,alpha] of [[21,.13],[10,.21],[5,.24]]){
        ctx.globalAlpha=alpha;ctx.lineWidth=width;ctx.stroke();
      }
      ctx.strokeStyle=lights;ctx.globalAlpha=.08;ctx.lineWidth=1.4;ctx.stroke();
      // Convert the actual geographic coastlines to one stroked path.
      // Discard points on the back of the sphere and break at the limb.
      const minZ=1/d;
      ctx.beginPath();
      for(const points of coasts){
        let active=false;
        for(let i=0;i<points.length;i+=3){
          const a=points[i],b=points[i+1],c=points[i+2],z=a*Z[0]+b*Z[1]+c*Z[2];
          if(z<minZ){active=false;continue;}
          const k=f/(d-z),x=cx+k*(a*X[0]+b*X[1]+c*X[2]),y=cy+k*(a*Y[0]+b*Y[1]+c*Y[2]);
          if(x< -20||x>W+20||y>H+pad+20){active=false;continue;}
          if(active)ctx.lineTo(x,y);else ctx.moveTo(x,y);
          active=true;
        }
      }
      ctx.strokeStyle=edge;ctx.globalAlpha=.105;ctx.lineWidth=3.4;ctx.stroke();
      ctx.strokeStyle=lights;ctx.globalAlpha=.29;ctx.lineWidth=.83;ctx.stroke();
      const fadeOrigin=1-smooth(t,1350,2470),fadeTarget=smooth(t,1300,2220);
      // Once a quarter degree takes up only a few pixels, the far side
      // of a long trip otherwise draws tens of thousands of overlapping
      // lights every frame. Keep the nested grid and fade its finer levels.
      const detail=smooth(f/(d-1)*rad*.25,4,13);
      const sparse=mix(4.15,1.64,detail),dense=mix(6.95,3.8,detail);
      for(const patch of patches||[]){
        const a=patch.centre,z=dot(a,Z);
        if(z<minZ-.078)continue;
        const k=f/(d-z),size=k*.084;
        const u=cx+k*dot(a,X),v=cy+k*dot(a,Y);
        if(u< -size||u>W+size||v< -size||v>H+pad+size)continue;
        const spacing=k*rad*.25;
        const density=spacing*sqrt(Math.max(0,1-a[1]*a[1]));
        // Fade the intermediate points instead of popping levels of
        // detail as the globe pulls away from a long-distance route.
        for(let j=3;j>=0;j--){
          const opacity=j===3?1:smooth(density*(1<<j),sparse,dense);
          if(!opacity)continue;
          const points=patch.levels[j];
          const water=smooth(spacing,3,6);
          ctx.fillStyle=lights;
          for(let i=0;i<points.length;i+=5){
            const code=points[i+4];
            if(!code&&!water)continue;
            const a=points[i],b=points[i+1],c=points[i+2],depth=a*Z[0]+b*Z[1]+c*Z[2];
            if(depth<minZ)continue;
            const scale=f/(d-depth),x=cx+scale*(a*X[0]+b*X[1]+c*X[2]);
            if(x< -4||x>W+4)continue;
            const y=cy+scale*(a*Y[0]+b*Y[1]+c*Y[2]);
            if(y< -4||y>H+pad+4)continue;
            const energy=points[i+3];
            if(!code){
              ctx.globalAlpha=.13*water*(.54+.46*energy);
              ctx.fillRect(x-1.1,y-1.1,2.2,2.2);
              continue;
            }
            const strength=code===at&&code===to?Math.max(fadeOrigin,fadeTarget):code===at?fadeOrigin:code===to?fadeTarget:0;
            // Longitude lines converge near the poles and both axes
            // compress on the horizon. Fade by projected surface area.
            const incidence=clamp((d*depth-1)/(d-depth));
            const latitude=sqrt(Math.max(0,1-b*b));
            if(strength>0){
              const s=Math.min(25,Math.max(1,scale*rad*.25));
              mask.globalAlpha=clamp(.93*strength*opacity*incidence*latitude);
              mask.drawImage(pool,x-s*1.31,y-s*.87,s*2.62,s*1.74);
            }
            const diameter=.85+energy*1.1+.56*(1-detail);
            ctx.globalAlpha=opacity*(.19+.67*energy)*clamp(incidence*2.8)*clamp(latitude*2.3)*clamp(spacing/2.45);
            ctx.fillRect(x-diameter*.5,y-diameter*.5,diameter,diameter);
            if(energy>.943){
              const size=1.43+3.92*energy**14;
              ctx.drawImage(star,x-size,y-size,2*size,2*size);
            }
          }
        }
      }
      mask.globalAlpha=1;
      mask.globalCompositeOperation='source-in';
      mask.fillStyle=edge;mask.fillRect(0,-pad,W,height);
      mask.globalCompositeOperation='source-over';
      ctx.globalAlpha=1;ctx.drawImage(halo,0,-pad);
      // Let the bright light bridge carry the whites, keeping the
      // dots and the limb below clipping even on a steep pull-out.
      ctx.globalCompositeOperation='source-over';
      ctx.globalAlpha=.045+.023*smooth(t,0,1620);ctx.fillStyle='#000';ctx.fillRect(0,-pad,W,height);
      ctx.globalAlpha=1;
    };
  }

  // Two streams spring up together. They join at the crown, brighten
  // and then retract towards their respective cities. Each stream has
  // its own perspective, tiny cores and surrounding red light.
  function bridge(ctx,route,id){
    const stream=gradient(ctx,['#268eff','#7bafff','#f26dff','#ff4844','#ff632b','#ff9f3a','#ffee58']);
    const dots=['#268eff','#78aaff','#f667ff','#ff3244','#ff4824','#ffae3b','#ffe438'].map(spark);
    // The near stream climbs through the frame more slowly than the
    // one on the horizon. A faint thread joins at 2.28 s, before the
    // denser core forms between 2.52 and 2.92 s.
    const reachKeys=[[0,0,0],[840,0,0],[1200,.13,.033],[1440,.2,.113],[1600,.29,.199],
      [1840,.48,.269],[2000,.66,.34],[2160,.82,.462],[2280,.94,.623],[2400,.99,.829],[2520,1,1],
      [6200,1,1],[6320,.72,.78],[6560,.18,.29],[6720,0,0]];
    const crown=[[0,60],[1680,47],[2240,31],[2560,24],[2920,20],[3200,14],
      [3600,7],[4000,-3],[4880,-32],[5720,-52],[6320,-56]];
    const northCrown=[[0,45],[2520,31],[3400,28],[4280,30],[4720,55],[5120,109],[5620,238],[5920,292]];
    // In the Finland shot the streams already meet at 10781.8. The
    // foreground leg sweeps out to the left as the crown drops away.
    const finnishReach=[[0,0,0],[560,0,0],[920,.14,.29],[1320,.58,.65],[1720,1,1],
      [5080,1,1],[5320,.99,.99],[5520,.5,.7],[5720,0,.41],[5920,0,.22],[6120,0,.065],[6320,0,0]];
    // Time, apex x/y, then the square-root and linear coefficients of
    // the foreground leg's horizontal displacement below the apex.
    const finnishCrown=[
      [0,563,71,4.25,.1],[1720,558,56,4.55,.112],[2120,555,48,4.69,.118],
      [2520,550,41,4.81,.127],[2920,544,34,5.17,.128],[3320,536,29,6.16,.119],
      [3720,519,25,7.21,.129],[4120,488,25,8.69,.167],[4520,443,30,12.19,.228],
      [4920,361,51,17.45,.418],[5320,256,109,20,1.4],[5920,186,292,22,1.65]
    ];
    // Keep the light spacing coherent as both streams climb. Independent
    // per-dot speeds made clumps race past one another and left dark gaps.
    const streamLights=count=>Array.from({length:count},(_,i)=>({
      phase:(i+.36*sin(i*11.7))/count,drift:sin(i*23.82),
      width:.77+1.14*Math.abs(cos(i*46.71))**3
    }));
    // Fewer, longer streaks on the near arm. Move the gaps with them
    // instead of adding more overlapping lights as the camera approaches.
    const spray=streamLights(224),streaks=streamLights(84);
    return (t,A,B)=>{
      ctx.globalCompositeOperation='lighter';
      const northern=route.north&&!route.wide;
      const fi=id==='fi'?sample(finnishCrown,t):null;
      const reaches=fi?sample(finnishReach,t):sample(reachKeys,northern?t+930*smooth(t,4380,5610):t);
      const alpha=fi?smooth(t,560,1190)*(1-smooth(t,5940,6320)):smooth(t,750,1370)*(1-smooth(t,6460,6910));
      const push=smooth(t,2970,5890);
      const apexX=fi?fi[0]:mix(A[0],B[0],id==='mt'?.45:northern?.83-.16*push:.5);
      const crest=Math.min(A[1],B[1])-132-Math.abs(B[0]-A[0])*.31;
      // Move the high point independently of the cities' visibility.
      // On wide routes the far light can be occulted by the horizon.
      const apexY=fi?fi[1]:id==='mt'?sample(crown,t)[0]:northern?sample(northCrown,t)[0]:
        mix(Math.max(25,crest),-80,route.wide?smooth(t,2850,3630):smooth(t,3380,5540));
      for(let side=0;side<2;side++){
        const [cityX,y,visible,visibility]=side?B:A;
        if(!visible)continue;
        const light=visibility*(side?smooth(t,1080,1750)*(1-smooth(t,6050,6870)):1-smooth(t,1880,3450));
        ctx.save();
        ctx.translate(cityX,y);ctx.scale(1,.58);
        glow(ctx,0,0,side?86:70,'#ff7223',light*.35);
        glow(ctx,0,0,side?14:28,'#ff6333',light*.56);
        ctx.restore();
        if(side)glow(ctx,cityX,y,6,'#fff6cf',light*.78);
        if(alpha<=0||route.close||!reaches[side])continue;
        // On the northern push the near leg of the bridge sweeps past
        // the camera. Keep its foot locked to Vienna while still in view.
        const foreground=northern&&!side;
        const depth=y-apexY;
        const nearX=fi&&foreground?h=>apexX-fi[2]*sqrt(h)-fi[3]*h:null;
        const sweep=foreground?smooth(y,H,H+430):0;
        const x=nearX?mix(cityX,nearX(depth),smooth(y,H,H+50)):cityX+(route.fromRight?435:-435)*sweep;
        const pin=nearX?x-nearX(depth):0;
        const width=apexX-x;
        const weight=clamp((y-100)/335);
        const point=u=>{
          const a=u*Math.PI*.5;
          const s=sin(a);
          if(nearX)return [nearX(depth*(1-s))+pin*(1-s)**4,y-depth*s];
          // The foreground stream fans towards the crown as it rises,
          // while the distant beam stays almost vertical.
          const lean=foreground?.55*(1-sweep):0;
          return [x+width*(1-cos(a)+lean*s*(1-u)),y-depth*s];
        };
        const reach=reaches[side];
        const thread=id==='mt'?Math.max(reach,smooth(t,1900,2280)*(1-smooth(t,6080,6200))):reach;
        const join=id==='mt'?.35+.65*smooth(t,2280,2920):1;
        const last=point(reach);
        ctx.beginPath();ctx.moveTo(x,y);
        for(let i=1;i<=48;i++)ctx.lineTo(...point(thread*i/48));
        ctx.strokeStyle=stream;
        for(const w of [7,2.9,.78]){
          ctx.lineWidth=w;ctx.globalAlpha=alpha*visibility*join*(fi?1-smooth(t,4400,5140):1)*(w>5?.017:w>1?.049:.16);ctx.stroke();
        }
        const power=alpha*visibility*(.585+.415*smooth(t,1860,3580));
        // In the foreground a travelling light exposes a short streak
        // tangent to the path. Keep the fine points at the distant end.
        const near=foreground?smooth(t,1300,2860):push;
        const spread=foreground?1.65+2.4*near+1.2*smooth(t,3200,4320):1.83+1.34*near;
        const withdraw=fi?smooth(t,4620,5500):0;
        ctx.lineCap='round';ctx.strokeStyle='#fff6dd';
        for(const p of foreground?streaks:spray){
          const u=(p.phase+t*.000425+(side?.27:0))%1;
          if(u>reach)continue;
          const [px,py]=point(u);
          if(px<-50||px>W+50||py<-50||py>H+50)continue;
          const start=northern?.98:.66;
          const size=p.width*(start+weight*(1-u)*spread);
          const radius=2.58*size,dx=p.drift*size*.26;
          const intensity=.119+.66*(1-u);
          const tail=fi?1-withdraw*smooth(u,.07,.6):1-.27*smooth(t,5940,6340);
          const a=power*intensity*smooth(reach-u,0,.13)*smooth(u,0,.011)*tail;
          // The same light passes from blue through pink into red as
          // the foreground arm swings out of frame. Blend adjacent hues.
          const hue=clamp(px/W)*6,bin=Math.min(5,Math.floor(hue)),fraction=hue-bin;
          ctx.globalAlpha=a*(1-fraction);
          ctx.drawImage(dots[bin],px-radius+dx,py-radius,2*radius,2*radius);
          ctx.globalAlpha=a*fraction;
          ctx.drawImage(dots[bin+1],px-radius+dx,py-radius,2*radius,2*radius);
          const stretch=(1-u)*weight*(foreground?2.3:.1+near*.76)*(.63+.37*p.drift);
          const [tx,ty]=point(Math.min(1,u+.002));
          const length=stretch*size/Math.max(.001,hypot(tx-px,ty-py));
          ctx.globalAlpha=Math.min(1,a*(1+stretch*.32));
          ctx.lineWidth=size*(1.04+.17*stretch);
          ctx.beginPath();ctx.moveTo(px+dx,py);
          ctx.lineTo(px+dx+(tx-px)*length,py+(ty-py)*length);ctx.stroke();
        }
        ctx.lineCap='butt';
        glow(ctx,...last,15,'#fd2828',power*.115);
      }
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    };
  }

  // Lens reflections are soft six-sided apertures, independent of the land.
  function bokeh(picture,layer){
    // ORF reflections travel independently of the camera pan. Track
    // the cool pair on the left and the overlapping gold disks at right,
    // with a separate focus interval for each layer (in milliseconds).
    const pieces=[
      [146,85,70,100,65,0,.165,-1200,3900],[133,-100,80,12,65,0,.135,2000,7600],
      [13,15,-90,-63,68,0,.21,-1800,0],[42,175,-68,320,64,0,.206,750,4050],
      [212,445,34,437,68,0,.217,-950,5160],[122,525,174,439,65,0,.15,-330,3520],
      [297,406,319,479,65,1,.127,-300,2850],[301,243,378,195,67,1,.086,-280,3560],
      [366,91,389,101,64,1,.15,240,6100],[324,249,406,135,65,1,.089,680,4980],[311,15,225,126,64,0,.084,2950,7500],
      [331,-162,301,18,65,1,.088,3450,6900],[104,133,224,294,65,0,.063,3430,6350],
      [478,334,412,379,65,2,.099,110,2900],[510,-124,480,42,69,2,.1,400,3500],
      [585,-12,685,-140,65,2,.17,-1200,1530],[693,78,662,1,64,2,.069,-640,7000],
      [638,346,683,447,66,2,.099,-300,3560],
      [942,311,929,318,65,3,.145,1100,7000],[914,423,883,463,65,3,.21,-820,7600],
      [842,216,771,343,65,3,.125,260,4720],[839,220,981,308,65,3,.071,1140,5740],[990,210,903,425,67,3,.115,3050,7150],
      [922,522,797,498,65,3,.115,4950,7700],[1010,455,905,525,65,3,.128,4600,7500],
      [912,290,835,304,63,3,.068,4700,7500]
    ];
    const shapes=['#4cb3ff','#db3ba4','#e62623','#ffdd19'].map(col=>{
      const canvas=document.createElement('canvas');canvas.width=canvas.height=156;
      const c=canvas.getContext('2d');
      c.fillStyle=col;c.filter='blur(7px)';c.beginPath();
      for(let j=0;j<6;j++)c.lineTo(78+65*cos(j*Math.PI/3),78+65*sin(j*Math.PI/3));
      c.closePath();c.fill();
      return canvas;
    });
    // Carry the same light sprites into the ambient loop. Only their
    // transforms animate once the camera stops, with no more globe draws.
    const sprites=pieces.map(([x0,y0,x1,y1,r,col,power,enter,leave],i)=>{
      const el=layer(picture,'vienna-reflection','canvas');
      el.width=el.height=156;
      el.getContext('2d').drawImage(shapes[col],0,0);
      el.style.width=r*240/W+'%';el.style.height=r*240/H+'%';
      el.style.setProperty('--drift-x',(x1-x0)*.29/W*100+'cqw');
      el.style.setProperty('--drift-y',(y1-y0)*.27/H*100+'cqh');
      el.style.animationDuration=(3+i%6*.68)+'s';
      return (t,u)=>{
        const x=mix(x0,x1,u)+9*sin(u*5+x0),y=mix(y0,y1,u)+14*sin(u*5+y0);
        const focus=smooth(t,enter,enter+1440)*(1-smooth(t,leave,leave+1520));
        el.style.opacity=power*focus*(1.34+.15*sin(6*u+y0));
        el.style.transform='translate3d('+(x-r*1.2)/W*100+'cqw,'+(y-r*1.2)/H*100+'cqh,0)';
      };
    });
    return t=>{
      const u=.8*t/7000+.2*smooth(t,0,7040);
      for(const set of sprites)set(t,u);
    };
  }
  const viennaName={
    mt:'Vjenna',me:'Beč',rs:'Beč',ba:'Beč',hr:'Beč',si:'Dunaj',sk:'Viedeň',
    cz:'Vídeň',pl:'Wiedeń',hu:'Bécs',it:'Vienna',es:'Viena',pt:'Viena',
    ro:'Viena',md:'Viena',fr:'Vienne',lt:'Viena',lv:'Vīne',ee:'Viin',
    de:'Wien',at:'Wien',ch:'Wien',fi:'Wien',se:'Wien',no:'Wien',dk:'Wien',
    is:'Vín',nl:'Wenen',be:'Vienne'
  };
  function create({voter,mobile,host,picture,ctx,land,layer}){
    const locations=root.ESCLiverpoolV2Geography.locations;
    const id=voter.id,route=journey(id,locations);
    const canPaint=!!ctx.createRadialGradient;
    // Extend the projection above and below the TV frame on a phone.
    // Keep the 953 × 536 coordinate system for the arc and lettering.
    let pad=0;
    if(mobile&&canPaint&&ctx.canvas){
      const canvas=ctx.canvas;
      pad=Math.min(700,Math.max(120,Math.ceil((host.clientHeight/Math.max(1,picture.clientWidth)*W-H)/2)+24));
      const height=H+2*pad;
      canvas.height=Math.min(2048,Math.round(canvas.height*height/H));
      canvas.style.height=height/H*100+'%';
      canvas.style.top=-pad/H*100+'%';
      ctx.setTransform(canvas.width/W,0,0,canvas.height/height,0,pad*canvas.height/height);
    }
    const reflections=canPaint&&bokeh(picture,layer);
    const origin=layer(picture,'vienna-label'),name=layer(picture,'vienna-label');
    origin.textContent=(viennaName[id]||'Vienna').toUpperCase();
    name.textContent=voter.name.toUpperCase();
    const codes=Object.keys(locations).sort();
    if(canPaint)ctx.font='560 40px LisbonMontserrat, Montserrat, Arial';
    const length=el=>ctx.measureText?.(el.textContent).width||el.textContent.length*28;
    const originWidth=length(origin),countryWidth=length(name);
    const paint=canPaint&&scenery(ctx,codes.indexOf('at')+1,codes.indexOf(id)+1,pad);
    const lights=canPaint&&bridge(ctx,route,id);
    const titleTrack=[[0,1],[200,.94],[440,.83],[680,.71],[920,.59],[1160,.50],
      [1400,.44],[1640,.405],[2240,.32],[2920,.27],[3500,.23]];
    const arrivalTrack=[[0,.42],[1600,.42],[2220,.36],[2920,.325],[3800,.34],
      [4720,.392],[5400,.43],[5960,.444]];
    // WIEN grows as it passes the camera. FINLAND starts just above the
    // limb, then moves farther right of Helsinki on the final approach.
    // Time, WIEN scale, FINLAND scale, horizontal and vertical gaps.
    const finnishLabels=[
      [0,.64,.29,18,13],[920,.615,.29,18,13],[1720,.615,.282,19,14],
      [2120,.625,.28,21,15],[2520,.645,.28,23,20],[2920,.69,.285,26,21],
      [3320,.79,.30,28,26],[3720,.91,.32,33,30],[4120,.91,.35,39,36],
      [4520,.91,.40,48,42],[4920,.91,.465,59,45],[5320,.91,.525,71,43],
      [5720,.91,.54,81,40],[6120,.91,.535,84,38]
    ];
    const drawLabel=(el,size,x,y,scale,right,alpha,avoid)=>{
      const margin=mobile?143:18;
      scale=Math.min(mobile?Math.max(.70,scale):scale,(W-margin*2)/size);
      const w=scale*size;
      const start=Math.max(margin,Math.min(W-margin-w,right?x:x-w));
      // When a long name must slide inwards, raise it above the
      // marker, then crossfade the departure if the texts would meet.
      const end=start+w;
      const overflow=right?x-start:end-x;
      y-=smooth(overflow,0,42)*scale*41;
      if(avoid){
        const yGap=Math.abs(avoid.y-y)-17*(scale+avoid.scale);
        const xGap=Math.max(start-avoid.end,avoid.start-end);
        alpha*=1-avoid.alpha*(1-smooth(Math.max(xGap,yGap),0,15));
      }
      el.style.transform='translate3d('+start/W*100+'cqw,'+y/H*100+'cqh,0) translateY(-50%) scale('+scale+')';
      // A destination beyond the edge must enter with its capital,
      // including on the cropped mobile map. Avoid a detached edge title.
      const spill=Math.max(margin-x,x-W+margin,0);
      alpha=clamp(alpha)*(1-smooth(spill,0,65));
      el.style.opacity=alpha;
      return {start,end,y,scale,alpha};
    };
    return (t,atCut)=>{
      const c=route.camera(t),A=c.project(route.a),B=c.project(route.b);
      if(canPaint){
        prepare(land());
        paint(c,t);
        lights(t,A,B);
        reflections(t);
      }
      // Even a late frame at 3.4× must cover the caller change fully.
      if(mobile)host.style.opacity=atCut?1:1-smooth(t,6320,6720);
      if(id==='fi'){
        const [wien,finlandScale,gap,lift]=sample(finnishLabels,t);
        const show=smooth(t,1120,1630)*(1-smooth(t,6520,6920));
        const label=drawLabel(name,countryWidth,B[0]+gap,B[1]-lift,finlandScale,true,B[3]*show);
        drawLabel(origin,originWidth,A[0]-20*wien,A[1]-42*wien,wien,false,
          A[3]*(1-smooth(t,3120,3600)),label);
        return;
      }
      const push=smooth(t,3000,5960);
      const s=1.16*sample(titleTrack,t)[0]*(route.north?1+.8*smooth(t,1650,3140):1);
      const show=route.close?smooth(t,2800,3200):smooth(t,1180,1650);
      const clear=1-smooth(t,6710,7020);
      const left=route.toLeft;
      const gap=mix(route.north?25:17,left?41:route.north?68:35,push);
      const adjusted=1.24+clamp((countryWidth-330)/350)*.1;
      const label=drawLabel(name,countryWidth,B[0]+(left?-gap:gap),B[1]-mix(route.north?27:7,route.north?42:16,push)-8*(1-clear),
        sample(arrivalTrack,t)[0]*adjusted,!left,B[3]*show*clear);
      const departure=1-smooth(t,route.close?2300:route.north?3860:2860,route.close?2720:route.north?4420:3500);
      drawLabel(origin,originWidth,A[0]+(route.fromRight?1:-1)*25*s,A[1]-(route.north?42:2)*s,s,
        route.fromRight,A[3]*departure,label);
    };
  }
  // For scenes entered without a flight, keep the same projection and
  // moving lens reflections, without drawing either city or its route.
  function studio({picture,ctx,land,layer}){
    if(!ctx.createRadialGradient)return;
    prepare(land);
    scenery(ctx,-1,-1)(lens([16.36,48.2],480,320,400,215,1820,1.29,0),7760);
    bokeh(picture,layer)(7760);
  }
  root.ESCViennaGlobe=Object.freeze({create,prepare,journey,studio});
})(typeof window==='undefined'?globalThis:window);
