(function(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ESCMalmoV2Map = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';
  // bSGDzc_eVnI, f1043–1236. The city and outlines use the same camera.
  const frame = 1001 / 30, first = 1043, last = 1236;
  const unit = n => n / 19.2 + 'cqw';
  const cityNames = {dk:'Copenhagen'};
  const cityName = (voter,geo) => cityNames[voter.id] || geo.cities[voter.id] || voter.name;
  let active, outlines, pending;

  // Reuse the project's Natural Earth paths. Parse once, then paint a wide
  // and a close plate once per country. The moving camera never re-strokes
  // the coastline and the close view doesn't magnify a small bitmap.
  function preload() {
    if (typeof fetch !== 'function' || typeof Path2D !== 'function') return Promise.resolve(null);
    return outlines ||= fetch('backgrounds/liverpool-v2-map.svg?v=20261209-v2-flow')
      .then(response => response.text())
      .then(svg => {
        // The reference opens on Europe with clear Atlantic space to
        // the west of Iceland. Keep North America and Greenland on a
        // separate layer for contests that include those delegations.
        const main=[],west=[];
        for(const [,d,x,y] of svg.matchAll(/<path d="(M([\d.]+),([\d.]+)[^"]*)"/g)){
          const northAtlantic = (x<1540 && y<1430) || (x<1700 && y<850);
          (northAtlantic ? west : main).push(d);
        }
        return {main:new Path2D(main.join('')),west:new Path2D(west.join(''))};
      })
      .catch(() => { outlines = null; return null; });
  }

  // Work in 1920 × 1080 face coordinates. One camera drives both levels
  // of coastline detail, the city marker and the flag. In the source the
  // first movement is a slow pan, followed by a single 25-frame push.
  const cameraKeys = [
    [1061,1235.6,452.5,1.605],
    [1078,1216.5,452.4,1.605,'cubic-bezier(.27935,0,.73048,1)'],
    [1103,1591.1,623.7,7.23],
    [last,1480,623.7,7.23]
  ];
  const wide = [1180,500,1.43], detail = [1450,560,4.35];
  function cameraTrack(region,camera) {
    const keys=camera?.frames || cameraKeys;
    return keys.map(([at,x,y,scale,easing]) => {
      const k = region ? scale / region[2] : 1;
      const tx = region ? x - region[0]*k : x;
      const ty = region ? y - region[1]*k : y;
      return [at, {transform:'translate3d('+unit(tx)+','+unit(ty)+',0) scale('+k+')'}, easing];
    });
  }

  function draw(canvas, paths, geo, point, region, voters, glints, close) {
    const [x,y,scale] = region, ctx = canvas.getContext('2d');
    if (!ctx || typeof ctx.arc !== 'function') return;
    const density = canvas.width / 1920;
    const extra = (canvas.height / density - 1080) / 2;
    const dx = x - point[0] * scale, dy = y + extra - point[1] * scale;
    const locations = voters?.length ? voters.map(v=>geo.locations[v.id]).filter(Boolean) : Object.values(geo.locations);
    const europe=point[0]>=1540 && point[0]<2320 && point[1]<1500 &&
      !locations.some(([lon,lat])=>lon < -26 && lat > 34);
    // The close plate dissolves over the wide one. Give it a solid
    // backing so the shared coastline stays opaque through the dissolve.
    if (close) {
      ctx.fillStyle=geo.ocean || '#1e2135';
      ctx.fillRect(0,0,canvas.width,canvas.height);
    }
    ctx.strokeStyle = '#534acb';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 1.12;
    for (const shift of [-3600,0,3600]) {
      const left = dx + shift * scale;
      if (left > 1920 || left + 3600 * scale < 0) continue;
      ctx.setTransform(scale*density,0,0,scale*density,left*density,dy*density);
      if (paths) {
        ctx.stroke(paths.main);
        if(!europe) ctx.stroke(paths.west);
      }
      if(glints){
        const k=glints.canvas.width/1920;
        glints.setTransform(scale*k,0,0,scale*k,left*k,dy*k);
        glints.fillStyle='#f3f0ff';
      }
      for (const location of locations) {
        const [lon,lat] = geo.project(...location);
        if (left + lon * scale < -30 || left + lon * scale > 1950 ||
            dy + lat * scale < -30 || dy + lat * scale > 1110 + 2*extra) continue;
        const radius=3.05;
        const dot=ctx.createRadialGradient(lon-.7,lat-.7,.3,lon,lat,3.05);
        dot.addColorStop(0,'#ececfc');
        dot.addColorStop(.85,'#d5d5f0');
        dot.addColorStop(1,'#bbb6ed33');
        ctx.fillStyle=dot;
        ctx.beginPath();
        ctx.arc(lon,lat,radius,0,Math.PI*2);
        ctx.fill();
        if(glints){
          glints.beginPath();
          glints.arc(lon,lat,4.55,0,Math.PI*2);
          glints.fill();
        }
      }
    }
  }

  // Draw at most one upcoming map, while the previous result is held.
  // A live turn takes ownership of those exact canvases (no bitmap copy).
  // Previews, restarts and rapid advances can also take a half-built set.
  function sheets(voter,geo,voters) {
    const camera=geo.camera(voter.id);
    if(!camera)return null;
    // The close plate will reach 1.66x magnification. Retain the full
    // 3200px master on HiDPI and downsample only for smaller viewports.
    const pixels=(window.innerWidth||1920)*(window.devicePixelRatio||1);
    const ratio=Math.min(1,Math.max(.5,Math.ceil(pixels/240)/8));
    return {id:voter.id,geo,voters,camera,ratio};
  }
  function build(sheet,region,paths) {
    const close=region===(sheet.camera.detail||detail),key=close?'detail':'wide';
    if(sheet[key])return;
    const canvas=width=>{
      const el=document.createElement('canvas');
      el.className='mv2-map-plate';
      el.width=Math.round(width*sheet.ratio);
      el.height=Math.round(el.width*(sheet.aspect||9/16));
      return el;
    };
    const plate=sheet[key]=canvas(close?3200:2304);
    const glow=close?null:(sheet.glow=canvas(1600));
    draw(plate,paths,sheet.geo,sheet.camera.point,region,sheet.voters,glow?.getContext('2d'),close);
  }
  const idle=fn=>typeof requestIdleCallback==='function'?requestIdleCallback(fn,{timeout:450}):setTimeout(fn,32);
  function prepare(voter,geo,voters) {
    if(!voter||typeof Path2D!=='function'){pending=null;return;}
    if(pending?.id===voter.id&&pending.voters===voters)return;
    const sheet=pending=sheets(voter,geo,voters);
    if(!sheet)return;
    preload().then(paths=>{
      if(!paths||pending!==sheet)return;
      idle(()=>{
        if(pending!==sheet)return;
        build(sheet,wide,paths);
        idle(()=>{if(pending===sheet)build(sheet,detail,paths);});
      });
    });
  }

  function child(parent, name, tag = 'div') {
    const node = document.createElement(tag);
    node.className = 'mv2-' + name;
    parent.append(node);
    return node;
  }

  function clear() {
    if (!active) return;
    active.replaceChildren();
    active = null;
  }


  // Four measured edges describe a plane more reliably than a guessed
  // rotation. At the fold the host's right edge and map's left edge coincide.
  function plane(x, right, h, far, width=1920, height=1080, origin=0, dy=0, pinRight=false) {
    const q=pinRight?h/far:far/h;
    const angle=(pinRight?-1:1)*Math.atan(2300*(1-q)/(right-x));
    const anchor=pinRight?right-width:x;
    return 'translate3d('+unit(anchor-origin)+','+unit(dy)+',0) perspective('+unit(2300)+') rotateY('+
      angle+'rad) scale('+(right-x)/(q*width*Math.cos(angle))+','+(pinRight?far:h)/height+')';
  }

  // Both pictures turn through the same hinge. In the fastest interval
  // it travels 824px in a source frame. Project both faces together at
  // quarter frames to keep the edge attached at 60/120 Hz and slow pace.
  // Left edge, left height, shared edge, seam height, right edge, right height.
  const hinge=[
    [1061,83,818,1584,940,1585,590],[1062,68,800,1511,952,1622,594],
    [1063,56,764,1373,978,1686,620],[1064,232,620,549,978,1862,764],
    [1065,297,611,411,952,1850,800],[1066,338,600,345,932,1835,820]
  ];
  const hingeKeys=hinge.flatMap((pose,i)=>i===hinge.length-1?[pose]:
    [0,.25,.5,.75].map(t=>pose.map((n,j)=>n+t*(hinge[i+1][j]-n))));

  // ASC uses one hinge for the card and map. Match its incoming and
  // outgoing velocities in master pixels per frame. Easing to zero here
  // made the map stop, then jump 49px on its first frame without the card.
  const interpolate=(a,b,from,to,span,t)=>
    a+(b-a)*t*t*(3-2*t)+span*t*(1-t)*((1-t)*from-t*to);
  // Follow the measured edges through each pose. A shared tangent
  // prevents the outside edges snapping direction in mid-turn. At a
  // reversal the speed reaches zero instead of overshooting the frame.
  function curve(keys,start,end) {
    const rates=keys.slice(1).map((b,i)=>{
      const a=keys[i];
      return b.map((value,j)=>(value-a[j])/(b[0]-a[0]));
    });
    const tangent=keys.map((key,i)=>{
      if(!i)return start || rates[0];
      if(i===rates.length)return end || rates.at(-1);
      return rates[i].map((v,j)=>{
        const u=rates[i-1][j];
        return u*v>0 ? 2*u*v/(u+v) : 0;
      });
    });
    return x=>{
      const i=Math.max(0,keys.findIndex(key=>key[0]>=x)-1);
      const a=keys[i],b=keys[i+1],span=b[0]-a[0];
      return a.map((v,j)=>j?interpolate(v,b[j],tangent[i][j],tangent[i+1][j],span,(x-a[0])/span):x);
    };
  }
  const seamIn=(1584-1669)/2; // f1058–1060, right edge of the departing card
  const seamOut=294-(345-2); // f1070–1071, left edge under the 2px overlap
  const folded=curve(hinge.map(([,x,h,seam,far,right,back])=>[-seam,x,h,far,right,back]));
  const capitalFold=Array.from({length:41},(_,i)=>{
    const seam=interpolate(1584,345,seamIn,seamOut,10,i/40);
    const [,x,h,far,r,back]=folded(-seam);
    return [1060+i/4,x,h,seam,far,r,back];
  });

  // Continue the final hinge tangent through the measured settling
  // poses. Fit all four projected edges before converting them to CSS.
  const capitalTurn=capitalFold.map(([at,,,seam,h,r,far])=>[at,seam-2,r,h,far]);
  {
    const settle=[capitalTurn.at(-1),[1071,294,1811,914,836],
      [1073,229,1774,896,861],[1075,192,1754,886,872]];
    const full=[1097,0,1920,1080,1080];
    const rates=settle.map((key,i)=>key.map((value,j)=>{
      if(!j)return 1;
      if(!i){
        const edge=[0,3,5,4,6][j];
        const a=hinge.at(-2),b=hinge.at(-1);
        return seamOut*(b[edge]-a[edge])/(b[3]-a[3]);
      }
      // The outgoing margin curve has an initial slope of 0.2 / 22.
      if(i===settle.length-1)return (full[j]-value)*.2/(full[0]-key[0]);
      const a=settle[i-1],b=settle[i+1];
      return (b[j]-a[j])/(b[0]-a[0]);
    }));
    settle.slice(1).forEach((b,i)=>{
      const a=settle[i],span=b[0]-a[0];
      for(let n=1;n<=span*4;n++){
        capitalTurn.push(a.map((v,j)=>interpolate(v,b[j],rates[i][j],rates[i+1][j],span,n/(4*span))));
      }
    });
    for(let f=1076;f<=1097;f++){
      const t=(f-1075)/22,k=(1-t)**2*(1+1.8*t);
      capitalTurn.push([f,192*k,1920-166*k,1080-194*k,1080-208*k]);
    }
  }

  function track(clock,node,keys) {
    const end=keys[keys.length-1][0];
    if (keys[0][0]>first) keys.unshift([first,keys[0][1]]);
    Object.assign(node.style,keys[0][1]);
    return clock.animate(node,keys.map(([at,styles,easing='linear'])=>({offset:(at-first)/(end-first),easing,...styles})),
      {duration:(end-first)*frame,easing:'linear',commitStyles:false});
  }

  const departure=[
    [1043,5,1914,1074,1074],[1046,25,1894,1052,1052],
    [1048,49,1865,1018,1018],[1050,108,1797,946,950],
    [1052,146,1746,894,904],[1054,149,1722,866,894],
    [1056,139,1698,854,896],[1058,121,1669,842,912],
    [1060,97,1619,828,926]
  ];

  // Studio's full-frame identification turns on the same edge as the
  // incoming map. Establish the front face at time zero, including on seek.
  const exitCard=curve([[first,0,1920,1080,1080],...departure.slice(1,-1),[1060,83,1584,818,940]],
    [1,0,0,0,0],[1,...[1,3,2,4].map(j=>seamIn*(hinge[1][j]-hinge[0][j])/(hinge[1][3]-hinge[0][3]))]);
  const withdrawing=Array.from({length:34},(_,i)=>exitCard(first+i/2));
  function turnCard(node,clock){
    const poses=[...withdrawing,
      ...capitalFold.map(([at,x,h,seam,far])=>[at,x,seam,h,far])]
      .map(([at,x,right,h,far])=>[at,{
        transform:plane(x,right,h,far,1920,1080,0,0,true),opacity:1
      }]);
    poses.push([1071,{...poses.at(-1)[1],opacity:0}]);
    return track(clock,node,poses);
  }

  // On return the portrait arrives five frames before the hosts, who now
  // occupy a shallow crop of the same feed. The labels follow the small votes.
  const panelsActive = new WeakMap();
  async function panels(host,side,progress,clock) {
    const tasks=[], saved=new Map();
    const field=document.getElementById('mv2Lights');
    const cue=(node,keys)=>{
      if (!node) return;
      if (!saved.has(node)) saved.set(node,{});
      const styles=saved.get(node);
      for (const key of Object.keys(keys[0][1])) styles[key]=node.style[key] || '';
      tasks.push(track(clock,node,keys));
    };
    const video=host.querySelector('video');
    const wash=child(document.getElementById('broadcast'),'map-wash');
    host.classList.add('mv2-presenting');
    panelsActive.set(host,wash);
    try {
      tasks.push(window.ESCMalmoV2Lights.play(field,clock,'open'));
      cue(wash,[[1043,{opacity:0}],[1076,{opacity:0}],[1084,{opacity:1}],
        [1098,{opacity:0}],[1225,{opacity:0}],[1249,{opacity:.37}],[1274,{opacity:0}]]);
      const hostPose=(at,x,r,h,far,centre=540,edge=0,opacity=1)=>[at,{
        transform:plane(x,r,h,far,1183,445,144,centre-305.5-(at>1200?(far-h)/2:0),true),opacity,
        boxShadow:unit(edge)+' 0 0 #2051ea'
      }];
      cue(host,[
        ...departure.map(pose=>hostPose(...pose)),
        ...hingeKeys.map(([at,x,h,seam,far])=>hostPose(at,x,seam,h,far)),
        hostPose(1067,339,346,600,932,540,0,0),
        hostPose(1235,-1240,-79,368,404,334,55,0),hostPose(1236,-1240,-79,368,404,334,55),
        hostPose(1237,-536,514,362,427,346,41),hostPose(1238,-365,722,381,432,335,32),
        hostPose(1239,-265,842,388,436,333,25),hostPose(1240,-190,927,398,440,327,20),
        hostPose(1241,-133,995,406,442,323,15),hostPose(1242,-86,1049,414,443,320,11),
        hostPose(1243,-47,1095,419,443,318,8),hostPose(1244,-14,1133,423,443,315,6),
        hostPose(1245,15,1166,428,444,312,4),hostPose(1247,53,1217,434,444,309,2),
        hostPose(1249,83,1255,439,444,307),hostPose(1252,114,1292,442,445,306),
        hostPose(1255,134,1314,444,445,305.5),hostPose(1261,144,1327,445,445,305.5)
      ]);
      cue(video,[[1068,{transform:'scaleY(.66875)'}],[1069,{transform:'translateY(-10.275%)'}]]);
      const sidePose=(at,x,r,h,far,edge)=>[at,{
        transform:plane(x,r,h,far,454,834,1380),boxShadow:unit(-edge)+' 0 0 #4137cc'
      }];
      cue(side,[
        sidePose(1231,1980,2300,604,578,40),sidePose(1232,1793,2146,715,675,32),
        sidePose(1233,1638,2048,796,765,24),sidePose(1234,1578,2002,810,790,19),
        sidePose(1235,1537,1975,818,802,16),sidePose(1236,1504,1941,820,811,13),
        sidePose(1237,1478,1919,823,817,11),sidePose(1238,1460,1903,826,821,9),
        sidePose(1240,1430,1877,829,825,6),sidePose(1243,1402,1851,832,830,3),
        sidePose(1247,1385,1838,833,832,1),sidePose(1251,1380,1834,834,834,0)
      ]);
      // Right-aligned labels open at the picture edge. Lettering rises
      // from below and settles after the blue strip has reached its width.
      for (const [node,at] of [[side,1324],[host,1327]]) {
        cue(node.querySelector('.mv2-locator'),[[0,100],[1,95],[3,79],[5,62],[9,33],[14,10],[20,0]]
          .map(([t,p])=>[at+t,{clipPath:'inset(0 0 0 '+p+'%)'}]));
        cue(node.querySelector('.mv2-place-name'),[[1,155,1.2],[4,91,1.2],[6,35,1.19],[9,8,1.17],[12,0,1.12],[16,0,1.04],[22,0,1]]
          .map(([t,y,k])=>[at+t,{transform:'translateY('+y+'%) scaleX('+k+')'}]));
      }
      cue(progress,[[1315,100],[1322,94],[1326,79],[1327,50],[1328,21],[1332,6],[1342,0]]
        .map(([t,p])=>[t,{clipPath:'inset(0 0 0 '+p+'%)'}]));
      cue(progress.querySelector('i'),[[1339,{opacity:0,transform:'rotate(-195deg) scale(.05)'}],
        [1346,{opacity:1,transform:'rotate(-30deg) scale(1)'}],[1353,{opacity:1,transform:'rotate(0deg) scale(1)'}]]);
      cue(progress.querySelector('span'),[[1342,{opacity:0,transform:'translate(12%,65%)'}],
        [1348,{opacity:.65,transform:'translate(5%,5%)'}],[1353,{opacity:1,transform:'translate(0%,0%)'}]]);
      return !(await Promise.all(tasks)).includes(false);
    } finally {
      wash.remove();
      if (panelsActive.get(host)===wash) {
        panelsActive.delete(host);
        host.classList.remove('mv2-presenting');
        for (const [node,styles] of saved) Object.assign(node.style,styles);
      }
    }
  }

  // The first glint crosses each strip from bottom to top, taking the
  // blue face through white to the delegation colour. Its nine edges
  // travel a frame apart. The shorter city strip has seven edges.
  function lightPass(parent, play, peak, count, accent) {
    const colour = child(parent,'map-colour');
    colour.style.setProperty('--mv2-country',accent);
    for (let i=0;i<count;i++) {
      const strip = child(colour,'map-strip','i');
      const mid = peak+i;
      play(strip, [[mid-5.5,{transform:'translateY(0%)'}],
        [mid,{transform:'translateY(-40%)'}],[mid+5.5,{transform:'translateY(-80%)'}]]);
    }
    return colour;
  }

  // Increase tracking on entry without stretching the glyphs themselves.
  // Each letter keeps its final advance in the flex line. The title box
  // therefore has the same size before, during and after the animation.
  function lettering(parent,text,play,isCity,asc,mirror=false) {
    const ink=child(parent,'map-ink','span');
    const chars=Array.from(text.normalize('NFC').toUpperCase());
    const size = isCity ? 45 : asc ? 106 : 112;
    const spacing = isCity ? .045 : .076;
    const ctx=document.createElement('canvas').getContext('2d');
    let width=0;
    if (ctx?.measureText) {
      ctx.font=asc?'500 100px BaselSans,Arial,sans-serif':'100px ESC2011Adventor, Malmo24, sans-serif';
      for(const ch of chars) width+=ctx.measureText(ch).width/100;
    } else width=chars.length*.8;
    const tall=parent.closest?.('.mv2-tall');
    const limit=tall&&isCity?790:isCity?1060:1440;
    const fit=Math.min(size,limit/(width+spacing*chars.length));
    // Keep the readable part of the arriving word inside its strip.
    // During the rise the city expands left and the country expands right.
    const rest=fit*(width+spacing*(chars.length-1));
    const pad=isCity?37:Math.max(66,(740-rest)/2);
    const extra=Math.min(isCity?.17:.18,(pad-2)/(fit*Math.max(1,chars.length-1)));
    ink.style.fontSize=unit(fit);
    ink.style.columnGap=spacing+'em';
    const spacingKeys=isCity ? [[1105,1],[1111,.94],[1114,.80],[1116,.51],[1118,.24],[1121,.07],[1127,0]]
      : [[1046,1],[1051,.92],[1053,.79],[1054,.51],[1055,.25],[1058,.10],[1062,.035],[1067,0]];
    chars.forEach((ch,i)=>{
      const letter=child(ink,'map-letter','span');
      letter.textContent=ch;
      const step=(isCity && !mirror ? i+1-chars.length : i)*extra;
      if (step) play(letter,spacingKeys.map(([at,k])=>[at,{transform:'translateX('+(step*k)+'em)'}]));
    });
    const rise=isCity ? [[1098,79],[1102,69],[1104,59],[1105,34],[1106,10],[1108,3],[1112,0]]
      : [[1043,144],[1045,107],[1046,97],[1047,82],[1048,25],[1049,14],[1050,8],[1052,2],[1055,0]];
    play(ink,rise.map(([at,dy])=>[at,{transform:'translateY('+unit(dy)+')'}]));
  }

  // Atlantic City. Only the painted geography scales. The pin and the
  // caption move in screen pixels, so an island zoom cannot inflate them.
  function capitalLights(node,play) {
    play(node,[[1070,0],[1074,.24],[1078,.9],[1081,.98],[1084,.85],[1086,.12],[1090,0]]
      .map(([f,opacity])=>[f,{opacity}]));
  }

  function capitalScene(face,sheet,play) {
    const {camera,geo,ratio,aspect,voters}=sheet;
    const plates=[];
    camera.plates.forEach(({region,at,until},index)=>{
      const layer=child(face,'map-plate');
      const frames=cameraTrack(region,{frames:camera.frames.filter(([f])=>f>=at && f<=until)});
      play(layer,frames);
      const opacity=index?[[at,0],[at+5,1]]:[[at,1]];
      if(until<last)opacity.push([until,1],[until+.1,0]);
      if(opacity.length>1)play(layer,opacity.map(([f,value])=>[f,{opacity:value}]));

      const canvas=child(layer,'map-plate','canvas');
      // Size the close plate for its actual on-air magnification. Keep
      // 16:9 edges integral at all eight backing scales and reserve the
      // extra pixels for the middle of long pushes and for the hold.
      const close=until===last;
      let pixels=close?3200:2304;
      if(!aspect){
        const factor=camera.frames.at(-1)[3]/region[2];
        if(close)pixels=Math.min(4096,Math.max(pixels,128*Math.ceil(1920*factor/128)));
        else pixels=index?3072:2560;
      }
      canvas.width=Math.round(pixels*ratio);
      canvas.height=Math.round(canvas.width*(aspect||9/16));
      let glow;
      if(!index){
        glow=child(layer,'map-plate','canvas');
        glow.width=Math.round(1600*ratio);
        glow.height=Math.round(glow.width*(aspect||9/16));
        capitalLights(glow,play);
        // Colour is baked into each plate. A fullscreen filter here
        // forced the browser to rasterize it again during the zoom.
      }
      const light=until===last && child(layer,'map-sheen');
      if(light){
        // A blue fold from Atlantic City's tide moves through the state,
        // clipped at the coastline. The other states stay on the matte plate.
        const silk=child(light,'map-silk');
        Object.assign(silk.style,geo.lightBounds(camera,region));
        play(silk,[[1093,{transform:'translate3d(-9%,7%,0)'}],
          [last,{transform:'translate3d(9%,-7%,0)'}]]);
        const sweep=child(light,'map-reflection');
        play(sweep,[[1098,{transform:'translateX(-105%)'}],
          [1126,{transform:'translateX(105%)'}]]);
      }
      plates.push({layer,region,canvas,glow,light});
    });
    Promise.all([geo.surroundings(),geo.preload()]).then(([context,outlines])=>{
      if(!face.isConnected)return;
      const {light,region}=plates.at(-1);
      light.style.maskImage=geo.lightMask(camera,region)||'linear-gradient(transparent,transparent)';
      const draw=({canvas,region,glow})=>
        geo.paint(canvas.getContext('2d'),context,outlines,camera,region,voters,glow?.getContext('2d'));
      // Normal playback prepares a plate at a time under the opening
      // card. A scrub or resize can start on the close shot. In that
      // case draw its visible levels before presenting the frame.
      requestAnimationFrame(()=>{
        if(!face.isConnected)return;
        let waiting=plates;
        if(getComputedStyle(face).opacity!=='0'){
          const visible=plates.filter(({layer})=>getComputedStyle(layer).opacity!=='0');
          visible.forEach(draw);
          waiting=plates.filter(plate=>!visible.includes(plate));
        }
        const next=()=>{
          if(!face.isConnected||!waiting.length)return;
          const paint=()=>{
            if(!face.isConnected)return;
            draw(waiting.shift());
            next();
          };
          if(window.requestIdleCallback)window.requestIdleCallback(paint,{timeout:48});
          else setTimeout(paint,0);
        };
        next();
      });
    });
  }

  function beacon(marker, play, asc) {
    // The white disc fills first. The purple centre grows through it, then
    // two alternating waves overlap so the outer halo never flashes off.
    const ring=child(marker,'map-ring');
    const core=child(ring,'map-core');
    const shell=[[1103,0],[1104,7],[1105,17],[1106,26],[1107,29]];
    play(ring,shell.map(([f,r])=>[f,{transform:'scale('+r/29+')'}]));
    const radius=[[1107,0],[1108,2],[1111,5],[1114,10],[1116,15],[1118,23],[1119,29]];
    const colour=[[1118,{backgroundColor:'#fff'}],[1119,{backgroundColor:'#9189ec'}]];
    const pulses=[[],[]];
    for(let beat=1119,i=0;beat<=last;beat+=15,i++) {
      const wave=pulses[i%2];
      for(const [t,r,opacity] of [[0,29,.94],[1,42,.87],[3,52,.75],[5,57,.66],[8,60,.56],[15,64,.26],[21,66,0]]) {
        wave.push([beat+t,{opacity,transform:'scale('+r/60+')'}]);
      }
      wave.push([beat+22,{opacity:0,transform:'scale(.48)'}]);
      if(!asc){
        radius.push([beat+.1,0],[beat+5,4],[beat+10,12],[beat+13,20],[beat+15,29]);
        colour.push([beat+14.9,{backgroundColor:'#c9c6fa'}],[beat+15,{backgroundColor:'#9189ec'}]);
      }
    }
    for(const wave of pulses){
      const pulse=child(marker,'map-pulse');
      play(pulse,[[wave[0][0]-1,{opacity:0,transform:'scale(.48)'}],...wave.filter(([f])=>f<=last)]);
    }
    // ASC holds the star at full size once it forms. Only the outer
    // wavefronts pulse so the star never blinks off the map.
    if(!asc)play(ring,colour.filter(([f])=>f<=last));
    play(core,radius.filter(([f])=>f<=last).map(([f,r])=>[f,{transform:'scale('+r/29+')'}]));
  }

  // Keep the flag hue through the end of the light pass. Very light
  // colours need a deeper value behind the white lettering.
  function captionColour(palette) {
    const tones=palette.filter(c=>/^#[0-9a-f]{6}$/i.test(c)).map(hex=>{
      const [r,g,b]=hex.slice(1).match(/../g).map(x=>parseInt(x,16));
      return {hex,luma:.213*r+.715*g+.072*b};
    });
    const ink=tones.find(t=>t.luma>23 && t.luma<155) || tones.find(t=>t.luma>23 && t.luma<220) || tones[0];
    if (!ink) return '#4328b6';
    const fraction=Math.min(.92,98/Math.max(1,ink.luma));
    return 'color-mix(in srgb,'+ink.hex+' '+(100*fraction)+'%,#171624)';
  }

  function worldScene(face,sheet,play,root,target) {
    const {camera}=sheet;
    const overview=camera.wide||wide, zoomed=camera.detail||detail;
    // Use the very same clock for prepainted and cold starts. On an
    // immediate start insert the wide view first, then rasterize the close
    // view separately before the zoom. Never attach to a cancelled turn.
    function mount(region,paths) {
      if((target ? root.isConnected===false : active!==root)||root.children[0]!==face)return;
      build(sheet,region,paths);
      if(region===overview){
        widePlate.append(sheet.wide);glow.append(sheet.glow);
      }else detailPlate.append(sheet.detail);
    }
    const widePlate=child(face,'map-plate'),glow=child(face,'map-plate'),detailPlate=child(face,'map-plate');
    if(sheet.detail){
      mount(overview);mount(zoomed);
    }else preload().then(paths=>{
      mount(overview,paths);
      if(typeof Path2D==='function')setTimeout(()=>mount(zoomed,paths),0);
      else mount(zoomed,paths);
    });
    play(glow,cameraTrack(overview,camera));
    capitalLights(glow,play);
    play(widePlate,cameraTrack(overview,camera));
    play(detailPlate,cameraTrack(zoomed,camera));
    play(widePlate,[[1080,{filter:'saturate(.36) brightness(1.68)'}],
      [1082,{filter:'none'}]]);
    play(detailPlate, [[1093,{opacity:0}],[1098,{opacity:1}]]);
    play(widePlate, [[1098,{opacity:1}],[1099,{opacity:0}]]);
  }

  // Both shows use the same title, city, beacon and reveal clock.
  function captions(face,heading,sheet,voter,flagSrc,play,colours) {
    const {camera,geo}=sheet;
    const asc=!!camera.plates;
    // Keep the large map unmasked for the camera turn and push. The
    // gradient is only needed for the ten frames of the outgoing wipe.
    play(face, [[1225,{maskImage:'none',maskPosition:'0% 100%'}],
      [1226,{maskImage:'linear-gradient(transparent 40%,#000 60%)',maskPosition:'0% 100%'}],[1230,{maskPosition:'0% 63%'}],
      [1233,{maskPosition:'0% 25%'}],[last,{maskImage:'linear-gradient(transparent 40%,#000 60%)',maskPosition:'0% 0%'}]]);

    const marker = child(face,'map-marker');
    marker.dataset.longitude = String(camera.location[0]);
    marker.dataset.latitude = String(camera.location[1]);
    play(marker,cameraTrack(null,camera));
    if(camera.labelRight)marker.classList.add('asc-label-right');
    beacon(marker,play,asc);
    const title = child(marker,'map-place');
    const flag = child(title,'map-flag','img');
    if(asc){
      window.ESCFlags?.frameASC(flag,voter.id);
      // Swing out of the caption rather than floating beside it.
      flag.style.transformOrigin=camera.labelRight?'left center':'right center';
    }
    flag.src = flagSrc;
    flag.alt = '';
    const city = child(title,'map-city');
    const accent = asc ? '#ce123a' : voter.id==='dk' ? '#bd2544' : captionColour(colours);
    const curtain=lightPass(heading,play,1059.5,9,accent);
    lightPass(city,play,1113.5,7,accent);
    lettering(heading,asc && voter.id==='us-dc'?'District of Columbia':voter.name,play,false,asc);
    lettering(city,cityName(voter,geo),play,true,asc,asc && camera.labelRight);

    play(heading,[[1043,asc?100:96],[1044,93],[1045,89],[1046,83],[1047,50],[1048,18],
      [1050,7],[1053,2],[1056,0],[1151,0],[1152,3],[1153,5],[1154,7],
      [1155,11],[1156,18],[1157,50],[1158,83],[1159,90],[1160,94],[1161,97],[1165,100]]
      .map(([f,p])=>[f,{clipPath:'inset('+p+'% 0 0)'}]));
    play(curtain,[[1151,0],[1152,4],[1153,23],[1154,52],[1155,82],[1156,99],[1157,100]]
      .map(([f,p])=>[f,{transform:'translateY('+p+'%)'}]));
    // A 120px blue panel opens from its right edge and contracts to 90px.
    // Retract the flag separately, before the caption folds back to the pin.
    // On a fractional device pixel a zero-width inset can still leave a
    // lit hairline. Hide the city until its strip actually starts to open.
    if(asc)play(title,[[1098,{opacity:0}],[1099,{opacity:1}],[1190,{opacity:1}],[1193,{opacity:0}]]);
    play(city,[[1098,0,8],[1099,6,5],[1100,18,0],[1101,30,0],[1102,41,0],
      [1103,52,1],[1104,63,2],[1105,71,4],[1106,79,6],[1107,86,8],[1108,91,10],
      [1109,95,11],[1111,99],[1112,100],[1181,100],[1184,98],[1186,90],[1187,79],
      [1188,17],[1189,6],[1190,2],[1193,0]]
      .map(([f,width,crop=12.5])=>{
        const edge=(100-width)+'%';
        const sides=camera.labelRight?[edge,'0']:['0',edge];
        return [f,{clipPath:'inset('+crop+'% '+sides[0]+' '+crop+'% '+sides[1]+')'}];
      }));
    play(flag,[[1117,0],[1118,.14],[1119,.30],[1120,.50],[1121,.71],[1122,.87],[1123,.97],[1124,1],
      [1181,1],[1182,.86],[1183,.64],[1184,.39],[1185,.16],[1186,0]]
      .map(([f,k])=>[f,{transform:'scale('+k+')'}]));
  }

  // Studio records these same keyframes onto its own timeline. Its detached
  // scene must never clear a live map or consume a preloaded jury.
  async function open(voter, clock, geo, colours, flagSrc, voters, target) {
    if (!target) clear();
    const root = target || document.getElementById('mv2Map');
    const sheet=!target&&pending?.id===voter.id&&pending.voters===voters?pending:sheets(voter,geo,voters);
    if (!target) pending=null;
    if(!root||!sheet)return true;
    const {camera}=sheet;
    if(camera.plates && root.clientWidth){
      const pixels=root.clientWidth*(window.devicePixelRatio||1);
      sheet.ratio=Math.min(1,Math.max(.5,Math.ceil(pixels/240)/8));
    }
    // A tall preview or phone has more sky and coast above and below the
    // central framing. Keep the original horizontal projection and pin.
    if(target&&root.clientWidth&&root.clientHeight>root.clientWidth){
      sheet.aspect=root.clientHeight/root.clientWidth;
      // Bound the close plate to 4 MP on a high-density portrait screen.
      sheet.ratio=Math.min(sheet.ratio,Math.sqrt(4e6/sheet.aspect)/3200);
      root.classList.add('mv2-tall');
    }
    const face = child(root,'map-face'), heading = child(root,'map-heading');
    if (!target) active = root;
    const tasks = [];
    const play=(node,keys)=>tasks.push(track(clock,node,keys));

    // The narrow edge of the map is visible two frames before the
    // hosts turn away. Hold the wide geographic view until the push.
    // Two master pixels under the foreground keep the background out
    // of the antialiased join as the host and map trade places.
    const turn = camera.plates?capitalTurn:[
      ...hingeKeys.map(([at,,,seam,h,r,far])=>[at,seam-2,r,h,far]),
      [1067,302,1821,918,830],[1068,272,1808,908,840],
      [1070,235,1786,898,852],[1072,212,1770,892,864],[1075,192,1754,886,872],
      [1080,176,1745,882,882],[1083,169,1751,888,888],[1086,158,1762,900,900],
      [1089,138,1782,924,924],[1090,128,1792,936,936],[1091,112,1808,955,955],
      [1092,86,1834,984,984],[1093,50,1870,1024,1024],[1094,27,1894,1048,1048],
      [1095,13,1908,1066,1066],[1096,4,1916,1076,1076],[1097,0,1920,1080,1080]];
    play(face,turn.map(([f,x,right,h,far],i)=>[f,{opacity:i?1:0,transform:plane(x,right,h,far)}]));
    if(camera.plates)capitalScene(face,sheet,play);
    else worldScene(face,sheet,play,root,target);
    captions(face,heading,sheet,voter,flagSrc,play,colours);
    try {
      const result = await Promise.all(tasks);
      // Switching themes detaches this view. Only cancellation of the
      // playback clock should abort the ballot's score handoff.
      return !result.includes(false);
    } finally {
      if (!target && root.children[0] === face) clear();
    }
  }
  return Object.freeze({open,panels,clear,prepare,preload,cityName,plane,cameraTrack,turnCard});
});
