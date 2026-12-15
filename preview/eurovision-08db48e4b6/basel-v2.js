// Erwin Rietveld, Basel. All cues below use the source's 30000/1001 fps clock.
// The view owns temporary faces only. Live totals and ranks stay in app.js.
window.ESCBaselV2=(()=>{
  'use strict';
  const $=id=>document.getElementById(id),frame=1001/30;
  const motion=window.ESCBaselV2Motion,art=window.ESCBaselV2Art;
  const visible=()=>document.documentElement.dataset.theme==='2025-v2';
  const together=async cues=>(await Promise.all(cues)).every(Boolean);
  function cue(clock,node,delay,length,frames,easing='linear'){
    const {offset,easing:segment,...initial}=frames[0];
    Object.assign(node.style,initial);
    return clock.animate(node,frames,{delay:delay*frame,duration:length*frame,easing,commitStyles:false});
  }
  // Keep the same fit when a badge enters or retires. Measure only
  // once per name after Inter loads, allowing space for a public award.
  const fits=new Map();
  let ruler;
  const sans='900 100px BaselSans';
  function labelFit(name,row){
    const text=name.toUpperCase();
    let fit=fits.get(name);
    if(!fit){
      const loaded=!!document.fonts?.check(sans);
      if(!ruler)ruler=document.createElement('canvas').getContext?.('2d');
      if(ruler)ruler.font=sans;
      const measure=s=>(loaded&&ruler?.measureText?ruler.measureText(s).width/100:s.length*.73)+.014*s.length;
      const width=measure(text);
      // Very long territories would shrink below a third of their
      // natural width. Balance them on two lines, keeping the 60px bar.
      let line=width;
      if(width>13)for(let i=1;i<text.length;i++)if(text[i]===' ')
        line=Math.min(line,Math.max(measure(text.slice(0,i)),measure(text.slice(i+1))));
      const wrap=line<width;
      // Inter's small optical cut can be 6% wider than the 100px
      // measuring font. Allow for that shift beside the 76px award.
      fit={wrap,scale:Math.min(1,wrap?11.7/line:8.6/width)};
      if(loaded)fits.set(name,fit);
    }
    if(row&&row.dataset.bv2Wrap!==String(fit.wrap))row.dataset.bv2Wrap=String(fit.wrap);
    return fit.scale;
  }
  function fitText(text,font,maxSize,width){
    if(!ruler)ruler=document.createElement('canvas').getContext?.('2d');
    let em=text.length*.65;
    if(ruler?.measureText&&document.fonts?.check(font)){
      ruler.font=font;
      em=ruler.measureText(text).width/100;
    }
    return Math.min(maxSize,width/em);
  }
  let revision=0;
  function resetSide(){
    for(const id of ['Jury','Studio','Live','Location','Count','Twelve']){
      const style=$('bv2'+id).style;
      style.clipPath=style.opacity=style.transform=style.visibility=style.backgroundColor='';
    }
  }
  function clear(stage){
    revision++;
    resetSide();
    if(!stage.dataset.bv2View)return;
    if(['compact','intro'].includes(stage.dataset.bv2View)){
      $('scoreboard').inert=false;$('scoreboard').setAttribute('aria-hidden','false');
    }
    stage.dataset.bv2View='overview';
    stage.dataset.bv2Win=stage.dataset.bv2Solo=stage.dataset.bv2Reaction='false';
    $('bv2List').replaceChildren();
    for(const id of ['Title','Heading','Arena','Reaction','Recipient','Caption','Winner']){
      const style=$('bv2'+id).style;
      style.clipPath=style.opacity=style.transform=style.visibility='';
    }
  }
  function delegation(voter,city,combined,index,total,flag){
    const label=combined?'Votes':'Jury votes';
    $('bv2Country').textContent=voter.name;
    $('bv2Country').dataset.descenders=String(/[gjpqy]/.test(voter.name));
    $('bv2Country').style.fontSize=fitText(voter.name,'italic 100px "Times New Roman"',16,82)+'cqw';
    $('bv2From').textContent=label+' from '+city;
    $('bv2Heading').textContent=label+' '+voter.name;
    $('bv2Name').textContent=voter.name;
    $('bv2Location').textContent='Live from '+city;
    $('bv2Count').textContent=(combined?'Country ':'Jury ')+(index+1)+' of '+total;
    for(const [id,maxSize,width] of [['From',2.6,80],['Heading',2.08333,94],['Location',1.51,20]]){
      const el=$('bv2'+id);
      el.style.fontSize=fitText(el.textContent.toUpperCase(),sans,maxSize,width)+'cqw';
    }
    $('bv2Name').style.setProperty('--bv2-name-size',fitText(voter.name,'italic bold 100px "Times New Roman"',2.5,34)+'cqw');
    $('bv2Jury').style.setProperty('--bv2-flag','url("flags/'+voter.id+'.svg")');
    flag(voter.id,$('bv2Flag'));
  }
  // A single solid heart meets the segmented mask across the bars.
  async function seed(stage,clock,start,end,behind=false){
    const heart=document.createElement('i');
    heart.className='bv2-seed';heart.setAttribute('aria-hidden','true');
    if(behind)heart.style.zIndex='1';
    if(end-start>12)heart.classList.add('bv2-large');
    stage.append(heart);
    try{
      return await cue(clock,heart,start,end-start,[{transform:'scale(0)'},{transform:'scale(1)'}],'ease-in');
    }finally{heart.remove();}
  }
  async function compact(stage,clock,awards,clone,reduced){
    const list=$('bv2List'),heading=$('bv2Heading');
    $('scoreboard').inert=true;$('scoreboard').setAttribute('aria-hidden','true');
    stage.dataset.bv2View=reduced?'compact':'intro';
    const cues=[];
    // The seed and all nine bars share the start of the country cue.
    // Schedule even the late masks now so a timer or a delayed refresh
    // can't insert an empty frame between the two halves of the heart.
    const batch=clock.entranceBatch(132*frame);
    const listClock={animate:(node,keys,timing)=>batch.animate(node,keys,{
      ...timing,delay:timing.delay+162*frame
    })};
    if(!reduced){
      cues.push(art.transition(stage,clock),seed(stage,clock,170,180),
        cue(clock,$('bv2Title'),0,172,[
          {transform:'scale(1.025)',opacity:1},{transform:'scale(1)',offset:35/172},
          {transform:'scale(.947)',offset:171/172,opacity:1},{transform:'scale(.947)',opacity:0}]));
      cues.push(art.aperture(heading,batch,192,14));
    }
    awards.forEach(([id,p],i)=>{
      const row=clone(id,p);
      row.style.left=i<5?'0':'52.06896552%';row.style.top=i%5*80/380*100+'%';
      list.append(row);
      if(!reduced)cues.push(motion.enter(row,listClock,'compact',i,5));
    });
    if(!await together(cues))return false;
    if(visible()&&stage.dataset.bv2View==='intro')stage.dataset.bv2View='compact';
    return true;
  }
  // Positions tracked from the nine blue plate centres. The ten is
  // nearly at its final height before the one starts its fast climb.
  // Use the same relative motion for different ranks and country lists.
  const at=[0,8,16,24,28,31,33,35,37,39,41,45,50,56,60,65];
  const xTravel=[806,806,806,804,794,772,736,676,629,600,581,556,537,526,523,521];
  const xCross=[1409,1398,1372,1315,1256,1175,1083,941,796,698,638,574,539,527,523,522];
  const yTravel={
    10:[377,369,353,316,278,225,190,169,157,149,145,141,139,139,139,139],
    8: [457,450,433,399,364,317,276,247,230,219,213,207,206,206,206,206],
    7: [539,535,527,511,495,474,453,434,422,415,411,407,406,406,406,406],
    6: [619,615,607,591,576,557,537,513,497,486,481,475,473,473,473,473],
    5: [700,702,707,719,729,740,752,769,784,792,800,805,808,808,808,808],
    4: [381,392,417,468,513,567,619,695,787,852,889,926,941,942,942,942],
    3: [459,453,440,410,391,365,339,303,253,206,178,151,140,139,139,139],
    2: [540,537,529,522,501,486,473,455,427,395,371,349,340,339,339,339],
    1: [620,619,616,611,606,601,596,590,581,568,557,545,541,540,540,540]
  };
  // Interpolate the measured anchors once. Match velocity on either
  // side of each knot, flattening at a rest instead of overshooting it.
  function curve(samples){
    const slopes=at.slice(1).map((f,i)=>(samples[i+1]-samples[i])/(f-at[i]));
    const velocity=at.map((_,i)=>{
      const a=slopes[i-1],b=slopes[i];
      return a*b>0?2*a*b/(a+b):0;
    });
    return Array.from({length:at.at(-1)+1},(_,f)=>{
      const i=Math.max(0,at.findIndex(t=>t>=f)-1),span=at[i+1]-at[i],t=(f-at[i])/span;
      const value=samples[i]+(samples[i+1]-samples[i])*t*t*(3-2*t)
        +span*t*(1-t)*((1-t)*velocity[i]-t*velocity[i+1]);
      return (value-samples.at(-1))/(samples[0]-samples.at(-1));
    });
  }
  const tracks={straight:curve(xTravel),cross:curve(xCross)};
  for(const [points,path] of Object.entries(yTravel))tracks[points]=curve(path);
  // In the film only Malta changes columns. A first ballot can send
  // all four right-hand bars to the left. Moving those four along
  // separate y curves folds them over one another and into the five.
  // For a group crossing, open up their destination slots first, then
  // converge horizontally, preserving the 65-frame finish.
  function retime(path,start,end){
    const last=path.length-1;
    return path.map((_,i)=>{
      const t=Math.max(0,Math.min(last,(i-start)*last/(end-start)));
      const k=Math.floor(t);
      return path[k]+(path[Math.ceil(t)]-path[k])*(t-k);
    });
  }
  // Keep the ten below the jury heading through its last open frame
  // (f1626). Leave a full bar of horizontal space until the four
  // clears the five, even with all nine headed to the first column.
  const splitY=retime(tracks[10],10,52),mergeX=retime(tracks.cross,26,65),earlyX=retime(tracks.cross,20,61);
  // Later juries can reverse the order within a bank. Identical x tracks
  // then hide a whole country behind another, sometimes for several frames.
  // Offer earlier departures first, then a short outward arc if necessary.
  // The offsets and their velocities vanish at both ends of the transfer.
  function ramp(t){
    t=Math.max(0,Math.min(1,t));
    return t*t*(3-2*t);
  }
  const depart=tracks.straight.map((_,i)=>ramp(i/21));
  const arc=depart.map((t,i)=>t*ramp((52-i)/21));
  const pass=depart.map((_,i)=>ramp((i-32)/13)*ramp((65-i)/15));
  function transferPaths(moves){
    const group=moves.filter(m=>m.cross).length>1;
    // If two rows start in one bank and finish side by side, open the
    // horizontal split earlier. Both would otherwise reach the same line
    // before the second bank has cleared the first one.
    const paired=group&&moves.some(a=>a.cross&&moves.some(b=>!b.cross&&
      b.start.column===a.start.column&&Math.abs(b.end.top-a.end.top)<a.end.height*.5));
    const merge=paired?earlyX:mergeX;
    const paths=moves.map(move=>{
      const {start,end,points,cross}=move;
      const horizontal=group||!cross?tracks.straight:tracks.cross;
      const vertical=group?splitY:tracks[points];
      const sign=start.column?1:-1;
      const drift=group&&cross?sign*604/556*end.width:0;
      // Bars exchanging sides can finish in the same vertical slot.
      // Pass a third of a bar above and below it at the column crossing.
      const swap=cross&&moves.some(m=>m.cross&&m.start.column!==start.column);
      const y=vertical.map((t,i)=>end.top+(start.top-end.top)*t+(swap?sign*end.height/3*pass[i]:0));
      const x=horizontal.map((t,i)=>end.left+(start.left-end.left-drift)*t+drift*merge[i]);
      // Start with small offsets before trying the outer lanes. On the
      // 1920-wide master, even the widest keep a 48px edge allowance.
      const options=[x,...[-80,80,-154,154,-220,220,-288,288,-316,334].map(dx=>x.map((v,i)=>
        v+dx*end.width/556*(dx<0?horizontal[i]*depart[i]:arc[i])))];
      return {move,x,y,options};
    });
    // In the Swiss ballot, the compact list is already in rank order
    // and Malta alone changes sides. Keep its measured pass over Austria.
    if(!group&&moves.every((m,i)=>i===0||m.points<moves[i-1].points))return paths;
    // Build a list of close passes once. Testing just the two ends of a
    // video frame misses the point where two names actually share a line.
    const limit=.64;
    for(const path of paths)path.passes=[];
    for(let a=0;a<paths.length;a++)for(let b=0;b<a;b++){
      const p=paths[a],q=paths[b],height=p.move.end.height;
      const samples=[];
      for(let i=0;i<p.y.length-1;i++){
        const dy=p.y[i]-q.y[i],next=p.y[i+1]-q.y[i+1];
        const h=1-Math.abs(dy)/height;
        if(h>limit)samples.push({i,h,t:0});
        if(dy*next<0)samples.push({i,h:1,t:dy/(dy-next)});
      }
      if(samples.length){
        p.passes.push({other:q,samples});
        q.passes.push({other:p,samples});
      }
    }
    // Prefer the original path, then the smallest change that keeps the
    // flag or cap visible. No collision maths or layout reads at playback.
    for(let round=0;round<4;round++){
      let changed=false;
      for(const p of paths){
        if(!p.passes.length)continue;
        const {width}=p.move.end;
        let best=Infinity,next=p.x;
        for(let k=0;k<p.options.length&&best>0;k++){
          const candidate=p.options[k];
          let cost=k*.00025;
          for(const {other,samples} of p.passes){
            const x=other.x;
            for(const {i,h,t} of samples){
              const dx=(candidate[i]-x[i])*(1-t)+(candidate[i+1]-x[i+1])*t;
              const excess=h*(1-Math.abs(dx)/width)-limit;
              if(excess>0)cost+=excess*excess;
            }
            if(cost>=best)break;
          }
          if(cost<best){best=cost;next=candidate;}
        }
        if(p.x!==next){p.x=next;changed=true;}
      }
      if(!changed)break;
    }
    return paths;
  }
  function transfer(clock,base,{move,x,y}){
    const {row,end,points,cross}=move;
    // Keep the offsets relative to each bar. A window resize during
    // the move must not pull the measured path off the new grid.
    const keys=x.map((left,i)=>{
      const tx=100*(left-end.left)/(end.width||1),ty=100*(y[i]-end.top)/(end.height||1);
      return {transform:base+' translate3d('+tx+'%,'+ty+'%,0)'};
    });
    row.style.transform=keys[0].transform;
    // The travelling flag and name pass in front at f1627–1638.
    row.style.zIndex=String((cross?18:6)+points);
    return clock.animate(row,keys,{duration:at.at(-1)*frame,easing:'linear',commitStyles:false});
  }
  // A hollow lavender heart moves ahead of the dark matte. The live
  // window opens through both, thirteen frames later for the hosts.
  async function windowIn(node,clock,delay){
    const lower=node.id==='bv2Studio',height=lower?286:562;
    const ring=document.createElement('i'),ink=document.createElement('i'),matte=document.createElement('i');
    for(const layer of [ring,matte]){
      layer.className='bv2-outline';layer.setAttribute('aria-hidden','true');
      if(lower)layer.classList.add('bv2-lower');
      $('bv2Side').append(layer);
    }
    ring.append(ink);
    const opening=(samples,hole=false)=>samples.map(([f,size])=>({
      offset:f/samples.at(-1)[0],clipPath:motion.mask(size,430,height,215,height/2,hole)
    }));
    const edge=[[0,0],[2,62],[5,155],[7,286],[9,456],[12,805],[15,1550]];
    try{
      return await together([
        cue(clock,ring,delay,15,opening(edge)),
        cue(clock,ink,delay,15,opening(edge.map(([f,w])=>[f,w*.79]),true)),
        cue(clock,matte,delay+5,12,opening([[0,0],[2,61],[5,228],[8,438],[10,781],[12,1450]])),
        cue(clock,node,delay+6,20,opening([[0,0],[2,24],[4,55],[7,119],[9,180],[11,294],[14,522],[17,895],[20,1480]]))
      ]);
    }finally{ring.remove();matte.remove();}
  }
  async function board(stage,clock,rankedRows,origins,track){
    const bounds=$('scoreboard').getBoundingClientRect(),ends=rankedRows.map(row=>row.getBoundingClientRect());
    const cues=[art.aperture($('bv2Heading'),clock,16,11,true),
      seed(stage,clock,10,19,true),windowIn($('bv2Jury'),clock,30),windowIn($('bv2Studio'),clock,43)];
    const size=track.geometry.rowsPerColumn,travellers=[],batch=clock.entranceBatch(85*frame);
    rankedRows.forEach((row,i)=>{
      const start=origins.get(row.dataset.country),end=ends[i];
      if(start){
        const points=Number(row.querySelector('.award-tile').textContent);
        travellers.push({row,start,end,i,points,cross:start.column!==Math.floor(i/size)});
      }else if(end.top+2*end.height>=bounds.top&&end.top-end.height<bounds.top+bounds.height){
        cues.push(motion.enter(row,batch,'incoming',i,size));
      }
    });
    for(const path of transferPaths(travellers))cues.push(transfer(clock,track.transformAt(path.move.i),path));
    return together(cues);
  }
  function overview(stage,clock,rankedRows,size){
    const batch=clock.entranceBatch(108*frame);
    return together([seed(stage,clock,7,28),...rankedRows.map((row,i)=>motion.enter(row,batch,'overview',i,size))]);
  }
  // Measured vertical edges of the 12, and of the live caption below
  // it. The studio retracts from both ends around f1969. Keep its lower
  // edge under the caption, including during the fast middle four frames.
  const solo=[
    // frame, jury bottom, studio top, live caption bottom
    [1953,670,686,973],[1957,672,685,971],[1962,674,683,965],
    [1965,680,684,958],[1967,686,690,948],[1968,692,706,940],
    [1969,720,724,900],[1970,746,756,860],[1971,752,768,852],
    [1972,756,780,846],[1973,758,782,842],[1976,764,784,834],
    [1980,767,786,831],[1982,770,786,830]
  ];
  async function twelve(stage,clock,row,commit){
    const current=revision;
    stage.dataset.bv2Solo='true';
    const keys=pose=>solo.map(([f,...edges])=>({offset:(f-1953)/29,...pose(...edges)}));
    const setup=await together([
      cue(clock,$('bv2Live'),0,29,keys((jury,studio,live)=>({transform:'translateY('+(live-830)*100/60+'%)'}))),
      cue(clock,$('bv2Live'),0,9,[
        {clipPath:'inset(100% 0 0)',backgroundColor:'#cbbcf1'},
        {clipPath:'inset(0% 0 0)',backgroundColor:'#cbbcf1',offset:.44},
        {clipPath:'inset(0% 0 0)',backgroundColor:'#241e31'}]),
      art.aperture($('bv2Location'),clock,9,18),
      cue(clock,$('bv2Studio'),0,29,keys((jury,studio,live)=>{
        const top=Math.max(686,studio),bottom=Math.max(top,live-57);
        return {clipPath:'inset('+(top-686)*100/286+'% 0 '+Math.max(0,972-bottom)*100/286+'% 0)'};
      })),
      cue(clock,$('bv2Jury'),0,29,keys(jury=>({transform:'translateY('+(jury-670)*100/562+'%)'}))),
      art.aperture($('bv2Count'),clock,30,18)
    ]);
    // Preserve the flight cue at +54 frames, including the short speech beat.
    if(!setup||!await clock.wait(6*frame))return false;
    if(!visible()||current!==revision){resetSide();commit();return true;}
    return together([motion.twelve(row,clock,commit,$('bv2Twelve')),art.win(stage,clock)]);
  }
  // The lettering is fully legible at f2271. Keep 108 clear frames
  // before the cut at f2379, independently of the entrance duration.
  const reactionTiming={start:2238,ready:2271,hold:108,fade:16};
  async function reaction(stage,clock,country,voter,flag,colours,retire,simple){
    const panel=$('bv2Reaction'),name=$('bv2Winner'),caption=$('bv2Caption'),heart=$('bv2Recipient');
    name.textContent=country.name;
    name.dataset.descenders=String(/[gjpqy]/.test(country.name));
    name.style.setProperty('--bv2-name-size',fitText(country.name,'italic 100px "Times New Roman"',7.6,75)+'cqw');
    caption.textContent='12 points from '+voter.name;
    caption.style.setProperty('--bv2-caption-size',fitText(caption.textContent.toUpperCase(),sans,2.06,76)+'cqw');
    flag(country.id,heart);
    panel.style.setProperty('--bv2-country','url("flags/'+country.id+'.svg")');
    const {start,ready,hold,fade}=reactionTiming;
    const exit=ready-start+hold,end=exit+fade;
    const current=revision;
    function show(){
      // Retire the entire ballot under the opaque camera cut. The
      // scoreboard must be clean before it comes back into view.
      stage.dataset.bv2Reaction='true';
      retire();
    }
    try{
      if(simple){
        show();
        return await clock.wait(hold*frame);
      }
      // Prepare the lettering while the curtain is still rising. The
      // covered frame should only swap visibility and retire the badges,
      // never measure text or start a second animation clock.
      stage.dataset.bv2Reaction='ready';
      const lead=start-2214,batch=clock.entranceBatch();
      return await together([
        art.close(stage,clock,()=>{
          if(current===revision&&visible())show();
        }),
        art.celebration(panel,clock,colours,start+end),
        cue(batch,heart,lead+10,21,[{transform:'scale(0)'},{transform:'scale(.87)',offset:.58},{transform:'scale(1)'}],'ease-out'),
        art.aperture(name,batch,lead+7,16),
        art.aperture(caption,batch,lead+9,ready-start-9),
        cue(batch,$('bv2Arena'),lead,exit,[
          {opacity:.35,transform:'scale(1.08) rotate(-3deg)'},
          {opacity:1,transform:'scale(1) rotate(0deg)',offset:.48},
          {opacity:.96,transform:'scale(1.04) rotate(2deg)',offset:.74},
          {opacity:0,transform:'scale(1.07) rotate(3deg)'}]),
        cue(batch,panel,lead+exit,fade,[{opacity:1},{opacity:0}])
      ]);
    }finally{
      if(current===revision)stage.dataset.bv2Reaction='false';
    }
  }
  return {clear,labelFit,delegation,compact,board,overview,twelve,reaction,visible,frame,transferPaths};
})();
