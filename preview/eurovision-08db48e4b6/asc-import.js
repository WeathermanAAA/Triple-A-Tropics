// Convert the two score tables into a replay. Only song labels, catalog IDs
// and checked totals are retained. The workbook never becomes executable.
(function(root,factory){
  if(typeof module==='object' && module.exports)module.exports=factory(require('./asc-ballots.js'));
  else root.ASCImport=factory(root.ASCBallots);
})(typeof globalThis!=='undefined'?globalThis:this,function(ballots){
  'use strict';
  const check=(condition,message)=>{if(!condition)throw new Error(message);};
  const text=v=>String(v??'').trim();
  const key=v=>text(v).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'');
  const types={jury:'jury',juries:'jury',juryvote:'jury',tele:'public',televote:'public',public:'public',publicvote:'public'};
  const labels={jury:'Jury',public:'Public'};
  const sum=values=>values.reduce((a,b)=>a+b,0);
  function number(value,where){
    const raw=text(value);
    check(/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.0+)?$/.test(raw),where+' needs a whole, nonnegative score. Use 0 for no points.');
    const n=Number(raw.replace(/,/g,''));
    check(Number.isSafeInteger(n)&&n<=1000000,where+' is outside the supported range.');
    return n;
  }
  function table({name,rows,uncached}){
    const tab=text(name).toLowerCase().split(/[^a-z]+/).map(w=>Object.hasOwn(types,w)&&types[w]).find(Boolean);
    for(let i=0;i<Math.min(rows.length,60);i++){
      const h=rows[i].map(key);
      let col=h.findIndex(v=>Object.hasOwn(types,v));
      const type=col<0?tab:types[h[col]];
      if(!type)continue;
      if(col<0)col=h.findIndex(v=>['state','country','delegation','entrant','finalist'].includes(v));
      if(col<0||!h.slice(col+1).some(Boolean))continue;
      const total=h.findIndex((v,j)=>j>col&&['total','totalpoints','points','jurytotal','teletotal','publictotal'].includes(v));
      const data=rows.slice(i+1).filter(r=>r.some(v=>text(v)));
      const width=data.reduce((n,row)=>Math.max(n,row.findLastIndex(v=>text(v))+1),h.findLastIndex(Boolean)+1);
      // An entire weight column may be blank when a workbook has never
      // calculated its formulas. Never silently drop one of those weights.
      if(uncached)for(const k of uncached){
        if(k>col&&(total<0||k<total)&&!data.some(row=>text(row[k])))throw new Error(
          labels[type]+' column '+(k+1)+' has unsaved formula results. Recalculate and save the workbook, or export as CSV.');
      }
      const end=total<0?width:total;
      // Blank column headings are intentional in the weighted TELE table.
      // Count each physical input column once, even with repeated values.
      const columns=[];
      for(let j=col+1;j<end;j++){
        if(h[j]||data.some(r=>text(r[j])))columns.push(j);
      }
      const entries=[],checks=columns.map(()=>0);
      let footer=false;
      const title=h.findIndex(v=>['song','artisttitle','artistsong','entry','title'].includes(v));
      for(let j=i+1;j<rows.length;j++){
        const r=rows[j],raw=text(r[col]),where=labels[type]+' row '+(j+1);
        if(!r.some(v=>text(v)))continue;
        const hasScores=columns.some(k=>text(r[k]))||total>=0&&text(r[total]);
        if(!raw&&!hasScores&&!r.slice(0,col).some(v=>text(v)))continue;
        const isSum=['total','totals','grandtotal','sum'].includes(key(raw))||
          (!raw && !r.slice(0,col).some(v=>text(v)&&!['total','sum','totals'].includes(key(v))));
        check(!footer,where+' appears after the totals row. Keep one table per tab.');
        if(isSum){
          check(entries.length&&(!raw||hasScores),where+' is missing a delegation or its points.');
          columns.forEach((k,c)=>{
            if(text(r[k]))check(number(r[k],where)===checks[c],where+' has the wrong sum in column '+(k+1)+'.');
          });
          if(total>=0&&text(r[total]))check(number(r[total],where)===sum(entries.map(e=>e.points)),where+' has the wrong grand total.');
          footer=true;
          continue;
        }
        check(raw&&raw.length<=100,where+' needs a delegation name.');
        const parts=columns.map((k,c)=>{
          const points=number(r[k],where+' ('+raw+'), column '+(k+1));
          checks[c]+=points;
          return points;
        });
        const given=total>=0&&text(r[total])?number(r[total],where+' total'):null;
        check(parts.length||given!==null,where+' has no points.');
        const points=parts.length?sum(parts):given;
        check(given===null||given===points,where+' ('+raw+') adds to '+points+' but TOTAL says '+given+'.');
        const song=text(r[title>=0?title:col-1]);
        entries.push({name:raw,song:title<0&&/^\d+$/.test(song)?'':song,points});
      }
      check(entries.length,labels[type]+' has no entries.');
      return {type,name:text(name),entries,state:h[col]==='state',columns:columns.length};
    }
    return null;
  }

  function tables(sheets){
    const out={};
    for(const sheet of sheets){
      const part=table(sheet);
      if(!part)continue;
      check(!out[part.type],'Found two '+labels[part.type].toLowerCase()+' tables. Choose one per round.');
      out[part.type]=part;
    }
    check(Object.keys(out).length,'No vote table found. Label the delegation columns JURY and TELE.');
    return out;
  }
  const extended=[{id:'gb-eng',name:'England'},{id:'gb-wls',name:'Wales'}];
  const aliases={northmacedonia:'mk',macedonia:'mk',turkey:'tr',columbia:'co',usa:'us',unitedstatesofamerica:'us',
    uk:'gb',czechia:'cz',ivorycoast:'ci',dc:'us-dc',washingtondc:'us-dc',districtofcolumbia:'us-dc',
    usvi:'vi',usvirginislands:'vi',northernmarianas:'mp',cnmi:'mp'};
  const extras=['us-dc','pr','gu','vi','as','mp'];
  function registry(data){
    // Deliberately discard the 2016 contestant credits and places.
    return new Map([...data.catalog,...extended].map(({id,name})=>[id,{id,name:id==='mk'?'North Macedonia':name}]));
  }
  function defaultVoters(data){
    return [...data.catalog.filter(c=>c.id.startsWith('us-')&&c.id!=='us-dc').map(c=>c.id),...extras.slice(0,4)];
  }
  function match(data,{jury,public:tele}){
    check(jury&&tele,'Choose both the JURY and TELE sheets.');
    const names=new Map(),states=new Map(),codes=new Map();
    for(const {id,name} of [...data.catalog,...extended]){
      if(id.startsWith('us-')){
        states.set(key(name),id);
        states.set(key(id),id);
        codes.set(id.slice(3),id);
      }else names.set(key(name),id);
    }
    // Georgia can be a U.S. state or a country. Infer context from both
    // tables. Explicit US-GA or a State column is also accepted.
    const isState=jury.state||tele.state||jury.entries.some(({name})=>{
      const k=key(name);
      return states.has(k)&&!names.has(k);
    });
    function resolve(part){
      const found=new Map();
      for(const row of part.entries){
        const k=key(row.name);
        const id=(isState&&(states.get(k)||codes.get(k)))||names.get(k)||states.get(k)||
          (Object.hasOwn(aliases,k)&&aliases[k])||codes.get(k);
        check(id,labels[part.type]+' has an unknown delegation “'+row.name+'”. Use a full state or country name.');
        check(!found.has(id),labels[part.type]+' lists '+row.name+' twice.');
        found.set(id,row);
      }
      return found;
    }
    const a=resolve(jury),b=resolve(tele);
    for(const [id,row] of b)check(a.has(id),'JURY is missing '+row.name+'.');
    return Array.from(a,([id,row])=>{
      const other=b.get(id);
      check(other,'TELE is missing '+row.name+'.');
      return {id,song:row.song||other.song,jury:row.points,public:other.points};
    });
  }

  function create(data,options){
    const catalog=registry(data),voterIds=options.voterIds||defaultVoters(data);
    const pool=new Set([...defaultVoters(data),...extras]);
    check(Array.isArray(voterIds)&&voterIds.length===54&&new Set(voterIds).size===54&&voterIds.every(id=>pool.has(id)&&catalog.has(id)),
      'Choose 54 distinct U.S. delegations for the jury presentation.');
    const juryOrder=options.juryOrder||'original';
    check(['original','suspense','super-suspense'].includes(juryOrder),'Unknown voting order.');
    check(Array.isArray(options.entries)&&options.entries.length>=2&&options.entries.length<=300,'Use 2 to 300 finalists.');
    const seen=new Set();
    const entries=options.entries.map(({id,song,jury,public:tele})=>{
      check(catalog.has(id)&&!seen.has(id),'Each entry must have a unique delegation.');
      seen.add(id);
      check(typeof song==='string'&&song.length<=300,'Song labels can have up to 300 characters.');
      return {id,song,jury:number(jury,'Jury points'),public:number(tele,'Public points')};
    });
    const contestants=entries.map(({id,song},i)=>({...catalog.get(id),song,runningOrder:i+1}));
    const juryTotals=Object.fromEntries(entries.map(e=>[e.id,e.jury]));
    const televoteTotals=Object.fromEntries(entries.map(e=>[e.id,e.public]));
    const juryVotes=ballots.allocate(juryTotals,voterIds);
    // Fail closed before a partial show can replace a valid contest.
    const actual=Object.fromEntries(entries.map(e=>[e.id,0]));
    for(const id of voterIds){
      const votes=Object.entries(juryVotes[id]);
      check(votes.filter(([,p])=>p===12).length===1&&votes.every(([to,p])=>to!==id&&seen.has(to)&&Number.isInteger(p)&&p>0&&p<=12),
        'Cannot present these totals as 54 valid ballots.');
      for(const [to,p] of votes)actual[to]+=p;
    }
    check(entries.every(e=>actual[e.id]===e.jury),'Generated ballots could not reproduce the jury totals.');
    return {mode:'upload',format:'split',seed:'asc-upload',contestants,voters:voterIds.map(id=>catalog.get(id)),
      settings:{mode:'upload',juryOrder,entries,voterIds:[...voterIds]},publicOrderRule:'jury-ascending',
      juryVotes,juryTotals,televoteTotals};
  }
  return Object.freeze({tables,match,create,defaultVoters,extras});
});
