// Atlantic City uses the native Malmö V2 camera, type and fold clocks.
// Keep the layers in the Studio scene so every track can be sought backwards.
window.ESCStudioASC = (() => {
  'use strict';
  const mv = window.ESCMalmoV2Motion;
  const frame = mv.frame;
  function add(parent, cls, text='', tag='span') {
    const node=document.createElement(tag);
    node.className=cls;
    if(text!=='')node.textContent=text;
    parent.append(node);
    return node;
  }
  function supports(mix,scene) {
    return !scene.reduced && (scene.kind==='jury'||scene.kind==='intro') &&
      mix.batch==='mv2' && mix.bars==='asc' && mix.flight==='mv2' &&
      mix.shape==='star' && mix.flags==='wide' && mix.layout!=='wide';
  }

  function links(mix,id) {
    return mix.bg==='asc' && mix.intro==='asc' && window.ESCStudioArt.ascAvailable(id);
  }

  function overviewEnabled(mix,scene,stage) {
    return !scene.reduced && !scene.combined && scene.order.length>0 &&
      mix.bg==='asc' && mix.bars==='asc' && mix.badge==='mv2' && mix.flags==='wide' &&
      mix.shape==='star' && mix.flight==='mv2' && mix.layout!=='wide' &&
      (!stage.clientHeight || stage.clientWidth>=stage.clientHeight);
  }

  // Lay out the final slots up front. The live totals and order remain
  // untouched until the board command completes, even on a manual hold.
  function project(scene) {
    if(scene.kind==='intro')return {...scene,ascList:true};
    const scores={...scene.scores};
    for(const [id,points] of Object.entries(scene.awards))scores[id]+=points;
    return {...scene,ascList:true,order:scene.after,scores,prior:scene.awards,awards:{}};
  }
  function host(field,coast) {
    const panel=add(field,'asc-host');
    panel.setAttribute('aria-hidden','true');
    const window=add(panel,'asc-host-image');
    coast(window);
    add(window,'asc-host-logo');
    add(window,'asc-host-city','Atlantic City, NJ');
    add(panel,'asc-host-lip');
    return panel;
  }

  // Measure once per scene, before playback. The outline sits in a
  // container spanning the printable width, independent of the star.
  let measure;
  function contourWidth(text) {
    const capitals=Array.from(text.toUpperCase().replace(/\s+/g,' '));
    measure ||= document.createElement('canvas').getContext?.('2d');
    if(!measure?.measureText)return capitals.length;
    measure.font='700 100px ASCContour,Arial,sans-serif';
    return capitals.reduce((total,c)=>total+measure.measureText(c).width/100+.11,0);
  }

  const depth='calc(var(--asc-height, 3cqw) * .5)';
  const glide='cubic-bezier(.32,0,.18,1)';
  function clock(at,time) {
    return (node,first,last,frames,easing,onFrame,fill)=>{
      const track=time.cue(node,frames,at+first*frame,(last-first)*frame,easing,fill);
      if(onFrame)track.onFrame=onFrame;
      return track;
    };
  }

  // Malmö f297–351. Use the fitted state name as the returning face so
  // line breaks and advances agree with the resting board to the pixel.
  function overviewInk(body,play,recap) {
    const {rankOutline,rankSlide,rankBeats}=mv.overviewType;
    const label=body.querySelector('.nm'),score=body.querySelector('.score');
    const name=label.querySelector('.ts-spelling').textContent.replace(/\s+/g,' ').toUpperCase();
    const mask=add(body,recap?'asc-race-outline':'asc-outline-mask');
    mask.setAttribute('aria-hidden','true');
    mask.style.setProperty('--asc-advance',String(contourWidth(name)));
    const title=add(mask,recap?'asc-race-lettering':'asc-mv-outline',name);
    play(title,51,59,rankOutline);
    if(recap){
      // Roll whole words, as on the smaller awards. Uppercase outlines
      // and fitted names have different widths, even for the same state.
      const slide=y=>({transform:'translateY('+y+'%)'});
      play(mask,64,78,[slide(0),slide(-88)],glide);
      play(label,64,78,[slide(88),slide(0)],glide);
    }else{
      play(mask,62,74,[{clipPath:'inset(0 0% 0 0)'},{clipPath:'inset(0 100% 0 0)'}]);
      play(label,68,79,[{clipPath:'inset(0 0 0 100%)'},{clipPath:'inset(0 0 0 0%)'}]);
    }

    const value=score.textContent;
    score.replaceChildren();
    const solid=add(score,'asc-total',value,'div');
    const hollow=add(score,'asc-total-outline',value,'div');
    hollow.setAttribute('aria-hidden','true');
    play(hollow,78,89,rankSlide);
    // One shared cut for both inks. The units become solid first, without
    // blanking the tens for a frame or changing the score's alignment.
    const beats=rankBeats[value.length-1].write;
    const first=beats[0]-3;
    const keys=[first,...beats].map((at,i)=>({offset:(at-first)/(beats.at(-1)-first),x:100*i/beats.length}));
    play(solid,78+first,78+beats.at(-1),keys.map(({offset,x})=>({offset,clipPath:'inset(0 0 0 '+(100-x)+'%)'})));
    play(hollow,78+first,78+beats.at(-1),keys.map(({offset,x})=>({offset,clipPath:'inset(0 '+x+'% 0 0)'})));
    play(score,73,81,[{opacity:0},{opacity:1}]);
  }

  // Both the full board and the five-place recap use the original
  // camera, edge-on number blocks, printed faces, flags and lighting.
  function rankings(stage,board,items,time,recap=false) {
    const native=window.ESCMalmoV2Overview;
    const face=board.querySelector('.ts-face');
    const width=face.getBoundingClientRect().width*(recap?
      603/board.getBoundingClientRect().width : 1920/stage.getBoundingClientRect().width);
    const poses=native.entrance(mv.trace,width>0 && width<603 ? width : 503);
    if(recap){
      // Centre the shorter stack around its middle rank. The two-bank
      // camera otherwise starts the last rank below the caption. Grow the
      // number faces in their own lanes before the Malmö turn takes over.
      const middle=(items.length-1)/2;
      poses.push=poses.push.map(([f,x,y,pitch])=>
        [f,x,92+(71.5-pitch)*middle+(y-92)*.075,pitch]);
      poses.rankEntry=mv.trace([[246,54,24,0,2,0,-1],[248,41,16,11,18,22,-14],
        [250,15,5,33,41,65,-46],[252,0,0,48,52,85,-60]]);
      poses.pinFlag=true;
      // A single camera follows the five number faces, releasing the
      // push as their right edges unfurl to the full width of the list.
      const camera=mv.trace([[0,35],[20,49],[26,74],[30,102],[35,136],
        [42,141],[46,132],[51,92],[56,32],[62,7],[73,0]]);
      clock(0,time)(board,0,73,camera.map(([at,x])=>({
        offset:at/73,translate:x/19.2+'cqw 0'
      })));
    }
    // At f319 the projected plate is exactly flat. Drop the perspective
    // before the type arrives so it rasterizes like the next resting shot.
    poses.plate.at(-1).transform='none';
    const lights=add(stage.querySelector('.asc-curtain'),'asc-overview-lights');
    lights.setAttribute('aria-hidden','true');
    // Preserve both sweeps of the source light, remapping its violet and
    // green peaks to the broadcast's red and ice-blue reflections.
    window.ESCMalmoV2Lights.studioOverview(add(lights,'','','div'),{
      animate(node,keys,{duration,onFrame}){
        const track=time.cue(node,keys,0,duration);
        if(onFrame){track.onFrame=onFrame;onFrame(0);}
      }
    },rgb=>{
      const r=rgb>>16,g=(rgb>>8)&255,b=rgb&255;
      const red=Math.max(0,Math.min(1,(r-g-26)/62));
      return [g*.36*(1-red)+r*.93*red,g*(.82-.58*red),Math.min(255,b*.69+g*.64)*(1-.72*red)];
    });

    items.forEach(({row,slot,right,rank})=>{
      const lag=slot+(right?7:0),play=clock(lag*frame,time);
      row.style.zIndex=String(items.length-slot);
      row.classList.add('asc-ranked');
      const body=row.querySelector('.ts-face'), seat=row.querySelector('.ts-flag-seat');
      const flag=add(seat,'asc-rank-flag');
      flag.append(seat.querySelector('.ts-flag-bed'),seat.querySelector('.ts-facets'));
      const layer=(parent,kind,text)=>{
        const node=add(kind==='rank-tab'?seat:parent,'asc-'+kind,text);
        node.setAttribute('aria-hidden','true');
        return node;
      };
      native.geometry({row,body,flag,layer,play},rank,slot,right,lag,poses);
      overviewInk(body,play,recap);
      if(recap)play(row.querySelector('.asc-place'),91,105,[
        {transform:'translateX(36%) scale(.65)',opacity:0},
        {transform:'none',opacity:1}
      ],'cubic-bezier(.33,0,.25,1)');
    });
  }

  function overview({stage,board,track,rows,mix},scene,time) {
    const native=window.ESCMalmoV2Overview;
    const {rowsPerColumn:split,visibleRows}=track.geometry;
    const windowNode=stage.querySelector('.ts-window'),panel=stage.querySelector('.ts-panel');
    rankings(stage,board,scene.order.map((id,i)=>({row:rows.get(id),slot:i%split,right:i>=split,rank:i+1}))
      .filter(item=>item.slot<visibleRows),time);
    // Begin on the centre line. Once the last flag has unfolded, make
    // room for the call window without resizing either bank of standings.
    const side=mix.layout==='left'?-1:1;
    const play=clock(0,time);
    play(windowNode,120,150,[{transform:'translateX('+side*15/70*100+'%)'},
      {transform:'translateX(0%)'}],'cubic-bezier(.52,0,.2,1)');
    play(panel,122,150,[{transform:'translateX('+side*120+'%)'},{transform:'translateX(0%)'}],
      'cubic-bezier(.52,0,.2,1)');
    native.progressFrames(panel.querySelector('.asc-public-ring'),panel.querySelector('.asc-public-star')||panel.querySelector('.asc-public-count'),
      (node,start,length,keys)=>play(node,start-native.origin,start-native.origin+length,keys));
    return time.finish(174*frame,[['Ranks',0],['Turn',51*frame],['Flags',80*frame],
      ['Board',120*frame],['Public vote',148*frame]]);
  }

  const edge=(x,y)=>({clipPath:'polygon(-25% 0,'+x+'% 0,'+y+'% 100%,-25% 100%)'});
  const back=(x,y)=>({clipPath:'polygon('+x+'% 0,125% 0,125% 100%,'+y+'% 100%)'});
  const openCut=()=>[edge(-1,-23.725),edge(123.725,101)];
  const closeCut=()=>[back(-1,-23.725),back(123.725,101)];
  const cutEase='cubic-bezier(.36,0,.25,1)';

  function race({stage,race:{door,field,heading,list,ranked,caption}},scene,time) {
    if(scene.reduced){
      field.style.visibility='hidden';
      return time.finish(0,[['Hold',0]]);
    }
    const play=clock(0,time);
    // The lower field never moves. Reopen it on the same diagonal so
    // even the last caller and a zero-point award return unchanged.
    rankings(stage,list,ranked.map((row,slot)=>({row,slot,right:false,rank:slot+1})),time,true);
    play(field,0,12,closeCut(),cutEase);
    play(door,0,12,openCut(),cutEase);
    play(heading,14,34,[
      {opacity:0,transform:'translateY(24%)'},
      {opacity:1,transform:'none'}
    ],glide);
    play(caption,99,117,[{opacity:0,transform:'translateY(40%)'},{opacity:1,transform:'none'}],glide);
    // Let the overview lighting finish fading into the Atlantic backdrop.
    // There is deliberately no timed clear on this shot.
    const plan=time.finish(0,[['Ranks',0],['Turn',51*frame],['Flags',80*frame]]);
    plan.segments.push(['Hold',plan.duration]);
    return plan;
  }

  async function dismissRace(stage,clock) {
    const door=stage.querySelector('.asc-race'),field=stage.querySelector('.asc-race-field');
    if(clock.reduced || !door || !field)return true;
    const timing={id:'studio-track',duration:12*frame,easing:cutEase,commitStyles:false};
    const cuts=await Promise.all([clock.animate(door,closeCut(),timing),clock.animate(field,openCut(),timing)]);
    return cuts.every(Boolean);
  }

  // Keep the actual outgoing jury, including a held compact list on Skip.
  // Both shots share the tide underneath. Cut in the new lights and ranks
  // on one line so the first column emerges as its numbers fan out.
  function retireJury({stage},plan,field) {
    const set=stage.querySelector('.ts-frame');
    const door=set.querySelector('.asc-curtain');
    const owner=add(set,'ts-stage asc-full asc-rail asc-last-jury','','div');
    Object.assign(owner.dataset,stage.dataset);
    owner.setAttribute('aria-hidden','true');
    if(field.querySelector('.asc-host'))owner.classList.add('asc-compact');
    field.querySelectorAll('.asc-shore').forEach(window.ESCStudioScene.syncWheel);
    owner.append(field);
    const duration=12*frame, easing=cutEase;
    function cut(node,frames,onFrame) {
      node.style.clipPath=frames[0].clipPath;
      plan.tracks.push({node,frames,delay:0,duration,easing,fill:'both',onFrame});
    }
    cut(owner,closeCut());
    cut(door,openCut(),ms=>{
      // A completed wipe should not leave a second board behind for
      // keyboard navigation. Studio may seek back across this same cut.
      if(ms>=duration)owner.remove();
      else if(!owner.isConnected){
        field.querySelectorAll('.asc-shore').forEach(window.ESCStudioScene.syncWheel);
        set.append(owner);
      }
    });
  }

  // Roll one complete title off the drum and the fitted live label on.
  // The same baseline and travel distance keep the two lines separated.
  // The actual label owns the final kerning, any line break and scale.
  function print(body,play,start,returning=false) {
    const label=body.querySelector('.nm'), score=body.querySelector('.score');
    const text=label.querySelector('.ts-spelling').textContent.replace(/\s+/g,' ').toUpperCase();
    const mask=add(body,'asc-outline-mask');
    mask.setAttribute('aria-hidden','true');
    mask.style.setProperty('--asc-advance',String(contourWidth(text)));
    const title=add(mask,'asc-mv-outline',text);
    const slide=(a,b)=>[a,b].map(y=>({transform:'translate3d(0,'+y+'%,0)'}));
    const roll=start+(returning?15:21);
    const seat=roll+14;
    // On a second turn the original label stays put until edge-on.
    const seatTrack=(node,first,end,frames)=>{
      const at=returning?start-2:first;
      const keys=returning?[frames[0],{...frames[0],offset:(first-at)/(end-at),easing:glide},frames[1]]:frames;
      return play(node,at,end,keys,returning?'linear':glide,null,returning?'forwards':'both');
    };
    const light=add(mask,'asc-mv-glint');
    return [
      play(title,start+2,start+11,slide(105,0),glide),
      play(title,roll,seat,slide(0,-106),glide,null,'forwards'),
      seatTrack(label,roll,seat,slide(106,0)),
      seatTrack(score,roll+6,seat+6,[{transform:'translate3d(102%,0,0)'},{transform:'translate3d(0%,0,0)'}]),
      play(light,start+2,roll+6,[{transform:'translateX(-100%)'},{transform:'translateX(100%)'}],'ease-out')
    ];
  }

  // Draw from the joined tip, revealing the numeral with the star.
  // The tile's transform is reserved for the subsequent board transfer.
  function star(tile,ink,light,play,start) {
    return [
      play(tile,start,start+10,[{scale:'0',translate:'50% -13%'},
        {scale:'1',translate:'0% 0%'}],glide),
      play(ink,start+1,start+12,[{transform:'translateY(42%)',opacity:0},
        {transform:'translateY(0%)',opacity:1}],glide),
      play(light,start+5,start+22,[{transform:'translateX(-80%)'},{transform:'translateX(80%)'}],'ease-in-out')
    ];
  }

  // Withdraw the star into its point of contact, the inverse of star().
  // The separate scale and translate leave the native travel track intact.
  function withdraw(tile,cue,at) {
    cue(tile,[{scale:'1',translate:'0% 0%'},{scale:'0',translate:'50% -13%'}],
      at,300,'cubic-bezier(.53,0,.68,1)','forwards');
  }

  // Reuse the fitted type for both sides of a wipe. The flag lives above
  // both plates, so the empty spacer must have exactly the same footprint.
  function plateCopy(row,standings) {
    const surface=row.querySelector('.surface');
    const plate=add(surface,standings?'asc-rest asc-unread':'asc-rest');
    plate.setAttribute('aria-hidden','true');
    add(plate,'base');
    add(plate,'ts-facets');
    const pieces=standings?['.nm','.box','.score']:['.nm','.score'];
    for(const cls of pieces)plate.append(surface.querySelector(cls).cloneNode(true));
    return plate;
  }

  // Use opposite sides of one diagonal. Wiping opaque flag artwork
  // and transparent water together keeps the skyline in place.
  function panelWipe(cue,outgoing,incoming,start,span,ease,back=false) {
    const front=[{clipPath:'polygon(0 0,0 0,-80% 100%,0 100%)'},
      {clipPath:'polygon(0 0,181% 0,101% 100%,0 100%)'}];
    const rear=[{clipPath:'polygon(0 0,181% 0,181% 100%,-80% 100%)'},
      {clipPath:'polygon(181% 0,181% 0,181% 100%,101% 100%)'}];
    cue(incoming,back?front.reverse():front,start,span,ease,back?'forwards':'both');
    cue(outgoing,back?rear.reverse():rear,start,span,ease,back?'forwards':'both');
  }

  // The recipient arrives before the score. Keep the previous reading
  // through that cut, then roll one step as the points face turns over.
  function publicProgress(panel,scene,time,arrival) {
    const meter=panel.querySelector('.asc-progress');
    if(!meter)return;
    const fill=meter.querySelector('.asc-progress-fill');
    const digit=panel.querySelector('.asc-ballot-index');
    const before=scene.count||0, after=before+1;
    digit.replaceChildren();
    const prior=add(digit,'asc-index-out',String(before).padStart(2,'0'));
    const next=add(digit,'asc-index-in',String(after).padStart(2,'0'));
    time.cue(prior,[{transform:'none'},{transform:'translateY(-110%)'}],arrival,10*frame,glide);
    time.cue(next,[{transform:'translateY(110%)'},{transform:'none'}],arrival,10*frame,glide);
    const sweep=time.cue(fill,[{transform:'scaleX('+(before/scene.order.length)+')'},
      {transform:fill.style.transform}],arrival,18*frame,glide);
    let reading;
    sweep.onFrame=ms=>{
      const value=ms>=5*frame?after:before;
      if(value===reading)return;
      reading=value;
      meter.setAttribute('aria-valuenow',String(value));
    };
    sweep.onFrame(0);
  }

  function winner({stage,rows,winnerSource,track},scene,{cue,finish}) {
    const panel=stage.querySelector('.asc-champion'),prior=winnerSource();
    const {order,previousRevealed}=scene;
    const lead=rows.get(order[0]),base=lead.querySelector('.base');
    const ease='cubic-bezier(.43,0,.2,1)';
    // Studio's one-vote tour can cut to the result with several white
    // plates left. Close each pair of slots on the same short beat.
    if(previousRevealed)order.forEach((id,i)=>{
      if(!i || previousRevealed.has(id))return;
      const row=rows.get(id),delay=(i%track.geometry.rowsPerColumn)*.65*frame;
      const before=plateCopy(row,true);
      cue(before,[{clipPath:'inset(0 0 0 0%)'},{clipPath:'inset(0 0 0 100%)'}],delay,12*frame,ease);
    });
    // The last caller stays on air until the new face draws over it.
    // Rake = .404 times the height of the panel, just like the score cap.
    const beat=previousRevealed?12*frame:3*frame;
    const span=21*frame;
    panelWipe(cue,prior,panel,beat,span,ease);
    const opening=previousRevealed && !previousRevealed.has(order[0]) || scene.combined;
    // Reveal the red result over the previous plate, keeping both the
    // name and total still. The gloss follows the leading edge only once.
    const under=plateCopy(lead,true);
    under.style.color=opening?'var(--text)':'var(--marked)';
    under.querySelector('.base').style.backgroundColor=opening?'var(--bar)':'var(--done)';
    cue(under,[{clipPath:'polygon(-3% 0,101% 0,101% 100%,-20% 100%)'},
      {clipPath:'polygon(calc(101% + var(--asc-cut)) 0,101% 0,101% 100%,101% 100%)'}],beat,span,ease);
    const light=add(base,'asc-victory-light');
    cue(light,[{transform:'translateX(-112%)'},{transform:'translateX(112%)'}],beat+6*frame,33*frame,'ease-in-out');
    const total=panel.querySelector('.asc-final-total');
    cue(total,[{opacity:0,transform:'translateX(15%)'},{opacity:1,transform:'translateX(0%)'}],
      beat+13*frame,12*frame,glide);
    const result=finish(beat+51*frame,[['Winner',0],['Hold',beat+span]],beat+span*.6);
    // A live winner can stay on screen indefinitely. Keep the actual
    // winner and original rows mounted, retiring only the temporary ink.
    // Studio keeps the full shot for scrubbing until it settles.
    result.release=()=>{
      prior.remove();
      light.remove();
      stage.querySelectorAll('.asc-unread').forEach(plate=>plate.remove());
    };
    return result;
  }

  // Blue with white ink and pearl with navy ink must always be printed
  // together. Two simultaneous colour fades lose the words halfway through.
  // Run a single cut underneath the stationary flag, over the fitted type.
  function clearAward(row,cue,at) {
    const surface=row.querySelector('.surface');
    const proof=plateCopy(row,false);
    const start='polygon(-1px 0,-1px 0,calc(-1px - var(--asc-cut)) 100%,-1px 100%)';
    const end='polygon(-1px 0,calc(101% + var(--asc-cut)) 0,101% 100%,-1px 100%)';
    cue(proof,[{clipPath:start},{clipPath:end}],at+70,400,'cubic-bezier(.36,0,.23,1)');
    withdraw(surface.querySelector('.box'),cue,at);
  }

  function faces(row,at,time) {
    const body=row.querySelector('.surface'), tile=row.querySelector('.box');
    const flag=body.querySelector('.ts-facets'), score=body.querySelector('.score');
    const value=score.textContent;
    score.replaceChildren();
    add(score,'asc-value',value,'div');
    const layer=(parent,kind,text)=>{
      if(kind==='pearl')parent=add(parent,'asc-pearl-mask');
      const node=add(kind==='back'?body:parent,'asc-mv-'+kind,text);
      node.setAttribute('aria-hidden','true');
      return node;
    };
    const play=clock(at,time);
    return {row,body,tile,flag,layer,play,depth,continuous:true,
      print:start=>print(body,play,start),
      star(start,points){
        const badge=layer(tile,'badge');
        // Uncover the full 5:3 artwork without stretching a seal or
        // leaving an empty tab behind the transparent cut of a burgee.
        return [
          play(flag,start-12,start+5,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)'}],glide),
          ...star(tile,layer(badge,'badge-ink',points),layer(badge,'flash'),play,start)
        ];
      }
    };
  }

  // Round only the two outside corners of the rotating pair. Close
  // the other two as the hinge appears, then open the free top corner.
  function hingeCorners(play,outgoing,incoming,start,end,returning=false) {
    const radius='var(--asc-radius)';
    play(outgoing,start,start+2,
      [{borderBottomRightRadius:radius},{borderBottomRightRadius:'0px'}]);
    if(returning){
      // Reset the original face only while it is edge-on.
      const tucked={borderTopRightRadius:'0px',borderBottomRightRadius:radius};
      play(incoming,start-1,end,[tucked,{...tucked,offset:1-3/(end-start+1)},
        {...tucked,borderTopRightRadius:radius}],'linear',null,'forwards');
    }else play(incoming,end-3,end,
      [{borderTopRightRadius:'0px'},{borderTopRightRadius:radius}]);
  }

  // The flag and star stay on the stationary rail. Malmö owns the two
  // flips, including the sideways travel and the longer public reading hold.
  function award(row,amount,time,start,tele,drum,starJoin,malmoBadge) {
    const surface=row.querySelector('.surface'), body=surface.querySelector('.ts-face');
    const aperture=add(surface,drum?'asc-turn asc-drum':'asc-turn');
    aperture.append(body);
    const play=clock(start,time);
    const layer=(parent,kind,text)=>add(parent,kind==='points'?'ts-turn-amount':'asc-mv-'+kind,text);
    const face=drum ? mv.pointsFace({row:aperture,layer,play,continuous:true},amount,14,true).face
      : layer(aperture,'points');
    const turns=mv.awardTurns({jury:!tele,depth});
    const {change}=turns;
    turns.enter(play,body,face);
    turns.leave(play,body,face,change);
    if(drum){
      turns.fitDrum(play,aperture);
      hingeCorners(play,body,face,10,29);
      hingeCorners(play,face,body,change,change+22,true);
    }
    if(!drum){
      const words=add(face,'',amount+(amount===1?' POINT':' POINTS'));
      play(words,13,23,[{transform:'translateX(.66em)',opacity:0},{transform:'translateX(0)',opacity:1}],
        'cubic-bezier(.24,.62,.22,1)');
      const box=surface.querySelector('.box');
      malmoBadge(box,box.querySelector('.digit'),time.cue,start+(change+20)*frame,!tele);
      return start+change*frame;
    }
    print(body,play,change,true);
    const tile=surface.querySelector('.box'), badge=tile.querySelector('.badge');
    const flash=add(add(badge,'ts-glint-mask'),'asc-mv-flash');
    star(tile,badge.querySelector('.digit'),flash,play,change+20);
    starJoin(surface.querySelector('.ts-flag-bed'),time.cue,start+(change+20)*frame);
    return start+change*frame;
  }

  // Units here are fractions of the viewport, before the native transfer
  // converts them to local row percentages. No per-row layout reads.
  function route(track,index,slot,grouped,perBank) {
    const {visibleRows,rowsPerColumn,rowFraction,rowWidth}=track.geometry;
    const rect=(bank,position)=>({left:bank*(1-rowWidth),top:position/visibleRows,
      width:rowWidth,height:rowFraction});
    // An imported ballot can have six lower awards per bank. Keep the
    // first row below the host panel and the last anchored to the baseline.
    const step=perBank===5?1.24:Math.min(1.24,(visibleRows*.48-1)/(perBank-1));
    const origin=rect(slot>=perBank?1:0,visibleRows-1-(perBank-1-slot%perBank)*step);
    const end=rect(index>=rowsPerColumn?1:0,index%rowsPerColumn);
    const path=window.ESCLiverpoolV2.listTransfer(track.transformAt(index),origin,end,grouped?slot:-1,true,perBank);
    return {origin,end,path};
  }

  // The compact rows can reverse order on the way to the same bank.
  // A direct lift then hides one star behind another for up to half a
  // second. Keep Malmö's launch, landing, hinge and endpoints. Advance
  // or delay just the middle of the glide when two faces would merge.
  function spreadTransfers(trips,move) {
    const glides=[0,-.18,.18,-.09,.09].map(shift=>
      [.55+shift,.45+shift,shift ? .32*(1+Math.abs(shift)*5) : 0]);
    // A short pass between adjacent slots can still linger on another
    // star even after staggering. Allow a faster middle on those lifts
    // only. Long diagonals keep the gentler Malmö acceleration.
    const lifts=glides.concat([[.76,.24,.45],[.65,.13,.62],[.87,.35,.62]]);
    function sample({origin,end,travel},[a,b,penalty]){
      const samples=[];
      // Sample every other source frame. Leave the measured ease on
      // the actual track unless a different glide buys clear separation.
      for(let f=13;f<70;f+=2){
        const t=(f*frame+move-travel.delay)/travel.duration;
        let lo=0,hi=1;
        for(let k=0;k<10;k++){
          const x=(lo+hi)/2,y=1-x;
          if(x*(3*y*(a*y+b*x)+x*x)<t)lo=x;
          else hi=x;
        }
        const u=lo*lo*(3-2*lo);
        samples.push([origin.left+(end.left-origin.left)*u,origin.top+(end.top-origin.top)*u]);
      }
      return {samples,penalty,a,b};
    }
    const paths=trips.map(trip=>{
      const {origin,end}=trip;
      const short=origin.left===end.left && Math.abs(origin.top-end.top)<5*origin.height;
      return (short?lifts:glides).map(glide=>sample(trip,glide));
    });
    // Try the high awards first, then revisit them with the lower
    // awards in place. Give the stars and totals extra clearance.
    const chosen=trips.map(()=>0);
    for(let pass=0;pass<2;pass++)trips.forEach(({origin},i)=>{
      let best=Infinity;
      paths[i].forEach(({samples:path,penalty},option)=>{
        let cost=penalty;
        for(let j=0;j<trips.length;j++){
          if(i===j)continue;
          const other=paths[j][chosen[j]].samples;
          let overlap=0;
          for(let k=0;k<path.length;k++){
            const dy=Math.abs(path[k][1]-other[k][1])/origin.height;
            if(dy>=1)continue;
            const dx=Math.abs(path[k][0]-other[k][0])/origin.width;
            if(dx>=1)continue;
            overlap+=(1-dy)*(.4*(1-dx)+.6*Math.max(0,1-dx/.15))*(1+Math.max(0,k-20)*.1);
          }
          cost+=overlap*(1+overlap*.14);
        }
        if(cost<best){best=cost;chosen[i]=option;}
      });
    });
    trips.forEach(({travel},i)=>{
      const {a,b}=paths[i][chosen[i]];
      if(chosen[i])travel.frames[0].easing='cubic-bezier('+a+',0,'+b+',1)';
    });
  }

  function leadIn(view,scene,time) {
    const {stage,host,mix}=view;
    const {listAt=0}=window.ESCStudioArt.intro(view,scene,time);
    if(!listAt)return 0;
    // Start behind the departing map. Both windows used to cover more
    // than half their travel in the first two frames. Accelerate into
    // the opening and brake to rest on the same f67 and f77 marks.
    const side=stage.querySelector('.ts-panel');
    const direction=mix.layout==='left'?-1:1;
    const enter=(node,at,end,x,w,h)=>{
      time.cue(node,[
        {transform:'translateX('+x*direction+'%) scale('+w+','+h+')'},
        {transform:'translateX(0%) scale(1,1)'}
      ],listAt+at*frame,(end-at)*frame,'cubic-bezier(.26,0,.17,1)');
    };
    enter(side,44,67,130,.78,.84);
    enter(host,48,77,-117,.94,.87);
    const meter=side.querySelector('.asc-progress-fill');
    if(meter && scene.index>0 && scene.index<scene.voters){
      time.cue(meter,[{transform:'scaleX('+(scene.index/scene.voters)+')'},
        {transform:meter.style.transform}],listAt+56*frame,22*frame,'cubic-bezier(.32,0,.18,1)');
    }
    return listAt;
  }

  // Reuse the outgoing field until the new flag has covered it. Keep the
  // wipe inside the existing twelve-frame lead so the map clock never shifts.
  function handoff(view,plan,previous) {
    const air=view.stage.querySelector('.asc-air');
    if(!air||!previous?.[0])return;
    const prior=add(air,'asc-previous','','div');
    prior.setAttribute('aria-hidden','true');
    const cover=11*frame;
    const closed={clipPath:'polygon(124% 0,124% 0,101% 100%,101% 100%)'};
    const open={clipPath:'polygon(-1% 0,124% 0,101% 100%,-24% 100%)'};
    view.intro.style.clipPath=closed.clipPath;
    const sync=()=>previous[0].querySelectorAll('.asc-shore').forEach(window.ESCStudioScene.syncWheel);
    let visible=true;
    const show=ms=>{
      const next=ms<cover;
      if(visible===next)return;
      visible=next;
      if(visible){sync();air.append(prior);}
      else prior.remove();
    };
    sync();
    prior.append(previous[0]);
    plan.tracks.push({node:view.intro,frames:[closed,open],delay:0,duration:cover,
      easing:'cubic-bezier(.44,0,.26,1)',fill:'both',onFrame:show});
  }

  function plan(view,scene,list,time,starJoin) {
    const {rows,host,track,mix}=view;
    const {rowsPerColumn}=track.geometry;
    const reveal=scene.part!=='board', expand=scene.part!=='compact';
    const slots=new Map(list.sort((a,b)=>b[1]-a[1]).map(([id],i)=>[id,i]));
    // When the compact list is also the new top of the standings, lift
    // the left bank clear before bringing the other bank across the seam.
    const grouped=rowsPerColumn>=list.length && list.every(([id],i)=>scene.after[i]===id);
    const perBank=Math.max(5,Math.ceil(list.length/2));
    // Each lower award opens two source frames after the previous one,
    // including repeated values and ballots that skip a denomination.
    // Only the flight curves need mapping to Malmö's nine samples.
    const ordinal=id=>list.length-1-slots.get(id);
    const delay=(id,points)=>scene.imported ? ordinal(id)*2*frame : mv.compactDelay(points);
    const start=scene.linked?leadIn(view,scene,time):0;
    const hold=start+124*frame+Math.max(...list.map(([id,points])=>delay(id,points)));
    const move=reveal?hold+mix.hold:0;
    const inset=view.stage.querySelector('.asc-inset');
    if(inset){
      // Clear the flag above the map during compact scores. Lower it to
      // its regular mark on the same beat that the skyline takes over.
      const flag=view.stage.querySelector('.ts-panel-flag');
      if(flag && expand)time.cue(flag,[{transform:'translateY(-27%)'},{transform:'none'}],
        move+14*frame,32*frame,glide);
      if(reveal){
        const draw=start+(start?53:0)*frame;
        time.cue(inset,[{opacity:0,transform:'translateY(9%)'},{opacity:1,transform:'none'}],
          draw,19*frame,glide);
        time.cue(inset.querySelector('.asc-inset-silk'),[{transform:'translateX(-9%)'},
          {transform:'translateX(7%)'}],draw,hold-draw,'cubic-bezier(.24,.36,.38,1)');
        time.cue(inset.querySelector('.asc-inset-pin'),[{opacity:0,scale:'.42'},
          {opacity:1,scale:'1'}],draw+8*frame,13*frame,glide);
      }
      if(expand)time.cue(inset,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-7%)'}],
        move+10*frame,17*frame,'ease-in','forwards');
    }
    // The flag has covered the old standings by frame 11. Warm the new
    // rows under the map, well before any part of the list comes on air.
    if(view.revealBoard){
      if(start)time.tracks.push({node:view.board,frames:[],delay:14*frame,duration:1,
        onFrame:ms=>{if(ms>=1)view.revealBoard();}});
      else view.revealBoard();
    }
    const steps=start?[['Map',0]]:[];
    if(reveal)steps.push(['Points',start],['Turn',start+37*frame],['Flags',start+72*frame],
      ['Stars',start+84*frame],['Hold',hold]);
    if(expand)steps.push(['Fold',move],['Board',move+34*frame],['Settle',move+73*frame]);

    if(rowsPerColumn>track.geometry.visibleRows)view.stage.querySelector('.ts-window').scrollTop=0;
    if(expand){
      const decor=view.stage.querySelector('.asc-panel-decor');
      if(decor)time.fade(decor,0,1,move+24*frame,28*frame);
      time.cue(host,mv.hostFrames(),move+8*frame,24*frame,'linear','forwards');
      time.cue(host.querySelector('.asc-host-lip'),[{transform:'scaleY(0)'},
        {offset:1/13,transform:'scaleY(.78)'},{transform:'scaleY(1)'}],move+19*frame,13*frame);
      time.fade(host,1,0,move+32*frame,1);
    }
    const trips=[];
    let leaderAt=move;
    scene.after.forEach((id,index)=>{
      const row=rows.get(id), points=scene.awards[id];
      if(!points){
        if(!expand){
          row.style.visibility='hidden';
          return;
        }
        // Imported boards fit up to 15 rows. Count back from the actual
        // bottom right slot so a short bank doesn't introduce a blank beat.
        const arrival=move+(scene.imported && rowsPerColumn<=track.geometry.visibleRows
          ? (34+scene.after.length-1-index)*frame : mv.incomingDelay(index,rowsPerColumn));
        mv.incomingFrames(faces(row,arrival,time));
        // The reverse of the tab must disappear before the flag settles,
        // including the notch in Ohio's burgee and the narrower state flags.
        time.fade(row.querySelector('.asc-mv-back'),1,0,arrival+53*frame,14*frame);
        return;
      }
      const at=start+delay(id,points);
      const fx=faces(row,at,time);
      const slot=slots.get(id);
      const {path,origin,end}=route(track,index,slot,grouped,perBank);
      row.style.zIndex=String(6+points);
      row.style.transform=path[0].transform;
      // One carrier for both poses. Keep the star outside the rotating
      // points face, then fold the finished bar around the star centre.
      const carrier=add(row,'asc-fold');
      carrier.append(fx.body);
      row.append(fx.tile);
      if(reveal){
        fx.tile.textContent='';
        mv.compactFrames({...fx,row:carrier,drum:carrier},points);
        hingeCorners(fx.play,carrier.querySelector('.asc-mv-points'),fx.body,37,56);
        starJoin(fx.body.querySelector('.base'),time.cue,at+84*frame);
      }
      if(expand){
        const transfer={...fx,body:carrier,flag:fx.flag.querySelector('.flag'),
          play(node,first,last,frames,easing){
            return time.cue(node,frames,move+first*frame,(last-first)*frame,easing);
          }};
        const beat=scene.imported?8*ordinal(id)/Math.max(1,list.length-1):undefined;
        const landing=mv.transferFrames(transfer,path,points,beat);
        if(!grouped)trips[slot]={origin,end,travel:landing[0]};
        // The first-place row can finish travelling before its star has
        // unfolded. Give it the same four frames as the 12 and public shots.
        if(index===0)leaderAt=Math.max(...landing.map(t=>t.delay+t.duration))+4*frame;
      }
    });
    if(trips.length>1)spreadTransfers(trips,move);
    const call=expand ? leader(view,scene,time.cue,leaderAt,steps) : 0;
    return time.finish(expand?Math.max(call,move+140*frame):hold,steps,start);
  }

  // Use the engine's ranking, including tie-breaks. Keep the compact
  // awards list spoiler-free until the full board has landed.
  function leader(view,scene,cue,at,steps) {
    const id=scene.after[0];
    if(view.mix.bars!=='asc'||scene.reduced||scene.part==='compact'||!id||
       scene.order[0]===id||!(scene.awards[id]>0))return 0;
    const row=view.rows.get(id), label=row.querySelector('.nm');
    // Never replace or re-measure the real state label. The three cuts
    // pass over it and leave the original lettering untouched underneath.
    label.classList.add('asc-lead-seat');
    const slot=add(label,'asc-lead-mask');
    const red=add(slot,'asc-lead-red'),white=add(slot,'asc-lead-white');
    const face=add(slot,'asc-leader');
    const light=add(face,'asc-leader-light');
    const star=add(face,'asc-leader-star');
    const title=add(face,'asc-leader-title');
    const first=add(title,'','New '), last=add(title,'','leader');
    const play=(node,a,b,frames,easing=glide,fill='both')=>
      cue(node,frames,at+a*frame,(b-a)*frame,easing,fill);
    // Slide the edge by the same horizontal run as the score cap over
    // one row height. A width percentage would change pitch on public votes.
    const closed={clipPath:'polygon(0 0,-1px 0,calc(-1px - var(--rake)) 100%,0 100%)'};
    const open={clipPath:'polygon(0 0,calc(100% + var(--rake) + 1px) 0,calc(100% + 1px) 100%,0 100%)'};
    const duration=13,stagger=1.75,exit=26+66;
    [red,white,face].forEach((node,i)=>{
      const enter=3+i*stagger,leave=exit+(2-i)*stagger;
      // A single effect owns the edge through both wipes and the hold.
      // Live playback never has to commit a clip between two effects, and
      // the same keyframe offsets work in either direction in Studio.
      const span=leave+duration-enter;
      play(node,enter,leave+duration,[
        {...closed,offset:0,easing:'cubic-bezier(.4,0,.18,1)'},
        {...open,offset:duration/span},
        {...open,offset:(leave-enter)/span,easing:'cubic-bezier(.82,0,.6,1)'},
        {...closed,offset:1}
      ],'linear');
    });
    play(star,8,26,[
      {transform:'translateX(-125%) rotate(-65deg) scale(.48)'},
      {offset:.68,transform:'translateX(0%) rotate(3deg) scale(1.055)'},
      {transform:'translateX(0%) rotate(0deg) scale(1)'}
    ],'cubic-bezier(.25,.62,.25,1)');
    for(const [word,delay] of [[first,12],[last,14]]){
      play(word,delay,delay+11,[{transform:'translateY(110%)'},{transform:'translateY(0%)'}]);
    }
    play(light,21,49,[{transform:'translateX(-100%)'},{transform:'translateX(100%)'}],'ease-in-out');
    steps.push(['New leader',at]);
    return at+(exit+2*stagger+duration+6)*frame;
  }

  // Treat the break as one step in rank, even on a longer climb. Approach
  // the top of the right bank, turn both end slots, then finish on the left.
  function crossing(view,scene) {
    const {mix,track}=view;
    if(mix.bars!=='asc'||mix.rank!=='mv2'||mix.lift==='yes'||
       (scene.kind==='twelve'?!view.starRail:mix.badge!=='mv2'))return null;
    const {rowsPerColumn:cut,visibleRows}=track.geometry;
    if(cut>visibleRows || cut>=scene.order.length)return null;
    // A final countback can also move a tied pair, even if the awarded
    // state hasn't moved. Match the two banks by membership, never points.
    const left=scene.order.slice(0,cut),right=scene.order.slice(cut);
    const target=scene.after.slice(0,cut);
    const up=target.filter(key=>!left.includes(key));
    if(!up.length)return null;
    const down=left.filter(key=>!target.includes(key));
    const above=left.filter(key=>!down.includes(key));
    const below=right.filter(key=>!up.includes(key));
    const before=[...above,...down,...up,...below];
    const after=[...above,...up,...down,...below];
    const slots=up.flatMap((_,i)=>[above.length+i,cut+i]);
    const length=n=>n ? (9+Math.min(11,n)*1.2)*frame : 0;
    const distance=(a,b)=>Math.max(...slots.map(i=>Math.abs(i-b.indexOf(a[i]))));
    const approach=length(distance(before,scene.order)),rise=length(distance(after,scene.after));
    const turn=approach||rise ? 14*frame : scene.kind==='public'?720:620;
    return {before,after,slots,approach,rise,turn,duration:approach+turn+rise};
  }

  // A DOM copy alone would still show the pre-award score. Print the
  // settled, pre-move keys onto just the departing copy. The actual
  // nodes keep their animations for rewinding and for clearing the vote.
  function heldCopy(row,tracks,move) {
    const copy=row.cloneNode(true);
    const targets=new Map();
    function pair(node,other) {
      targets.set(node,other);
      for(let i=0;i<node.children.length;i++)pair(node.children[i],other.children[i]);
    }
    pair(row,copy);
    for(const {node,delay,duration,frames} of tracks){
      const target=targets.get(node);
      if(!target||delay+duration>move||!frames.length)continue;
      const {offset,easing,composite,...paint}=frames.at(-1);
      Object.assign(target.style,paint);
    }
    copy.setAttribute('aria-hidden','true');
    return copy;
  }

  function exchange({rows,track,board},scene,move,route,{cue,tracks}) {
    const {before,after,slots,approach,rise,turn}=route;
    const position=i=>track.transformAt(i);
    // Each leg is a permutation within a column. Stagger only neighbours
    // displaced by the climber so a tied pair elsewhere can turn in place.
    function travel(source,destination,delay,span) {
      const lanes=slots.map(i=>{
        const key=source===scene.order?before[i]:after[i];
        return [source.indexOf(key),destination.indexOf(key)];
      });
      source.forEach((key,i)=>{
        const end=destination.indexOf(key);
        if(end===i)return;
        let start=delay,duration=span;
        if(Math.abs(end-i)===1 && span>12*frame){
          const lane=lanes.find(([a,b])=>b<a && i>=b && i<a && end>i);
          if(lane && lane[0]-lane[1]>1){
            const [from,to]=lane;
            duration=12*frame;
            start+=(span-duration)*(from-i-1)/(from-to-1);
          }
        }
        cue(rows.get(key),[{transform:position(i)},{transform:position(end)}],
          start,duration,'cubic-bezier(.5573,0,.44317,1)','forwards');
      });
    }
    const at=move+approach;
    if(approach)travel(scene.order,before,move,approach);
    for(const slot of slots){
      const right=slot>=track.geometry.rowsPerColumn;
      const echo=heldCopy(rows.get(before[slot]),tracks,move);
      const row=rows.get(after[slot]);
      const [exit,entry]=mv.slotTurn(right?-1:1).map(keys=>keys.map(key=>({
        ...key,transform:position(slot)+' '+key.transform
      })));
      exit[0].transform=entry.at(-1).transform=position(slot);
      exit.at(-1).opacity=0;
      board.append(echo);
      echo.style.opacity='0';
      const ease='cubic-bezier(.42,0,.45,1)';
      cue(echo,exit,at,turn,ease,'forwards');
      cue(row,entry,at,turn,ease,'forwards');
    }
    // On a direct swap there is no final lift. Any unrelated countback
    // runs alongside the turn, never across the gutter.
    travel(after,scene.after,rise?at+turn:at,rise||turn);
  }

  return Object.freeze({supports,links,project,host,plan,award,crossing,exchange,leader,handoff,overviewEnabled,overview,race,dismissRace,retireJury,withdraw,clearAward,panelWipe,publicProgress,winner});
})();
