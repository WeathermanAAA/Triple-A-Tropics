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
    if(id==='fi')middle=[398,427,577,222,417,204,1660];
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
      if(id==='mt'){
        const [vx,vy,xh,yh,R,d,roll]=sample(malta,t);
        return lens(start,vx,vy,xh,yh,R,d,roll*rad);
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
  function scenery(ctx,at,to){
    const edge=gradient(ctx,['#008fe4','#4388fc','#e078fd','#ff0f37','#ff3823','#ff9d1c','#ecf50c']);
    const earth=gradient(ctx,['#052039','#142047','#371539','#520814','#470e0a','#403008','#777108']);
    const lights=gradient(ctx,['#a0e7ff','#a1baff','#fdd7ff','#ffbbc4','#ffc3ab','#ffe091','#fff885']);
    const colour=['#38b8ff','#c091ff','#ff819d','#ffb165','#ffff4d'];
    const stars=colour.map(spark);
    const pools=['#187fb8','#b440a2','#f11213','#ff7e45','#eccc4a'].map(col=>{
      const s=document.createElement('canvas');s.width=s.height=48;
      glow(s.getContext('2d'),24,24,24,col,1);
      return s;
    });
    const sky=['#0796fa','#218def','#8060ce','#e446d2','#ff2662','#ff2031','#ff3912','#ff7917','#ffe10d','#fff418'];
    return (camera,t)=>{
      const {X,Y,Z,cx,cy,r,f,d}=camera;
      const zenith=cy-r;
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
      ctx.fillStyle='#020003';ctx.fillRect(0,0,W,H);
      ctx.beginPath();ctx.arc(cx,cy,r,0,2*Math.PI);
      ctx.fillStyle=earth;ctx.fill();
      ctx.save();ctx.clip();
      const shadow=ctx.createLinearGradient(0,zenith,0,H);
      shadow.addColorStop(0,'#02020b10');shadow.addColorStop(.32,'#04010d42');shadow.addColorStop(.98,'#020005ac');
      ctx.fillStyle=shadow;ctx.fillRect(0,0,W,H);
      ctx.restore();
      ctx.globalCompositeOperation='lighter';
      // A thin luminous limb over a broader column of reflected light.
      const rim=ctx.createRadialGradient(cx,cy,r-95,cx,cy,r+95);
      for(const [offset,a] of [[0,'00'],[.31,'04'],[.45,'10'],[.49,'35'],[.5,'64'],[.51,'35'],[.56,'0d'],[.75,'03'],[1,'00']])
        rim.addColorStop(offset,'#ffbeb2'+a);
      ctx.fillStyle=rim;ctx.fillRect(0,0,W,H);
      ctx.strokeStyle=edge;ctx.globalAlpha=.28;ctx.lineWidth=1.7;ctx.stroke();
      const n=Math.ceil(2*Math.PI*r/84);
      for(let i=0;i<n;i++){
        const angle=i*2*Math.PI/n,x=cx+r*sin(angle),y=cy-r*cos(angle);
        if(x< -160||x>W+160||y< -160||y>H+160)continue;
        const col=sky[Math.round(clamp(x/W)*9)];
        glow(ctx,x,y,135,col,.395);
        glow(ctx,x,y,84,col,.3);
      }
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
          if(x< -20||x>W+20||y>H+20){active=false;continue;}
          if(active)ctx.lineTo(x,y);else ctx.moveTo(x,y);
          active=true;
        }
      }
      ctx.strokeStyle=edge;ctx.globalAlpha=.13;ctx.lineWidth=2.6;ctx.stroke();
      ctx.strokeStyle=lights;ctx.globalAlpha=.44;ctx.lineWidth=.74;ctx.stroke();
      const fadeOrigin=1-smooth(t,640,2050),fadeTarget=smooth(t,1300,2220);
      for(const patch of patches||[]){
        const a=patch.centre,z=dot(a,Z);
        if(z<minZ-.078)continue;
        const k=f/(d-z),size=k*.084;
        const u=cx+k*dot(a,X),v=cy+k*dot(a,Y);
        if(u< -size||u>W+size||v< -size||v>H+size)continue;
        const spacing=k*rad*.25;
        // Fade the intermediate points instead of popping levels of
        // detail as the globe pulls away from a long-distance route.
        for(let j=3;j>=0;j--){
          const opacity=j===3?1:smooth(spacing*(1<<j),1.6,4.2);
          if(!opacity)continue;
          const points=patch.levels[j];
          const water=smooth(spacing,3.5,8);
          ctx.fillStyle=lights;
          for(let i=0;i<points.length;i+=5){
            const code=points[i+4];
            if(!code&&!water)continue;
            const a=points[i],b=points[i+1],c=points[i+2],depth=a*Z[0]+b*Z[1]+c*Z[2];
            if(depth<minZ)continue;
            const scale=f/(d-depth),x=cx+scale*(a*X[0]+b*X[1]+c*X[2]);
            if(x< -4||x>W+4)continue;
            const y=cy+scale*(a*Y[0]+b*Y[1]+c*Y[2]);
            if(y< -4||y>H+4)continue;
            const energy=points[i+3];
            if(!code){
              ctx.globalAlpha=.045*water*energy;
              ctx.fillRect(x-1,y-1,2,2);
              continue;
            }
            const strength=code===at&&code===to?Math.max(fadeOrigin,fadeTarget):code===at?fadeOrigin:code===to?fadeTarget:0;
            const band=Math.min(4,Math.floor((x+4)*5/(W+8)));
            const incidence=clamp(2.4*(d*depth-1)/(d-depth));
            if(strength>0){
              const s=Math.min(25,Math.max(1,scale*rad*.25));
              ctx.globalAlpha=.112*strength*opacity*incidence*sqrt(Math.max(0,1-b*b));
              ctx.drawImage(pools[band],x-s*1.7,y-s*1.05,s*3.4,s*2.1);
            }
            const diameter=.55+energy*.96;
            ctx.globalAlpha=opacity*(.07+.78*energy)*(.045+.955*incidence)*clamp(spacing/1.5);
            ctx.fillRect(x-diameter*.5,y-diameter*.5,diameter,diameter);
            if(energy>.929){
              const size=1.55+4.9*energy**14;
              ctx.drawImage(stars[band],x-size,y-size,2*size,2*size);
            }
          }
        }
      }
      // Let the bright light bridge carry the whites, keeping the
      // dots and the limb below clipping even on a steep pull-out.
      ctx.globalCompositeOperation='source-over';
      ctx.globalAlpha=.14;ctx.fillStyle='#030005';ctx.fillRect(0,0,W,H);
      ctx.globalAlpha=1;
    };
  }

  // Two streams spring up together. They join at the crown, brighten
  // and then retract towards their respective cities. Each stream has
  // its own perspective, tiny cores and surrounding red light.
  function bridge(ctx,route,id){
    const glowDot=spark('#ff1735');
    const crown=[[0,60],[1680,47],[2240,31],[2560,24],[2920,20],[3200,14],
      [3600,7],[4000,-3],[4880,-32],[5720,-52],[6320,-56]];
    const spray=Array.from({length:158},(_,i)=>({
      phase:(i*.61803398875)%1,drift:sin(i*23.82),speed:.00034+.00025*(i%7)/6,
      width:.4+1.6*Math.abs(cos(i*46.71))**5
    }));
    return (t,A,B)=>{
      ctx.globalCompositeOperation='lighter';
      const rise=smooth(t,1060,2560),release=smooth(t,5810,6990);
      const alpha=smooth(t,750,1370)*(1-smooth(t,6460,6910));
      const push=smooth(t,2970,5890);
      const apexX=mix(A[0],B[0],id==='mt'?.45:route.north&&!route.wide?.83:.5);
      const crest=Math.min(A[1],B[1])-132-Math.abs(B[0]-A[0])*.31;
      // As the far city passes behind the horizon let its jet disappear
      // into the sky, without leaving a disconnected end above the map.
      const apexY=id==='mt'?sample(crown,t)[0]:mix(-80,Math.max(25,crest),A[3]*B[3]);
      for(let side=0;side<2;side++){
        const [x,y,visible,visibility]=side?B:A;
        if(!visible)continue;
        const light=visibility*(side?smooth(t,1080,1750)*(1-smooth(t,6050,7000)):1-smooth(t,1880,3450));
        glow(ctx,x,y,side?91:86,'#ff3717',light*.47);
        glow(ctx,x,y,side?15:26,'#ff4e23',light*.5);
        if(side)glow(ctx,x,y,6,'#fff6cf',light*.78);
        if(alpha<=0||route.close)continue;
        const width=apexX-x,depth=y-apexY;
        const weight=clamp((y-100)/335);
        const point=u=>{
          const a=u*Math.PI*.5;
          const s=sin(a);
          // The foreground stream fans towards the crown as it rises,
          // while the distant beam stays almost vertical.
          const lean=route.north&&!route.wide&&!side?.55:0;
          return [x+width*(1-cos(a)+lean*s*(1-u)),y-depth*s];
        };
        const reach=rise*(1-release);
        const last=point(reach);
        ctx.beginPath();ctx.moveTo(x,y);
        for(let i=1;i<=48;i++)ctx.lineTo(...point(reach*i/48));
        ctx.strokeStyle='#ff473e';
        for(const w of [7,2.9,.78]){
          ctx.lineWidth=w;ctx.globalAlpha=alpha*visibility*(w>5?.023:w>1?.055:.21);ctx.stroke();
        }
        const power=alpha*visibility*(.55+.45*smooth(t,2000,3670));
        for(const p of spray){
          const u=(p.phase+t*p.speed)%1;
          if(u>reach)continue;
          const [px,py]=point(u);
          const size=p.width*(.59+weight*(1-u)*(2.34+push*1.03));
          const radius=2.76*size;
          ctx.globalAlpha=power*(.15+.62*(1-u))*smooth(reach-u,0,.09);
          const dx=p.drift*size*.62;
          ctx.drawImage(glowDot,px-radius+dx,py-radius,2*radius,2*radius);
          ctx.fillStyle='#fff8e5';
          ctx.beginPath();ctx.arc(px+dx,py,size*.51,0,2*Math.PI);ctx.fill();
        }
        glow(ctx,...last,15,'#fd2828',power*.115);
      }
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    };
  }

  // Lens reflections are soft six-sided apertures, independent of the land.
  function bokeh(picture,layer){
    const pieces=[
      [42,16,123,-55,77,0,.17],[96,114,65,94,69,0,.17],[-6,200,27,265,65,0,.13],
      [181,483,87,426,68,0,.2],[293,452,203,509,65,1,.13],
      [282,16,380,106,66,1,.09],[385,128,314,-77,63,1,.13],
      [581,-56,426,52,59,2,.105],[670,-3,735,124,69,2,.076],
      [710,412,574,391,68,2,.12],[828,349,987,467,68,3,.118],
      [907,165,870,442,64,3,.175],[945,343,991,202,62,3,.15],
      [857,506,917,363,69,3,.165],[328,517,284,250,66,1,.069],[92,-72,224,122,67,0,.12]
    ];
    const shapes=['#54aeff','#d64aaa','#eb301d','#ffeb19'].map(col=>{
      const canvas=document.createElement('canvas');canvas.width=canvas.height=156;
      const c=canvas.getContext('2d');
      c.fillStyle=col;c.filter='blur(5px)';c.beginPath();
      for(let j=0;j<6;j++)c.lineTo(78+65*cos(j*Math.PI/3),78+65*sin(j*Math.PI/3));
      c.closePath();c.fill();
      return canvas;
    });
    // Carry the same light sprites into the ambient loop. Only their
    // transforms animate once the camera stops, with no more globe draws.
    const sprites=pieces.map(([x0,y0,x1,y1,r,col,power],i)=>{
      const el=layer(picture,'vienna-reflection','canvas');
      el.width=el.height=156;
      el.getContext('2d').drawImage(shapes[col],0,0);
      el.style.width=r*240/W+'%';el.style.height=r*240/H+'%';
      el.style.setProperty('--drift-x',(x1-x0)*.29/W*100+'cqw');
      el.style.setProperty('--drift-y',(y1-y0)*.27/H*100+'cqh');
      el.style.animationDuration=(3+i%6*.68)+'s';
      return u=>{
        const x=mix(x0,x1,u),y=mix(y0,y1,u)+26*sin(u*5+x0);
        el.style.opacity=power*(1.18+.3*sin(6*u+y0))*(col===3?1.38:1);
        el.style.transform='translate3d('+(x-r*1.2)/W*100+'cqw,'+(y-r*1.2)/H*100+'cqh,0)';
      };
    });
    return t=>{
      const u=.19*t/7000+.67*smooth(t,0,7040);
      for(const set of sprites)set(u);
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
    const reflections=canPaint&&bokeh(picture,layer);
    const origin=layer(picture,'vienna-label'),name=layer(picture,'vienna-label');
    origin.textContent=(viennaName[id]||'Vienna').toUpperCase();
    name.textContent=voter.name.toUpperCase();
    const codes=Object.keys(locations).sort();
    if(canPaint)ctx.font='560 40px LisbonMontserrat, Montserrat, Arial';
    const length=el=>ctx.measureText?.(el.textContent).width||el.textContent.length*28;
    const originWidth=length(origin),countryWidth=length(name);
    const paint=canPaint&&scenery(ctx,codes.indexOf('at')+1,codes.indexOf(id)+1);
    const lights=canPaint&&bridge(ctx,route,id);
    const titleTrack=[[0,1],[200,.94],[440,.83],[680,.71],[920,.59],[1160,.50],
      [1400,.44],[1640,.405],[2240,.32],[2920,.27],[3500,.23]];
    const arrivalTrack=[[0,.42],[1600,.42],[2220,.36],[2920,.325],[3800,.34],
      [4720,.392],[5400,.43],[5960,.444]];
    const drawLabel=(el,size,x,y,scale,right,alpha)=>{
      const margin=mobile?94:18;
      scale=Math.min(mobile?Math.max(.47,scale):scale,(W-margin*2)/size);
      const w=scale*size;
      const start=Math.max(margin,Math.min(W-margin-w,right?x:x-w));
      el.style.transform='translate3d('+start/W*100+'cqw,'+y/H*100+'cqh,0) translateY(-50%) scale('+scale+')';
      el.style.opacity=clamp(alpha);
    };
    return t=>{
      const c=route.camera(t),A=c.project(route.a),B=c.project(route.b);
      if(canPaint){
        prepare(land());
        paint(c,t);
        lights(t,A,B);
        reflections(t);
      }
      const push=smooth(t,3000,5960);
      const s=1.16*sample(titleTrack,t)[0]*(route.north?1+.8*smooth(t,1650,3140):1);
      const show=route.close?smooth(t,2800,3200):smooth(t,1180,1650);
      const clear=1-smooth(t,6790,7010);
      const left=route.toLeft;
      const gap=mix(17,left?41:route.north?68:38,push);
      const overlap=(1-smooth(Math.abs(A[1]-B[1]),24,65))*(1-smooth(Math.abs(A[0]-B[0]),86,206));
      const departure=1-smooth(t,route.close?2300:route.north?3860:2860,route.close?2720:route.north?4420:3500);
      drawLabel(origin,originWidth,A[0]+(route.fromRight?1:-1)*25*s,A[1]-(route.north?42:2)*s,s,
        route.fromRight,A[3]*departure*(1-overlap*show));
      const adjusted=1.22+clamp((countryWidth-330)/350)*.1;
      drawLabel(name,countryWidth,B[0]+(left?-gap:gap),B[1]-mix(route.north?19:6,route.north?42:18,push)-8*(1-clear),
        sample(arrivalTrack,t)[0]*adjusted,!left,B[3]*show*clear);
      if(mobile)host.style.opacity=1-smooth(t,6320,6720);
    };
  }
  root.ESCViennaGlobe=Object.freeze({create,prepare,journey});
})(typeof window==='undefined'?globalThis:window);
