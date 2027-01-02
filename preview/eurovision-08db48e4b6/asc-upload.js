// Keep a pending file selection separate from the show currently on air.
window.ASCUpload=(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const fmt=n=>n.toLocaleString('en-US');
  function create(data,engine){
    const api=window.ASCImport;
    const defaults=api.defaultVoters(data);
    const additional=new Map();
    let parts={},entries=null,draft=null,reading=false,revision=0;
    const active=()=>document.querySelector('input[name="mode"]:checked')?.value==='upload';
    for(const id of api.extras){
      const box=document.createElement('input'),label=document.createElement('label');
      box.type='checkbox';
      box.checked=defaults.includes(id);
      box.addEventListener('change',()=>refresh());
      const name=id==='us-dc'?'D.C.':id==='vi'?'U.S. Virgin Islands':data.catalog.find(c=>c.id===id).name;
      label.append(box,document.createTextNode(name));
      $('ascDelegations').append(label);
      additional.set(id,box);
    }
    function refresh(error=''){
      draft=null;
      if(!active())return;
      const voterIds=defaults.filter(id=>!additional.has(id));
      for(const [id,box] of additional)if(box.checked)voterIds.push(id);
      if(!error&&!reading){
        try{
          if(!entries&&parts.jury&&parts.public)entries=api.match(data,parts);
          if(voterIds.length!==54)error='Choose exactly four additional delegations. You have '+(voterIds.length-50)+' selected.';
          else if(entries)draft=engine.createContest(data,{mode:'upload',entries,voterIds,juryOrder:$('juryOrder').value});
        }catch(e){error=e.message;}
      }
      const total=type=>entries?entries.reduce((n,row)=>n+row[type],0):0;
      const missing=parts.jury?'TELE':'JURY';
      const partial=!entries&&!!parts.jury!==!!parts.public;
      $('ascFileTitle').textContent=reading?'Reading vote sheets…':draft?'Ready for Atlantic City':partial?'Add the '+missing+' sheet':'Drop your voting sheets here';
      $('ascFileHelp').textContent=draft?entries.length+' entries matched across both sheets. The results stay hidden until the reveal.':
        'Choose one Excel workbook with both tabs, or select the jury and public files together.';
      $('ascBrowse').textContent=draft?'Replace files':partial?'Add file':'Choose files';
      $('ascFileError').textContent=error;
      $('ascFileError').hidden=!error;
      for(const [type,id,title] of [['jury','ascJuryFile','JURY'],['public','ascPublicFile','TELE']]){
        const el=$(id),part=parts[type];
        el.dataset.loaded=String(!!entries||!!part);
        el.textContent=entries?entries.length+' entries · '+fmt(total(type))+' points':
          part?part.entries.length+' entries · '+part.name:'Waiting for '+title;
      }
      let note='The simulator splits each entry’s jury total across 54 delegations. Every public score stays as submitted.';
      if(draft){
        const n=total('jury'),low=Math.floor(n/54),r=n%54;
        note=(r?(54-r)+' juries give '+low+' points and '+r+' give '+(low+1):'Each jury gives '+low+' points')+
          '. State ballots are generated for the show. Every entry keeps its exact jury and public totals.';
        if(n!==total('public'))note+=' The two rounds have different point totals.';
      }
      $('ascBallotNote').textContent=note;
      $('ascAudit').hidden=!draft;
      $('setupNext').hidden=true;
      $('startContest').textContent='Load ASC contest';
      $('startContest').disabled=!draft;
      $('setupSummary').textContent=draft?entries.length+' finalists · 54 voting delegations':'Import jury and public votes';
      $('setupSaveNote').textContent='Files stay on this device. Only the accepted lineup and scores are saved in this browser.';
    }
    function load(saved){
      ++revision;
      parts={};reading=false;entries=saved?.entries||null;draft=null;
      for(const [id,box] of additional)box.checked=(saved?.voterIds||defaults).includes(id);
    }
    async function read(files){
      if(!files.length)return;
      const ticket=++revision;
      if(entries||files.length>1||parts.jury&&parts.public)parts={};
      entries=null;reading=true;refresh();
      try{
        if(files.length>2)throw new Error('Choose one workbook or two files at a time.');
        const sheets=await Promise.all(files.map(file=>window.ASCSheets.read(file)));
        if(ticket!==revision)return;
        parts={...parts,...api.tables(sheets.flat())};
        reading=false;refresh();
      }catch(e){
        if(ticket!==revision)return;
        reading=false;refresh(e.message);
      }
    }
    $('ascBrowse').addEventListener('click',()=>$('ascFiles').click());
    $('ascFiles').addEventListener('change',e=>{
      const files=Array.from(e.target.files);
      e.target.value='';
      read(files);
    });
    const drop=$('ascDrop');
    drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('dragging');});
    drop.addEventListener('dragleave',()=>drop.classList.remove('dragging'));
    drop.addEventListener('drop',e=>{
      e.preventDefault();drop.classList.remove('dragging');
      read(Array.from(e.dataTransfer.files));
    });
    $('ascAudit').addEventListener('click',()=>{
      if(!draft)return;
      // Use only catalog names and checked numbers in the spreadsheet.
      const columns=draft.contestants.map(c=>c.id);
      const points=values=>columns.map(id=>values[id]||0);
      const rows=[['Presentation ballot',...draft.contestants.map(c=>c.name),'Total'],
        ...draft.voters.map(v=>[v.name,...points(draft.juryVotes[v.id])]),
        ['JURY',...points(draft.juryTotals)],['TELE',...points(draft.televoteTotals)],
        ['FINAL',...columns.map(id=>draft.juryTotals[id]+draft.televoteTotals[id])]];
      for(const row of rows.slice(1))row.push(row.slice(1).reduce((n,p)=>n+p,0));
      const csv=rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n');
      const link=document.createElement('a');
      link.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=UTF-8'}));
      link.download='ASC-vote-breakdown.csv';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    });
    return {load,refresh,settings:()=>draft?.settings};
  }
  return {create};
})();
