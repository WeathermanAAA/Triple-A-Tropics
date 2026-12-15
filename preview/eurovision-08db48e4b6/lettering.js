// Measure the strip and the typeset word separately. ResizeObserver gives
// untransformed content boxes, so a travelling, folded or scaled row doesn't
// alter its tracking. Font loading and a newly reserved award slot both resize
// one of the boxes. There is no measure/write loop on animation frames.
(function(root){
  'use strict';
  const pairs=new WeakMap();
  const observer=typeof ResizeObserver==='function'&&typeof document!=='undefined'&&document.fonts
    ? new ResizeObserver(entries=>{
      const changed=new Set();
      for(const {target,contentRect} of entries){
        const pair=pairs.get(target);
        if(!pair)continue;
        pair[target===pair.ink?'natural':'space']=contentRect.width;
        changed.add(pair);
      }
      for(const {ink,natural,space} of changed){
        if(!(natural>0&&space>0))continue;
        // Leave a small optical gutter for the last glyph at the badge edge.
        const ratio=Math.max(.01,(space-Math.min(2,space*.015))/natural);
        const scale=ratio<1?'scaleX('+ratio.toFixed(5)+')':'';
        if(ink.style.transform!==scale)ink.style.transform=scale;
        // Moscow and Oslo paint a second copy inside a travelling light mask.
        const body=ink.parentElement?.parentElement;
        if(body?.classList.contains('row-body'))
          body.style.setProperty('--lit-name-scale',ratio<1?ratio.toFixed(5):'1');
      }
    }):null;
  function set(label,text){
    const old=pairs.get(label);
    if(old){
      label.parentElement?.style.removeProperty('--lit-name-scale');
      observer.unobserve(label);
      observer.unobserve(old.ink);
      pairs.delete(label);
      pairs.delete(old.ink);
    }
    // The concept boards have their own glyph paths or two-line composition.
    if(!observer||text.length<8||document.documentElement.dataset.theme.endsWith('-v2')){
      label.textContent=text;
      return;
    }
    const ink=document.createElement('span');
    ink.className='score-ink';
    ink.textContent=text;
    label.replaceChildren(ink);
    const pair={ink,space:0,natural:0};
    pairs.set(label,pair);
    pairs.set(ink,pair);
    observer.observe(label);
    observer.observe(ink);
  }
  root.ESCScoreLettering={set};
})(typeof window==='undefined'?globalThis:window);
