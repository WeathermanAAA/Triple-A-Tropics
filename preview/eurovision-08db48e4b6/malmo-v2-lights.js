(function(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ESCMalmoV2Lights = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';

  // Rietveld, bSGDzc_eVnI at 29.97 fps. The light enters from the foot of
  // the frame 16 frames after the first compact tile turns. The camera
  // pushes *through* the columns, keeping the middle one on x = 960.
  const frame = 1001 / 30, start = 1444, end = 1504;
  const widths = [
    [1444,136.2],[1456,136.2],[1460,137.5],[1464,140.9],[1467,145.2],
    [1470,151.5],[1473,160.4],[1476,172.7],[1479,190.8],[1481,208.2],
    [1483,231.7],[1485,268.2],[1486,293.8],[1487,324.5],[1488,351.8],
    [1489,372],[1491,396],[1494,411],[1499,417],[1504,417]
  ];
  const lag = [0,1.2,2.4,3.6,4.8,6,7.2,8.4,9.6,10.8,13.7,12.6,11.4,10.2,9];

  // Colour stops fitted to the exposed background in frames 1444–1504.
  // Each line describes the colour passage at one height. The moving
  // spectrum is turquoise at the top, with the stronger pink and yellow
  // reflections low in the frame. The far right rolls back to cyan.
  const times = [0,2,5,8,10,12,14,16,18,20,22,24,27,32,39,46];
  const spectra = [
    [1,
      '1e2143 2d3085 5e64ed 8e89f7 8a84f1 4491aa 49b6cb 50faaf 3db283 366c73 426b99 4865e9 341fc2 282874 232459 1c2144',
      '1e224a 2f3798 6569f3 8a87f4 9c8ffc 83b1ba 94f3cd a5ffd5 94ff95 89c17f 9bb0a7 9aaaf8 8055e7 504473 27254f 1c2144',
      '1e2048 2a308c 686cf5 908df5 817af8 649bc0 d9ffd8 f8fce0 fafeb8 d2ffbc bde1fe 9a8df9 6b60aa 3a3164 2b2055 1f2144',
      '1d2149 2c3390 6368f1 908cf7 7e7cf1 3778b1 76f0c6 eeffdb fffff0 fdfbff 7262e9 39339e 292b70 1f2260 27214e 281f42'],
    [4,
      '282244 302f85 5c64ec 8786f7 877ef4 3b8eac 42bbcc 49f1aa 2e9e77 327178 3e70b0 3d4df6 2e21a6 272e5e 25254b 1d2039',
      '1f2551 303894 6366f1 a49cf7 d1a4ff b6a8df bce3ea bcffe2 a1e4a2 9db296 98a1bc 9187ff 724fc8 483f6b 20254a 1d1f40',
      '1e224e 30349b 6163e8 928ef6 bfabff d2d7d9 fdfaed fffcff f7ffe9 c2edd3 a9b4e9 897dff 5b49b4 372978 241e54 16213d',
      '1f214a 2a3089 6365ef 9189f8 958cf8 97bac6 b8facd f1fffe ebfaff 9377ff 5e2dfa 3626bc 25267f 26256a 2c2156 281f41'],
    [7,
      '2b2545 2c2c80 6a65f6 b58afc a17cfa 6699cb 79caf1 79efc1 5a808a 6469ac 686afc 5826fb 4b28af 3c237d 272152 1d213e',
      '1f2550 273584 5765f2 cd87fc ff8afb ce6fff bd9fff d0daff cfe7f1 bd8cc0 b082e3 8856ff 7026da 432880 1f2457 102438',
      '1e1f4b 1d2d7c 2361e0 9f84fc fd92f9 ff7bfb f2a7fc ccc8ff 99f2dd 7eaac7 6e7dd9 534dff 3728c9 392282 402160 34214b',
      '212049 2b2e84 6062eb 838af8 9a88f9 b679f6 c89bff d0d0ff a7daf9 5a8fe1 384eef 2b26d2 2b2896 272974 2f215e 321e45'],
    [10,
      '232248 4535a4 7e70ff a58ef8 797beb 41a4b8 52dfcd 41d986 346d7e 426cbf 3051f1 1b25cd 1f2594 192764 1c2253 1c2143',
      '202651 40379c b368ff f98cf9 d882ff 848be1 74b6ed 7ff4d8 48a782 48769a 4e6bd6 3641f4 1221ab 20236a 1f214f 132238',
      '1e234f 263188 9f65ff ff8efb fb90fb c074fb 7098e3 55c2eb 5afab1 45b296 447bb9 425ff6 2f20d3 2b2779 2a1f57 251f3a',
      '1f2149 262f85 6764f5 d88afc ef86fc a576fa 5e9dc4 4dc3d4 39ebb2 3bbabd 3f71eb 3133eb 2e28c0 28288d 252156 282041'],
    [13,
      '1d2144 353aa2 6871f2 8f8cfa 597ccf 2daeaa 41e2c7 3be887 2d7d73 3b6da8 3845e7 2e28ca 29268f 25256b 222260 1c2144',
      '1e2249 333ba3 6b6ef7 908bf6 7878f0 3290a4 2ebab7 2fe5a6 2dd080 2a787d 3b7a9b 426ad2 3127be 292370 22235e 1c2144',
      '1d2147 2d3496 6a6df5 918bf5 9082fd 557dc2 43abbc 4ad7c9 45ec9b 388b9e 3f7aca 3c5be9 332cde 2f258f 2e2164 211f44',
      '1c2146 30369b 656af1 908df7 7b7af1 4985b9 43a8b9 4dd7cc 53e0c3 468bd6 3e4ef9 2e20d7 2b23a3 2a28a0 2d2159 281f42']
  ];
  const mix = (a,b,t) => a + (b-a)*t;
  const width = 1920, height = 48;
  const active = new WeakMap();

  // The original colour stops used the SD decode matrix. The HD master
  // is tagged BT.709. Re-express each BT.601 RGB sample once, before
  // interpolating it, to retain the pale teal and blue-violet highlights.
  const rec709=(r,g,b)=>[
    1.086400*r-.072349*g-.014051*b,
    .096546*r+.845052*g+.058402*b,
    -.014106*r-.027694*g+1.041800*b
  ];

  // Keep camera velocity continuous through the measured widths, with
  // flat tangents on the holds and at the reversal of the overview push.
  function measuredPitch(keys) {
    const velocity=keys.map(([,w],i)=>{
      const prev=keys[i-1], next=keys[i+1];
      if(!prev||!next||(w-prev[1])*(next[1]-w)<=0)return 0;
      return (next[1]-prev[1])/(next[0]-prev[0]);
    });
    return at=>{
      if(at<=keys[0][0])return keys[0][1];
      if(at>=keys.at(-1)[0])return keys.at(-1)[1];
      const i=keys.findIndex(([t])=>t>=at);
      const [a,w0]=keys[i-1], [b,w1]=keys[i], u=(at-a)/(b-a);
      return mix(w0,w1,u*u*(3-2*u)) + (b-a)*u*(1-u)*((1-u)*velocity[i-1]-u*velocity[i]);
    };
  }
  const pitchAt=measuredPitch(widths);

  // Lines are sharp across the frame and soft vertically. Interpolate the
  // measured stops once. Each tick then copies narrow scan lines, with no
  // style changes or per-column compositing layers behind the flying bars.
  function prepare(turn) {
    const anchors = spectra.map(([x,...lines]) => [x, lines.map(line =>
      line.split(' ').map(hex => [0,2,4].map(i => parseInt(hex.slice(i,i+2),16))))]);
    // Around the two turning pictures, the dark ends of the sweep reveal
    // a solid indigo backing instead of the board's navy and plum wash.
    if (turn) {
      const indigo=[25,26,106];
      for (const [,lines] of anchors) for (const line of lines) {
        const base=line[0], tail=line.at(-1);
        for (const [k,weight] of [[0,1],[1,.5],[11,.08],[12,.26],[13,.55],[14,.84],[15,1]]) {
          const bed=k<2?base:tail;
          // The blue afterglow drops just below the final indigo at
          // f1068 / f1929, then comes back up as the picture fills.
          const backing=k===13 || k===14 ? [23,25,101] : indigo;
          line[k]=line[k].map((value,c)=>value+weight*(backing[c]-bed[c]));
        }
      }
    }
    for(const [,lines] of anchors)for(const line of lines){
      for(let k=0;k<line.length;k++)line[k]=rec709(...line[k]);
    }
    // One packed buffer instead of allocating 11,520 separate colour
    // triples while the board and its surfaces are being constructed.
    const table=new Float64Array(lag.length*height*times.length*3);
    let pos=0;
    for(let column=0;column<lag.length;column++) {
      const right=Math.min(anchors.length-1,Math.max(1,Math.ceil((column-1)/3)));
      const [x,left]=anchors[right-1], [x2,next]=anchors[right];
      const u=Math.min(1,Math.max(0,(column-x)/(x2-x)));
      for(let y=0;y<height;y++) {
        const v=(y+.5)/height*3,band=Math.floor(v),t=v-band;
        const a=left[band],b=left[band+1],c=next[band],d=next[band+1];
        for(let k=0;k<times.length;k++)for(let j=0;j<3;j++){
          table[pos++]=mix(mix(a[k][j],b[k][j],t),mix(c[k][j],d[k][j],t),u);
        }
      }
    }
    return table;
  }
  const palettes = new Map();

  // Overview, f246–391. Both halves play the same spectrum, offset
  // from the outside in. Left-hand bands travel up, right-hand bands
  // travel down. The middle band belongs to the descending half.
  const spectrum = [
    [246,0x1b138a],[265,0x1b138a],[268,0x1d198e],[270,0x25309b],
    [272,0x3b63b4],[275,0x5195ca],[276,0x4f91c4],[278,0x3e649a],
    [280,0x31427a],[282,0x334177],[284,0x5a3d89],[286,0xa536ac],
    [288,0xc636ba],[290,0xc237bc],[292,0xa538c4],[294,0x8d3bcc],
    [296,0x883ccf],[298,0x7343cd],[300,0x5452cc],[302,0x5059cb],
    [310,0x5059cb],[314,0x548bd0],[318,0x569dd1],[322,0x58dfd1],
    [324,0x58dfcc],[328,0x5edda6],[330,0x70df84],[332,0x9bdf53],
    [334,0x9bdf53],[336,0x79ac76],[338,0x4c5ca3],[340,0x5054b0],
    [346,0x5060d2],[349,0x5269da],[353,0x7f96ef],[355,0x7288e5],
    [358,0x49499b],[360,0x41438b],[362,0x484391],[366,0xb639bf],
    [368,0xae38c0],[372,0x723aca],[376,0x633fca],[380,0x4049c5],
    [386,0x3942c0],[393,0x3046b0],[399,0x2f4daf],[405,0x3442bc],
    [413,0x232ba6],[421,0x2122aa],[430,0x2122aa]
  ];
  const overviewTimes = spectrum.map(([f])=>f);
  const overviewColours = spectrum.flatMap(([,rgb])=>rec709(rgb>>16,(rgb>>8)&255,rgb&255));
  const afterglow = [40,40,155], falloff = [.58,.36,.36];
  // Measured from the vertical band boundaries, especially f276–282.
  // The fastest six frames account for nearly the entire outward push.
  const overviewWidths = [
    [246,227],[251,232],[255,236.5],[258,235.1],[262,232.8],
    [266,231.3],[270,230.4],[273,231.4],[275,233.6],[276,235.2],
    [277,237.6],[278,242.4],[279,249.6],[280,256],[281,260],[282,261.6],
    [283,261.6],[284,261.3],[288,256],[294,244.2],[300,232],
    [306,218.5],[312,205],[318,192],[324,180],[330,169.3],[336,160],
    [342,152.7],[348,146.5],[354,141.6],[360,137.7],[364,136],[391,136]
  ];
  const overviewPitch=measuredPitch(overviewWidths);
  function paint(ctx, image, runs, strips, at, pitch, palette=overviewColours) {
    const stops = strips ? times : overviewTimes;
    const zoom = Math.min(1,Math.max(0,(at-280)/62));
    const scan = Math.min(14,2130/pitch);
    const pixels=image.data, colours=strips||palette;
    for (let i=0; i<lag.length; i++) {
      const left = Math.max(0,width/2+(i-7.5)*pitch);
      const x1 = Math.floor(left);
      const x2 = Math.min(width,Math.ceil(width/2+(i-6.5)*pitch));
      if (x2 <= x1) continue;
      const lead = Math.abs(i-7)*mix(3.93,3.48,zoom);
      const slope = i<7 ? scan : -scan;
      // The final blue and pink peaks are already fading in the centre
      // by the time the flags come in. The outer columns stay bright.
      const tail = strips ? 0 : Math.max(0,1-Math.abs(i-7)/4) *
        Math.min(1,Math.max(0,(at-339)/17));
      // The sample time is monotone within a band, in either direction.
      // Advance the stop index with it rather than scanning from zero.
      let k=1;
      for (let y=0; y<height; y++) {
        const v = (y+.5)/height;
        const t = strips ? Math.max(0,Math.min(46,at-start-lag[i]-12.5*(1-v))) :
          Math.max(246,at+lead+slope*(v-.5));
        while(stops[k]<t)k++;
        while(k>1&&stops[k-1]>=t)k--;
        const index=3*((strips?(i*height+y)*stops.length:0)+k-1);
        const fraction = (t-stops[k-1]) / (stops[k]-stops[k-1]);
        // Share the fractional edge pixel so even a slow push moves at
        // subpixel precision without blurring the rest of either band.
        const first=width*y+x1, last=width*y+x2-1;
        for (let c=0;c<3;c++) {
          const light=mix(colours[index+c],colours[index+3+c],fraction);
          const value=tail ? mix(light,afterglow[c],tail*falloff[c]) : light;
          pixels[first*4+c]=mix(value,pixels[first*4+c],left-x1);
          if (last>first) pixels[last*4+c]=value;
        }
        pixels[first*4+3]=pixels[last*4+3]=255;
        runs.fill(runs[last],first+1,last);
      }
    }
    ctx.putImageData(image,0,0);
  }

  // The inset opens independently of the column pitch. Two soft pools
  // of magenta cross the centre, first up, then down. They add to the
  // moving colours, turning the green bands almost white around f330.
  function overviewFrames(layer,clock,canvas,ctx,image,runs,visible,palette) {
    layer.className='mv2-overview-light';
    const screen=document.createElement('div'), glow=document.createElement('div');
    const shade=document.createElement('div');
    screen.className='mv2-overview-screen';
    glow.className='mv2-overview-glow';
    shade.className='mv2-overview-shade';
    screen.append(canvas,glow,shade);
    layer.append(screen);
    const timing={duration:145*frame,easing:'linear',commitStyles:false};
    const iris=[[246,192],[251,182],[257,178],[264,176],[270,165],[274,147],
      [276,129],[277,115],[278,95],[279,64],[280,35],[281,18],[282,8],[284,0]];
    const bloom=[[246,0,0],[288,0,60],[294,.97,33],[300,1,0],[307,.5,-28],
      [312,.33,-40],[318,.35,-38],[325,.69,-24],[331,1,-4],[337,1,12],
      [344,.79,42],[350,.5,68],[357,0,97],[391,0,97]];
    let previous;
    return [
      clock.animate(screen,iris.map(([at,inset])=>({
        offset:(at-246)/38,clipPath:'inset('+inset/19.2+'%)'
      })),{...timing,duration:38*frame}),
      clock.animate(shade,iris.map(([at,inset])=>({
        offset:(at-246)/38,transform:'scale('+(1-inset/960)+')'
      })),{...timing,duration:38*frame}),
      clock.animate(glow,bloom.map(([at,opacity,y])=>({
        offset:(at-246)/145,opacity,transform:'translate3d(0,'+y+'%,0)'
      })),timing),
      clock.animate(layer,[{opacity:1},{offset:121/145,opacity:1},{opacity:0}],{
        ...timing,onFrame:ms=>{
          if (!visible()) return;
          const at=Math.min(391,246+ms/frame);
          if(previous===at)return;
          previous=at;
          paint(ctx,image,runs,null,at,overviewPitch(at),palette);
        }
      })
    ];
  }

  // Studio owns the lifetime of the layers, including when seeking back
  // after a completed entrance. Keep the source camera and colour timing.
  function studioOverview(layer,clock,tint) {
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d',{alpha:false});
    if(!ctx)return;
    const image=ctx.createImageData(width,height);
    const palette=spectrum.flatMap(([,rgb])=>tint(rgb));
    overviewFrames(layer,clock,canvas,ctx,image,new Uint32Array(image.data.buffer),()=>true,palette);
  }

  // The map opens out to a second, broad wash, not another set of
  // columns. The blue centre peaks at f1255. The red edge reaches x=0
  // before x=1350 and the paler reflection runs ahead of it. Keep both
  // on the same clock as the moving map mask and the returning panels.
  function mapReturn(layer,clock) {
    function pass(name,keys) {
      const node=document.createElement('div');
      node.className=name;
      node.style.opacity='0';
      layer.append(node);
      const first=keys[0][0], duration=keys.at(-1)[0]-first;
      return clock.animate(node,keys.map(([at,opacity,y=0])=>({
        offset:(at-first)/duration, opacity, transform:'translate3d(0,'+y+'%,0)'
      })),{delay:(first-1043)*frame,duration:duration*frame,easing:'linear',commitStyles:false});
    }
    return [
      pass('mv2-map-bloom',[
        [1226,0],[1236,.06],[1246,.33],[1251,.74],[1255,1],
        [1259,.91],[1267,.62],[1275,.29],[1286,0]
      ]),
      pass('mv2-map-band',[
        [1248,0,-64],[1254,.30,-38],[1260,.38,-26],[1268,.35,-15],
        [1275,.27,-4],[1286,.13,17],[1297,.13,39],[1310,.12,64],[1327,0,100]
      ])
    ];
  }

  async function play(field, clock, scene = 'transfer') {
    const opening=scene==='open'||scene==='map-turn', closing=scene==='close', ranked=scene==='overview';
    if (clock.reduced) return true;
    const canvas = document.createElement('canvas');
    canvas.width=width; canvas.height=height;
    const ctx = canvas.getContext('2d',{alpha:false});
    if (!ctx) return true;
    const image = ctx.createImageData(width,height);
    const runs = new Uint32Array(image.data.buffer);
    canvas.setAttribute('aria-hidden','true');
    if (!ranked) canvas.style.opacity='0';
    const layer=opening||ranked ? document.createElement('div') : canvas;
    if (opening) layer.append(canvas);
    active.get(field)?.remove();
    active.set(field,layer);
    field.classList.add('mv2-curtain-playing');
    field.append(layer);
    try {
      if (ranked) {
        const jobs=overviewFrames(layer,clock,canvas,ctx,image,runs,()=>active.get(field)===layer);
        return (await Promise.all(jobs)).every(Boolean);
      }
      const turn=opening||closing;
      if (!palettes.has(turn)) palettes.set(turn,prepare(turn));
      const strips=palettes.get(turn);
      // f1043 matches f1467. The closing picture starts at f1880, but
      // its first light is f1883. Keep the indigo behind the turning
      // panels until the new picture fills the frame (f1096 / f1948).
      const from = opening ? 1467 : closing ? start-3 : start;
      const duration = opening ? 1096-1043 : closing ? 1948-1880 : end-start;
      // The two turns use a slightly wider camera: 135 px steps in
      // the distance vs 136.2 on the scoreboard, 230 vs 232 near it.
      const pitchScale = turn ? .9915 : 1;
      let previous;
      const curtain=clock.animate(canvas,turn ? [{opacity:1},{opacity:1}] : [
        {opacity:0},{offset:2/60,opacity:1},{offset:45/60,opacity:1},{opacity:0}
      ],{
        delay:turn ? 0 : (start-1428)*frame, duration:duration*frame, easing:'linear', commitStyles:false,
        onFrame:ms => {
          const at=Math.max(start,from+ms/frame);
          if (at===previous || active.get(field)!==layer) return;
          previous=at;
          paint(ctx,image,runs,strips,at,pitchAt(at)*pitchScale);
        }
      }).finally(()=>canvas.remove());
      if (!opening || scene==='map-turn') return await curtain;
      return (await Promise.all([curtain,...mapReturn(layer,clock)])).every(Boolean);
    } finally {
      layer.remove();
      if (active.get(field) === layer) {
        active.delete(field);
        field.classList.remove('mv2-curtain-playing');
      }
    }
  }
  return {play,studioOverview};
});
