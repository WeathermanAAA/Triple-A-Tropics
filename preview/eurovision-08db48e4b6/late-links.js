// The country names in Malmö and Basel were projected on the physical stage.
// Use the unlettered arena frames as plates, with the ballot supplied live.
(function (root) {
  'use strict';
  const has = theme => ['2024', '2025'].includes(String(theme));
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

  function wave(clock, sign, duration) {
    return animate(clock, sign.firstChild, [
      {backgroundPosition: '0% 50%'}, {backgroundPosition: '100% 50%'}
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
      animate(clock, lower, [{opacity: 0}, {opacity: 1}], 400, 1800),
      // The W of light is already visible before the inset and ordinal.
      animate(clock, centre, [{opacity: 0}, {opacity: 1}], 360, 1280),
      ...[title, reflection].flatMap(sign => [
        animate(clock, sign, [
          {clipPath: 'inset(0 50%)'}, {clipPath: 'inset(0 35%)', offset: .38},
          {clipPath: 'inset(0 12%)', offset: .8}, {clipPath: 'inset(0)'}
        ], 1040, 1060),
        wave(clock, sign, duration)
      ])
    ];
    for (const screen of ['upper', 'lower', 'floor']) {
      const panels = layer(arena, 'late-panels late-' + screen);
      const peak = screen === 'floor' ? .34 : .98;
      tasks.push(animate(clock, panels, [
        {opacity: 0}, {opacity: peak, offset: .18}, {opacity: peak, offset: .78}, {opacity: 0}
      ], 2440));
      for (let i = 0; i < 2; i++) {
        const beam = layer(layer(panels, 'late-half'), 'late-band');
        // Red leading edge reaches the outer panels at +1.44s. The
        // reflected panels run on the same clock with the pitch reversed.
        const travel = [[0,-.05,.22],[480,.14,.44],[960,.48,.78],[1440,.97,1],
          [1920,1.39,1.06],[2440,1.91,1.12]];
        tasks.push(animate(clock, beam, travel.map(([ms,x,w]) => ({
          offset: ms / 2440,
          transform: 'translate3d(' + (x*100 - 50) + '%,0,0) scaleX(' + w + ') skewX(61deg)'
        })), 2440));
      }
    }
    return finished(tasks);
  }

  // The Azerbaijan and Malta stage calls both last 94 frames. The
  // lettering rises as it opens. National colours enter the gate from
  // the middle of the lintel and the bottom ends of the side towers.
  async function basel({clock, voter}, arena) {
    const duration = 3760;
    const gate = layer(arena, 'late-gate');
    const title = lettering(arena, voter.name);
    const glint = layer(arena, 'late-glint');
    return finished([
      push(clock, arena, duration, [
        [0,1,0,0], [480,1.014,-.2,.25], [1120,1.032,-.79,.57],
        [1920,1.056,-1.45,1], [2880,1.082,-2.39,1.55], [3760,1.109,-3.08,2.09]
      ]),
      animate(clock, gate, [0,160,360,560,720].map((ms,i) => {
        const d = [1,10,19,31,43][i];
        const y = [56,45,35,23,0][i];
        return {offset: ms/720, opacity: i ? .95 : .64, clipPath:
          'polygon(' + (50-d) + '% 0,' + (50+d) + '% 0,' + (50+d) + '% ' + y +
          '%,100% ' + y + '%,100% 100%,0 100%,0 ' + y + '%,' + (50-d) + '% ' + y + '%)'};
      }), 720),
      animate(clock, title, [
        {clipPath: 'inset(0 47%)', translate:'0 22%', opacity: .78},
        {clipPath: 'inset(0 29%)', translate:'0 15%', opacity: 1, offset: .26},
        {clipPath: 'inset(0 5%)', translate:'0 7%', opacity: 1, offset: .54},
        {clipPath: 'inset(0)', translate:'0 0', opacity: 1}
      ], 600),
      wave(clock, title, duration),
      animate(clock, glint, [
        {opacity: 0, transform:'scale(.2)'}, {opacity: .85, transform:'scale(1)', offset: .32},
        {opacity: 0, transform:'scale(1.3)'}
      ], 1160)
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

  root.ESCLateLinks = Object.freeze({has, play});
})(window);
