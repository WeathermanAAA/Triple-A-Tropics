/* Malmö 2024 — SVT/EBU jury reference uy7sSQIb7TQ, 77–84 / 120–126s.
   All cue motion uses ESCMotion; ambient light panels use independent CSS. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCMalmo2024=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const timing=Object.freeze({cover:760,clear:1080,entry:1200,stagger:96,columnDelay:180,read:700,move:2700,settle:160,twelve:1700,count:650,awardRead:500,twelveMove:2400,destination:1500,hold:260,retire:360});
  const publicTiming=Object.freeze({read:550,badge:520,count:650,awardRead:600,move:2700,hold:600,retire:500});
  const palette=Object.freeze({purple:'#481582',pink:'#be27ba',lime:'#e6ff54',cyan:'#4ae5d4'});
  const curtainColours=Object.freeze([['#d7ab4c','#e9e021','#edb151'],['#ece21e','#eec140','#f07e88'],['#efcd36','#f18d76','#ef48ba'],['#f29b6e','#f555b5','#ee32c5'],['#f0679d','#ef2bd5','#f04297'],['#f034d1','#f13ea6','#f15467'],['#f039b5','#f14f78','#f16738'],['#4484cb','#5447b9','#611dae'],['#5055bb','#631fb0','#583fb7'],['#6025b1','#5b30b5','#486ec1'],['#5e23af','#515dc1','#3d9bd1'],['#554fbd','#468bcc','#30c8dd'],['#4581c9','#31bdd6','#59d5b0'],['#34b0d2','#49d4bf','#8cdc7d']].map(Object.freeze));
  // Column edges measured in the fully covered 77.20s frame (1920px source).
  const curtainWidths=Object.freeze([105,115,126,137,147,159,179,163,158,147,138,126,114,106]);
  // Fixed light columns change colour as the wave passes. Crossfade prepainted
  // gradients; only opacity and transforms animate, never a full-screen repaint.
  const curtainCover=Object.freeze([['#ef32c2','#ef409d','#f14e79'],['#ef419a','#f14f76','#f25c4b'],['#f15072','#f25c4b','#f16c27'],['#f15f48','#f16d22','#f2701a'],['#f16d23','#f2701c','#f16041'],['#f26f1f','#f16041','#f15469'],['#f26f1d','#f26144','#f1536a'],['#5547b8','#486ec1','#3e93cc'],['#5547b8','#4a6dc1','#4092cc'],['#4770c2','#3b96cd','#30bcd5'],['#3997cd','#31bfd7','#40d2c7'],['#31bfd7','#45d3c7','#6bd79d'],['#48d3c0','#6fd79c','#95da70'],['#70d599','#96d270','#b8cc4f']].map(Object.freeze));
  const curtainClear=Object.freeze([['#eae126','#f09a70','#ef35c6'],['#eae126','#f09a70','#ef35c6'],['#eae126','#f09a70','#ef35c6'],['#eae126','#f09a70','#ef35c6'],['#eae126','#f09a70','#ef35c6'],['#eae126','#f09a70','#ef35c6'],['#ebe31e','#f07490','#f13fa1'],['#c8e147','#3fd2ca','#4e61c0'],['#85d984','#39a4d0','#6025b1'],['#43d4c7','#4b69c3','#5d2db4'],['#35add0','#5c2cb4','#4b6ac4'],['#4c6bc5','#5e28b2','#38a7d2'],['#5b32b4','#4c63c1','#40d1ca'],['#6122b1','#3aa1ce','#7fdb88']].map(Object.freeze));
  const curtainTail=Object.freeze(curtainClear.map((colours,i)=>Object.freeze(i<7 ? [...colours] : [
    ['#dfe52a','#a7df6a','#35ccd5'],['#dfe52a','#a7df6a','#35ccd5'],['#dfe52a','#a7df6a','#35ccd5'],['#dfe52a','#a7df6a','#35ccd5'],['#dfe52a','#66d3a9','#4e5ebe'],['#bbdf57','#2dc2d6','#5e1dad'],['#85db84','#437dc6','#543fb4']
  ][i-7])));
  const curtainClearWidths=Object.freeze([130,132,134,137,140,142,147,142,141,139,138,135,131,132]);
  function paneTransform(index,widths){
    const unit=1920/14,left=widths.slice(0,index).reduce((a,b)=>a+b,0);
    return `translate3d(${(left/unit-index)*100}%,0,0) scaleX(${widths[index]/unit})`;
  }
  function curtainPaneFrames(index,clearing=false){
    const from=paneTransform(index,clearing?curtainWidths:Array(14).fill(1920/14));
    const to=paneTransform(index,clearing?curtainClearWidths:curtainWidths);
    const duration=clearing?timing.clear:timing.cover;
    const start=index*(clearing?64:45)/duration,end=(index*(clearing?64:45)+(clearing?248:175))/duration;
    // Every column is fully opaque at the handoff; the new jury is never seen
    // through the cover. Broad overlapping fades create the soft clearing edge.
    const points=[...new Set([0,start,end,1])].sort((a,b)=>a-b);
    return points.map(offset=>({offset,opacity:clearing?1-Math.max(0,Math.min(1,(offset-start)/(end-start))):Math.max(0,Math.min(1,(offset-start)/(end-start))),transform:offset===0?from:offset===1?to:paneTransform(index,(clearing?curtainWidths:Array(14).fill(1920/14)).map((w,i)=>w+((clearing?curtainClearWidths:curtainWidths)[i]-w)*offset))}));
  }
  function curtainColourFrames(phase){
    const start=phase===1?.60:phase===2?0:.28,end=phase===1?1:phase===2?.28:.80;
    return [{opacity:0,offset:0},{opacity:0,offset:start},{opacity:1,offset:end},{opacity:1,offset:1}];
  }
  function entryDelay(index,rows){return (index%rows)*timing.stagger+Math.floor(index/rows)*timing.columnDelay;}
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
  function twelveLabelFrames(){return [{opacity:0,transform:'translate3d(0,100%,0)',offset:0},{opacity:0,transform:'translate3d(0,100%,0)',offset:.12},{opacity:1,transform:'translate3d(0,0,0)',offset:.24},{opacity:1,transform:'translate3d(0,0,0)',offset:.70},{opacity:0,transform:'translate3d(48%,0,0)',offset:.97},{opacity:0,transform:'translate3d(48%,0,0)',offset:1}];}
  function countProgress(p){return Math.max(0,Math.min(1,p));}
  return Object.freeze({timing,publicTiming,palette,curtainColours,curtainWidths,curtainCover,curtainClear,curtainTail,curtainClearWidths,curtainPaneFrames,curtainColourFrames,entryDelay,entryFrames,entryLightFrames,reorderFrames,destinationDelay,twelveFrames,twelveLabelFrames,countProgress});
});
