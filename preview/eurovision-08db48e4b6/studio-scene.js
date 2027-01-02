// Theme Studio uses the same scoreboard, slots and scenery for a preview and a live ballot.
// The scene knows the scores at the start of a cue. Motion belongs to studio-motion.js.
(function (root) {
  'use strict';

  const rail = [1,2,3,4,5,6,7,8,10,12];
  const fonts = {
    montserrat:'LisbonMontserrat', source:'LiverpoolV2', barlow:'LiverpoolType', basel:'BaselSans',
    lv2:'LiverpoolV2', mv2:'MalmoV2Bold,Malmo24', bv2:'BaselSans'
  };
  const boards = {lv2:'2023-v2',mv2:'2024-v2',bv2:'2025-v2'};
  const backgrounds = {
    asc:['asc-tide.mp4','asc-tide.webp'],
    lisbon:['lisbon-2018-loop.mp4','lisbon-2018-broadcast.jpg'],
    stockholm:['stockholm-2016-loop.mp4','stockholm-2016-broadcast.jpg'],
    vienna:['vienna-2015-loop.mp4','vienna-2015-broadcast.jpg'],
    oslo:['oslo-2010-loop.mp4','oslo-2010-broadcast.jpg'],
    turin:['turin-2022-cymatics-hq.mp4','turin-2022-cymatics.jpg'],
    rotterdam:['rotterdam-2021-backdrop.svg','rotterdam-2021-backdrop-still.svg'],
    liverpool:['liverpool-2023-ribbons.svg','liverpool-2023-ribbons-still.svg']
  };
  const mounted = new WeakMap();

  function add(parent, cls, text, tag='div') {
    const el = document.createElement(tag);
    el.className = cls;
    if (text != null) el.textContent = text;
    parent.append(el);
    return el;
  }

  // Keep the small gallery previews, live board and rehearsal on one set
  // of cuts, including the countries with dedicated Malmö artwork.
  function flagSource(id, style) {
    const theme = style==='asc' ? 'asc' : boards[style] || (style === 'wide' ? '2014' : '2021');
    return root.ESCFlags.board(theme,id);
  }

  function flag(parent, country, cls, style) {
    if (!country || !/^(?:(?:us-)?[a-z]{2}|gb-(?:eng|wls))$/.test(country.id)) return;
    const img = add(parent, cls, null, 'img');
    img.alt = '';
    img.draggable = false;
    if(style==='asc')root.ESCFlags.frameASC(img,country.id);
    img.src = style ? flagSource(country.id,style) : root.ESCFlags.source('flags-native',country.id);
  }

  // The three concept boards use different artwork, not one file stretched
  // into three aspect ratios. The eleven Malmö cuts replace the square set.
  function boardFlag(surface, entry, mix) {
    const style = mix.flags;
    const seat = style === 'wide' ? add(surface,'ts-facets') :
      style === 'bv2' ? add(surface,'ts-heart') : style === 'mv2' ? add(surface,'ts-gloss') : surface;
    // Apply the ASC flag cut only to the default wide slot. Mixed
    // Studio designs retain their chosen square, heart or glossy cut.
    flag(seat,entry,'flag',mix.bars === 'asc' && style === 'wide' ? 'asc' : style);
  }

  function stop(media) {
    if (!media?.pause) return;
    media.pause();
    media.removeAttribute('src');
    media.load?.();
  }

  function clear(stage) {
    const set = mounted.get(stage);
    if (!set) return;
    stop(set.media);
    set.resize?.disconnect?.();
    mounted.delete(stage);
    stage.replaceChildren();
  }

  // Retain the original video and particle clocks through ballot and layout changes.
  function scenery(stage, mix, reduced) {
    let set = mounted.get(stage);
    if (!set) {
      stage.classList.add('ts-stage');
      const back = add(stage, 'ts-backdrop');
      back.setAttribute('aria-hidden','true');
      const picture = add(back, 'ts-picture');
      const dust = add(back, 'ts-dust');
      const frame = add(stage, 'ts-frame');
      set = {picture,dust,frame};
      if (root.ResizeObserver) {
        set.resize = new ResizeObserver(()=>fit(set.labels || []));
        set.resize.observe(stage);
      }
      mounted.set(stage,set);
    }
    const {picture,dust} = set;
    if (!reduced && mix.intro==='asc' && root.fetch && root.Path2D) {
      // Warm the vector paths before the first turn, including at fast pace.
      root.ESCASCGeography.preload();
      root.ESCASCGeography.surroundings();
    }
    if (!reduced && mix.bars==='asc' && mix.batch==='mv2' && !set.contours) {
      set.contours=document.fonts?.load?.('700 32px ASCContour')?.catch(()=>{});
    }
    const custom = mix.bg === 'custom' && mix.image;
    const [loop, poster] = backgrounds[mix.bg] || backgrounds.lisbon;
    const art = boards[mix.bg] && root.ESCStudioArt;
    const src = art ? mix.bg + ':' + !!reduced : custom || 'backgrounds/' + (reduced ? poster : loop);
    if (src !== set.src) {
      stop(set.media);
      picture.replaceChildren();
      set.src = src;
      // The same validated JPEG is shared by the stage and both flag views.
      stage.style.setProperty('--ts-image',custom ? 'url("'+custom+'")' : 'none');
      if (art) {
        set.media = art.background(picture,mix,reduced);
      } else {
        const film = !custom && src.endsWith('.mp4');
        const media = add(picture,'ts-art',null,film?'video':'img');
        set.media = media;
        if (film) {
          media.muted = true;
          media.loop = true;
          media.playsInline = true;
          media.poster = 'backgrounds/' + poster;
        } else media.alt = '';
        media.src = src;
        if (film) media.play().catch(()=>{}); // The poster is also the low-power fallback.
      }
    }
    // Deterministic scatter, independent of the voting seed. Negative delays fill
    // the whole field before the first frame so turning it on doesn't pop a line.
    stage.classList.toggle('ts-still',!!reduced);
    dust.hidden = !mix.particles || reduced;
    if (!dust.hidden && !dust.children.length) {
      for (let i=1; i<=54; i++) {
        const dot = add(dust,'ts-grain');
        const seconds = 7 + i*19%13;
        dot.style.left = ((i*61.8034)%100) + '%';
        dot.style.animationDuration = seconds+'s';
        dot.style.animationDelay = -(i*0.41421%1)*seconds + 's';
        dot.style.setProperty('--drift',((i*37)%15-7)+'cqw');
      }
    }
    return set.frame;
  }

  // A dark fill and a light gradient can make the score disappear while the
  // name stays readable. Test the far end of the plate too. Only the rendered
  // tint is limited, leaving the author's colours and other effects intact.
  function plateColours(mix) {
    const rgb = hex => hex === '#fff' ? [255,255,255] : hex.slice(1).match(/../g).map(n=>parseInt(n,16));
    function luminance(colour) {
      const [r,g,b] = colour.map(n=>{
        const value = n/255;
        return value <= .04045 ? value/12.92 : ((value+.055)/1.055)**2.4;
      });
      return .2126*r + .7152*g + .0722*b + .05;
    }
    const contrast = (a,b) => Math.max(a,b) / Math.min(a,b);
    const target = rgb(mix.gradient);
    const edge = (base,percent) => luminance(base.map((v,i)=>v+(target[i]-v)*percent/100));
    const fills = [...new Set([mix.bar,mix.done,mix.awarded])].map(hex=>({
      base:rgb(hex), ink:luminance(rgb(root.ESCStudioModel.ink(hex)))
    }));
    let blend = mix.blend;
    while (blend > 0 && fills.some(({base,ink})=>contrast(ink,edge(base,blend)) < 3.5)) {
      blend = Math.max(0,blend-5);
    }
    const accent = luminance(rgb(mix.lo));
    const accentTotal = mix.bars === 'lv2' && contrast(accent,luminance(rgb(mix.hi))) >= 3 &&
      fills.every(({base})=>contrast(accent,luminance(base)) >= 3 && contrast(accent,edge(base,blend)) >= 3);
    // A custom mix can put a point box over a plate of the very same
    // colour. Separate the two at their contour without recolouring either.
    const rim = (tile, backgrounds) => {
      const paint = luminance(rgb(tile));
      return backgrounds.some(c=>contrast(paint,luminance(rgb(c)))<1.5)
        ? root.ESCStudioModel.ink(tile === '#fff' ? '#ffffff' : tile) : 'transparent';
    };
    const publicTile = boards[mix.bars] || mix.bars==='asc' ? mix.lo : root.ESCStudioModel.ink(mix.hi);
    return {
      blend,accentTotal,
      lowerRim:rim(mix.lo,[mix.awarded,mix.bar]),
      publicRim:rim(publicTile,[mix.badge==='mv2' ? mix.done : mix.hi]),
      twelveRim:rim(mix.hi,[mix.flight==='mv2' ? '#f3f2fb' : mix.hi])
    };
  }

  function style(stage, mix, tele) {
    const ink = root.ESCStudioModel.ink;
    const {blend,accentTotal,lowerRim,publicRim,twelveRim} = plateColours(mix);
    // The original cyan and magenta blocks carry white figures. Custom
    // colours use the studio's automatic light/dark contrast calculation.
    const tile = c => (c === '#4c9fe5' && mix.bars === 'bv2') ||
      (c === '#e64cf4' && mix.bars === 'mv2') ? '#fff' : ink(c);
    const values = {
      bar:mix.bar, done:mix.done, hi:mix.hi, lo:mix.lo,
      ink:tile(mix.hi), text:ink(mix.bar), marked:ink(mix.done), points:tile(mix.lo),
      'ts-awarded':mix.awarded, 'ts-awarded-ink':ink(mix.awarded),
      'ts-lo-rim':lowerRim, 'ts-public-rim':publicRim, 'ts-hi-rim':twelveRim,
      'ts-font':fonts[mix.font], 'ts-inset':mix.inset+'%', 'ts-gradient':mix.gradient,
      'ts-blend':mix.blend+'%', 'ts-plate-blend':blend+'%', 'ts-opacity':mix.opacity/100,
      'ts-glow':mix.glow+'%', 'ts-particles':mix.particles/100
    };
    for (const [key,value] of Object.entries(values)) stage.style.setProperty('--'+key,value);
    Object.assign(stage.dataset, {
      tsBars:mix.bars,tsShape:mix.shape,tsPanel:mix.layout,tsRail:mix.rail,tsProgress:mix.progress,
      tsFlags:mix.flags,tsFont:mix.font,tsBg:mix.bg
    });
    stage.classList.toggle('wide',mix.flags==='wide');
    stage.classList.toggle('arc',mix.flight==='oslo');
    stage.classList.toggle('ts-lit',mix.glow>0);
    stage.classList.toggle('ts-rim-lower',lowerRim!=='transparent');
    stage.classList.toggle('ts-rim-active',(tele ? publicRim : twelveRim)!=='transparent');
    stage.classList.toggle('ts-concept',!!boards[mix.bars]);
    stage.classList.toggle('ts-accent-total',accentTotal);
  }

  // Choose a balanced word boundary only when the actual lettering needs it.
  // The available width changes with the flag, rank, typeface and badge.
  function label(parent, cls, name, labels) {
    const node = add(parent,cls), text = add(node,'ts-spelling',name,'span');
    const breaks = (cls==='nm'||cls==='asc-award-name') && name.length>10 ?
      [...name.matchAll(/ /g)].map(m=>m.index) : [];
    const at = breaks.sort((a,b)=>Math.abs(a-name.length/2)-Math.abs(b-name.length/2))[0];
    labels.push({node,text,name,at});
  }
  function fit(labels) {
    // Batch the two measurements. Neither reads animated transforms. Reset
    // previous breaks when the preview grows or the selected font finishes.
    for (const {text,name} of labels) if (text.classList.contains('ts-two-lines')) {
      text.textContent = name;
      text.classList.remove('ts-two-lines');
    }
    const widths = labels.map(({node,text})=>[node.clientWidth,text.offsetWidth]);
    const wrapped = [];
    labels.forEach(({text,name,at},i)=>{
      const [available,needed] = widths[i];
      if (at == null || !available || needed * .74 <= available) return;
      text.textContent = name.slice(0,at)+'\n'+name.slice(at+1);
      text.classList.add('ts-two-lines');
      wrapped.push(i);
    });
    for (const i of wrapped) widths[i][1] = labels[i].text.offsetWidth;
    widths.forEach(([available,needed],i)=>{
      if (available && needed) labels[i].text.style.transform =
        needed > available-1 ? 'scaleX('+Math.max(.1,(available-1)/needed)+')' : '';
    });
  }

  // Reparenting the old field restarts its CSS animation just like a
  // fresh panel. Pick up the same angle on both sides of the wipe.
  function syncWheel(shore) {
    const t=document.timeline?.currentTime;
    if(t!=null)shore.style.setProperty('--asc-phase',-(t%48000)+'ms');
  }
  function coast(parent) {
    const shore = add(parent,'asc-shore');
    syncWheel(shore);
    shore.setAttribute('aria-hidden','true');
  }
  function localMap(panel,id) {
    const geo=root.ESCASCGeography;
    if(!geo?.locations[id] || !root.fetch || !root.Path2D)return;
    const map=add(panel,'asc-inset');
    map.setAttribute('aria-hidden','true');
    const land=add(map,'asc-inset-land');
    add(land,'asc-inset-silk');
    const pin=add(map,'asc-inset-pin');
    function draw(){
      const area=geo.inset(id);
      if(!area?.mask)return false;
      land.style.maskImage=area.mask;
      pin.style.left=area.x+'%';
      pin.style.top=area.y+'%';
      map.classList.add('mapped');
      return true;
    }
    if(!draw())geo.preload().then(draw);
  }
  function displayName(country, mix) {
    return mix.bars === 'asc' && country?.id === 'vi' ? 'U.S. Virgin Islands' : country?.name;
  }
  function introduction(parent, scene, index, title, mix) {
    const overlay = add(parent,'ts-intro');
    add(overlay,'ts-intro-art');
    if (mix.bg === 'asc') coast(overlay);
    flag(overlay,scene.voter,'ts-intro-flag',mix.intro==='asc'?'asc':undefined);
    const name = add(overlay,'ts-intro-name',displayName(scene.voter,mix));
    if (name.textContent.length > 22) name.style.fontSize = '4.9cqw';
    add(overlay,'ts-intro-count',title+'  ·  '+index+' of '+scene.voters);
    return overlay;
  }

  function render(stage, mix, scene) {
    mix = {...mix, done:root.ESCStudioModel.received(mix)};
    const {order,scores,entries,kind,prior={},awards={},revealed,count=0,voters=0} = scene;
    const winner = kind === 'winner' || scene.phase === 'final';
    const tele = !winner && (kind === 'public' || scene.phase === 'public');
    const overview = winner || tele || mix.layout === 'wide';
    const starRail = !tele && !winner && mix.bars === 'asc' && mix.shape === 'star' &&
      mix.flight === 'mv2' && mix.flags === 'wide';
    const ranks = mix.bars === 'lv2' && overview;
    const turns = (tele ? mix.badge : mix.flight) === 'mv2';
    const entering = kind==='public-start' && root.ESCStudioASC.overviewEnabled(mix,scene,stage);
    // Jury boxes sit on a bright blue plate in Liverpool; the other two
    // concepts keep the original plate. Public completion is always distinct.
    mix.awarded = mix.bars === 'lv2' ? mix.gradient : boards[mix.bars] ? mix.bar : mix.done;
    const index = Math.min(voters,(scene.index ?? count)+1);
    const recipient = kind === 'public' || kind === 'twelve' ? Object.keys(awards)[0] : null;
    const country = winner ? entries.get(order[0]) : tele ? entries.get(recipient) || scene.voter : scene.voter;
    const frame = scenery(stage,mix,scene.reduced);
    // The last visible caller may differ from the last entry in the
    // results, especially when jumping ahead with Show final result.
    const wasVoting=stage.classList.contains('ts-public') ||
      (scene.combined && stage.classList.contains('asc-rail'));
    // Rebuilding a wipe after a resize must keep the same caller. By
    // this point the live results already include every remaining vote.
    const carry=winner && mix.bg==='asc' ?
      frame.querySelector(wasVoting?'.ts-panel':'.asc-final-caller') : null;
    const oldScroll = frame.querySelector('.ts-scroll')?.scrollTop || 0;
    // Floating tiles are stage children so a scrolling viewport never cuts them.
    for (const node of stage.querySelectorAll('.ts-flight,.ts-ribbon,.asc-air')) node.remove();
    frame.style.opacity='';
    frame.replaceChildren();
    style(stage,mix,tele);
    stage.classList.toggle('asc-rail',starRail);
    stage.classList.toggle('asc-full',mix.bars==='asc' && mix.shape==='star' &&
      mix.flight==='mv2' && mix.layout!=='wide');
    stage.classList.toggle('asc-compact',!!scene.ascList && kind==='jury');
    stage.classList.toggle('ts-public',tele);
    stage.classList.toggle('ts-winner',winner);
    stage.classList.toggle('ts-three-rank',ranks && order.length >= 100);
    // Build the public board in its wipe from the start. Reparenting a
    // measured board would invalidate every row just as the wipe begins.
    // The recap and its returning board must share the full-frame wipe
    // coordinates. The field itself is inset for the broadcast safe area.
    const group = entering ? add(frame,'asc-curtain') :
      kind==='race' ? add(frame,'asc-race-field') : frame;
    const field = add(group,'ts-field');
    const viewport = add(field,'ts-window');
    const board = add(viewport,'ts-board');
    const grid = root.ESCTrack.forCount(order.length,boards[mix.bars] || '2021',overview,scene.imported);
    // A folded row is composited independently, while a resting row may
    // be painted into its parent. Share pixel-aligned *slots* between the
    // two. Keep the flight itself subpixel, including on a live resize.
    const align=stage.classList.contains('asc-full') && mix.rank==='mv2' &&
      root.CSS?.supports('transform','translateY(round(10%, 1px))');
    const track=align ? {...grid,transformAt(i,mobile){
      return grid.transformAt(i,mobile).replace(/-?[\d.]+%/g,'round($&,1px)');
    }} : grid;
    const {visibleRows,rowsPerColumn,rowWidth,rowFraction} = track.geometry;
    board.style.setProperty('--w',rowWidth*100+'%');
    board.style.setProperty('--h',rowFraction*100+'%');
    if (mix.bars === 'asc') board.style.setProperty('--asc-row',rowFraction);
    const labels = [], rows = new Map(), chips = new Map();
    function makeRow(parent,id,position,ranking=false) {
      const entry = entries.get(id);
      const row = add(parent,'row');
      row.dataset.country = id;
      if(!ranking)row.style.transform = track.transformAt(position);
      if (prior[id]) row.classList.add('marked');
      if (revealed?.has(id)) row.classList.add('done');
      if (recipient === id) row.classList.add('active');
      const surface = add(row,'surface');
      // The Atlantic City star stays on the flag side of the hinge. One slot
      // owns the arriving award, its glint and the held score on the next cue.
      const railBox = starRail && !ranking ? add(surface,'box',prior[id] || '') : null;
      if (railBox && (prior[id] || awards[id]) >= 10) railBox.classList.add('asc-double');
      const separateFace = boards[mix.bars] || entering || ranking || (turns && recipient === id);
      if (!separateFace) add(surface,'base');
      // Other plates normally extend under the flag. When Malmö turns just
      // the printed face, keep the stationary piece beneath that flag too.
      if (separateFace && !boards[mix.bars]) {
        const seat = add(surface,'ts-flag-seat');
        add(seat,'ts-flag-bed');
        boardFlag(seat,entry,mix);
      } else boardFlag(surface,entry,mix);
      if (ranks) add(surface,'ts-rank-digit',String(position+1).padStart(2,'0'));
      const rankBox = ranks && tele ? add(surface,'box') : null;
      // Malmö turns the entire printed face around its horizontal axis
      // while the flag stays fixed. Liverpool's public tile covers the rank.
      const face = separateFace ? add(surface,'ts-face') : surface;
      if (separateFace) add(face,'base');
      label(face,'nm',mix.bars === 'lv2' && id === 'nl' ? 'The Netherlands' : displayName(entry,mix),labels);
      const box = railBox || rankBox || add(face,'box',prior[id] || '');
      const score = add(face,'score',scores[id]);
      if (awards[id] >= 1000) box.classList.add('ts-four');
      if (scores[id] + (awards[id] || 0) >= 1000) score.classList.add('ts-four');
      return row;
    }
    order.forEach((id,i)=>rows.set(id,makeRow(board,id,i)));

    // The source slot and destination slot can be in opposite ends of a long field.
    const focus = (id,positions=order) => {
      if (rowsPerColumn <= visibleRows) return;
      const rank = positions.indexOf(id);
      const h = board.clientHeight / visibleRows;
      if (rank < 0 || !h) return;
      const slot = rank%rowsPerColumn;
      if (slot*h < viewport.scrollTop || (slot+1)*h > viewport.scrollTop+viewport.clientHeight+1) {
        viewport.scrollTop = Math.max(0,slot-Math.floor(visibleRows/2))*h;
      }
    };
    if (rowsPerColumn > visibleRows) {
      viewport.classList.add('ts-scroll');
      viewport.tabIndex = 0;
      viewport.setAttribute('aria-label','Scroll the standings');
      viewport.scrollTop = oldScroll;
      if (winner || entering || (kind === 'idle' && !count)) viewport.scrollTop = 0;
      else focus(recipient);
    }

    const title = winner ? 'Winner' : tele ? 'Public vote' : mix.bars === 'asc' ? (scene.combined ? 'Voting' : 'Jury vote') : scene.combined ? 'National vote' : 'National jury';
    const atlantic = mix.bg==='asc' && stage.classList.contains('asc-full');
    function makePanel(country, tag, mode='', publicScores=count) {
      const panel = add(field,'ts-panel');
      add(panel,'ts-panel-art');
      const publicPanel=atlantic && mode==='public' && order.length>0;
      const onCall=publicPanel || (atlantic && mode==='jury' && country && index>0);
      const capital=onCall && country && root.ESCASCGeography?.cities[country.id];
      if (mix.bg === 'asc') {
        const decor=scene.ascList ? add(panel,'asc-panel-decor') : panel;
        coast(decor);
        add(decor,'asc-location','Atlantic City, NJ');
        if(capital && scene.ascList)localMap(panel,country.id);
      }
      flag(panel,country,'ts-panel-flag',mix.bg==='asc'?'asc':undefined);
      if(tele && !country && mix.bg==='asc' && mix.bars==='asc'){
        const dial=add(panel,'asc-public-dial');
        add(dial,'asc-public-ring');
        if(publicPanel)add(dial,'asc-public-star');
        else add(dial,'asc-public-count','0 of '+order.length);
      }
      // Washington, D.C. is both the district's display name and capital.
      const name=capital && country.id==='us-dc'?'District of Columbia':displayName(country,mix);
      const panelName = add(panel,'ts-panel-name',name || title);
      if (panelName.textContent.length > 20) panelName.classList.add('ts-long');
      if (panelName.textContent.length > 32) panelName.classList.add('ts-extra-long');
      const strip=add(panel,'ts-panel-tag',onCall?null:tag);
      if(winner && tag==='Winner'){
        panel.classList.add('asc-champion');
        add(strip,'asc-final-total',scores[order[0]]+' points','span');
      }else if(onCall){
        panel.classList.add('asc-on-call');
        if(capital)add(panel,'asc-capital',capital);
        const max=publicPanel?order.length:voters;
        const value=publicPanel?Math.min(publicScores,max):index;
        const meter=add(strip,'asc-progress');
        meter.setAttribute('role','progressbar');
        meter.setAttribute('aria-label',publicPanel?'Public scores revealed':scene.combined?'Voting progress':'Jury progress');
        meter.setAttribute('aria-valuemin','0');
        meter.setAttribute('aria-valuemax',String(max));
        meter.setAttribute('aria-valuenow',String(value));
        const fill=add(meter,'asc-progress-fill');
        fill.style.transform='scaleX('+(value/max)+')';
        const counter=add(strip,'asc-ballot',null,'span');
        counter.setAttribute('aria-hidden','true');
        if(publicPanel)counter.classList.add('asc-public-count');
        const digit=add(counter,'asc-ballot-index',String(value).padStart(value===0?1:2,'0'),'span');
        if(!value)digit.classList.add('asc-zero');
        add(counter,'asc-ballot-of',' of ','span');
        add(counter,'asc-ballot-count',String(max).padStart(2,'0'),'span');
      }
      return panel;
    }
    function winnerSource() {
      const last=entries.get(Array.from(revealed||[]).at(-1));
      const caller=scene.voterIds?.[scene.index] ?? scene.voterIds?.at(-1);
      const out=carry || (scene.combined ?
        makePanel(entries.get(caller),'Voting','jury') : makePanel(last,'Public vote','public',revealed?.size ?? count));
      if(carry){
        carry.querySelectorAll('.asc-shore').forEach(syncWheel);
        field.append(carry);
      }
      out.classList.add('asc-final-caller');
      out.setAttribute('aria-hidden','true');
      return out;
    }
    let spotlight,previousPanel;
    if (mix.layout !== 'wide') {
      const champion=winner && mix.bg==='asc' && mix.bars==='asc';
      makePanel(country,champion || (country && !winner) ? title : 'Grand Final',
        winner?'':tele?'public':'jury',count+Number(kind==='public'));
      if(kind==='public' && mix.bg==='asc' && mix.bars==='asc' && !scene.reduced){
        const last=entries.get(Array.from(revealed||[]).at(-1));
        previousPanel=makePanel(last,last?title:'Grand Final','public');
        previousPanel.setAttribute('aria-hidden','true');
      }
      if (kind === 'twelve' && mix.reaction === 'asc' && entries.has(recipient)) {
        spotlight = makePanel(entries.get(recipient),'12 points');
        spotlight.classList.add('asc-spotlight');
        if (starRail) {
          const banner = add(spotlight,'asc-award');
          label(banner,'asc-award-name',displayName(entries.get(recipient),mix),labels);
          add(banner,'asc-award-star','12');
          const sender = displayName(scene.voter,mix);
          if (sender) label(banner,'asc-award-from','From '+sender,labels);
        }
      }
    }

    const footer = add(group,'ts-footer');
    const caption = add(footer,'ts-caption');
    if (mix.layout === 'wide') {
      flag(caption,country,'ts-caption-flag',mix.bars === 'asc' ? 'asc' : 'wide');
      label(caption,'ts-caption-name',displayName(country,mix) || 'Grand Final',labels);
    } else if (winner) {
      const credit = [country.artist,country.song].filter(Boolean).join(' · ');
      label(caption,'ts-caption-name',credit || displayName(country,mix),labels);
    }
    const tally = add(caption,'ts-tally');
    const reading = n => winner ? scores[order[0]]+' points' :
      tele ? n+' of '+order.length+' revealed' : index+' of '+voters+' voting';
    function counter(cls,n) {
      const slot = add(tally,cls);
      if (mix.layout !== 'wide' && !winner) {
        const meter = add(slot,'ts-meter');
        const proportion = tele ? n / order.length : index / Math.max(1,voters);
        add(meter,'ts-meter-fill').style.width = Math.min(1,proportion)*100+'%';
      }
      add(slot,'ts-reading',reading(n));
      return slot;
    }
    const tallyBefore = counter('ts-tally-before',count);
    const tallyAfter = counter('ts-tally-after',count+1);
    if (winner || tele) {
      if (winner || mix.layout === 'wide') add(footer,'ts-phase',title);
    } else {
      const used = new Set(Object.values(prior));
      for (const amount of rail) {
        const chip = add(footer,'chip',amount);
        if (amount === 12) chip.classList.add('hot');
        if (used.has(amount)) chip.classList.add('used');
        chips.set(amount,chip);
      }
    }
    // The map clears directly onto the empty compact set. Keep the full
    // board hidden until its own entrance, including on manual playback.
    const host = scene.ascList ? root.ESCStudioASC.host(field,coast) : null;
    if (host && kind === 'intro') viewport.style.visibility='hidden';
    const intro = kind === 'intro' || scene.linked ? introduction(frame,scene,index,title,mix) : null;
    // Leave the regular field intact under the race cut. The same fitted
    // labels, artwork and current totals are used on the five larger plates.
    let race;
    if(kind==='race' && atlantic){
      const door=add(frame,'asc-curtain asc-race');
      const heading=add(door,'asc-race-heading','State of the Race');
      const list=add(door,'asc-race-list');
      const ranked=order.slice(0,5).map((id,i)=>{
        const row=makeRow(list,id,i,true);
        add(row,'asc-place',String(i+1));
        return row;
      });
      const remaining=(tele?order.length:voters)-count;
      const votersLabel=scene.combined?'delegations':'juries';
      const line=tele ? remaining+' public '+(remaining===1?'score':'scores')+' remaining' :
        remaining===5 ? '5 '+votersLabel+' remaining' : count+' of '+voters+' '+votersLabel+' voted';
      const caption=add(door,'asc-race-caption',line);
      race={door,field:group,heading,list,ranked,caption};
    }
    const set=mounted.get(stage);
    function fitBoard(){
      set.labels=labels;
      fit(labels);
      if(document.fonts?.status==='loading'){
        document.fonts.ready.then(()=>{if(board.isConnected)fit(labels);});
      }
    }
    // The outgoing standings and the new list never appear together. Keep
    // the incoming rows out of layout while the flag covers the old field.
    let revealBoard;
    if(scene.linked && host && kind==='jury' && rowsPerColumn<=visibleRows){
      set.labels=[];
      viewport.style.display='none';
      revealBoard=()=>{
        if(viewport.style.display!=='none')return;
        viewport.style.display='';
        fitBoard();
      };
    }else fitBoard();
    return {stage,board,footer,track,rows,chips,mix,starRail,host,intro,spotlight,previousPanel,tallyBefore,tallyAfter,focus,revealBoard,entering,winnerSource,race};
  }

  root.ESCStudioScene = Object.freeze({render,clear,flagSource,syncWheel});
})(window);
