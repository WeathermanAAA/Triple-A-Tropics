// Liverpool V2 ranked sheet, Rietveld f181–361. The clip shows a
// standings recap. Use that choreography to open the public round.
(function(){
  'use strict';
  const frame=1000/30, origin=181;
  const timing=(start,length)=>({delay:(start-origin)*frame,duration:length*frame,easing:'linear',commitStyles:false});
  const rankWindow=[0,3,8,17,24,30,32].map(h=>({clipPath:'inset('+(50-h*100/64)+'% 0)'}));
  const colour='var(--v2-pink)';
  const counter=[
    {clipPath:'inset(0 100% 0 0)',color:colour},
    {offset:.54,clipPath:'inset(0 0% 0 0)',color:colour},
    {clipPath:'inset(0 0% 0 0)',color:'var(--v2-yellow)'}
  ];
  async function enter(stage,rows,columns,clock,progress,motion){
    const moves=[],cleanup=[];
    const sweep=motion.ribbonFrames(),flags=motion.flagFrames(),names=motion.boardNameFrames();
    const start=(node,frames,at,length)=>{
      // A delayed native effect normally exposes its endpoint for a frame.
      // Pin the initial pose and release it back to the live board afterwards.
      const keys=Object.keys(frames[0]).filter(key=>key!=='offset'&&key!=='easing');
      const before={};
      for(const key of keys){before[key]=node.style[key]||'';node.style[key]=frames[0][key];}
      cleanup.push(()=>Object.assign(node.style,before));
      moves.push(clock.animate(node,frames,timing(at,length)));
    };
    const sheet=(surface,tint,at)=>{
      const band=document.createElement('i');
      band.className='lv2-entry-sheet';
      band.style.background='var(--v2-'+tint+')';
      band.style.transform=sweep[0].transform;
      surface.append(band);
      moves.push(clock.animate(band,sweep,timing(at,12)));
    };
    stage.classList.add('lv2-overview-entering');
    try{
      rows.forEach((row,i)=>{
        const right=i>=columns,slot=i%columns;
        const body=row.querySelector('.row-body');
        const surface=document.createElement('div');
        surface.className='lv2-entry-surface lv2-overview-front';
        surface.setAttribute('aria-hidden','true');
        if(right)surface.style.transform='rotate(180deg)';
        body.append(surface);
        cleanup.push(()=>surface.remove());
        const face=(right?201:origin)+slot*2;
        // f190: the left blue front has travelled 495px. f202: the
        // right one already spans 306px on its first visible tick. Use
        // the two measured profiles, with their first sample one tick
        // before the front appears. A negative first delay starts at f181.
        const cue={right,face:(face-origin-1)*frame};
        moves.push(motion.paintEntry(surface,clock,{overview:true,cue}));
        if(i===0&&row.classList.contains('lv2-leading'))sheet(surface,'pink',282);

        // Only the three podium slots get the yellow vertical shutter.
        if(i<3){
          const flash=document.createElement('i');
          flash.className='lv2-podium-shutter';
          surface.append(flash);
          start(flash,[{clipPath:'inset(100% 0 0 0)'},{offset:.25,clipPath:'inset(0% 0 0 0)'},
            {offset:.72,clipPath:'inset(0% 0 0 0)'},{clipPath:'inset(0% 0 100% 0)'}],218+2*i,15);
        }
        start(row.querySelector('.country-name'),names,Math.max(209+i,face+13),16);
        start(row.querySelector('.lv2-rank'),rankWindow,232+i,6);
        start(row.querySelector('.flag-slot'),flags,256+i,8);
        start(row.querySelector('.score-total'),rankWindow,260+i,6);
      });
      const art=document.getElementById('lv2OverviewArt');
      start(art,[{opacity:0,transform:'translate3d(13%,7%,0)'},{offset:.36,opacity:1},{opacity:1,transform:'translate3d(0%,0%,0)'}],193,64);
      start(progress,counter,337,23);
      return (await Promise.all(moves)).every(Boolean);
    }finally{
      cleanup.forEach(release=>release());
      stage.classList.remove('lv2-overview-entering');
    }
  }
  window.ESCLiverpoolV2Overview={enter};
})();
