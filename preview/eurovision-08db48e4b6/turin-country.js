(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCTurinCountry=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // The broadcast's red / blue / silver light, recoloured in ONE fragment pass.
  // No SVG filter surfaces, CPU pixel copies, or per-jury shader compilation.
  const fragment=`precision highp float;
    uniform sampler2D source; uniform vec3 red,blue,silver; varying vec2 uv;
    void main(){
      vec3 base=vec3(20.,11.,42.)/255.;
      vec3 p=texture2D(source,uv).rgb-base;
      vec3 light=clamp(vec3(dot(p,vec3(3.20855615,-4.70588235,1.4973262)),
        dot(p,vec3(-.53475936,-5.88235294,6.4171123)),
        dot(p,vec3(.06238859,2.35294118,-.7486631))),0.,1.);
      light=max(light*1.08-.06,0.);
      gl_FragColor=vec4(base+light.r*red*.3+light.g*blue*.22+light.b*silver*.6,1.);
    }`;
  function palette(colours){
    const rgb=c=>{let h=c.replace('#','');if(h.length===3)h=h.split('').map(v=>v+v).join('');return h.match(/../g).map(v=>parseInt(v,16)/255);};
    const p=colours.slice().reverse().map(rgb);
    return [p[0],p.at(-1),p.length>2?p[1]:[1,1,1]];
  }
  function create(canvas,env=globalThis){
    let gl,program,texture,buffer,video=null,callback=null,frameKind=null,epoch=0,lastTime=-1,active=false;
    const shaders=[];
    function stop(){
      active=false;epoch++;
      if(callback!==null){if(frameKind==='video')video?.cancelVideoFrameCallback?.(callback);else env.cancelAnimationFrame?.(callback);}
      callback=null;video=null;canvas.style.opacity='0';
    }
    function release(){
      stop();if(!gl)return;
      if(texture)gl.deleteTexture(texture);if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);
      for(const s of shaders)gl.deleteShader(s);
    }
    try{
      gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
      if(!gl||typeof gl.createShader!=='function')return null;
      function shader(type,source){const s=gl.createShader(type);shaders.push(s);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Turin shader unavailable');return s;}
      program=gl.createProgram();
      gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec2 position; varying vec2 uv; void main(){uv=vec2((position.x+1.)*.5,(1.-position.y)*.5);gl_Position=vec4(position,0.,1.);}'));
      gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Turin shader unavailable');
      gl.useProgram(program);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
      const position=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
      texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
      for(const [key,value] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,key,value);
      gl.uniform1i(gl.getUniformLocation(program,'source'),0);
    }catch{release();return null;}
    const locations=['red','blue','silver'].map(k=>gl.getUniformLocation(program,k));
    function start(source,colours,width,height,dpr=1){
      stop();if(gl.isContextLost?.())return;video=source;active=true;lastTime=-1;const serial=epoch;
      // Do not render beyond the decoded source resolution, even on Retina.
      const scale=Math.min(Math.max(1,dpr),1920/Math.max(1,width),1080/Math.max(1,height));
      // A canvas dimension assignment drops the drawing buffer even if
      // unchanged. Keep the same render target for consecutive juries.
      const w=Math.max(1,Math.round(width*scale)), h=Math.max(1,Math.round(height*scale));
      if(canvas.width!==w)canvas.width=w;
      if(canvas.height!==h)canvas.height=h;
      gl.viewport(0,0,canvas.width,canvas.height);gl.useProgram(program);
      palette(colours).forEach((c,i)=>gl.uniform3fv(locations[i],c));
      function draw(now,frame){
        if(!active||serial!==epoch)return;
        // currentTime describes playback, not the picture submitted to the
        // compositor. Use the frame timestamp where available. During a
        // rewind, the last jury may still be in the decoder's output slot.
        const stamp=frame?.mediaTime??video.currentTime;
        if(video.readyState>=2&&!video.seeking&&stamp!==lastTime){
          try{
            gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,video);
            gl.drawArrays(gl.TRIANGLES,0,3);
            if(lastTime<0)canvas.style.opacity='1';
            lastTime=stamp;
          }catch{stop();return;} // Native video beneath remains a safe fallback.
        }
        if(typeof video.requestVideoFrameCallback==='function'){frameKind='video';callback=video.requestVideoFrameCallback(draw);}
        else {frameKind='raf';callback=env.requestAnimationFrame(draw);}
      }
      draw();
    }
    canvas.addEventListener('webglcontextlost',stop);
    return {canvas,start,stop,destroy(){release();canvas.removeEventListener('webglcontextlost',stop);}};
  }
  // Netherlands, local 6.63–6.97 and 9.57–9.80. Grains form the actual
  // letters and loosen again as the iris opens. Once in focus, the browser
  // draws the live text at device resolution. No separate animation timer.
  function titleGrains(disc,em){
    if(!disc.ownerDocument)return null;
    const film=disc.ownerDocument.createElement('canvas');
    const w=film.width=680,h=film.height=204;
    const ctx=film.getContext('2d');
    if(!ctx?.getImageData)return null;
    ctx.font='400 '+(em*1920)+'px TurinSerif,Georgia,serif';
    ctx.textAlign='center';
    const metrics=ctx.measureText(disc.textContent);
    const baseline=h/2+((metrics.fontBoundingBoxAscent-metrics.fontBoundingBoxDescent)/2||em*640);
    ctx.fillStyle='white';ctx.fillText(disc.textContent,w/2,baseline);
    let mask;
    try{mask=ctx.getImageData(0,0,w,h);}catch{return null;}
    // Seed from the glyph pixel itself so a paused frame, replay or speed
    // change always sees the same particles on the same paths.
    const pixels=mask.data,points=[];
    for(let i=0;i<w*h;i++){
      const alpha=pixels[i*4+3];if(!alpha)continue;
      let n=Math.imul(i+1,0x9e3779b1);
      n=Math.imul(n^(n>>>16),0x45d9f3b);
      const x=i%w,y=Math.floor(i/w);
      const dx=((n&255)+((n>>>8)&255)-255)*.17;
      const dy=(((n>>>16)&255)+(n>>>24)-255)*.17;
      points.push(x,y,dx,dy,alpha);
    }
    if(!points.length)return null;
    const samples=Float32Array.from(points);
    film.className='turin-title-grains';film.setAttribute('aria-hidden','true');
    film.hidden=true;disc.append(film);
    let sharp=false;
    return ms=>{
      if(ms>=505&&ms<=3060){
        if(!sharp){film.hidden=true;disc.style.color='';sharp=true;}
        return;
      }
      if(ms<120||ms>=3365)return;
      sharp=false;
      const t=Math.min(1,ms<505?(505-ms)/250:(ms-3060)/440);
      const spread=t*t*(3-2*t);
      const blend=Math.min(1,spread*4);
      disc.style.color='rgb(255 255 255 / '+(1-blend)+')';
      film.hidden=false;
      pixels.fill(0);
      for(let i=0;i<samples.length;i+=5){
        const x=Math.round(samples[i]+samples[i+2]*spread);
        const y=Math.round(samples[i+1]+samples[i+3]*spread);
        const offset=(y*w+x)*4;
        pixels[offset]=pixels[offset+1]=pixels[offset+2]=255;
        pixels[offset+3]+=samples[i+4]*blend;
      }
      ctx.putImageData(mask,0,0);
    };
  }

  // Two visible 30 Hz video planes can cap the moving rows at 30 Hz in
  // Chromium. Present each decoded host frame once, at its native size.
  // The original video still owns playback, rate, seeking and pause.
  const feeds=new WeakMap();
  function presentHosts(video,visible){
    if(!video?.requestVideoFrameCallback||!video.cancelVideoFrameCallback)return;
    const current=feeds.get(video);
    if(!visible){current?.stop();return;}
    if(current)return;
    const canvas=video.ownerDocument.createElement('canvas');
    const ctx=canvas.getContext('2d',{alpha:false});
    if(!ctx)return;
    canvas.className='turin-host-frame';
    canvas.setAttribute('aria-hidden','true');
    let callback=null;
    function stop(){
      if(callback!==null)video.cancelVideoFrameCallback(callback);
      video.classList.remove('turin-host-source');
      canvas.remove();feeds.delete(video);
    }
    function paint(){
      if(feeds.get(video)?.stop!==stop)return;
      callback=null;
      try{
        if(video.readyState>=2&&video.videoWidth&&!video.seeking){
          if(canvas.width!==video.videoWidth)canvas.width=video.videoWidth;
          if(canvas.height!==video.videoHeight)canvas.height=video.videoHeight;
          ctx.drawImage(video,0,0);
          if(!canvas.parentElement){
            video.after(canvas);
            video.classList.add('turin-host-source');
          }
        }
        callback=video.requestVideoFrameCallback(paint);
      }catch{stop();}
    }
    feeds.set(video,{stop});paint();
  }
  return {create,palette,presentHosts,titleGrains};
});
