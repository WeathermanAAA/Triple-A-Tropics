/* ORF 2015 · Malta at 10734.64, 25 fps. Sampled in a 1280 × 720 frame.
   The insert and point rail are the live elements used by the 1–7 flights. */
(function(root){
  'use strict';
  const firstFlight=1440;
  const opacity=value=>({opacity:value});
  const moveY=pixels=>'translate3d(0,'+(pixels/12.8)+'cqw,0)';
  const samples=(start,values,pose)=>values.map((value,i)=>[start+i*40,pose(value)]);
  function animate(clock,node,keys){
    const duration=keys[keys.length-1][0];
    const frames=keys.map(([time,pose])=>({offset:time/duration,...pose}));
    // The reveal clock uses forwards fill. Explicitly hold the first pose
    // from t=0, even for a chip that doesn't enter until frame 19.
    if(keys[0][0]>0)frames.unshift({...frames[0],offset:0});
    // The controller writes endpoints even when native commitStyles is
    // disabled. Release these temporary styles as each cue finishes. The
    // inset also contains the seven rows below the retracting hosts.
    const previous=Object.keys(keys[0][1]).map(key=>[key,node.style[key]||'']);
    return clock.animate(node,frames,{duration,easing:'linear',commitStyles:false}).then(completed=>{
      if(completed)for(const [key,value] of previous)node.style[key]=value;
      return completed;
    });
  }

  // The leading lip and the foot settle at different times. Keep a single
  // tinted pane behind the hosts as their picture unrolls from the top.
  const glassFrames=samples(0,[
    [724,1212],[555,1043],[486,974],[417,905],[350,838],[285,773],[222,724],
    [164,724],[113,724],[99,724],[99,703],[99,681],[99,661],[99,641],
    [99,624],[99,608],[99,594],[99,587]
  ],([top,bottom])=>{
    return {transform:moveY(top-99)+' scaleY('+(bottom-top)/488+')',opacity:1};
  });
  glassFrames.push([800,{transform:moveY(0)+' scaleY(1)',opacity:1}],
                   [1040,{transform:moveY(0)+' scaleY(1)',opacity:0}]);

  const crop=y=>({clipPath:'inset(0 0 '+((587-y)/488*100)+'% 0 round 2.1cqw 0 0 0)'});
  const hostWindow=[
    ...samples(320,[99,125,181,235,285,337,383,429,472,510,543,570,580],crop),
    ...samples(1280,[580,579,564,546,525,503,482,464,448,439,436.696],crop)
  ];
  // The existing silent insert only contains the final 69.2% high crop.
  // Enlarge it uniformly for the tall opening, then ease back to 1:1.
  const hosts=samples(1280,[1.43,1.426,1.39,1.34,1.281,1.218,1.155,1.096,1.046,1.011,1],
    scale=>({transform:'scale('+scale+')'}));

  async function play(stage,clock){
    const get=id=>document.getElementById(id);
    const glass=document.createElement('div');
    glass.className='vienna-glass';
    glass.setAttribute('aria-hidden','true');
    stage.append(glass);
    stage.classList.add('vienna-arriving');
    try{
      const launch=(el,keys)=>animate(clock,el,keys);
      const effects=[
        launch(glass,glassFrames),
        launch(get('broadcastPanel'),[[760,opacity(0)],[980,opacity(1)]]),
        launch(get('broadcastInset'),hostWindow),
        launch(get('viennaHosts'),hosts),
        launch(get('countryCard'),samples(400,[0,.03,.13,.26,.41,.56,.71,.86,.93,.98,1],opacity)),
        launch(get('countryCaption'),[
          [680,{opacity:0,transform:moveY(102)}],
          [800,{opacity:1,transform:moveY(54)}],
          [1120,{opacity:1,transform:moveY(28)}],
          [1200,{opacity:1,transform:moveY(22)}],
          [1280,{opacity:1,transform:moveY(0)}]
        ]),
        launch(stage.querySelector('.broadcast-progress'),[[1200,opacity(0)],[1480,opacity(1)]])
      ];
      for(const [i,chip] of Array.from(get('pointsTray').children).entries()){
        effects.push(launch(chip,samples(360+40*i,[738,720,698,678,660,644,632,622,615,611,610],
          center=>({transform:moveY(center-610)}))));
      }
      return !(await Promise.all(effects)).includes(false);
    }finally{
      glass.remove();
      stage.classList.remove('vienna-arriving');
    }
  }
  root.ESCViennaArrival=Object.freeze({firstFlight,play});
})(typeof window==='undefined'?globalThis:window);
