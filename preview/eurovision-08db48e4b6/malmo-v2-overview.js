(function(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ESCMalmoV2Overview = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';

  // bSGDzc_eVnI, frames 246–369. The two banks arrive seven frames apart.
  // All coordinates are relative to a stationary rank slot, 603 × 64.
  const frame = 1000 / 30;
  const ease = 'cubic-bezier(.4,0,.24,1)';
  const move = (x,y,w=1,h=w) =>
    `translate3d(${100*x/603}%,${100*y/64}%,0) scale(${w},${h})`;
  const open = 'inset(0)';
  const closed = 'inset(0 0 0 100%)';
  const wipe = (clipPath = closed) => [{clipPath}, {clipPath:open}];

  // Source frames 257, 279, 288: the depth faces stay attached to the
  // numbers as the camera pushes in. All rows move together during the push.
  function rankPoses(slot, right, lag) {
    const startX = right ? 42 : 163;
    const startY = 131 - 14*slot;
    const endY = 9 - .55*slot;
    const duration = 60;
    const pose = (at,x,y,scale,opacity=1,easing='linear') =>
      ({offset:at/duration,transform:move(x,y,scale),opacity,easing});
    return [
      pose(0, startX+60, startY-60, .03, 0),
      pose(4, startX+45, startY-46, .18, 1, ease),
      pose(8, startX, startY, .81),
      pose(28-lag, startX-7, startY-12, .85, 1, 'cubic-bezier(.64,.02,.29,.99)'),
      pose(42-lag, 46, endY, 1, 1, 'ease-in'),
      // The numbered end turns away; the long face swings out behind it.
      pose(48, 59, endY, 1, 1, 'ease-in'),
      pose(50, 83, endY, 1),
      pose(51, 114, endY, 1),
      pose(52, 174, endY, 1),
      pose(53, 266, endY-2, .98),
      pose(54, 335, endY-5, .95, 1, 'ease-out'),
      pose(56, 381, endY-8, .91),
      pose(58, 403, 0, .92, .8),
      pose(60, 426, 0, .94, 0)
    ];
  }

  async function enter(rows, clock) {
    const jobs = [], added = [], restore = [];
    const split = Math.ceil(rows.length/2);
    function layer(parent, cls, label) {
      const el = document.createElement('span');
      el.className = 'mv2-' + cls;
      el.setAttribute('aria-hidden','true');
      if (label !== undefined) el.textContent = label;
      parent.append(el);
      added.push(el);
      return el;
    }
    function animate(el, start, duration, frames, easing='linear') {
      // Clock delays use forwards fill. Install each initial pose before
      // first paint and restore only the properties this cue owns.
      const saved = {};
      for (const key of Object.keys(frames[0])) {
        if (key === 'offset' || key === 'easing') continue;
        saved[key] = el.style[key] || '';
        el.style[key] = frames[0][key];
      }
      restore.push(() => Object.assign(el.style,saved));
      jobs.push(clock.animate(el,frames,{delay:start*frame,duration:duration*frame,easing,commitStyles:false}));
    }
    try {
      rows.forEach((row,i) => {
        const right = i >= split, slot = i % split, lag = slot + (right ? 7 : 0);
        const body = row.querySelector('.row-body'), flag = row.querySelector('.flag-slot');
        const name = body.querySelector('.country-name'), total = body.querySelector('.score-total');
        row.classList.add('mv2-overview-entering');
        const rank = layer(row,'rank-unit');
        const side = layer(rank,'rank-side');
        const light = layer(side,'rank-reflection');
        const face = layer(rank,'rank-end',i+1);
        animate(rank,lag,60,rankPoses(slot,right,lag));
        animate(side,lag+49,4,[{transform:'scaleX(1)'},{transform:'scaleX(0)'}],ease);
        animate(light,lag+16,24,[{opacity:0},{opacity:.9},{opacity:0}]);
        animate(face,lag+52,7,[
          {transform:'perspective(12cqw) rotateY(0deg)'},
          {transform:'perspective(12cqw) rotateY(86deg)'}
        ],'ease-in');

        // Grow the actual row face out of the edge-on prism. The anchor
        // passes left of its final mark before returning from frame 306.
        animate(body,lag+51,24,[
          {offset:0,transform:'translate3d(20%,8%,0) skewY(6deg) scale(0,.93)',easing:ease},
          {offset:5/24,transform:'translate3d(-8%,0,0) skewY(1deg) scale(.7,.9)',easing:'ease-out'},
          {offset:9/24,transform:'translate3d(-12%,0,0) skewY(0deg) scale(.91,1)',easing:ease},
          {offset:1,transform:'translate3d(0,0,0) skewY(0deg) scale(1,1)'}
        ]);
        const title = layer(body,'rank-title',name.textContent);
        animate(title,lag+53,7,[
          {transform:'translate3d(0,110%,0)'},{transform:'translate3d(0,0,0)'}
        ],ease);
        animate(title,lag+62,11,[{clipPath:open},{clipPath:'inset(0 100% 0 0)'}]);
        animate(name,lag+68,13,wipe(),ease);
        const digits = layer(body,'rank-digits',total.textContent);
        animate(digits,lag+81,16,[
          {transform:'translate3d(110%,0,0)',opacity:0},
          {offset:.37,transform:'translate3d(0,0,0)',opacity:1},
          {offset:.68,transform:'translate3d(0,0,0)',opacity:1},
          {transform:'translate3d(-25%,0,0)',opacity:0}
        ]);
        animate(total,lag+92,9,wipe());
        // The dark-blue tongue protrudes from behind the face before
        // turning over to reveal the actual flag. The flag never stretches.
        const tab = layer(row,'rank-tab');
        animate(tab,lag+72,26,[
          {offset:0,transform:'scaleX(0)',easing:ease},
          {offset:.45,transform:'scaleX(1)',easing:ease},
          {offset:1,transform:'scaleX(0)'}
        ]);
        animate(flag,lag+82,17,wipe('inset(0 100% 0 0)'),ease);
      });
      return !(await Promise.all(jobs)).includes(false);
    } finally {
      for (const undo of restore) undo();
      for (const node of added) node.remove();
      for (const row of rows) row.classList.remove('mv2-overview-entering');
    }
  }
  return Object.freeze({enter});
});
