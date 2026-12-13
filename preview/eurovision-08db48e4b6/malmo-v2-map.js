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
  let active, outlines;

  // Reuse the project's Natural Earth paths. Parse once, then paint a wide
  // and a close plate once per country. The moving camera never re-strokes
  // the coastline and the close view doesn't magnify a small bitmap.
  function preload() {
    if (typeof fetch !== 'function' || typeof Path2D !== 'function') return Promise.resolve(null);
    return outlines ||= fetch('backgrounds/liverpool-v2-map.svg?v=20261209-v2-flow')
      .then(response => response.text())
      .then(svg => new Path2D(Array.from(svg.matchAll(/<path d="([^"]+)"/g), m => m[1]).join('')))
      .catch(() => { outlines = null; return null; });
  }

  function draw(canvas, path, geo, point, region, close, voters) {
    const [x,y,scale] = region, ctx = canvas.getContext('2d');
    if (!ctx || typeof ctx.arc !== 'function') return;
    const dx = x - point[0] * scale, dy = y - point[1] * scale;
    ctx.fillStyle = '#1e2035';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.strokeStyle = close ? '#5046b8' : '#928dce';
    ctx.lineJoin = 'round';
    ctx.lineWidth = close ? 1.1 : .92;
    for (const shift of [-3600,0,3600]) {
      const left = dx + shift * scale;
      if (left > canvas.width || left + 3600 * scale < 0) continue;
      ctx.setTransform(scale,0,0,scale,left,dy);
      if (path) ctx.stroke(path);
      ctx.fillStyle = '#e6e4fb';
      const locations = voters?.length ? voters.map(v=>geo.locations[v.id]).filter(Boolean) : Object.values(geo.locations);
      for (const location of locations) {
        const [lon,lat] = geo.project(...location);
        if (left + lon * scale < -30 || left + lon * scale > canvas.width + 30 ||
            dy + lat * scale < -30 || dy + lat * scale > canvas.height + 30) continue;
        ctx.beginPath();
        ctx.arc(lon,lat,2.85,0,Math.PI*2);
        ctx.fill();
      }
    }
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

  function track(clock,node,keys) {
    const end=keys[keys.length-1][0];
    if (keys[0][0]>first) keys.unshift([first,keys[0][1]]);
    Object.assign(node.style,keys[0][1]);
    return clock.animate(node,keys.map(([at,styles])=>({offset:(at-first)/(end-first),...styles})),
      {duration:(end-first)*frame,easing:'linear',commitStyles:false});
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
        hostPose(1043,5,1914,1074,1074),hostPose(1046,25,1894,1052,1052),
        hostPose(1048,49,1865,1018,1018),hostPose(1050,108,1797,946,950),
        hostPose(1052,146,1746,894,904),hostPose(1054,149,1722,866,894),
        hostPose(1056,139,1698,854,896),hostPose(1058,121,1669,842,912),
        hostPose(1060,97,1619,828,926),hostPose(1061,83,1584,818,940),
        hostPose(1062,68,1511,800,952),hostPose(1063,56,1373,764,978),
        hostPose(1064,232,549,620,978),hostPose(1065,297,411,611,952),
        hostPose(1066,338,345,600,932),hostPose(1067,339,346,600,932,540,0,0),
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
      for (const [node,at] of [[side,1325],[host,1328]]) {
        cue(node.querySelector('.mv2-locator'),[[at,100],[at+3,76],[at+7,22],[at+12,4],[at+20,0]]
          .map(([t,p])=>[t,{clipPath:'inset(0 0 0 '+p+'%)'}]));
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

  async function open(voter, clock, geo, colours, flagSrc, voters) {
    clear();
    const root = document.getElementById('mv2Map');
    const camera = geo.camera(voter.id);
    if (!root || !camera) return true;
    const face = child(root,'map-face'), heading = child(root,'map-heading');
    active = root;
    const tasks = [];
    const play=(node,keys)=>tasks.push(track(clock,node,keys));

    // The narrow edge of the map is visible two frames before the
    // hosts turn away. Hold the wide geographic view until the push.
    const turn = [[1061,1582,1585,940,590],[1062,1509,1622,952,594],
      [1063,1371,1686,978,620],[1064,547,1862,978,764],[1065,409,1850,952,800],
      [1066,343,1835,932,820],[1067,302,1821,918,830],[1068,272,1808,908,840],
      [1070,235,1786,898,852],[1072,212,1770,892,864],[1075,192,1754,886,872],
      [1080,176,1745,882,882],[1083,169,1751,888,888],[1086,158,1762,900,900],
      [1089,138,1782,924,924],[1092,86,1834,984,984],[1095,12,1908,1055,1055],
      [1096,0,1920,1080,1080]];
    play(face,turn.map(([f,x,right,h,far])=>[f,{opacity:f===1061?0:1,transform:plane(x,right,h,far)}]));
    play(face, [[1226,{maskPosition:'0% 100%'}],[1230,{maskPosition:'0% 63%'}],
      [1233,{maskPosition:'0% 25%'}],[last,{maskPosition:'0% 0%'}]]);

    // The Copenhagen marker in face coordinates, including the slow pan.
    const target = [[1060,1245,450,1.75],[1075,1245,450,1.75],[1080,1260,455,1.9],
      [1084,1268,482,2.55],[1087,1325,506,3.17],[1090,1353,534,3.91],
      [1093,1431,560,4.8],[1096,1509,587,5.7],[1099,1562,609,6.5],
      [1102,1589,622,7],[1104,1590,623,7.1],[last,1480,623,7.1]];
    const wide = [1340,506,1.45], detail = [1490,565,4.35];
    function plate(region, close) {
      const canvas = child(face,'map-plate','canvas');
      canvas.width = 1920; canvas.height = 1080;
      preload().then(path => {
        if (active === root && root.children[0] === face)
          draw(canvas,path,geo,camera.point,region,close,voters);
      });
      play(canvas,target.map(([f,x,y,s]) => {
        const k = s / region[2];
        return [f,{transform:'translate3d('+unit(x-region[0]*k)+','+unit(y-region[1]*k)+',0) scale('+k+')'}];
      }));
      return canvas;
    }
    const widePlate = plate(wide,false);
    const detailPlate = plate(detail,true);
    play(detailPlate, [[1093,{opacity:0}],[1098,{opacity:1}]]);
    play(widePlate, [[1098,{opacity:1}],[1099,{opacity:0}]]);

    const marker = child(face,'map-marker');
    marker.dataset.longitude = String(camera.location[0]);
    marker.dataset.latitude = String(camera.location[1]);
    play(marker,target.map(([f,x,y]) => [f,{transform:'translate3d('+unit(x)+','+unit(y)+',0)'}]));
    const ring = child(marker,'map-ring');
    const pulse=child(marker,'map-pulse');
    const beats=[[1118,{opacity:0,transform:'scale(.5)'}]];
    for(let at=1119; at<last; at+=15) {
      beats.push([at,{opacity:.93,transform:'scale(.52)'}],
        [at+4,{opacity:.76,transform:'scale(.94)'}],
        [at+10,{opacity:.5,transform:'scale(1.08)'}],
        [at+14,{opacity:0,transform:'scale(1.14)'}]);
    }
    play(pulse,beats.filter(([f])=>f<=last));
    play(ring,[[1103,{opacity:0,transform:'scale(.65)',borderColor:'#fff'}],
      [1107,{opacity:1,transform:'scale(1)',borderColor:'#fff'}],
      [1116,{opacity:1,transform:'scale(1)',borderColor:'#fff'}],
      [1119,{opacity:1,transform:'scale(1)',borderColor:'#9a96ec'}],
      [1126,{opacity:1,transform:'scale(1)',borderColor:'#b4b1f6'}]]);
    const title = child(marker,'map-place');
    const flag = child(title,'map-flag','img');
    flag.src = flagSrc;
    flag.alt = '';
    const city = child(title,'map-city');
    const accent = voter.id==='dk' ? '#bc2544' : colours.find(c => !/^#(?:fff|ffffff|fff000|ffff00)$/i.test(c)) || '#4328b6';

    // Each strip carries a diagonal white sweep from royal blue to the
    // delegation colour. The text enters separately underneath the wipe.
    function card(parent, text, size, start, sweep, count) {
      parent.style.setProperty('--mv2-country',voter.id==='dk'?accent:'color-mix(in srgb,'+accent+' 78%,#373469)');
      const ink = child(parent,'map-ink','span');
      ink.textContent = text;
      ink.style.fontSize = unit(Math.min(size, (size===116?1190:940) / Math.max(1,text.length)));
      play(ink, [[start,{transform:'translateY(115%) scaleX(1.22)'}],
        [start+3,{transform:'translateY(17%) scaleX(1.22)'}],
        [start+8,{transform:'translateY(0%) scaleX(1.16)'}],
        [start+20,{transform:'translateY(0%) scaleX(1)'}]]);
      const colour = child(parent,'map-colour');
      play(colour, [[sweep,{clipPath:'inset(0 100% 0 0)'}],[sweep+count,{clipPath:'inset(0)'}]]);
      for (let i=0;i<count;i++) {
        const strip = child(parent,'map-strip','i');
        strip.style.left = 100*i/count + '%';
        strip.style.width = 100/count + '%';
        play(strip, [[sweep+i-5,{transform:'translateY(75%)'}],
          [sweep+i-1,{transform:'translateY(0%)'}],[sweep+i+4,{transform:'translateY(-75%)'}]]);
      }
    }
    card(heading,voter.name,116,1045,1059,9);
    card(city,cityName(voter,geo),46,1102,1115,6);
    play(heading,[[1043,96],[1046,82],[1047,50],[1048,18],[1050,7],[1056,0],
      [1149,0],[1154,8],[1155,13],[1156,50],[1157,77],[1158,83],[1161,96],[1165,100]]
      .map(([t,p])=>[t,{clipPath:'inset('+p+'% 0 0)'}]));
    play(heading.querySelector('.mv2-map-colour'),[[1149,0],[1153,12],[1155,80],[1156,100]]
      .map(([t,p])=>[t,{transform:'translateY('+p+'%)'}]));
    play(title,[[1100,100],[1103,84],[1105,50],[1107,26],[1111,15],[1115,0],
      [1182,0],[1185,15],[1187,49],[1188,83],[1192,100]]
      .map(([t,p])=>[t,{clipPath:'inset(0 0 0 '+p+'%)'}]));
    try {
      const result = await Promise.all(tasks);
      // Switching themes detaches this view. Only cancellation of the
      // playback clock should abort the ballot's score handoff.
      return !result.includes(false);
    } finally {
      if (root.children[0] === face) clear();
    }
  }
  return Object.freeze({open,panels,clear,preload,cityName,plane});
});
