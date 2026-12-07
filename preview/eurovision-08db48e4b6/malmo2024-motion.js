/* Malmö 2024 — SVT/EBU jury reference uy7sSQIb7TQ, 77–84 / 120–126s.
   All cue motion uses ESCMotion; ambient light panels use independent CSS. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCMalmo2024=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const timing=Object.freeze({cover:760,clear:1080,entry:1200,stagger:96,read:700,move:2700,settle:160,twelve:1700,count:650,awardRead:500,twelveMove:2400,destination:1500,hold:260,retire:360});
  const publicTiming=Object.freeze({read:550,badge:520,count:650,awardRead:600,move:2700,hold:600,retire:500});
  const palette=Object.freeze({purple:'#481582',pink:'#be27ba',lime:'#e6ff54',cyan:'#4ae5d4'});
  const curtainColours=Object.freeze([['#d7ab4c','#e9e021','#edb151'],['#ece21e','#eec140','#f07e88'],['#efcd36','#f18d76','#ef48ba'],['#f29b6e','#f555b5','#ee32c5'],['#f0679d','#ef2bd5','#f04297'],['#f034d1','#f13ea6','#f15467'],['#f039b5','#f14f78','#f16738'],['#4484cb','#5447b9','#611dae'],['#5055bb','#631fb0','#583fb7'],['#6025b1','#5b30b5','#486ec1'],['#5e23af','#515dc1','#3d9bd1'],['#554fbd','#468bcc','#30c8dd'],['#4581c9','#31bdd6','#59d5b0'],['#34b0d2','#49d4bf','#8cdc7d']].map(Object.freeze));
  // Column edges measured in the fully covered 77.20s frame (1920px source).
  const curtainWidths=Object.freeze([105,115,126,137,147,159,179,163,158,147,138,126,114,106]);
  function curtainFrames(clearing=false){return clearing?[{transform:'translate3d(0,0,0)'},{transform:'translate3d(100%,0,0)'}]:[{transform:'translate3d(-100%,0,0)'},{transform:'translate3d(0,0,0)'}];}
  function entryFrames(){return [{opacity:0,clipPath:'inset(0 100% 0 0)',offset:0},{opacity:1,clipPath:'inset(0 80% 0 0)',offset:.06},{opacity:1,clipPath:'inset(0)',offset:.36},{opacity:1,clipPath:'inset(0)',offset:1}];}
  function entryLightFrames(){return [{transform:'translate3d(-66.666667%,0,0)',offset:0},{transform:'translate3d(-66.666667%,0,0)',offset:.16},{transform:'translate3d(0,0,0)',offset:1}];}
  function reorderFrames(from,to,promoted,crosses,{fromIndex=0,toIndex=0,rows=13,batch=false,twelve=false}={}){
    const departure=batch ? .12+(fromIndex%rows)*.012:.20;
    const arrival=batch ? .65+(toIndex%rows)*.012:twelve?.66:.75;
    if(promoted||crosses)return [
      {transform:from,opacity:1,offset:0},{transform:from,opacity:0,offset:departure},
      {transform:from,opacity:0,offset:.42},{transform:to,opacity:0,offset:.43},
      {transform:to,opacity:0,offset:arrival},{transform:to,opacity:1,offset:Math.min(1,arrival+.18)},{transform:to,opacity:1,offset:1}];
    return [{transform:from,opacity:1,offset:0},{transform:from,opacity:1,offset:.25,easing:'cubic-bezier(.4,0,.22,1)'},{transform:to,opacity:1,offset:.72},{transform:to,opacity:1,offset:1}];
  }
  // A soft luminous band passes ACROSS the existing bar. It never scales the
  // flag/name, and the destination has no second "12 POINTS" announcement.
  // Start the destination light as the recipient finishes returning. Its first
  // yellow crest reaches the row at .84 of the rank cue, after the .66–.84 fade.
  function destinationDelay(duration){return duration*.78;}
  function twelveFrames(){return [{transform:'translate3d(-100%,0,0)'},{transform:'translate3d(20%,0,0)'}];}
  function twelveLabelFrames(){return [{opacity:0,transform:'translate3d(0,100%,0)',offset:0},{opacity:1,transform:'translate3d(0,0,0)',offset:.18},{opacity:1,transform:'translate3d(0,0,0)',offset:.70},{opacity:0,transform:'translate3d(48%,0,0)',offset:.97},{opacity:0,transform:'translate3d(48%,0,0)',offset:1}];}
  function countProgress(p){return Math.max(0,Math.min(1,p));}
  return Object.freeze({timing,publicTiming,palette,curtainColours,curtainWidths,curtainFrames,entryFrames,entryLightFrames,reorderFrames,destinationDelay,twelveFrames,twelveLabelFrames,countProgress});
});
