// Compose the same, seekable cue list for Theme studio and a live ballot.
// The caller owns playback. Rebuilding a scene discards all temporary faces.
(function (root) {
  'use strict';

  function add(parent, cls, content = '', tag = 'div') {
    const el = document.createElement(tag);
    el.className = cls;
    el.textContent = content;
    parent.append(el);
    return el;
  }

  function timeline() {
    const tracks = [];
    function cue(node, frames, delay, duration, easing = 'linear', fill = 'both') {
      // The live controller applies forwards fill, whereas preview can also
      // seek backwards. Set the initial pose once, before either clock runs.
      if (fill === 'both') {
        for (const [name, value] of Object.entries(frames[0])) {
          if (name !== 'offset' && name !== 'easing' && name !== 'composite') node.style[name] = value;
        }
      }
      const track = {node, frames, delay, duration, easing, fill};
      tracks.push(track);
      return track;
    }
    function fade(node, from, to, delay, duration, fill) {
      cue(node, [{opacity:from}, {opacity:to}], delay, duration, 'linear', fill);
    }
    function finish(duration = 0, segments = [], soundAt = null) {
      // A mixed cue can carry a longer light pass or a staggered rank
      // exchange than the selected award's native reading hold.
      for (const track of tracks) duration = Math.max(duration,track.delay+track.duration);
      return {duration, segments, tracks, soundAt};
    }
    return {cue, fade, finish, tracks};
  }

  // Three offset facets share one bevel. The last one is opaque when
  // the player exchanges the old caller for the new one at Hold.
  function prismIntro({intro,mix,stage},{cue,finish}) {
    const enter=720, clear=enter+mix.hold, out=640;
    const edge='cubic-bezier(.52,0,.16,1)';
    const mask=(x,y)=>({clipPath:'polygon('+x+'% 0,'+y+'% 0,'+(y-24)+'% 100%,'+(x-24)+'% 100%)'});
    for (const [i,colour] of ['var(--hi)','var(--lo)','var(--ts-gradient)'].entries()) {
      const pane=add(stage,'ts-ribbon');
      pane.style.background=colour;
      const delay=i*60;
      cue(pane,[mask(0,0),mask(0,126)],delay,540,edge);
      cue(pane,[mask(0,126),mask(126,126)],clear+180-delay,460,edge,'forwards');
    }
    cue(intro,[{opacity:1}, {opacity:1}],0,enter);
    cue(intro,[mask(0,0),mask(0,126)],180,540,edge);
    cue(intro,[mask(0,126),mask(126,126)],clear,460,edge,'forwards');
    const art=intro.querySelector('.ts-intro-art');
    cue(art,[{transform:'scale(1.18) translateX(-4%)'},{transform:'scale(1.025)'}],0,clear+out,'ease-out');
    for(const [i,cls] of ['flag','name','count'].entries()){
      const node=intro.querySelector('.ts-intro-'+cls);
      if(!node)continue;
      cue(node,[{opacity:0,transform:'translate3d(-5%,0,0)',clipPath:'inset(-18% 100% -18% 0)'},
        {opacity:1,transform:'translate3d(0,0,0)',clipPath:'inset(-18% -2% -18% -2%)'}],
        350+i*70,400,'cubic-bezier(.17,.64,.15,1)');
      cue(node,[{opacity:1},{opacity:0}],clear+i*20,180,'ease-in','forwards');
    }
    return finish(clear+out,[['Enter',0],['Hold',enter],['Clear',clear]]);
  }

  // Liverpool's opening lobes and opening lens belong to different masks.
  // Separate them at full coverage so the reading hold is freely adjustable.
  let liverpoolFrames;
  function introPlan({intro, mix, stage}, scene, {cue, fade, finish}) {
    if (!intro || mix.intro === 'none') return finish();
    const ribbon = mix.intro === 'ribbon';
    const iris = mix.intro === 'iris';
    const enter = ribbon ? 880 : iris ? root.ESCTurin.timing.stingIn : 440;
    const clear = enter + mix.hold;
    const ease = 'cubic-bezier(.3,0,.2,1)';
    let out = 440;
    if (ribbon) {
      const {countryFrames, countryTiming, countryColours} = root.ESCLiverpool;
      const frames = liverpoolFrames ||= countryFrames();
      const colours = countryColours(scene.voter.id);
      const arrival = keys => keys.slice(0, -1).map(frame => ({
        ...frame, offset: Math.min(1, frame.offset * countryTiming.duration / enter)
      }));
      frames.ribbons.forEach((keys, i) => {
        const front = add(stage, 'ts-ribbon');
        front.style.background = colours[i];
        cue(front, arrival(keys), 0, enter);
        fade(front, 1, 0, enter, 1);
      });
      cue(intro, arrival(frames.field), 0, enter);
      const exit = frames.exit.slice(1);
      const start = exit[0].offset;
      out = Math.round((1 - start) * countryTiming.duration);
      cue(intro, exit.map(frame => ({...frame, offset:(frame.offset - start)/(1 - start)})),
        clear, out, 'linear', 'forwards');
    } else if (iris) {
      out = root.ESCTurin.timing.stingOut;
      cue(intro, [{clipPath:'circle(0% at center)'}, {clipPath:'circle(75% at center)'}], 0, enter, ease);
      cue(intro, root.ESCTurin.apertureFrames(), clear, out, 'linear', 'forwards');
    }
    const duration = clear + out;
    fade(intro, 0, 1, 0, ribbon || iris ? 1 : enter);
    fade(intro, 1, 0, ribbon || iris ? duration - 1 : clear, ribbon || iris ? 1 : out, 'forwards');

    const art = intro.querySelector('.ts-intro-art');
    cue(art, [{transform:'scale(1.12) rotate(-5deg)'}, {transform:'scale(1) rotate(0deg)'}], 0, duration, ease);
    for (const [i, cls] of ['flag','name','count'].entries()) {
      const node = intro.querySelector('.ts-intro-' + cls);
      if (!node) continue;
      cue(node, [{transform:'translateY(30%)', opacity:0}, {transform:'translateY(0)', opacity:1}],
        enter - 320 + i * 50, 320, ease);
      fade(node, 1, 0, clear - 140, 160, 'forwards');
    }
    return finish(duration, [['Enter',0], ['Hold',enter], ['Clear',clear]]);
  }

  const v2 = name => ['lv2','mv2','bv2'].includes(name);
  const frame = 1001 / 30; // Malmö and Basel use 30000 / 1001 fps.

  function rankNumber(row, index, cue, dock) {
    const holder = row.querySelector('.ts-rank-digit');
    if (!holder) return;
    const old = holder.textContent;
    holder.replaceChildren();
    const out = add(holder,'',old), next = add(holder,'',String(index + 1).padStart(2,'0'));
    const sign = +old > index + 1 ? 1 : -1;
    const ease = 'cubic-bezier(.32,0,.19,1)';
    cue(out,[{transform:'translateY(0)'},{transform:'translateY(' + -sign*110 + '%)'}],dock-160,160,ease);
    cue(next,[{transform:'translateY(' + sign*110 + '%)'},{transform:'translateY(0)'}],dock-160,160,ease);
  }

  // Basel separates vertical travel and horizontal convergence. Use the
  // f1600–1665 proportions on the mixed board's own column pitch.
  function baselMove(track, from, to) {
    const [a,b] = [from,to].map(i=>track.transformAt(i));
    const coords = s=>s.match(/-?[\d.]+/g).map(Number);
    const [x,y] = coords(a), [u,v] = coords(b);
    const smooth = t=>t <= 0 ? 0 : t >= 1 ? 1 : t*t*(3-2*t);
    return Array.from({length:66},(_,i)=>{
      const run = smooth((i-26)/39);
      const rise = x !== u ? smooth((i-10)/42) : smooth(i/65);
      const pose = 'translate('+(x+(u-x)*run)+'%, '+(y+(v-y)*rise)+'%)';
      return {transform:i===0?a:i===65?b:pose};
    });
  }

  // Hold rows on the same rail in each column. For a cross-column jump,
  // lead with horizontal travel and ease into the destination row last.
  function tide(track, from, to) {
    const first=track.transformAt(from), last=track.transformAt(to);
    const [x,y]=first.match(/-?[\d.]+/g).map(Number);
    const [u,v]=last.match(/-?[\d.]+/g).map(Number);
    if(x===u)return [{transform:first},{transform:last}];
    return Array.from({length:33},(_,i)=>{
      if(!i||i===32)return {transform:i?last:first};
      const t=i/32, lead=t*(1-t)*.4;
      return {offset:t,transform:'translate('+(x+(u-x)*(t+lead))+'%, '+(y+(v-y)*(t-lead))+'%)'};
    });
  }

  function rank(view, scene, cue, start, featured) {
    const {track, mix, rows, board} = view;
    const {order, after} = scene;
    const vi = root.ESCVienna, lis = root.ESCLisbon, ta = root.ESCTelAviv;
    const rot = root.ESCRotterdam, tu = root.ESCTurin;
    const destination = new Map(after.map((id, i) => [id, i]));
    const from = order.indexOf(featured), to = destination.get(featured);
    const twelve = scene.kind === 'twelve';
    const tele = scene.kind === 'public';
    const moves = {
      asc: [840, tide, 'cubic-bezier(.4,0,.16,1)'],
      vienna: [vi.timing.move, vi.rowFrames, vi.timing.easing],
      lisbon: twelve ? [lis.timing.twelveMove,lis.rowFrames,lis.timing.twelveMoveEase]
                     : [lis.timing.move, lis.rowFrames, lis.timing.moveEase],
      turin: [tu.timing.move, tu.rankFrames, 'linear'],
      rotterdam: [(tele ? rot.publicTiming : rot.timing).move, rot.rowFrames, 'linear'],
      telaviv: twelve ? [ta.timing.twelveMove, ta.rowFrames, 'linear']
                       : [ta.timing.move, ta.rowFrames, ta.timing.rankEase]
    };
    const concept = v2(mix.rank), lv = root.ESCLiverpoolV2;
    const slots = track.geometry.rowsPerColumn;
    const lag = twelve && mix.rank === 'lv2' ? lv.timing.recipientLag : 0;
    const ascWrap = mix.bars==='asc' && mix.rank==='mv2' && featured &&
      Math.floor(from/slots)!==Math.floor(to/slots);
    const step = mix.rank === 'lv2' ? lv.timing.move : tele ? 720 : 620;
    if (concept) {
      const distance = featured ? Math.max(Math.abs(from-to),Math.abs(from%slots-to%slots)) : 1;
      const travel = step + Math.min(500,Math.max(0,distance-1)*28);
      moves.lv2 = [travel,lv.rankFrames,'linear'];
      moves.mv2 = [travel,(track,i,end)=>lv.rankFrames(track,i,end).map(f=>
        f.easing ? {...f,easing:'cubic-bezier(.5573,0,.44317,1)'} : f),'linear'];
      moves.bv2 = [travel,baselMove,'linear'];
    }
    let [duration, frames, ease] = moves[mix.rank];
    if (order.every((id,i) => destination.get(id) === i)) return 160;
    if (mix.rank === 'asc') {
      const distance=Math.max(...order.map((id,i)=>Math.abs(i-destination.get(id))));
      duration=640+Math.min(distance,14)*36;
    }
    if (mix.rank === 'vienna') {
      duration = Math.max(...order.map((id,i) => vi.moveDuration(track, i, destination.get(id), false)));
    }

    // The native V2 one-place exchange keeps its measured speed on a long
    // climb. Schedule both copies of a crossing and the changing rank from
    // the same local window, including Basel's multi-keyframe movement.
    order.forEach((id, i) => {
      const end = destination.get(id);
      if (end === i) return;
      const row = rows.get(id);
      let delay = start + (id === featured ? lag : 0), span = duration;
      if (ascWrap && id!==featured && Math.abs(end-i)===1) {
        // Keep the 13→14 hand-off and both flanking rows on the same
        // clock so neither gap closes while the highlighted state climbs.
        span=step;
        delay+=(duration-span)*.5;
      } else if (concept && featured && id !== featured) {
        const stops = lv.displacement([{offset:0,origin:true},{offset:1}],i,end,from,to,step,duration);
        const begin = stops.findLast(key=>key.origin).offset;
        delay += begin * duration;
        span = duration * (stops.find(key=>!key.origin).offset - begin);
      }
      if (mix.rank === 'asc' && featured && featured !== id) {
        // Displaced rows clear in a wave, ending before the active bar docks.
        const fraction=(from-i)/(from-to);
        span=Math.min(duration,480);
        delay+=Math.max(0,Math.min(1,fraction))*(duration-span);
      }
      const wrap = (concept || mix.rank === 'asc') && featured && featured !== id && Math.abs(end-i) === 1
        && Math.floor(i/slots) !== Math.floor(end/slots);
      if (wrap || (mix.rank === 'vienna' && featured && featured !== id)) {
        const bleed = mix.flags === 'bv2' ? 10 : mix.bars === 'mv2' ? 7 : mix.bars === 'bv2' ? 5 : 0;
        const pair = wrap ? lv.wrapFrames(track,i,end,bleed) : vi.wrapFrames(track, from, to, i, end, false);
        if (pair) {
          const echo = row.cloneNode(true);
          echo.setAttribute('aria-hidden', 'true');
          board.append(echo);
          pair.incoming.at(-1).transform = track.transformAt(end);
          if(ascWrap) {
            pair.incoming[0].easing=pair.outgoing[0].easing='cubic-bezier(.5573,0,.44317,1)';
          }
          if (!wrap && bleed) for (const key of [...pair.incoming,...pair.outgoing]) {
            if (key.clipPath==='inset(0)') key.clipPath='inset(-'+bleed+'% 0)';
          }
          cue(echo, pair.outgoing, delay, span);
          cue(row, pair.incoming, delay, span);
        } else {
          const wave = vi.neighborFrames(track, from, to, i, end, false);
          cue(row, wave, start, duration, wave.length === 2 ? ease : 'linear');
        }
      } else {
        cue(row, frames(track, i, end, false, twelve), delay, span, ease);
      }
      rankNumber(row, end, cue, delay + span);
    });
    return duration + lag;
  }

  function rollTotal(row, before, amount, cue, start) {
    const score = row.querySelector('.score');
    score.replaceChildren();
    const out = add(score, 'old', before);
    const next = add(score, 'new', before + amount);
    cue(out, [{transform:'translateY(0)'}, {transform:'translateY(-110%)'}], start, 300, 'ease-in-out');
    cue(next, [{transform:'translateY(110%)'}, {transform:'translateY(0)'}], start, 300, 'ease-in-out');
  }

  // Compact cues retain their source cadence but play inside the author's
  // existing rows. Clip the plate separately from the chosen badge silhouette.
  function sampled(knots, pose) {
    const start = knots[0][0], end = knots.at(-1)[0];
    return knots.map(([t,...values])=>({offset:(t-start)/(end-start),...pose(...values)}));
  }

  // Fit the source measurements before projecting a hinge or remapping
  // a plate onto a differently shaped slot. Keep the exact frame times.
  const traced = (knots, pose) => sampled(root.ESCMalmoV2Motion.trace(knots),pose);

  function malmoBadge(box, digit, cue, start, twelve=false) {
    // f1828–1863. The returning twelve extends its lower lip first. The
    // compact badges keep their centred expansion into the same final box.
    const rise = twelve ? traced([[0,68,0],[1,65,2],[2,60,3],[3,52,4],[4,15,4],
      [5,9,4],[6,6,4],[7,4,4],[25,4,4],[26,4,3],[28,4,2],[29,2,2],
      [31,2,0],[32,1,0],[33,0,0],[35,0,0]],(top,bottom)=>({
        clipPath:'inset('+top*100/68+'% 0 '+bottom*100/68+'%)'
      })) : traced([[0,0],[1,3],[2,8],[3,18],[4,81],[5,92],[6,97],[8,100],
      [20,100],[21,101.67],[23,103.33],[25,106.67],[30,110],[31,113.3334],[35,113.3334]], h=>{
      const margin = Math.max(0,(100-h*60/68)/2);
      return {clipPath:'inset('+(h<100?100-(h*60+400)/68:margin)+'% 0 '+(h<100?400/68:margin)+'% 0)'};
    });
    cue(box,rise,start,35*frame);
    const light = add(add(box,'ts-glint-mask'),'ts-badge-light');
    cue(light,traced([[0,-75,0],[2,-53,.66],[6,-20,.93],[9,12,1],[12,48,.68],[14,75,0]],
      (x,opacity)=>({transform:'translateX('+x+'%)',opacity})),start+20*frame,14*frame);
    cue(digit,traced([[0,100],[1,54],[2,19],[3,12],[5,7],[7,4],[10,2],[14,0],[15,0]],
      y=>({transform:'translateY('+y+'%)'})),start+25*frame,15*frame);
  }

  const baselMasks = new Map();
  function baselBadge(box, cue, start, tele) {
    // f1503–1514. Both tiles uncover from the score-cap side. Growing a
    // heart inside the public box exposed the amount before the leading edge.
    if (!baselMasks.has(tele)) {
      const sizes = [96,100,104,108,116,122,132,146,164,184,207,230];
      baselMasks.set(tele,sizes.map(size=>({
        clipPath:tele ? root.ESCBaselV2Motion.mask(96+(size-96)*76/48,76,66,125,33)
          : root.ESCBaselV2Motion.mask(size,48,66,97,33)
      })));
    }
    cue(box,baselMasks.get(tele),start,11*frame);
  }

  // f2122–2178. Only the cast shadow travels with the tile. Keep the
  // light pools fixed to the face, even when the entire row is lifted.
  function baselAward(wash, out, next, cue, start, arrival) {
    const {sweep,rollOut,rollIn} = root.ESCBaselV2Motion;
    const roll = (y,easing)=>({transform:'translateY('+y*100/60+'%)',easing});
    wash.classList.add('ts-blue-wash');
    cue(wash,sampled(sweep,(x,easing)=>({clipPath:'inset(0 0 0 '+x*100/420+'%)',easing})),start,5*frame);
    const shadow = add(wash,'ts-basel-cast');
    cue(shadow,traced([[16,100,0],[18,65,.36],[21,18,.88],[24,0,1],
      [28,0,.94],[34,0,.68],[40,6,.33],[48,26,0]],(x,opacity)=>({transform:'translateX('+x+'%)',opacity})),
      start+16*frame,32*frame);
    for (const [x,y,peak,level] of [[362,-3,6,.75],[111,-2,13,.82],[47,0,35,.69],[246,14,35,.88],[85,59,42,.94]]) {
      const pool = add(wash,'ts-basel-light');
      pool.style.left = x*100/420+'%';
      pool.style.top = y*100/60+'%';
      const begin = Math.max(0,peak-9);
      cue(pool,sampled([[begin,0],[peak,level],[peak+12,0]],opacity=>({opacity,easing:'ease-in-out'})),
        start+begin*frame,(peak+12-begin)*frame);
    }
    // The old last stroke clears the cap as the travelling face lands.
    cue(out,sampled(rollOut,roll),start+22*frame,8*frame);
    cue(next,sampled(rollIn,roll),arrival,17*frame);
  }

  function batchBadge(box, points, variant, cue, start) {
    if (variant==='bv2') {
      baselBadge(box,cue,start,false);
      return start+11*frame;
    }
    box.replaceChildren();
    const digit = add(box,'ts-batch-digit',points);
    if (variant==='mv2') {
      malmoBadge(box,digit,cue,start);
      return start+40*frame;
    }
    // f26–33, 34–43, 38.5–43.5 in the Liverpool compact list.
    cue(box,[{clipPath:'inset(100% 0 0)'},{clipPath:'inset(0)'}],start,7000/30,'ease-in-out');
    cue(digit,[
      {clipPath:'inset(50% 0)',transform:'translateY(9%)'},
      {clipPath:'inset(31% 0)',transform:'translateY(3%)'},
      {clipPath:'inset(0)',transform:'translateY(0)'}
    ],start+8000/30,300,'ease-out');
    return start+17500/30;
  }

  // The two masks have matching vertices. Extend just the left edge to
  // the star tips as it lands, then retract it as the whole ballot clears.
  function starJoin(plate, cue, at, leaving=false) {
    const masks = [{clipPath:'var(--asc-flat, none)'},{clipPath:'var(--asc-join, none)'}];
    cue(plate,leaving ? masks.reverse() : masks,at,leaving ? 300 : 10*frame,
      leaving ? 'ease-in-out' : 'cubic-bezier(.32,0,.18,1)',leaving ? 'forwards' : 'both');
  }

  function juryPlan(view, scene, list, {cue, fade, finish}) {
    const {mix, rows, chips} = view;
    const lis = root.ESCLisbon, rot = root.ESCRotterdam, tu = root.ESCTurin;
    const variants = {
      asc: [[{clipPath:'inset(0 0 0 100%)',transform:'translateX(24%)'},
             {clipPath:'inset(0 0 0 0%)',transform:'translateX(0%)'}],
            380,84,'cubic-bezier(.24,.75,.24,1)'],
      rise: [lis.riseFrames(0, 105), lis.timing.rise, lis.timing.listStagger, lis.timing.riseEase],
      slide: [tu.badgeFrames(), tu.timing.badge, tu.timing.listStagger, 'linear'],
      roll: [rot.entryBadgeFrames(), rot.timing.listIn, rot.timing.listStagger, 'linear']
    };
    const [entrance, duration, stagger, ease] = variants[mix.batch] || [];
    const awarded = mix.awarded || mix.done;
    const start = 450;
    let hold = start;
    list.sort((a,b) => b[1] - a[1]).forEach(([id, points], i) => {
      const row = rows.get(id);
      row.classList.add('batch');
      row.style.zIndex = String(2 + points);
      const box = row.querySelector('.box');
      box.textContent = points;
      const at = start + (mix.batch==='lv2' ? root.ESCLiverpoolV2.listDelay(i)
        : mix.batch==='mv2' ? root.ESCMalmoV2Motion.compactDelay(points)
        : mix.batch==='bv2' ? i*frame : stagger*i);
      let landed;
      if (v2(mix.batch)) landed = batchBadge(box,points,mix.batch,cue,at);
      else {
        // Only move the ink and coloured face inside the reserved slot.
        // Moving the slot itself bleeds into the next bar on heart layouts.
        box.classList.add('ts-arrival');
        box.replaceChildren();
        cue(add(box,'ts-batch-plate',points), entrance, at, duration, ease);
        landed = at + duration;
      }
      hold = Math.max(hold,landed + 120);
      const chip = chips.get(points);
      if (chip) fade(chip, 1, .26, at, 160);
      if (view.starRail) starJoin(row.querySelector('.base'),cue,at+3*frame);
      const change = landed - 220;
      cue(row.querySelector('.base'), [{backgroundColor:mix.bar}, {backgroundColor:awarded}], change, 280);
      cue(row.querySelector('.surface'), [{color:'var(--text)'}, {color:'var(--ts-awarded-ink)'}], change + 60, 150);
      rollTotal(row, scene.scores[id], points, cue, change + 40);
    });
    const move = hold + mix.hold;
    const dock = move + rank(view, scene, cue, move);
    const steps=[['Ready',0], ['Awards',start], ['Hold',hold], ['Move',move], ['Settle',dock]];
    const call=root.ESCStudioASC.leader(view,scene,cue,dock+4*frame,steps);
    return finish(Math.max(dock+480,call),steps,start);
  }

  // Map the two measured flight envelopes to the actual tray and slot.
  // Keep the numeral undistorted even when a phone changes the tile aspect.
  function conceptFlight(variant, air, turn, first, last, ratio, cue, start) {
    const dx = first.left-last.left+(first.width-last.width)/2;
    const dy = first.top-last.top+(first.height-last.height)/2;
    const sx = first.width/last.width, sy = first.height/last.height;
    const lv = root.ESCLiverpoolV2;
    const liverpool = variant==='lv2';
    const duration = liverpool ? lv.timing.flight : 48*frame;
    const face = add(turn,'','','i'), numeral = add(face,'',12,'span');
    air.style.transformOrigin = 'center';
    let plate, ink;
    if (liverpool) {
      // Normalize the original 116×86 → 78×64 route before scaling it
      // to a custom tray. Directly extrapolating very short trays inverts
      // the peak of the swell in the original size function.
      const route = lv.flight(dx,dy,116/78,86/64);
      const lettering = lv.flightInk(116/78,86/64,route);
      plate = []; ink = [];
      route.forEach(({offset,transform},i)=>{
        const scale = /scale\(([^)]+)\)/;
        const [x,y] = transform.match(scale)[1].split(',').map(Number);
        const nativeInk = Number(lettering[i].transform.match(scale)[1].split(',')[1])*y;
        const n = Math.min(1,Math.max(0,(nativeInk-1)*34/15));
        const w = x*(1+(sx*78/116-1)*n), h = y*(1+(sy*64/86-1)*n);
        const size = 1 + ((ratio || 1)*sy-1)*n;
        // Retain the same route through a viewport resize. The stage and
        // mount are sized in percentages, so travel must be relative too.
        const [tx,ty] = transform.match(/-?[\d.]+(?=px)/g).map(Number);
        plate.push({offset,transform:'translate3d('+100*tx/last.width+'%,'+100*ty/last.height+'%,0) scale('+w+','+h+')'});
        ink.push({offset,transform:'scale('+size/w+','+size/h+')'});
      });
    } else {
      // Basel f2104–2152. Reuse the live plate's actual measurements.
      // Size crests at +28 before the steepest part of the run at +33.
      const samples = root.ESCMalmoV2Motion.trace(root.ESCBaselV2Motion.flight,4);
      plate = sampled(samples,(x,w)=>{
        const d = (x-521)/890;
        return {transform:'translate3d('+100*dx*d/last.width+'%,'+100*dy*d/last.height+'%,0) scale('+w/48*(1+(sx-1)*d)+','+w/48*(1+(sy-1)*d)+')'};
      });
      ink = sampled(samples,x=>{
        const d = (x-521)/890, size = 1+((ratio||1)*sy-1)*d;
        return {transform:'scale('+size/(1+(sx-1)*d)+','+size/(1+(sy-1)*d)+')'};
      });
    }
    cue(air,plate,start,duration);
    cue(numeral,ink,start,duration);
    return duration;
  }

  // The tray lives outside the board. Animate in stage space, so a scrolling
  // large field cannot clip the disc in flight. The badge then owns its slot.
  function flight({stage, chips, mix}, box, badge, {cue, fade}, start) {
    const source = chips.get(12);
    const first = source?.getBoundingClientRect();
    const last = box.getBoundingClientRect(), bounds = stage.getBoundingClientRect();
    if (!first?.width || !first.height || !last.width || !last.height || !bounds.width || !bounds.height) {
      if (source) fade(source, 1, 0, start, 100);
      fade(badge, 0, 1, start, 200);
      return start + 200;
    }
    // The tray is much taller than a row. Match both type sizes without
    // animating layout or changing the rectangle of the travelling plate.
    const ratio = root.getComputedStyle ? parseFloat(root.getComputedStyle(source).fontSize) /
      parseFloat(root.getComputedStyle(box).fontSize) * last.height / first.height : 1;
    const mount = add(stage, 'ts-flight');
    mount.setAttribute('aria-hidden', 'true');
    Object.assign(mount.style, {
      left:(last.left - bounds.left) / bounds.width * 100 + '%',
      top:(last.top - bounds.top) / bounds.height * 100 + '%',
      width:last.width / bounds.width * 100 + '%',
      height:last.height / bounds.height * 100 + '%'
    });
    const air = add(mount, 'air'), turn = add(air, 'turn');
    function handoff(duration) {
      // Keep the real tray on screen right up to departure. Swapping the
      // plate when building the plan made the last tile jump on a seek.
      const cut = (node,from,to,at)=>cue(node,[{opacity:from},{opacity:to}],at,1,'steps(1,end)');
      cut(source,1,0,start);
      cut(mount,0,1,start);
      cut(air,1,0,start+duration);
      cut(badge,0,1,start+duration);
      return start+duration;
    }
    if (mix.flight==='asc') {
      // Measure the live rail and the destination rather than assuming
      // either one is on the left. Bend away from the closest stage edge.
      const duration=840, dx=first.left-last.left, dy=first.top-last.top;
      const bend=(first.top>bounds.top+bounds.height/2?-1:1)*Math.min(bounds.height*.09,Math.abs(dx)*.28);
      const plate=[], ink=[];
      for(let i=0;i<=48;i++){
        const t=i/48, k=1-t;
        const sx=1+k*(first.width/last.width-1),sy=1+k*(first.height/last.height-1);
        const y=k*dy+4*k*t*bend;
        plate.push({offset:t,transform:'translate3d('+dx*k/last.width*100+'%,'+y/last.height*100+'%,0) scale('+sx+','+sy+')'});
        const size=1+k*((ratio||1)-1);
        ink.push({offset:t,transform:'scale('+size*sy/sx+','+size+')'});
      }
      const text=add(add(turn,'','','i'),'',12,'span');
      const ease='cubic-bezier(.48,.01,.15,1)';
      cue(air,plate,start,duration,ease);
      cue(text,ink,start,duration,ease);
      return handoff(duration);
    }
    if (v2(mix.flight)) return handoff(conceptFlight(mix.flight,air,turn,first,last,ratio,cue,start));
    const provider = {oslo:root.ESCOslo, lisbon:root.ESCLisbon, telaviv:root.ESCTelAviv}[mix.flight];
    const duration = provider.timing.flight;
    const room = Math.max(0, bounds.top + bounds.height * .98 - first.top - first.height);
    const frames = provider === root.ESCOslo ? provider.flightFrames(first, last, bounds, false, room)
      : provider.flightFrames(first, last, bounds);
    const easing = provider === root.ESCLisbon ? provider.timing.flightEase : 'linear';
    // In a mix, a square tray can target a tall Basel box or wide Liverpool
    // slot. Counter-stretch the numeral only and keep the plate's arc intact.
    const scaleAt = key=>key.transform.match(/scale\(([^)]+)\)/)[1].split(',').map(Number);
    // Lisbon's glide has only two native endpoints. The inverse of a
    // changing aspect ratio is nonlinear, so two inverse scales still
    // distort the digits in the middle. Sample in eased plate space.
    const stretch = frames.length === 2 ? Array.from({length:33},(_,i)=>{
      const t = i/32;
      return [t, 1+(first.width/last.width-1)*(1-t), 1+(first.height/last.height-1)*(1-t)];
    }) : frames.map((key,i)=>[key.offset ?? i/(frames.length-1),...scaleAt(key)]);
    const ink = stretch.map(([t,x,y])=>{
      const size = 1 + ((ratio || 1)-1)*(1-t);
      return {offset:t,transform:'scale('+size*y/x+','+size+')'};
    });
    for (let i = 0; i < (provider===root.ESCTelAviv ? 2 : 1); i++) {
      const numeral = add(add(turn, '', '', 'i'), '', 12, 'span');
      cue(numeral,ink,start,duration,easing);
    }
    cue(air, frames, start, duration, easing);
    if (provider === root.ESCTelAviv) cue(turn, provider.flightTurnFrames(), start, duration);
    return handoff(duration);
  }

  function publicBadge({tallyBefore, tallyAfter, mix}, box, badge, digit, {cue, fade}, start) {
    const lis = root.ESCLisbon, rot = root.ESCRotterdam, tu = root.ESCTurin;
    const [frames, duration] = mix.badge === 'asc' ? [
      [{clipPath:'inset(46% 50%)',offset:0},{clipPath:'inset(46% 0%)',offset:.3},
       {clipPath:'inset(0% 0%)',offset:1,easing:'linear'}],460]
      : mix.badge === 'lisbon' ? [lis.badgeFrames(), lis.publicTiming.badgeIn]
      : mix.badge === 'turin' ? [tu.badgeFrames(), tu.timing.badge]
      : [rot.badgeFrames(), rot.timing.lift];
    box.style.overflow = 'hidden';
    cue(badge, frames, start, duration, mix.badge==='asc'?'cubic-bezier(.36,0,.16,1)':'linear');
    if (mix.badge === 'asc') cue(digit,[{transform:'translateY(100%)'},{transform:'translateY(0%)'}],
      start+96,duration-96,'cubic-bezier(.2,.6,.19,1)');
    if (mix.badge === 'rotterdam') cue(digit, rot.badgeInkFrames(), start, duration);
    const arrival = start + duration;
    if (tallyBefore && tallyAfter) {
      fade(tallyBefore, 1, 0, arrival + 120, 140);
      fade(tallyAfter, 0, 1, arrival + 220, 140);
    }
    return arrival;
  }

  function liftCard(view, row, surface, cue, arrival, dock) {
    const rot = root.ESCRotterdam;
    const {rowsPerColumn, visibleRows, rowWidth} = view.track.geometry;
    // The most extended pose reaches 94 units beyond a 480-unit card.
    // Scale that throw to the space beside the leftmost column. Inside a
    // scroller use the original compact lift to stay in its clipping box.
    const compact = rowsPerColumn > visibleRows;
    const stage = view.stage.getBoundingClientRect(), board = view.board.getBoundingClientRect();
    const margin = board.left - stage.left - stage.width * .007;
    const reach = board.width ? Math.max(0, Math.min(1, margin / (board.width * rowWidth * 94 / 480))) : 1;
    cue(surface, rot.liftFrames(compact,reach), arrival, rot.timing.lift);
    cue(surface, rot.settleFrames(compact,reach), dock, rot.timing.settle, 'linear', 'forwards');
    if (compact) return;
    const depth = add(row, 'depth');
    for (const face of ['bottom','right']) {
      const side = add(depth, '', '', 'i');
      cue(side, rot.depthFrames(false, face, reach), arrival, rot.timing.lift);
      cue(side, rot.depthFrames(true, face, reach), dock, rot.timing.settle, 'linear', 'forwards');
    }
  }

  // Other Studio mixes can put the Malmö flight over a flat plate.
  function malmoTurn(surface, box, digit, amount, tele, start, {cue,fade}) {
    const face = surface.querySelector('.ts-face');
    const panel = add(surface,'ts-turn-amount');
    const inner = face.getBoundingClientRect(), outer = surface.getBoundingClientRect();
    panel.style.width = outer.width ? inner.width/outer.width*100+'%' : '85%';
    const words = add(panel,'',amount+(amount===1?' POINT':' POINTS'));
    const first = [[0,0,0],[3,9,-1],[5,19,-2.6],[7,37,-4.5],[9,56,-5.85],
      [10,65,-6.12],[12,76,-5.5],[14,85,-3.5],[17,89,-.66],[19,90,0],[23,90,0]];
    const back = [[0,0,0],[1,0,.35],[2,11,.6],[4,19,1.5],[6,29,2],[8,37,2.12],
      [10,46,1.95],[12,53,1.65],[16,68,.6],[18,77,0],[20,84,0],[22,90,0],[30,90,0]];
    const hinge = (poses,next)=>traced(poses,(angle,tilt)=>{
      const turn = angle-(next?90:0);
      const y = -50*Math.sin(turn*Math.PI/180);
      return {transform:'rotateZ('+tilt+'deg) translateY('+y+'%) rotateX('+turn+'deg)'};
    });
    const pivot = start+10*frame, change = start+(tele?45:33)*frame;
    cue(face,hinge(first,false),pivot,23*frame);
    cue(panel,hinge(first,true),pivot,23*frame);
    cue(words,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],start+14*frame,13*frame,'ease-out');
    cue(panel,hinge(back,false),change,30*frame,'linear','forwards');
    cue(face,hinge(back,true),change,30*frame,'linear','forwards');
    // No stray edge when a later lift applies its own perspective.
    fade(panel,1,0,change+22*frame,1);
    malmoBadge(box,digit,cue,change+20*frame,!tele);
    return change;
  }

  function conceptAward(view, scene, row, amount, wash, badge, digit, time, start) {
    const {cue,fade} = time;
    const {mix,chips} = view;
    const lv = root.ESCLiverpoolV2, t = lv.timing;
    const tele = scene.kind==='public', mode = tele ? mix.badge : mix.flight;
    const surface = row.querySelector('.surface'), box = surface.querySelector('.box');
    const before = scene.scores[row.dataset.country];
    const score = row.querySelector('.score');
    score.replaceChildren();
    const out = add(score,'old',before), next = add(score,'new',before+amount);
    let arrival, ready, nameAt, scoreAt;
    let highlight = mix.hi;
    wash.classList.add('ts-award-wash');
    if (mode==='lv2' && !tele) wash.classList.add('ts-award-stack');
    if (mode==='mv2') {
      // Keep the printed plate distinct from the bright badge. The public
      // turn comes back plum, the jury turn on a white reflective face.
      highlight = tele ? mix.done : '#f3f2fb';
      wash.style.backgroundColor = highlight;
      wash.classList.add('ts-turn-wash');
      if (!tele && chips.get(12)) fade(chips.get(12),1,0,start,260);
      const asc = mix.bars==='asc';
      const drum = view.starRail && mix.layout!=='wide';
      const change = asc ? root.ESCStudioASC.award(row,amount,time,start,tele,drum,starJoin,malmoBadge)
        : malmoTurn(surface,box,digit,amount,tele,start,time);
      if (asc && !tele) {
        const cap = add(score,'asc-twelve-cap','','span');
        if(drum){
          cap.setAttribute('aria-hidden','true');
          add(cap,'asc-cap-number',before+amount,'span');
        }
        fade(cap,0,1,change-4*frame,1);
      }
      arrival = change;
      ready = change+60*frame;
      nameAt = scoreAt = change-60;
      const flash = add(row.querySelector('.base'),'ts-turn-flash');
      if (drum) {
        cue(flash,[{transform:'translateX(-100%)'},{transform:'translateX(100%)'}],start,18*frame,'ease-in-out');
      } else {
        cue(flash,[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],start,14*frame,'ease-in');
        fade(flash,1,0,start+8*frame,11*frame);
      }
      // The old total leaves only while the points face fully covers it.
      fade(out,1,0,change-4*frame,1);
      if (asc) fade(next,0,1,change-3*frame,1);
      else cue(next,[{clipPath:'inset(0 0 0 100%)'},{clipPath:'inset(0)'}],change+12*frame,16*frame,'ease-out');
      fade(wash,0,1,change-4*frame,1);
      if (view.starRail || (tele && mix.bars==='asc')) {
        const bed = surface.querySelector('.ts-flag-bed');
        const reflection = add(bed,'wash ts-award-wash ts-turn-wash');
        reflection.style.backgroundColor = highlight;
        fade(reflection,0,1,change+10*frame,9*frame);
        if(view.starRail && !drum)starJoin(bed,cue,change+20*frame);
      }
      const light = add(wash,'ts-turn-light');
      cue(light,[{transform:'translateX(-120%)'},{transform:'translateX(120%)'}],change+32*frame,20*frame);
    } else if (mode==='lv2') {
      if (tele) {
        arrival = start+520;
        ready = arrival+980;
        cue(wash,lv.entrance(),start,520,t.ease);
        cue(box,[{transform:'translateY(100%)',clipPath:'inset(0 0 100% 0)'},
          {transform:'translateY(0)',clipPath:'inset(0)'}],start,520,t.ease);
        nameAt = start+180;
        scoreAt = start+310;
        cue(out,[{transform:'translateY(0)'},{transform:'translateY(-110%)'}],arrival+600,380,t.ease);
        cue(next,[{transform:'translateY(110%)'},{transform:'translateY(0)'}],arrival+600,380,t.ease);
      } else {
        arrival = flight(view,box,badge,time,start);
        ready = arrival+t.totalWait+t.number;
        const colours = [mix.lo,mix.hi,mix.bar,mix.gradient,mix.hi];
        lv.ribbonLayers().forEach(({delay,duration},i)=>{
          const sheet = add(wash,'ts-award-sheet');
          sheet.style.backgroundColor = colours[i];
          cue(sheet,lv.ribbonFrames(),start+t.washStart+delay,duration);
        });
        nameAt = start+t.washStart+630;
        scoreAt = start+t.washStart+t.wash;
        fade(out,1,0,start+t.totalOut,1);
        cue(next,lv.totalFrames(),arrival+t.totalWait,t.number);
      }
    } else {
      const sweep = start+(tele?0:18*frame);
      arrival = tele ? sweep+30*frame : flight(view,box,badge,time,start);
      ready = arrival+17*frame;
      nameAt = sweep+3*frame;
      scoreAt = sweep+frame;
      if (tele) baselBadge(box,cue,arrival,true);
      baselAward(wash,out,next,cue,sweep,arrival);
    }
    if (tele && view.tallyBefore && view.tallyAfter) {
      fade(view.tallyBefore,1,0,arrival+120,140);
      fade(view.tallyAfter,0,1,arrival+220,140);
    }
    return {arrival,ready,nameAt,scoreAt,highlight};
  }

  // The live Basel renderer owns a single broadcast canvas and releases
  // it at the cut. A Studio card must also seek back into that shot, so
  // retain two local grids and sample them at the requested source frame.
  function cardHearts(panel, country, cue, swap) {
    const art = root.ESCBaselV2Art;
    const cover = art.grid(panel,'ts-shutter');
    const wave = art.grid(panel.querySelector('.ts-card'),'ts-wave');
    const [first,middle,last] = root.ESCLiverpool.countryColours(country);
    const secondary = first===last ? middle : last;
    const smooth = n=>n<=0 ? 0 : n>=1 ? 1 : n*n*(3-2*n);
    const dots = [];
    for (let j=0;j<16;j++) for (let i=0;i<19;i++) {
      const d = .67*i+j;
      if (d<15.6) dots.push({x:30+60*i,y:1044-60*j,d,i,j,fade:smooth((15.6-d)/9)});
    }

    function paint(sheet, from, to, draw) {
      let previous;
      const track = cue(sheet.canvas,[{opacity:1},{opacity:1}],swap+(from-2238)*frame,(to-from)*frame);
      track.onFrame = ms=>{
        if (ms===previous) return;
        previous = ms;
        draw(from+ms/frame);
      };
    }
    // The new Basel shutter never covers the entire stage at once. Follow
    // its opaque row just as the source reaction does, in both seek directions.
    const card = panel.querySelector('.ts-card');
    card.style.clipPath = 'inset(100% 0 0)';
    paint(cover,2214,2256,f=>{
      const edge = ((2238+5-f)*92.5-15)/1080;
      card.style.clipPath = 'inset('+Math.max(0,Math.min(100,100*edge))+'% 0 0)';
      art.wipe(cover,f,2214,2238,2256);
    });
    // The second ink emerges behind the first as each heart recoils.
    paint(wave,2260,2395,f=>{
      wave.start();
      if (f<=2260) return;
      const front=(f-2263)*.38, swell=smooth((f-2360)/28);
      for (const dot of dots) {
        const w=front-dot.d, reach=smooth((w+3)/4);
        if (!reach) continue;
        const crest=Math.exp(-w*w/5)+.66*Math.exp(-((w-18)**2)/8);
        const echo=Math.exp(-((dot.d-9-.24*(2387-f))**2)/2.6);
        const size=Math.min(53,dot.fade*reach*(12+7*Math.cos(w*.91+dot.j)+34*crest)
          +41*swell*echo*smooth((16-dot.d)/5));
        const reveal=Math.min(1,Math.max(0,.94-.078*dot.i-.174*dot.j+.35*Math.sin(f*.12+dot.d)))
          *smooth((w-1)/4);
        if (reveal) wave.dot(dot,size*(.76+reveal*.28),secondary,smooth(reveal/.45));
        wave.dot(dot,size*(1-reveal),first);
      }
    });
  }

  function recipientCard(view, scene, recipient, start, segments, time, soundAt) {
    const {cue,fade,finish} = time;
    const frameRoot = view.stage.querySelector('.ts-frame');
    const panel = add(frameRoot,'ts-card-panel');
    panel.setAttribute('aria-hidden','true');
    const card = add(panel,'ts-card');
    const arena = add(card,'ts-card-arena');
    const heart = add(card,'ts-heart ts-card-heart');
    if (/^(?:us-)?[a-z]{2}$/.test(recipient.id)) {
      const img = add(heart,'flag','','img');
      img.alt = '';
      img.dataset.country = recipient.id;
      const url = root.ESCFlags.source('flags',recipient.id);
      img.src = url;
      arena.style.setProperty('--spill','url("'+url+'")');
    }
    const name = add(card,'ts-card-name',recipient.name);
    const line = add(card,'ts-card-line','12 points from '+scene.voter.name);
    const ctx = document.createElement('canvas').getContext?.('2d');
    const stage = view.stage.getBoundingClientRect();
    const portrait = stage.height>stage.width;
    const animated = !scene.reduced && !!ctx && !!root.Path2D && !portrait;
    function fit(node, font, text, maximum) {
      if (ctx) ctx.font = font;
      const width = ctx?.measureText?.(text).width || text.length*65;
      node.style.fontSize = Math.min(maximum,(portrait?8700:7500)/width)+'cqw';
    }
    fit(name,'italic 100px "Times New Roman",serif',name.textContent,portrait?11:7.6);
    fit(line,'900 100px BaselSans,Arial,sans-serif',line.textContent.toUpperCase(),portrait?4.2:2.06);

    // f2214–2256 curtain. The badge group retires under full cover at
    // f2238. Both lines are legible from f2271 for 108 clear frames.
    const swap = start+24*frame, ready = swap+33*frame;
    const duration = 108*frame, exit = ready+duration;
    if (animated) card.style.opacity = '1';
    else fade(card,0,1,swap-180,180);
    fade(card,1,0,exit,16*frame,'forwards');
    if (animated) {
      cardHearts(panel,recipient.id,cue,swap);
      const step = stage.width*60/1920;
      for (const [node,delay,length] of [[name,7,16],[line,9,24]]) {
        const {width,height} = node.getBoundingClientRect();
        if (step && width && height) {
          const keys = root.ESCBaselV2Art.stencil(node,width,height,step);
          cue(node,keys,swap+delay*frame,length*frame);
        }
      }
      cue(heart,[{transform:'scale(0)'},{transform:'scale(.87)',offset:.58},{transform:'scale(1)'}],
        swap+10*frame,21*frame,'ease-out');
      cue(arena,[
        {opacity:.35,transform:'scale(1.08) rotate(-3deg)'},
        {opacity:1,transform:'scale(1) rotate(0deg)',offset:.48},
        {opacity:.96,transform:'scale(1.04) rotate(2deg)',offset:.74},
        {opacity:0,transform:'scale(1.07) rotate(3deg)'}
      ],swap,exit-swap);
    }
    const plan = finish(exit+16*frame+220,[...segments,['Card',ready],['Return',exit]],soundAt);
    // On the reduced live clock all animation delays collapse to one
    // tick. The controller owns this cancellable reading hold instead.
    if (scene.reduced) plan.staticCard = {node:card,duration};
    return plan;
  }

  function awardPlan(view, scene, [id, amount], time) {
    const {cue, fade, finish} = time;
    const {mix, rows} = view;
    const {ink} = root.ESCStudioModel;
    const tele = scene.kind === 'public';
    const active = rows.get(id);
    active.classList.add('active');
    active.style.zIndex = '5';
    const surface = active.querySelector('.surface'), base = surface.querySelector('.base');
    const box = surface.querySelector('.box');
    const wash = add(base, 'wash'), badge = add(box, 'badge'), digit = add(badge, 'digit', amount);
    const start = 450;
    if(view.previousPanel){
      // Hand off the public window before the bar starts to turn. The
      // two cuts travel together so the flags never ghost over each other.
      const ease='cubic-bezier(.45,0,.17,1)';
      const panel=view.stage.querySelector('.ts-panel');
      cue(view.previousPanel,[{clipPath:'inset(0% 0 0 0)'},{clipPath:'inset(100% 0 0 0)'}],0,start,ease);
      cue(panel,[{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0 0 0% 0)'}],0,start,ease);
    }
    if (!tele) badge.classList.add('ts-landed');
    const concept = v2(tele ? mix.badge : mix.flight)
      ? conceptAward(view,scene,active,amount,wash,badge,digit,time,start) : null;
    const arrival = concept?.arrival ?? (tele ? publicBadge(view, box, badge, digit, time, start)
      : flight(view, box, badge, time, start));
    if(view.previousPanel)root.ESCStudioASC.publicProgress(view.stage.querySelector('.ts-panel'),scene,time,arrival);
    const lift = mix.lift === 'yes', rot = root.ESCRotterdam;
    const hold = Math.max(concept?.ready||0, arrival + (lift ? rot.timing.lift : concept ? 0 : 460));
    const move = hold + mix.hold;
    const exchange = root.ESCStudioASC.crossing(view,scene,id);
    const dock = move + (exchange?.duration ?? rank(view, scene, cue, move, id));
    const recipient = !tele && mix.reaction==='bv2' && scene.voter && scene.entries.get(id);
    const callSteps=[];
    const call=root.ESCStudioASC.leader(view,scene,cue,dock+(lift?rot.timing.settle:4*frame),callSteps);
    const closing = Math.max(call,dock + (recipient ? Math.max(36*frame,lift?rot.timing.settle:0)
      : (lift ? rot.timing.settle : 220) + 460));
    const retire = closing + (recipient ? 24*frame : 0);
    if (lift) liftCard(view, active, surface, cue, arrival, dock);
    if (view.spotlight) {
      // Keep the voter mounted underneath, including through backward seeks.
      const ease='cubic-bezier(.45,0,.17,1)';
      const closed={clipPath:'polygon(0 100%,100% 100%,100% 120%,0 120%)'};
      const open={clipPath:'polygon(0 -20%,100% -20%,100% 100%,0 100%)'};
      // The Atlantic City window lets the live waves through. Cut the
      // outgoing flag at the same edge so it can't ghost behind the winner.
      const anchored=mix.bg==='asc' && view.stage.classList.contains('asc-full');
      if(anchored){
        const voter=view.stage.querySelector('.ts-panel');
        const wipe=root.ESCStudioASC.panelWipe;
        wipe(cue,voter,view.spotlight,arrival-120,440,'cubic-bezier(.44,0,.24,1)');
        wipe(cue,voter,view.spotlight,retire,380,'cubic-bezier(.44,0,.24,1)',true);
      }else if(mix.bg==='asc'){
        const voter=view.stage.querySelector('.ts-panel');
        const full={clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)'};
        const empty={clipPath:'polygon(0 0,100% 0,100% -20%,0 -20%)'};
        cue(voter,[full,empty],arrival-120,440,ease);
        cue(voter,[empty,full],retire,380,ease,'forwards');
      }
      if(!anchored){
        cue(view.spotlight,[closed,open],arrival-120,440,ease);
        cue(view.spotlight,[open,closed],retire,380,ease,'forwards');
      }
      const ribbon=view.spotlight.querySelector('.asc-award');
      if(ribbon && !scene.reduced){
        // The flag window wipes over a stationary skyline. Bring the
        // lower third up behind that edge and take it back down before
        // the caller's name returns, keeping the star and title together.
        const parked={transform:'translateY(125%)'},seated={transform:'translateY(0%)'};
        cue(ribbon,[parked,seated],arrival-65,385,'cubic-bezier(.23,.65,.22,1)');
        cue(ribbon,[seated,parked],retire,305,'cubic-bezier(.42,0,.68,.38)','forwards');
      }
      const flag=view.spotlight.querySelector('.ts-panel-flag');
      if (flag && !anchored) cue(flag,[{transform:'translateY(24%)',opacity:0},
        mix.bg==='asc' ? {transform:'translateY(0%)',opacity:1} : {opacity:1}],
        arrival+6,400,'cubic-bezier(.2,.72,.25,1)');
    }

    // Change each ink at the corresponding edge of the colour sweep.
    if (!concept) {
      cue(wash, [{transform:'scaleX(0)'}, {transform:'scaleX(1)'}], arrival, 360, 'ease-in-out');
      rollTotal(active, scene.scores[id], amount, cue, arrival + 100);
    }
    const original = 'var(--text)', normal = tele ? 'var(--marked)' : original;
    const hotInk = concept && concept.highlight!==mix.hi ? ink(concept.highlight) : 'var(--ink)';
    const number = surface.querySelector('.ts-rank-digit');
    const inks = [['.score',concept?.scoreAt ?? arrival+44], ['.nm',concept?.nameAt ?? arrival+209]];
    if (number) {
      // The Liverpool public badge shares the rank slot. Round and diamond
      // silhouettes also need to cover the old ink at the exposed corners.
      if (tele || mix.flight==='mv2') {
        // In a mixed Basel public reveal the rank stays legible for the
        // entire wash. Malmö must clear it just before the face turns.
        const mode = tele ? mix.badge : mix.flight;
        const cover = mode==='bv2' ? arrival : mode==='mv2' ? start+10*frame : start;
        fade(number,1,0,cover-80,80);
        // Never cross-fade two amounts in the same slot. The tile itself
        // keeps the same 380 ms fade as every other badge on the board.
        if (tele) fade(digit,1,0,retire,240,'forwards');
        fade(number,0,1,retire+260,120,'forwards');
        cue(number,[{color:original},{color:normal}],retire,200);
      } else inks.push(['.ts-rank-digit',concept?.nameAt ?? arrival+295]);
    }
    for (const [cls, at] of inks) {
      const label = surface.querySelector(cls);
      // Keep Liverpool's accent from the plate through the public turn.
      // Only Malmö's white jury face needs to switch to dark ink.
      const accent = cls==='.score' && view.stage.classList.contains('ts-accent-total');
      const resting = accent ? 'var(--lo)' : original;
      const cap = cls==='.score' && label.querySelector('.asc-twelve-cap');
      const printed = cap ? (cap.firstChild ? original : 'var(--ink)') :
        accent && (tele || mix.flight!=='mv2') ? resting : hotInk;
      if (cap) {
        if(cap.firstChild){
          // Carry the white total off with its red cap. The same dark
          // total underneath is already aligned to its resting position.
          cue(cap,[
            {clipPath:'polygon(var(--asc-cut) 0,100% 0,100% 100%,0 100%)'},
            {clipPath:'polygon(calc(100% + var(--asc-cut)) 0,calc(100% + var(--asc-cut)) 0,100% 100%,100% 100%)'}
          ],retire+160,270,'cubic-bezier(.42,0,.24,1)','forwards');
        }else fade(cap,1,0,retire,340,'forwards');
        // Retire the wider Malmö jury face with the red cap.
        const face=surface.querySelector('.ts-face');
        const landed=time.tracks.findLast(t=>t.node===face && t.frames.at(-1)?.transform);
        cue(face,[{transform:landed.frames.at(-1).transform},
          {transform:'translateX(0%) scaleX(1)'}],retire,380,'linear','forwards');
      }
      cue(label, [{color:resting}, {color:printed}], at, 48);
      cue(label, [{color:printed}, {color:accent ? resting : normal}], retire + 110, 120, 'linear', 'forwards');
    }
    if (tele) {
      const received = [{backgroundColor:mix.bar}, {backgroundColor:mix.done}];
      cue(base,received,retire-30,25);
      const seat = surface.querySelector('.ts-flag-bed');
      if (seat) {
        const reflection = seat.querySelector('.wash');
        cue(seat,received,reflection ? retire-30 : retire,reflection ? 25 : 380);
        if(reflection)fade(reflection,1,0,retire,380,'forwards');
      }
    }
    fade(wash, 1, 0, retire, 380, concept?'forwards':'both');
    const starClear=view.starRail && mix.layout!=='wide' && !scene.reduced;
    if(starClear)root.ESCStudioASC.withdraw(box,cue,retire);
    else fade(badge, 1, 0, retire, 380, 'forwards');
    if (view.starRail) {
      const bed = surface.querySelector('.ts-flag-bed');
      fade(bed.querySelector('.wash'),1,0,retire,380,'forwards');
      starJoin(bed,cue,retire,true);
    }

    // Jury highlights retire as a group. Public awards keep their bar colour,
    // including a zero or an unchanged rank.
    if (!tele) for (const row of rows.values()) {
      if (!row.classList.contains('marked')) continue;
      if (view.starRail) starJoin(row.querySelector('.base'),cue,retire,true);
      if(starClear){
        root.ESCStudioASC.clearAward(row,cue,retire);
        continue;
      }
      fade(row.querySelector('.box'), 1, 0, retire, 380);
      cue(row.querySelector('.base'), [{backgroundColor:mix.awarded||mix.done}, {backgroundColor:mix.bar}], retire, 380);
      cue(row.querySelector('.surface'), [{color:'var(--ts-awarded-ink)'}, {color:original}], retire, 380);
    }
    if (exchange) root.ESCStudioASC.exchange(view,scene,move,exchange,time);
    const segments = [
      ['Ready',0], [tele ? 'Badge' : 'Flight',start], [lift ? 'Lift' : 'Fill',arrival],
      ['Hold',hold], ['Move',move], ['Settle',dock], ...callSteps, ['Clear',closing]
    ];
    return recipient ? recipientCard(view,scene,recipient,closing,segments,time,start)
      : finish(retire+1050,segments,start);
  }

  // The stock winner banner is hidden on a composed board. Reveal the
  // winner in the author's own panel and footer while keeping every score.
  function winnerPlan({stage,rows,mix,footer}, scene, {cue,finish}) {
    const panel = stage.querySelector('.ts-panel');
    const ease = 'cubic-bezier(.33,0,.18,1)';
    const wipe = (node,from,delay)=>cue(node,
      [{clipPath:'inset('+from+')'},{clipPath:'inset(0)'}],delay,550-delay,ease);
    if (panel) wipe(panel,mix.layout==='left'?'0 0 0 100%':'0 100% 0 0',0);
    wipe(footer,mix.rail==='top'?'100% 0 0':'0 0 100%',panel?110:0);
    const row = rows.get(scene.order[0]);
    cue(row.querySelector('.base'),[{backgroundColor:mix.done},{backgroundColor:mix.hi}],0,550,ease);
    cue(row.querySelector('.surface'),[{color:'var(--marked)'},{color:'var(--ink)'}],125,230,ease);
    return finish(1450,[['Winner',0],['Hold',550]],550);
  }

  function plan(view, scene) {
    const time = timeline();
    if (view.race) return root.ESCStudioASC.race(view,scene,time);
    if (view.entering) return root.ESCStudioASC.overview(view,scene,time);
    if(scene.kind==='winner' && !scene.reduced && view.mix.bg==='asc' &&
        view.mix.flags==='wide' && view.stage.classList.contains('asc-full') &&
        (!view.stage.clientHeight || view.stage.clientWidth>=view.stage.clientHeight))
      return root.ESCStudioASC.winner(view,scene,time);
    if (scene.kind === 'winner') return winnerPlan(view,scene,time);
    if (scene.kind === 'intro' && view.mix.intro === 'asc') {
      return root.ESCStudioArt?.ascAvailable?.(scene.voter?.id)
        ? root.ESCStudioArt.intro(view,scene,time) : prismIntro(view,time);
    }
    if (scene.kind === 'intro') return v2(view.mix.intro)
      ? root.ESCStudioArt.intro(view,scene,time) : introPlan(view, scene, time);
    const list = Object.entries(scene.awards || {});
    if (list.length) {
      if (scene.kind === 'jury' && view.host) return root.ESCStudioASC.plan(view,scene,list,time,starJoin);
      if (scene.kind === 'jury') return juryPlan(view, scene, list, time);
      if (scene.kind === 'public' || scene.kind === 'twelve') return awardPlan(view, scene, list[0], time);
    }
    return time.finish();
  }
  root.ESCStudioMotion = Object.freeze({plan});
})(window);
