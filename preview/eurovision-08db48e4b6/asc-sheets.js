// Read score sheets locally. The caller handles headers, totals and scoring.
(function(factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else window.ASCSheets=factory();
})(function(){
  'use strict';
  const MB=1024*1024, maxFile=8*MB, maxRows=4096, maxCols=256, maxCells=250000;
  const large='This sheet is too large. Export just the vote tables as CSV.';
  const damaged='Cannot read this Excel workbook. Save a fresh .xlsx or export the tabs as CSV.';
  const check=(valid,message=damaged)=>{if(!valid)throw new Error(message)};

  function parseDelimited(text,delimiter){
    check(text.length<=maxFile,large);
    text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
    const hint=/^sep=([,;\t])\n/i.exec(text);
    if(hint){delimiter=hint[1];text=text.slice(hint[0].length)}
    // Count separators outside quotes. Blank title rows and commas in song
    // names are common when pasting a tab-delimited range from Sheets.
    if(!delimiter){
      const counts=new Map([['\t',0],[',',0],[';',0]]);
      let quoted=false, lines=0;
      for(let i=0;i<text.length&&lines<30;i++){
        const ch=text[i];
        if(ch==='"')quoted=!quoted;
        else if(!quoted&&ch==='\n')lines++;
        else if(!quoted&&counts.has(ch))counts.set(ch,counts.get(ch)+1);
      }
      delimiter=[...counts].sort((a,b)=>b[1]-a[1])[0][0];
    }
    const rows=[];
    let row=[],start=0,cells=0,quoted=false;
    for(let i=0;i<=text.length;i++){
      const ch=text[i];
      if(ch==='"'&&(quoted||i===start)){
        if(quoted&&text[i+1]==='"'){i++;continue}
        quoted=!quoted;
      }
      if(i===text.length)check(!quoted,'A quoted field was left open. Export the sheet again.');
      if(quoted||(i<text.length&&ch!==delimiter&&ch!=='\n'))continue;
      if(i===text.length&&start===i&&!row.length)break;
      let value=text.slice(start,i);
      if(value.startsWith('"')){
        check(value.trimEnd().endsWith('"'),'Unexpected text after a quoted field. Check the file delimiter.');
        value=value.trimEnd().slice(1,-1).replace(/""/g,'"');
      }
      check(row.length<maxCols&&rows.length<maxRows&&++cells<=maxCells,large);
      row.push(value);
      if(ch!==delimiter){rows.push(row);row=[]}
      start=i+1;
    }
    return rows;
  }

  function decode(bytes){
    const encoding=bytes[0]===255&&bytes[1]===254?'utf-16le':bytes[0]===254&&bytes[1]===255?'utf-16be':'utf-8';
    try{return new TextDecoder(encoding,{fatal:true}).decode(bytes)}
    catch{throw new Error('Save the spreadsheet as .xlsx or a UTF-8 CSV.')}
  }

  // Raw DEFLATE doesn't verify the ZIP member's checksum. A damaged score
  // can otherwise look like a valid number even after successful decoding.
  const crcTable=Uint32Array.from({length:256},(_,n)=>{
    for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);
    return n;
  });
  function checksum(data){
    let crc=0xffffffff;
    for(const b of data)crc=(crc>>>8)^crcTable[(crc^b)&255];
    return ~crc>>>0;
  }

  // Index only the central directory. Never extract files to disk, fetch
  // relationships, or inflate embedded pictures, macros or other objects.
  function archive(bytes){
    const view=new DataView(bytes.buffer),u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true);
    let end=bytes.length-22;
    while(end>=0&&end>=bytes.length-65557&&u32(end)!==0x06054b50)end--;
    check(end>=0&&u32(end)===0x06054b50&&end+22+u16(end+20)===bytes.length);
    const files=new Map(),count=u16(end+10);
    check(count<=2048,large);
    let offset=u32(end+16),budget=24*MB;
    for(let i=0;i<count;i++){
      check(offset+46<=end&&u32(offset)===0x02014b50);
      const start=offset+46,next=start+u16(offset+28);
      check(next<=end);
      const path=decode(bytes.subarray(start,next));
      check(!files.has(path));
      files.set(path,offset);
      offset=next+u16(offset+30)+u16(offset+32);
    }
    return async path=>{
      const at=files.get(path);
      check(at!==undefined);
      const local=u32(at+42),method=u16(at+10),size=u32(at+24);
      check(local+30<=end&&u32(local)===0x04034b50&&!(u16(at+8)&1));
      const start=local+30+u16(local+26)+u16(local+28),stop=start+u32(at+20);
      check(stop<=end&&(method===0||method===8));
      check(size<=maxFile&&(budget-=size)>=0,large);
      let data=bytes.subarray(start,stop);
      if(method===8){
        let inflate;
        try{inflate=new DecompressionStream('deflate-raw')}
        catch{throw new Error('This browser cannot open .xlsx files. Export the tabs as CSV.')}
        const reader=new Blob([data]).stream().pipeThrough(inflate).getReader();
        data=new Uint8Array(size);
        let used=0;
        try{
          for(;;){
            const {value,done}=await reader.read();
            if(done)break;
            if(used+value.length>size){await reader.cancel();throw new Error(damaged)}
            data.set(value,used);
            used+=value.length;
          }
        }catch{throw new Error(damaged)}
        check(used===size);
      }
      check(data.length===size&&checksum(data)===u32(at+16));
      const xml=decode(data);
      check(!/<!DOCTYPE/i.test(xml));
      const doc=new DOMParser().parseFromString(xml,'application/xml');
      check(!nodes(doc,'parsererror').length);
      return doc;
    };
  }

  const nodes=(element,tag)=>element.getElementsByTagNameNS('*',tag);
  const textOf=cell=>[...nodes(cell,'t')].filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('');
  function valueOf(cell,strings){
    const type=cell.getAttribute('t');
    if(type==='inlineStr')return textOf(cell);
    // A formula is never evaluated. Without a saved result it is blank.
    const value=nodes(cell,'v')[0]?.textContent??'';
    if(value==='')return '';
    if(type==='s'){check(strings[value]!==undefined&&/^\d+$/.test(value));return strings[value]}
    if(!type||type==='n'){check(Number.isFinite(+value));return +value}
    return value;
  }
  async function workbook(bytes){
    const xml=archive(bytes);
    const book=await xml('xl/workbook.xml'),rels=await xml('xl/_rels/workbook.xml.rels');
    const paths=new Map();
    let strings=[];
    for(const rel of nodes(rels,'Relationship')){
      const kind=rel.getAttribute('Type')?.split('/').pop();
      if(!['worksheet','sharedStrings'].includes(kind)||rel.getAttribute('TargetMode')==='External')continue;
      const target=rel.getAttribute('Target');
      check(target&&!target.includes('..'));
      const path=target.startsWith('/')?target.slice(1):'xl/'+target.replace(/^\.\//,'');
      if(kind==='sharedStrings')strings=Array.from(nodes(await xml(path),'si'),textOf);
      else paths.set(rel.getAttribute('Id'),path);
    }
    const result=[];
    let cells=0;
    for(const sheet of nodes(book,'sheet')){
      const path=paths.get([...sheet.attributes].find(a=>a.localName==='id')?.value);
      if(!path)continue; // Skip chart tabs.
      const rows=[],uncached=new Set();
      for(const node of nodes(await xml(path),'row')){
        const number=Number(node.getAttribute('r')||rows.length+1);
        check(Number.isInteger(number)&&number>rows.length);
        check(number<=maxRows,large);
        while(rows.length<number)rows.push([]);
        const row=rows[number-1];
        for(const cell of nodes(node,'c')){
          const ref=cell.getAttribute('r');
          let col=row.length+1;
          if(ref){
            const match=/^([A-Z]+)(\d+)$/.exec(ref);
            check(match&&+match[2]===number);
            col=0;
            for(const c of match[1])col=26*col+c.charCodeAt(0)-64;
          }
          check(col>row.length);
          cells+=col-row.length;
          check(col<=maxCols&&cells<=maxCells,large);
          while(row.length<col-1)row.push('');
          const value=valueOf(cell,strings);
          if(value===''&&nodes(cell,'f').length)uncached.add(col-1);
          row.push(value);
        }
      }
      result.push({name:sheet.getAttribute('name'),rows,uncached});
    }
    check(result.length,'No worksheets found. Export the vote tables as CSV.');
    return result;
  }

  async function read(file){
    check(file.size<=maxFile,large);
    const bytes=new Uint8Array(await file.arrayBuffer()),name=file.name;
    if(/\.xlsx$/i.test(name))return workbook(bytes);
    check(/\.(csv|txt|tsv)$/i.test(name),'Choose an .xlsx, .csv or .tsv file.');
    return [{name,rows:parseDelimited(decode(bytes),/\.tsv$/i.test(name)?'\t':undefined)}];
  }
  return {read,parseDelimited};
});
