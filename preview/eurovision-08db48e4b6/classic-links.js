/* Wipes and map links between classic jury calls. One observer per shot,
   including its covered cut, so scrubbing, rate changes and pause stay atomic. */
(function (root) {
  'use strict';

  const clamp = u => Math.min(1, Math.max(0, u));
  const mix = (a, b, u) => a + (b-a)*u;
  function ease(t, start, end) {
    const u = clamp((t-start)/(end-start));
    return u*u*(3-2*u);
  }
  // Sample the 25 Hz measurements continuously. Preserve each extremum,
  // including full stops at the first and last frames of an opacity hold.
  function slope(keys, i) {
    if (!i || i+2>=keys.length) return 0;
    const a=(keys[i+1]-keys[i-1])/(keys[i]-keys[i-2]);
    const b=(keys[i+3]-keys[i+1])/(keys[i+2]-keys[i]);
    return a*b>0 ? 2*a*b/(a+b) : 0;
  }
  function track(t, keys) {
    if (t<=keys[0]) return keys[1];
    for (let i=2; i<keys.length; i+=2) {
      if (t>keys[i]) continue;
      const dt=keys[i]-keys[i-2], u=(t-keys[i-2])/dt;
      return mix(keys[i-1],keys[i+1],u*u*(3-2*u))
        +dt*u*(1-u)*((1-u)*slope(keys,i-2)-u*slope(keys,i));
    }
    return keys[keys.length-1];
  }
  function layer(parent, name, tag='div') {
    const node = document.createElement(tag);
    node.className = name;
    parent.append(node);
    return node;
  }
  function plate(host,w=1280,h=720) {
    const node = layer(host, 'classic-link-art', 'canvas');
    const density = Math.min(2, root.devicePixelRatio || 1);
    const width = host.clientWidth || 1280, height = host.clientHeight || 720;
    node.width = Math.min(2560, Math.round(width*density));
    node.height = Math.min(1600, Math.round(height*density));
    const ctx = node.getContext('2d');
    ctx.setTransform(node.width/w, 0, 0, node.height/h, 0, 0);
    return ctx;
  }
  function gradient(g, colours) {
    colours.forEach((colour, i) => g.addColorStop(i/(colours.length-1), colour));
    return g;
  }

  // Moscow, 25 fps. The folds are traced in a 508 × 286 camera frame.
  // The backs of the two curls meet at x389. Their faces roll over the
  // diagonal bands, so drawing the whole wipe as one gradient loses the turn.
  function moscow(host) {
    const ctx=plate(host,508,286);
    function start(x,y){ctx.beginPath();ctx.moveTo(x,y);}
    const curve=(...points)=>ctx.bezierCurveTo(...points);
    const line=(x,y)=>ctx.lineTo(x,y);
    function fill(x,y,u,v,colours,opacity=1){
      if(opacity<=0)return;
      ctx.globalAlpha=opacity;
      ctx.fillStyle=gradient(ctx.createLinearGradient(x,y,u,v),colours);
      ctx.fill();
    }
    return (t,atCut)=>{
      const f=t/40,k=keys=>track(f,keys),fade=(a,b)=>ease(f,a,b);
      ctx.clearRect(0,0,508,286);
      if(f<=0||f>=40)return;
      ctx.save();
      // At 3.4× a refresh can skip the opaque interval. Keep the backing
      // solid on that one refresh without retiming the curls themselves.
      if(atCut || f>18&&f<22){
        ctx.globalAlpha=atCut ? 1 : fade(18,19.5)*(1-fade(21,22));
        ctx.fillStyle=gradient(ctx.createLinearGradient(0,286,508,0),['#ec007b','#ff572b','#8129ff','#22ccff']);
        ctx.fillRect(0,0,508,286);
      }

      // Two reflections pass the crease five frames apart. The second
      // continues up and out of the frame behind the orange return.
      if(f<20){
        const x=k([0,0,1,42,3,111,5,198,7,304,9,419,10,484,12,615,16,813]);
        const y=k([0,110,2,116,3,123,5,143,7,173,9,205,10,224,13,270,17,354]);
        const top=k([0,110,1,97,3,86,5,83,9,85,17,95]),base=k([0,110,1,122,3,134,5,147,9,161,14,188]);
        const bend=k([0,0,3,1,5,13,7,22,10,31,17,42]);
        start(0,top);
        curve(x*.32,top-bend,x*.5,y-(y-top)*.7,x,y);
        curve(x*.96,y+4,x*.4,base-12+55*fade(8,13),0,base);
        fill(0,105,x,y,['#8f5bd3','#8183f7','#29c6fa'],1-fade(15,20));
        fill(10,51,78,187,['#af0a63ba','#fff3c950','#b364f73c','#25c7ff40'],fade(1,6)*(1-fade(9,14)));
        ctx.save();ctx.clip();
        start(-16,56);curve(96,81,194,187,369,147);curve(239,225,51,126,-16,75);
        fill(19,81,330,182,['#fff89120','#fff8c563','#ffe4ffda','#eff5ff14'],fade(1,5)*(1-fade(9,15)));
        start(-12,114);line(161,34);line(0,158);
        fill(0,70,112,123,['#f6edc255','#eede9f5b','#ffefef69'],fade(1,6)*(1-fade(9,11)));
        ctx.restore();
      }
      if(f>5&&f<28){
        const x=k([5,240,6,288,8,335,10,390,12,439,14,487,16,545,20,655]);
        const y=k([5,309,6,261,8,223,10,172,12,153,14,129,16,114,19,69]);
        const a=k([5,186,10,208,14,94,18,-85,24,-36,26,12,28,142]);
        const b=k([5,326,10,318,16,302,18,252,22,192,25,168,28,111]);
        const s=fade(10,20);
        start(a,b);curve(a+67,b-53,x-66-179*s,y+44*s,x,y);
        curve(x-39-82*s,y+35,a+83+105*s,b+14-30*s,a,b);
        fill(220,265,399,159,['#786df9','#73a5f6','#21c7ff'],1-fade(16,19));
        if(f>15){
          const v=k([15,147,17,116,18,62,20,6,22,0,25,11,28,-26]);
          const tip=k([16,-130,22,-63,25,-18,26,4,27,76,28,384]);
          const base=k([16,199,22,187,25,162,26,131,27,111,28,25]);
          start(tip,base);curve(mix(tip,531,.31),base-63,355,v-28,531,v-32);
          curve(375,v+26,mix(tip,531,.3),base-24,tip,base);
          fill(28,180,431,0,['#63dcff','#47a5ff','#39c7ff'],fade(16,20)*(1-fade(26,28)));
        }
      }
      if(f>8&&f<21){
        const tip=k([8,308,10,389,18,390,21,382]);
        const y=k([8,189,10,169,14,155,18,141,21,140]);
        start(64,133);curve(207,131,336,219,tip,y);
        curve(tip-2,244,350,284,277,316);line(212,312);line(255,205);
        fill(300,247,tip,155,['#8463fe','#926dff','#76eedf'],fade(9,11)*(1-fade(16,21)));
      }
      // Blue reverse face and the violet tail visible under it after the
      // fold. Its final point leaves with the gold, above the pink curl.
      if(f>10){
        const a=k([10,476,11,389,14,185,16,70,21,0,24,144,25,274,26,322,27,380,30,399,32,396,36,388,39,425,40,518]);
        const b=k([10,166,14,149,19,133,22,157,24,140,27,132,32,109,38,112,40,109]);
        const top=k([10,255,12,217,16,157,20,131,24,134,28,160,32,85,36,74,39,96]);
        const bot=k([10,235,14,301,18,335,24,310,26,277,28,195,30,137,32,133,36,158,38,160,40,165]);
        start(a,b);curve(mix(a,541,.4),b-10,Math.max(a,453),top-26+24*fade(33,38),541,top);
        line(541,bot);curve(mix(a,541,.7),bot-17,mix(a,541,.35),b+(bot-b)*.7,a,b);
        fill(414,149,483,277,['#9976f8','#4949e1','#0a8fff'],fade(10,12));
        fill(274,125,501,281,['#7200eb','#a050f4','#6023ec'],fade(14,18));
        fill(431,151,485,268,['#911aea','#bd23ec','#9412e9'],fade(18,23)*(1-fade(28,32)));
        fill(438,100,430,141,['#b012eb','#7310bb','#2335c3'],fade(30,34));
      }
      // The hot pink spear splits into two narrow trailing points.
      if(f>18&&f<33){
        const a=k([18,-132,21,-56,22,-29,23,-2,24,73,25,118,26,201,28,268,30,325,33,533]);
        const y=k([18,241,21,200,22,191,23,216,24,230,25,244,27,251,29,254,33,227]);
        const u=fade(24,30);
        start(a,y);curve(a+78,y-23,423,192,563,172);
        line(563,245-69*u);curve(485,214-34*u,a+89,y+32-52*u,a,y);
        fill(a,y,522,188,['#fa04c9','#ff0085','#b109ac'],fade(18,21));
        const x=k([18,-88,22,-200,23,-123,24,-37,25,118,26,199,27,242,28,302,29,366,30,417,31,534]);
        const ht=k([18,258,21,239,22,220,23,223,24,252,25,288,26,301,28,267,31,232]);
        start(x,ht);curve(x+139,ht-43,406+100*u,207,559,192);
        line(560,303);curve(414+122*u,301,x+147,ht+105*(1-fade(22,26)),x,ht);
        fill(220,240,482,300,['#e80062','#f300b1','#ba00a7'],fade(18,22));
        start(x,ht);curve(x+118,ht-82,444+80*u,166,535,131);curve(440+73*u,171,x+63,ht-30,x,ht);
        fill(x,y,395,195,['#d70050','#f0008e','#bc05bd'],fade(22,27));
      }
      if(f>17&&f<37){
        const x=k([17,5,22,72,25,106,28,158,30,175,31,190,32,243,34,354,36,475,37,531]);
        const y=k([17,159,22,147,25,147,28,147,30,144,31,144,32,158,34,190,36,226,37,240]);
        const z=k([17,159,23,157,27,169,29,184,34,225,37,234]);
        start(x,y);curve(mix(x,560,.24),y+2,mix(x,560,.67),z-19,560,z);line(560,z+96);
        curve(mix(x,560,.63),mix(y,z+105,.67),mix(x,560,.29),mix(y,z+105,.32),x,y);
        fill(x,y,502,y+90,['#ed4774','#cd1567','#930079'],fade(17,22));
        fill(420,163,387,244,['#c400b122','#e750b188','#880f9500'],fade(18,26));
        start(389,125);curve(391,148,466,118,557,92);line(553,162);curve(461,153,383,148,376,223);
        fill(391,136,505,121,['#e927bc','#ec109b','#b90051'],fade(23,26)*(1-fade(30,33)));
        ctx.save();ctx.clip();
        start(138,152);curve(275,159,430,270,538,241);
        curve(408,263,236,172,140,160);
        fill(153,178,514,278,['#ff9f9899','#db58c377','#f67be260'],fade(23,28));
        ctx.restore();
      }
      // One long oblique fold changes from violet to warm gold. Its upper
      // edge becomes the leading point at the top right as it straightens.
      if(f>3){
        const x=k([3,-15,4,36,5,76,7,153,9,249,11,361,13,483,16,709]);
        const y=k([3,155,4,150,6,141,8,125,10,102,13,60,17,-13]);
        const a=k([3,0,22,-39,25,-49,27,-16,28,-5,29,8,30,37,31,70,32,106,33,147,34,191,36,298,38,411,40,540]);
        const b=k([3,144,5,133,9,125,11,113,15,113,19,123,23,144,25,160,29,148,31,145,33,134,34,124,36,100,38,74,40,43]);
        const h=k([3,148,4,163,6,170,10,179,17,175,23,171,27,166,30,144]);
        const u=fade(12.5,15);
        const end=mix(x,544,u),upper=mix(y,k([13,46,16,7,19,-25,22,-32,26,-23,31,-15,34,-16,40,40]),u);
        const lower=k([13,57,15,91,18,117,22,123,25,114,28,104,33,88,36,71,40,43]);
        const w=end-a,r=fade(15,27),taper=1-fade(33,39);
        start(a,b);curve(a+w*.25,b-7-r*22,end-w*.31,upper+(b-upper)*.19,end,upper);
        line(end,mix(upper,lower,u));
        curve(end-w*.29,mix(y+(h-y)*.8,lower+(31-18*r)*taper,u),a+w*.27,mix(h+12,b+8*taper-3,r),a,mix(h,b,fade(21,27)));
        fill(0,147,433,36,['#f947dc','#bd00e5','#6300eb'],1-fade(18,24));
        fill(278,30,292,165,['#7400e022','#aa00ef73','#fd70ef32'],fade(7,13)*(1-fade(18,22)));
        fill(327,36,359,161,['#c72fe7','#f126af','#ef0098'],fade(17,24));
        fill(a,b,426,43,['#ffef26','#ef7822','#ce121f','#9800338a'],fade(18,28));
        fill(a,b,543,upper,['#ffdf2b','#c76f23','#903e1c'],fade(27,35));
        fill(299,137,485,37,['#edd1b900','#ff6a9656','#c60d3f4d'],fade(23,27)*(1-fade(30,34)));
        // A coloured edge, then the reflection from the reverse, cross
        // the band at different angles. Keep them inside the moving edge.
        ctx.save();ctx.clip();
        start(88,142);curve(248,101,254,23,512,64);curve(326,69,301,136,88,142);
        fill(122,71,508,61,['#c8055933','#7200675c','#a7009a34'],fade(10,14)*(1-fade(16,20)));
        start(148,177);curve(272,102,393,14,521,13);line(577,136);
        curve(415,63,338,82,148,177);
        fill(220,109,494,31,['#bd00003d','#ab1327d0','#fb0276a1'],fade(21,26)*(1-fade(29,34)));
        start(40,178);curve(169,85,294,164,490,46);
        curve(363,184,237,151,40,178);
        fill(18,163,461,74,['#ffc529cc','#ee652eba','#d30660b4'],fade(20,24)*(1-fade(28,33)));
        start(-24,102);curve(74,134,224,18,296,82);curve(171,112,99,194,-24,143);
        fill(10,148,235,110,['#fac628ac','#f8571379','#c2144900'],fade(14,20)*(1-fade(27,31)));
        ctx.restore();
      }
      // Lower face. After f18 the left edge lifts off the bottom. The
      // underside rolls up to a much tighter radius than the leading edge.
      if(f>6&&f<29){
        const x=k([6,-4,7,70,8,140,10,256,12,335,14,377,16,388,20,389]);
        const y=k([6,208,7,225,8,239,10,248,12,241,14,217,16,189,18,163,21,144,25,127,29,107]);
        const a=k([6,0,22,0,23,48,24,158,25,247,26,311,27,354,28,378,29,387]);
        const h=k([6,206,7,188,8,171,10,159,14,168,18,165,20,169,22,200,24,245,25,254,27,239,29,162]);
        const b=k([6,208,7,227,8,246,10,276,12,305,15,333,18,278,20,262,22,230,23,216]);
        const curl=fade(11,18),w=x-a,finish=fade(23,29);
        const edge=mix(b,h,fade(21,23));
        start(a,h);curve(a+w*.35,h+mix(0,17,curl),x-w*mix(.18,.02,curl),y+mix(-15,84,curl),x,y);
        curve(x-w*(1-curl)*.17,y+mix(13,190-127*finish,curl),a+w*.82,mix(edge+73*curl,h+28,finish),a,edge);
        fill(x-356,y-38,x,y,['#d71b2c','#f2731d','#ffde2b'],1-fade(14,19));
        fill(45,216,390,240,['#e70058','#e40055','#ee0073','#fe8b71'],fade(10,15)*(1-fade(19,25)));
        fill(a,h,391,281,['#ec50da','#e50596','#e1004e'],fade(15,19));
        fill(a,h,390,195,['#7d2fed','#bc4df0','#ef63e9'],fade(19,24)*(1-fade(26,29)));
        ctx.save();ctx.clip();
        start(-15,152);curve(122,186,248,204,385,197);
        curve(192,248,206,309,408,281);line(393,325);line(423,132);
        fill(94,177,365,259,['#ff003944','#d7003d92','#ff775700'],fade(10,14)*(1-fade(19,23)));
        start(-32,253);curve(94,201,171,228,307,253);curve(461,283,498,215,561,208);
        curve(450,125,178,111,-32,127);
        fill(0,157,433,281,['#eb60a466','#ff9bc025','#ff8ad21c'],fade(8,13)*(1-fade(20,25)));
        start(-10,182);curve(248,162,369,251,457,131);curve(356,182,297,183,205,292);
        fill(72,172,385,224,['#e7006333','#f60055b0','#d0006edb'],fade(10,15)*(1-fade(19,23)));
        start(-16,170);curve(125,186,201,218,306,224);curve(212,240,241,288,211,277);
        curve(141,246,77,206,-13,240);
        fill(0,200,305,268,['#ed63ebd2','#ff67f496','#fe98f755'],fade(15,20)*(1-fade(21,24)));
        ctx.restore();
      }

      // Upper face. The tip changes direction on f15, then the red
      // underside rolls up to gold before the last violet hook retracts.
      if(f>11&&f<35){
        const x=k([11,-4,12,71,13,140,14,201,16,300,18,360,19,377,20,385,22,389]);
        const y=k([11,73,12,60,13,47,15,38,16,39,17,46,18,56,19,69,20,83,21,98,22,115,24,132,30,107,34,105]);
        const a=k([11,0,27,0,28,48,29,158,30,249,31,312,32,354,33,378,34,386]);
        const z=k([11,78,12,92,13,123,14,141,15,153,16,156,19,160,22,139,24,119,26,102,27,86,28,62,30,34,31,36,32,49,34,89]);
        const edge=k([11,78,12,59,13,41,15,9,16,-4,18,-34,20,-38,22,0,24,14,26,30,27,58]);
        const crest=k([11,78,12,57,13,37,15,4,16,-19,18,-44,20,-55,23,-48,26,-25,28,-19,29,-7,30,11,32,44,34,101]);
        const turn=fade(16,23),w=x-a,open=fade(20,28);
        start(a,z);line(a,mix(edge,z,fade(26,27)));
        curve(a+w*.41,crest,x-w*mix(.17,.018,turn),mix(y,crest,.83),x,y);
        curve(x-w*mix(.14,.03,turn),y+mix(4,-58,turn)*(1-fade(28,34)),a+w*.53,z+mix(-12,-17,open),a,z);
        fill(0,114,x,18,['#e88825','#f0ae35','#f1cf26']);
        fill(174,-12,187,121,['#ff801e63','#f64a1aca','#ee002cd1'],fade(15,20));
        fill(0,40,388,86,['#df47d2','#ea67da','#e73f77','#df0044'],fade(19,25));
        fill(a,z,x,y,['#5500e9','#972ced','#d962f1','#ee3d99'],fade(24,29));
        ctx.save();ctx.clip();
        const tip=k([16,-353,19,-142,20,-36,21,47,22,158,23,235,24,317,25,354,26,381,27,407]);
        const rise=k([15,135,19,74,20,52,21,61,22,41,24,24,26,85]);
        start(tip,rise);curve(tip+37,rise-26,349,-35,396,64);
        line(429,142);curve(318,60,272,rise+23,tip,rise);
        fill(274,21,345,122,['#cf203b69','#d0003bde','#fc2760'],fade(17,20)*(1-fade(24,27)));
        start(-58,164);curve(141,94,224,103,426,7);
        line(403,105);curve(242,142,127,46,-58,98);
        fill(188,95,301,130,['#c4205222','#e5003ecf','#f40054'],fade(13,20)*(1-fade(21,25)));
        start(-11,83);curve(123,26,147,87,202,79);curve(182,127,23,90,-13,151);
        fill(11,82,184,69,['#eb516465','#ee426288','#e6553000'],fade(12,15)*(1-fade(17,20)));
        start(-13,63);curve(168,-17,264,-50,373,52);curve(304,38,103,68,-13,128);
        fill(193,21,361,33,['#f873231a','#ffcc5f3a','#febb6794'],fade(15,19)*(1-fade(20,23)));
        start(0,94);line(375,14);curve(293,41,42,156,0,142);
        fill(38,78,389,50,['#b461f458','#ca76ef8e','#dd306055'],fade(20,24)*(1-fade(26,29)));
        ctx.restore();
      }

      // The tip pointing right folds over itself at f24. Keep a thin
      // vertical return attached to the lower blade through its last turn.
      if(f>17){
        const x=k([17,389,32,389,35,386,37,412,39,455,40,520]);
        const y=k([17,165,22,129,26,102,29,98,32,99,34,88,36,126,40,153]);
        const right=k([17,389,19,407,20,423,21,441,22,463,23,487,24,516,25,563]);
        const z=k([17,150,19,148,21,135,23,129,25,118,27,155,31,172,36,161,40,162]);
        const fold=fade(22,30),w=right-x,thin=1-fade(35,40);
        const bot=mix(z,k([22,143,25,165,28,167,31,180,34,184,36,181,40,156]),fade(23,26));
        start(x,y);curve(x+w*.03,y+mix(-12,35,fold)*thin,right-w*.27,z-13-9*fade(32,37),right,z-30*fold);
        line(right,bot);curve(right-w*.46,bot+mix(10,7,fold),x-6,y+mix(66,84,fold)*thin,x,y);
        fill(x,131,right,147,['#d60832','#ff6829','#ffed58'],fade(17,19));
        fill(x,100,517,112,['#f387fa','#fa45d4','#f802a7'],fade(27,35));
        if(f>21 && f<32){
          start(389,y-9);curve(393,y+15,right-14,z-7,489,157);
          curve(459,163,418,181,389,y+16);
          fill(389,116,458,155,['#fc82d6','#ffb765','#ffcd3622'],fade(23,26)*(1-fade(28,32)));
        }
      }
      // A soft S-shaped light travels across the fabric, including the
      // two return faces. The masks must not brighten the live footage.
      ctx.globalCompositeOperation='source-atop';
      const u=fade(12,34),z=100+16*fade(6,12)-10*fade(12,21);
      const fl=fade(10,16)*(1-fade(22,26));
      start(96,130);curve(204,198,363,215,534,139);curve(461,168,242,123,96,130);
      fill(232,115,353,180,['#ca00f210','#8b25fe83','#7905ff93'],fade(12,17)*(1-fade(20,24)));
      if(fl>0){
        start(93,176);curve(267,117,364,121,556,221);
        curve(418,186,311,280,93,176);
        fill(200,127,344,198,['#dd3dee2a','#d15dfb4f','#b615f546','#ee32cb2c'],fl);
        start(0,174);curve(169,161,215,133,398,130);
        curve(221,188,82,179,0,174);
        fill(0,155,402,149,['#ff420acd','#f92c68a6','#e429db78','#c629fb77'],fl);
      }
      const light=fade(3,8)*(1-fade(24,33));
      for(const width of [29,20,12,6]){
        const end=54-4*u,peak=283-74*u;
        start(-8,z-width*.2);curve(154,z-75-width*.22,224,peak-width*.74,538,end-width*.13);
        curve(224,peak+width*.75,154,z-75+width*.87,-8,z+width*.4);
        fill(0,z,530,89,['#ffe98e82','#ffddffa6','#fff1ffb6','#ffc3feb0','#f691ff98'],light*.18);
      }
      start(-18,147-15*u);curve(124,112,263,201-58*u,411,119-23*u);
      curve(194,218-75*u,104,148,-18,183-15*u);
      fill(0,175,390,86,['#ff8d6c6b','#ffe0ef91','#ffb6fa67','#d244f82c'],light*.38);
      start(-17,166);curve(156,161,148,99,366,116);curve(176,101,105,196,-2,179);
      fill(0,170,354,112,['#ffcd12b6','#ffe8e570','#ffb6f800'],light*.63);
      start(147,145);curve(301,169,293,72,390,112);curve(480,168,436,111,539,114);
      curve(461,164,382,111,311,141);curve(224,180,169,158,147,145);
      fill(214,94,504,113,['#9700a700','#df18ff52','#ff85e991','#a802f60d'],fade(9,17)*(1-fade(24,28)));
      start(113,194);curve(206,83,413,283,521,143);curve(433,262,273,169,113,194);
      fill(122,170,516,195,['#fb3ed73a','#ff67fa4a','#f102a709'],fade(10,17)*(1-fade(28,34)));
      ctx.restore();
    };
  }

  // Bound each moving layer to its own lamp. A glint can otherwise
  // allocate a stage-sized compositing surface even when nearly invisible.
  function lens(host, name, width=1, height=width) {
    const {style} = layer(host,'lens '+name);
    if (width!==1 || height!==1) Object.assign(style,{
      width:(width*100)+'%',height:(height*100)+'%',
      left:((1-width)*50)+'%',top:((1-height)*50)+'%'
    });
    return (opacity,x=.5,y=.5,scale=1) => {
      style.opacity=clamp(opacity);
      style.transform='translate3d('+((x-.5)*100/width)+'%,'+((y-.5)*100/height)+'%,0) scale('+scale+')';
    };
  }
  // Track centres in frame coordinates, diameters against the longer edge.
  // A scrolled phone has a much taller gate than the 16:9 studio.
  function roundLens(optics,theme){
    return (name,width)=>{
      const {style}=layer(optics,'lens '+theme+'-orb '+theme+'-'+name);
      style.width=style.height=width+'cqmax';
      return (opacity,x,y,scale=1)=>{
        style.opacity=clamp(opacity);
        style.transform='translate3d('+(100*x)+'cqw,'+(100*y)+'cqh,0) scale('+scale+')';
      };
    };
  }
  function oslo(host) {
    const optics=layer(host,'oslo-optics'),disc=roundLens(optics,'oslo');
    const shade=lens(optics,'oslo-shade'), field=lens(optics,'oslo-field');
    const fringe=disc('fringe',126), lamp=disc('bloom',92), reflection=disc('ghost',42);
    const iris=disc('iris',52), bounce=disc('bounce',9), glint=disc('glint',18);
    // Bosnia & Herzegovina to Albania, 25 Hz. The field covers frames
    // 5–13. The outer reflection and the iris meet on frame 10.
    const path=[0,.983,40,.934,120,.838,160,.792,200,.755,320,.602,400,.496,520,.335,560,.299,680,.153,800,.007];
    const size=[0,.16,40,.31,80,.49,120,.73,160,1.22,200,2.72,320,1.72,400,1.56,
      520,2.22,560,1.18,600,.86,640,.67,680,.54,760,.33,800,.25];
    const flare=[0,0,40,0,80,.045,120,.22,160,.38,200,1,520,1,560,.42,600,.34,640,.23,680,.19,800,0];
    const radius=[0,.15,80,.24,120,.48,160,.88,200,1.02,400,1.24,520,1.12,560,.9,600,.57,640,.44,680,.3,800,.11];
    const amber=[0,0,40,.035,80,.29,120,.51,160,.71,200,.8,520,.8,560,.55,600,.51,640,.31,680,.02,720,0];
    const cover=[0,0,80,0,120,.074,160,.36,200,1,520,1,560,.51,600,.15,640,0];
    const tint=[0,0,80,0,120,.11,160,.27,200,1,520,1,560,.32,600,.15,640,.07,680,0];
    const ghost=[0,0,80,.01,120,.13,160,.26,200,.60,300,.50,400,.18,520,.64,560,.43,600,.18,680,0];
    const pin=[0,0,120,.04,160,.45,200,.53,280,.48,320,0,480,.24,520,.64,560,.66,600,.31,640,0];
    return (t,atCut) => {
      const x=track(t,path), y=1-x, dx=x-.5;
      const full=ease(t,160,200)*(1-ease(t,520,560)), offset=(.96-.306*full)*dx;
      shade(track(t,amber));
      field(atCut?1:track(t,cover));
      fringe(track(t,tint),x,y);
      lamp(track(t,flare),.5+offset,.5-offset,track(t,radius));
      reflection(track(t,ghost),.5-.851*dx,.5+.851*dx);
      iris(full*(1-5*dx*dx),.5,.5);
      bounce(track(t,pin),.5+1.72*dx,.5-1.72*dx);
      glint(ease(t,0,26)*(1-ease(t,760,800)),x,y,track(t,size));
    };
  }
  function stockholm(host) {
    // Screen the assembled light plate once so the studio whites stay white.
    host.style.mixBlendMode='screen';
    const optics=layer(host,'stockholm-optics'),orb=roundLens(optics,'stockholm');
    const air=lens(optics,'stockholm-air'), shaft=lens(optics,'stockholm-shaft');
    const scatter=lens(optics,'stockholm-scatter');
    const bloom=orb('bloom',97), pearl=lens(optics,'stockholm-white'), tailLight=lens(optics,'stockholm-tail');
    const disc=orb('disc',26), reflection=orb('reflection',26), bead=orb('disc',9);
    const dust=plate(optics);
    // Keep the dust circular too. Only the centres follow the shorter axis.
    const aspect=(optics.clientWidth||1280)/(optics.clientHeight||720);
    const rx=Math.max(1,1/aspect),ry=Math.max(1,aspect)*720/1280;
    // Two pre-painted lenses. The larger, out-of-focus lights have an
    // almost flat centre. The smaller pin lights have an intense core.
    function light(stops) {
      const sprite=document.createElement('canvas');
      sprite.width=sprite.height=64;
      const brush=sprite.getContext('2d');
      if(brush.createRadialGradient){
        brush.fillStyle=gradient(brush.createRadialGradient(32,32,0,32,32,32),stops);
        brush.fillRect(0,0,64,64);
      }
      return sprite;
    }
    const pin=light(['#fff','#ffefffed','#f4e4ff80','#efc2ff20','#a2e0ff00']);
    const blur=light(['#ffe9ffbd','#d7ecffc0','#f4dcffad','#edb5ff87','#c9daff00']);
    const flecks=Array.from({length:150},(_,i)=>{
      const near=i%6===0;
      return {
        x:(i*743)%1357-32, y:(i*i*59+i*107)%803-40,
        r:near ? 10+i*7%37 : 2+i*13%6, speed:(near ? .68 : .18)+(i*23%57)/100,
        sprite:near?blur:pin, opacity:near ? .56 : .88, phase:i*1.416
      };
    });
    return (time,atCut) => {
      // A skipped refresh must still exchange the feed inside the flash.
      const t=atCut?Math.min(time,360):time;
      // The first pearl exits at lower left. A second one on the right
      // precedes the main bloom by a frame. At the 320 ms cut the new
      // hosts are visible through blue at left, then the flash expands.
      const k=keys=>track(t,keys);
      air(k([0,0,120,.06,200,.24,240,.52,280,.8,320,.87,400,.38,480,.32,520,.04,600,.13,800,.27,920,.18,1050,0]));
      shaft(k([0,0,120,0,200,.43,280,.68,320,.84,360,.015,480,.69,560,.66,760,.38,1000,0]));
      scatter(k([80,0,160,.32,240,1,280,.86,320,0,440,0,480,.77,520,.54,600,.48,760,0]));
      bloom(k([0,0,212,0,240,.54,280,1,320,.959,360,.11,400,0]),
        k([200,.59,240,.625,280,.676,320,.718,400,.74]),
        k([200,1.28,240,1.033,280,1.14,320,.623,360,.38,400,.22]),
        k([200,.19,240,.29,280,.705,320,1.09,360,1.27,400,1.45]));
      pearl(k([0,0,306,0,320,.012,360,.764,400,.604,440,.392,480,.218,520,0]));
      tailLight(k([0,0,400,0,440,.08,480,.77,520,0]));
      disc(k([0,0,60,.17,80,.64,120,.92,160,0,360,0,400,.2,440,.35,480,.67,520,.95,560,0]),
        k([0,.5,80,.4,120,.307,160,.225,360,.5,400,.463,440,.437,480,.411,520,.33,560,.204]),
        k([0,.36,80,.726,120,.889,160,1.232,360,.54,400,.614,440,.64,480,.699,520,.862,560,1.293]),
        k([0,.19,80,.62,120,1.14,160,1.34,360,.31,400,.38,440,.54,480,.71,520,1.08,560,1.58]));
      reflection(k([0,0,168,0,240,.18,280,.8,320,0]),
        k([160,.76,240,.838,280,.905,320,1.12]),.27,k([160,.21,240,.36,280,1.08,320,1.32]));
      // The two internal reflections pass under, then above, the departing disc.
      bead(k([400,0,440,.91,480,0,520,.6,560,0]),k([440,.465,520,.415]),
        k([440,.766,520,.538]),k([400,.54,440,.95,520,1.11,560,1.5]));

      dust.clearRect(0,0,1280,720);
      const alpha=ease(t,0,216)*(1-ease(t,625,1050));
      if(!alpha)return;
      // Parallax from a fixed vanishing point. Evaluate from absolute
      // time so pause, pace changes and missed frames cannot move the dust.
      const age=t/1000;
      for(const f of flecks) {
        const z=1+(age-.28)*f.speed, size=f.r*z;
        const x=648+(f.x-648)*z, y=233+(f.y-233)*z;
        dust.globalAlpha=alpha*f.opacity*(.58+.42*Math.sin(f.phase+age*7));
        dust.drawImage(f.sprite,x-size*rx,y-size*ry,size*2*rx,size*2*ry);
      }
    };
  }

  // A quarter-degree, equirectangular index map of the Natural Earth 1:10m
  // map subunits. Pixel value 0 is sea; 1..250 are sorted geography keys.
  // Load off the ballot clock. Neither the image nor its decoder owns a cue.
  let land,loading=false;
  function prepareVienna(){
    if(loading||typeof root.Image!=='function')return;
    loading=true;
    const img = new root.Image();
    img.onload = () => {
      const scratch=document.createElement('canvas');
      scratch.width=img.naturalWidth; scratch.height=img.naturalHeight;
      const ctx=scratch.getContext('2d');
      if (!ctx?.getImageData) return;
      ctx.drawImage(img,0,0);
      // Some browsers give individual file:// images an opaque origin.
      // The untextured globe can still carry the route in that case.
      let pixels;
      try { pixels=ctx.getImageData(0,0,scratch.width,scratch.height).data; }
      catch (error) { if(error.name==='SecurityError')return;throw error; }
      land=new Uint8Array(pixels.length/4);
      for (let i=0;i<land.length;i++) land[i]=pixels[i*4];
      const landing=document.getElementById('viennaLanding');
      if(landing.querySelector('.vienna-studio')) drawStudio(landing);
      else if(root.requestIdleCallback)root.requestIdleCallback(()=>root.ESCViennaGlobe.prepare(land));
    };
    img.src='backgrounds/vienna-2015-land.png';
  }

  // The original studio loop contains a fixed two-window surround. Where
  // those windows don't fit, use the globe camera without a name or route.
  // Draw once, then let the glass reflections drift on the compositor.
  function drawStudio(landing){
    landing.replaceChildren();
    const picture=layer(landing,'vienna-map vienna-studio'),ctx=plate(picture);
    if(!ctx.createRadialGradient)return;
    const canvas=picture.children[0];
    ctx.setTransform(canvas.width/953,0,0,canvas.height/536,0,0);
    root.ESCViennaGlobe.studio({picture,ctx,land,layer});
  }
  function syncViennaStudio(landing,needed){
    if(needed&&!landing.children.length){
      prepareVienna();
      drawStudio(landing);
    }else if(!needed&&landing.querySelector('.vienna-studio'))landing.replaceChildren();
  }

  function vienna(host,{voter,mobile}){
    prepareVienna();
    host.classList.add('vienna-flight');
    const picture=layer(host,'vienna-map'),ctx=plate(picture);
    const canvas=picture.children[0];
    ctx.setTransform(canvas.width/953,0,0,canvas.height/536,0,0);
    return root.ESCViennaGlobe.create({voter,mobile,host,picture,ctx,land:()=>land,layer});
  }

  const shots=Object.freeze({
    '2009': {render:moscow,cut:800,duration:1600},
    '2010': {render:oslo,cut:360,duration:800},
    '2015': {render:vienna,cut:6320,duration:7760,mobileDuration:6720},
    '2016': {render:stockholm,cut:320,duration:1050}
  });
  const has=theme=>Object.hasOwn(shots,theme);
  async function play(options) {
    const {theme,stage,clock,handoff}=options;
    if (!has(theme)||clock.reduced) return handoff()!==false;
    const {render,cut,mobileDuration}=shots[theme];
    const duration=options.mobile&&mobileDuration||shots[theme].duration;
    const host=layer(stage,'jury-link classic-jury-link');
    host.setAttribute('aria-hidden','true');
    try {
      const paint=render(host,options);
      let switched=false, valid=true;
      const completed=await clock.animate(host,[],{duration,commitStyles:false,onFrame(t) {
        const atCut=!switched && t>=cut;
        paint(t,atCut);
        if (atCut) {
          switched=true;
          valid=handoff()!==false;
        }
      }});
      // Keep the voting country's horizon behind the studio. Move the
      // existing canvas only on success, never on reset or a cancelled cut.
      if(theme==='2015'&&!options.mobile&&completed&&valid&&host.isConnected&&document.documentElement.dataset.theme==='2015'){
        const landing=document.getElementById('viennaLanding');
        host.querySelectorAll('.vienna-label').forEach(label=>label.remove());
        landing.replaceChildren(host.querySelector('.vienna-map'));
        document.getElementById('viennaBackground').pause?.();
      }
      return completed&&valid;
    } finally {
      host.remove();
    }
  }
  root.ESCClassicLinks=Object.freeze({has,play,prepareVienna,syncViennaStudio});
})(typeof window==='undefined'?globalThis:window);
