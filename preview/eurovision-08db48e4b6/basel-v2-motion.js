(function(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ESCBaselV2Motion = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';

  // Frames at 30000/1001 fps in the 1920×1080 reference. The three
  // entrances use the same artwork with different origins and offsets.
  const frame = 1001 / 30;
  const cqw = x => (x / 19.2) + 'cqw';
  const pct = x => +x.toFixed(3) + '%';
  // Sample the same cubic outline as --bv2-shape, once. This keeps
  // the flat seed and the opening cutout in register on the handoff.
  const heart = [
    [45,21,31,0,0,13,0,46],[0,46,0,84,39,89,46,105],
    [46,105,51,87,100,66,100,30],[100,30,100,11,90,0,78,0],[78,0,62,0,51,12,45,21]
  ].flatMap(([x0,y0,x1,y1,x2,y2,x3,y3]) => Array.from({length:8},(_,i)=>{
    const t = i/8, s = 1-t;
    const cubic = (a,b,c,d)=>s*s*s*a+3*s*s*t*b+3*s*t*t*c+t*t*t*d;
    return [(cubic(x0,x1,x2,x3)-50)/100,(cubic(y0,y1,y2,y3)-52.5)/100];
  }));
  function mask(size, width, height, x=width/2, y=height/2, hole=false) {
    const p = heart.map(([u,v])=>pct(100*(x+size*u)/width)+' '+pct(100*(y+size*v)/height));
    const outline = hole ? 'evenodd,0 0,100% 0,100% 100%,0 100%,0 0,' : '';
    return 'polygon(' + outline + p.join(',') + ',' + p[0] + ')';
  }

  // The controller writes the last key to inline style. Retire just these
  // keys and the temporary artwork, also on reset or a cancelled theme.
  async function scene(row, clock, run) {
    const added = [], original = new Map(), jobs = [];
    const body = row.querySelector('.row-body');
    const score = row.querySelector('.score-total');
    const tile = row.querySelector('.award-tile');
    function layer(parent, name, text) {
      const el = document.createElement('span');
      el.className = 'bv2-row-' + name;
      el.setAttribute('aria-hidden','true');
      if (text !== undefined) el.textContent = text;
      parent.append(el);
      added.push(el);
      return el;
    }
    function styles(el, values) {
      if (!original.has(el)) original.set(el,{});
      const saved = original.get(el);
      for (const [k,v] of Object.entries(values)) {
        if (!(k in saved)) saved[k] = el.style[k] || '';
        el.style[k] = v;
      }
    }
    function play(el, delay, keys, pose) {
      const start = keys[0][0], duration = keys[keys.length-1][0] - start;
      styles(el, pose(...keys[0].slice(1)));
      const frames = keys.map(([at,...args]) => ({offset:(at-start)/duration,...pose(...args)}));
      const job = clock.animate(el, frames, {
        duration:duration*frame, delay:(start+delay)*frame, easing:'linear', commitStyles:false
      });
      jobs.push(job);
      return job;
    }
    // An empty span with generated ink keeps .score-total.textContent
    // equal to the numerical score even while an old value rolls away.
    function digits() {
      const ink = layer(score, 'digits');
      ink.dataset.ink = score.textContent;
      styles(score,{color:'transparent'});
      return ink;
    }
    try {
      if (await run({body,score,tile,layer,styles,play,digits}) === false) return false;
      return !(await Promise.all(jobs)).includes(false);
    } finally {
      for (const el of added) el.remove();
      for (const [el,saved] of original) Object.assign(el.style,saved);
    }
  }

  // The light slab first divides in two. Bar gaps open *after* the
  // division, by narrowing the faces, without moving their centre lines.
  // Each sample is [frame, left edge of first column, height, aperture].
  // Incoming faces move left with the other nine and follow a wider path.
  const slabs = {
    compact:[[0,460,81,206],[1,460,79,239],[2,459,77,278],[3,451,75,327],
      [4,440,72,390],[5,432,70,492],[6,429,68,936],[7,426,66,1800],
      [10,419,64],[13,414,62],[18,409,60],[28,402,60],[38,402,60],
      [46,405,60],[52,408,60],[58,408,60]],
    overview:[[0,460,68,408],[1,460,68,478],[2,460,68,561],[3,460,68,682],
      [4,460,68,882],[5,460,68,1200],[7,460,67,1970],[10,447,65],
      [15,427,63],[19,419,61],[25,412,60],[31,410,60],[56,410,60]],
    incoming:[[0,460,68,206],[1,460,68,389],[2,458,68,466],[4,448,68,714],
      [5,444,68,870],[7,437,67,1580],[8,434,66,2160],[11,410,65],
      [13,379,64],[14,356,63],[16,291,62],[18,243,61],[21,200,60],
      [25,167,60],[29,147,60],[34,132,60],[41,124,60],[56,124,60]]
  };

  function separate(body, play, kind, slot, left) {
    const overview = kind==='overview', compact = kind==='compact';
    const open = overview ? 28 : compact ? 18 : 19;
    const targetX = (overview ? 410 : compact ? 408 : 124) + (left ? 0 : 604);
    const y = (compact ? 380+slot*80 : 138+slot*67);
    const aperture = [], travel = [];
    for (const [at,edge,height,size] of slabs[kind]) {
      const expand = Math.max(0,Math.min(1,(at-43)/13));
      const w = 500+20*expand;
      const drift = compact ? Math.min(slot*3,460-edge)*Math.max(0,1-at/25) :
        overview ? -Math.min(slot*3,edge-410)*Math.max(0,1-Math.abs(at-8)/13) : 0;
      const x = left ? edge+drift : 1420-edge-drift;
      const follow = 104*Math.exp(-at/8);
      const dx = left ? x-targetX : kind==='incoming' ? edge-124-(at===56?0:follow) : (x-targetX)*(1-expand);
      travel.push([at,dx,w,height]);
      if (size) aperture.push([at,size,w,height,960-targetX-dx,height/2+540-y]);
    }
    // The heart must stay in *stage* space across both banks. Compensate
    // for the translation and scale of each face before sampling its mask.
    aperture.unshift([-.15,0,...aperture[0].slice(2)]);
    aperture.push([10,2900,520,60,260,30]);
    play(body,open,aperture,(...args)=>({clipPath:mask(...args)}));
    play(body,open,travel,(dx,w,h)=>({
      transform:'translateX('+pct(100*dx/520)+') scale('+w/520+','+h/60+')'
    }));
  }

  function enter(row, clock, kind, index, columnSize = kind==='compact' ? 5 : 13) {
    return scene(row,clock,({body,score,tile,layer,styles,play,digits})=>{
      const overview = kind==='overview', compact = kind==='compact';
      const left = index < columnSize, slot = index % columnSize, dir = left ? 1 : -1;
      const base = overview ? 10 : compact ? 0 : 3;
      const lettering = base + index * (compact ? 1 : 2);
      const finish = base + index * 2;
      const wipe = w=>({clipPath:left?'inset(0 '+pct(100-w)+' 0 0)':'inset(0 0 0 '+pct(100-w)+')'});

      styles(body,{transformOrigin:'0 50%'});
      separate(body,play,kind,slot,left);
      const face = layer(body,'face');
      const dark = layer(face,'dark');
      const pale = layer(face,'pale');
      const script = layer(face,'script');
      const title = layer(script,'title',row.dataset.name || row.querySelector('.country-name').textContent);
      const wipeStart = compact || overview ? base + slot : 6 + slot;
      play(pale,wipeStart,[[31,100],[33,94],[36,59],[39,28],[42,9],[45,.4],[46,0]],wipe);
      play(dark,wipeStart,[[40,100],[42,96],[45,78],[48,50],[54,27],[57,17],[60,7],[63,2],[66,0]],wipe);
      play(script,lettering,[[32,0],[36,42],[42,170],[45,310],[48,570],[53,1100]],
        size=>({clipPath:mask(size,520,60)}));
      play(title,lettering,[[32,167],[39,133],[48,78],[54,55],[63,26],[70,11],[80,0]],
        dx=>({transform:'translateX('+pct((left?dx:-.32*dx)*100/520)+') scaleX(1.09)'}));
      play(face,finish,[[60,0],[63,25],[66,70],[69,130],[72,222],[74,525],[77,1100]],
        size=>({clipPath:mask(size,520,60,260,30,true)}));
      // Preserve the independent horizontal fit of long names.
      play(row.querySelector('.country-name'),finish,[[62,50],[67,40],[76,11],[80,3],[85,0]],
        dx=>({translate:cqw(dir*dx)}));

      const blue = layer(body,'end-blue'), shadow = layer(body,'end-shadow');
      const cap = size=>({clipPath:mask(size,100,60)});
      play(blue,finish,[[69,0],[72,16],[74,45],[76,100],[78,250]],cap);
      play(shadow,finish,[[78,0],[81,5],[84,12],[87,24],[90,44],[93,90],[96,250]],cap);
      play(score,finish,[[93,0],[96,13],[99,30],[102,57],[104,97],[107,250]],cap);
      play(digits(),finish,[[101,0],[102,.04],[104,.53],[106,1]],
        scale=>({transform:'scaleX('+scale+')'}));
      if (compact) play(tile,finish,[[106,0],[108,16],[111,67],[114,119],[116,265]],
        size=>({clipPath:mask(size,48,66,48,33)}));
      play(row.querySelector('.flag-slot'),finish,
        [[107,0],[111,.15],[114,.64],[117,.77],[120,.88],[123,.94],[129,1],[133,2.4]],
        scale=>({clipPath:mask(72*scale,72,72)}));
    });
  }

  // Centre x and width tracked from the inset (f2104) to France (f2152).
  // The tile follows a straight line. Reproject the distance fraction onto
  // the actual recipient's path and retain the emphatic central speed-up.
  const flight = [
    [0,1411,48],[4,1406,51],[8,1397,56],[12,1381,64],[16,1356,72],[20,1320,79],
    [22,1295,81],[24,1263,82],[26,1222,84],[28,1168,85],[29,1135,86],[30,1093,86],
    [31,1039,84],[32,971,84],[33,886,83],[34,797,82],[35,728,80],[36,678,77],
    [37,641,74],[38,612,73],[39,591,70],[40,575,66],[41,562,64],[43,543,58],
    [45,531,54],[48,521,48]
  ];
  function fly(row, source, layer, play) {
    const stage = document.getElementById('broadcast');
    const board = stage.getBoundingClientRect(), scale = 1920/(board.width||1920);
    const from = source?.getBoundingClientRect(), target = row.getBoundingClientRect();
    const x = from?.width ? (from.left-board.left+from.width/2)*scale : 1411;
    const y = from?.height ? (from.top-board.top+from.height/2)*scale : 735;
    const dx = (target.left-board.left+target.width*433/556)*scale-x;
    const dy = (target.top-board.top+target.height/2)*scale-y;
    const badge = layer(stage,'flight','12');
    badge.style.left = cqw(x-24);
    badge.style.top = cqw(y-33);
    const landing = play(badge,0,flight,(cx,width)=>{
      const t = (1411-cx)/890;
      return {transform:'translate('+cqw(t*dx)+','+cqw(t*dy)+') scale('+width/48+')'};
    });
    return {badge,landing};
  }

  function award(row, clock, commit, jury, source) {
    return scene(row,clock,async ({body,tile,layer,styles,play,digits})=>{
      const originalVisibility = source?.style.visibility || '';
      let committed = false;
      try {
        const journey = jury ? fly(row,source,layer,play) : null;
        if (source) source.style.visibility = 'hidden';
        // The bar changes well before the tile lands, but the total
        // updates only when the old digits have completely left the box.
        styles(row.querySelector('.country-name'),{zIndex:'1'});
        const wash = layer(body,'wash');
        const flare = layer(wash,'flare');
        const delay = jury ? 18 : 0;
        play(wash,delay,[[0,100],[1,99],[2,92],[3,54],[4,8],[5,0]],
          x=>({clipPath:'inset(0 0 0 '+x+'%)'}));
        play(flare,delay,[[0,100,0],[4,90,.95],[11,78,.33],[20,69,.1],[30,54,.86],
          [40,29,.66],[45,13,.88],[56,-20,0]], (x,opacity)=>({
          transform:'translateX('+x+'%)',opacity
        }));
        play(wash,delay,[[36,1],[56,0]],opacity=>({opacity}));
        const roll = dy=>({transform:'translateY('+pct(dy*100/60)+')'});
        const old = digits();
        const departure = play(old,delay,[[22,0],[24,-1],[25,-3],[26,-6],[27,-12],[28,-40],[30,-61]],roll);
        if (!(await (journey?.landing || departure))) return false;
        if (commit() === false) return false;
        committed = true;
        old.remove();
        if (journey) journey.badge.remove();
        else play(tile,0,[[0,0],[2,17],[5,78],[8,141],[10,260]],
          size=>({clipPath:mask(size,100,66,100,33)}));
        await play(digits(),0,[[2,61],[3,44],[4,40],[5,35],[6,29],[7,22],[8,16],[9,13],[10,9],
          [13,3],[17,0]],roll);
      } finally {
        if (!committed && source) source.style.visibility = originalVisibility;
      }
    });
  }

  return {
    enter,mask,
    twelve:(row,clock,commit,sourceTile)=>award(row,clock,commit,true,sourceTile),
    publicAward:(row,clock,commit)=>award(row,clock,commit,false)
  };
});
