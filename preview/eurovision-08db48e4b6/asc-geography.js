// Capital cities from the project's public-domain Natural Earth 5.1
// populated places. The position for Charlotte Amalie
// uses USGS OFR 2011-1133, https://pubs.usgs.gov/of/2011/1133/pdf/ofr2011-1133_212012.pdf#page=198
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./liverpool-v2-geography.js'));
  else root.ESCASCGeography=factory(root.ESCLiverpoolV2Geography);
})(typeof globalThis!=='undefined'?globalThis:this,function(world){
  'use strict';
  const {project}=world;
  const capitals = {
    'us-al': ['Montgomery',-86.279189,32.361602],
    'us-ak': ['Juneau',-134.400712,58.303386],
    'us-az': ['Phoenix',-112.067365,33.448322],
    'us-ar': ['Little Rock',-92.331093,34.736083],
    'us-ca': ['Sacramento',-121.471984,38.576967],
    'us-co': ['Denver',-104.985962,39.741134],
    'us-ct': ['Hartford',-72.681913,41.771966],
    'us-de': ['Dover',-75.524703,39.158087],
    'us-fl': ['Tallahassee',-84.280034,30.449988],
    'us-ga': ['Atlanta',-84.367642,33.739457],
    'us-hi': ['Honolulu',-157.858301,21.303429],
    'us-id': ['Boise',-116.227490,43.608590],
    'us-il': ['Springfield',-89.637126,39.788247],
    'us-in': ['Indianapolis',-86.171994,39.751934],
    'us-ia': ['Des Moines',-93.619981,41.579980],
    'us-ks': ['Topeka',-95.669985,39.050005],
    'us-ky': ['Frankfort',-84.873357,38.200806],
    'us-la': ['Baton Rouge',-91.140158,30.457946],
    'us-me': ['Augusta',-69.779989,44.310563],
    'us-md': ['Annapolis',-76.492499,38.978330],
    'us-ma': ['Boston',-71.071960,42.331906],
    'us-mi': ['Lansing',-84.546736,42.733527],
    'us-mn': ['St. Paul',-93.084975,44.943987],
    'us-ms': ['Jackson',-90.184997,32.298815],
    'us-mo': ['Jefferson City',-92.173325,38.576623],
    'us-mt': ['Helena',-112.035291,46.592749],
    'us-ne': ['Lincoln',-96.680001,40.819975],
    'us-nv': ['Carson City',-119.766395,39.163849],
    'us-nh': ['Concord',-71.538047,43.208072],
    'us-nj': ['Trenton',-74.743355,40.216963],
    'us-nm': ['Santa Fe',-105.937239,35.686929],
    'us-ny': ['Albany',-73.757553,42.653744],
    'us-nc': ['Raleigh',-78.647035,35.772696],
    'us-nd': ['Bismarck',-100.783316,46.808317],
    'us-oh': ['Columbus',-82.991956,39.981920],
    'us-ok': ['Oklahoma City',-97.520629,35.471989],
    'us-or': ['Salem',-123.023897,44.928070],
    'us-pa': ['Harrisburg',-76.884749,40.273600],
    'us-ri': ['Providence',-71.416926,41.823048],
    'us-sc': ['Columbia',-81.031262,33.996861],
    'us-sd': ['Pierre',-100.350552,44.368337],
    'us-tn': ['Nashville',-86.781931,36.171920],
    'us-tx': ['Austin',-97.744724,30.268895],
    'us-ut': ['Salt Lake City',-111.931998,40.776962],
    'us-vt': ['Montpelier',-72.575813,44.259971],
    'us-va': ['Richmond',-77.451932,37.551965],
    'us-wa': ['Olympia',-122.899434,47.038045],
    'us-dc': ['Washington, D.C.',-77.011364,38.901495],
    'us-wv': ['Charleston',-81.632728,38.349738],
    'us-wi': ['Madison',-89.401117,43.073016],
    'us-wy': ['Cheyenne',-104.819711,41.140007],
    'as': ['Pago Pago',-170.706645,-14.276611],
    'gu': ['Hagåtña',144.750017,13.470016],
    'mp': ['Capitol Hill, Saipan',145.750576,15.211254],
    'pr': ['San Juan',-66.129979,18.440023],
    'vi': ['Charlotte Amalie',-64.930900,18.342000]
  };
  const locations=Object.create(null), cities=Object.create(null);
  for(const [id,[name,lon,lat]] of Object.entries(capitals)){
    locations[id]=Object.freeze([lon,lat]);
    cities[id]=name;
  }

  // Map extents relative to each capital, taken from asc-outlines.json.
  // Frame the main Hawaiian chain, Tutuila and Saipan/Tinian in their close
  // shots. The other islands stay on the map at their true positions.
  const extents={
    'us-al':[-21.958,13.872,-31.814,25.036],
    'us-ak':[-531.23,44.12,-315.62,123.24],
    'us-az':[-27.456,30.224,-43.54,25.06],
    'us-ar':[-22.879,26.861,-21.699,20.861],
    'us-ca':[-29.39,73.38,-45.022,74.348],
    'us-co':[-40.73,29.44,-16.558,35.062],
    'us-ct':[-10.441,8.939,-3.744,10.496],
    'us-de':[-2.653,4.737,-8.799,9.071],
    'us-fl':[-33.55,42.47,-6.403,66.947],
    'us-ga':[-12.394,35.236,-15.284,39.896],
    'us-hi':[-23.9,30.44,-10.04,25.53],
    'us-id':[-10.155,51.835,-78.144,22.086],
    'us-il':[-18.779,21.421,-36.135,35.955],
    'us-in':[-19.19,13.76,-26.517,25.393],
    'us-ia':[-30.13,34.8,-26.075,15.915],
    'us-ks':[-63.83,10.68,-12.351,26.119],
    'us-ky':[-46.996,29.064,-12.111,21.429],
    'us-la':[-29.018,23.242,-30.121,17.599],
    'us-me':[-13.04,27.98,-45.252,17.298],
    'us-md':[-29.945,14.415,-9.624,13.546],
    'us-ma':[-24.35,11.43,-7.543,14.657],
    'us-mi':[-58.693,21.307,-77.893,14.007],
    'us-mn':[-41.55,35.95,-65.372,20.158],
    'us-ms':[-14.59,20.87,-32.397,24.783],
    'us-mo':[-35.947,30.743,-26.437,32.453],
    'us-mt':[-40.157,79.943,-35.853,31.867],
    'us-ne':[-73.72,13.71,-29.316,10.764],
    'us-nv':[-2.406,57.254,-37.374,52.196],
    'us-nh':[-10.18,8.34,-29.298,6.982],
    'us-nj':[-8.166,8.484,-15.068,16.722],
    'us-nm':[-31.108,29.372,-16.311,52.249],
    'us-ny':[-60.054,19.016,-32.749,28.771],
    'us-nc':[-56.75,31.87,-10.104,23.406],
    'us-nd':[-32.657,42.253,-32.71,12.65],
    'us-oh':[-18.29,24.75,-26.441,20.369],
    'us-ok':[-54.834,30.876,-18.974,22.526],
    'us-or':[-15.301,65.599,-19.157,40.463],
    'us-pa':[-36.363,21.897,-26.566,7.224],
    'us-ri':[-4.431,2.969,-2.639,8.961],
    'us-sc':[-23.217,24.923,-14.804,23.406],
    'us-sd':[-37.084,39.146,-22.364,25.936],
    'us-tn':[-35.271,51.339,-6.291,14.609],
    'us-tx':[-89.023,42.267,-74.702,50.198],
    'us-ut':[-21.2,28.91,-16.324,48.566],
    'us-vt':[-8.632,10.818,-10.619,21.131],
    'us-va':[-62.241,22.109,-24.462,12.668],
    'us-wa':[-18.346,59.834,-29.376,21.564],
    'us-dc':[-1.066,1.014,-1.192,1.408],
    'us-wv':[-10.053,39.117,-29.664,14.526],
    'us-wi':[-34.849,25.771,-56.738,7.922],
    'us-wy':[-62.383,7.677,-52.957,1.923],
    'as':[-1.25,1.39,-0.25,1.01],
    'gu':[-1.26,2.02,-1.89,2.35],
    'mp':[-1.73,0.73,-0.63,3.07],
    'pr':[-18.08,8.85,-0.87,5.44],
    'vi':[-1.1,3.72,-0.47,6.94]
  };

  // Project the whole area the camera sees during a dissolve. A crop based
  // only on the final centre can expose a vertical edge on long Pacific pans.
  function crop(frames) {
    const boundary=fn=>Math.max(...frames.map(([,x,y,z])=>fn(x,y)/z));
    const left=boundary(x=>x),right=boundary(x=>1920-x);
    const top=boundary((x,y)=>y),bottom=boundary((x,y)=>1080-y);
    const scale=.99*Math.min(1920/(left+right),1080/(top+bottom));
    return [960+(left-right)*scale/2,540+(top-bottom)*scale/2,scale];
  }

  // Integrate a smooth acceleration and braking ramp around a stretch
  // of constant log speed. Both ends match the velocity and acceleration
  // of the slow pan, even on a seven-fold push into a small delegation.
  function magnification(t) {
    const ramp=.34;
    const enter=u=>u*u*u*(1-u/2)*ramp/(1-ramp);
    if(t<ramp)return enter(t/ramp);
    if(1-t<ramp)return 1-enter((1-t)/ramp);
    return (t-ramp/2)/(1-ramp);
  }

  // These outlines reach under the state title before it retracts.
  // Keep their southern edge 48 master pixels above the strip, as on
  // west-coast shots. Other calls can use the full-height right margin.
  const overTitle=new Set(['us-ak','us-co','us-ct','us-ks','us-sc','us-dc','as']);

  // The camera shares the title/flag clock, with the push stretched in Studio.
  // Mirror Pacific coast calls so the pin clears the incoming lower awards.
  function camera(id) {
    const location=locations[id];
    if(!location)return null;
    const point=project(...location);
    const local={
      'us-ak':[-145,58,.87,1.8],
      'us-hi':[-156.4,20.7,6.7,17],
      'us-dc':[-78.2,39,15,122],
      pr:[-68.3,18.8,5.1,27], vi:[-66,18.6,12,75],
      as:[-171.4,-14,32,194], gu:[145,14.1,22,128], mp:[145.5,14.7,22,133]
    };
    const [lon,lat,wide,localZoom]=local[id] || [-97,39,2.47];
    const centre=project(lon,lat);
    const [left,right,top,bottom]=extents[id];
    // Open San Juan over the sea and Charlotte Amalie away from St. John.
    const labelRight=(location[0]<-109 && location[0]>-130) || ['gu','mp','pr'].includes(id);
    const sign=labelRight?-1:1;
    // Keep the complete outline on air, with room for the trailing pan.
    // Long eastward spans need a higher pin to clear the second column.
    // Keep the Aleutians clear of the state caption on the Juneau call.
    const z=localZoom || Math.min(38,930/(right-left),780/(bottom-top));
    const high=labelRight || right*z>346;
    const floor=labelRight || overTitle.has(id) ? 748 : 1008;
    const zoom=Math.min(z,(high?395:580)/-top,
      (floor-65)/(bottom-top),(floor-300)/bottom);
    const focus=labelRight ? Math.max(409,72-left*zoom) : Math.min(1591,1848-right*zoom);
    const anchorY=Math.min(floor-bottom*zoom,Math.max(65-top*zoom,high?432:623.7));
    // For the smallest states begin in their region. Keep the capital in
    // the same wide-shot position and avoid a frantic coast-to-street zoom.
    const scale=Math.max(wide,zoom/7.5);
    const x=960+(point[0]-centre[0])*wide, y=540+(point[1]-centre[1])*wide;
    const frames=[[1061,x+19.1*sign,y,scale]];
    const pan=19.1/17, drift=111/133;
    // Blend the moving wide and close cameras, including the continuation
    // of both pans. The plates, their crops and the pin share each subframe.
    for(let i=0;i<=100;i++){
      const t=i/100,u=magnification(t);
      const travel=40*(drift*(1-t)*u-pan*t*(1-u));
      frames.push([1078+i/4,x+(focus-x)*u+sign*travel,y+(anchorY-y)*u,
        scale*Math.pow(zoom/scale,u)]);
    }
    frames.push([1236,focus-111*sign,anchorY,zoom]);
    // Opaque levels share the same coordinate system. The full detail
    // plate takes over at f1093. Longer pushes get an intermediate level.
    const starts=zoom/scale>3.3?[1061,1087,1093]:[1061,1093];
    const plates=starts.map((at,i)=>{
      const until=starts[i+1] ? starts[i+1]+5 : 1236;
      return {at,until,region:crop(frames.filter(([f])=>f>=at&&f<=until))};
    });
    return {id,point,location,labelRight,frames,plates};
  }

  // Keep context separate so missing secondary coastlines can never
  // suppress the delegation or the capital lights.
  let outlines,outlineData,context;
  function paths(data) {
    return Object.fromEntries(Object.entries(data).map(([id,d])=>[id,new Path2D(d)]));
  }
  function preload() {
    return outlines ||= fetch('backgrounds/asc-outlines.json?v=census-1')
      .then(response=>response.json())
      .then(data=>{outlineData=data;return paths(data);})
      .catch(()=>{outlines=null;return null;});
  }
  function surroundings(){
    return context ||= fetch('backgrounds/asc-context.json')
      .then(response=>response.json()).then(paths)
      .catch(()=>{context=null;return null;});
  }

  // Crop the blue folds to each state's visible bounds. This keeps the
  // same number of waves across Rhode Island and Texas.
  function lightBounds({id},[cx,cy,z]){
    const [l,r,t,b]=extents[id];
    const x=Math.max(0,cx+l*z),y=Math.max(0,cy+t*z);
    const w=Math.min(1920,cx+r*z)-x,h=Math.min(1080,cy+b*z)-y;
    const width=Math.max(w*1.32,h*1.48,214);
    const height=Math.max(h*1.24,w*.61,122);
    return {left:(x+(w-width)/2)/19.2+'%',top:(y+(h-height)/2)/10.8+'%',
      width:width/19.2+'%',height:height/10.8+'%'};
  }

  // The moving specular band uses exactly the same outline and camera
  // as the close plate. The mask is fixed. Only the light inside moves.
  function lightMask({id,point:[x,y]},[cx,cy,z]) {
    if(!outlineData?.[id])return '';
    const box=[x-cx/z,y-cy/z,1920/z,1080/z].join(' ');
    const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+box+
      '" preserveAspectRatio="none"><path fill-rule="evenodd" d="'+outlineData[id]+'"/></svg>';
    return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
  }

  // The compact jury window is another 16:9 view of the same paths.
  // Extents are measured from the capital. Fit both the land and the
  // pin in one projection so an island near the edge stays in frame.
  function inset(id) {
    if(!extents[id] || !locations[id])return null;
    const [l,r,t,b]=extents[id];
    const scale=Math.min(1660/(r-l),926/(b-t));
    const x=960-(l+r)*scale/2,y=540-(t+b)*scale/2;
    return {x:x/19.2,y:y/10.8,mask:lightMask({id,point:project(...locations[id])},[x,y,scale])};
  }

  function paint(ctx,context,states,camera,region,voters,glints) {
    const [x,y,scale]=region, [lon,lat]=camera.point;
    const density=ctx.canvas.width/1920;
    const height=ctx.canvas.height/density;
    const dx=x-lon*scale,dy=y+(height-1080)/2-lat*scale;
    const z=camera.frames.at(-1)[3];
    // All levels share a single light source in geographic space. A
    // screen-relative gradient or stroke changes visibly in the dissolve.
    const light=(cx,cy,near,mid,far)=>{
      const g=ctx.createRadialGradient(cx,cy,0,cx,cy,2100/z);
      g.addColorStop(0,near);g.addColorStop(.53,mid);g.addColorStop(1,far);
      return g;
    };
    const width=2.1/z;
    const sky=(cx,cy)=>light(cx,cy,'#091f4a','#061433','#020922');
    const lx=lon-230/z,ly=lat-300/z;
    // Canvas interprets the gradient in the transform active at fill time.
    // Paint the sea, lakes and land with the same projected origin.
    ctx.setTransform(scale*density,0,0,scale*density,dx*density,dy*density);
    ctx.fillStyle=sky(lx,ly);
    ctx.fillRect(-dx/scale,-dy/scale,1920/scale,height/scale);
    const delegations=voters?.length?voters.map(v=>v.id):Object.keys(locations);
    // The live jury order already includes any suspense reordering. Derive
    // history for this camera so seeking or restarting needs no cleanup.
    const current=voters?.length?delegations.indexOf(camera.id):-1;
    const voted=new Set(current>0?delegations.slice(0,current):[]);
    const dots=new Set([...delegations,camera.id]);
    const radius=Math.min(2,10/z);
    const [l,r,t,b]=extents[camera.id];
    ctx.lineJoin='round';
    for(const offset of [-3600,0,3600]) {
      const left=dx+offset*scale;
      if(left-100*scale>1920||left+3600*scale<0)continue;
      ctx.setTransform(scale*density,0,0,scale*density,left*density,dy*density);
      const land=light(lx-offset,ly,'#1b3369','#102450','#0c193c');
      if(context){
        ctx.lineWidth=width;
        ctx.strokeStyle='#2f5091';ctx.fillStyle=land;
        ctx.fill(context.land,'evenodd');
        ctx.fillStyle=sky(lx-offset,ly);
        ctx.fill(context.lakes,'evenodd');ctx.stroke(context.lakes);
      }
      if(states){
        const shade=light(lx-offset,ly,'#0b1737','#070f25','#050a1b');
        for(const [id,path] of Object.entries(states)){
          ctx.fillStyle=voted.has(id)?shade:land;
          ctx.fill(path,'evenodd');
        }
        ctx.lineWidth=width;
        ctx.strokeStyle='#4374c8';
        for(const path of Object.values(states))ctx.stroke(path);
        // A luminous rim above a deep blue fabric-like field. Its gradient
        // lives in map coordinates so colours stay registered across levels.
        const shape=states[camera.id];
        // A shallow bevel separates the lit state from its neighbours.
        ctx.save();
        ctx.translate(0,7/z);ctx.fillStyle='#010f37cc';ctx.fill(shape,'evenodd');
        ctx.restore();
        const blue=ctx.createLinearGradient(lon+l,lat+b,lon+r,lat+t);
        blue.addColorStop(0,'#092ba4');blue.addColorStop(.37,'#084bf2');
        blue.addColorStop(.67,'#318bff');blue.addColorStop(1,'#1341ab');
        ctx.fillStyle=blue;ctx.fill(shape,'evenodd');
        ctx.strokeStyle='#78c7ff3b';ctx.lineWidth=width*5;ctx.stroke(shape);
        ctx.strokeStyle='#c6edff';ctx.lineWidth=width*1.55;ctx.stroke(shape);
      }
      if(glints){
        const k=glints.canvas.width/1920;
        glints.setTransform(scale*k,0,0,scale*k,left*k,dy*k);
        glints.fillStyle='#fff';
      }
      for(const id of dots){
        if(!locations[id])continue;
        const [px,py]=project(...locations[id]);
        const sx=left+px*scale,sy=dy+py*scale;
        if(sx < -50||sx>1970||sy < -50||sy>height+50)continue;
        // Let the city and its flag take the foreground as the close
        // plate resolves. A neighbouring pearl peeking through Ohio's
        // swallowtail would otherwise look like part of the flag.
        if(id!==camera.id){
          const along=(px-lon)*z*(camera.labelRight?1:-1);
          const gap=Math.max(Math.abs(py-lat)*z-45,110-along,
            along-(350+30*cities[camera.id].length));
          ctx.globalAlpha=Math.min(.78,Math.max(.035,gap/75)) * (voted.has(id) ? .24 : 1);
        }
        const pearl=ctx.createRadialGradient(px-radius*.22,py-radius*.22,0,px,py,radius*1.85);
        pearl.addColorStop(0,'#fff');pearl.addColorStop(.36,'#f2faff');
        pearl.addColorStop(.47,'#bcdcff');pearl.addColorStop(.53,'#6daaff80');
        pearl.addColorStop(1,'#418bff00');
        ctx.fillStyle=pearl;ctx.beginPath();ctx.arc(px,py,radius*1.85,0,Math.PI*2);ctx.fill();
        ctx.globalAlpha=1;
        if(glints&&!voted.has(id)){
          glints.beginPath();glints.arc(px,py,Math.max(radius,3.4/scale),0,Math.PI*2);glints.fill();
        }
      }
    }
  }

  return Object.freeze({locations:Object.freeze(locations),cities:Object.freeze(cities),
    project,camera,paint,preload,surroundings,lightMask,lightBounds,inset});
});
