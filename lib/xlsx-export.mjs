// Minimal OOXML workbook writer (uncompressed ZIP). Inline strings are never formulas.
const enc=new TextEncoder();
const xml=s=>String(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g,"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const header='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
function col(n){let s="";for(n++;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s}
function sheet(rows){
 return header+'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+rows.map((r,i)=>'<row r="'+(i+1)+'">'+r.map((v,j)=>{
 const a=col(j)+(i+1);
 return typeof v==="number"&&Number.isFinite(v)?'<c r="'+a+'"><v>'+v+'</v></c>':'<c r="'+a+'" t="inlineStr"><is><t xml:space="preserve">'+xml(v??"")+'</t></is></c>';
 }).join("")+'</row>').join("")+'</sheetData></worksheet>'
}
function crc32(bytes){let c=0xffffffff;for(const b of bytes){c^=b;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0}
function bytes(size){return new Uint8Array(size)}
export function zip(files){
 const local=[],central=[];let offset=0;
 for(const [path,content] of files){
  const name=enc.encode(path),data=content instanceof Uint8Array?content:enc.encode(content),crc=crc32(data);
  const l=bytes(30+name.length);const lv=new DataView(l.buffer);lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint32(14,crc,true);lv.setUint32(18,data.length,true);lv.setUint32(22,data.length,true);lv.setUint16(26,name.length,true);l.set(name,30);
  const c=bytes(46+name.length);const cv=new DataView(c.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint32(42,offset,true);c.set(name,46);
  local.push(l,data);central.push(c);offset+=l.length+data.length;
 }
 const size=central.reduce((n,c)=>n+c.length,0),end=bytes(22),ev=new DataView(end.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,files.length,true);ev.setUint16(10,files.length,true);ev.setUint32(12,size,true);ev.setUint32(16,offset,true);
 const out=bytes(offset+size+end.length);let pos=0;for(const b of [...local,...central,end]){out.set(b,pos);pos+=b.length}return out;
}
export function createWorkbook(sheets){
 if(!Array.isArray(sheets)||!sheets.length||sheets.length>10)throw Error("Invalid workbook");
 const names=new Set();for(const s of sheets){if(!s.name||s.name.length>31||/[\\/\[\]*?:]/.test(s.name)||names.has(s.name))throw Error("Invalid worksheet name");names.add(s.name);if(!Array.isArray(s.rows)||s.rows.length>100000)throw Error("Workbook is too large")}
 const base="http://schemas.openxmlformats.org/";
 const rs=base+"package/2006/relationships",dc=base+"officeDocument/2006/relationships";
 const parts=sheets.map((s,i)=>["xl/worksheets/sheet"+(i+1)+".xml",sheet(s.rows)]);
 const files=[
  ["[Content_Types].xml",header+'<Types xmlns="'+base+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+parts.map(([p])=>'<Override PartName="/'+p+'" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join("")+'</Types>'],
  ["_rels/.rels",header+'<Relationships xmlns="'+rs+'"><Relationship Id="rId1" Type="'+dc+'/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
  ["xl/workbook.xml",header+'<workbook xmlns="'+base+'spreadsheetml/2006/main" xmlns:r="'+dc+'"><sheets>'+sheets.map((s,i)=>'<sheet name="'+xml(s.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join("")+'</sheets></workbook>'],
  ["xl/_rels/workbook.xml.rels",header+'<Relationships xmlns="'+rs+'">'+parts.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+dc+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join("")+'</Relationships>'],
  ...parts
 ];
 return zip(files);
}
