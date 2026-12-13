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
    function play(node, start, end, frames, easing = 'linear', onFrame) {
      if (!original.has(node)) original.set(node, {});
      const saved = original.get(node);
      for (const [key, value] of Object.entries(frames[0])) {
        if (key === 'offset' || key === 'easing') continue;
        if (!(key in saved)) saved[key] = node.style[key] || '';
        node.style[key] = value;
      }
      return clock.animate(node, frames, {
        duration:(end - start) * frame, delay:delay + start * frame,
        easing, onFrame, commitStyles:false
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
        'perspective(47cqw) rotateZ(' + tilt + 'deg) translateZ(-1.5625cqw) rotateX(' +
        (angle - (next ? 90 : 0)) + 'deg) translateZ(1.5625cqw)',
      opacity:(next ? angle === 0 : angle === 90) ? 0 : 1
    }));
    // Keep both sides opaque up to their shared edge throughout the turn.
    if (next) frames.splice(1,0,{offset:.001,opacity:1});
    else frames.splice(-1,0,{offset:.999,opacity:1});
    return frames;
  }
  // The bottom face is already over half exposed by f1225. Its final
  // ten degrees take as long as the first sixty (f1221–40).
  const flip = [[0,0],[1,2],[2,10],[3,33],[4,45],[6,58],[8,66],[10,73],[13,80],[16,86],[19,90]];

  // Each run shares one score-clock observer. Its glyphs keep their actual
  // advance widths. Moving the tracking mustn't distort individual letters
  // or reveal the middle of a wide W at an arbitrary percentage cut.
  function run(layer, parent, text) {
    const glyphs = Array.from(text, letter => {
      const glyph = layer(parent,'letter',letter);
      glyph.style.visibility='hidden';
      return glyph;
    });
    let previousStart=-1, previousEnd=-1, previousGap=0;
    return (from,to,gap=0) => {
      if (previousStart===from && previousEnd===to && previousGap===gap) return;
      glyphs.forEach((glyph,i) => {
        const visible=i>=from && i<to;
        if (visible !== (i>=previousStart && i<previousEnd))
          glyph.style.visibility=visible?'visible':'hidden';
        if (visible && (gap!==previousGap || i<previousStart || i>=previousEnd))
          glyph.style.transform=gap ? 'translateX('+(gap*i)+'em)' : '';
      });
      previousStart=from; previousEnd=to; previousGap=gap;
    };
  }
  const clamp = n=>Math.min(1,Math.max(0,n));
  const frameAt = ms=>ms/frame+1e-5;

  // f1193: the hollow 1 appears before POINT, then the pearl passes
  // between the two impressions. For 10/12 the second digit fills first.
  function pointsFace({row, layer, play}, points, start) {
    const face=layer(row,'points'), light=layer(face,'pearl');
    const ring=layer(face,'point-ring'), ink=layer(face,'point-ink');
    const word=layer(face,'point-word');
    const digits=String(points), suffix=points===1?'POINT':'POINTS';
    const hollow=run(layer,ring,digits), solid=run(layer,ink,digits);
    const print=run(layer,word,suffix);
    const single=points<10;
    if(single)face.classList.add('m24v-single');
    const reflection=[[0,0],[2,3.5],[5,10],[7,19],[8,28],[9,76],[10,86],[11,92],[14,100]];
    const shimmer=play(light,start+2,start+30,[
      {opacity:.94},{offset:.32,opacity:.85},{offset:.45,opacity:.74},
      {offset:.68,opacity:.56},{opacity:.24}
    ]);
    const cues=[
      play(light,start+1,start+15,path(reflection,p=>({clipPath:right(p)}))),
      play(ring,start-1,start+15,[
        {transform:'translateX(.58em)'},{offset:.25,transform:'translateX(0em)'},{transform:'translateX(0em)'}
      ],'linear',ms=>{
        const t=frameAt(ms)-1;
        const last=single ? 9 : 12;
        hollow(0,t<0||t>=last?0:single||t<1||t>=6?1:2);
        solid(t>=last+3?0:!single&&t>=9?1:2,digits.length);
        const n=Math.max(0,Math.min(suffix.length,1+Math.floor((t-2)*.69)));
        print(0,n,.04*(1-clamp((t-2)/11)));
      })
    ];
    if(points!==12)cues.push(play(face,0,12,path(
      [[0,0],[3,3],[6,21],[7,82],[9,94],[12,100]],p=>({clipPath:right(p)}))));
    return {face,cues,shimmer};
  }

  // f1230–56: an oversized hollow name rises inside the incoming face.
  // Its last visible letters drop away first. The new word resolves in
  // reverse, tightening its tracking in place. Keep the real label (and
  // accessible row) intact underneath, including across cancellation.
  function lettering({body,layer,play},start,white=false) {
    const name=body.querySelector('.country-name'), text=name.textContent;
    const outline=layer(body,'outline'), glint=layer(body,'glint');
    const ink=layer(body,'name-ink'), count=Array.from(text).length;
    const hollow=run(layer,outline,text.slice(0,11)), solid=run(layer,ink,text);
    if(white)outline.classList.add('m24v-dark');
    const rise=white?2:7, crest=white?9:13, erase=white?11:17;
    const write=white?18:24, end=white?30:35;
    return [
      play(outline,start+rise,start+crest,[
        {transform:'translate3d(0,105%,0)'},{transform:'translate3d(0,0,0)'}
      ],'cubic-bezier(.24,.37,.38,1)'),
      play(glint,start+8,start+19,[
        {transform:'translate3d(104%,0,0)',opacity:.96},
        {offset:.57,transform:'translate3d(68%,0,0)',opacity:.82},
        {transform:'translate3d(60%,0,0)',opacity:0}
      ]),
      play(name,start,start+end,fade(0,1),'steps(1,end)',ms=>{
        const t=frameAt(ms), moving=clamp((t-erase)/(white?10:12));
        const visible=Math.min(9,text.length);
        hollow(0,t<rise?0:Math.ceil(visible*(1-moving)));
        if (moving>0 && moving<1) outline.style.translate=(-6*moving)+'% 0';
        const f=clamp((t-write)/(end-write));
        const n=t<write||t>=end?0:Math.min(count,1+Math.floor(f*count));
        solid(count-n,count,(white ? .21 : .24)*(1-f));
      })
    ];
  }

  // f1826–50: the large hollow total slides in, then 215 is inked
  // 5, 15, 215. A two-digit score shares the same final landing time.
  function score({body,layer,play},start,white=false) {
    const total=body.querySelector('.score-total'), text=total.textContent;
    const digits=layer(body,'digits'), ink=layer(body,'total-ink');
    const hollow=run(layer,digits,text),solid=run(layer,ink,text);
    const count=text.length, finish=white?24:27;
    if(white)digits.classList.add('m24v-dark');
    return [
      play(digits,start,start+6,[
        {transform:'translate3d(calc(100% + 1cqw),0,0)'},{transform:'translate3d(0,0,0)'}
      ],'cubic-bezier(.12,.66,.2,1)'),
      play(total,start,start+finish,fade(0,1),'steps(1,end)',ms=>{
        const t=frameAt(ms);
        hollow(0,count-Math.floor(count*clamp((t-11)/10)));
        solid(count-Math.floor(count*clamp((t-15)/(finish-15))),t>=finish?0:count);
      })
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
      const {face,cues,shimmer} = pointsFace(fx,12,14);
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

  // Top corners on the 1920×1080 master. The bottom is mirrored about
  // y=540. The outgoing right edge and incoming left edge are one hinge.
  // f1910–14 are the only frames in which both pictures are visible.
  const closing = [
    [1880,0,0,1920,0],[1886,2,1,1918,1],[1889,8,4.5,1912,4.5],
    [1891,18,10,1902,10],[1893,38,21,1882,21],[1894,52,30,1866,30],
    [1895,76,43,1840,41],[1896,112,65,1800,64],[1897,140,82,1768,81],
    [1898,153,90,1752,88],[1900,159,101,1732,94],[1902,153,105,1716,94],
    [1904,140,109,1698,91],[1906,123,114,1670,86],[1907,113,118,1651,82],
    [1908,101,123,1625,78],[1909,88,128,1590,73,1591,245],
    [1910,74,136,1538,67,1606,243],[1911,61,149,1448,57,1654,237],
    [1912,105,199,960,38.5,1816,199],[1913,267,237,472,58,1860,148],
    [1914,313,243,382,66,1846,137],[1915,329,245,330,73,1832,128],
    [1916,295,78,1818,122],[1918,250,85,1796,114],[1920,222,90,1780,109],
    [1923,198,95,1762,104],[1926,182,95,1754,98],[1929,170,94,1754,94],
    [1932,158,88,1762,88],[1935,138,76,1782,76],[1938,98,55,1822,55],
    [1940,53,30,1867,30],[1942,22,12,1898,12],[1945,4,2,1916,2],[1948,0,0,1920,0]
  ];
  function cameraFrames(plane, next) {
    const poses=closing.filter(([at])=>next?at>=1909:at<=1915);
    return poses.map(([at,x,y,r,z,far,top])=>{
      if(next&&far!==undefined)[x,y,r,z]=[r,z,far,top];
      return {
        offset:(at-poses[0][0])/(poses.at(-1)[0]-poses[0][0]),
        transform:plane(x,r,1080-2*y,1080-2*z,1920,1080,0,0,!next),
        opacity:r-x<=1?0:1
      };
    });
  }

  // Move the real composition on one common plane. No screenshot or
  // duplicate board, and no replacing a country's flag with another act.
  async function close(stage,camera,clock,plane,recipient,voter,panelFlag) {
    stage.classList.add('m24v-turning');
    try {
      return await scene(stage,clock,0,({layer,play})=>{
        const picture=layer(stage,'reaction');
        panelFlag(picture,recipient);
        const caption=layer(picture,'caption');
        const name=layer(caption,'recipient',recipient.name);
        const award=layer(caption,'from','12 points from '+voter.name);
        const chars=Math.max(recipient.name.length, .7*(15+voter.name.length));
        caption.style.fontSize=Math.min(2.82,48/chars)+'cqw';
        // The recording cuts to a stage shot. Let the caption read for
        // another second, then dissolve back to the live standings.
        const out=cameraFrames(plane,false),into=cameraFrames(plane,true);
        out.forEach(f=>{f.offset*=35/123;});
        const front=out[0].transform,back=into.at(-1).transform;
        out.push({offset:36/123,transform:front,opacity:0},
          {offset:122/123,transform:front,opacity:0},{offset:1,transform:front,opacity:1});
        into.forEach(f=>{f.offset*=39/104;});
        into.push({offset:94/104,transform:back,opacity:1},{offset:1,transform:back,opacity:0});
        return completed([
          ...camera.map(node=>play(node,0,123,out)),
          play(picture,29,133,into),
          play(caption,60,73,path([[0,0],[3,31],[5,54],[8,79],[11,96],[13,100]],
            p=>({clipPath:right(p)}))),
          play(name,62,84,[
            {transform:'translateY(130%)',letterSpacing:'.18em'},
            {transform:'translateY(0%)',letterSpacing:'.11em',offset:.29},
            {transform:'translateY(0%)',letterSpacing:'.04em',offset:.75},
            {transform:'translateY(-35%)',letterSpacing:'.035em'}
          ]),
          play(award,79,94,[
            {transform:'translateY(160%)',letterSpacing:'.2em'},
            {transform:'translateY(0)',letterSpacing:'.15em',offset:.38},
            {transform:'translateY(0)',letterSpacing:'.04em'}
          ])
        ]);
      });
    } finally {
      stage.classList.remove('m24v-turning');
    }
  }

  return Object.freeze({frame,whitePose,close,cameraFrames,compactDelay,incomingDelay,compact,incoming,transfer,hostOut,twelve});
});
