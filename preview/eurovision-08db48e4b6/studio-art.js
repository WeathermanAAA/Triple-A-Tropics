// Studio adaptations of Erwin Rietveld's three country links. Keep only
// ambient light on CSS time. Every entrance is recorded on the ballot clock.
(function (root) {
  'use strict';

  const frame = 1001 / 30;
  function add(parent, cls, text, tag='div') {
    const el = document.createElement(tag);
    el.className = cls;
    if (text != null) el.textContent = text;
    parent.append(el);
    return el;
  }

  function image(parent, cls, src) {
    const el = add(parent,cls,null,'img');
    el.alt = '';
    el.src = src;
    return el;
  }

  // One tile of 36 beating hearts covers the entire field. Pattern ids must
  // differ when the studio is open over a live custom scoreboard.
  let serial = 0;
  function heartField(parent) {
    const id = 'ts-hearts-' + (++serial);
    const pitch = 92.5, side = pitch * 6;
    const grid = add(parent,'ts-heart-field');
    let paths = '';
    for (let i=0; i<6; i++) for (let j=0; j<6; j++) {
      const phase = Math.sin(i*.51+j*.28)*1.1+j*.45-i*.6;
      paths += '<g transform="translate(' + (i*pitch+14) + ' ' + (j*pitch+12) +
        ') scale(.64)"><path style="animation-delay:' + (phase-5).toFixed(2) +
        's" d="M45 21C31 0 0 13 0 46C0 84 39 89 46 105C51 87 100 66 100 30C100 11 90 0 78 0C62 0 51 12 45 21Z"/></g>';
    }
    // All pattern geometry is local and numeric. Imported mix values and
    // delegation names never become markup.
    grid.innerHTML = '<svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice"><defs><pattern id="' +
      id + '" width="' + side + '" height="' + side + '" patternUnits="userSpaceOnUse">' + paths +
      '</pattern></defs><rect width="1920" height="1080" fill="url(#' + id + ')"/></svg>';
  }

  function background(picture, mix, reduced) {
    const field = add(picture,'ts-v2-art ts-sky-' + mix.bg);
    if (reduced) field.classList.add('ts-still');
    if (mix.bg === 'lv2') {
      image(field,'ts-fans','backgrounds/liverpool-v2-ribbons.svg?v=20261215-air');
      image(field,'ts-pulse','backgrounds/liverpool-v2-heart.svg');
    } else if (mix.bg === 'bv2') {
      heartField(field);
    }
    return field;
  }

  // Map source time onto the adjustable reading hold. Preserve the measured
  // speeds on either side, including the outgoing frames of short holds.
  function shot(time, hold, enter, leave, end) {
    const clear = enter + hold;
    const at = t => t <= enter ? t : t >= leave ? clear + (t-leave) :
      enter + (t-enter)*hold/(leave-enter);
    const source = t => t <= enter ? t : t >= clear ? leave + (t-clear) :
      enter + (t-enter)*(leave-enter)/hold;
    const duration = at(end);
    function record(node, keys, span = end) {
      const length = at(span);
      time.cue(node,keys.map(key=>({...key,offset:at(key.offset*span)/length})),0,length);
    }
    function finish(canvas, draw) {
      if (canvas) time.fade(canvas,1,1,0,duration);
      const plan = time.finish(duration,[['Enter',0],['Hold',enter],['Clear',clear]]);
      if (canvas) plan.tracks.at(-1).onFrame = ms=>draw(source(ms),ms);
      return plan;
    }
    return {at, duration, record, finish};
  }

  function liverpool({intro, mix}, {voter}, time, colours) {
    const lv = root.ESCLiverpoolV2;
    const geo = root.ESCLiverpoolV2Geography;
    const {at, duration, record, finish} = shot(time,mix.hold,50000/30,lv.timing.swap,lv.timing.country);
    const camera = geo.camera(voter.id);
    const map = add(intro,'ts-lv-map');
    if (camera) {
      const plane = add(map,'ts-lv-plane');
      image(plane,'ts-lv-coast','backgrounds/liverpool-v2-map.svg?v=20261209-v2-flow#svgView(viewBox(' +
        camera.viewBox.map(n=>n.toFixed(5)).join(',') + '))');
      const pin = add(plane,'ts-lv-pin');
      pin.style.left = camera.initialMarker[0]/19.2 + '%';
      pin.style.top = camera.initialMarker[1]/10.8 + '%';
      pin.style.width = pin.style.height = 1.2/camera.planeEnd.scale + 'cqw';
      time.cue(plane,[{transform:'translate3d(0,0,0) scale(1)'},{transform:geo.transform(camera.planeEnd)}],
        at(lv.timing.swap),duration-at(lv.timing.swap),'cubic-bezier(.2,0,.25,1)');
      time.fade(pin,0,1,at(2240),280);
    }
    time.fade(map,0,1,at(lv.timing.swap),1);
    const field = add(intro,'ts-lv-field',null,'canvas');
    const rect = intro.getBoundingClientRect();
    const ratio = Math.min(2,root.devicePixelRatio||1,2560/Math.max(1,rect.width));
    field.width = Math.ceil(rect.width*ratio);
    field.height = Math.ceil(rect.height*ratio);
    const ctx = field.getContext('2d');
    const layers = lv.countryLayers(voter.id==='de' ? ['#e1da29','#b01b19','#000'] : colours);
    const title = add(intro,'lv2-country-title');
    title.style.fontSize = lv.titleSize(voter.name) + 'cqw';
    // Both passes of the lettering share an origin. The native track
    // masks the black pass as its white plate clears in the other direction.
    const plate = add(title,'lv2-country-plate',null,'i');
    add(title,'',voter.name,'span');
    const face = add(title,'lv2-country-title-face',voter.name,'span');
    const frames = lv.countryFrames();
    record(title,frames.title);
    record(plate,frames.plate);
    record(face,frames.face);
    intro.style.opacity = '1';
    time.fade(map,1,0,duration-180,180,'forwards');
    return finish(field,ms=>lv.paintCountry(ctx,field.width,field.height,layers,ms));
  }

  function malmo({intro, mix}, scene, time, colours) {
    const {voter} = scene;
    const {record, finish, duration} = shot(time,mix.hold,84*frame,108*frame,193*frame);
    const map = add(intro,'ts-mv-map');
    map.dataset.theme = '2024-v2';
    const voters = (scene.voterIds || scene.order).map(id=>({id}));
    // The native map registers its full camera, caption and beacon tracks
    // synchronously. The two coastline plates decode into this scene alone.
    const recorder = {animate(node, keys, timing) {
      record(node, keys, timing.duration);
      return true;
    }};
    root.ESCMalmoV2Map.open(voter,recorder,root.ESCLiverpoolV2Geography,colours,
      root.ESCFlags.board('2024-v2',voter.id),voters,map);
    time.fade(intro,0,1,0,frame*4);
    time.fade(intro,1,0,duration-frame*6,frame*6,'forwards');
    return finish();
  }

  function basel({intro, mix}, {voter, combined}, time, colours, ctx) {
    const art = root.ESCBaselV2Art;
    const {record, finish} = shot(time,mix.hold,43*frame,154*frame,196*frame);
    const field = add(intro,'ts-bv-country');
    field.dataset.theme = '2025-v2';
    const colour = art.themeColour(colours);
    field.style.backgroundColor = colour;
    const hall = add(field,'bv2-hall');
    const sheet = art.grid(field,'voting');
    const emblem = add(field,'bv2-emblem');
    const flag = image(emblem,'','flags/' + voter.id + '.svg');
    flag.dataset.country = voter.id;
    const core = add(emblem,'',null,'i');
    const caption = add(field,'ts-bv-caption');
    const title = add(caption,'ts-bv-name',voter.name);
    title.dataset.descenders = String(/[gjpqy]/.test(voter.name));
    const city = root.ESCLiverpoolV2Geography.cities[voter.id] || voter.name;
    const subtitle = add(caption,'ts-bv-city',(combined ? 'Votes' : 'Jury votes') + ' from ' + city);
    ctx.font = 'italic 100px "Times New Roman",serif';
    const width = ctx.measureText?.(voter.name).width || voter.name.length*53;
    title.style.fontSize = Math.min(16,8200/width) + 'cqw';
    ctx.font = '900 100px BaselSans,Arial,sans-serif';
    const line = subtitle.textContent.toUpperCase();
    const advance = ctx.measureText?.(line).width || line.length*70;
    subtitle.style.fontSize = Math.min(2.6,8000/advance) + 'cqw';
    const cover = art.grid(intro,'curtain');
    const rect = caption.getBoundingClientRect();
    if (rect.width) time.cue(caption,art.stencil(caption,rect.width,rect.height,rect.width*92.5/1920),
      frame*10,frame*33);
    const zoom = (node,poses)=>record(node,poses.map(([f,k])=>({
      offset:(f-1238)/176,transform:'scale('+k+')'
    })),176*frame);
    zoom(emblem,[[1238,.445],[1246,.459],[1248,.482],[1250,.52],[1252,.58],[1254,.74],[1256,.92],
      [1259,.989],[1263,1],[1300,.994],[1360,.96],[1396,.932],[1414,.93]]);
    zoom(flag,[[1238,.62],[1248,.65],[1250,.70],[1252,1.04],[1253,1.01],[1254,.82],[1256,.67],[1258,.61],[1259,0],[1414,0]]);
    zoom(core,[[1238,0],[1254,0],[1255,.27],[1256,.642],[1257,.8],[1259,1],[1414,1]]);
    time.fade(intro,0,1,0,frame*4);
    time.fade(hall,1,0,frame*30,frame*14);
    // Carry the native 92.5 px heart lattice through the full trailing
    // wave. Reveal the board directly behind its opaque seventh row.
    const edge = y => (1409+7-(y+15)/92.5-1238)/196;
    record(field,[
      {offset:0,clipPath:'inset(0 0 0% 0)'},
      {offset:edge(1080),clipPath:'inset(0 0 0% 0)'},
      {offset:edge(0),clipPath:'inset(0 0 100% 0)'},
      {offset:1,clipPath:'inset(0 0 100% 0)'}
    ]);
    // Repaint both sides of the handoff when seeking backwards, including
    // the empty curtain before the wave rises from the bottom edge.
    let covered = false;
    return finish(cover.canvas,(ms,elapsed)=>{
      const f = 1238 + ms/frame;
      // The moving heart texture keeps its native rate, even with a very
      // short reading hold. Only the handoff moves earlier.
      if (f<1416) art.country(sheet,1238 + elapsed/frame,colour);
      if (f>=1386) art.wipe(cover,f,1386,1409,1434);
      else if (covered) cover.start();
      covered = f>=1386;
    });
  }

  function intro(view, scene, time) {
    const {intro, mix} = view;
    if (!intro || !scene.voter) return time.finish();
    const ctx = document.createElement('canvas').getContext?.('2d');
    if (scene.reduced || !ctx || (mix.intro==='bv2' && !root.Path2D) ||
        (mix.intro==='mv2' && !root.ESCLiverpoolV2Geography.camera(scene.voter.id))) {
      time.fade(intro,1,0,mix.hold,1);
      return time.finish(mix.hold+1,[['Hold',0]]);
    }
    intro.replaceChildren();
    intro.classList.add('ts-link','ts-link-' + mix.intro);
    const colours = root.ESCLiverpool.countryColours(scene.voter.id);
    return ({lv2:liverpool,mv2:malmo,bv2:basel})[mix.intro](view,scene,time,colours,ctx);
  }

  root.ESCStudioArt = Object.freeze({background,intro});
})(window);
