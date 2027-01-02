// The country names in Malmö and Basel were projected on the physical stage.
// Use the unlettered arena frames as plates, with the ballot supplied live.
(function (root) {
  'use strict';
  const has = theme => ['2024', '2025'].includes(String(theme));
  const plates = new Map();
  function prepare(theme) {
    if (!has(theme) || !root.Image || plates.has(theme)) return;
    const basel = String(theme) === '2025';
    const plate = new root.Image();
    plates.set(theme, plate);
    plate.src = 'backgrounds/' + (basel ? 'basel-2025' : 'malmo-2024') + '-arena.jpg';
    plate.decode?.().catch(() => plates.delete(theme));
    // This is the first use of the stage typeface. Load before measuring
    // the projected name so a font swap cannot change the sign mid-shot.
    document.fonts?.load(basel ? '560 100px BaselStage' : '375 100px Malmo24').catch(() => {});
  }

  const animate = (clock, element, frames, duration, delay = 0) =>
    clock.animate(element, frames, {duration, delay, easing: 'linear', commitStyles: false});
  const finished = async tasks => (await Promise.all(tasks)).every(Boolean);

  function layer(parent, className, text) {
    const el = document.createElement('div');
    el.className = className;
    if (text != null) el.textContent = text;
    parent.append(el);
    return el;
  }

  function countryLight(el, voter) {
    // The same three inks feed the proscenium, the name and the heart. Lamps
    // use a brighter value than printed flags, particularly on dark blues.
    const colours = root.ESCLiverpool.countryColours(voter.id);
    colours.forEach((ink, i) => el.style.setProperty('--light-' + i, ink));
    // Two-ink flags such as Malta leave the left tower white. The
    // repeating outer colour is only needed by Malmö's paired screens.
    el.style.setProperty('--tower', colours[2] === colours[0] ? colours[1] : colours[2]);
  }

  function lettering(parent, name) {
    const frame = layer(parent, 'late-sign');
    const text = layer(frame, 'late-name', name);
    // Measure once at setup. Long territories fit the physical screen without
    // allowing the name's width to change the size of the stage or the bars.
    const scale = Math.min(1, frame.clientWidth / Math.max(1, text.offsetWidth));
    text.style.transform = 'scale(' + scale + ')';
    return frame;
  }

  function wave(clock, sign, duration, from = 0, to = 100) {
    return animate(clock, sign.firstChild, [
      {backgroundPosition: from + '% 50%'}, {backgroundPosition: to + '% 50%'}
    ], duration);
  }

  // Camera fits from stage and riser features, expressed around frame centre.
  // Keep the plate, both banks of LED screens and their reflection locked.
  function push(clock, arena, duration, samples) {
    return animate(clock, arena, samples.map(([ms, scale, x, y]) => ({
      offset: ms / duration,
      transform: 'translate3d(' + x + '%, ' + y + '%, 0) scale(' + scale + ')'
    })), duration);
  }

  // SVT, UK at 127.12 s. Position is the white ridge measured halfway
  // down one half of the upper wall. The apparent width and slope grow
  // independently as the wave opens. The lower wall reflects the upper one.
  const wallTrack = [
    // ms, centre, spread, slope, brightness
    [0,-.18,.22,.09,0], [240,-.105,.33,.16,.55], [480,-.056,.47,.28,.91],
    [720,.025,.59,.35,.94], [960,.14,.62,.37,.99], [1200,.27,.83,.4,1],
    [1320,.39,1.02,.47,1], [1440,.52,1.2,.56,1], [1560,.63,1.26,.57,1],
    [1680,.8,1.31,.6,1], [1800,.94,1.35,.62,.97], [1920,1.10,1.4,.63,.94],
    [2160,1.41,1.5,.65,.72], [2440,1.83,1.55,.65,0]
  ];
  function lightWalls(clock, arena, voter) {
    const [lead, middle, tail] = root.ESCLiverpool.countryColours(voter.id);
    // Each physical LED strip has one vertical ramp. Sample a single
    // half-wall and mirror it into both banks and the stage reflection.
    const columns = 20, height = 128;
    const panels = ['upper', 'lower', 'floor'].map(screen => {
      const canvas = document.createElement('canvas');
      canvas.width = columns * 2;
      canvas.height = height;
      canvas.className = 'late-panels late-' + screen;
      arena.append(canvas);
      return canvas;
    });
    const [ctx, lower, floor] = panels.map(canvas => canvas.getContext('2d'));
    function paint(ms) {
      if (!ctx) return;
      ms = Math.max(0, Math.min(ms, wallTrack.at(-1)[0]));
      const i = wallTrack.findIndex(stop => stop[0] >= ms);
      const a = wallTrack[Math.max(i - 1, 0)], b = wallTrack[i];
      const t = (ms - a[0]) / (b[0] - a[0] || 1);
      const value = k => a[k] + t * (b[k] - a[k]);
      const centre = value(1), spread = value(2), slope = value(3);
      const half = height * spread / (2 * slope);
      ctx.clearRect(0, 0, 2 * columns, height);
      ctx.globalAlpha = value(4);
      for (let x = 0; x < columns; x++) {
        const mid = height * (.5 + ((x + .5) / columns - centre) / slope);
        if (mid - half > height || mid + half < 0) continue;
        const ramp = ctx.createLinearGradient(0, mid - half, 0, mid + half);
        ramp.addColorStop(0, 'transparent');
        ramp.addColorStop(.21, lead);
        ramp.addColorStop(.29, lead);
        ramp.addColorStop(.47, middle);
        ramp.addColorStop(.52, middle);
        ramp.addColorStop(.72, tail);
        ramp.addColorStop(.82, tail);
        ramp.addColorStop(1, 'transparent');
        ctx.fillStyle = ramp;
        ctx.fillRect(columns - 1 - x, 0, 1, height);
        ctx.fillRect(columns + x, 0, 1, height);
      }
      for (const mirror of [lower, floor]) {
        if (!mirror) continue;
        mirror.globalCompositeOperation = 'copy';
        mirror.drawImage(panels[0], 0, 0);
      }
    }
    return clock.animate(panels[0], [], {duration: 2440, onFrame: paint, commitStyles: false});
  }

  // SVT, 127.12–131.12. Opposing bands on the two LED walls open
  // from the middle. The camera keeps travelling during the roll call.
  async function malmo({clock, voter, index, total}, arena) {
    const duration = 4000;
    const title = lettering(arena, voter.name.toUpperCase());
    const reflection = title.cloneNode(true);
    reflection.classList.add('late-reflection');
    arena.append(reflection);
    const lower = layer(arena, 'late-wall');
    const n = index + 1;
    const suffix = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({1:'st', 2:'nd', 3:'rd'}[n % 10] || 'th');
    layer(lower, 'late-place', n + suffix + '\nof ' + total + ' countries');
    const centre = layer(arena, 'late-centre');
    const reflectedCentre = layer(arena, 'late-centre late-centre-floor');
    const flag = document.createElement('img');
    flag.src = root.ESCFlags.source('flags-native', voter.id);
    flag.alt = '';
    layer(lower, 'late-monitor').append(flag);

    const tasks = [
      push(clock, arena, duration, [
        [0,1,0,0], [480,1.0276,-.128,.327], [960,1.0518,-.151,.827],
        [1440,1.0768,-.054,1.464], [1920,1.098,.007,2.227], [2400,1.1261,.076,2.948],
        [2880,1.1544,.08,3.587], [3360,1.1784,.115,4.092], [4000,1.222,.09,5.01]
      ]),
      animate(clock, lower, [{opacity: 0}, {opacity: 1}], 520, 1800),
      // The W of light is already visible before the inset and ordinal.
      animate(clock, centre, [{opacity: 0}, {opacity: 1}], 360, 1280),
      animate(clock, reflectedCentre, [{opacity: 0}, {opacity: .28}], 360, 1280),
      ...[title, reflection].flatMap(sign => [
        animate(clock, sign, [
          {clipPath: 'inset(0 50%)'}, {clipPath: 'inset(0 35%)', offset: .38},
          {clipPath: 'inset(0 12%)', offset: .8}, {clipPath: 'inset(0)'}
        ], 1040, 1060),
        wave(clock, sign, duration, 86, 33)
      ])
    ];
    tasks.push(lightWalls(clock, arena, voter));
    for (const floor of [false, true]) {
      const roof = layer(arena, floor ? 'late-roof late-roof-floor' : 'late-roof');
      tasks.push(animate(clock, roof, [
        {opacity: 0}, {opacity: floor ? .28 : .68}
      ], 680, 100));
    }
    return finished(tasks);
  }

  // Two opposed light chases. The low-resolution border bulbs switch
  // first, then the body of the LED wall fills from the centre and feet.
  function gateChase(clock, panel, steps) {
    const duration = steps.at(-1)[0];
    return animate(clock, panel, steps.map(([ms, width, y, opacity]) => {
      return {offset: ms / duration, opacity,
        maskSize: (width * 2) + '% 100%, 100% ' + (100-y) + '%'};
    }), duration);
  }

  // 94 frames from the first cut. Stage light and lettering use different
  // colour orders. Malta has two illuminated red falls into near-black,
  // Azerbaijan two red-to-green falls and a cyan left tower.
  async function basel({clock, voter}, arena) {
    const duration = 3760;
    const [first, second, third] = root.ESCLiverpool.countryColours(voter.id);
    const two = first === third, white = second === '#fff' || second === '#ffffff';
    const primary = two || white ? first : second;
    const end = two ? '#17042c' : white ? second : first;
    arena.style.setProperty('--arch', primary);
    arena.style.setProperty('--fall', end);
    arena.style.setProperty('--base', two ? second : white ? third : first);
    if (two) arena.classList.add('late-paired');
    arena.style.setProperty('--projection', two ? primary : third);
    arena.style.setProperty('--trailing', primary);
    const edge = layer(arena, 'late-gate-lamps');
    const gate = layer(arena, 'late-gate');
    layer(gate, 'late-gate-face');
    layer(gate, 'late-gate-bevel');
    const glint = layer(arena, 'late-glint');
    const title = lettering(arena, voter.name);
    return finished([
      push(clock, arena, duration, [
        [0,1.046,-1.56,.42], [480,1.063,-1.75,.54], [1120,1.088,-2.11,.64],
        [1920,1.121,-2.39,.69], [2880,1.158,-2.66,.77], [3760,1.195,-2.81,.88]
      ]),
      gateChase(clock, edge, [[0,15,36,.92],[160,19,29,1],[320,25,20,1],[520,34,7,1]]),
      gateChase(clock, gate, [[0,0,52,.72],[120,5.6,43,.91],[320,15.4,30,.98],
        [480,22,23,1],[640,29,15,1],[760,35,9,1]]),
      animate(clock, title, [
        {clipPath: 'inset(0 47%)', translate:'0 23%', opacity:.78},
        {clipPath: 'inset(0 36%)', translate:'0 19%', opacity:1, offset:.2},
        {clipPath: 'inset(0 23%)', translate:'0 12%', opacity:1, offset:.4},
        {clipPath: 'inset(0 7%)', translate:'0 4%', opacity:1, offset:.68},
        {clipPath: 'inset(0)', translate:'0 0', opacity:1}
      ], 800),
      // The white leading edge lingers on the first letter of the
      // two-colour projection, then moves off at the cut.
      two ? animate(clock, title, [[0,0],[480,10],[1400,44],[1920,51],
        [2780,73],[3200,77],[3760,93]].map(([ms,x]) => ({
          offset:ms / duration, backgroundPosition:x + '% 50%'
        })), duration) : wave(clock, title, duration),
      animate(clock, glint, [
        {opacity:0, transform:'scale(.65)'}, {opacity:.55, transform:'scale(.87)', offset:.145},
        {opacity:1, transform:'scale(1)', offset:.31}, {opacity:.68, transform:'scale(1.05)', offset:.54},
        {opacity:0, transform:'scale(1.07)'}
      ], 1080)
    ]);
  }

  // Normalize the silhouette at +520 ms (Azerbaijan). Its asymmetric
  // lobes grow about the same anchor on all three passes.
  const contour = [
    [0,-30.6],[-4,-35.3],[-10,-38.6],[-16,-40.1],[-22,-39.6],[-29,-36.5],[-35,-31.9],
    [-40,-25],[-43,-17.8],[-45,-9],[-44.7,2.8],[-42.3,12.4],[-37.2,21.3],[-30,28.8],
    [-18,37.6],[-4,46.2],[1.8,51.4],[5.5,44.9],[12,37.7],[25,26.6],[36,17.1],
    [44.4,7.6],[50.4,-2.3],[54.6,-12.9],[55.5,-23.6],[54.3,-32.2],[51,-39.7],
    [46,-45.7],[39,-49.6],[32,-51],[25,-50.5],[18,-47.7],[11,-42.9],[5,-36.9],[0,-30.6]
  ];
  // Round the lobes, preserving the sharp cleft and the tip. Clip paths use
  // matching vertices so the browser can interpolate the whole shape.
  const outline = contour.flatMap(([x,y], i) => {
    if (!i || i === 16 || i === contour.length - 1) return [[x,y]];
    const [ax,ay] = contour[i-1], [bx,by] = contour[i+1];
    return [[.3*ax + .7*x, .3*ay + .7*y],
      [.075*(ax+bx) + .85*x, .075*(ay+by) + .85*y], [.3*bx + .7*x, .3*by + .7*y]];
  });
  function aperture(scale, ratio, x0 = 41.4, y0 = 47.7) {
    return outline.map(([x,y]) => (x0 + scale*x).toFixed(2) + '% ' +
      (y0 + scale*y*ratio).toFixed(2) + '%').join(',');
  }
  let cachedHearts;
  function heartFrames(start) {
    // Width in the 496 px window. The rise eases in over the first
    // three frames and eases off as the tip leaves the lower right.
    return [[0,0],[start,0],[start+40,76],[start+80,180],[start+120,302],
      [start+160,430],[start+240,682],[start+320,902],[start+440,1156],
      [start+520,1282],[start+680,1540]].map(([ms,width]) => ({
        offset: ms / (start+680), clipPath:'polygon(' + aperture(width/496,.598) + ')'
      }));
  }

  function captionHearts(clock, box) {
    const field = layer(box, 'late-caption-hearts');
    const tasks = [];
    field.style.setProperty('--heart', 'polygon(' + aperture(.98,1,45,50) + ')');
    for(let x=0;x<14;x++) {
      const strip = layer(field, 'late-strip');
      layer(strip, 'late-third');
      strip.style.left = x * 100/14 + '%';
      tasks.push(animate(clock, strip, [
        {transform:'scale(0)'}, {offset:.36, transform:'scale(.51)'},
        {offset:.72, transform:'scale(1)'}, {transform:'scale(1.8)'}
      ], 304, 824+27*x));
    }
    tasks.push(animate(clock,layer(field,'late-solid'),[
      {clipPath:'inset(0 100% 0 0)'}, {clipPath:'inset(0)'}
    ], 368, 1112));
    return tasks;
  }

  async function revealPanel({clock, stage, voter}) {
    cachedHearts ||= [360,440,520].map(heartFrames);
    const panel = stage.querySelector('.on-air');
    const card = panel.querySelector('.country-card');
    const flag = panel.querySelector('.caption-flag');
    const caption = panel.querySelector('.country-caption');
    const progress = stage.querySelector('.broadcast-progress');
    const outlineBox = layer(panel, 'jury-link late-hearts');
    outlineBox.setAttribute('aria-hidden', 'true');
    countryLight(outlineBox, voter);
    const outer = layer(outlineBox, 'late-heart');
    const inner = layer(outlineBox, 'late-heart');
    const fade = ms => [{opacity:0}, {opacity:0,offset:ms / (ms+160)}, {opacity:1}];
    try {
      // Three opaque nested hearts avoid seams between adjacent rings.
      return await finished([
        animate(clock, outer, cachedHearts[0], 1040),
        animate(clock, inner, cachedHearts[1], 1120),
        animate(clock, card, cachedHearts[2], 1200),
        animate(clock, flag, [[0,0],[760,0],[840,.26],[1000,.69],[1120,.8],
          [1400,.9],[1480,.98],[1560,1.45],[1680,2.6]].map(([ms,scale]) => ({
          offset:ms/1680, clipPath:'polygon(' + aperture(scale,1,46,50) + ')'
        })), 1680),
        ...captionHearts(clock, outlineBox),
        animate(clock, caption, fade(1240), 1400), animate(clock, progress, fade(1320), 1480)
      ]);
    } finally {
      outlineBox.remove();
      for (const element of [card, flag]) element.style.removeProperty('clip-path');
      for (const element of [caption, progress]) element.style.removeProperty('opacity');
    }
  }

  async function play(args) {
    const {theme, clock, stage, voter, mobile, handoff} = args;
    if (clock.reduced || !has(theme)) { handoff(); return true; }
    const svt = String(theme) === '2024';
    const overlay = layer(stage, 'jury-link late-link ' + (svt ? 'late-malmo' : 'late-basel'));
    overlay.setAttribute('aria-hidden', 'true');
    const arena = layer(overlay, 'late-arena');
    countryLight(arena, voter);
    let covered = false;
    try {
      if (!await (svt ? malmo : basel)(args, arena) || !overlay.isConnected) return false;
      // Malmö's board entrance removes its outgoing arena at full cover.
      // Basel cuts to the live inset, then opens the camera on that same DOM.
      handoff();
      covered = svt && !mobile;
    } finally {
      if (!covered) overlay.remove();
    }
    return svt || mobile || stage.dataset.broadcastView !== 'compact' || revealPanel(args);
  }

  root.ESCLateLinks = Object.freeze({has, prepare, play});
})(window);
