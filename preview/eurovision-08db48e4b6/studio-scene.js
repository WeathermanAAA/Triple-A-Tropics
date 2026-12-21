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
    return root.ESCFlags.board(boards[style] || (style === 'wide' ? '2014' : '2021'), id);
  }

  function flag(parent, country, cls, style) {
    if (!country || !/^[a-z]{2}$/.test(country.id)) return;
    const img = add(parent, cls, null, 'img');
    img.alt = '';
    img.draggable = false;
    img.src = style ? flagSource(country.id,style) : root.ESCFlags.source('flags-native',country.id);
  }

  // The three concept boards use different artwork, not one file stretched
  // into three aspect ratios. The eleven Malmö cuts replace the square set.
  function boardFlag(surface, entry, style) {
    const seat = style === 'wide' ? add(surface,'ts-facets') :
      style === 'bv2' ? add(surface,'ts-heart') : style === 'mv2' ? add(surface,'ts-gloss') : surface;
    flag(seat,entry,'flag',style);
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
    const publicTile = boards[mix.bars] ? mix.lo : root.ESCStudioModel.ink(mix.hi);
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
    const breaks = cls==='nm' && name.length>10 ? [...name.matchAll(/ /g)].map(m=>m.index) : [];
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

  function introduction(parent, scene, index, title) {
    const overlay = add(parent,'ts-intro');
    add(overlay,'ts-intro-art');
    flag(overlay,scene.voter,'ts-intro-flag');
    const name = add(overlay,'ts-intro-name',scene.voter?.name);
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
    const ranks = mix.bars === 'lv2' && overview;
    const turns = (tele ? mix.badge : mix.flight) === 'mv2';
    // Jury boxes sit on a bright blue plate in Liverpool; the other two
    // concepts keep the original plate. Public completion is always distinct.
    mix.awarded = mix.bars === 'lv2' ? mix.gradient : boards[mix.bars] ? mix.bar : mix.done;
    const index = Math.min(voters,(scene.index ?? count)+1);
    const recipient = kind === 'public' || kind === 'twelve' ? Object.keys(awards)[0] : null;
    const country = winner ? entries.get(order[0]) : tele ? entries.get(recipient) || scene.voter : scene.voter;
    const frame = scenery(stage,mix,scene.reduced);
    const oldScroll = frame.querySelector('.ts-window')?.scrollTop || 0;
    // Floating tiles are stage children so a scrolling viewport never cuts them.
    for (const node of stage.querySelectorAll('.ts-flight,.ts-ribbon')) node.remove();
    frame.replaceChildren();
    style(stage,mix,tele);
    stage.classList.toggle('ts-public',tele);
    stage.classList.toggle('ts-winner',winner);
    stage.classList.toggle('ts-three-rank',ranks && order.length >= 100);
    const field = add(frame,'ts-field');
    const viewport = add(field,'ts-window');
    const board = add(viewport,'ts-board');
    const track = root.ESCTrack.forCount(order.length,boards[mix.bars] || '2021',overview);
    const {visibleRows,rowsPerColumn,rowWidth,rowFraction} = track.geometry;
    board.style.setProperty('--w',rowWidth*100+'%');
    board.style.setProperty('--h',rowFraction*100+'%');
    const labels = [], rows = new Map(), chips = new Map();
    for (const [position,id] of order.entries()) {
      const entry = entries.get(id);
      const row = add(board,'row');
      row.dataset.country = id;
      row.style.transform = track.transformAt(position);
      if (prior[id]) row.classList.add('marked');
      if (revealed?.has(id)) row.classList.add('done');
      if (recipient === id) row.classList.add('active');
      const surface = add(row,'surface');
      const separateFace = boards[mix.bars] || (turns && recipient === id);
      if (!separateFace) add(surface,'base');
      // Other plates normally extend under the flag. When Malmö turns just
      // the printed face, keep the stationary piece beneath that flag too.
      if (separateFace && !boards[mix.bars]) {
        const seat = add(surface,'ts-flag-seat');
        add(seat,'ts-flag-bed');
        boardFlag(seat,entry,mix.flags);
      } else boardFlag(surface,entry,mix.flags);
      if (ranks) add(surface,'ts-rank-digit',String(position+1).padStart(2,'0'));
      const rankBox = ranks && tele ? add(surface,'box') : null;
      // Malmö turns the entire printed face around its horizontal axis
      // while the flag stays fixed. Liverpool's public tile covers the rank.
      const face = separateFace ? add(surface,'ts-face') : surface;
      if (separateFace) add(face,'base');
      label(face,'nm',mix.bars === 'lv2' && id === 'nl' ? 'The Netherlands' : entry.name,labels);
      const box = rankBox || add(face,'box',prior[id] || '');
      const score = add(face,'score',scores[id]);
      if (awards[id] >= 1000) box.classList.add('ts-four');
      if (scores[id] + (awards[id] || 0) >= 1000) score.classList.add('ts-four');
      rows.set(id,row);
    }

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
      if (winner || (kind === 'idle' && !count)) viewport.scrollTop = 0;
      else focus(recipient);
    }

    const title = winner ? 'Winner' : tele ? 'Public vote' : scene.combined ? 'National vote' : 'National jury';
    if (mix.layout !== 'wide') {
      const panel = add(field,'ts-panel');
      add(panel,'ts-panel-art');
      flag(panel,country,'ts-panel-flag');
      const panelName = add(panel,'ts-panel-name',country?.name || title);
      if (panelName.textContent.length > 20) panelName.classList.add('ts-long');
      if (panelName.textContent.length > 32) panelName.classList.add('ts-extra-long');
      add(panel,'ts-panel-tag',country && !winner ? title : 'Grand Final');
    }

    const footer = add(frame,'ts-footer');
    const caption = add(footer,'ts-caption');
    if (mix.layout === 'wide') {
      flag(caption,country,'ts-caption-flag','wide');
      label(caption,'ts-caption-name',country?.name || 'Grand Final',labels);
    } else if (winner) {
      const credit = [country.artist,country.song].filter(Boolean).join(' · ');
      label(caption,'ts-caption-name',credit || country.name,labels);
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
    const intro = kind === 'intro' ? introduction(frame,scene,index,title) : null;
    mounted.get(stage).labels = labels;
    fit(labels);
    if (document.fonts?.status === 'loading') {
      document.fonts.ready.then(()=>{ if (board.isConnected) fit(labels); });
    }
    return {stage,board,footer,track,rows,chips,mix,intro,tallyBefore,tallyAfter,focus};
  }

  root.ESCStudioScene = Object.freeze({render,clear,flagSource});
})(window);
