// Live boards, jury windows and Studio must agree on the artwork and its cache key.
(function (root) {
  'use strict';
  const malmoCuts = new Set(['au','dk','fi','gb','gr','il','is','mk','mt','no','se']);
  const revisions = {
    'flags-2014':'20261215-plates', 'flags-2019':'20261215-plates',
    'flags-2022':'20261215-plates', 'flags-native':'20261215-plates',
    'flags-2023-v2':'20261212-v2-motion'
  };

  function source(folder, id) {
    if(id==='gb-eng'||id==='gb-wls')return 'flags/subdivisions/'+id+'.svg';
    // State codes are scoped so Georgia, California and Maine can never
    // resolve to the national artwork for Georgia, Canada or Montenegro.
    if (/^us-[a-z]{2}$/.test(id)) return 'flags-asc/' + id + '.svg';
    const revision = revisions[folder];
    return folder + '/' + id + '.svg' + (revision ? '?v=' + revision : '');
  }

  function folder(theme, id) {
    if (theme === '2024-v2') return malmoCuts.has(id) ? 'flags-2024-v2' : 'flags-2021';
    if (theme === '2025-v2') return 'flags';
    if (theme === '2025') return 'flags-2021';
    if (['2009','2015','2019','2021','2022','2023-v2'].includes(theme)) return 'flags-' + theme;
    return ['2010','2011','2012','2013','2014','2016','2017','2018','2023','2024'].includes(theme)
      ? 'flags-2014' : 'flags-native';
  }

  // The four Atlantic City windows use one 5:3 cut. Extend a plain
  // field around the actual device rather than widening a seal. Kentucky,
  // New York and the Marianas have spare field at both ends to trim.
  const fields = {
    'us-ak':'#0f204b','us-ar':'#bf0a30','us-ct':'#0c2d83','us-de':'#669ca4',
    'us-id':'#003776','us-in':'#000f5d','us-la':'#01447b','us-me':'#002664',
    'us-mi':'#00287e','us-mt':'#002a86','us-nv':'#0033ab','us-nh':'#002a86',
    'us-nm':'#ffc400','us-nd':'#003a70','us-ok':'#0073cf','us-or':'#01017f',
    'us-pa':'#0a3161','us-ri':'#ffffff','us-sc':'#041e42','us-sd':'#0074a8',
    'us-va':'#00297b','us-wi':'#002986',vi:'#ffffff'
  };
  const wideFields = new Set(['us-ky','us-ny','mp']);
  function frameASC(img,id) {
    if(fields[id]){
      img.style.backgroundColor=fields[id];
      img.style.objectFit='contain';
      if(id==='us-nv'||id==='us-sc')img.style.objectPosition='left center';
    }else img.style.objectFit=wideFields.has(id)?'cover':'fill';
  }
  function board(theme,id) {
    const url=source(folder(theme,id),id);
    if(theme!=='asc'||fields[id]||wideFields.has(id))return url;
    // A root SVG viewBox can letterbox even with object-fit:fill. Ask
    // for the full painted field without changing the underlying SVG.
    return url+(url.includes('?')?'':'?v=asc-53')+'#svgView(preserveAspectRatio(none))';
  }
  root.ESCFlags = Object.freeze({source,folder,board,frameASC});
})(window);
