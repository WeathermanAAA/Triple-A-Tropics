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
  function incomingDelay(index, rowsPerColumn, firstVisible = 0) {
    // f1462–1487: right bank from the bottom up, then the left.
    // In a scrolled roster, stagger the visible bank instead of starting
    // every slot past rank 13 on the very same frame.
    const slot = Math.max(0,Math.min(12, index % rowsPerColumn - firstVisible));
    return (34 + (index < rowsPerColumn ? 13 : 0) + Math.min(12, rowsPerColumn - 1) - slot) * frame;
  }
  // Uppercase advances in 1/1000 em for Adventor on blue and Source Sans 3
  // on white. Reserve the badge lane for both before the first award.
  // Layout never has to measure a label during the turn.
  const advances=[740,574,813,744,536,485,872,683,226,482,591,462,919,
    740,869,592,871,607,498,426,655,702,960,609,592,480];
  const whiteAdvances=[578,609,584,638,552,530,642,678,309,514,621,524,769,
    669,688,602,688,622,560,560,668,564,819,578,535,542];
  function labelWidths(text) {
    let blue=0,white=0;
    for(const ch of text.toUpperCase().normalize('NFD').replace(/\p{Mark}/gu,'')){
      const i=ch.charCodeAt(0)-65;
      blue+=61+(advances[i] || (ch===' '?277:700));
      white+=60+(whiteAdvances[i] || (ch===' '?200:700));
    }
    return {blue:blue/1000,white:white/1000};
  }
  function fit({blue,white},overview) {
    // On the 603px public row the name starts at 79 and the tile at 393.
    if(overview)return 300/Math.max(300,34*blue);
    return 312/Math.max(312,31.8*blue,33.6*white);
  }
  function labelFit(text,overview=false) {
    return fit(labelWidths(text),overview);
  }

  // A long name can fit at rest but disappear behind the rising badge
  // when its final letters arrive first. Scale only the extra tracking.
  function awardSpacing(text,white,overview,tracking){
    const widths=labelWidths(text), size=white?33.6:overview?34:31.8;
    const lane=(overview?309:317)/fit(widths,overview);
    const room=lane/size-(white?widths.white:widths.blue);
    return clamp(room/(tracking*Math.max(1,Array.from(text).length-1)));
  }

  // Upper edge of the reaction panel in the 1080-line master. Most of
  // the travel fits between f1809 and f1811. Both pictures share one seam.
  const splitEdge=[[0,917],[2,914],[3,912],[5,908],[6,904],[7,898],[8,892],[9,884],[10,872],
    [11,854],[12,826],[13,716],[14,605],[15,576],[16,559],[17,547],
    [18,539],[19,532],[20,527],[21,523],[22,519],[23,517],[26,514]];
  function splitFrames(recipient){
    return path(trace(splitEdge),y=>({
      transform:'translateY('+(recipient?100*(y-514)/403:25*(y-917)/403)+'%)'
    }));
  }

  const flat = 'inset(0)';
  const right = percent => 'inset(0 ' + (100 - percent) + '% 0 0)';
  const left = percent => 'inset(0 0 0 ' + (100 - percent) + '%)';
  const fade = (a, b) => [{opacity:a}, {opacity:b}];
  const path = (samples, make) => {
    const start = samples[0][0], duration = samples[samples.length-1][0] - start;
    return samples.map(([at,...values]) => ({offset:(at-start)/duration,...make(...values)}));
  };

  // Keep every measured source frame. Fit the gaps in physical coordinates
  // before projecting either side of a hinge. The harmonic tangent goes to
  // zero at a hold or reversal, so a tile never grows beyond its final size.
  function trace(keys, subdivisions=3) {
    const rates=keys.map(([t,...v],i)=>v.map((x,j)=>{
      if(!i||i===keys.length-1)return 0;
      const a=keys[i-1],b=keys[i+1];
      const u=(x-a[j+1])/(t-a[0]),w=(b[j+1]-x)/(b[0]-t);
      return u*w>0?2*u*w/(u+w):0;
    }));
    const result=[];
    keys.forEach((a,i)=>{
      result.push(a);
      const b=keys[i+1];
      if(!b)return;
      const span=b[0]-a[0];
      for(let n=1;n<subdivisions;n++){
        const u=n/subdivisions,v=1-u;
        result.push(a.map((x,j)=>j===0?x+span*u:
          x+(b[j]-x)*u*u*(3-2*u)+span*u*v*(v*rates[i][j-1]-u*rates[i+1][j-1])));
      }
    });
    return result;
  }

  // The controller writes explicit endpoints on completion. Restore only
  // styles owned by this cue, never score text or permanent award classes.
  async function scene(row, clock, delay, sequence) {
    const added = [], original = new Map(), temporary = new Set();
    const body = row.querySelector('.row-body');
    function layer(parent, name, text) {
      const node = document.createElement('span');
      node.className = 'm24v-' + name;
      // One cleanup and accessibility boundary for each temporary tree.
      // Its children can be collected together once the parent detaches.
      if(!temporary.has(parent)){
        node.setAttribute('aria-hidden','true');
        added.push(node);
      }
      temporary.add(node);
      if (text !== undefined) node.textContent = text;
      parent.append(node);
      return node;
    }
    function play(node, start, end, frames, easing = 'linear', onFrame) {
      if (!temporary.has(node)&&!original.has(node)) original.set(node, {});
      const saved = original.get(node);
      for (const [key, value] of Object.entries(frames[0])) {
        if (key === 'offset' || key === 'easing') continue;
        if (saved && !(key in saved)) saved[key] = node.style[key] || '';
        node.style[key] = value;
      }
      return clock.animate(node, frames, {
        duration:(end - start) * frame, delay:delay + start * frame,
        easing,onFrame:onFrame&&(ms=>{if(ms>0)onFrame(ms);}),commitStyles:false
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
  function turn(poses, next, depth='1.5625cqw',mobile=false) {
    // Both faces share the very same projected top/bottom edge, even while
    // the twelve narrows to 515px and the winning face opens out to 526px.
    const profile=trace(poses.map(([f,a,tilt=0,x=0,w=520,y=0])=>[f,a,tilt,x,w,y]));
    const frames = path(profile, (angle, tilt, x, width, y) => ({
      transform:'translate3d('+x/19.2+'cqw,'+y/19.2+'cqw,0) scaleX('+width/520+') ' +
        'perspective('+(mobile?'440px':'47cqw')+') rotateZ(' + tilt*(mobile ? .42 : 1) + 'deg) translateZ(calc(-1 * '+depth+')) rotateX(' +
        (angle - (next ? 90 : 0)) + 'deg) translateZ('+depth+')',
      opacity:(next ? angle === 0 : angle === 90) ? 0 : 1
    }));
    // Edge-on faces stay invisible for their entire hold, then become
    // opaque at the hinge. Fading across a sample interval exposes a seam.
    const edge=frames.findIndex(f=>f.opacity===(next?1:0));
    const offset=next ? frames[edge-1].offset+.001 : frames[edge].offset-.001;
    frames.splice(edge,0,{offset,opacity:1});
    return frames;
  }
  // The bottom face is already over half exposed by f1225. Its final
  // ten degrees take as long as the first sixty (f1221–40).
  const flip = [[0,0],[1,2],[2,10],[3,33],[4,45],[6,58],[8,66],[10,73],[13,80],[16,86],[19,90]];
  const compactTurns=new Map();
  function compactTurn(depth='1.5625cqw'){
    if(!compactTurns.has(depth))compactTurns.set(depth,[turn(flip,false,depth),turn(flip,true,depth)]);
    return compactTurns.get(depth);
  }

  // ASC's tighter rows have less room for a projecting corner. At 45°
  // a square drum presents sqrt(2) times its height. Fit the whole drum,
  // never the faces separately, so the rotating edges stay joined.
  function drumProjection(poses,extraHeight){
    const profile=trace(poses.map(([t,a,roll=0,,,y=0])=>[t,a,roll,y]));
    return path(profile,(pitch,roll,y)=>{
      const angle=pitch*Math.PI/180;
      const height=(1+extraHeight*Math.sin(2*angle))/(Math.cos(angle)+Math.sin(angle));
      // Keep a small amount of the broadcast roll and vertical drift.
      return {transform:'translateY('+(-.7*y/19.2)+'cqw) scaleY('+height+') rotateZ('+(-.84*roll)+'deg)'};
    });
  }
  const compactProjection=drumProjection(flip,.14);

  // The end slots have occupied neighbours. Project the two faces of the
  // compact turn into exactly one row, sharing a moving horizontal edge.
  // At 45° each face occupies half the row, with no cropped lettering.
  function slotTurn(direction) {
    const pitch=trace(flip);
    return [false,true].map(incoming=>path(pitch,a=>{
      const angle=a*Math.PI/180,s=Math.sin(angle),c=Math.cos(angle);
      const y=direction*(incoming?-c:s)*50/(c+s);
      const away=incoming?c:s;
      // The exchange already eases the shared edge. Use its projected
      // position as time here, avoiding a second acceleration at 45°.
      return {offset:s/(c+s),transform:'translateY('+y+'%) scaleY('+1/(c+s)+') rotateX('+
        (-direction*(a-(incoming?90:0)))+'deg)',opacity:1,
        filter:away<.001?'none':'brightness('+(1-.46*away*away)+')'};
    }));
  }

  // Each run shares one score-clock observer. Its glyphs keep their actual
  // advance widths. Moving the tracking mustn't distort individual letters
  // or reveal the middle of a wide W at an arbitrary percentage cut.
  function run(parent, text, tracked=false) {
    // Build each word off-tree. A single tracking value drives all the
    // visible glyphs without a layout read or N per-frame DOM writes.
    const glyphs = Array.from(text, (letter,i) => {
      const glyph=document.createElement('span');
      glyph.className='m24v-letter';
      glyph.textContent=letter;
      glyph.style.visibility='hidden';
      if(tracked&&i)glyph.style.transform='translateX(calc('+i+' * var(--mv2-gap,0em)))';
      return glyph;
    });
    parent.append(...glyphs);
    let previousStart=0,previousEnd=0,previousGap=0;
    return (from,to,gap=0) => {
      if(from>=to)from=to=0;
      if(tracked&&to>1&&previousGap!==gap) {
        parent.style.setProperty('--mv2-gap',gap+'em');
        previousGap=gap;
      }
      if(previousStart===from&&previousEnd===to)return;
      const limit=Math.max(previousEnd,to);
      for(let i=Math.min(previousStart,from);i<limit;i++){
        const visible=i>=from&&i<to;
        if(visible!==(i>=previousStart&&i<previousEnd))
          glyphs[i].style.visibility=visible?'visible':'hidden';
      }
      previousStart=from;previousEnd=to;
    };
  }
  const clamp = n=>Math.min(1,Math.max(0,n));
  const frameAt = ms=>ms/frame+1e-5;

  // f1193: the hollow 1 appears before POINT, then the pearl passes
  // between the two impressions. For 10/12 the second digit fills first.
  function pointsFace({row, layer, play, continuous=false}, points, start, folding=false) {
    const face=layer(row,'points'), light=layer(face,'pearl');
    const ring=layer(face,'point-ring'), ink=layer(face,'point-ink');
    const word=layer(face,'point-word');
    const digits=String(points), suffix=points===1?'POINT':'POINTS';
    const hollow=run(ring,digits), solid=run(ink,digits);
    const print=run(word,suffix,true);
    const single=points<10;
    // Start with the units. Preserve the six-frame beat for 10 and
    // 12, splitting that interval for three- and four-digit awards.
    const count=digits.length,beat=6/Math.max(1,count-1);
    const remaining=at=>Math.max(0,Math.min(count,Math.ceil(((single?12:15)-at)/beat)));
    if(single)face.classList.add('m24v-single');
    if(folding)face.dataset.figures=String(digits.length);
    const reflection=continuous ? trace([[0,0],[3,5],[7,39],[10,81],[14,100]]) :
      [[0,0],[2,3.5],[5,10],[7,19],[8,28],[9,76],[10,86],[11,92],[14,100]];
    // The pearl continues to lose light as the upper face rolls away.
    const tint=folding
      ? [[2,.95],[10,.85],[15,.71],[19,.60],[23,.48],[27,.37],[31,.26],[35,.17],[39,.09]]
      : [[2,.95],[10,.83],[14,.72],[22,.53],[27,.34],[33,.23],[39,.08]];
    const shimmer=play(light,start+2,start+39,path(tint,opacity=>({opacity})));
    const cues=[
      play(light,start+1,start+15,path(reflection,p=>continuous ?
        {transform:'translateX('+(p-100)+'%)'} : {clipPath:right(p)})),
      play(ring,start-1,start+15,[
        {transform:'translateX(.58em)'},{offset:.25,transform:'translateX(0em)'},{transform:'translateX(0em)'}
      ],'linear',ms=>{
        const t=frameAt(ms)-1;
        hollow(0,t<0?0:Math.min(1+Math.floor(t),remaining(continuous?t:t+3)));
        solid(remaining(t),count);
        const n=Math.max(0,Math.min(suffix.length,1+Math.floor((t-2)*.8)));
        print(0,continuous && t>=0?suffix.length:n,.04*(1-clamp((t-2)/11)));
      })
    ];
    if(continuous){
      // Carry whole letters into the aperture at display refresh rate.
      // A stepped substring was especially noticeable on the short awards.
      Array.from(word.children).forEach((letter,i)=>{
        const at=start+1+i*1.1;
        cues.push(play(letter,at,at+8,[{opacity:0,translate:'0 100%'},{opacity:1,translate:'0 0'}],
          'cubic-bezier(.25,.57,.24,1)'));
      });
    }
    if(!folding){
      const opening=continuous ? trace([[0,0],[3,7],[6,44],[9,90],[12,100]]) :
        [[0,0],[3,3],[6,21],[7,82],[9,94],[12,100]];
      cues.push(play(face,0,12,path(opening,p=>({clipPath:right(p)}))));
    }
    return {face,cues,shimmer};
  }

  // f1230–56: an oversized hollow name rises inside the incoming face.
  // Its last visible letters drop away first. The new word resolves in
  // reverse, tightening its tracking in place. Keep the real label (and
  // accessible row) intact underneath, including across cancellation.
  // UK, f1245–1283. The M drifts from x1179 to x1158 before moving
  // most of the distance to its resting x1097 in one quick contraction.
  const blueSpacing=[[24,.184],[29,.166],[32,.133],[33,.055],[35,.031],[39,.013],[45,.003],[53,0],[62,0]];
  const whiteSpacing=[[17,.23],[22,.21],[25,.18],[26,.09],[30,.044],[37,.019],[47,0]];
  // White return, f1817–30. The outline pulls out to the left just
  // before the last N appears. The E on its left fills two frames later.
  const whiteExit=[[9,0],[11,.5],[13,1.2],[14,3.2],[15,5.7],[16,6.4],[17,6.7],[19,7],[22,7.6]];
  const whiteErase=[[11,0],[12,1],[14,2],[15,3],[18,4],[20,5],[22,6]];
  function tracking(knots,t) {
    for(let i=1;i<knots.length;i++){
      const [b,y]=knots[i];
      if(t>b) continue;
      const [a,x]=knots[i-1];
      return x+(y-x)*clamp((t-a)/(b-a));
    }
    return 0;
  }
  function lettering({body,layer,play,continuous=false,name=body.querySelector('.country-name')},start,white=false) {
    const text=name.textContent;
    const outline=layer(body,'outline');
    const ink=layer(body,'name-ink'), count=Array.from(text).length;
    const visible=continuous ? count : Math.min(9,count);
    const headline=Array.from(text).slice(0,visible).join('').replace(/\n/g,' ');
    const hollow=run(outline,headline,!white), solid=run(ink,text,true);
    if(white)outline.classList.add('m24v-dark');
    const rise=white?2:8, crest=white?9:14, erase=white?11:17;
    // The word is complete several frames before tracking settles.
    const spacing=white?whiteSpacing:blueSpacing;
    const spread=awardSpacing(text,white,false,spacing[0][1]);
    const write=spacing[0][0], end=spacing.at(-1)[0];
    const fillAt=white?Array.from({length:count},(_,i)=>write+Math.floor(11*i/Math.max(1,count-1))):null;
    const cues=[
      play(outline,start+rise,start+crest,[
        {transform:'translate3d(0,105%,0)'},{transform:'translate3d(0,0,0)'}
      ],white?'cubic-bezier(.24,.37,.38,1)':'cubic-bezier(.32,.05,.34,1)'),
      play(name,start,start+end,fade(0,1),'steps(1,end)',ms=>{
        const t=frameAt(ms), moving=white?(t>=22?1:tracking(whiteErase,t)/6):clamp((t-erase)/(continuous?9:12));
        hollow(0,t<rise?0:Math.ceil(visible*(1-moving)-1e-6),white?0:.037*(1-moving));
        if (white && t>=9 && t<22) outline.style.translate=-tracking(whiteExit,t)+'% 0';
        else if (!white && !continuous && moving>0 && moving<1) outline.style.translate=(-14*moving)+'% 0';
        else outline.style.translate='';
        let n=0;
        if(t>=write&&t<end){
          if(white){while(n<count && t>=fillAt[n])n++;}
          else n=Math.min(count,1+Math.floor(clamp((t-write)/11)*count));
        }
        solid(count-n,count,spread*tracking(spacing,t));
      })
    ];
    // The blue list's pearl washes across the type. The white twelve
    // carries a separate set of reflections *behind* the black ink.
    if(!white)cues.push(play(layer(body,'glint'),start+8,start+25,path([
      [8,100,.95],[10,97,.9],[12,92,.87],[14,84,.81],
      [15,76,.76],[16,46,.51],[17,15,.25],[19,4,.16],[21,0,.1],[25,0,0]
    ],(x,opacity)=>({transform:'translate3d('+x+'%,0,0)',opacity}))));
    return cues;
  }

  // f1826–50: the large hollow total slides in, then 215 is inked
  // 5, 15, 215. A two-digit score shares the same final landing time.
  // In the overview, the leftmost hollow glyph always stops the same
  // distance from the other digits. The slide itself has a fixed travel
  // in source pixels, independent of digit count (Sweden, Australia).
  const rankSlide=path([[0,130],[2,119],[3,80],[4,28],[5,18],[6,12],[8,5],[11,0]],
    x=>({transform:'translate3d('+x/19.2+'cqw,0,0)'}));
  const rankBeats=[
    {erase:[20],write:[23]},                    // Germany, f363–366
    {erase:[17,23],write:[20,26]},              // Australia, f348–357
    {erase:[16,20,23],write:[20,23,27]},        // Sweden, f340–351
    {erase:[14,17,20,23],write:[17,20,23,27]}
  ];
  function score({body,layer,play,continuous=false,total=body.querySelector('.score-total')},start,{white=false,darkInk=white,overview=false}={}) {
    const text=total.textContent;
    const digits=layer(body,'digits'), ink=layer(body,'total-ink');
    const hollow=run(digits,text),solid=run(ink,text);
    const count=text.length, beats=overview&&rankBeats[count-1];
    const finish=beats?beats.write.at(-1):white?24:25;
    if(darkInk)digits.classList.add('m24v-dark');
    // The 215 outline already peeks in at f1826. Use the actual width
    // of the digits so one- and four-digit totals enter from the same edge.
    const slide=white ? [[-1,1.8],[0,.76],[1,.25],[2,.15],[3,.095],[4,.052],[6,.02],[9,0]]
                      : [[0,1.35],[2,1.31],[3,.57],[4,.24],[5,.1],[7,.03],[10,0]];
    const erase=white?[13,17,20]:[16,22];
    const write=white?[17,20,24]:[19,25];
    // Fit the same right-to-left cadence to other score lengths.
    const beat=(times,i)=>count===times.length?times[i]:
      Math.round(times.at(-1)-(count-1-i)*Math.min(5,11/count));
    const eraseAt=beats?beats.erase:Array.from(text,(_,i)=>beat(erase,i));
    const writeAt=beats?beats.write:Array.from(text,(_,i)=>beat(write,i));
    return [
      overview?play(digits,start,start+11,rankSlide):
      play(digits,start+slide[0][0],start+slide.at(-1)[0],path(slide,x=>({
        transform:'translate3d('+x*100+'%,0,0)'
      }))),
      play(total,start,start+finish,fade(0,1),'steps(1,end)',ms=>{
        const t=frameAt(ms);
        let outlineCount=count,inkCount=0;
        for(let i=0;i<count;i++){
          if(t>=eraseAt[i])outlineCount--;
          if(t>=writeAt[i])inkCount++;
        }
        hollow(0,continuous?count-inkCount:outlineCount);
        solid(count-inkCount,t>=finish?0:count);
      })
    ];
  }

  // Ranked overview, Sweden f298–351. Reuse the score ink and the
  // cleanup path of the working rows, including if playback is reset.
  const rankSpacing=[[68,.17],[73,.159],[75,.12],[77,.037],[79,.012],[84,0]];
  const rankOutline=path([[51,109],[53,81],[54,66],[55,37],[56,13],[57,3],[59,0]],
    y=>({transform:'translateY('+y+'%)'}));
  const overviewType=Object.freeze({rankOutline,rankSlide,rankBeats});
  function overviewRow(row,clock,lag,geometry) {
    return scene(row,clock,lag*frame,fx=>{
      const {body,layer,play}=fx;
      const name=body.querySelector('.country-name'),text=name.textContent;
      const count=Array.from(text).length, visible=Math.min(count,9);
      const outline=layer(body,'outline'),ink=layer(body,'name-ink');
      const hollow=run(outline,Array.from(text).slice(0,visible).join(''));
      const solid=run(ink,text,true),spread=awardSpacing(text,false,true,rankSpacing[0][1]);
      return completed([
        ...geometry(fx), ...score(fx,78,{overview:true}),
        play(outline,51,59,rankOutline),
        // The outline recedes from the right. The smaller characters
        // fill from that same end: N at f314, EN at f316, SWEDEN at f325.
        play(name,0,87,fade(0,1),'steps(1,end)',ms=>{
          const t=frameAt(ms),gone=clamp((t-62)/12);
          const n=t<68||t>=87?0:t>=79?count:1+Math.floor((count-1)*Math.min(.999,(t-68)/10));
          hollow(0,Math.max(0,visible-Math.round(gone*visible)));
          if(gone>0&&gone<1)outline.style.translate=(-7*gone)+'% 0';
          solid(count-n,count,spread*tracking(rankSpacing,t));
        })
      ]);
    });
  }

  function flagIn({row, layer, play, flag=row.querySelector('.flag-slot')}, start) {
    const back = layer(row,'back');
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
  const badgeRise=path(trace([[0,0],[1,3],[2,8],[3,18],[4,81],[5,92],[6,97],[8,100],
    [20,100],[21,101.67],[23,103.33],[25,106.67],[30,110],[31,113.3334],[35,113.3334]]),
    height=>{
      const inset=100*4/68, margin=Math.max(0,(100-height*60/68)/2);
      return {clipPath:'inset('+(height<100?100-inset-height*60/68:margin)+'% 0 '+(height<100?inset:margin)+'%)'};
    });
  const badgeReflection=path(trace([[20,-75,0],[22,-53,.66],[26,-20,.93],[29,12,1],[32,48,.68],[34,75,0]]),
    (x,opacity)=>({transform:'translate3d('+x+'%,0,0)',opacity}));
  const badgeInk=path(trace([[0,100],[1,54],[2,19],[3,12],[5,7],[7,4],[10,2],[14,0],[15,0]]),
    y=>({transform:'translate3d(0,'+y+'%,0)'}));
  // f1828–1863, Sweden's 12. The lower edge extends first. Tracking
  // the two edges separately avoids a jump when the reflection passes.
  const twelveRise=path(trace([[0,68,0],[1,65,2],[2,60,3],[3,52,4],[4,15,4],
    [5,9,4],[6,6,4],[7,4,4],[25,4,4],[26,4,3],[28,4,2],
    [29,2,2],[31,2,0],[32,1,0],[33,0,0],[35,0,0]]),
    (top,bottom)=>({clipPath:'inset('+top*100/68+'% 0 '+bottom*100/68+'%)'}));
  function badge({row, layer, play, tile=row.querySelector('.award-tile')}, start, points, juryTwelve=false) {
    const face = layer(tile,'badge');
    const ink = layer(face,'badge-ink',points);
    const flash = layer(face,'flash');
    return [
      play(tile,start,start+35,juryTwelve?twelveRise:badgeRise),
      play(flash,start+20,start+34,badgeReflection),
      play(ink,start+25,start+40,badgeInk)
    ];
  }

  // Native playback and the seekable Studio timeline share the same local
  // frame numbers. Each caller owns the layers, the clock and its cleanup.
  function compactFrames(fx, points) {
    const {face,cues,shimmer} = pointsFace(fx,points,fx.continuous ? 6 : 9);
    const [flipOut,flipIn]=compactTurn(fx.depth);
    return [
      shimmer, ...cues,
      ...(fx.drum ? [fx.play(fx.drum,37,56,compactProjection)] : []),
      fx.play(face,37,56,flipOut),
      fx.play(fx.body,37,56,flipIn),
      ...(fx.print ? fx.print(37) : [...lettering(fx,37), ...score(fx,72)]),
      ...(fx.star ? fx.star(84,points) : [...flagIn(fx,72), ...badge(fx,84,points)])
    ];
  }
  function compact(row, points, clock, delay = 0) {
    return scene(row,clock,delay,fx=>completed(compactFrames(fx,points)));
  }

  // Denmark f1503–1544. A dark tab comes out of the plate, then the
  // flag swings forward from its outer edge. The flag briefly passes
  // its resting position before turning square. Keep the compact cue
  // separate: that reveal starts on a different face.
  const flagPose=(x,width,height=44)=>({
    transform:'translateX('+x*100/44+'%) scale('+width/44+','+height/44+')'
  });
  const tabSwing=path(trace([
    [29,0],[32,4],[36,16],[40,22],[44,28],[48,36],[54,44],
    [58,39],[62,41],[67,43],[69,44]
  ]),w=>flagPose(44-w,w));
  const flagSwing=path(trace([
    [44,18,0,44],[46,15,2,43],[48,10,7,41],[50,7,11,40],
    [52,3,18,38],[54,1,26,36],[55,3,32,35],[58,5,33,34],
    [60,5,34,36],[63,3,38,40],[66,1,42,43],[69,0,44,44]
  ]),flagPose);

  // Denmark, f1474–92. The near and far edges initially span 512
  // and 484px. The face expands to its flat 520px width as it turns.
  const incomingTurn=path(trace([[0,-89,.958],[1,-75,.958],[2,-53,.962],[3,-43,.965],
    [4,-37,.968],[5,-32,.971],[6,-26,.974],[8,-18,.979],[12,-8,.992],[15,-3,.998],[18,0,1]]),
    (a,w)=>({transform:'perspective(54.6875cqw) rotateX('+a+'deg) scaleX('+w+')'}));
  const incomingLight=path(trace([[0,0],[1,.4],[18,.42],[49,.42],[60,.59],[75,.87],[81,1]]),
    opacity=>({opacity}));
  // Give dark outline letters enough backing as the white plate arrives.
  const incomingPearl=incomingLight.map(({offset,opacity})=>({offset,opacity:1-(1-opacity)**2}));
  function incomingFrames(fx) {
    const {row,flag=row.querySelector('.flag-slot')}=fx;
    const back=fx.layer(row,'back');
    back.style.transformOrigin='left center';
    return [
      fx.play(fx.body,0,18,incomingTurn),
      fx.play(row,0,81,fx.continuous ? incomingPearl : incomingLight),
      ...(fx.print ? fx.print(0) : [...lettering(fx,0), ...score(fx,36)]),
      fx.play(back,29,69,tabSwing),
      fx.play(flag,44,69,flagSwing)
    ];
  }
  function incoming(row, clock, delay = 0) {
    return scene(row,clock,delay,fx=>completed(incomingFrames(fx)));
  }

  // Local fold clock, relative to each bar. Reference pixels at the
  // badge centre, measured across all nine moving plates f1428–1508.
  // Frame, pitch factor, lateral drift, vertical drift, exposed top edge,
  // and badge height before projection. The badge regains its overhang
  // during the return, well before the surface has turned back to flat.
  const fold = [
    [0,0,0,0,0,68],[2,.04,-.1,1.8,2,67],[4,.18,-.5,3.6,5,63],[6,.40,-1.7,6,9,60],
    [8,.66,-4,7.6,13,60],[10,.81,-7.2,7.8,13,60],[12,.92,-10,6.5,11,60],
    [14,.97,-11.9,4.8,9,60],[16,1,-13,3.9,7,60],[20,1,-13,4.1,7,60],
    [24,.99,-12.3,4.5,7,60],[28,.95,-11.2,5.9,9,60],[32,.89,-9.6,6.8,11,60],
    [36,.82,-7.4,7.9,13,60],[40,.69,-5.2,8,13,66],[44,.55,-3.1,7,12,66],
    [48,.36,-1.6,5.4,9,66.5],[52,.21,-.8,3.5,6,67],[56,.08,-.3,2.1,3,67.5],
    [60,.02,0,.9,1,68],[64,0,0,0,0,68]
  ];
  function foldFrames(surface) {
    return path(trace(fold),(k,x,y,edge,badgeHeight)=>{
      const height = surface==='tile' ? badgeHeight/68 : 1;
      // Anchor the narrow top face to the upper lip of the body. A
      // translated copy of the entire bar showed through its side edge.
      const depth=edge/(60*Math.cos(50*k*Math.PI/180));
      const lip=surface==='edge'?' translateY(-48%) scaleY('+depth+') translateY(-50%)':'';
      return {transform:'translate3d('+ x/19.2 +'cqw,'+ y/19.2 +
        'cqw,0) perspective(46.875cqw) rotateY('+20*k+'deg) rotateX('+
        -50*k+'deg) scale('+(1-.1*k)+','+((1+.04*k)*height)+')'+lip};
    });
  }
  const bodyFold = foldFrames('body'), tileFold = foldFrames('tile'), edgeFold = foldFrames('edge');
  // UK f1428–84. The flag remains upright, its last 3px still visible
  // even at peak pitch. Both the tuck and its release have a quick turn.
  const tuckPath = trace([[0,0],[2,1],[4,3],[6,7],[7,12],[8,29],[9,33],
    [10,36],[12,38],[16,39],[24,38.5],[32,37],[36,35],[40,31],
    [42,23],[44,11],[46,8],[48,6],[52,3],[56,0]]);
  const tuck = path(tuckPath,x=>({transform:'translate3d('+x/19.2+'cqw,0,0)'}));
  const wideTuck = path(tuckPath,x=>({transform:'translate3d('+x*100/44+'%,0,0)'}));

  // The row carries the translation. Its two surfaces rotate about the
  // same axis, leaving the flag upright as it tucks behind them. Travel
  // starts one frame apart but every position lands at f1501.
  // Joint fit to the x/y centres of badges 1–8 and 10 after removing
  // the fold's own offset. The short vertical lifts ease off sooner
  // than the long cross-board flights, despite their common landing.
  const travelCurves = [
    [.572,.492],[.562,.448],[.563,.437],[.561,.441],[.530,.570],
    [.544,.459],[.509,.544],[.541,.472],[.555,.446]
  ].map(([a,b])=>'cubic-bezier('+a+',0,'+b+',1)');
  function transferFrames(fx,travelFrames,points,i=awardIndex(points)) {
    const {row,tile=row.querySelector('.award-tile'),flag=row.querySelector('.flag-slot')}=fx;
    const start = 2*i;
    const travel = 6.24+.99*i;
    // The opening ballot has its own multi-stop path to keep the two
    // groups separated. Only fit a curve to a direct transfer.
    if(travelFrames.length===2){
      travelFrames=[{...travelFrames[0],easing:travelCurves[Math.round(i)]},travelFrames[1]];
    }
    const edge = fx.layer(row,'edge');
    return [
      fx.play(row,travel,72.78,travelFrames),
      fx.play(fx.body,start,start+64,bodyFold),
      fx.play(tile,start,start+64,fx.star ? bodyFold : tileFold),
      fx.play(edge,start,start+64,edgeFold),
      fx.play(flag,start,start+56,fx.star ? wideTuck : tuck)
    ];
  }
  function transfer(row,base,travelFrames,clock,points) {
    row.style.transform = base;
    return scene(row,clock,0,fx=>{
      row.classList.add('m24v-folding');
      return completed(transferFrames(fx,travelFrames,points))
        .finally(()=>row.classList.remove('m24v-folding'));
    });
  }

  // f1436–60. The window rises nearly level at first. Its tilt and
  // lateral drift build as it slows, exposing the blue underside at f1448.
  function hostFrames() {
    const bottom=[528,524,512,488,449,400,348,300,258,221,190,162,138,116,97,79,64,50,38,26,16,6,-3,-12,-26];
    return bottom.map((y,i)=>{
      const t=i/24, turn=t*t, drift=12*t+62*turn;
      return {transform:'translate3d('+drift/19.2+'cqw,'+((y-528)/19.2)+'cqw,0) skewY('+
        (-4.5*turn)+'deg) scaleX('+(1-(drift+40*turn)/1183)+')'};
    });
  }
  async function hostOut(host,clock) {
    const edge=document.createElement('span');
    edge.className='m24v-host-edge';
    host.append(edge);
    try {
      return await completed([
        clock.animate(host,hostFrames(),{duration:24*frame,delay:8*frame,easing:'linear',commitStyles:false}),
        clock.animate(edge,[{transform:'scaleY(0)'},{offset:1/13,transform:'scaleY(.78)'},{transform:'scaleY(1)'}],
          {duration:13*frame,delay:19*frame,easing:'linear',commitStyles:false})
      ]);
    }finally{edge.remove();}
  }

  // At x194 the magenta is brightest on f1777. It has already lost
  // half its strength as the face begins to tip over on f1785.
  const sweepWidth=path(trace([[0,0],[1,6],[2,14],[3,24],[4,40],[5,54],[6,74],[7,97],
    [8,123],[9,168],[10,214],[11,274],[12,352],[13,424],[14,520]]),
    x=>({clipPath:right(100*x/520)}));
  const sweepLight=path(trace([[0,1],[2,1],[4,.95],[6,.86],[8,.72],[9,.62],[10,.51],[11,.44],
    [13,.33],[15,.22],[17,.14],[19,.03],[20,0]]),opacity=>({opacity}));
  // Measure the leading reflection on line 116 of the 526 × 60 plate.
  // Three broad bands pass a fixed spot ~3 frames apart. At the centre
  // 24% of the inclined gradient spans 185px on a 136%-wide sheet.
  const reflections=path(trace([[32,-92],[34,-12],[36,48],[38,130],[39,184],
    [40,245],[42,366],[44,487],[46,612],[48,719],[50,803],[52,874],[55,982]]),
    x=>({transform:'translate3d('+(x-293)/7.15+'%,0,0)'}));

  // The concept shows the jury turn. Reuse both of its adjoining faces
  // for the public result, fitted to the 64px overview or 31px phone row.
  function twelve(row,clock,commit) {
    return foldAward(row,clock,commit,12,{jury:true});
  }
  function publicAward(row,points,clock,commit,mobile) {
    return foldAward(row,clock,commit,points,{mobile});
  }
  // Native playback and Studio use the same sample positions and clock.
  // Only the axle depth depends on the physical height of the printed bar.
  function awardTurns({jury=false,mobile=false,depth=jury?'1.5625cqw':mobile?'15.5px':'1.666667cqw'}={}) {
    // Local frame, pitch, roll, x, face width and y. The gap against
    // the stationary flag opens twice, even before the first turnover
    // reaches maximum roll. Both faces ride the same lateral motion.
    const pitch = [[0,0],[1,3,-.25,1.6,519,.5],[3,9,-.96,3.9,518,.8],
      [5,19,-2.46,5.1,517,.35],[6,27,-3.37,5.4,516],
      [7,37,-4.27,5,516,-.65],[9,56,-5.78,3.3,516,-1.16],
      [10,65,-6.12,2.4,516,-1.27],[12,76,-5.48,.5,516,-.82],
      [14,85,-3.43,0,516,-.34],[15,87,-2.27,0,516],
      [16,88.4,-1.3,0,516],[17,89,-.66,0,515.5],[19,90,0,0,515,.5],
      [21,90,.04,0,515,-.5],[22,90,.12,0,515,-1.5],[23,90,.22,0,515,-3.5]];
    // f1808–1838. The points face lifts, pauses edge-on to the
    // returning country, then both rotate around the same line.
    const returnPitch = [
      [0,0,.22,0,515,-3.5],[1,0,.44,0,514,-5.5],[2,11,.82,.7,514,-1],
      [4,19,1.65,1.8,513,-1],[6,29,2.17,3,513,-1.35],[8,37,2.28,4.1,513,-1.35],
      [10,46,2.12,5.2,514,-1.2],[12,53,1.78,5.8,514.5,-.7],[14,61,1.17,5.9,516],
      [16,68,.62,5.6,517,.4],[18,77,.15,5,518,.7],[20,84,0,4.3,519,1],
      [22,90,0,4,521,1],[25,90,0,3.8,523],[30,90,0,3,526]
    ];
    // The overview has fixed gaps. Return to the original width,
    // without the projecting lip of the white jury highlight.
    if(!jury)for(const pose of returnPitch){
      const k=clamp(pose[0]/18);
      pose[3]*=1-k;
      pose[4]+=k*(520-pose[4]);
    }
    const pair=(play,outgoing,incoming,poses,at,fill)=>[false,true].map(next=>
      play(next?incoming:outgoing,at,at+poses.at(-1)[0],turn(poses,next,depth,mobile),'linear',null,fill));
    const fit=(play,drum,poses,at,fill)=>play(drum,at,at+poses.at(-1)[0],
      drumProjection(poses,.06),'linear',null,fill);
    const pause=jury?0:12;
    const change=10+pitch.at(-1)[0]+pause;
    return {
      pause,change,
      fitDrum:(play,drum)=>[fit(play,drum,pitch,10,'both'),fit(play,drum,returnPitch,change,'forwards')],
      enter:(play,body,face)=>pair(play,body,face,pitch,10,'both'),
      leave:(play,body,face,at=0)=>pair(play,face,body,returnPitch,at,'forwards')
    };
  }

  async function foldAward(row,clock,commit,points,{jury=false,mobile=false}) {
    const turns=awardTurns({jury,mobile});
    return scene(row,clock,0,async fx=>{
      // f1775–1808. The flag stays in place. Commit only while the
      // full points face hides the old total and the name.
      const {face,cues,shimmer} = pointsFace(fx,points,14,true);
      const sweep = fx.layer(fx.body,'pink');
      // Continue tinting through the second turn without delaying the
      // pivot or restarting the outgoing face's animation.
      const first = await completed([
        ...cues,
        fx.play(sweep,0,14,sweepWidth),
        fx.play(sweep,0,20,sweepLight),
        ...turns.enter(fx.play,fx.body,face)
      ]);
      if (!first) return false;
      sweep.remove();
      // Keep the full public amount readable before turning it over.
      if(turns.pause&&!await clock.wait(turns.pause*frame))return false;
      commit();
      const glints=fx.layer(fx.body,'reflections');
      glints.style.width='136%';
      // The three diagonal highlights cross the white face three
      // frames apart behind the letters, ahead of the badge glint.
      return completed([
        shimmer,
        ...turns.leave(fx.play,fx.body,face),
        fx.play(glints,32,55,reflections),
        // A short bloom along the opening edge (f1817) recedes before
        // the larger halo builds with the three reflections at f1846–58.
        fx.play(fx.body,0,60,path([
          [0,0],[2,.18],[9,.92],[16,.7],[22,.29],[28,.08],[36,.06],
          [40,.11],[42,.22],[46,.47],[50,.80],...(jury?[[55,.90],[60,.97]]:[[54,.74],[60,0]])
        ],a=>({boxShadow:jury?'0 0 .5cqw rgba(250,242,255,'+a+')':
          '0 0 .46cqw rgba(255,110,234,'+(a*.45)+')'}))),
        // The overview already introduced the names. Turn the existing
        // solid label back into view with the plum face, as in Studio.
        ...(jury ? lettering(fx,0,true) : []),
        ...score(fx,18,{white:true,darkInk:jury}), ...badge(fx,20,points,jury)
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
  // Give the off-camera face a collapsed end so the two pictures use a
  // single continuous trajectory for their hinge, even at f1909 / f1915.
  // Project only after interpolation. The seam can cross 488px per frame.
  const cameraTrack=trace(closing.map(([f,x,y,r,z,far,top])=>{
    if(f<1909)return [f,x,y,r,z,r+1,z];
    if(f>1915)return [f,x-1,y,x,y,r,z];
    return [f,x,y,r,z,far,top];
  }),4);
  function cameraFrames(plane, next) {
    const poses=cameraTrack.filter(([f])=>next?f>=1909:f<=1915);
    return path(poses,(...corners)=>{
      const [x,y,r,z]=next?corners.slice(2):corners;
      return {
        transform:plane(x,r,1080-2*y,1080-2*z,1920,1080,0,0,!next),
        opacity:r-x<=1?0:1
      };
    });
  }

  // Light on the reaction caption, sampled between the two lines. The
  // end bands are narrower where the 78px columns meet the crop.
  const captionColours=[
    [1940,'3f70ca 4371d2 4562d0 486ad5 465ad4 435ad3 445cd1 4771c1'],
    [1946,'496fb3 4271cb 4371d2 475fd4 465ad4 435ad3 445cd1 4771c1'],
    [1950,'576ea0 4f71af 4571ca 4670d2 4466d4 436cd2 4370d0 4771c1'],
    [1954,'434fb8 5663b3 5971ae 5672cb 5072da 5072d8 5272c6 5971b7'],
    [1958,'3c45c5 4546ca 6460c1 7375be 6e75e1 6e75d2 7874bf 686bb7'],
    [1962,'3f4bcd 4949d5 5b4ada 7a65d3 8e77d3 9278d2 7256df 614add'],
    [1966,'4659d5 5051db 5a4ce3 6c4ee8 8866e0 865bef 6f4bec 5d4be6'],
    [1970,'424ec8 565cdf 5b51e3 684eed 784df0 7c4df3 654df0 5d52e8'],
    [1974,'393eb5 4452cd 5157d8 4b4fda 4748d2 4849d3 454fd8 4859d7'],
    [1978,'553fc1 4340bd 4452ce 4b56d6 3b4acf 3e4cd1 4458d3 3e4ac4'],
    [1982,'6040c8 5f42c7 3b40bb 4053cb 3f54d0 4056d1 3c4ac3 393eb9'],
    [1986,'4b3ecb 5540cb 4d3ec2 3c3ebc 3b4cc8 3a49c4 383eb9 533fc5'],
    [1990,'3c3fca 493fcc 533ec7 4b3dc2 323bb8 353cba 503dc5 553fc7'],
    [1994,'383fc9 3e40ca 483ecb 4f3dc8 423bc0 473bc5 4d3cc7 443cca'],
    [1998,'373ec8 3a3fc9 423ecb 443cca 483bc6 473bc6 403ac8 3e3bc8'],
    [2008,'353fc2 373dc6 373bc8 373bc7 383bc7 3b39c6 393ac6 393ac6'],
    [2020,'2f36bc 3238c1 3237c1 3237c1 3236c0 2e33bd 2f34bd 2f34bd'],
    [2040,'3036c6 3337cb 3236cb 3136cb 3235cc 2e35cc 2e34ce 2e34ce']
  ].map(([f,colours])=>[f,colours.split(' ')]);
  const edges=[0,36,114,192,270,348,426,504,552];
  const captionBands=edges.slice(0,-1).map((x,i)=>({
    left:x/552*100+'%',right:(552-edges[i+1])/552*100+'%',
    frames:captionColours.map(([f,c])=>({offset:(f-1940)/100,backgroundColor:'#'+c[i]}))
  }));
  function lightCaption(caption,layer,play){
    caption.style.isolation='isolate';
    return captionBands.map(({left,right,frames})=>{
      const band=layer(caption,'caption-band');
      Object.assign(band.style,{position:'absolute',top:0,bottom:0,left,right,zIndex:'-1'});
      return play(band,60,160,frames);
    });
  }
  const captionWipe=path(trace([0,48,106,168,230,290,344,392,436,472,502,524,540,550,554]
    .map((width,i)=>[i,width])),w=>({clipPath:right(w/554*100)}));

  // Move the real composition on one common plane. No screenshot or
  // duplicate board, and no replacing a country's flag with another act.
  async function close(stage,camera,clock,plane,recipient,voter,panelFlag,retire) {
    stage.classList.add('m24v-turning');
    try {
      return await scene(stage,clock,0,({layer,play})=>{
        const picture=layer(stage,'reaction');
        panelFlag(picture,recipient);
        const caption=layer(picture,'caption');
        const name=layer(caption,'recipient',recipient.name);
        const award=layer(caption,'from','12 points from '+voter.name);
        // Keep the strip fixed once it lands. The second line draws
        // tighter below the recipient instead of moving its right edge.
        const ctx=document.createElement('canvas').getContext('2d');
        if(ctx)ctx.font='500 100px Malmo24, sans-serif';
        const measure=(node,gap)=>{
          const text=node.textContent.toUpperCase();
          const width=ctx?.measureText?ctx.measureText(text).width/100:text.length*.8;
          return width+gap*Array.from(text).length;
        };
        const em=Math.max(.925*measure(name,.17),.955*.67*measure(award,.04));
        const size=Math.min(2.82,81.6/em);
        caption.style.fontSize=size+'cqw';
        caption.style.width=(size*em+3.4)+'cqw';
        caption.style.fontVariationSettings='"opsz" 32';
        name.style.transformOrigin=award.style.transformOrigin='left center';
        award.style.marginBottom=(1.17-.335*size)+'cqw';
        const advance=measure(award,0),count=Array.from(award.textContent).length;
        const room=(Math.max(28.75,size*em+3.4)-1.7)/(.67*size);
        const copy=(y,gap,scale)=>({
          transform:'translateY('+y/19.2+'cqw) scaleX('+scale+')',letterSpacing:gap+'em'
        });
        // The first line clears the mask at f1948 and lifts just 13px
        // at f1960 to make room for the line below. Centres 884 and 925.
        const title=path(trace([[1942,95,.17],[1944,75,.17],[1946,45,.16],
          [1948,15,.155],[1950,11,.15],[1956,10,.12],[1958,10,.06],
          [1960,10,.05],[1962,5,.042],[1964,-1,.035],[1966,-3,.035]]),
          (y,gap)=>copy(y,gap,.925));
        const credit=path(trace([[1959,50,.14],[1960,35,.14],[1962,6,.13],
          [1964,2,.12],[1966,0,.111],[1970,0,.09],[1974,0,.06],[1984,0,.04]]),
          (y,gap)=>copy(y,gap,Math.min(.955,room/(advance+gap*count))));

        // The camera is fully across at f1948. Retire the badges under
        // the opaque picture, then give both lines a clean reading hold.
        const out=cameraFrames(plane,false),into=cameraFrames(plane,true);
        const exit=94+75, span=exit+10-29;
        out.forEach(f=>{f.offset*=35/exit;});
        const front=out[0].transform,back=into.at(-1).transform;
        out.push({offset:36/exit,transform:front,opacity:0},
          {offset:(exit-1)/exit,transform:front,opacity:0},{offset:1,transform:front,opacity:1});
        into.forEach(f=>{f.offset*=39/span;});
        into.push({offset:(exit-29)/span,transform:back,opacity:1},{offset:1,transform:back,opacity:0});
        const reflection=layer(picture,'reaction-light');
        return completed([
          ...camera.map(node=>play(node,0,exit,out)),
          play(picture,29,exit+10,into,'linear',ms=>{
            if(retire&&frameAt(ms)>=39){retire();retire=null;}
          }),
          play(reflection,29,exit,[
            {transform:'translate3d(-36%,-58%,0)',opacity:0},
            {offset:.29,transform:'translate3d(-10%,-6%,0)',opacity:.72},
            {offset:.64,transform:'translate3d(4%,22%,0)',opacity:.44},
            {transform:'translate3d(21%,52%,0)',opacity:0}
          ]),
          ...lightCaption(caption,layer,play),
          play(caption,60,74,captionWipe),
          play(name,62,86,title),
          play(award,79,104,credit)
        ]);
      });
    } finally {
      stage.classList.remove('m24v-turning');
    }
  }

  return Object.freeze({frame,whitePose,close,cameraFrames,labelFit,splitFrames,compactDelay,incomingDelay,overviewType,slotTurn,
    awardTurns,pointsFace,compactFrames,incomingFrames,transferFrames,hostFrames,compact,incoming,transfer,hostOut,twelve,publicAward,overviewRow,trace});
});
