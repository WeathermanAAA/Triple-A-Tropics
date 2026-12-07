/* Malmö 2024 — SVT/EBU jury reference uy7sSQIb7TQ, 77–84 / 120–126s.
   All cue motion uses ESCMotion; ambient light panels use independent CSS. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCMalmo2024=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const timing=Object.freeze({entry:900,stagger:36,read:620,move:1900,settle:320,twelve:1600,count:650,awardRead:200,destination:1450,hold:400,retire:360});
  const publicTiming=Object.freeze({read:550,badge:520,count:900,awardRead:600,move:1900,hold:600,retire:500});
  const palette=Object.freeze({purple:'#481582',pink:'#be27ba',lime:'#e6ff54',cyan:'#4ae5d4'});
  function entryFrames(){return [{opacity:0,clipPath:'inset(0 100% 0 0)',offset:0},{opacity:1,clipPath:'inset(0 45% 0 0)',offset:.48},{opacity:1,clipPath:'inset(0)',offset:1}];}
  function reorderFrames(from,to,promoted,crosses){
    if(promoted||crosses)return [
      {transform:from,opacity:1,offset:0},{transform:from,opacity:0,offset:.18},
      {transform:from,opacity:0,offset:.42},{transform:to,opacity:0,offset:.43},
      {transform:to,opacity:0,offset:.66},{transform:to,opacity:1,offset:1}];
    return [{transform:from,opacity:1,offset:0},{transform:from,opacity:1,offset:.2,easing:'cubic-bezier(.35,0,.25,1)'},{transform:to,opacity:1,offset:.73},{transform:to,opacity:1,offset:1}];
  }
  function twelveFrames(){return [{clipPath:'inset(0 100% 0 0)',opacity:1,offset:0},{clipPath:'inset(0)',opacity:1,offset:.15},{clipPath:'inset(0)',opacity:1,offset:.67},{clipPath:'inset(0 0 0 100%)',opacity:1,offset:1}];}
  function countProgress(p){return Math.max(0,Math.min(1,p));}
  return Object.freeze({timing,publicTiming,palette,entryFrames,reorderFrames,twelveFrames,countProgress});
});
