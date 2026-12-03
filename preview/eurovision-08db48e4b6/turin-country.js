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
      canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));
      gl.viewport(0,0,canvas.width,canvas.height);gl.useProgram(program);
      palette(colours).forEach((c,i)=>gl.uniform3fv(locations[i],c));
      function draw(){
        if(!active||serial!==epoch)return;
        if(video.readyState>=2&&video.currentTime!==lastTime){
          try{
            gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,video);
            gl.drawArrays(gl.TRIANGLES,0,3);lastTime=video.currentTime;canvas.style.opacity='1';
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
  return {create,palette};
});
