/* Wipes and map links between classic jury calls. One observer per shot,
   including its covered cut, so scrubbing, rate changes and pause stay atomic. */
(function (root) {
  'use strict';

  const clamp = u => Math.min(1, Math.max(0, u));
  const mix = (a, b, u) => a + (b-a)*u;
  function ease(t, start, end) {
    const u = clamp((t-start)/(end-start));
    return u*u*(3-2*u);
  }
  function track(t, keys) {
    for (let i=2; i<keys.length; i+=2) {
      if (t <= keys[i]) return mix(keys[i-1], keys[i+1], clamp((t-keys[i-2])/(keys[i]-keys[i-2])));
    }
    return keys[keys.length-1];
  }
  function layer(parent, name, tag='div') {
    const node = document.createElement(tag);
    node.className = name;
    parent.append(node);
    return node;
  }
  function plate(host) {
    const node = layer(host, 'classic-link-art', 'canvas');
    const density = Math.min(2, root.devicePixelRatio || 1);
    const width = host.clientWidth || 1280, height = host.clientHeight || 720;
    node.width = Math.min(2560, Math.round(width*density));
    node.height = Math.min(1600, Math.round(height*density));
    const ctx = node.getContext('2d');
    ctx.setTransform(node.width/1280, 0, 0, node.height/720, 0, 0);
    return ctx;
  }
  function gradient(g, colours) {
    colours.forEach((colour, i) => g.addColorStop(i/(colours.length-1), colour));
    return g;
  }

  // Moscow. The tips of the interleaved satin strips arrive on different
  // frames. Their common fold stays fixed just past the 3/4-width line.
  function moscow(host) {
    const ctx = plate(host);
    function wing(x, y, h, bend, colours, alpha=1) {
      const j = 980, d = (x-j)/3;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = gradient(ctx.createLinearGradient(x,y,j,360),colours);
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.bezierCurveTo(x-d,y-h*.41-bend,j+d,360-h-bend,j,360-h*.42);
      ctx.bezierCurveTo(j-d,360+h*.23,j-d*.25,360+h*.54,j,360+h*.35);
      ctx.bezierCurveTo(j+d,360+h*.63-bend,x-d,y+h*.08-bend,x,y);
      ctx.fill();
    }
    return t => {
      ctx.clearRect(0,0,1280,720);
      const out = t-800;
      const spread = ease(t,0,780)*(1-ease(t,800,1600));
      // The first blue tip passes the centre at f9. The amber tail is
      // still on the right at f39. The front and rear of a ribbon have
      // different velocities, allowing it to spread, then fold away.
      ctx.save();
      ctx.globalAlpha = ease(t,600,752)*(1-ease(t,800,918));
      ctx.fillStyle = gradient(ctx.createLinearGradient(0,0,1280,720),['#ffad34','#ef0056','#b900cd','#672edf']);
      ctx.fillRect(0,0,1280,720);

      function strip(start, end, speed, leadingY, trailingY, depth, bow, palette, opacity) {
        if (t<=start || t>=end) return;
        const right=Math.min(1980,(t-start)*speed);
        const left=Math.max(-640,1280-(end-t)*speed);
        const w=right-left;
        const u=clamp((t-start)/(end-start));
        const y1=mix(leadingY[0],leadingY[1],u);
        const y0=mix(trailingY[0],trailingY[1],u);
        const wave=bow*Math.sin(Math.PI*(u-.5));
        const yA=mix(y0,y1,.33)+wave;
        const yB=mix(y0,y1,.67)-wave;
        const colour=gradient(ctx.createLinearGradient(left,y0-depth*.25,right,y1+depth*.25),palette);
        ctx.beginPath();
        ctx.moveTo(left,y0);
        ctx.bezierCurveTo(left+w*.28,yA-depth*.7,left+w*.72,yB-depth*.54,right,y1);
        ctx.bezierCurveTo(left+w*.72,yB+depth*.25,left+w*.28,yA+depth*.43,left,y0);
        ctx.fillStyle=colour;ctx.globalAlpha=opacity;ctx.fill();
      }
      strip(0,1070,3.05,[264,1000],[298,320],320,220,['#af2ef7','#bd6afa','#5489fe','#14adfd'],1);
      strip(168,1320,4.25,[340,-238],[472,700],320,-101,['#fd6afd','#cc0ce0','#8401c2','#4f0ca4'],.93);
      strip(254,1460,5.75,[586,980],[632,490],385,-138,['#ffcd18','#ff4e0b','#ef005c','#8d0081'],.98);
      strip(430,1600,3.57,[143,60],[107,407],377,116,['#ffdc2e','#ff6c11','#d90050','#ea025a'],.97);
      strip(86,1150,2.79,[285,443],[468,390],188,-64,['#ed14ff','#e994ff','#d032ee','#8b1aeb'],.64);
      strip(12,950,2.72,[254,890],[373,278],63,234,['#d8d6ff','#ffe4ff','#d6f7ff','#fff6'],.49);
      // A half-turn around the folded right edge, visible at the apex.
      const reach=track(t,[400,-460,820,-480,1040,38,1190,776,1300,980]);
      if (t>400 && t<1300) {
        const fold=ease(t,400,683)*(1-ease(t,1150,1300));
        wing(reach,205+127*Math.cos(t*.006),425*spread,137*spread,['#ffc63e','#f50564','#cd0079'],.75*fold);
        wing(reach,525,378*spread,34*spread,['#f530fa','#9d31ef','#fc22a1'],.62*fold);
      }
      if (t>660 && t<1400) {
        wing(1630,285+out*.43,355*spread,-12,['#6908d8','#e400a7','#f49667'],.87*ease(t,660,795)*(1-ease(t,1210,1400)));
      }
      strip(120,1320,3.22,[298,77],[414,374],109,-56,['#ec02ff','#fa5afb','#ffcae8','#fff6'],.38);
      strip(342,1600,3.2,[407,126],[122,358],126,-103,['#ffffcb','#ffdf65','#ffab87','#ffd36c'],.54);
      ctx.restore();
    };
  }

  function lens(host, name, overscan=1) {
    const {style} = layer(host,'lens '+name);
    if (overscan>1) Object.assign(style,{width:'200%',height:'200%',left:'-50%',top:'-50%'});
    return (opacity,x=.5,y=.5,scale=1) => {
      style.opacity=clamp(opacity);
      style.transform='translate3d('+((x-.5)*100/overscan)+'%,'+((y-.5)*100/overscan)+'%,0) scale('+scale+')';
    };
  }
  function oslo(host) {
    const field=lens(host,'oslo-field'), reflection=lens(host,'oslo-ghost');
    const lamp=lens(host,'oslo-bloom',2), glint=lens(host,'oslo-glint');
    return t => {
      const x=1.043-t/735, y=1-x;
      const covered = ease(t,60,198)*(1-ease(t,528,630));
      field(covered);
      reflection(ease(t,90,190)*(1-ease(t,524,682)),.014+.975*y,.014+.975*x);
      lamp(track(t,[0,0,80,.27,155,.64,200,1,520,1,580,.49,695,0]),x,y,
        track(t,[0,.18,152,.92,228,1.19,449,1.28,560,1,691,.3]));
      glint(ease(t,0,46)*(1-ease(t,734,800)),x,y,1+covered*1.15);
    };
  }
  function stockholm(host) {
    const air=lens(host,'stockholm-air'), bloom=lens(host,'stockholm-bloom',2);
    const pearl=lens(host,'stockholm-white'), disc=lens(host,'stockholm-disc');
    const dust=plate(host);
    // The bokeh is painted once. Its plate rises under the optical flash.
    if (dust.createRadialGradient) {
      for (let i=0;i<116;i++) {
        const x=(i*i*151+i*3)%1297, y=(i*i*59+i*107)%846, r=5+i*31%35;
        dust.fillStyle=gradient(dust.createRadialGradient(x,y,0,x,y,r),
          ['#ffedff77','#f4c8fe54','#b1deff00']);
        dust.fillRect(x-r,y-r,2*r,2*r);
      }
    }
    const spark=host.children[host.children.length-1];
    return t => {
      const tail=1-ease(t,540,1050);
      air(ease(t,0,266)*tail);
      pearl(track(t,[0,0,268,0,322,.72,370,.79,485,.23,560,0]));
      bloom(track(t,[0,0,209,0,292,.6,331,1,390,.79,489,0]),.75,1.61-t*.0032,
        track(t,[0,.34,220,.58,327,1.44,411,1.04,552,.59]));
      disc(track(t,[0,0,64,.36,108,.69,169,0,228,.11,280,.88,342,0,442,.6,515,.85,596,0]),
        track(t,[0,.52,138,.3,205,.98,306,.83,417,.5,582,.26]),
        track(t,[0,.52,127,1.02,208,.17,320,.33,420,.62,560,1.02]),.78);
      spark.style.opacity=ease(t,30,225)*tail;
      spark.style.transform='translateY('+(4-t*.015)+'%)';
    };
  }

  // A quarter-degree, equirectangular index map of the Natural Earth 1:10m
  // map subunits. Pixel value 0 is sea; 1..250 are sorted geography keys.
  // Load off the ballot clock. Neither the image nor its decoder owns a cue.
  let land;
  if (typeof root.Image==='function') {
    const img = new root.Image();
    img.onload = () => {
      const scratch=document.createElement('canvas');
      scratch.width=img.naturalWidth; scratch.height=img.naturalHeight;
      const ctx=scratch.getContext('2d');
      if (!ctx?.getImageData) return;
      ctx.drawImage(img,0,0);
      // Some browsers give individual file:// images an opaque origin.
      // The untextured globe can still carry the route in that case.
      let pixels;
      try { pixels=ctx.getImageData(0,0,scratch.width,scratch.height).data; }
      catch (error) { if(error.name==='SecurityError')return;throw error; }
      land=new Uint8Array(pixels.length/4);
      for (let i=0;i<land.length;i++) land[i]=pixels[i*4];
    };
    img.src='backgrounds/vienna-2015-land.png';
  }

  function vienna(host, {voter,mobile}) {
    host.classList.add('vienna-flight');
    const picture=layer(host,'vienna-map');
    const ctx=plate(picture);
    const locations=root.ESCLiverpoolV2Geography?.locations || {};
    const codes=Object.keys(locations).sort();
    const origin=locations.at || [16.37,48.21];
    const target=locations[voter.id] || origin;
    const dest=[origin[0]+((target[0]-origin[0]+540)%360)-180,target[1]];
    const dx=dest[0]-origin[0], dy=dest[1]-origin[1];
    const outgoing=layer(picture,'vienna-label'), incoming=layer(picture,'vienna-label');
    outgoing.textContent='Vienna';
    incoming.textContent=voter.name;
    const distance=Math.max(Math.abs(dx)/16,Math.abs(dy)/12,1);
    const at=codes.indexOf('at')+1, to=codes.indexOf(voter.id)+1;

    const sky=gradient(ctx.createLinearGradient(0,0,1280,0),
      ['#083452','#342049','#580b28','#4e080e','#484414']);
    const rim=gradient(ctx.createLinearGradient(0,0,1280,0),
      ['#4fdbff','#cb65ff','#ff143d','#ff4542','#fffd2a']);
    const body=gradient(ctx.createLinearGradient(0,175,0,720),
      ['#0000','#0005','#000d']);
    const shine=gradient(ctx.createLinearGradient(0,0,1280,0),
      ['#aeedff','#ebbbff','#ffbdc7','#ffb88e','#ffec8a']);
    function halo(x,y,r,colour) {
      if (!ctx.createRadialGradient) return;
      ctx.fillStyle=gradient(ctx.createRadialGradient(x,y,0,x,y,r),[colour,colour+'38',colour+'00']);
      ctx.fillRect(x-r,y-r,r*2,r*2);
    }
    function title(label,x,y,scale,opacity) {
      const flip = label===incoming;
      const s=Math.min(scale,(mobile?12:17)/Math.max(label.textContent.length,1));
      label.style.transformOrigin=flip?'right center':'left center';
      label.style.transform='translate3d('+(x/12.8)+'cqw, -50%,0) translateX('+
        (flip?'-100%':'0%')+') scale('+s+')';
      label.style.top=(y/7.2)+'%';
      label.style.opacity=clamp(opacity);
    }
    return t => {
      const depart=ease(t,0,1600), approach=ease(t,1460,3200);
      const travel=.42*depart+.58*approach, zoom=1-depart+approach;
      const sx=mix(43/distance,69,zoom);
      const sy=mix(25/distance,47,zoom);
      const lon=origin[0]+dx*travel, lat=origin[1]+dy*travel;
      const cx=mix(743,1020,approach), cy=mix(340,502,approach);
      const bend=1/4900;
      function project(x,y) {
        const depth=(lat-y)*sy, p=1/Math.max(.4,1-depth/680);
        const px=cx+(x-lon)*sx*p;
        return [px,cy+depth*p+(px-cx)**2*bend];
      }
      ctx.globalAlpha=1;
      ctx.fillStyle='#030105';ctx.fillRect(0,0,1280,720);
      const horizon=mix(116,295,approach);
      ctx.beginPath();
      ctx.moveTo(0, horizon+121);
      ctx.bezierCurveTo(420,horizon-16,830,horizon-40,1280,horizon+48);
      ctx.lineTo(1280,720);ctx.lineTo(0,720);ctx.closePath();
      ctx.fillStyle=sky;ctx.fill();
      ctx.fillStyle=body;ctx.fill();
      ctx.save();ctx.clip();

      // More distant points converge toward the curved horizon. Only scan
      // the visible latitudes; thin the grid for long-haul delegations.
      // Use nested samples. At every zoom boundary, the finer dots
      // have already faded to zero, leaving the coarser grid in place.
      const density=Math.max(1,18/sx);
      const step=2**Math.floor(Math.log2(density));
      const fine=1-ease(density,step,2*step);
      const aligned=n=>Math.floor(n/step)*step;
      const departing=1-ease(t,1200,1610), arriving=ease(t,1340,1780);
      const north=Math.max(0,aligned((90-lat-590/sy)*4));
      const south=Math.min(719,(90-lat+295/sy)*4);
      ctx.fillStyle=shine;
      if (land) for (let row=north;row<south;row+=step) {
        const depth=(lat-90+row/4)*sy, p=1/Math.max(.4,1-depth/680);
        const y=cy+depth*p;
        if (y>720 || y<horizon-70) continue;
        const delta=sx*p*.25, zero=(lon+180)*4;
        const east=zero+Math.min(720,(1280-cx)/delta);
        for (let col=aligned(zero-Math.min(720,cx/delta));col<east;col+=step) {
          const offset=row*1440+((col%1440+1440)%1440), code=land[offset];
          if (!code) continue;
          const x=cx+(col-zero)*delta, yy=y+(x-cx)**2*bend;
          const twinkle=((offset*32719)%511)/511;
          const light=code===at ? departing : code===to ? arriving : 0;
          const size=mix(1.35+1.7*twinkle,3.1,light)*p;
          ctx.globalAlpha=mix(.18+.67*twinkle,.93,light)*(((col|row)&step)?fine:1);
          ctx.fillRect(x,yy,size,size);
        }
      }
      ctx.restore();
      ctx.beginPath();ctx.moveTo(0,horizon+121);
      ctx.bezierCurveTo(420,horizon-16,830,horizon-40,1280,horizon+48);
      ctx.strokeStyle=rim;ctx.lineWidth=4;ctx.stroke();
      ctx.globalCompositeOperation='lighter';
      for (let i=0;i<12;i++) {
        const x=i*116;
        ctx.globalAlpha=.39;
        halo(x,horizon+(x-770)**2*bend,166,['#128cdf','#b455ff','#ff0421','#ff4011','#e9f900'][Math.floor(i*.4)]);
      }
      const head=ease(t,1100,2390);
      ctx.globalAlpha=1;
      const [fromX,fromY]=project(...origin), [toX,toY]=project(...dest);
      const height=Math.min(292,Math.hypot(toX-fromX,toY-fromY)*.66);
      const arc=u=>[mix(fromX,toX,u),mix(fromY,toY,u)-Math.sin(u*Math.PI)*height];
      ctx.globalAlpha=1-ease(t,2700,3160);
      ctx.beginPath();ctx.moveTo(fromX,fromY);
      for (let j=1;j<=64;j++) ctx.lineTo(...arc(head*j/64));
      ctx.strokeStyle='#ffd496';ctx.lineWidth=2.7;ctx.stroke();
      halo(...arc(head),38,'#ff903e');
      ctx.globalAlpha=1-ease(t,2130,2620);
      halo(fromX,fromY,78,'#ff2046');
      ctx.globalAlpha=ease(t,970,1560);
      halo(toX,toY,61,'#ff983e');
      ctx.globalAlpha=1;
      ctx.globalCompositeOperation='source-over';
      title(outgoing,fromX+38,fromY,mix(1,.42,depart),1-ease(t,1540,2120));
      title(incoming,toX-38,toY,mix(.42,.55,approach),ease(t,1230,1780)*(1-ease(t,3080,3550)));
      host.style.opacity=1-ease(t,3200,3600);
    };
  }

  const shots=Object.freeze({
    '2009': {render:moscow,cut:800,duration:1600},
    '2010': {render:oslo,cut:360,duration:800},
    '2015': {render:vienna,cut:3200,duration:3600},
    '2016': {render:stockholm,cut:320,duration:1050}
  });
  const has=theme=>Object.hasOwn(shots,theme);
  async function play(options) {
    const {theme,stage,clock,handoff}=options;
    if (!has(theme)||clock.reduced) return handoff()!==false;
    const {render,cut,duration}=shots[theme];
    const host=layer(stage,'jury-link classic-jury-link');
    host.setAttribute('aria-hidden','true');
    try {
      const paint=render(host,options);
      let switched=false, valid=true;
      return await clock.animate(host,[],{duration,commitStyles:false,onFrame(t) {
        paint(t);
        if (!switched && t>=cut) {
          switched=true;
          valid=handoff()!==false;
        }
      }}) && valid;
    } finally {
      host.remove();
    }
  }
  root.ESCClassicLinks=Object.freeze({has,play});
})(typeof window==='undefined'?globalThis:window);
