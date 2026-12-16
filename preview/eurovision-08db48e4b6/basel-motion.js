(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCBasel=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // SRG/EBU sjS_fUBdmFU, 84.96–88.08 and 163.76–168.44 (25fps).
  // Public S3x6K5PzEu0, 60.20–64.00. The recipient dissolves out/in;
  // it does NOT shrink, flip, or travel visibly through neighbouring rows.
  const palette=Object.freeze({purple:'#5c12b1',pink:'#ab00bc',cyan:'#1ceed4'});
  const timing=Object.freeze({intro:200,listIn:800,listStagger:280,listRead:640,
    boardIn:720,boardStagger:16,boardColumn:200,read:640,move:2000,award:360,awardHold:480,count:400,
    awardRead:160,wash:640,heart:760,heartDelay:440,hold:960,retire:360,
    easing:'cubic-bezier(.25,.1,.25,1)'});
  const publicTiming=Object.freeze({read:560,badge:360,count:400,awardRead:240,move:960,hold:640,resolve:560});
  const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
  const smooth=n=>{n=clamp(n);return n*n*(3-2*n);};
  // Curved contours sampled once; flag/badge morphs keep the same point count.
  const curves=[[32,59,25,50,3,36,3,20],[3,20,3,0,24,-1,32,13],[32,13,43,-2,62,2,61,20],[61,20,60,35,42,51,32,59]];
  const outline=curves.flatMap(c=>Array.from({length:16},(_,i)=>{const t=i/16,u=1-t;return [u*u*u*c[0]+3*u*u*t*c[2]+3*u*t*t*c[4]+t*t*t*c[6],u*u*u*c[1]+3*u*u*t*c[3]+3*u*t*t*c[5]+t*t*t*c[7]];}));
  const polygon=points=>'polygon('+points.map(([x,y])=>`${(x/64*100).toFixed(3)}% ${(y/64*100).toFixed(3)}%`).join(',')+')';
  const heart=polygon(outline);
  // Keep the same vertices throughout the heart-to-flag morph. Radial
  // projection alone cuts off tiny triangles that flash as the mask clears.
  const perimeter=outline.map(([x,y])=>{
    const dx=x-32,dy=y-32,k=32/Math.max(Math.abs(dx),Math.abs(dy));
    return [32+dx*k,32+dy*k];
  });
  for(const x of [0,64])for(const y of [0,64]){
    const distance=([a,b])=>Math.hypot(a-x,b-y);
    const nearest=perimeter.reduce((a,b)=>distance(a)<distance(b)?a:b);
    perimeter[perimeter.indexOf(nearest)]=[x,y];
  }
  const square=polygon(perimeter);
  function entryFrames(){return [{opacity:0,offset:0},{opacity:0,offset:.42},{opacity:1,offset:.66},{opacity:1,offset:1}];}
  // 164.44–164.84, one sample per 40ms. Fractional positions preserve
  // the two repeated numerals without making a longer public tally pause.
  const countSamples=[0,.22,1,2,3.2,5,7.1,9,10.65,11.45,12];
  function countProgress(p){
    const x=clamp(p)*10,i=Math.min(9,Math.floor(x)),u=x-i;
    const slope=j=>(j===0||j===10)?0:(countSamples[j+1]-countSamples[j-1])/2;
    return (countSamples[i]+(countSamples[i+1]-countSamples[i])*smooth(u)+
      u*(1-u)*((1-u)*slope(i)-u*slope(i+1)))/12;
  }
  function heartFrames(){return [{clipPath:heart,transform:'scale(.2)',opacity:0,offset:0},{clipPath:heart,transform:'scale(.82)',opacity:1,offset:.18},{clipPath:heart,transform:'scale(.88)',opacity:1,offset:.62},{clipPath:square,transform:'scale(1)',opacity:1,offset:1}];}
  // Both columns share the same departure queue. On the second ballot,
  // Portugal, Germany, Poland and Italy clear before the left column starts.
  // Slot numbers stay fixed. Compress only the gaps for large custom boards.
  function batchDepartures(track,previous,next,featured,mobile){
    const rows=track.geometry.rowsPerColumn;
    const before=new Map(previous.map((id,index)=>[id,index]));
    const fading=next.filter((id,to)=>{
      const from=before.get(id);
      return from!==to&&(featured.has(id)||(!mobile&&Math.floor(from/rows)!==Math.floor(to/rows)));
    }).sort((a,b)=>before.get(b)-before.get(a));
    const interval=Math.min(44,528/Math.max(1,fading.length-1));
    return new Map(fading.map((id,i)=>[id,i*interval]));
  }
  // First movement relative to 165.00s, tracked from the flag faces at
  // 25fps. A column-local stagger made the right rail arrive ~800ms late.
  const launches=[[0,1660],[2,1537],[8,1127],[9,1079],[11,960],[17,628],
    [18,577],[19,529],[20,480],[21,432],[22,392],[25,272]];
  function launch(slot){
    const i=launches.findIndex(([rank])=>rank>=slot);
    if(i===0)return launches[0][1];
    const [a,t]=launches[i-1],[b,u]=launches[i];
    return t+(u-t)*(slot-a)/(b-a);
  }
  function rankFrames(track,from,to,mobile=false,featured=false,batch=false,departure,duration=timing.move){
    const start=track.transformAt(from,mobile),end=track.transformAt(to,mobile);
    if(from===to)return [{transform:start,opacity:1},{transform:end,opacity:1}];
    const cross=!mobile&&Math.floor(from/track.geometry.rowsPerColumn)!==Math.floor(to/track.geometry.rowsPerColumn);
    // In a complete jury group the first dissolves overlap the score read.
    const lead=batch?duration-timing.move:0;
    const rank=n=>n*25/Math.max(25,track.geometry.count-1);
    if(featured||cross){
      const out=batch?(departure??((25-rank(from))*20))/duration:.08;
      const fade=batch?200/duration:.08;
      const dest=rank(to);
      const back=batch?Math.max(out+fade+40/duration,
        (1700-65*Math.min(7,dest)-57*Math.max(0,dest-7)+lead)/duration):.7;
      return [{transform:start,opacity:1,offset:0},
        {transform:start,opacity:1,offset:out,easing:batch?'cubic-bezier(.333333,0,.666667,1)':'linear'},
        {transform:start,opacity:0,offset:out+fade},
        {transform:end,opacity:0,offset:back,easing:batch?'cubic-bezier(.333333,0,.666667,1)':'linear'},
        {transform:end,opacity:1,offset:back+(batch?fade:.12)},{transform:end,opacity:1,offset:1}];
    }
    const begin=batch?(launch(rank(to))+lead)/duration:.22,finish=batch?begin+280/duration:.82;
    return [{transform:start,opacity:1,offset:0},{transform:start,opacity:1,offset:begin,easing:batch?'cubic-bezier(.199,.016,.326,1)':'cubic-bezier(.4,0,.2,1)'},{transform:end,opacity:1,offset:finish},{transform:end,opacity:1,offset:1}];
  }
  function badgeFrames(){return [{transform:'none',clipPath:'inset(0 0 100% 0)',opacity:0},{transform:'none',clipPath:'inset(0)',opacity:1}];}
  // 167.44–168.20. Magenta coverage of the isolated 60px square pauses
  // at ~44% for two frames before the lobes spread beyond its edges.
  // The printed 12 darkens under the heart and then brightens independently.
  const heartGrowth=[.04,.215,.36,.48,.606,.69,.758,.815,.861,.894,.894,
    .936,.99,1.15,1.25,1.46,1.74,1.93,2.4,3.4];
  function twelveHeartFrames(){
    // Carry the lobes' speed through each sampled scale and ease to zero
    // velocity on both sides of the two-frame catch.
    const velocity=heartGrowth.map((scale,i)=>{
      if(!i)return heartGrowth[1]-scale;
      if(i===heartGrowth.length-1)return scale-heartGrowth[i-1];
      const a=scale-heartGrowth[i-1],b=heartGrowth[i+1]-scale;
      return a&&b?2*a*b/(a+b):0;
    });
    return heartGrowth.map((scale,i)=>{
      const offset=i/(heartGrowth.length-1);
      const tilt=24*(1-smooth(offset/.65)),rotation=-10*(1-smooth((offset-.6)/.4));
      const change=(heartGrowth[i+1]??scale)-scale;
      const easing=change?`cubic-bezier(.333333,${velocity[i]/change/3},.666667,${1-velocity[i+1]/change/3})`:'linear';
      return {transform:`scale(${scale}) rotateY(${tilt}deg) rotate(${rotation}deg)`,opacity:i?1:0,offset,easing};
    });
  }
  function twelveNumberFrames(){return [
    {color:palette.purple,opacity:1,offset:0},
    {color:palette.purple,opacity:.9,offset:40/timing.heart},
    {color:palette.purple,opacity:.28,offset:120/timing.heart},
    {color:'#aca9ff',opacity:.20,offset:200/timing.heart},
    {color:'#f0dcff',opacity:.32,offset:280/timing.heart},
    {color:'#fff',opacity:.47,offset:360/timing.heart},
    {color:'#fff',opacity:.68,offset:440/timing.heart},
    {color:'#fff',opacity:.87,offset:520/timing.heart},
    {color:'#fff',opacity:1,offset:600/timing.heart},
    {color:'#fff',opacity:1,offset:1}
  ];}
  // Source-sized optical material only: country names and score ink stay DOM
  // text. Hearts grow into the plate rather than flying above or outside it.
  function surfaceFrame(progress,width=316,reverse=false){
    const p=clamp(progress),front=-160+(width+200)*p,solid=clamp(front-30,0,width),hearts=[];
    if(p>0&&p<1)for(let r=0;r<4;r++)for(let c=0;c<=Math.ceil(width/16);c++){
      const x=c*16+(r%2)*4,growth=smooth((front+160-x)/190),size=29*growth*growth;
      if(size<.1||x<solid-20||x>width+15)continue;
      hearts.push({x:reverse?width-x:x,y:r*16+6,size});
    }
    return {solid:p===1?width:solid,left:reverse?width-(p===1?width:solid):0,hearts};
  }
  // The point cap seeds its own heart grid while the name plate is still
  // forming. It is not the last 60px of one long wipe (source85.24–85.72).
  function capFrame(progress){
    const p=clamp(progress),solid=60*smooth((p-.65)/.25),hearts=[];
    if(p>0&&p<.9)for(let r=0;r<4;r++)for(let c=0;c<4;c++){
      const x=6+c*16,growth=smooth((p-.22-(c+(r%2))*.018)/.55),size=44*growth*growth;
      if(size>.1&&x>solid-20)hearts.push({x,y:6+r*16,size});
    }
    return {solid,left:0,hearts};
  }
  function surfaceLayers(progress,width,{points=false,awarded=false,reverse=false,colour=palette.cyan}={}){
    if(!points)return [{left:0,right:width,colour,frame:surfaceFrame(progress,width,reverse)}];
    const face=width-(awarded?120:60),layers=[{left:0,right:face,colour,frame:surfaceFrame(clamp((progress-.12)/.78),face)}];
    if(awarded)layers.push({left:face,right:width-60,colour:palette.pink,frame:capFrame(progress)});
    layers.push({left:width-60,right:width,colour:'#fff',frame:capFrame(progress)});return layers;
  }
  const surfaceStamps=new Map();
  function createSurface(canvas,{width=316,reverse=false,points=false,awarded=false,colour=palette.cyan}={}){
    const rect=canvas.getBoundingClientRect(),density=Math.min(3,typeof devicePixelRatio==='number'?devicePixelRatio:1);
    if(rect.height>0)width=rect.width*60/rect.height;
    canvas.width=Math.max(1,Math.ceil(rect.width*density));canvas.height=Math.max(1,Math.ceil(rect.height*density));
    const ctx=canvas.getContext('2d'),stamps=surfaceStamps;
    function stamp(colour){
      if(stamps.has(colour))return stamps.get(colour);
      const image=document.createElement('canvas');image.width=64;image.height=64;const c=image.getContext('2d');c.fillStyle=colour;c.beginPath();
      const rotate=(x,y)=>[32+(x-32)*Math.cos(-.12)-(y-32)*Math.sin(-.12),32+(x-32)*Math.sin(-.12)+(y-32)*Math.cos(-.12)];
      c.moveTo(...rotate(32,59));for(const v of curves)c.bezierCurveTo(...rotate(v[2],v[3]),...rotate(v[4],v[5]),...rotate(v[6],v[7]));c.fill();stamps.set(colour,image);return image;
    }
    return progress=>{
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.setTransform(canvas.width/width,0,0,canvas.height/60,0,0);
      for(const layer of surfaceLayers(progress,width,{points,awarded,reverse,colour})){
        const f=layer.frame;ctx.save();ctx.beginPath();ctx.rect(layer.left,0,layer.right-layer.left,60);ctx.clip();
        ctx.fillStyle=layer.colour;if(f.solid>0)ctx.fillRect(layer.left+f.left,0,f.solid,60);
        for(const h of f.hearts)ctx.drawImage(stamp(layer.colour),layer.left+h.x-h.size/2,h.y-h.size/2,h.size,h.size);
        ctx.restore();
      }
    };
  }
  // Reconstructed from the exposed grid at111.32–111.92 /163.64–169.00.
  // One perspective sheet: depth controls spacing, size, light and foreshortening.
  // Both travelling folds complete the same24s period; no endpoint crossfade.
  const background=Object.freeze({columns:128,rows:72,period:24});
  const cosLight=Math.cos(.8),sinLight=Math.sin(.8);
  function heartPosition(column,row,time,out={}){
    const u=-1.3+column*4/127,v=row*4.8/71,a=time*Math.PI*2/background.period;
    const wave=u*2.2-v*.85+a,detail=u*4.1+v*.65-a*2;
    const sw=Math.sin(wave),cw=Math.cos(wave),sd=Math.sin(detail),cd=Math.cos(detail);
    const z=1.05+.29*v+.22*(u+1.3);
    const height=.59*sw+.20*sd;
    const hU=1.298*cw+.82*cd,hV=-.5015*cw+.13*cd;
    const level=1.12-v*.65+height;
    out.x=.39+u*.65/z;out.y=.66+level*.6/z;
    // Local tangent carries each heart with the cloth rather than rotating
    // every symbol as a flat billboard. The foreground stays sharply resolved.
    const dx=.65/z-u*.143/(z*z),dy=.6*(hU*z-level*.22)/(z*z);
    out.rotation=Math.atan2(dy*.5625,dx)*.48-.13;
    // SRG 164–169s: larger hearts pack the foreground fold. Taper the
    // tightly spaced, receding side so overlapping crests stay legible.
    const field=1+.20/(1+4*u*u+.5*v*v)-.19*clamp(u/1.65);
    out.size=.0177/z*(.85+.15*cw)*field;
    out.squash=.64+.32*Math.abs((-.65+hV)/1.2);
    out.alpha=clamp((.49+.22*(cw*cosLight+sw*sinLight)+.1*sd)/(1+.16*v),.12,.72);
    out.outline=(column+row*3)%11<2?1:0;
    return out;
  }
  // The dense mesh is one GPU draw call. A2D fallback uses the same positions
  // and artwork, so unsupported/lost graphics contexts never affect voting.
  function createHeartRenderer(canvas,stamps){
    let gl=null;try{gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});}catch(_){}
    if(gl){
      const vertex=`attribute vec2 position;attribute vec4 shape;attribute float outline;
        varying vec4 vShape;varying float vOutline;
        void main(){gl_Position=vec4(position.x*2.0-1.0,1.0-position.y*2.0,0.0,1.0);
          gl_PointSize=shape.x*1.5;vShape=vec4(cos(shape.y),sin(shape.y),shape.zw);vOutline=outline;}`;
      const fragment=`precision mediump float;uniform sampler2D atlas;
        varying vec4 vShape;varying float vOutline;
        void main(){vec2 p=(gl_PointCoord-.5)*1.5;float c=vShape.x,s=vShape.y;
          p=vec2(c*p.x+s*p.y,(-s*p.x+c*p.y)/vShape.z)+.5;
          vec4 ink=texture2D(atlas,vec2((p.x+vOutline)*.5,p.y));
          if(p.x<0.0||p.x>1.0||p.y<0.0||p.y>1.0)discard;
          gl_FragColor=ink*vShape.w;}`;
      const data=new Float32Array(background.columns*background.rows*7);let program,buffer,texture,lost=false;
      function setup(){
        function compile(type,source){const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
          if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error('Heart shader compilation failed');return shader;}
        const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment);program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
        if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Heart shader link failed');gl.useProgram(program);
        buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
        for(const [name,size,offset] of [['position',2,0],['shape',4,8],['outline',1,24]]){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,28,offset);}
        const atlas=document.createElement('canvas');atlas.width=128;atlas.height=64;const ink=atlas.getContext('2d');stamps.forEach((stamp,i)=>ink.drawImage(stamp,i*64,0));
        // The distant outlines are just a few screen pixels wide. Mipmaps
        // integrate the coverage rather than flickering between ink and black
        // as each projected pixel crosses a thin line in the 64px source.
        texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.uniform1i(gl.getUniformLocation(program,'atlas'),0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,1);
      }
      setup();canvas.dataset.renderer='webgl';
      canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();lost=true;});
      canvas.addEventListener('webglcontextrestored',()=>{setup();lost=false;});
      return {begin(width,height){if(lost)return;gl.viewport(0,0,width,height);gl.clear(gl.COLOR_BUFFER_BIT);},
        heart(p,s,index){const offset=index*7;data[offset]=p.x;data[offset+1]=p.y;data[offset+2]=s;data[offset+3]=p.rotation;data[offset+4]=p.squash;data[offset+5]=p.alpha;data[offset+6]=p.outline;},
        end(count){if(lost)return;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,data.subarray(0,count*7));gl.drawArrays(gl.POINTS,0,count);}};
    }
    const ctx=canvas.getContext('2d',{alpha:false});canvas.dataset.renderer='2d';
    return {begin(width,height){ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.fillStyle='#000';ctx.fillRect(0,0,width,height);},
      heart(p,s,index,width,height){const co=Math.cos(p.rotation),si=Math.sin(p.rotation);ctx.globalAlpha=p.alpha;ctx.setTransform(co,si,-si*p.squash,co*p.squash,p.x*width,p.y*height);ctx.drawImage(stamps[p.outline],-s/2,-s/2,s,s);},
      end(){ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;}};
  }
  function createBackdrop(canvas){
    if(typeof requestAnimationFrame!=='function')return {sync(){}};
    let handle=null,running=false,reduced=false,visible=false,sizeDirty=true;
    let width=1,height=1,phase=0,previous=null;
    // Smooth outlined/filled Eurovision-style asymmetrical hearts. These are
    // purpose-drawn paths, not extracted logos or enlarged raster particles.
    const stamps=[false,true].map(outline=>{
      const stamp=document.createElement('canvas');stamp.width=64;stamp.height=64;
      const ink=stamp.getContext('2d');ink.fillStyle=ink.strokeStyle='#b453cd';ink.lineWidth=6;ink.lineJoin='round';ink.beginPath();
      ink.moveTo(29,57);ink.bezierCurveTo(23,51,4,35,5,20);ink.bezierCurveTo(5,8,20,7,28,17);ink.bezierCurveTo(37,1,57,0,59,15);ink.bezierCurveTo(63,33,43,49,29,57);
      if(outline){ink.closePath();ink.stroke();}else ink.fill();return stamp;
    });
    const point={},renderer=createHeartRenderer(canvas,stamps);
    function resize(){
      const bounds=canvas.getBoundingClientRect(),density=Math.min(typeof devicePixelRatio==='number'?devicePixelRatio:1,2);
      // Tall, single-column custom rosters can exceed WebGL's render target
      // limit on phones. Bound both dimensions without stretching the mesh.
      const ratio=bounds.height/Math.max(1,bounds.width);
      width=Math.max(1,Math.min(2560,Math.floor(4096/ratio),Math.round(bounds.width*density)));
      height=Math.max(1,Math.min(4096,Math.round(width*ratio)));
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}sizeDirty=false;
    }
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>{sizeDirty=true;if(visible&&handle===null)handle=requestAnimationFrame(paint);}):null;
    if(observer)observer.observe(canvas);
    function paint(ms){
      handle=null;if(!visible)return;if(sizeDirty)resize();
      // Continue at normal ambient speed across pauses; don't jump after a
      // backgrounded tab or a theme change. This clock never changes votes.
      if(previous!==null&&!reduced)phase=(phase+Math.min(80,Math.max(0,ms-previous))/1000)%background.period;previous=ms;
      renderer.begin(width,height);let count=0;
      for(let j=background.rows-1;j>=0;j--)for(let i=0;i<background.columns;i++){
        const p=heartPosition(i,j,reduced?0:phase,point),s=p.size*width;
        if(p.x<-.03||p.x>1.03||p.y<-.04||p.y>1.04)continue;
        renderer.heart(p,s,count++,width,height);
      }
      renderer.end(count);if(running)handle=requestAnimationFrame(paint);
    }
    return {sync(show,reduce=false){if(show!==visible){sizeDirty=true;previous=null;}visible=show;reduced=reduce;running=show&&!reduce;
      if(!show||reduce){if(handle!==null)cancelAnimationFrame(handle);handle=null;previous=null;}
      if(show&&handle===null)handle=requestAnimationFrame(paint);
    }};
  }
  return Object.freeze({palette,timing,publicTiming,countProgress,background,heart,entryFrames,heartFrames,batchDepartures,rankFrames,badgeFrames,twelveHeartFrames,twelveNumberFrames,surfaceFrame,capFrame,surfaceLayers,createSurface,heartPosition,createBackdrop});
});
