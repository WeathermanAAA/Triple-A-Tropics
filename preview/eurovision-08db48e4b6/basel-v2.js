// Erwin Rietveld, Basel. All cues below use the source's 30000/1001 fps clock.
// The view owns temporary faces only. Live totals and ranks stay in app.js.
window.ESCBaselV2=(()=>{
  'use strict';
  const $=id=>document.getElementById(id),frame=1001/30;
  const motion=window.ESCBaselV2Motion,art=window.ESCBaselV2Art;
  const visible=()=>document.documentElement.dataset.theme==='2025-v2';
  const together=async cues=>(await Promise.all(cues)).every(Boolean);
  const open='inset(0 0% 0 0%)',shut='inset(0 50% 0 50%)';
  function cue(clock,node,delay,length,frames,easing='linear'){
    Object.assign(node.style,frames[0]);
    return clock.animate(node,frames,{delay:delay*frame,duration:length*frame,easing,commitStyles:false});
  }
  // Keep the same fit when a badge enters or retires. Measure only
  // once per name after Inter loads, allowing space for a public award.
  const fits=new Map();
  let ruler;
  function labelFit(name){
    if(fits.has(name))return fits.get(name);
    if(!ruler)ruler=document.createElement('canvas').getContext?.('2d');
    const font='900 100px BaselSans';
    if(!ruler?.measureText||!document.fonts?.check(font))return Math.min(1,13/name.length);
    ruler.font=font;
    const em=ruler.measureText(name.toUpperCase()).width/100+.014*name.length;
    const fit=Math.min(1,8.9/em);
    fits.set(name,fit);
    return fit;
  }
  function clear(stage){
    if(!stage.dataset.bv2View)return;
    if(['compact','intro'].includes(stage.dataset.bv2View)){
      $('scoreboard').inert=false;$('scoreboard').setAttribute('aria-hidden','false');
    }
    stage.dataset.bv2View='overview';
    stage.dataset.bv2Win=stage.dataset.bv2Solo=stage.dataset.bv2Reaction='false';
    $('bv2List').replaceChildren();
    for(const id of ['Title','Heading','Jury','Studio','Live','Location','Count','Twelve','Reaction','Recipient','Caption','Winner']){
      const style=$('bv2'+id).style;
      style.clipPath=style.opacity=style.transform=style.visibility='';
    }
  }
  function delegation(voter,city,combined,index,total,flag){
    const label=combined?'Votes':'Jury votes';
    $('bv2Country').textContent=voter.name;
    $('bv2Country').style.fontSize=Math.min(16,176/voter.name.length)+'cqw';
    $('bv2From').textContent=label+' from '+city;
    $('bv2Heading').textContent=label+' '+voter.name;
    $('bv2Name').textContent=voter.name;
    $('bv2Location').textContent='Live from '+city;
    $('bv2Count').textContent=(combined?'Country ':'Jury ')+(index+1)+' of '+total;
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
    if(!reduced){
      cues.push(art.transition(stage,clock),seed(stage,clock,170,180),
        cue(clock,$('bv2Title'),16,156,[
          {clipPath:shut,transform:'scale(1.025)',opacity:1},{clipPath:open,transform:'scale(1)',offset:19/156},
          {clipPath:open,transform:'scale(.947)',offset:155/156,opacity:1},{clipPath:open,transform:'scale(.947)',opacity:0}]));
      if(!await clock.wait(162*frame))return false;
      if(!visible()||stage.dataset.bv2View!=='intro')return together(cues);
      cues.push(cue(clock,heading,30,14,[{clipPath:shut},{clipPath:open}],'ease-out'));
    }
    awards.forEach(([id,p],i)=>{
      const row=clone(id,p);
      row.style.left=i<5?'0':'52.06896552%';row.style.top=i%5*80/380*100+'%';
      list.append(row);
      if(!reduced)cues.push(motion.enter(row,clock,'compact',i,5));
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
  const remaining=(samples,i)=>(samples[i]-samples.at(-1))/(samples[0]-samples.at(-1));
  function transfer(row,clock,base,dx,dy,cross){
    const points=Number(row.querySelector('.award-tile').textContent);
    const horizontal=cross?xCross:xTravel,vertical=yTravel[points];
    const keys=at.map((f,i)=>({offset:f/65,transform:base+' translate3d('+
      dx*remaining(horizontal,i)+'px,'+dy*remaining(vertical,i)+'px,0)'}));
    row.style.transform=keys[0].transform;
    return clock.animate(row,keys,{duration:65*frame,easing:'linear',commitStyles:false});
  }
  // Two nested heart apertures. An outline grows into a dark matte,
  // then reveals the image through a second, expanding heart.
  async function windowIn(node,clock,delay){
    const lower=node.id==='bv2Studio',height=lower?286:562;
    const matte=document.createElement('i');
    matte.className='bv2-outline';matte.setAttribute('aria-hidden','true');
    if(lower)matte.classList.add('bv2-lower');
    $('bv2Side').append(matte);
    const opening=(samples)=>samples.map(([f,size])=>({
      offset:f/samples.at(-1)[0],clipPath:motion.mask(size,430,height)
    }));
    try{
      return await together([
        cue(clock,matte,delay,17,opening([[0,0],[4,86],[7,302],[10,413],[13,660],[17,1450]])),
        cue(clock,matte,delay+6,6,[{backgroundColor:'#cabbf4'},{backgroundColor:'#241e31'}]),
        cue(clock,node,delay+8,18,opening([[0,0],[3,67],[7,180],[10,319],[13,530],[16,885],[18,1480]]))
      ]);
    }finally{matte.remove();}
  }
  async function board(stage,clock,rankedRows,origins,track){
    const bounds=$('scoreboard').getBoundingClientRect(),ends=rankedRows.map(row=>row.getBoundingClientRect());
    const cues=[cue(clock,$('bv2Heading'),16,11,[{clipPath:open},{clipPath:shut}]),
      seed(stage,clock,10,19,true),windowIn($('bv2Jury'),clock,30),windowIn($('bv2Studio'),clock,44)];
    const size=track.geometry.rowsPerColumn;
    rankedRows.forEach((row,i)=>{
      const start=origins.get(row.dataset.country),end=ends[i];
      if(start){
        row.style.zIndex=String(6+Number(row.querySelector('.award-tile').textContent));
        cues.push(transfer(row,clock,track.transformAt(i),start.left-end.left,start.top-end.top,
          start.column!==Math.floor(i/size)));
      }else if(end.top+2*end.height>=bounds.top&&end.top-end.height<bounds.top+bounds.height){
        cues.push(motion.enter(row,clock,'incoming',i,size));
      }
    });
    return together(cues);
  }
  function overview(stage,clock,rankedRows,size){
    return together([seed(stage,clock,7,28),...rankedRows.map((row,i)=>motion.enter(row,clock,'overview',i,size))]);
  }
  async function twelve(stage,clock,row,commit){
    // The lower caption slides up over the studio. The twelve stays
    // anchored to the jury picture until it leaves for the recipient.
    stage.dataset.bv2Solo='true';
    const move='cubic-bezier(.45,0,.15,1)';
    const setup=await together([
      cue(clock,$('bv2Live'),0,29,[{transform:'translateY(337%)'},{transform:'translateY(0%)'}],move),
      cue(clock,$('bv2Location'),11,20,[{clipPath:shut},{clipPath:open}]),
      cue(clock,$('bv2Studio'),0,29,[{clipPath:'inset(0 0 0% 0)'},{clipPath:'inset(0 0 100% 0)'}],move),
      cue(clock,$('bv2Jury'),11,18,[{transform:'translateY(0%)'},{transform:'translateY(17.7936%)'}],move),
      cue(clock,$('bv2Count'),29,10,[{opacity:0},{opacity:1}])
    ]);
    if(!setup||!await clock.wait(15*frame))return false;
    if(!visible()){commit();return true;}
    return together([motion.twelve(row,clock,commit,$('bv2Twelve')),
      clock.wait(31*frame).then(ok=>{if(ok&&visible())stage.dataset.bv2Win='true';return ok;})]);
  }
  async function reaction(stage,clock,country,voter,flag,colours){
    const panel=$('bv2Reaction'),name=$('bv2Winner'),caption=$('bv2Caption'),heart=$('bv2Recipient');
    name.textContent=country.name;
    name.style.fontSize=Math.min(7.6,136/country.name.length)+'cqw';
    caption.textContent='12 points from '+voter.name;
    caption.style.fontSize=Math.min(2.06,108/caption.textContent.length)+'cqw';
    flag(country.id,heart);
    panel.style.setProperty('--bv2-country','url("flags/'+country.id+'.svg")');
    let camera;
    const covered=await art.close(stage,clock,()=>{
      stage.dataset.bv2Reaction='true';
      camera=together([
        art.celebration(panel,clock,colours),
        cue(clock,heart,10,21,[{transform:'scale(0)'},{transform:'scale(.87)',offset:.58},{transform:'scale(1)'}],'ease-out'),
        cue(clock,name,7,16,[{clipPath:shut},{clipPath:open}]),
        cue(clock,caption,9,24,[{clipPath:'inset(0 100% 0 0)'},{clipPath:open}]),
        cue(clock,panel,66,11,[{opacity:1},{opacity:0}])
      ]);
    });
    return covered&&await camera;
  }
  return {clear,labelFit,delegation,compact,board,overview,twelve,reaction,visible,frame};
})();
