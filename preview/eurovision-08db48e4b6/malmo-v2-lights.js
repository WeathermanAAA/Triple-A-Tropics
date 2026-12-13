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
    [1444,136.4],[1457,136.4],[1461,138.2],[1464,141],[1467,145.4],
    [1470,151.6],[1473,160.6],[1476,172.8],[1479,191],[1481,208.6],
    [1483,231.8],[1485,268.2],[1486,293.8],[1487,325],[1488,352],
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

  // Lines are sharp across the frame and soft vertically. Interpolate the
  // measured stops once. Each tick then copies narrow scan lines, with no
  // style changes or per-column compositing layers behind the flying bars.
  function prepare() {
    const anchors = spectra.map(([x,...lines]) => [x, lines.map(line =>
      line.split(' ').map(hex => [0,2,4].map(i => parseInt(hex.slice(i,i+2),16))))]);
    return lag.map((_,column) => {
      const right = Math.min(anchors.length-1,Math.max(1,Math.ceil((column-1)/3)));
      const [x,left] = anchors[right-1], [x2,next] = anchors[right];
      const u = Math.min(1,Math.max(0,(column-x)/(x2-x)));
      return Array.from({length:height},(_,y) => {
        const v = (y+.5)/height * 3, band = Math.floor(v);
        const colour = (line,k,c) => mix(line[band][k][c],line[band+1][k][c],v-band);
        return times.map((_,k) => [0,1,2].map(c => mix(colour(left,k,c),colour(next,k,c),u)));
      });
    });
  }
  let strips;
  function paint(ctx, image, runs, at) {
    const next = widths.findIndex(([t]) => t >= at);
    const [from,w0] = widths[Math.max(0,next-1)], [to,w1] = widths[next];
    const pitch = mix(w0,w1,(at-from)/(to-from || 1));
    const pixels = image.data;
    for (let i=0; i<lag.length; i++) {
      const x1 = Math.max(0, Math.round(width/2 + (i-7.5)*pitch));
      const x2 = Math.min(width, Math.round(width/2 + (i-6.5)*pitch));
      if (x2 <= x1) continue;
      for (let y=0; y<height; y++) {
        const t = Math.max(0,Math.min(46, at-start-lag[i]-12.5*(1-(y+.5)/height)));
        let k=1;
        while (times[k] < t) k++;
        const a = strips[i][y][k-1], b = strips[i][y][k];
        const fraction = (t-times[k-1]) / (times[k]-times[k-1]);
        const offset = (width*y+x1)*4;
        for (let c=0;c<3;c++) pixels[offset+c] = mix(a[c],b[c],fraction);
        pixels[offset+3] = 255;
        runs.fill(runs[offset/4],offset/4,width*y+x2);
      }
    }
    ctx.putImageData(image,0,0);
  }

  async function play(field, clock, scene = 'transfer') {
    const opening=scene==='open', closing=scene==='close';
    if (clock.reduced) return true;
    const canvas = document.createElement('canvas');
    canvas.width=width; canvas.height=height;
    const ctx = canvas.getContext('2d',{alpha:false});
    if (!ctx) return true;
    const image = ctx.createImageData(width,height);
    const runs = new Uint32Array(image.data.buffer);
    strips ||= prepare();
    canvas.setAttribute('aria-hidden','true');
    canvas.style.opacity='0';
    active.set(field,canvas);
    field.classList.add('mv2-curtain-playing');
    field.append(canvas);
    try {
      // The map opens mid-spectrum. Reuse the same optical passage
      // as the scoreboard without replaying the rise from the bottom.
      const from = opening ? 1469 : start;
      return await clock.animate(canvas,opening ? [
        {opacity:1},{offset:.5,opacity:1},{opacity:0}
      ] : [
        {opacity:0},{offset:2/60,opacity:1},{offset:45/60,opacity:1},{opacity:0}
      ],{
        delay:opening||closing ? 0 : (start-1428)*frame, duration:(end-from)*frame, easing:'linear', commitStyles:false,
        onFrame:ms => paint(ctx,image,runs,Math.min(end,from+ms/frame))
      });
    } finally {
      canvas.remove();
      if (active.get(field) === canvas) {
        active.delete(field);
        field.classList.remove('mv2-curtain-playing');
      }
    }
  }
  return {play};
});
