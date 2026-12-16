(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.ESCBaselV2Art=factory();
})(typeof globalThis==='undefined'?this:globalThis,function(){
  'use strict';

  // E. Rietveld · cxT1s-s1yE4 · 1920 × 1080, 30000/1001. The reference
  // field is a square grid. Each heart changes size about its own centre.
  const frame=1001/30,fields=new WeakMap();
  const clamp=x=>Math.min(1,Math.max(0,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
  const width=1920,height=1080,pitch=92.5;
  const slots=[];
  for(let j=-1;j<14;j++)for(let i=-1;i<22;i++){
    const x=38+i*pitch,y=-15+j*pitch;
    slots.push({x,y,i,j,r:Math.hypot(x-960,y-540)/pitch,
      phase:Math.sin(i*.51+j*.28)*1.1+j*.45-i*.6});
  }
  const silhouette=typeof Path2D==='function'?
    new Path2D('M45 21C31 0 0 13 0 46C0 84 39 89 46 105C51 87 100 66 100 30C100 11 90 0 78 0C62 0 51 12 45 21Z'):null;

  function add(parent,name,tag='div'){
    const node=document.createElement(tag);
    node.className='bv2-'+name;
    parent.append(node);return node;
  }
  // Rasterize the exact five cubics once per ink at three useful
  // scales. Drawing a tinted stamp avoids hundreds of path fills and
  // context transforms per refresh, especially while two waves overlap.
  const inks=new Map();
  function stamp(colour,size){
    let set=inks.get(colour);
    if(!set){
      if(inks.size>=12)inks.delete(inks.keys().next().value);
      inks.set(colour,set={});
    }
    const edge=size<=20?20:size<=72?80:200;
    if(!set[edge]){
      const canvas=document.createElement('canvas');
      canvas.width=edge;canvas.height=edge*1.05;
      const ctx=canvas.getContext('2d');
      ctx.setTransform(edge/100,0,0,edge/100,0,0);
      ctx.fillStyle=colour;ctx.fill(silhouette);
      set[edge]=canvas;
    }
    return set[edge];
  }
  // A ballot never needs more than two full-size surfaces in front
  // of the pulse. Reuse their backing stores between shots. Check them
  // out separately so cancelled cues can never draw into the new shot.
  function grid(parent,name,state){
    const canvas=state?.spare.pop()||document.createElement('canvas');
    canvas.className='bv2-'+name;
    canvas.style.opacity='';
    parent.append(canvas);
    const ctx=canvas.getContext?.('2d'),raster=state?.sheet.canvas;
    let scale=1,alpha=1,ox=0,oy=0;
    if(ctx)ctx.globalAlpha=1;
    function resize(){
      // All shutters occupy the same stage as the pulse. Reuse its
      // dimensions instead of forcing layout as each layer is mounted.
      const w=raster?raster.width:canvas.clientWidth||width;
      const h=raster?raster.height:canvas.clientHeight||height;
      const dpr=raster?1:Math.min(window.devicePixelRatio||1,width/w,2160/h);
      const cw=Math.round(w*dpr),ch=Math.round(h*dpr);
      if(canvas.width!==cw||canvas.height!==ch){
        canvas.width=cw;canvas.height=ch;alpha=1;
      }
      scale=Math.max(cw/width,ch/height);
      ox=cw/2-960*scale;oy=ch/2-540*scale;
    }
    resize();
    const start=()=>ctx?.clearRect(0,0,canvas.width,canvas.height);
    function dot(slot,size,colour,opacity=1){
      if(!silhouette||!ctx||size<1||opacity<=0)return;
      const w=scale*size,h=w*1.05,x=ox+slot.x*scale-w/2,y=oy+slot.y*scale-h/2;
      if(x+w<=0||x>=canvas.width||y+h<=0||y>=canvas.height)return;
      if(alpha!==opacity)ctx.globalAlpha=alpha=opacity;
      ctx.drawImage(stamp(colour,w),x,y,w,h);
    }
    function release(){
      canvas.remove();
      if(state&&state.spare.length<2)state.spare.push(canvas);
    }
    start();
    return {canvas,start,dot,resize,release};
  }

  // Rietveld, 25 V2, frames 1428–1628. Measure the width of the dark
  // hearts every eight frames in the compact shot, on an 11 × 6 lattice.
  // One digit per control point, 2.25 source pixels per step. Interpolate
  // behind the type and cross-fade the last four samples into the beginning.
  const pulseKeys=[
    'opifekb8gec qpigggddjjc ruligecdikg rphhgcabddd nh6ei768b9a lg7bddaaecc',
    'jkgfed88fea kmhgea8ahjc qungc98agkj qsjd8668aae ml6a3456518 mj9bdcb985c',
    'acdfb357cfa 9eefb436dhc lrngb768chl qumea7678ah jo789866519 kmcbccca85c',
    '2aaf92459e9 2adfb4337dc fmnhc9778dl qvnfdb978bi jq7abda663b jpcb8adaecc',
    '2b6ea4659e7 1adgc5336ac elnhd97669j rwogdba75ah kracace626c koca25baeg8',
    '1a58dad9af9 29ceeb976ac hnmhdb9758h swpgca9627g oocd78b405b mmb801889d3',
    '0862hgiedie 29bagffb8cd lnlgecb857f stngb87527f nhcd6472049 lhc604a8650',
    '3783jklgeli 5889hiiebff llifeeda56c nllfb98626e g8cc6482047 hcd508g9430',
    '567akmlgemj 467aijjgcfg iigeffec74a dfiecaa8978 8gdc9592445 fdf609id330',
    '557flljfemk 347diiigdef ffffgfeda34 9bhfeba9ce3 akedd692652 hdh518he230',
    '558gjigeekl 337dggggcce ddeefedcb32 9bhfeb98bi3 bkede761572 kei427fa142',
    '459effddegk 338ccdeea8d cbddccba821 9cgec9778h3 7dffd611283 oga547a5056',
    '46addb9cedi 338b99ac97c aacca987411 9bgeb754255 ccdhc410187 oi7b9762179',
    '34acb85bede 338a867aa88 97bb9777425 66deb744238 b7dje410069 mfbfd960178',
    '327bb75eedb 5058866acb8 948a97678a9 64adc74424b b6cig610039 jcchic92044',
    '526ab74kfeb 7038865cgfa 8369a98aeie 738deb766be a79ilf51038 badlnhd5011',
    '9359c9hnghc 7128demjidc 816bgijijkg 738gmlhcbef 768kwpe4138 85cosqh9101',
    'c57kkjlxkkf 815jlkjojce 618hmmlkkgf 408lpnkfdef 319twpn7128 929mxwkb201',
    'e7ppllkswnh 97pljiintki 5fomlkklpfi 05onmlliece 02mponoi214 40asxxpc922',
    'hqnjgglorui fljgefjmqsl dnggghjmpok 5ddggijknhd 2gfhgkkik45 26ioquqkc64',
    'qpie9dihjlj qhecadhhjlj pjbcdfgijli la7cgggilld eaadihegrd8 ag7jlnkjgc8',
    'olgdaga7fcb ojfeegechga omgghgeeggb kgchkfbdgfc ib8grc6bjfb gd4ehfcdigc',
  ].map(key=>Array.from(key.replaceAll(' ',''),digit=>parseInt(digit,36)*2.25));
  function pulseSamples(i,j){
    const x=clamp(i/20)*10,y=clamp((j-1)/10)*5;
    const left=Math.min(9,Math.floor(x)),top=Math.min(4,Math.floor(y));
    const s=x-left,t=y-top,n=top*11+left;
    return pulseKeys.map(k=>(1-t)*(k[n]*(1-s)+k[n+1]*s)+t*(k[n+11]*(1-s)+k[n+12]*s));
  }
  // A continuous derivative through the loop keeps the smallest hearts
  // from blinking as a crest passes them, including on a 120 Hz screen.
  function pulseSize(samples,frameNumber){
    const n=samples.length,time=frameNumber/8,i=Math.floor(time),t=time-i,k=i%n;
    const a=samples[(k+n-1)%n],b=samples[k],c=samples[(k+1)%n],d=samples[(k+2)%n];
    return Math.max(0,b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a))));
  }
  for(const p of slots)p.pulse=pulseSamples(p.i,p.j);
  function ripples(sheet,time,colour,mix){
    sheet.start();
    if(!silhouette)return;
    const phase=time/frame;
    for(const p of slots){
      const size=pulseSize(p.pulse,phase);
      if(mix<1)sheet.dot(p,size,'#1b1923',1-mix);
      if(mix>0)sheet.dot(p,size*.91,colour,mix);
    }
  }

  // Idle movement is deliberately separate from the ballot clock. The
  // two wipes below instead use the pausable, rate-adjusted reveal time.
  function sync(stage,voter,flagURL,colours,reduced){
    let state=fields.get(stage);
    if(!state){
      const art=document.getElementById('bv2Art');
      const blue=add(add(art,'wash'),'blue');
      const sheet=grid(art,'pulse');
      state={art,sheet,blue,timer:null,spare:[]};fields.set(stage,state);
      state.draw=now=>{
        state.timer=null;
        if(fields.get(stage)!==state)return;
        const view=stage.dataset.bv2View;
        if(!document.hidden&&!state.coveredBy){
          // Ease the contrast out of the compact field as the jury
          // lights come up. Avoid flipping every dark heart to lilac.
          const dim=view==='intro'||view==='compact';
          if(state.dim===undefined||state.reduced){
            state.dim=dim;state.change=now-850;state.mix=dim?0:1;
          }
          if(state.dim!==dim){
            state.change=now;state.dim=dim;state.from=state.mix;
          }
          const fade=smooth((now-state.change)/850);
          const mix=state.mix=(state.from??state.mix)*(1-fade)+(dim?0:1)*fade;
          const colour=view==='overview'?'#eda1ff25':'#dc8df811';
          ripples(sheet,state.reduced?0:Math.max(0,now-(state.origin||0)),colour,mix);
        }
        if(!state.reduced&&typeof requestAnimationFrame==='function')
          state.timer=requestAnimationFrame(state.draw);
      };
      if(typeof ResizeObserver==='function'){
        state.observer=new ResizeObserver(()=>{
          sheet.resize();if(state.timer===null)state.draw(0);
        });
        state.observer.observe(art);
      }
    }
    Object.assign(state,{voter,flagURL,colours,reduced});
    if(reduced&&state.timer!==null){
      cancelAnimationFrame(state.timer);state.timer=null;
    }
    if(state.timer===null)state.draw(performance.now());
  }
  function clear(stage){
    const state=fields.get(stage);
    if(!state)return;
    fields.delete(stage);
    if(state.timer!==null)cancelAnimationFrame(state.timer);
    state.observer?.disconnect?.();
    state.art.replaceChildren();
    state.curtain?.remove();
  }

  function themeColour(colours){
    // Switzerland at f1342 is a scarlet field, with white type against
    // charcoal. Keep the hue of the field when the flag is pale. Prefer a
    // deeper national stripe over muddying a yellow by cutting green.
    const inks=(colours||[]).filter(c=>/^#[\da-f]{6}$/i.test(c))
      .map(c=>c.slice(1).match(/../g).map(hex=>parseInt(hex,16)))
      .filter(rgb=>Math.max(...rgb)-Math.min(...rgb)>36);
    const luma=([r,g,b])=>.213*r+.715*g+.072*b;
    const ink=inks.find(rgb=>luma(rgb)<172)||inks[0]||[119,52,233];
    const gain=Math.min(.84,185/Math.max(...ink),125/luma(ink));
    return 'rgb('+ink.map((v,i)=>Math.round(gain*v+[0,7,4][i])).join(',')+')';
  }

  function country(sheet,f,colour){
    sheet.start();
    // The warm wave reaches the edges long after it is opaque through
    // the middle. Keep the national ink and the smaller motifs separate.
    if(f<1284){
      const radius=(f-1239)*.393;
      for(const p of slots){
        const d=radius-p.r;
        if(d>0)sheet.dot(p,173*smooth(d/3.2),colour,smooth(d/4.2));
      }
    }
    if(f<1264)return;
    const age=f-1264;
    for(const p of slots){
      const t=age-p.r*.86;
      const rise=smooth(t/11);
      if(!rise)continue;
      const drift=p.i*.51+p.j*.29-age*.075;
      const phase=Math.sin(drift)+.82*Math.sin(p.phase+age*.039);
      const size=rise*(16+24*smooth(t/94)+12*phase+9*Math.cos(2*drift-p.j));
      const rim=clamp(.32+.92*Math.sin(p.phase*.4+drift-age*.042))*smooth(t/34);
      // Antialiased edges used to blink as the second, white stamp
      // switched on. Bring its opacity up with the width of the rim.
      if(rim>0)sheet.dot(p,size,'#ffe8ef',.78*smooth(rim/.56));
      sheet.dot(p,size*(1-.34*rim),'#1b191f');
    }
  }
  // Width of each heart on the 92.5px lattice. The two wipes have
  // different tails. Sample time advances by one frame per row, so
  // the bottom is already opening while the top is still filling.
  const countryWave=[0,5,10,19,28,37,46,54,62,70,79,88,96,106,116,129,143,154,150,140,129,119,111,104,95,86,77,68,59,50,41,32,23,14,6,0];
  const winnerWave=[0,5,11,20,30,39,47,55,63,71,79,87,95,105,115,129,143,154,144,130,115,106,96,87,78,69,59,50,41,31,22,14,6,0];
  function diameter(samples,t){
    if(t<=0||t>=samples.length-1)return 0;
    const i=Math.floor(t);
    return samples[i]+(samples[i+1]-samples[i])*(t-i);
  }
  // Clip the outgoing scene only along the opaque crest of the wave.
  function crest(f,pivot,row){
    return clamp(((row+pivot-f)*pitch-15)/height)*100;
  }
  function wipe(sheet,f,first,pivot,end){
    sheet.start();
    const winner=pivot===2238;
    let row,size;
    for(const p of slots){
      if(row!==p.j){
        row=p.j;
        const t=f-pivot+row;
        if(pivot===2144){
          // During the flight the hearts are a light modulation behind
          // the bars. There is no cut to a solid field.
          const phase=(f<pivot?(f-first)/(pivot-first):(end-f)/(end-pivot));
          size=144*smooth(phase-(f<pivot?1-p.y/height:p.y/height)*.36);
        }else{
          size=diameter(winner?winnerWave:countryWave,t+(winner?12:10));
        }
      }
      sheet.dot(p,size,'#242033');
    }
  }
  function curtain(stage,state,out=false){
    const sheet=grid(stage,'curtain',state);
    sheet.canvas.setAttribute('aria-hidden','true');
    if(out)sheet.canvas.classList.add('bv2-out');
    state.curtain?.remove();state.curtain=sheet.canvas;
    return sheet;
  }
  function end(state,sheet){
    sheet.release();
    if(state.curtain===sheet.canvas)state.curtain=null;
  }
  function animate(clock,node,first,last,render){
    return clock.animate(node,[{opacity:1},{opacity:1}],{
      duration:(last-first)*frame,easing:'linear',commitStyles:false,
      onFrame:t=>render(first+t/frame)
    });
  }

  // The title is seen through hundreds of tiny openings growing out
  // from the centre (f1249–1280). Animate a single compound path so that
  // the incoming type, its shadow and the caption always cut together.
  const apertures=new WeakMap(),stencils=new WeakMap();
  const heartCurve=[-14,-21,-45,-8,-45,25, 0,38,39,43,46,59, 5,-18,54,-39,54,-75,
    0,-19,-10,-30,-22,-30, -16,0,-27,12,-33,21];
  const round=x=>Math.round(100*x)/100;
  function stencil(node,w,h,step){
    // The title and heading masks repeat on every jury. Store only
    // the last dimensions for each node so resize never grows a cache.
    const previous=stencils.get(node);
    if(previous&&previous.w===w&&previous.h===h&&previous.step===step)return previous.keys;
    // Skip the former extra ring outside the text box. It never
    // touches visible ink but used as many curves as the caption.
    const nx=Math.floor(w/step/2+.5),ny=Math.floor(h/step/2+.5);
    const cells=[];
    for(let j=-ny;j<=ny;j++)for(let i=-nx;i<=nx;i++)
      cells.push({x:w/2+i*step,y:h/2+j*step,d:Math.hypot(i,j)});
    // Hearts at the same radius use identical relative cubic commands.
    // Keep all subpaths, including closed ones, for native interpolation.
    const curves=new Map();
    const keys=Array.from({length:10},(_,i)=>{
      const front=i/9*(Math.hypot(nx,ny)+4);
      const d=cells.map(p=>{
        const size=1.94*step*clamp((front-p.d)/4);
        let curve=curves.get(size);
        if(!curve){
          curve='c'+heartCurve.map(v=>Math.round(v*size)/100).join(' ')+'z';
          curves.set(size,curve);
        }
        return 'M'+round(p.x-size*.05)+' '+round(p.y-size*.315)+curve;
      }).join('');
      return {clipPath:'path("'+d+'")'};
    });
    stencils.set(node,{w,h,step,keys});
    return keys;
  }
  async function aperture(node,clock,delay,length,reverse=false){
    if(!node||clock.reduced)return true;
    const title=node.id==='bv2Title';
    const bounds=node.getBoundingClientRect();
    const stageWidth=document.getElementById('broadcast').getBoundingClientRect().width||width;
    const step=stageWidth/width*(title?pitch:60);
    const w=bounds.width||step,h=bounds.height||step;
    const closed='inset(0 50%)';
    const paths=stencil(node,w,h,step);
    const keys=reverse?paths.slice().reverse():paths;
    const token={};
    apertures.set(node,token);
    node.style.clipPath=reverse?'none':closed;
    const ok=await clock.animate(node,keys,{delay:delay*frame,duration:length*frame,easing:'linear',commitStyles:false});
    if(apertures.get(node)===token){
      node.style.clipPath=ok&&reverse?closed:'none';
      apertures.delete(node);
    }
    return ok;
  }

  // Colour starts changing about 24 frames into the twelve's flight.
  // A translucent heart curtain grows towards the top, then opens again
  // to show the moving blue lights. It is behind the rows throughout.
  async function win(stage,clock){
    const state=fields.get(stage);
    if(!state)return true;
    if(state.reduced||clock.reduced){stage.dataset.bv2Win='true';return true;}
    const sheet=grid(state.art,'swell',state);
    const blue=state.blue;
    try{
      const ok=await clock.animate(blue,[
        {opacity:0},{offset:23/66,opacity:0},{offset:33/66,opacity:.38},
        {offset:44/66,opacity:.83},{offset:50/66,opacity:1},{opacity:1}
      ],{duration:66*frame,easing:'linear',commitStyles:false,onFrame:t=>{
        if(fields.get(stage)!==state)return;
        const f=2104+t/frame;
        if(f>=2124)wipe(sheet,f,2124,2144,2170);
      }});
      if(ok&&fields.get(stage)===state)stage.dataset.bv2Win='true';
      return ok;
    }finally{
      sheet.release();
      blue.style.opacity='';
    }
  }

  async function transition(stage,clock){
    const state=fields.get(stage);
    if(!state||state.reduced||clock.reduced)return true;
    const intro=add(state.art,'sting'),hall=add(intro,'hall');
    const sheet=grid(intro,'voting',state),cover=curtain(stage,state);
    const emblem=add(intro,'emblem'),flag=add(emblem,'nation','img'),centre=add(emblem,'core','i');
    flag.alt='';flag.dataset.country=state.voter?.id||'';flag.src=state.flagURL;
    const colour=themeColour(state.colours);
    intro.style.backgroundColor=colour;
    state.coveredBy=intro;
    // Three layers share the same centre. The national emblem opens
    // inside the charcoal edge and is covered from within as the title
    // appears. The large heart slowly recedes during the reading hold.
    const zoom=(node,samples)=>clock.animate(node,samples.map(([at,k])=>({
      offset:(at-1238)/176,transform:'scale('+k+')'
    })),{duration:176*frame,easing:'linear',commitStyles:false});
    try{
      const results=await Promise.all([
        // The flag starts over the arena lights. Keep them below the
        // advancing flag colour until it covers the outermost hearts.
        clock.animate(hall,[{opacity:1},{offset:.68,opacity:1},{opacity:0}],
          {duration:44*frame,easing:'linear',commitStyles:false}),
        aperture(document.getElementById('bv2Title'),clock,10,33),
        zoom(emblem,[[1238,.445],[1246,.459],[1248,.482],[1250,.52],[1252,.58],[1254,.74],[1256,.92],
          [1259,.989],[1263,1],[1300,.994],[1360,.96],[1396,.932],[1414,.93]]),
        zoom(flag,[[1238,.62],[1248,.65],[1250,.70],[1252,1.04],[1253,1.01],[1254,.82],[1256,.67],[1258,.61],[1259,0],[1414,0]]),
        zoom(centre,[[1238,0],[1254,0],[1255,.27],[1256,.642],[1257,.8],[1259,1],[1414,1]]),
        animate(clock,sheet.canvas,1238,1434,f=>{
          if(fields.get(stage)!==state||state.curtain!==cover.canvas)return;
          if(f<1416)country(sheet,f,colour);
          if(f>=1403){
            if(state.coveredBy===intro){
              state.coveredBy=null;
              state.origin=performance.now()-(pulseKeys.length*8+f-1460)*frame;
            }
            intro.style.clipPath='inset(0 0 '+(100-crest(f,1409,7))+'% 0)';
          }
          if(f>=1386)wipe(cover,f,1386,1409,1434);
        })
      ]);
      return results.every(Boolean);
    }finally{
      if(state.coveredBy===intro)state.coveredBy=null;
      sheet.release();intro.remove();end(state,cover);
    }
  }

  // Measured at f2267, f2275, f2292 and f2376. A 60 px lattice
  // radiates from the lower left behind the caption. Secondary ink
  // follows the first pulse and shows through as the centres recede.
  async function celebration(panel,clock,colours,end=2395){
    const state=fields.get(document.getElementById('broadcast'));
    const sheet=grid(panel,'cheers',state),dots=[];
    for(let j=0;j<16;j++)for(let i=0;i<19;i++){
      const d=.67*i+j;
      if(d>15.6)continue;
      dots.push({x:30+60*i,y:1044-60*j,d,i,j,fade:smooth((15.6-d)/9)});
    }
    const [first,middle,last]=colours;
    const accent=last===first?middle:last;
    try{
      return await animate(clock,sheet.canvas,2214,end,f=>{
        if(state&&f>=2238)state.coveredBy=f<end-16?sheet:null;
        if(f<=2260)return;
        sheet.start();
        const front=(f-2263)*.38;
        for(const p of dots){
          const reach=smooth((front+3-p.d)/4);
          if(!reach)continue;
          const w=front-p.d;
          const crest=Math.exp(-w*w/5)+.66*Math.exp(-((w-18)**2)/8);
          const swell=smooth((f-2360)/28);
          const returnWave=Math.exp(-((p.d-9-.24*(2387-f))**2)/2.6);
          const a=p.fade*reach*(12+7*Math.cos(w*.91+p.j)+34*crest);
          const b=41*swell*returnWave*smooth((16-p.d)/5);
          const echo=clamp(.94-.078*p.i-.174*p.j+.35*Math.sin(f*.12+p.d));
          const size=Math.min(53,a+b);
          const mix=echo*smooth((w-1)/4);
          if(mix>0)sheet.dot(p,size*(.76+mix*.28),accent,smooth(mix/.45));
          sheet.dot(p,size*(1-mix),first);
        }
      });
    }finally{
      if(state?.coveredBy===sheet)state.coveredBy=null;
      sheet.release();
    }
  }

  async function close(stage,clock,swap){
    const state=fields.get(stage);
    if(!state||state.reduced||clock.reduced){swap();return true;}
    const sheet=curtain(stage,state,true),panel=document.getElementById('bv2Reaction');
    let switched=false;
    try{
      const ok=await animate(clock,sheet.canvas,2214,2256,f=>{
        if(fields.get(stage)!==state||state.curtain!==sheet.canvas)return;
        // The recipient begins appearing behind the bottom row first.
        // The scoreboard stays live until the centre passes the badges.
        panel.style.clipPath='inset('+crest(f,2238,5)+'% 0 0)';
        panel.style.visibility='visible';
        if(f>=2238&&!switched){switched=true;swap();}
        wipe(sheet,f,2214,2238,2256);
      });
      return ok;
    }finally{
      if(state.curtain===sheet.canvas){
        panel.style.clipPath=panel.style.visibility='';
      }
      end(state,sheet);
    }
  }

  return Object.freeze({sync,clear,transition,close,celebration,aperture,win,grid,themeColour,country,wipe,stencil,pulseSamples,pulseSize});
});
