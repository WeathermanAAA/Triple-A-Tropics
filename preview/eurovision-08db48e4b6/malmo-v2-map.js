(function(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ESCMalmoV2Map = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';
  // bSGDzc_eVnI, f1043–1236. The city and outlines use the same camera.
  const frame = 1000 / 30, first = 1043, last = 1236;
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

  function draw(canvas, path, geo, point, region, close) {
    const [x,y,scale] = region, ctx = canvas.getContext('2d');
    if (!ctx || typeof ctx.arc !== 'function') return;
    const dx = x - point[0] * scale, dy = y - point[1] * scale;
    ctx.fillStyle = '#1e2035';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.strokeStyle = close ? '#5046b8' : '#928dce';
    ctx.lineJoin = 'round';
    ctx.lineWidth = close ? 1.06 : .94;
    for (const shift of [-3600,0,3600]) {
      const left = dx + shift * scale;
      if (left > canvas.width || left + 3600 * scale < 0) continue;
      ctx.setTransform(scale,0,0,scale,left,dy);
      if (path) ctx.stroke(path);
      ctx.fillStyle = '#dedcf2';
      for (const location of Object.values(geo.locations)) {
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

  async function open(voter, clock, geo, colours, flagSrc) {
    clear();
    const root = document.getElementById('mv2Map');
    const camera = geo.camera(voter.id);
    if (!root || !camera) return true;
    const face = child(root,'map-face'), heading = child(root,'map-heading');
    active = root;
    const tasks = [];
    function play(node, keys) {
      // Start every track on the same clock tick, including its initial pose.
      // Explicit boundary frames also prevent flashes before a delayed entrance.
      const end = keys[keys.length - 1][0];
      if (keys[0][0] > first) keys.unshift([first,keys[0][1]]);
      tasks.push(clock.animate(node, keys.map(([at,styles]) => ({offset:(at-first)/(end-first), ...styles})),
        {duration:(end-first)*frame,easing:'linear',commitStyles:false}));
    }

    // Back face of the hosts' turn, followed by a full-bleed push.
    const turn = [[1060,83,88,.8],[1062,70,85,.8],[1064,38,49,.8],[1065,9,21,.8],
      [1068,4,12,.805],[1071,1.5,4,.81],[1075,0,0,.81],[1080,0,0,.824],
      [1085,0,0,.88],[1090,0,0,.955],[1095,0,0,1]];
    play(face, turn.map(([f,x,angle,s]) => [f,{opacity:f===1060?0:1,
      transform:'translate3d('+x+'%,0,0) perspective(185cqw) rotateY('+angle+'deg) scale('+s+')'}]));
    play(face, [[1226,{maskPosition:'0% 100%'}],[last,{maskPosition:'0% 0%'}]]);

    // The Copenhagen marker in face coordinates, including the slow pan.
    const target = [[1060,1245,450,1.75],[1075,1245,450,1.75],[1080,1226,456,1.9],
      [1084,1268,482,2.55],[1087,1325,506,3.17],[1090,1353,534,3.91],
      [1093,1431,560,4.8],[1096,1509,587,5.7],[1099,1562,609,6.5],
      [1102,1589,622,7],[1104,1590,623,7.1],[last,1480,623,7.1]];
    const wide = [1340,506,1.45], detail = [1490,565,3.65];
    function plate(region, close) {
      const canvas = child(face,'map-plate','canvas');
      canvas.width = 1920; canvas.height = 1080;
      preload().then(path => {
        if (active === root && root.children[0] === face)
          draw(canvas,path,geo,camera.point,region,close);
      });
      play(canvas,target.map(([f,x,y,s]) => {
        const k = s / region[2];
        return [f,{transform:'translate3d('+unit(x-region[0]*k)+','+unit(y-region[1]*k)+',0) scale('+k+')'}];
      }));
      return canvas;
    }
    const widePlate = plate(wide,false);
    const detailPlate = plate(detail,true);
    play(detailPlate, [[1094,{opacity:0}],[1102,{opacity:1}]]);
    play(widePlate, [[1102,{opacity:1}],[1103,{opacity:0}]]);

    const marker = child(face,'map-marker');
    marker.dataset.longitude = String(camera.location[0]);
    marker.dataset.latitude = String(camera.location[1]);
    play(marker,target.map(([f,x,y]) => [f,{transform:'translate3d('+unit(x)+','+unit(y)+',0)'}]));
    const ring = child(marker,'map-ring');
    const pulses = [[1103,{opacity:0,transform:'scale(.65)'}]];
    for (let at=1108;at<=last;at+=18) {
      pulses.push([at,{opacity:1,transform:'scale(1)'}],[at+9,{opacity:.45,transform:'scale(2.05)'}]);
    }
    play(ring,pulses.filter(([f])=>f<=last));
    const title = child(marker,'map-place');
    const flag = child(title,'map-flag','img');
    flag.src = flagSrc;
    flag.alt = '';
    const city = child(title,'map-city');
    const accent = colours.find(c => !/^#(?:fff|ffffff|fff000|ffff00)$/i.test(c)) || '#4328b6';

    // Each strip carries a diagonal white sweep from royal blue to the
    // delegation colour. The text enters separately underneath the wipe.
    function card(parent, text, size, start, sweep, count) {
      parent.style.setProperty('--mv2-country',accent);
      const ink = child(parent,'map-ink','span');
      ink.textContent = text;
      ink.style.fontSize = unit(Math.min(size, (size===116?1190:940) / Math.max(1,text.length)));
      play(ink, [[start,{transform:'translateY(110%)'}],[start+6,{transform:'translateY(0)'}]]);
      const colour = child(parent,'map-colour');
      play(colour, [[sweep,{clipPath:'inset(0 100% 0 0)'}],[sweep+count,{clipPath:'inset(0)'}]]);
      for (let i=0;i<count;i++) {
        const strip = child(parent,'map-strip','i');
        strip.style.left = 100*i/count + '%';
        strip.style.width = 100/count + '%';
        play(strip, [[sweep+i-4,{transform:'translateY(100%)'}],[sweep+i+5,{transform:'translateY(-100%)'}]]);
      }
    }
    card(heading,voter.name,116,1045,1060,9);
    card(city,cityName(voter,geo),46,1102,1115,6);
    play(heading, [[1043,{clipPath:'inset(100% 0 0)'}],[1049,{clipPath:'inset(15% 0 0)'}],
      [1054,{clipPath:'inset(0)'}],[1149,{clipPath:'inset(0)'}],[1159,{clipPath:'inset(98% 0 0)'}],
      [1163,{clipPath:'inset(100% 0 0)'}]]);
    play(title, [[1100,{clipPath:'inset(0 0 0 100%)'}],[1108,{clipPath:'inset(0 0 0 16%)'}],
      [1115,{clipPath:'inset(0)'}],[1184,{clipPath:'inset(0)'}],[1192,{clipPath:'inset(0 0 0 100%)'}]]);
    try {
      const result = await Promise.all(tasks);
      // Switching themes detaches this view. Only cancellation of the
      // playback clock should abort the ballot's score handoff.
      return !result.includes(false);
    } finally {
      if (root.children[0] === face) clear();
    }
  }
  return Object.freeze({open,clear,preload,cityName});
});
