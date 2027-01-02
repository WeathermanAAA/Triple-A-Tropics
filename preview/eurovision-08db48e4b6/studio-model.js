(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ESCStudioModel = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const storageKey = 'eurovision-theme-studio-v2';
  const format = 'theme-studio-2';
  const prototype = {
    flight: 'telaviv', rank: 'vienna', lift: 'yes', badge: 'turin', hold: 1000,
    bg: 'lisbon', font: 'montserrat', flags: 'wide',
    bar: '#092b60', done: '#1764ac', lo: '#85f5dc', hi: '#ffec5f'
  };
  const first = {
    ...prototype, name: 'Lisbon mix', layout: 'right', rail: 'bottom', progress: 'right',
    inset: 6, shape: 'square', bars: 'classic', gradient: '#04467d', blend: 30,
    opacity: 96, glow: 24, particles: 20, image: '', intro: 'ribbon', batch: 'rise', reaction: 'none'
  };
  const second = {
    ...first, name: 'Oslo mix', layout: 'wide', flight: 'oslo', bg: 'stockholm',
    rank: 'turin', badge: 'rotterdam', flags: 'square', lift: 'no', font: 'source',
    bar: '#27143c', done: '#773e92', hi: '#ffc944', lo: '#ffa9e2',
    shape: 'round', gradient: '#782878', blend: 58, glow: 45, particles: 38,
    intro: 'iris', batch: 'roll'
  };
  const defaults = (slot = 'A') => ({...(slot === 'B' ? second : first)});

  const choices = {
    flight: ['oslo', 'lisbon', 'telaviv', 'asc'],
    rank: ['vienna', 'lisbon', 'telaviv', 'rotterdam', 'turin', 'asc'],
    lift: ['yes', 'no'], badge: ['lisbon', 'turin', 'rotterdam', 'asc'],
    bg: ['lisbon', 'stockholm', 'rotterdam', 'turin', 'oslo', 'vienna', 'liverpool', 'asc', 'custom'],
    font: ['montserrat', 'source', 'barlow', 'basel'], flags: ['wide', 'square'],
    layout: ['wide', 'left', 'right'], rail: ['top', 'bottom'], progress: ['left', 'right'],
    shape: ['square', 'round', 'diamond', 'star'], bars: ['classic', 'liverpool', 'glass', 'asc'],
    reaction: ['none', 'bv2', 'asc'], intro: ['ribbon', 'iris', 'fade', 'none', 'asc'], batch: ['rise', 'slide', 'roll', 'asc']
  };
  // Presets share the import format. They only hold appearance and cue choices.
  const concepts = {
    bv2: ['Basel 2025 V2','right','#591690','#252246','#6f1eab','#4c9fe5','#4c9fe5',100,18,1800],
    mv2: ['Malmö 2024 V2','right','#3c36c3','#712678','#564fdf','#e64cf4','#e64cf4',100,35,1200],
    lv2: ['Liverpool 2023 V2','left','#05148f','#ae0068','#083af3','#faff0b','#e70083',85,12,1100]
  };
  const motion = ['intro','batch','flight','rank','badge','reaction','lift','hold'];
  const components = ['bg','bars','flags','font','intro','batch','flight','rank','badge'];
  const templates = new Map();
  for (const [id, [name,layout,bar,done,gradient,lo,hi,opacity,glow,hold]] of Object.entries(concepts)) {
    const mix = {...first,name,layout,bar,done,gradient,lo,hi,opacity,glow,hold,
      lift:'no',blend:0,particles:0,reaction:id==='bv2'?'bv2':'none'};
    for (const key of components) {
      choices[key].push(id);
      mix[key] = id;
    }
    templates.set(id,mix);
  }
  templates.set('asc',{
    ...first,name:'ASC · Atlantic City',inset:3,bg:'asc',bars:'asc',intro:'asc',reaction:'asc',shape:'star',
    font:'basel',batch:'mv2',rank:'mv2',flight:'mv2',badge:'mv2',lift:'no',
    bar:'#fafbff',done:'#0752e4',lo:'#ffffff',hi:'#ed0032',
    gradient:'#0048da',blend:10,opacity:100,glow:18,particles:0,hold:1200
  });
  templates.set('lisbon',first);
  templates.set('oslo',second);
  const presets = Object.freeze([...templates.keys()]);
  function preset(id) {
    if (!templates.has(id)) throw new Error('Unknown Studio preset.');
    return {...templates.get(id)};
  }
  function combine(current,id,scope='all') {
    const next = preset(id);
    if (scope === 'all') return next;
    if (!['motion','design'].includes(scope)) throw new Error('Unknown preset selection.');
    const mix = {...current};
    for (const key of Object.keys(next)) {
      if (key !== 'name' && motion.includes(key) === (scope === 'motion')) mix[key] = next[key];
    }
    return validate(mix);
  }
  const ranges = {
    hold: [400, 3000, 100], inset: [3, 10], blend: [0, 100],
    opacity: [60, 100], glow: [0, 100], particles: [0, 100]
  };
  const colours = ['bar', 'done', 'lo', 'hi', 'gradient'];
  const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

  function ink(hex) {
    const [r, g, b] = hex.slice(1).match(/../g).map(pair => {
      const value = parseInt(pair, 16) / 255;
      return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
    });
    return .2126 * r + .7152 * g + .0722 * b > .19 ? '#041229' : '#fff';
  }

  // Keep a completed public result visible even with a monochrome palette.
  // Adjust the displayed shade only. Export the exact colours the author chose.
  function received({bar,done}) {
    const rgb=hex=>hex.slice(1).match(/../g).map(pair=>parseInt(pair,16));
    const base=rgb(bar), result=rgb(done);
    if (Math.hypot(...base.map((v,i)=>v-result[i])) >= 50) return done;
    const target=ink(bar)==='#fff'?255:0;
    return '#'+base.map(v=>Math.round(v*.73+target*.27).toString(16).padStart(2,'0')).join('');
  }

  // The editor encodes the canvas as a JPEG. Check the frame dimensions before
  // letting the browser try to allocate pixels for an imported background.
  function validImage(url) {
    const prefix = 'data:image/jpeg;base64,';
    if (typeof url !== 'string' || url.length > 720000 || !url.startsWith(prefix)) return false;
    const payload = url.slice(prefix.length);
    if (payload.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(payload)) return false;
    const bytes = atob(payload);
    const word = i => bytes.charCodeAt(i) * 256 + bytes.charCodeAt(i + 1);
    if (word(0) !== 0xffd8 || word(bytes.length - 2) !== 0xffd9) return false;
    let framed = false;
    for (let i = 2; i + 4 < bytes.length;) {
      const marker = word(i), size = word(i + 2);
      if (marker < 0xff00 || size < 2 || i + 2 + size > bytes.length - 2) return false;
      if (marker === 0xffda) return framed;
      if (marker === 0xffc0 || marker === 0xffc2) {
        const height = word(i + 5), width = word(i + 7);
        if (framed || size < 11 || !width || !height || width > 4096 || height > 4096) return false;
        framed = true;
      }
      i += size + 2;
    }
    return false;
  }

  function validate(input) {
    if (!isObject(input)) throw new Error('Choose a Theme Studio mix.');
    // Build a new object using only known fields. In particular, a shared file
    // cannot supply a custom stylesheet, animation script or asset URL.
    const mix = {};
    for (const [key, allowed] of Object.entries(choices)) {
      // Drafts saved before recipient cards remain valid.
      if (key === 'reaction' && input[key] === undefined) {mix[key]='none';continue;}
      if (!allowed.includes(input[key])) throw new Error('Unknown theme option for ' + key + '.');
      mix[key] = input[key];
    }
    for (const [key, [min, max, step = 1]] of Object.entries(ranges)) {
      const n = input[key];
      if (!Number.isInteger(n) || n < min || n > max || n % step) throw new Error('Invalid value for ' + key + '.');
      mix[key] = n;
    }
    for (const key of colours) {
      const colour = input[key];
      if (typeof colour !== 'string' || !/^#[0-9a-f]{6}$/i.test(colour)) throw new Error('Invalid colour for ' + key + '.');
      mix[key] = colour.toLowerCase();
    }
    if (typeof input.name !== 'string' || input.name.length > 36 || /[<>\x00-\x1f\x7f]/.test(input.name)) {
      throw new Error('Use a plain theme name of up to 36 characters.');
    }
    mix.name = input.name.trim() || 'My theme';
    if (input.image !== '' ? !validImage(input.image) : mix.bg === 'custom') {
      throw new Error('Choose a valid background image.');
    }
    mix.image = input.image;
    return mix;
  }

  function encode(mix) {
    return JSON.stringify({format, mix: validate(mix)}, null, 2);
  }

  function decode(text) {
    if (typeof text !== 'string' || text.length > 740000) throw new Error('Choose a Theme Studio file under 740 KB.');
    const file = JSON.parse(text);
    if (file?.format === format) return validate(file.mix);
    if (file?.format === 'theme-studio-1' && isObject(file.mix)) {
      // Reproduce the original wide layout with flat, solid bars.
      const migrated = {...first, name: 'Imported mix', layout: 'wide', inset: 8,
        blend: 0, glow: 0, opacity: 100, particles: 0};
      for (const key of Object.keys(prototype)) migrated[key] = file.mix[key];
      return validate(migrated);
    }
    throw new Error('Choose a mix saved in Theme Studio.');
  }

  function checkedState(state) {
    if (!['A', 'B'].includes(state?.choice)) throw new Error('Select mix A or B.');
    return {choice: state.choice, A: validate(state.A), B: validate(state.B),
      applied: state.applied === null ? null : validate(state.applied)};
  }

  function load(storage) {
    try {
      const text = storage?.getItem(storageKey);
      if (text) {
        const saved = JSON.parse(text);
        // One invalid image or obsolete value should only affect its own slot.
        const recover = (key, fallback) => {
          try {return validate(saved?.[key]);} catch {return fallback;}
        };
        return {
          A: recover('A',defaults()), B: recover('B',defaults('B')),
          applied: recover('applied',null), choice: saved?.choice === 'B' ? 'B' : 'A'
        };
      }
    } catch {
      // Private browsing and corrupt drafts must not prevent voting.
    }
    return {A: defaults(), B: defaults('B'), choice: 'A', applied: null};
  }

  function save(storage, state, changed) {
    // A second tab can have its own contest and drafts open. Closing an
    // untouched editor must never put its old copy of a theme back on air.
    const next = changed ? load(storage) : state;
    if (changed) for (const key of ['A','B','choice','applied']) {
      if (changed.has(key)) next[key] = state[key];
    }
    storage.setItem(storageKey, JSON.stringify(checkedState(next)));
  }

  function publication(mix) {
    const copy = validate(mix);
    if (copy.bg !== 'custom') copy.image = '';
    return copy;
  }

  return Object.freeze({defaults, presets, preset, combine, validate, encode, decode, ink, received, load, save, publication});
});
