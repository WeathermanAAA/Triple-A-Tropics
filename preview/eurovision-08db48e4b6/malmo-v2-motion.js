(function(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ESCMalmoV2Motion = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';

  // Erwin Rietveld, bSGDzc_eVnI, 1920×1080, 30000/1001 fps.
  // Cue times are source frames. The playback controller accepts ms.
  const frame = 1001 / 30;
  const awardIndex = points => points === 10 ? 8 : points - 1;
  const compactDelay = points => 2 * awardIndex(points) * frame;
  function incomingDelay(index, rowsPerColumn) {
    // f1462–1487: right bank from the bottom up, then the left.
    const slot = Math.min(12, index % rowsPerColumn);
    return (34 + (index < rowsPerColumn ? 13 : 0) + Math.min(12, rowsPerColumn - 1) - slot) * frame;
  }
  const flat = 'inset(0)';
  const right = percent => 'inset(0 ' + (100 - percent) + '% 0 0)';
  const left = percent => 'inset(0 0 0 ' + (100 - percent) + '%)';
  const fade = (a, b) => [{opacity:a}, {opacity:b}];
  const path = (samples, make) => {
    const start = samples[0][0], duration = samples[samples.length-1][0] - start;
    return samples.map(([at,...values]) => ({offset:(at-start)/duration,...make(...values)}));
  };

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
  // Two adjoining faces pivot about the centre of the bar. The camera
  // tilt must rotate this entire prism, including its shared edge.
  // The white 526px face opens 6px wider to the right of the fixed flag.
  const whitePose = 'translateX(.576923%) scaleX(1.01153846)';
  function turn(poses, next, white = false) {
    const frames = path(poses, (angle, tilt = 0) => ({
      transform:(white ? 'translateX('+(angle/90*.576923)+'%) scaleX('+(1+angle/90*.01153846)+') ' : '') +
        'rotateZ(' + tilt + 'deg) translateZ(-1.5625cqw) rotateX(' +
        (angle - (next ? 90 : 0)) + 'deg) translateZ(1.5625cqw)',
      opacity:(next ? angle === 0 : angle === 90) ? 0 : 1
    }));
    // Keep both sides opaque up to their shared edge throughout the turn.
    if (next) frames.splice(1,0,{offset:.001,opacity:1});
    else frames.splice(-1,0,{offset:.999,opacity:1});
    return frames;
  }
  const flip = [[0,0],[1,3],[3,15],[6,35],[9,57],[12,74],[16,88],[19,90]];

  // Hollow numeral and solid lettering are successive impressions. The
  // highlight passes behind them, nearly crossing the plate in one frame.
  function pointsFace({row, layer, play}, points, start) {
    const face = layer(row,'points');
    const light = layer(face,'pearl');
    const ring = layer(face,'point-ring',points);
    const ink = layer(face,'point-ink',points + (points === 1 ? ' POINT' : ' POINTS'));
    if (points < 10) face.classList.add('m24v-single');
    const reflection = [[0,0],[2,4],[5,10],[7,20],[8,29],[9,76],[11,92],[14,100]];
    const shimmer = play(light,start+2,start+30,[
        {opacity:.88},{offset:.39,opacity:.76},{offset:.61,opacity:.62},{opacity:.22}
      ]);
    const cues = [
      play(light,start+2,start+16,path(reflection,p=>({clipPath:right(p)}))),
      play(ring,start-1,start+11,[
        {clipPath:right(0)},{offset:.36,clipPath:flat},
        {offset:.52,clipPath:flat},{clipPath:left(0)}
      ]),
      play(ink,start+1,start+15,[
        {clipPath:'inset(0 94% 0 16%)'},
        {offset:.4,clipPath:'inset(0 74% 0 14%)'},
        {offset:.68,clipPath:'inset(0 48% 0 10%)'},
        {clipPath:flat}
      ])
    ];
    if (points !== 12) cues.push(play(face,0,12,path(
      [[0,0],[3,3],[6,21],[7,82],[9,94],[12,100]], p=>({clipPath:right(p)}))));
    return {face, cues, shimmer};
  }

  // Measure once per type weight and letter, before playback. Uniform
  // percentage steps cut through wide letters such as W and M.
  const widths = new Map();
  let metrics;
  function letterMasks(label, white, outline) {
    metrics ||= document.createElement('canvas').getContext('2d');
    const weight = outline ? 750 : white ? 800 : 500;
    const spacing = outline ? .04 : .032;
    if (metrics) metrics.font = weight + ' 100px Malmo24, sans-serif';
    const stops = [0];
    for (const letter of label.toUpperCase()) {
      const key = weight + letter;
      if (!widths.has(key)) widths.set(key,metrics?.measureText?.(letter).width/100 || .66);
      const end = stops[stops.length-1] + widths.get(key) + spacing;
      stops.push(end);
      if (outline && end*74.5 >= 520) break;
    }
    const full = stops[stops.length-1] || 1;
    return stops.reverse().map((pos,i)=>{
      const edge = Math.min(100,outline ? pos*74.5/5.2+.8 : pos/full*100);
      return {clipPath:outline ? right(pos ? edge : 0) : left(100-edge),
        offset:i/Math.max(1,stops.length-1), easing:'steps(1,start)'};
    });
  }

  // Clip the oversized outline towards the hoist while the compact
  // lettering resolves from its last character, closing the tracking.
  function lettering({body, layer, play}, start, white = false) {
    const name = body.querySelector('.country-name');
    const outline = layer(body,'outline',name.textContent);
    const glint = layer(body,'glint');
    if (white) outline.classList.add('m24v-dark');
    const settle = white ? 17 : 23;
    return [
      play(outline,start+(white?2:6),start+(white?10:13),[
        {transform:'translate3d(0,105%,0)'},{transform:'translate3d(0,0,0)'}
      ],'cubic-bezier(.24,.37,.38,1)'),
      play(glint,start+7,start+19,[
        {transform:'translate3d(102%,0,0)',opacity:.96},
        {offset:.72,transform:'translate3d(65%,0,0)',opacity:.8},
        {transform:'translate3d(60%,0,0)',opacity:0}
      ]),
      play(outline,start+(white?11:16),start+(white?22:28),letterMasks(name.textContent,white,true)),
      play(name,start+settle-1,start+settle+12,letterMasks(name.textContent,white,false)),
      play(name,start+settle-1,start+settle+12,[{scale:'1.15 1'},{scale:'1 1'}])
    ];
  }

  function score({body, layer, play}, start, white = false) {
    const total = body.querySelector('.score-total');
    const digits = layer(body,'digits',total.textContent);
    if (white) digits.classList.add('m24v-dark');
    const count = Math.max(1,total.textContent.length);
    const steps = 'steps(' + count + ',start)';
    return [
      play(digits,start,start+6,[
        {transform:'translate3d(calc(100% + 1cqw),0,0)'},{transform:'translate3d(0,0,0)'}
      ],'ease-out'),
      play(digits,start+13,start+20,[{clipPath:flat},{clipPath:right(0)}],steps),
      play(total,start+17,start+27,[{clipPath:left(0)},{clipPath:flat}],steps)
    ];
  }

  function flagIn({row, layer, play}, start) {
    const back = layer(row,'back');
    const flag = row.querySelector('.flag-slot');
    return [
      play(back,start,start+26,[
        {clipPath:left(0)},{offset:10/26,clipPath:flat},
        {offset:13/26,clipPath:flat},{clipPath:left(0)}
      ]),
      play(flag,start+9,start+36,path(
        [[0,0],[3,.055],[7,.18],[12,.51],[17,.83],[22,.96],[27,1]],
        x=>({transform:'scaleX('+x+')'})))
    ];
  }

  // The plate rises as a square. Its overhang grows with the travelling
  // reflection, a few frames before the numeral settles.
  function badge({row, layer, play}, start, points) {
    const tile = row.querySelector('.award-tile');
    const face = layer(tile,'badge');
    const ink = layer(face,'badge-ink',points);
    const flash = layer(face,'flash');
    const inset = 100 * 4/68;
    return [
      play(tile,start,start+35,path(
        [[0,0],[1,3],[2,8],[3,18],[4,81],[5,92],[6,97],[8,100],[25,100],[28,104],[32,111],[35,113.3334]],
        height=>{
          const margin = Math.max(0,(100-height*60/68)/2);
          return {clipPath:'inset('+(height<100?100-inset-height*60/68:margin)+'% 0 '+(height<100?inset:margin)+'%)'};
        })),
      play(flash,start+20,start+32,[
        {transform:'translate3d(-100%,0,0)'},{transform:'translate3d(100%,0,0)'}
      ]),
      play(ink,start+25,start+40,path(
        [[0,100],[1,61],[2,23],[3,15],[5,9],[7,5],[10,2],[15,0]],
        y=>({transform:'translate3d(0,'+y+'%,0)'})))
    ];
  }

  function compact(row, points, clock, delay = 0) {
    return scene(row,clock,delay,fx=>{
      const {face,cues,shimmer} = pointsFace(fx,points,9);
      return completed([
        shimmer, ...cues,
        fx.play(face,37,56,turn(flip,false)),
        fx.play(fx.body,37,56,turn(flip,true)),
        ...lettering(fx,37), ...score(fx,72), ...flagIn(fx,72), ...badge(fx,84,points)
      ]);
    });
  }

  function incoming(row, clock, delay = 0) {
    // Edge-on sliver grows from the middle of the slot. The rest of the
    // bank stays translucent until all the travelling faces have cleared.
    const open = [[0,-89],[1,-75],[2,-53],[3,-43],[4,-37],[6,-26],[8,-18],[12,-8],[18,0]];
    return scene(row,clock,delay,fx=>completed([
      fx.play(fx.body,0,18,path(open,a=>({transform:'perspective(64cqw) rotateX('+a+'deg)'}))),
      fx.play(row,0,81,path([[0,0],[1,.4],[18,.42],[51,.42],[60,.59],[75,.87],[81,1]],opacity=>({opacity}))),
      ...lettering(fx,0), ...score(fx,36), ...flagIn(fx,33)
    ]));
  }

  // Local fold clock, relative to each bar. Reference pixels at the
  // badge centre, measured across all nine moving plates f1428–1508.
  // frame, pitch factor, lateral drift, vertical drift, exposed top edge
  const fold = [
    [0,0,0,0,0],[2,.04,-.1,1.8,3],[4,.18,-.5,3.6,6],[6,.40,-1.7,6,10],
    [8,.66,-4,7.6,13],[10,.81,-7.2,7.8,13],[12,.92,-10,6.5,11],
    [14,.97,-11.9,4.8,9],[16,1,-13,3.9,7],[20,1,-13,4.1,7],
    [24,.99,-12.3,4.5,7],[28,.95,-11.2,5.9,9],[32,.89,-9.6,6.8,11],
    [36,.82,-7.4,7.9,13],[40,.69,-5.2,8,13],[44,.55,-3.1,7,12],
    [48,.36,-1.6,5.4,9],[52,.21,-.8,3.5,6],[56,.08,-.3,2.1,3],
    [60,.02,0,.9,1],[64,0,0,0,0]
  ];
  function foldFrames(surface) {
    return path(fold,(k,x,y,edge)=>{
      const thickness = surface==='edge' ? edge : 0;
      const height = surface==='tile' ? 1-Math.min(k*2,1)*8/68 : 1;
      return {transform:'translate3d('+ x/19.2 +'cqw,'+ (y-thickness)/19.2 +
        'cqw,0) perspective(46.875cqw) rotateY('+20*k+'deg) rotateX('+
        -50*k+'deg) scale('+(1-.1*k)+','+((1+.04*k)*height)+')'};
    });
  }
  const bodyFold = foldFrames('body'), tileFold = foldFrames('tile'), edgeFold = foldFrames('edge');
  const tuck = path([[0,0],[4,0],[6,8],[8,30],[10,38],[14,42],[32,42],
    [36,39],[40,32],[44,11],[48,6],[56,0]],x=>({transform:'translate3d('+x/19.2+'cqw,0,0)'}));

  // The row carries the translation. Its two surfaces rotate about the
  // same axis, leaving the flag upright as it tucks behind them. Travel
  // starts one frame apart but every position lands at f1501.
  function transfer(row,base,dx,dy,clock,points) {
    const i = awardIndex(points), start = 2*i;
    const travel = 6.24+.99*i;
    row.style.transform = base;
    return scene(row,clock,0,fx=>{
      const tile = row.querySelector('.award-tile');
      const edge = fx.layer(row,'edge');
      row.classList.add('m24v-folding');
      return completed([
        fx.play(row,travel,72.78,[
          {transform:base+' translate3d('+dx+'px,'+dy+'px,0)'},
          {transform:base+' translate3d(0px,0px,0)'}
        ],'cubic-bezier(.5573,0,.44317,1)'),
        fx.play(fx.body,start,start+64,bodyFold),
        fx.play(tile,start,start+64,tileFold),
        fx.play(edge,start,start+64,edgeFold),
        fx.play(row.querySelector('.flag-slot'),start,start+56,tuck)
      ]).finally(()=>row.classList.remove('m24v-folding'));
    });
  }

  // Keep the right edge of the camera nearly pinned. Its slightly
  // slanted trailing edge leaves the picture at f1459.
  function hostOut(host,clock) {
    const bottom = [528,524,512,488,448,398,346,297,254,216,182,152,125,102,80,61,43,27,12,0,-13,-29,-48,-69,-94];
    const frames = bottom.map(y=>{
      const t = (528-y)/622;
      return {transform:'translate3d('+(.91*t)+'cqw,'+((y-528)/19.2)+'cqw,0) skewY('+
        (-2.8*t)+'deg) scaleX('+(1-.03*t)+')'};
    });
    return clock.animate(host,frames,{duration:24*frame,delay:8*frame,easing:'linear',commitStyles:false});
  }

  async function twelve(row,clock,commit) {
    return scene(row,clock,0,async fx=>{
      // f1775–1808. The flag stays in place. Commit only while the
      // full points face hides the old total and the name.
      const {face,cues,shimmer} = pointsFace(fx,12,13);
      const sweep = fx.layer(fx.body,'pink');
      const pitch = [[0,0],[3,9,-1],[5,19,-2.6],[7,37,-4.5],[9,56,-5.85],
        [10,65,-6.12],[12,76,-5.5],[14,85,-3.5],[17,89,-.66],[19,90]];
      const flash = [[0,0],[2,2.6],[4,7.5],[6,14],[8,24.6],[10,41],[12,68],[13,85],[14,100]];
      // Continue tinting through the second turn without delaying the
      // pivot or restarting the outgoing face's animation.
      const first = await completed([
        ...cues,
        fx.play(sweep,0,14,path(flash,p=>({clipPath:right(p)}))),
        fx.play(sweep,8,19,fade(1,0)),
        fx.play(fx.body,10,29,turn(pitch,false)),
        fx.play(face,10,29,turn(pitch,true)),
        clock.wait(33*frame)
      ]);
      if (!first) return false;
      sweep.remove();
      commit();
      const returnPitch = [[0,0],[2,11,.6],[4,21,1.5],[6,31,2],[8,39,2.12],
        [10,48,1.95],[13,59,1.44],[16,69,.6],[18,78],[20,85],[23,90]];
      return completed([
        shimmer,
        fx.play(face,0,23,turn(returnPitch,false)),
        fx.play(fx.body,0,23,turn(returnPitch,true,true)),
        ...lettering(fx,0,true), ...score(fx,18,true), ...badge(fx,20,12)
      ]);
    });
  }

  return Object.freeze({frame,whitePose,compactDelay,incomingDelay,compact,incoming,transfer,hostOut,twelve});
});
