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

  // Moscow, 25 fps. Work in the 254 x 143 plate used for tracing. The
  // folded satin ribbons cross at x≈194. The left edge of each strip
  // follows its own clock, so the gap opens up under the amber tip.
  function moscow(host) {
    const ctx=plate(host);
    const X=x=>x*1280/254, Y=y=>y*720/143;
    const move=(x,y)=>ctx.moveTo(X(x),Y(y));
    const curve=(a,b,c,d,e,f)=>ctx.bezierCurveTo(X(a),Y(b),X(c),Y(d),X(e),Y(f));
    const amber=['#ffed30','#ff9e21','#ff1351','#c00065','#a30c8c'];
    const violet=['#ff8bff','#e70ada','#9847ff','#7510d1','#4807b9'];
    const blue=['#981eff','#e7a0ff','#7f68ff','#21b9ff'];
    function fill(a,b,c,d,colours,alpha=1) {
      ctx.globalAlpha=alpha;
      ctx.fillStyle=gradient(ctx.createLinearGradient(X(a),Y(b),X(c),Y(d)),colours);
      ctx.fill();
    }
    function satin(x,y,left,top,d,bow,colours,opacity) {
      const w=x-left, c=left+w*.32, e=left+w*.73;
      const p=mix(top,y,.34)+bow, q=mix(top,y,.74)-bow;
      ctx.beginPath();move(left,top);
      curve(c,p-d*.7,e,q-d*.45,x,y);
      curve(e,q+d*.52,c,p+d*.64,left,top);
      fill(left,top-d*.6,x,y+d*.2,colours,opacity);
      // The narrow highlight is an inset facet with the same tip.
      ctx.beginPath();move(left,top);
      curve(c,p-d*.69,e,q-d*.43,x,y);
      curve(e,q-d*.32,c,p+d*.58,left,top);
      fill(left,top,x,y,['#fff5','#ffffff11','#fff4'],opacity*.72);
    }
    return t=>{
      const f=t/40, k=keys=>track(f,keys);
      ctx.clearRect(0,0,1280,720);
      ctx.save();
      ctx.globalAlpha=ease(f,16,19)*(1-ease(f,20,22));
      ctx.fillStyle=gradient(ctx.createLinearGradient(0,0,1280,720),amber);
      ctx.fillRect(0,0,1280,720);

      // The lower blue tip climbs from beneath the picture at frame 6.
      const blueX=k([0,0,1,21,3,57,5,100,7,151,9,208,11,274,15,380]);
      const blueY=k([0,55,2,58,4,66,6,79,8,94,10,111,13,136,16,155]);
      const tail=k([0,-103,14,-80,19,-30,23,155,27,281]);
      if(f<27) {
        satin(blueX,blueY,tail,57,k([0,32,4,45,9,66,14,92]),-11,blue,1);
        if(f>5) satin(k([5,139,8,170,12,196,15,240,16,276]),
          k([5,160,8,106,11,77,13,71,17,60]),tail+120,224,57,21,blue,.86);
      }
      if(f>3&&f<25) {
        const x=k([3,-5,4,24,6,70,8,124,10,180,12,242,16,369]);
        satin(x,k([3,80,6,70,10,44,13,19,18,-14]),tail,96,64,-12,violet,.92);
      }
      if(f>6&&f<25) {
        const x=k([6,1,8,73,10,150,12,193,16,195,22,195,28,318]);
        const y=k([6,115,8,119,10,123,12,115,18,87,23,82]);
        const a=k([6,-112,20,-97,22,-46,25,101]);
        const foot=k([6,159,20,159,22,91,25,88]);
        ctx.beginPath();move(a,77);
        curve(a+79,71,x-39,y-14,x,y);
        curve(x-15,y+56,a+60,foot+9,a,foot);
        fill(29,81,78,162,['#ffbd22','#ff2f0e','#ee005e','#a6006a'],ease(f,6,8)*(1-ease(f,20,25)));
        if(f<20) satin(x,y,a,86,54,12,['#ef0054','#ff760a','#ffdd22'],1-ease(f,10,19));
      }

      // A second fold turns down the fixed crease. It opens into a pair
      // of independent concave wings on the right of the incoming shot.
      if(f>11&&f<29) {
        const x=k([11,-4,12,35,14,102,16,150,18,179,20,193,24,194]);
        const y=k([11,33,13,22,14,20,16,21,18,27,20,43,23,64,26,76]);
        const a=k([11,-100,20,-106,24,-31,26,23,28,118,29,178]);
        const tipY=k([11,60,23,16,26,22,29,32]);
        ctx.beginPath();move(a,tipY);
        curve(a+53,-4,x-10,-18,x,y);
        curve(x-21,y-46,a+70,tipY-6,a,tipY);
        fill(a,0,x,y+38,['#7743ff','#cc4bff','#f971ff','#eb0463'],ease(f,15,19)*(1-ease(f,27,29)));
        if(f<24) {
          ctx.beginPath();move(a,-58);
          curve(a+66,-41,x-25,y-20,x,y);
          curve(x-62,y+23,a+13,110,a,117);
          fill(26,-7,51,102,['#ffda2e','#ff7026','#eb0348','#fb14ab'],1-ease(f,17,22));
        }
      }
      if(f>12&&f<36) {
        const x=k([9,-80,16,-82,21,42,24,64,28,85,31,123,34,198,36,270]);
        const y=k([9,62,20,74,24,77,28,74,31,79,34,91,36,97]);
        satin(x,y,353,156,62,6,['#c70072','#da118c','#ef5eae','#990746'],ease(f,14,21));
        if(f>17)satin(315,31,k([17,194,29,194,35,258]),71,62,-4,amber,ease(f,17,22)*.63);
      }
      if(f>9&&f<40) {
        const x=k([9,-190,19,-147,23,-69,26,-4,28,18,30,53,32,95,34,148,36,206,38,255]);
        const y=k([9,99,20,83,26,80,30,70,34,58,38,48]);
        satin(x,y,344,-16,k([9,74,21,82,28,43,36,33]),-4,
          ['#ea014a','#9d125d','#f64c0d','#ffb324','#fff52a'],ease(f,15,22));
      }
      if(f>16&&f<39) {
        const bottom=k([16,79,20,69,22,81,24,95,27,96,30,93,37,116]);
        const j=k([16,194,29,194,33,199,37,236,39,258]);
        ctx.beginPath();move(j,57);
        curve(j+4,83,j+32,75,330,bottom-8);
        curve(j+20,bottom+9,j-4,bottom+6,j,57);
        fill(j,57,286,103,['#ff8453','#fb1ac7','#9120d7'],ease(f,16,20));
      }
      if(f>1&&f<26) {
        const x=k([1,-3,4,51,8,124,13,237,16,320]);
        const a=k([1,-145,18,-56,22,6,26,266]);
        satin(x,k([1,54,5,72,11,79,18,56,26,15]),a,86,46,31,
          ['#ec3eff','#ff2bed','#ffa8f8','#fb48d0'],.58*(1-ease(f,17,26)));
      }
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
    // Centroids of the white lamp and diameter of the core (0–800 ms).
    // The reflection is offset and much more sharply defined than the wash.
    const path=[0,.983,160,.792,200,.765,320,.602,400,.496,520,.335,560,.299,680,.153,800,.007];
    const size=[0,.12,80,.33,120,.51,160,.84,200,2.54,320,2.04,400,1.94,520,2.31,560,.82,600,.55,680,.37,800,.17];
    return t => {
      const x=track(t,path), y=1-x;
      field(track(t,[0,0,44,0,120,.14,160,.26,200,1,520,1,560,.27,640,.09,680,0]));
      reflection(track(t,[0,0,110,.04,160,.22,200,.86,520,.88,560,.34,600,.17,680,0]),
        1-x+.038,1-y-.025);
      lamp(track(t,[0,0,48,.05,122,.36,160,.6,200,1,520,1,560,.55,600,.28,680,0]),x,y,
        track(t,[0,.21,120,.44,160,.74,200,1.06,400,.98,520,1.08,560,.82,680,.18]));
      glint(ease(t,0,26)*(1-ease(t,744,800)),x,y,track(t,size));
    };
  }
  function stockholm(host) {
    const air=lens(host,'stockholm-air'), bloom=lens(host,'stockholm-bloom',2);
    const pearl=lens(host,'stockholm-white'), disc=lens(host,'stockholm-disc');
    const dust=plate(host);
    const sparkle=document.createElement('canvas');
    sparkle.width=sparkle.height=64;
    const brush=sparkle.getContext('2d');
    if(brush.createRadialGradient){
      brush.fillStyle=gradient(brush.createRadialGradient(32,32,0,32,32,32),
        ['#fff7ffdd','#e9f2ff99','#f1c7ff5c','#edb5ff20','#a2e0ff00']);
      brush.fillRect(0,0,64,64);
    }
    const flecks=Array.from({length:128},(_,i)=>({
      x:(i*i*151+i*3)%1297,y:(i*i*59+i*107)%846,
      r:3+i*31%32, drift:(i*47%53)-26, speed:34+i*43%245
    }));
    return t => {
      // At +320ms the right side is nearly white but the left still
      // shows the new hosts through deep blue. The pearl covers the
      // full frame one frame later and recedes over four frames.
      const tail=1-ease(t,630,1050);
      air(ease(t,30,320)*tail);
      pearl(track(t,[0,0,308,0,320,.10,360,.81,400,.60,440,.39,480,.21,520,0]));
      bloom(track(t,[0,0,240,0,280,.96,320,1,360,.39,440,0]),.75,
        track(t,[0,1.25,280,1.07,320,.58,360,.46,440,.17]),
        track(t,[0,.5,240,.57,280,.92,320,1.59,360,1.34,440,.92]));
      disc(track(t,[0,0,80,.42,120,.99,160,0,200,0,280,.92,320,0,400,.52,480,.79,520,.96,560,0]),
        track(t,[0,.56,120,.286,160,.21,200,1.05,280,.91,320,.84,400,.55,480,.452,520,.35,560,.24]),
        track(t,[0,.48,120,.85,160,1.13,200,.01,280,.27,320,.44,400,.5,480,.66,520,.84,560,1.09]),
        track(t,[0,.37,120,1.12,200,.39,280,1,360,.44,480,.8,520,1.07,560,.7]));
      dust.clearRect(0,0,1280,720);
      for(const f of flecks) {
        const age=t/1000, size=f.r*(.55+.87*age);
        dust.globalAlpha=tail*ease(t,0,197)*(.23+.20*Math.sin(f.x+age*7));
        dust.drawImage(sparkle,f.x+f.drift*age-size,f.y-f.speed*age-size,size*2,size*2);
      }
    };
  }

  // A quarter-degree, equirectangular index map of the Natural Earth 1:10m
  // map subunits. Pixel value 0 is sea; 1..250 are sorted geography keys.
  // Load off the ballot clock. Neither the image nor its decoder owns a cue.
  let land,loading=false;
  function prepareVienna(){
    if(loading||typeof root.Image!=='function')return;
    loading=true;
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
      const landing=document.getElementById('viennaLanding');
      if(landing.querySelector('.vienna-studio')) drawStudio(landing);
      else if(root.requestIdleCallback)root.requestIdleCallback(()=>root.ESCViennaGlobe.prepare(land));
    };
    img.src='backgrounds/vienna-2015-land.png';
  }

  // The original studio loop contains a fixed two-window surround. Where
  // those windows don't fit, use the globe camera without a name or route.
  // Draw once, then let the glass reflections drift on the compositor.
  function drawStudio(landing){
    landing.replaceChildren();
    const picture=layer(landing,'vienna-map vienna-studio'),ctx=plate(picture);
    if(!ctx.createRadialGradient)return;
    const canvas=picture.children[0];
    ctx.setTransform(canvas.width/953,0,0,canvas.height/536,0,0);
    root.ESCViennaGlobe.studio({picture,ctx,land,layer});
  }
  function syncViennaStudio(landing,needed){
    if(needed&&!landing.children.length){
      prepareVienna();
      drawStudio(landing);
    }else if(!needed&&landing.querySelector('.vienna-studio'))landing.replaceChildren();
  }

  function vienna(host,{voter,mobile}){
    prepareVienna();
    host.classList.add('vienna-flight');
    const picture=layer(host,'vienna-map'),ctx=plate(picture);
    const canvas=picture.children[0];
    ctx.setTransform(canvas.width/953,0,0,canvas.height/536,0,0);
    return root.ESCViennaGlobe.create({voter,mobile,host,picture,ctx,land:()=>land,layer});
  }

  const shots=Object.freeze({
    '2009': {render:moscow,cut:800,duration:1600},
    '2010': {render:oslo,cut:360,duration:800},
    '2015': {render:vienna,cut:6320,duration:7760,mobileDuration:6720},
    '2016': {render:stockholm,cut:320,duration:1050}
  });
  const has=theme=>Object.hasOwn(shots,theme);
  async function play(options) {
    const {theme,stage,clock,handoff}=options;
    if (!has(theme)||clock.reduced) return handoff()!==false;
    const {render,cut,mobileDuration}=shots[theme];
    const duration=options.mobile&&mobileDuration||shots[theme].duration;
    const host=layer(stage,'jury-link classic-jury-link');
    host.setAttribute('aria-hidden','true');
    try {
      const paint=render(host,options);
      let switched=false, valid=true;
      const completed=await clock.animate(host,[],{duration,commitStyles:false,onFrame(t) {
        paint(t);
        if (!switched && t>=cut) {
          switched=true;
          valid=handoff()!==false;
        }
      }});
      // Keep the voting country's horizon behind the studio. Move the
      // existing canvas only on success, never on reset or a cancelled cut.
      if(theme==='2015'&&!options.mobile&&completed&&valid&&host.isConnected&&document.documentElement.dataset.theme==='2015'){
        const landing=document.getElementById('viennaLanding');
        host.querySelectorAll('.vienna-label').forEach(label=>label.remove());
        landing.replaceChildren(host.querySelector('.vienna-map'));
        document.getElementById('viennaBackground').pause?.();
      }
      return completed&&valid;
    } finally {
      host.remove();
    }
  }
  root.ESCClassicLinks=Object.freeze({has,play,prepareVienna,syncViennaStudio});
})(typeof window==='undefined'?globalThis:window);
