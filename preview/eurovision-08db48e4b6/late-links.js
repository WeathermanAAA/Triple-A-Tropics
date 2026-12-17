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

  // SVT, 127.12–130.50. Opposing bands on the two LED walls open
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
    layer(lower, 'late-centre');
    const flag = document.createElement('img');
    flag.src = root.ESCFlags.source('flags-native', voter.id);
    flag.alt = '';
    layer(lower, 'late-monitor').append(flag);

    const tasks = [
      animate(clock, arena, [{transform: 'scale(1)'}, {transform: 'scale(1.247)'}], duration),
      animate(clock, lower, [{opacity: 0}, {opacity: 1}], 420, 1770),
      ...[title, reflection].flatMap(sign => [
        animate(clock, sign, [
          {clipPath: 'inset(0 50%)'}, {clipPath: 'inset(0 21%)', offset: .48}, {clipPath: 'inset(0)'}
        ], 880, 1080),
        wave(clock, sign, duration)
      ])
    ];
    for (const screen of ['upper', 'lower']) {
      const panels = layer(arena, 'late-panels late-' + screen);
      tasks.push(animate(clock, panels, [
        {opacity: 0}, {opacity: 1, offset: .15}, {opacity: 1, offset: .64}, {opacity: 0}
      ], 2080));
      for (let i = 0; i < 2; i++) {
        const beam = layer(layer(panels, 'late-half'), 'late-band');
        tasks.push(animate(clock, beam, [
          {transform: 'translate3d(-70%,0,0)'},
          {transform: 'translate3d(-38%,0,0)', offset: .36},
          {transform: 'translate3d(23%,0,0)'}
        ], 2080));
      }
    }
    return finished(tasks);
  }

  // SRG, 169.12–173.0. The projected name grows from the middle while
  // the illuminated frame comes up independently in the national colours.
  async function basel({clock, voter}, arena) {
    const duration = 3840;
    const gate = layer(arena, 'late-gate');
    const title = lettering(arena, voter.name);
    const glint = layer(arena, 'late-glint');
    return finished([
      animate(clock, arena, [{transform: 'scale(1)'}, {transform: 'scale(1.236)'}], duration),
      animate(clock, gate, [{opacity: 0}, {opacity: .86}], 640),
      animate(clock, title, [
        {clipPath: 'polygon(49% 0,49% 0,48% 100%,48% 100%)', opacity: 0},
        {clipPath: 'polygon(37% 0,65% 0,63% 100%,35% 100%)', opacity: .85, offset: .24},
        {clipPath: 'polygon(0 0,100% 0,100% 100%,0 100%)', opacity: 1}
      ], 760),
      wave(clock, title, duration),
      animate(clock, glint, [
        {opacity: 0, transform:'scale(.2)'}, {opacity: .7, transform:'scale(1)', offset: .32},
        {opacity: 0, transform:'scale(1.3)'}
      ], 960)
    ]);
  }

  // Coordinates of the asymmetric Basel heart. In the 25fps Azerbaijan
  // handoff the first colour leads the second and the camera by two and
  // four frames respectively. The aperture is anchored left of centre.
  const contour = [
    [0,-22],[-5,-27],[-11,-31],[-18,-33],[-25,-33],[-32,-31],[-38,-27],
    [-42,-21],[-44,-14],[-44,-7],[-42,1],[-39,7],[-33,15],[-25,22],
    [-12,31],[-4,37],[3,44],[6,38],[10,33],[18,25],[30,15],[40,5],
    [46,-4],[50,-13],[52,-21],[52,-28],[50,-35],[46,-41],[41,-45],
    [35,-47],[29,-47],[22,-45],[15,-41],[9,-36],[4,-29],[0,-22]
  ];
  // Round the lobes, preserving the sharp cleft and the tip. Clip paths use
  // matching vertices so the browser can interpolate the whole shape.
  const outline = contour.flatMap(([x,y], i) => {
    if (!i || i === 16 || i === contour.length - 1) return [[x,y]];
    const [ax,ay] = contour[i-1], [bx,by] = contour[i+1];
    return [[.3*ax + .7*x, .3*ay + .7*y],
      [.075*(ax+bx) + .85*x, .075*(ay+by) + .85*y], [.3*bx + .7*x, .3*by + .7*y]];
  });
  const heartSweep = 660;
  function aperture(scale, ratio) {
    return outline.map(([x,y]) => (44 + scale*x).toFixed(2) + '% ' +
      (44 + scale*y*ratio).toFixed(2) + '%').join(',');
  }
  function heartFrames(start, ring) {
    const size = ms => Math.max(0, (ms - start) * .0066);
    return [0, start, start + 80, start + heartSweep].map(ms => {
      const outer = aperture(size(ms), .598);
      const inner = ring ? ',' + aperture(size(ms - 80), .598) : '';
      return {offset: ms / (start + heartSweep), clipPath: 'polygon(evenodd,' + outer + inner + ')'};
    });
  }
  async function revealPanel({clock, stage, voter}) {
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
    const wipe = [
      {clipPath:'inset(0 100% 0 0)'}, {clipPath:'inset(0 100% 0 0)', offset: .69},
      {clipPath:'inset(0 0% 0 0)'}
    ];
    try {
      return await finished([
        animate(clock, outer, heartFrames(300, true), 300 + heartSweep),
        animate(clock, inner, heartFrames(380, true), 380 + heartSweep),
        animate(clock, card, heartFrames(460, false), 460 + heartSweep),
        animate(clock, flag, [0, .58, .77, 1].map((offset, i) => ({
          offset, clipPath:'polygon(' + aperture([0, 0, .95, 3.2][i], 1) + ')'
        })), 1400),
        animate(clock, caption, wipe, 1400), animate(clock, progress, wipe, 1400)
      ]);
    } finally {
      outlineBox.remove();
      for (const element of [card, flag, caption, progress]) element.style.removeProperty('clip-path');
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
