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
  function grid(parent,name){
    const canvas=add(parent,name,'canvas'),ctx=canvas.getContext?.('2d');
    let scale=1;
    function resize(){
      // Cap the offscreen raster at the master resolution. Keep the
      // mobile field square even on a scrolling, single-column board.
      const w=canvas.clientWidth||width,h=canvas.clientHeight||height;
      const dpr=Math.min(window.devicePixelRatio||1,width/w,2160/h);
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      scale=Math.max(canvas.width/width,canvas.height/height);
    }
    resize();
    const start=()=>{
      if(!ctx)return;
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
    };
    function dot(slot,size,colour){
      if(!silhouette||!ctx||size<1)return;
      const s=scale*size/100;
      const x=(slot.x-960)*scale+canvas.width/2,y=(slot.y-540)*scale+canvas.height/2;
      if(x<-size*scale||x>canvas.width+size*scale)return;
      ctx.setTransform(s,0,0,s,x-50*s,y-52.5*s);ctx.fillStyle=colour;ctx.fill(silhouette);
    }
    return {canvas,start,dot,resize};
  }

  function ripples(sheet,t,colour,maximum){
    sheet.start();
    if(!silhouette)return;
    for(const p of slots){
      const wave=Math.sin(p.phase+t*1.31)+Math.sin(p.i*.25+p.j*.64-t*.92);
      const k=clamp(.45+.27*wave+.095*Math.sin(p.i*3.8+p.j*2.6+t*2));
      sheet.dot(p,maximum*(.11+.89*k),colour);
    }
  }

  // Idle movement is deliberately separate from the ballot clock. The
  // two wipes below instead use the pausable, rate-adjusted reveal time.
  function sync(stage,voter,flagURL,colours,reduced){
    let state=fields.get(stage);
    if(!state){
      const art=document.getElementById('bv2Art');
      add(art,'wash');
      const sheet=grid(art,'pulse');
      state={art,sheet,timer:null};fields.set(stage,state);
      state.draw=now=>{
        state.timer=null;
        if(fields.get(stage)!==state)return;
        const view=stage.dataset.bv2View;
        const dim=view==='intro'||view==='compact';
        const colour=dim?'#1b1923':view==='overview'?'#eda1ff25':'#dc8df811';
        if(!document.hidden)ripples(sheet,now/1000,colour,dim?69:63);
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
    const primary=colours?.find(c=>/^#[0-9a-f]{6}$/i.test(c)&&Math.max(
      parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16))>72&&
      !/^#f{6}$/i.test(c))||'#7734e9';
    const [r,g,b]=primary.slice(1).match(/../g).map(hex=>parseInt(hex,16));
    return 'rgb('+Math.round(r*.74)+','+Math.round(g*.55)+','+Math.round(b*.76+10)+')';
  }

  function country(sheet,f,colour){
    sheet.start();
    const radius=(f-1242)*.49;
    for(const p of slots){
      if(f<1277){
        const size=smooth((radius-p.r+2.7)/4.8);
        sheet.dot(p,size*170,colour);
      }
      // The smaller dark field grows out of the central emblem in
      // staggered bands. White rims periodically sweep across it.
      const rise=smooth((f-1266-p.r*1.2)/75);
      if(!rise)continue;
      const phase=p.phase+(f-1280)*.051;
      const size=rise*(34+20*Math.sin(phase)+11*Math.sin(phase*2+p.j));
      const rim=clamp(.45+Math.sin(p.i*.46+p.j*.12-f*.049));
      if(rim>0)sheet.dot(p,size,'#fff9f4d9');
      sheet.dot(p,size*(1-.35*rim),'#1b191f');
    }
  }
  // Both waves grow up from the lowest row. Extend the trailing edge
  // past the top of frame. At the swap even the corners must be opaque.
  function wipe(sheet,f,first,pivot,end){
    sheet.start();
    const opening=f<pivot;
    const t=opening?(f-first)/(pivot-first):(end-f)/(end-pivot);
    for(const p of slots){
      const y=clamp(p.y/height);
      const lag=(opening ? .37*(1-y):.45*y);
      const k=clamp((t-lag)/(opening ? .63:.55));
      sheet.dot(p,177*Math.pow(k,opening?1.58:1.3),'#242033');
    }
  }
  function curtain(stage,state,out=false){
    const sheet=grid(stage,'curtain');
    sheet.canvas.setAttribute('aria-hidden','true');
    if(out)sheet.canvas.classList.add('bv2-out');
    state.curtain?.remove();state.curtain=sheet.canvas;
    return sheet;
  }
  function end(state,sheet){
    sheet.canvas.remove();
    if(state.curtain===sheet.canvas)state.curtain=null;
  }
  function animate(clock,node,first,last,render){
    return clock.animate(node,[{opacity:1},{opacity:1}],{
      duration:(last-first)*frame,easing:'linear',commitStyles:false,
      onFrame:t=>render(first+t/frame)
    });
  }

  async function transition(stage,clock){
    const state=fields.get(stage);
    if(!state||state.reduced||clock.reduced)return true;
    const intro=add(state.art,'sting'),sheet=grid(intro,'voting'),cover=curtain(stage,state);
    const emblem=add(intro,'emblem'),flag=add(emblem,'nation','img'),centre=add(emblem,'core','i');
    flag.alt='';flag.dataset.country=state.voter?.id||'';flag.src=state.flagURL;
    const colour=themeColour(state.colours);
    // One unwavering centre, three layers. The national emblem opens
    // inside the charcoal edge and is covered from within as the title
    // appears. The large heart slowly recedes during the reading hold.
    const zoom=(node,samples)=>clock.animate(node,samples.map(([at,k])=>({
      offset:(at-1238)/176,transform:'scale('+k+')'
    })),{duration:176*frame,easing:'linear',commitStyles:false});
    try{
      const results=await Promise.all([
        zoom(emblem,[[1238,.445],[1246,.45],[1250,.51],[1253,.72],[1256,.93],
          [1259,.989],[1263,1],[1300,.994],[1360,.96],[1396,.932],[1414,.93]]),
        zoom(flag,[[1238,.62],[1248,.64],[1254,.72],[1259,.67],[1260,0],[1414,0]]),
        zoom(centre,[[1238,0],[1251,0],[1253,.17],[1255,.64],[1257,.81],[1260,1],[1414,1]]),
        animate(clock,sheet.canvas,1238,1414,f=>{
          if(fields.get(stage)!==state||state.curtain!==cover.canvas)return;
          if(f<1409){
            if(f>=1275)intro.style.backgroundColor=colour;
            country(sheet,f,colour);
          }else intro.style.opacity='0';
          if(f>=1392)wipe(cover,f,1392,1409,1414);
        })
      ]);
      return results.every(Boolean);
    }finally{intro.remove();end(state,cover);}
  }

  // In place of the crowd shot, light a wall of hearts with the recipient's
  // flag. The smaller, faster wave originates behind the caption at f2260.
  async function celebration(panel,clock,colours){
    const sheet=grid(panel,'cheers');
    const dots=[];
    for(let j=0;j<18;j++)for(let i=0;i<32;i++){
      const x=19+61*i,y=18+61*j;
      dots.push({x,y,d:Math.hypot(x-180,y-950),phase:x*.004-y*.006});
    }
    try{
      return await animate(clock,sheet.canvas,2238,2315,f=>{
        sheet.start();
        for(const p of dots){
          const scale=1+Math.sin(p.phase+f*.09);
          const wave=(f-2260)*32-p.d;
          const crest=smooth(wave/295)*smooth((780-wave)/480);
          const size=6+scale*10+crest*29;
          const colour=crest<.12?'#b692ed39':colours[wave<375?0:2]||colours[0];
          sheet.dot(p,size,colour);
        }
      });
    }finally{sheet.canvas.remove();}
  }

  async function close(stage,clock,swap){
    const state=fields.get(stage);
    if(!state||state.reduced||clock.reduced){swap();return true;}
    const sheet=curtain(stage,state,true);
    let switched=false;
    try{
      const ok=await animate(clock,sheet.canvas,2214,2256,f=>{
        if(fields.get(stage)!==state||state.curtain!==sheet.canvas)return;
        if(f>=2238&&!switched){switched=true;swap();}
        wipe(sheet,f,2214,2238,2256);
      });
      return ok;
    }finally{end(state,sheet);}
  }

  return Object.freeze({sync,clear,transition,close,celebration});
});
