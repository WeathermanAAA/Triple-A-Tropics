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
      const frames = keys.map(([at,...args]) => ({offset:(at-start)/duration,...pose(...args)}));
      const {offset,easing,...initial} = frames[0];
      // Keep the delayed state cheap. A zero-radius heart previously
      // installed a forty-vertex polygon on every waiting layer. Drop
      // that mask entirely once the heart has grown past the face.
      const iris = initial.clipPath?.startsWith('polygon(');
      if(iris&&pose!==badge)initial.clipPath=pose===scriptOut?'none':'inset(50%)';
      styles(el, initial);
      const job = clock.animate(el, frames, {
        duration:duration*frame, delay:(start+delay)*frame, easing:'linear', commitStyles:false
      }).then(ok=>{
        if(ok&&iris){
          if(pose===scriptOut)el.style.visibility='hidden';
          el.style.clipPath='none';
        }
        return ok;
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

  // Use one mask per distinct face and radius. An overview formerly
  // rebuilt the same forty-point polygons for every one of the 26 rows.
  function iris(...box) {
    const keys = new Map();
    return size=>{
      if (!keys.has(size)) keys.set(size, {clipPath:mask(size,...box)});
      return keys.get(size);
    };
  }
  const scriptIn = iris(520,60), scriptOut = iris(520,60,260,30,true);
  const cap = iris(100,60), badge = iris(48,66,97,33);
  const flag = iris(72,72,37,33), publicBadge = iris(76,66,125,33);
  // f1503–1514. The point tile is cut by the left rim of a heart
  // centred 49 px inside the score cap. Preserve the same anchor and
  // fractional travel on the wider (76 vs 48 px) public face.
  const badgeEdge = [[0,96],[1,100],[2,104],[3,108],[4,116],[5,122],
    [6,132],[7,146],[8,164],[9,184],[10,207],[11,230]];
  const publicEdge = badgeEdge.map(([at,size])=>[at,96+(size-96)*76/48]);

  // Left edges sampled from the two banks where they split apart.
  // The overview peels in opposite directions. In the compact reveal
  // the two stacks both follow the top row, one frame behind per slot.
  const overviewEdge=[540,540,540,540,540,529,502,476,462,453,447,441,
    437,433,430,427,425,423,421,419,418,416,415,414,413,412,411,410];
  const compactEdge=[465,458,449,442,437,433,429,426,423,421,419,417,
    416,414,413,412,411,410,409,408,407,406,405,404,403,402];
  // [frame, height, aperture width] relative to each seed handoff.
  // Incoming also records x on each side while the jury panel opens.
  const slabs = {
    compact:[[0,81,206],[1,79,239],[2,77,278],[3,75,327],[4,72,390],
      [5,70,492],[6,68,936],[7,66,1800],[10,64],[13,62],[18,60],
      [25,60],[32,60],[38,60],[46,60],[52,60],[56,60]],
    overview:[[0,68,408],[1,68,478],[2,68,561],[3,68,682],[4,68,882],
      [5,68,1200],[6,68,1600],[7,67,1970],[8,67],[9,66],[10,65],
      [13,64],[16,63],[20,61],[25,60],[31,60],[43,60],[56,60]],
    incoming:[[0,68,206,460,960],[1,68,354,460,963],[2,68,466,458,969],
      [4,68,714,448,981],[5,68,870,444,987],[7,67,1580,437,993],
      [8,66,2160,434,995],[11,65,0,410,982],[13,64,0,379,960],
      [14,63,0,356,938],[16,62,0,291,881],[18,61,0,243,836],
      [21,60,0,200,796],[25,60,0,167,766],[29,60,0,147,749],
      [34,60,0,132,736],[41,60,0,124,728],[56,60,0,124,728]]
  };

  // Stage-space apertures depend on the slot, never the ballot. Save
  // their percentage geometry for later juries and resized viewports.
  const entrances=new Map();
  function entrance(kind, slot, left) {
    const overview = kind==='overview', compact = kind==='compact';
    const open = overview ? 28 : compact ? 18 : 19;
    const targetX = (overview ? 410 : compact ? 408 : 124) + (left ? 0 : 604);
    const y = compact ? 380+slot*80 : 138+slot*67;
    const aperture = [], travel = [];
    for (const [at,height,size,a,b] of slabs[kind]) {
      const expand = Math.max(0,Math.min(1,(at-43)/13));
      const w = 500+20*expand;
      let x = left ? a : b;
      if (compact || overview) {
        const edge = compact ? compactEdge[Math.max(0,at-slot)] ?? 402 :
          overviewEdge[at+(left ? slot : 12-slot)] ?? 410;
        x = left ? edge : 1420-edge;
      }
      const dx = (x-targetX)*(1-expand);
      travel.push([at,dx,w,height]);
      if (size) aperture.push([at,size,w,height,960-targetX-dx,height/2+540-y]);
    }
    // Keep the opening in stage space. Overlap the front seed by one
    // frame so its retirement cannot leave an empty refresh at the join.
    aperture.unshift([-1,0,...aperture[0].slice(2)]);
    aperture.push([10,2900,520,60,260,30]);
    return {
      open,
      aperture:aperture.map(([at,...args])=>[at,{clipPath:mask(...args)}]),
      travel:travel.map(([at,dx,w,h])=>[at,{
        transform:'translateX('+pct(100*dx/520)+') scale('+w/520+','+h/60+')'
      }])
    };
  }
  function separate(body,play,kind,slot,left){
    const key=kind+(left?'L':'R')+slot;
    if(!entrances.has(key))entrances.set(key,entrance(kind,slot,left));
    const {open,aperture,travel}=entrances.get(key);
    play(body,open,aperture,pose=>pose);
    play(body,open,travel,pose=>pose);
  }

  function enter(row, clock, kind, index, columnSize = kind==='compact' ? 5 : 13) {
    return scene(row,clock,({body,score,tile,layer,styles,play,digits})=>{
      const overview = kind==='overview', compact = kind==='compact';
      const left = index < columnSize, slot = index % columnSize, dir = left ? 1 : -1;
      const stagger = index*(compact ? 1 : 2);
      const lettering = stagger + (overview ? 11 : compact ? 0 : 3);
      const total = stagger - (kind==='incoming' ? 8 : 0);
      const wipeStart = compact ? slot : (overview ? 5 : -3) + (left ? 12-slot : slot);
      // Vertical gradients can retract as a single texture. A moving
      // clip on every pale, dark and leading face repainted the board.
      const wipe = w=>({transformOrigin:left?'0 50%':'100% 50%',transform:'scaleX('+w/100+')'});
      const name = row.querySelector('.country-name');
      styles(body,{transformOrigin:'0 50%'});
      separate(body,play,kind,slot,left);

      // The leader is still purple through the name reveal. The blue
      // underneath advances from the end cap, f316–338 of the overview.
      if (overview && row.classList.contains('bv2-leading')) {
        const cover = layer(body,'leader');
        styles(name,{zIndex:'1'});
        play(cover,0,[[94,100],[95,93.3],[97,77.5],[100,56],[103,37.3],
          [106,22.5],[109,11.5],[112,4.3],[114,1.4],[116,0]],wipe);
      }
      const face = layer(body,'face');
      const dark = layer(face,'dark');
      const pale = layer(face,'pale');
      const script = layer(face,'script');
      const title = layer(script,'title',row.dataset.name || name.textContent);
      play(pale,wipeStart,[[32,100],[33,94],[36,59],[39,28],[42,9],[45,.4],[46,0]],wipe);
      play(dark,wipeStart,[[40,100],[42,96],[45,78],[48,59],[52,41],[56,24],
        [60,11],[64,3],[68,0]],wipe);
      play(script,lettering,[[32,0],[36,42],[42,170],[45,310],[48,570],[53,1100]],scriptIn);
      play(title,lettering,[[32,167],[39,133],[48,78],[54,55],[63,26],[70,11],[80,0]],
        dx=>({transform:'translateX('+pct((left?dx:-.32*dx)*100/520)+') scaleX(1.09) skewX(-4deg)'}));
      play(face,lettering,[[60,0],[63,25],[66,70],[69,130],[72,222],[74,525],[77,1100]],scriptOut);
      play(name,lettering,[[62,50],[67,40],[76,11],[80,3],[85,0]],dx=>({translate:cqw(dir*dx)}));

      // Three nested hearts pass across the cap. The bright award
      // follows the left curve of a *larger* heart centred on the total.
      const blue = layer(body,'end-blue'), shadow = layer(body,'end-shadow');
      play(blue,total,[[68,0],[70,10],[71,18],[72,27],[73,38],[74,52],
        [75,76],[76,121],[77,164],[78,205]],cap);
      play(shadow,total,[[78,0],[81,5],[84,12],[87,24],[89,35],[91,53],
        [93,87],[94,112],[95,150],[97,225]],cap);
      play(score,total,[[89,0],[93,7],[96,16],[99,29],[101,43],[103,67],
        [104,87],[105,115],[106,145],[108,225]],cap);
      play(digits(),total,[[99,0],[101,.025],[102,.12],[103,.26],[104,.58],[105,.91],[106,1]],
        scale=>({transform:'scaleX('+scale+')'}));
      if (compact) play(tile,total+103,badgeEdge,badge);
      play(row.querySelector('.flag-slot'),lettering,[[104,0],[107,3],[109,5],[111,11],[112,15],
        [113,29],[114,43],[115,48],[117,53],[120,57],[123,62],[127,70],[131,84],[133,135]],flag);
    });
  }

  // Centre x and width tracked from the inset (f2104) to France (f2152).
  // The tile follows a straight line. Reproject the distance fraction onto
  // the actual recipient's path and retain the emphatic central speed-up.
  const flight = [
    [0,1411,48],[2,1409.5,49],[4,1407,50],[6,1402.5,53],[8,1397,56],[10,1390,60],[12,1381,64],[16,1356,72],[20,1320,79],
    [22,1294.5,81],[24,1263,82.5],[26,1222,84],[27,1198,85],[28,1168,86],[29,1135,85.5],[30,1093,85],
    [31,1039.5,83.5],[32,971,83],[33,885,82],[34,797.5,81],[35,728,79],[36,678,76],
    [37,641,74],[38,612,71],[39,591,68],[40,575,66],[41,562,64],[42,551,60],
    [43,543,57],[44,536,54.5],[45,531,52.5],[46,527,50.5],[47,524,49],[48,521,48]
  ];
  // Match velocity on either side of each measured frame. Translation
  // and enlargement have different turning points, so interpolate them
  // independently and keep the native compositor in charge of both.
  function smooth(samples,column=1) {
    const slope = samples.slice(1).map((sample,i)=>
      (sample[column]-samples[i][column])/(sample[0]-samples[i][0]));
    const tangent = samples.map((_,i)=>{
      const a=slope[i-1], b=slope[i];
      return a*b>0 ? 2*a*b/(a+b) : 0;
    });
    return samples.map((sample,i)=>{
      const v=slope[i], start=tangent[i]/(3*v), end=1-tangent[i+1]/(3*v);
      return [sample[0],sample[column],v ?
        'cubic-bezier(.333333,'+start+',.666667,'+end+')' : 'linear'];
    });
  }
  const route = smooth(flight), size = smooth(flight,2);
  // Top edge of the 166/178 ink in the 60 px slot, relative to its
  // resting baseline. The last visible old stroke is at f2150 and
  // the new numeral first peeks above the lower lip at f2155.
  const rollOut = smooth([[22,0],[23,-1],[24,-2],[25,-4],[26,-6],
    [27,-12],[28,-42],[29,-55],[30,-61]]);
  const rollIn = smooth([[0,61],[3,46],[5,37],[6,31],[8,19],[10,9],
    [12,4],[14,1],[16,0],[17,0]]);

  function fly(row, source, layer, play) {
    const stage = document.getElementById('broadcast');
    const board = stage.getBoundingClientRect(), scale = 1920/(board.width||1920);
    const from = source?.getBoundingClientRect(), target = row.getBoundingClientRect();
    const x = from?.width ? (from.left-board.left+from.width/2)*scale : 1411;
    const y = from?.height ? (from.top-board.top+from.height/2)*scale : 735;
    // The real tile centre accounts for subpixel layout of the badge
    // and its row. Fall back to the master when the tile is hidden.
    const end = row.querySelector('.award-tile').getBoundingClientRect();
    const measured = end.width>0 && end.width<target.width*.25;
    const dx = ((measured ? end.left+end.width/2 : target.left+target.width*433/556)-board.left)*scale-x;
    const dy = ((measured ? end.top+end.height/2 : target.top+target.height/2)-board.top)*scale-y;
    const badge = layer(stage,'flight','12');
    badge.style.left = cqw(x-24);
    badge.style.top = cqw(y-33);
    const landing = play(badge,0,route,(cx,easing)=>{
      const t = (1411-cx)/890;
      return {translate:cqw(t*dx)+' '+cqw(t*dy),easing};
    });
    play(badge,0,size,(width,easing)=>({transform:'scale('+width/48+')',easing}));
    return {badge,landing};
  }

  // f2122 is the start of the cue. The edge crosses x510, 352, 194 on
  // f2124–2126, almost linearly through the middle. The light pools stay
  // fixed on the bar. Only the broad shadow follows the passing badge.
  const sweep = smooth([[0,420],[1,420],[2,386],[3,228],[4,70],[5,0]]);
  function illuminate(body,delay,layer,styles,play) {
    const wash = layer(body,'wash');
    play(wash,delay,sweep,(x,easing)=>({clipPath:'inset(0 0 0 '+pct(x*100/420)+')',easing}));
    const shadow = layer(wash,'cast');
    play(shadow,delay,[[16,100,0],[18,65,.36],[21,18,.88],[24,0,1],
      [28,0,.94],[34,0,.68],[40,6,.33],[48,26,0]],(x,opacity)=>({
      transform:'translateX('+x+'%)',opacity
    }));
    // Coordinates in the 420 × 60 body, relative to the wash cue.
    for (const [x,y,peak,level] of [[362,-3,6,.75],[111,-2,13,.82],
      [47,0,35,.69],[246,14,35,.88],[85,59,42,.94]]) {
      const pool = layer(wash,'flare');
      styles(pool,{left:pct(x*100/420),top:pct(y*100/60)});
      play(pool,delay,[[Math.max(0,peak-9),0],[peak,level],[peak+12,0]],
        opacity=>({opacity,easing:'ease-in-out'}));
    }
    // The persistent blue face and centre-line lights are already in
    // place underneath when the last pool leaves the lower edge.
    play(wash,delay,[[42,1],[56,0]],opacity=>({opacity}));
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
        const delay = jury ? 18 : 0;
        illuminate(body,delay,layer,styles,play);
        const roll = (dy,easing)=>({transform:'translateY('+pct(dy*100/60)+')',easing});
        const old = digits();
        const departure = play(old,delay,rollOut,roll);
        // Both endpoints are at f2152. Keep the opaque tile in front
        // until the ink clears even if their native finish events split.
        if (!(await departure) || (journey && !(await journey.landing))) return false;
        if (commit() === false) return false;
        committed = true;
        old.remove();
        if (journey) journey.badge.remove();
        else play(tile,0,publicEdge,publicBadge);
        await play(digits(),0,rollIn,roll);
      } finally {
        if (!committed && source) source.style.visibility = originalVisibility;
      }
    });
  }

  return {
    enter,mask,flight,rollOut,rollIn,sweep,
    twelve:(row,clock,commit,sourceTile)=>award(row,clock,commit,true,sourceTile),
    publicAward:(row,clock,commit)=>award(row,clock,commit,false)
  };
});
