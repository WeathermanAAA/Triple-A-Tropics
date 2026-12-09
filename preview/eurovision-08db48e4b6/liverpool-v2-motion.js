(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();else root.ESCLiverpoolV2=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  // Erwin Rietveld, aohd5OugvYM, 1920×1080/30fps. List 22.15–24.0;
  // list-to-board 30.15–31.8; reaction 41.0–41.5; twelve 41.6–43.5.
  const timing=Object.freeze({intro:180,list:680,stagger:125,read:350,board:1000,boardStagger:35,hostOut:500,
    reaction:500,flight:900,wash:360,number:280,move:640,hold:760,retire:320,country:2900,swap:1950,
    ease:'cubic-bezier(.4,0,.2,1)',rankEase:'cubic-bezier(.42,0,.58,1)'});
  const heart='M500 190C360 10 90 50 90 310C90 545 330 740 500 900C670 740 910 545 910 310C910 50 640 10 500 190Z';
  function entrance(){return [{clipPath:'polygon(0 0,0 0,0 100%,0 100%)',opacity:1},{clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)',opacity:1}];}
  function colourFront(lag=0){return [{offset:0,transform:'translate3d(-120%,0,0) skewX(-18deg)'},{offset:lag,transform:'translate3d(-120%,0,0) skewX(-18deg)'},{offset:1,transform:'translate3d(140%,0,0) skewX(-18deg)'}];}
  function flight(dx,dy,sx,sy){return [
    {offset:0,transform:`translate3d(${dx}px,${dy}px,0) scale(${sx},${sy})`,easing:'cubic-bezier(.3,0,.7,1)'},
    {offset:.36,transform:`translate3d(${dx*.06}px,${dy*.72}px,0) scale(1.08,1.08)`,easing:'cubic-bezier(.33,.33,.67,1)'},
    {offset:1,transform:'translate3d(0,0,0) scale(1,1)'}];}
  function countryFrames(){return {
    heart:[{offset:0,transform:'translate3d(-10%,16%,0) rotate(-18deg) scale(.03)',opacity:0},{offset:.12,transform:'translate3d(-7%,13%,0) rotate(-16deg) scale(.32)',opacity:1},{offset:.42,transform:'translate3d(0,0,0) rotate(-12deg) scale(1)',opacity:1},{offset:.63,transform:'translate3d(0,0,0) rotate(-12deg) scale(1)',opacity:1},{offset:1,transform:'translate3d(0,-15%,0) rotate(-8deg) scale(9)',opacity:1}],
    title:[{offset:0,clipPath:'inset(0 100% 0 0)',opacity:1},{offset:.37,clipPath:'inset(0 100% 0 0)',opacity:1},{offset:.51,clipPath:'inset(0)',opacity:1},{offset:.83,clipPath:'inset(0)',opacity:1},{offset:1,clipPath:'inset(0 0 0 100%)',opacity:1}],
    veil:[{offset:0,opacity:0},{offset:.2,opacity:0},{offset:.42,opacity:1},{offset:.67,opacity:1},{offset:1,opacity:0}]
  };}
  return Object.freeze({timing,heart,entrance,colourFront,flight,countryFrames});
});
