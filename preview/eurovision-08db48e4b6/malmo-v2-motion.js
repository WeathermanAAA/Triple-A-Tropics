(function(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ESCMalmoV2Motion = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';

  // bSGDzc_eVnI, 1920×1080, 30 fps. All cue offsets below are source
  // frames. External delays, like the shared playback clock, are in ms.
  const frame = 1000 / 30;
  const compactDelay = points => [0, 0, 2, 4, 6, 10, 12, 14, 16, 17, 18][points] * frame;
  function incomingDelay(index, rowsPerColumn) {
    const slot = Math.min(12, index % rowsPerColumn);
    return (27 + (index < rowsPerColumn ? 19 : 0) + 1.45 * (Math.min(12, rowsPerColumn - 1) - slot)) * frame;
  }
  const smooth = 'cubic-bezier(.37,0,.25,1)';
  const flat = 'inset(0)';
  const mask = (from, to = flat) => [{clipPath:from}, {clipPath:to}];
  const fade = (a, b) => [{opacity:a}, {opacity:b}];

  // The controller writes explicit endpoints on completion. Restore only
  // styles owned by this cue, never score text or permanent award classes.
  async function scene(row, clock, delay, sequence) {
    const added = [], original = new Map();
    const body = row.querySelector('.row-body');
    function layer(parent, name, text) {
      const node = document.createElement('span');
      node.className = 'm24v-' + name;
      node.setAttribute('aria-hidden', 'true');
      if (text !== undefined) node.textContent = text;
      parent.append(node);
      added.push(node);
      return node;
    }
    function play(node, start, end, frames, easing = 'linear') {
      if (!original.has(node)) original.set(node, {});
      const saved = original.get(node);
      for (const [key, value] of Object.entries(frames[0])) {
        if (key === 'offset' || key === 'easing') continue;
        if (!(key in saved)) saved[key] = node.style[key] || '';
        node.style[key] = value;
      }
      return clock.animate(node, frames, {
        duration:(end - start) * frame, delay:delay + start * frame,
        easing, commitStyles:false
      });
    }
    try {
      return await sequence({row, body, layer, play});
    } finally {
      for (const el of added) el.remove();
      for (const [el, styles] of original) Object.assign(el.style, styles);
    }
  }

  const completed = async cues => !(await Promise.all(cues)).includes(false);
  // Rotate a pair of 60px faces about the same axis, half a face behind
  // the picture. Their adjacent edges meet throughout the quarter turn.
  function roll(angle, tilt = 0) {
    const lift = Math.sin(tilt * Math.PI / 180) * (260 / 19.2);
    return 'perspective(58cqw) translateY(' + lift + 'cqw) rotateZ(' + tilt + 'deg) translateZ(-1.5625cqw) rotateX(' +
      angle + 'deg) translateZ(1.5625cqw)';
  }
  function turn(poses, next) {
    return poses.map(([at, angle, tilt = 0]) => ({
      offset:at, transform:roll(angle - (next ? 90 : 0), tilt),
      opacity:(next ? angle === 0 : angle === 90) ? 0 : 1
    }));
  }
  const flip = [[0,0],[.07,4],[.25,27],[.5,57],[.73,79],[.95,89],[1,90]];

  // Initial blue face, outlined numeral, left-to-right pearl reflection,
  // then the solid legend. The singular label belongs only to the 1.
  function pointsFace({row, layer, play}, points, start, turnAt, compactList) {
    const face = layer(row, 'points');
    const label = points + (points === 1 ? ' POINT' : ' POINTS');
    const light = layer(face, 'pearl');
    const ink = layer(face, 'point-ink', label);
    const ring = layer(face, 'point-ring', points);
    const cues = [
      play(light, start+6, start+20, mask('inset(0 100% 0 0)'), 'cubic-bezier(.68,.04,.24,.98)'),
      play(light, start+12, turnAt + (compactList ? 9 : 0), fade(.85, 0)),
      play(ring, start+4, start+12, mask('inset(0 100% 0 0)'), smooth),
      play(ring, start+12, start+17, fade(1, 0)),
      play(ink, start+6, start+20, [
        {clipPath:'inset(0 100% 0 26%)'},
        {offset:.55,clipPath:'inset(0 50% 0 14%)'},
        {clipPath:flat}
      ], smooth)
    ];
    if (compactList) cues.push(play(face, 0, 12, mask('inset(0 100% 0 0)'), 'cubic-bezier(.65,0,.2,1)'));
    return {face, cues};
  }

  // In the rotating face the oversized hollow name clears toward the
  // hoist. The smaller final lettering resolves from its last letter.
  function lettering({body, layer, play}, start, white = false) {
    const name = body.querySelector('.country-name');
    const outline = layer(body, 'outline', name.textContent);
    const glint = layer(body, 'glint');
    if (white) outline.classList.add('m24v-dark');
    return [
      play(outline, start+5, start+12, [
        {transform:'translate3d(0,85%,0)'}, {transform:'translate3d(0,0,0)'}
      ], smooth),
      play(glint, start+7, start+20, [
        {clipPath:'inset(0 0 0 100%)',opacity:.9},
        {offset:.64,clipPath:'inset(0 0 0 74%)',opacity:.8},
        {clipPath:'inset(0 0 0 60%)',opacity:0}
      ]),
      play(outline, start+14, start+27, mask(flat, 'inset(0 100% 0 0)'), 'cubic-bezier(.35,0,.6,1)'),
      play(name, start+19, start+34, mask('inset(0 0 0 100%)'), smooth)
    ];
  }

  function score({body, layer, play}, start, white = false) {
    const total = body.querySelector('.score-total');
    const digits = layer(body, 'digits', total.textContent);
    if (white) digits.classList.add('m24v-dark');
    return [
      play(digits, start, start+7, [
        {transform:'translate3d(105%,0,0)'}, {transform:'translate3d(0,0,0)'}
      ], smooth),
      play(digits, start+12, start+18, mask(flat,'inset(0 100% 0 0)')),
      play(total, start+12, start+18, mask('inset(0 0 0 100%)'))
    ];
  }

  function flagIn({row, layer, play}, start) {
    const back = layer(row, 'back');
    const flag = row.querySelector('.flag-slot');
    return [
      play(back, start, start+22, [
        {clipPath:'inset(0 0 0 100%)'}, {offset:12/22,clipPath:flat},
        {offset:14/22,clipPath:flat}, {clipPath:'inset(0 0 0 100%)'}
      ]),
      play(flag, start+10, start+24, mask('inset(0 100% 0 0)'), 'ease-in-out')
    ];
  }

  // The pink plate rises before the number. Keep the live number in
  // place and reveal a matching temporary face over it during the shine.
  function badge({row, layer, play}, start, points) {
    const tile = row.querySelector('.award-tile');
    const face = layer(tile, 'badge');
    const ink = layer(face, 'badge-ink', points);
    const flash = layer(face, 'flash');
    return [
      play(tile, start, start+5, mask('inset(100% 0 0)'), smooth),
      play(flash, start+17, start+26, [
        {transform:'translate3d(-100%,0,0)'}, {transform:'translate3d(100%,0,0)'}
      ]),
      play(ink, start+22, start+29, [
        {transform:'translate3d(0,100%,0)'}, {transform:'translate3d(0,0,0)'}
      ], smooth)
    ];
  }

  function compact(row, points, clock, delay = 0) {
    return scene(row, clock, delay, fx => {
      const {face, cues} = pointsFace(fx, points, 0, 36, true);
      return completed([
        ...cues,
        fx.play(face, 36, 55, turn(flip,false)),
        fx.play(fx.body, 36, 55, turn(flip,true)),
        ...lettering(fx, 36), ...score(fx, 70), ...flagIn(fx, 66), ...badge(fx, 81, points)
      ]);
    });
  }

  function incoming(row, clock, delay = 0) {
    return scene(row, clock, delay, fx => completed([
      fx.play(fx.body, 0, 18, turn(flip,true)),
      fx.play(row, 0, 78, [
        {opacity:0}, {offset:.06,opacity:.35}, {offset:.69,opacity:.48}, {opacity:1}
      ]),
      ...lettering(fx, 0), ...score(fx, 37), ...flagIn(fx, 33)
    ]));
  }

  // Each face folds back in point order. The centre of the bank crosses
  // the light curtain together, with the original flag tucked behind it.
  function transfer(row, base, dx, dy, clock, delay = 0) {
    const lag = Math.min(18, Math.max(0, delay / frame));
    const end = 42 + lag * .55;
    function ease(t) {
      const x = Math.min(1, Math.max(0, t));
      return x*x*(3-2*x);
    }
    const frames = Array.from({length:33}, (_,i) => {
      const offset = i/32;
      const t = lag + offset * (end-lag);
      const travel = 12 + lag * .45;
      const remaining = 1 - ease((t-travel)/(end-travel));
      const fold = ease((t-lag)/8) * ease((end-t)/12);
      return {
        offset,
        transform:base + ' translate3d(' + dx*remaining + 'px,' + dy*remaining + 'px,0)' +
          ' perspective(65cqw) rotateX(' + (-31*fold) + 'deg) skewX(' + (-21*fold) +
          'deg) scale(' + (1-.108*fold) + ')'
      };
    });
    row.style.transform = base;
    return scene(row, clock, delay, fx => completed([
      fx.play(row,0,end-lag,frames),
      fx.play(row.querySelector('.flag-slot'),0,end-lag,[
        {clipPath:flat}, {offset:.24,clipPath:'inset(0 0 0 100%)'},
        {offset:.76,clipPath:'inset(0 0 0 100%)'}, {clipPath:flat}
      ])
    ]));
  }

  async function twelve(row, clock, commit) {
    return scene(row, clock, 0, async fx => {
      const {face, cues} = pointsFace(fx, 12, 5, 27, false);
      const sweep = fx.layer(fx.body,'pink');
      const pitch = [[0,0],[.1,2,-.4],[.26,15,-2],[.47,46,-5.9],[.62,69,-5.5],[.85,86,-1.1],[1,90]];
      if (!await completed([
        ...cues,
        fx.play(sweep,0,10,mask('inset(0 100% 0 0)')),
        fx.play(fx.body,5,25,turn(pitch,false)),
        fx.play(face,5,25,turn(pitch,true))
      ])) return false;
      sweep.remove();
      commit();
      const returnPitch = [[0,0],[.18,18,1.5],[.4,42,3],[.68,63,1.5],[.89,84,.5],[1,90]];
      return completed([
        fx.play(face,0,20,turn(returnPitch,false)),
        fx.play(fx.body,0,20,turn(returnPitch,true)),
        ...lettering(fx,0,true), ...score(fx,17,true), ...badge(fx,21,12)
      ]);
    });
  }

  return Object.freeze({compactDelay, incomingDelay, compact, incoming, transfer, twelve});
});
