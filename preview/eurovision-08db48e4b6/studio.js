window.ESCStudio = (() => {
  'use strict';
  const model=window.ESCStudioModel;
  const get=id=>document.getElementById('ts'+id);
  const el=(tag,cls,label)=>{
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(label)node.textContent=label;
    return node;
  };
  const v2={lv2:'2023 V2 · Liverpool',mv2:'2024 V2 · Malmö',bv2:'2025 V2 · Basel'};
  const choices={
    intro:['Country intro',{asc:'ASC · Map & prism',ribbon:'2023 Ribbons',iris:'2022 Iris',fade:'Fade',none:'Cut',...v2}],
    batch:['1–10 reveal',{asc:'ASC · Chase',rise:'2018 Rise',slide:'2022 Slide',roll:'2021 Roll',...v2}],
    flight:['12 points',{asc:'ASC · Sweep',oslo:'2010 Arc',lisbon:'2018 Glide',telaviv:'2019 Flip',...v2}],
    reaction:['12-point card',{none:'Off',asc:'ASC · Spotlight',bv2:'2025 V2 · Basel'}],
    rank:['Bar movement',{asc:'ASC · Tide',vienna:'2015 Vienna',lisbon:'2018 Lisbon',telaviv:'2019 Tel Aviv',rotterdam:'2021 Rotterdam',turin:'2022 Turin',...v2}],
    lift:['Bar emphasis',{yes:'2021 Lift',no:'Flat'}],
    badge:['Televote',{asc:'ASC · Breaker',lisbon:'2018 Drop',turin:'2022 Slide',rotterdam:'2021 Roll',...v2}],
    layout:['Jury panel',{left:'Left',wide:'Full board',right:'Right'}],
    bars:['Country bars',{asc:'ASC',classic:'Classic',liverpool:'2023 Liverpool',glass:'Glass',...v2}],
    rail:['Point rail',{top:'Top',bottom:'Bottom'}],
    progress:['Progress',{left:'Left',right:'Right'}],
    flags:['Flags',{wide:'2014 Wide',square:'2021 Square',...v2}],
    shape:['Point boxes',{square:'Square',round:'Round',diamond:'Diamond',star:'Star'}],
    bg:['Background',{asc:'ASC · Atlantic City',lisbon:'2018 · Lisbon',stockholm:'2016 · Stockholm',rotterdam:'2021 · Rotterdam',
      turin:'2022 · Turin',oslo:'2010 · Oslo',vienna:'2015 · Vienna',liverpool:'2023 · Liverpool',...v2,custom:'My image'}],
    font:['Lettering',{montserrat:'Montserrat',source:'Source Sans 3',barlow:'Barlow Semi Condensed',basel:'Basel · Inter',...v2}]
  };
  const descriptions={
    bv2:'Hearts and violet bars',mv2:'Map zoom and light beams',lv2:'Ribbons and bold ranks',
    asc:'Stars and Malmö V2 turns',lisbon:'Mint points and a flip',oslo:'Round points and an arc'
  };
  const ranges={
    hold:['Reading time',400,3000,100],inset:['Safe margins',3,10,1],blend:['Gradient strength',0,100,1],
    opacity:['Bar opacity',60,100,1],glow:['Lighting',0,100,1],particles:['Particles',0,100,1]
  };
  const pages={
    motion:['intro','batch','flight','reaction','rank','lift','badge','hold'],
    layout:['layout','rail','progress','inset','bars','flags','shape'],
    style:['bg','image','font','palette','blend','opacity','glow','particles']
  };

  async function readImage(file){
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>16000000)
      throw new Error('Choose a PNG, JPEG or WebP image under 16 MB.');
    const url=URL.createObjectURL(file),image=new Image();
    try{
      image.src=url;
      await image.decode();
      const canvas=document.createElement('canvas');
      const scale=Math.min(1,1920/image.naturalWidth,1080/image.naturalHeight);
      canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
      canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
      for(const q of [.91,.83,.74,.61,.44,.3]){
        const result=canvas.toDataURL('image/jpeg',q);
        if(result.length<=720000)return result;
      }
      throw new Error('Try a smaller background image.');
    }finally{URL.revokeObjectURL(url);}
  }

  function create({catalog,pause,reduced,onApply,lineup}){
    const dialog=document.getElementById('studio'),option=document.getElementById('studioOption');
    let storage;
    try{storage=localStorage;}catch{}
    const state=model.load(storage);
    const draft=()=>state[state.choice];
    const selection=()=>({...state.applied||model.defaults()});
    let tab='presets',scope='all',preview,refresh,saveTimer,version=0,gesture=null;
    const history={A:{back:[],forward:[]},B:{back:[],forward:[]}};
    const changed=new Set();
    // Keep draft autosaves distinct from applying a copy to the contest.
    function saveStatus(saved){
      const status=get('SaveState');
      status.textContent='Draft '+state.choice+' · '+saved;
      status.classList.toggle('ts-error',saved==='Unsaved');
    }
    function useStatus(){
      const current=draft(),applied=state.applied;
      const same=applied&&Object.keys(applied).every(key=>{
        if(key==='name')return (current.name.trim()||'My theme')===applied.name;
        if(key==='image'&&current.bg!=='custom')return true;
        return current[key]===applied[key];
      });
      get('Restore').hidden=!applied;
      get('Restore').disabled=!!same;
      get('Restore').title=applied?'Load '+applied.name+' into draft '+state.choice:'';
      get('Use').title='Apply draft '+state.choice+' to the simulator';
      for(const b of get('Choices').children)b.title='Draft '+b.dataset.slot+' · '+(state[b.dataset.slot].name.trim()||'My theme');
      return same;
    }
    const other=()=>state.choice==='A'?'B':'A';
    const name=()=>{option.textContent='Custom · '+selection().name;};
    name();
    function message(text,error=false){
      const status=get('Message');
      status.classList.toggle('ts-error',error);
      status.textContent=text;
    }
    function persist(){
      clearTimeout(saveTimer);
      if(!changed.size)return true;
      try{
        model.save(storage,state,changed);
        changed.clear();saveStatus('Saved');
        return true;
      }catch{
        saveStatus('Unsaved');
        message('Storage unavailable. Export this draft to keep a copy.',true);
        return false;
      }
    }
    function saveSoon(key=state.choice){
      changed.add(key);
      saveStatus('Saving…');
      useStatus();
      clearTimeout(saveTimer);
      saveTimer=setTimeout(persist,250);
    }
    function buttons(){
      const {back,forward}=history[state.choice];
      get('Undo').disabled=!back.length;
      get('Redo').disabled=!forward.length;
      get('Copy').textContent='Copy '+state.choice+' to '+other();
    }
    function record(control=null){
      if(control&&control===gesture)return;
      gesture=control;
      const {back,forward}=history[state.choice];
      back.push({...draft()});
      if(back.length>30)back.shift();
      forward.length=0;
      buttons();
    }
    function show(text,change=state.choice){
      version++;
      gesture=null;
      redraw();
      preview.render();
      saveSoon(change);
      message(text);
    }
    function travel(direction){
      const {back,forward}=history[state.choice];
      const from=direction==='undo'?back:forward;
      if(!from.length)return;
      (direction==='undo'?forward:back).push(draft());
      state[state.choice]=from.pop();
      show(direction==='undo'?'Undid the last edit.':'Redid the edit.');
    }
    function replace(mix,text){
      record();
      state[state.choice]=mix;
      show(text);
    }
    function edit(key,value,control=null){
      if(value===draft()[key])return;
      version++;
      record(control);
      draft()[key]=value;
      saveSoon();
      if(key==='name')return;
      const help={
        hold:'Reading time sets the pause before the bars move.',
        lift:value==='yes'?'The recipient lifts before moving into place.':'The recipient stays flat during the move.',
        done:'Received is the permanent bar colour after a public award.',
        layout:'Portrait mode stacks the jury panel above the scoreboard.',
        rail:'The 12 flies from this rail to the recipient.',
        hi:'Highlight marks the 12 and the active televote recipient.',
        lo:'Points controls the smaller badges and the jury rail.',
        gradient:'Gradient strength controls how much of this colour appears.',
        reaction:value==='none'?'The jury ends on the scoreboard.':'The recipient appears after the bars settle.'
      };
      message(model.received(draft())!==draft().done?'Received bars use a contrasting shade for readability.':
        help[key]||'Apply theme to use draft '+state.choice+' in your contest.');
      cancelAnimationFrame(refresh);
      if(tab==='motion'&&key!=='hold')preview.motion(key);
      else refresh=requestAnimationFrame(()=>key==='hold'?preview.render():preview.design(key));
    }
    function continuous(input,key,value){
      input.oninput=()=>edit(key,value(),input);
      input.onchange=input.onblur=()=>{gesture=null;};
    }
    function miniature(id,mix){
      const tile=el('span','ts-mini ts-mini-'+id);
      tile.setAttribute('aria-hidden','true');
      for(const key of ['bar','gradient','lo','hi'])tile.style.setProperty('--mini-'+key,mix[key]);
      const previewRows = id==='asc'
        ? [['us-nj','New Jersey','183'],['us-oh','Ohio','171'],['us-ca','California','168']]
        : [['se','Sweden','183'],['no','Norway','171'],['fr','France','168']];
      for(const [i,[flag,country,points]] of previewRows.entries()){
        const row=el('span'),img=el('img');
        img.src=window.ESCStudioScene.flagSource(flag,mix.flags);img.alt='';
        if(id==='lv2')row.append(el('b','','0'+(i+1)));
        row.append(img,el('strong','',country));
        if(i===1)row.append(el('em','','12'));
        row.append(el('i','',points));tile.append(row);
      }
      return tile;
    }
    function gallery(){
      const host=el('div','ts-gallery'),picker=el('div','ts-switch'),list=el('div','ts-list');
      picker.setAttribute('role','group');
      picker.setAttribute('aria-label','Apply preset to');
      const explain=el('p','ts-tip');
      function sync(){
        for(const b of picker.children)b.setAttribute('aria-pressed',b.dataset.scope===scope);
        for(const b of list.children){
          const mix=model.combine(draft(),b.dataset.id,scope);
          b.setAttribute('aria-pressed',Object.keys(mix).every(k=>k==='name'||mix[k]===draft()[k]));
          b.querySelector('small').textContent=scope==='motion'?{
            bv2:'Heart wipe and recipient card',mv2:'Map zoom and folding awards',lv2:'Map and ribbon flight',
            asc:'Malmö V2 turns and map zoom',lisbon:'Rising points and a flip',oslo:'Rolling points and an arc'}[b.dataset.id]:
            scope==='design'?{bv2:'Heart flags and violet bars',mv2:'Gloss flags and light beams',
              lv2:'Bold ranks and yellow totals',asc:'Navy, white stars and a red 12',lisbon:'Ocean blue and mint',oslo:'Round badges and purple bars'}[b.dataset.id]:
            descriptions[b.dataset.id];
        }
        explain.textContent={all:'Start with a preset, then customise any part.',
          motion:'Keep your design and try a different set of animations.',
          design:'Keep your animations and change the layout and style.'}[scope];
      }
      for(const [key,label] of Object.entries({all:'Everything',motion:'Motion only',design:'Design only'})){
        const b=el('button','',label);
        b.dataset.scope=key;b.onclick=()=>{scope=key;sync();};
        picker.append(b);
      }
      for(const id of model.presets){
        const mix=model.preset(id);
        const b=el('button','ts-preset'),title=el('span','ts-details');
        b.dataset.id=id;
        title.append(el('strong','',mix.name),el('small','',descriptions[id]));
        b.append(miniature(id,mix),title);
        b.onclick=()=>{
          if(b.getAttribute('aria-pressed')!=='true'){
            gesture=null;
            record();
            state[state.choice]=model.combine(draft(),id,scope);
            version++;
            get('Name').value=draft().name;
            sync();saveSoon();
          }
          cancelAnimationFrame(refresh);
          preview.replay();
          message(mix.name+' · '+{all:'Full preset',motion:'Motion only',design:'Design only'}[scope]+' in draft '+state.choice+'.');
        };
        list.append(b);
      }
      sync();
      host.append(picker,explain,list,el('p','ts-credit','V2 concepts by Erwin Rietveld'));
      return host;
    }
    function select(key){
      const [title,values]=choices[key];
      const row=el('div','ts-select'),label=el('label','',title),input=el('select');
      input.id='ts-select-'+key;
      label.htmlFor=input.id;
      for(const [value,text] of Object.entries(values)){
        if(value==='custom'&&!draft().image)continue;
        input.add(new Option(text,value));
      }
      input.value=draft()[key];
      input.onchange=()=>edit(key,input.value);
      row.append(label,input);
      if(tab==='motion'){
        const play=el('button','ts-icon');
        play.setAttribute('aria-label','Preview '+title);
        play.title='Preview '+title;
        play.innerHTML='<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M3 1L15 8L3 15Z"/></svg>';
        play.onclick=()=>preview.motion(key,true);
        row.append(play);
      }
      return row;
    }
    function group(key){
      const [title,values]=choices[key],field=el('fieldset','ts-group'),options=el('div','ts-picks');
      field.append(el('legend','',title),options);
      for(const [value,text] of Object.entries(values)){
        const b=el('button','ts-pick');
        b.setAttribute('aria-pressed',draft()[key]===value);
        if(key==='layout'||key==='shape'){
          const tile=el('span','ts-thumb ts-'+key+' ts-'+key+'-'+value);
          tile.setAttribute('aria-hidden','true');
          for(let i=0;i<3;i++)tile.append(el('i'));
          b.append(tile);
        }
        b.append(el('span','',text));
        b.onclick=()=>{
          for(const item of options.children)item.setAttribute('aria-pressed',item===b);
          edit(key,value);
        };
        options.append(b);
      }
      return field;
    }
    function range(key){
      const [title,min,max,step]=ranges[key];
      const label=el('label','ts-range',title),input=el('input'),value=el('span');
      Object.assign(input,{type:'range',min,max,step,value:draft()[key]});
      const show=()=>{value.textContent=key==='hold'?(+input.value/1000).toFixed(1)+' s':input.value+'%';};
      continuous(input,key,()=>{show();return +input.value;});
      show();
      label.append(value,input);
      return label;
    }
    function palette(){
      const field=el('fieldset','ts-group'),row=el('div','ts-colours');
      field.append(el('legend','','Colours'),row);
      for(const [key,title] of Object.entries({bar:'Bar',gradient:'Gradient',done:'Received',lo:'Points',hi:'Highlight'})){
        const pair=el('div'),label=el('label'),input=el('input'),hex=el('input');
        input.type='color';input.value=draft()[key];
        hex.type='text';hex.maxLength=7;hex.spellcheck=false;
        hex.setAttribute('aria-label',title+' hex colour');
        hex.title='Six hexadecimal digits, with or without #';
        hex.value=input.value.slice(1);
        hex.onfocus=()=>hex.select();
        continuous(input,key,()=>{hex.value=input.value.slice(1);return input.value;});
        hex.oninput=()=>{
          const valid=/^#?[0-9a-f]{6}$/i.test(hex.value);
          hex.setAttribute('aria-invalid',!valid);
          if(!valid)return;
          input.value='#'+hex.value.slice(-6);
          edit(key,input.value,hex);
        };
        hex.onblur=()=>{
          if(hex.getAttribute('aria-invalid')==='true')message('Enter six hex digits. Kept the previous '+title.toLowerCase()+' colour.',true);
          hex.removeAttribute('aria-invalid');
          hex.value=input.value.slice(1);gesture=null;
        };
        hex.onkeydown=e=>{if(e.key==='Enter')hex.blur();};
        label.append(input,el('span','',title));
        pair.append(label,hex);
        row.append(pair);
      }
      return field;
    }
    function imagePicker(){
      const row=el('div','ts-images'),file=el('input'),button=el('button','',draft().image?'Replace image':'Add background image');
      file.type='file';file.hidden=true;file.accept='image/jpeg,image/png,image/webp';
      button.onclick=()=>file.click();
      file.onchange=async()=>{
        const source=file.files[0],request=++version;
        if(!source)return;
        message('Preparing background…');
        try{
          const image=await readImage(source);
          if(request!==version)return;
          replace({...draft(),image,bg:'custom'},'Your image is included when you export this background.');
        }catch(error){if(request===version)message(error.message,true);}
        finally{file.value='';}
      };
      row.append(file,button);
      if(draft().image){
        const remove=el('button','','Remove');
        remove.onclick=()=>{
          replace({...draft(),image:'',bg:draft().bg==='custom'?'lisbon':draft().bg},'Removed your background image.');
        };
        row.append(remove);
      }
      return row;
    }
    function renderOptions(reset=true){
      const host=get('Options'),scroll=reset?0:host.scrollTop;
      for(const b of get('Tabs').children)b.setAttribute('aria-pressed',b.dataset.tab===tab);
      const nodes=tab==='presets'?[gallery()]:pages[tab].map(key=>{
        if(['layout','shape','rail','progress'].includes(key))return group(key);
        if(ranges[key])return range(key);
        if(key==='image')return imagePicker();
        if(key==='palette')return palette();
        return select(key);
      });
      if(tab==='motion')nodes.unshift(el('p','ts-tip','Pick an animation to try it. Press ▶ to replay that scene.'));
      host.replaceChildren(...nodes);
      host.scrollTop=scroll;
    }
    function redraw(){
      cancelAnimationFrame(refresh);
      for(const b of get('Choices').children)b.setAttribute('aria-pressed',b.dataset.slot===state.choice);
      get('Name').value=draft().name;
      buttons();useStatus();renderOptions(false);
    }
    async function importFile(file){
      if(!file)return;
      const request=++version;
      try{
        if(file.size>740000)throw new Error('Choose a mix under 740 KB.');
        const mix=model.decode(await file.text());
        if(request!==version)return;
        replace(mix,'Imported into draft '+state.choice+'. Undo restores your previous draft.');
      }catch(error){if(request===version)message(error instanceof SyntaxError?'Choose a valid Theme Studio JSON file.':error.message,true);}
    }
    function init(){
      preview=window.ESCStudioPreview.create(catalog,draft,reduced,lineup);
      for(const b of get('Tabs').children)b.onclick=()=>{
        tab=b.dataset.tab;
        renderOptions();
        message({motion:'Preview any animation with its play button.',style:'Choose a colour or enter its six-digit hex code.',
          presets:'Apply a whole preset or just its motion or design.',layout:'Use the phone button to check the portrait layout.'}[tab]);
      };
      for(const b of get('Choices').children)b.onclick=()=>{
        if(state.choice===b.dataset.slot)return;
        state.choice=b.dataset.slot;
        show('Comparing draft '+state.choice+' at the same point in the reveal.','choice');
      };
      continuous(get('Name'),'name',()=>{
        const input=get('Name');
        const clean=input.value.replace(/[<>\x00-\x1f\x7f]/g,'');
        if(input.value!==clean)input.value=clean;
        return input.value;
      });
      get('Restore').onclick=()=>{
        if(state.applied)replace({...state.applied},'Loaded the last applied theme. Undo returns to your previous draft.');
      };
      get('Reset').onclick=()=>replace(model.defaults(state.choice),'Draft reset. Undo restores your last edit.');
      get('Undo').onclick=()=>travel('undo');
      get('Redo').onclick=()=>travel('redo');
      get('Copy').onclick=()=>{
        const mix={...draft()};
        state.choice=other();
        changed.add('choice');
        replace(mix,'Now editing the copy in '+state.choice+'. Undo restores the previous draft here.');
      };
      dialog.addEventListener('keydown',e=>{
        if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!e.target.matches('input[type="text"]')){
          e.preventDefault();travel(e.shiftKey?'redo':'undo');
        }
        if(e.key==='Escape'&&dialog.classList.contains('ts-expanded')){
          e.preventDefault();get('Full').click();
        }
      });
      get('Use').onclick=()=>{
        version++;
        state.applied=model.publication(draft());
        changed.add('applied');
        changed.add('choice');
        changed.add(state.choice);
        name();
        const saved=persist();
        dialog.close();
        onApply();
        if(!saved)document.getElementById('status').textContent='Theme applied for this session. Export a copy to keep it.';
      };
      get('Export').onclick=()=>{
        const mix=model.publication(draft());
        const blob=new Blob([model.encode(mix)],{type:'application/json'});
        const link=el('a');
        link.href=URL.createObjectURL(blob);
        link.download=(mix.name.replace(/[^\p{L}\p{N} -]/gu,'').trim()||'Eurovision theme')+'.json';
        link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
        message('Import the JSON file in Theme Studio to use this mix on another device.');
      };
      get('Load').onclick=()=>get('Open').click();
      get('Open').onchange=e=>{importFile(e.target.files[0]);e.target.value='';};
      dialog.addEventListener('dragover',e=>e.preventDefault());
      dialog.addEventListener('drop',e=>{e.preventDefault();importFile(e.dataTransfer.files[0]);});
      get('Close').onclick=()=>dialog.close();
      window.addEventListener('pagehide',persist);
      document.addEventListener('visibilitychange',()=>{if(document.hidden)persist();});
      dialog.onclose=()=>{
        version++;
        cancelAnimationFrame(refresh);
        preview.close();persist();
        dialog.classList.remove('ts-expanded');
        get('Full').setAttribute('aria-pressed','false');
      };
    }
    function open(){
      pause();
      if(!preview)init();
      redraw();
      saveStatus(changed.size?'Unsaved':storage?'Saved locally':'Session only');
      message(useStatus()?'This draft matches your last applied theme.':
        state.applied?'Last applied · '+state.applied.name+' · Apply to update your contest.':
        'Compare drafts A and B. Apply theme to use one in your contest.');
      dialog.showModal();preview.open();
    }
    document.getElementById('studioButton').addEventListener('click',open);
    document.getElementById('setupStudio').addEventListener('click',open);
    return {selection};
  }
  return {create};
})();
