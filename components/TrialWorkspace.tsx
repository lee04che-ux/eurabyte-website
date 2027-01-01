"use client";
import {useEffect,useState,useMemo} from "react";
import Link from "next/link";
import {supabaseBrowser} from "@/lib/supabaseBrowser";
export function WorkspaceSignOut(){const [error,setError]=useState("");return <><button type="button" onClick={async()=>{try{const {error}=await supabaseBrowser().auth.signOut({scope:"local"});if(error)throw error;window.location.reload();}catch{setError("Unable to sign out. Please try again.");}}}>Sign out</button>{error&&<p role="alert">{error}</p>}</>;}
import {ArrowLeft,Download,Plus,RotateCcw,CheckCircle2,ArrowUpRight} from "lucide-react";
import {tasks,workSummary} from "@/lib/work-queue";
import {today,example,validate,type Fields,type Module,type Result,type Row} from "@/lib/workspace";
import {tenantHostname} from "@/lib/subscriptions";
import Reports from "./Reports";
import InvoiceDocument from "./InvoiceDocument";
import {sampleRows,detailColumns,lineSchemaFor} from "@/lib/workspace-ui";
import {editableRows,encodeRows} from "@/lib/line-items.mjs";
import {createWorkbook} from "@/lib/xlsx-export.mjs";
import LineItemEditor from "./LineItemEditor";
import BusinessLogoField from "./BusinessLogoField";
import s from "./TrialWorkspace.module.css";

// Read only the tabular data in EURABYTE workbooks, entirely on this device.
async function readTables(file:File):Promise<string[][][]>{
 const limit=8*1024*1024;
 if(!/\.xlsx$/i.test(file.name)||file.size>limit)throw Error("Choose an .xlsx export up to 8 MB.");
 const bytes=new Uint8Array(await file.arrayBuffer()),view=new DataView(bytes.buffer);
 const u16=(i:number)=>view.getUint16(i,true),u32=(i:number)=>view.getUint32(i,true);
 const decoder=new TextDecoder("utf-8",{fatal:true});
 const end=bytes.length-22;
 if(end<0||u32(end)!==0x06054b50||u16(end+10)>128)throw Error("Choose an unencrypted Excel workbook.");
 let pos=u32(end+16),remaining=limit;
 const docs=new Map<string,Document>();
 for(let i=0;i<u16(end+10);i++){
  if(u32(pos)!==0x02014b50)throw Error("Invalid workbook index.");
  const method=u16(pos+10),size=u32(pos+20),length=u32(pos+24),local=u32(pos+42),n=u16(pos+28);
  const name=decoder.decode(bytes.subarray(pos+46,pos+46+n)),crc=u32(pos+16);
  pos+=46+n+u16(pos+30)+u16(pos+32);
  if(!/^xl\/(workbook|sharedStrings|worksheets\/sheet[1-5])\.xml$/.test(name))continue;
  if(docs.has(name)||length>remaining||u32(local)!==0x04034b50||![0,8].includes(method))throw Error("Unsupported or oversized worksheet.");
  remaining-=length;
  const start=local+30+u16(local+26)+u16(local+28);
  if(start+size>end)throw Error("Incomplete worksheet.");
  const packed=bytes.slice(start,start+size);
  let raw:Uint8Array=packed;
  if(method===8){
   const reader=new Blob([packed]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
   raw=new Uint8Array(length);let offset=0;
   for(;;){const chunk=await reader.read();if(chunk.done)break;
    if(offset+chunk.value.length>length){await reader.cancel();throw Error("Invalid workbook size.")}
    raw.set(chunk.value,offset);offset+=chunk.value.length}
   if(offset!==length)throw Error("Incomplete workbook.");
  }
  let checksum=0xffffffff;
  for(let idx=0;idx<raw.length;idx++){const b=raw[idx];checksum^=b;for(let k=0;k<8;k++)checksum=(checksum>>>1)^((checksum&1)?0xedb88320:0)}
  if(length!==raw.length||((checksum^0xffffffff)>>>0)!==crc)throw Error("Damaged workbook.");
  const xml=decoder.decode(raw);
  if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error("Unsupported workbook XML.");
  const doc=new DOMParser().parseFromString(xml,"application/xml");
  if(doc.querySelector("parsererror"))throw Error("Invalid Excel XML.");
  docs.set(name,doc);
 }
 const names=Array.from(docs.get("xl/workbook.xml")?.querySelectorAll("sheet")??[],s=>s.getAttribute("name"));
 if(names[0]!=="Records"||names[names.length-1]!=="Results"||names.length>5)throw Error("Use a workbook exported from this product.");
 const values=Array.from(docs.get("xl/sharedStrings.xml")?.querySelectorAll("si")??[],s=>s.textContent||"");
 return names.slice(0,-1).map((name,i)=>{
  if(name!==["Records","Line items","Charges","Additional taxes"][i])throw Error("Keep the original sheet order.");
  const doc=docs.get("xl/worksheets/sheet"+(i+1)+".xml");
  if(!doc||doc.querySelector("f"))throw Error("Keep the original sheets and paste values only, without formulas.");
  const rows=Array.from(doc.querySelectorAll("sheetData > row"));
  if(rows.length>15001)throw Error("Split this workbook into smaller files.");
  return rows.map(row=>{
   const cells:string[]=[];
   for(const cell of Array.from(row.querySelectorAll("c"))){
    const ref=cell.getAttribute("r")?.match(/^([A-Z]{1,2})\d+$/)?.[1];
    if(!ref)throw Error("Invalid cell reference.");
    const col=Array.from(ref).reduce((a,c)=>a*26+c.charCodeAt(0)-64,0)-1;
    if(col>100)throw Error("Too many columns.");
    const t=cell.getAttribute("t"),v=cell.querySelector("v")?.textContent??"";
    if(t==="e"||t==="s"&&values[Number(v)]===undefined)throw Error("Correct Excel cell errors before import.");
    cells[col]=t==="s"?values[Number(v)]:t==="inlineStr"?cell.querySelector("is")?.textContent??"":v;
   }
   return cells;
  }).filter(row=>row.some(Boolean));
 });
}
type PaidWorkspace={id:string;subdomain:string;businessName:string;environment:"sandbox"|"paypal_sandbox"|"live"|"trial"};
function emptyFields(m:Module):Fields{return Object.fromEntries(m.fields.map(f=>[f.key,f.kind==="select"&&f.required?f.key==="permission"?"":f.key==="currency"?"INR":f.options[0]??"": ""]))}
export default function TrialWorkspace({module:m,workspace,profile={},initialRows=[]}:{profile?:Fields;module:Module;workspace?:PaidWorkspace;initialRows?:Row[]}){
 const live=!!workspace;
 function defaults(){const values=emptyFields(m);
 for(const key of ["discount","logged","completion","actual","reserved","break"])if(key in values)values[key]="0";
 if("discountMode" in values)values.discountMode="Percentage";
 if("taxMode" in values)values.taxMode="Exclusive";
 if("currency" in values&&m.fields.find(f=>f.key==="currency")?.options.includes(profile.currency))values.currency=profile.currency;
 if(["quote","billing"].includes(m.id))for(const k of ["seller","logo","sellerAddress","taxName","taxId","tax","currency","notes"])if(typeof profile[k]==="string"&&profile[k])values[k]=profile[k];return values}
 const [rows,setRows]=useState<Row[]>(initialRows);
 const [data,setData]=useState<Fields>(()=>live?defaults():example(m));
 const [status,setStatus]=useState(m.statuses[0]);
 const [editing,setEditing]=useState<string|null>(null);
 const [result,setResult]=useState<Result|null>(null);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [search,find]=useState(""),[stage,filter]=useState(""),[dirty,mark]=useState(false);
 const [dateOnly,onDate]=useState(""),[schedule,sortDates]=useState(false);
 const sales=useMemo(()=>{
 const totals=new Map<string,number>();
 if(m.id==="insight")for(const row of rows){const c=row.data.currency||"INR";totals.set(c,(totals.get(c)||0)+Number(row.data.sales))}
 return Array.from(totals,([currency,total])=>currency+" "+total.toLocaleString("en-IN",{maximumFractionDigits:2})).join(" · ");
 },[m.id,rows]);
 const [heading,noun,queueName,needsWork]=tasks[m.id];
 const [focusOnly,focus]=useState(false);
 const day=today();
 const details=useMemo(()=>new Map(rows.map(row=>{
  const d=row.data;
  let priority=false,summary="";let metrics:Result["metrics"]={},blocked=true;
  try{const checked=validate(m,d,row.status,m.id==="chat"?rows:[],row.id).result;priority=needsWork(row,checked,day);summary=workSummary(m.id,row,checked);metrics=checked.metrics;blocked=checked.blocked}catch{return [row.id,{date:"",time:"",info:"Review saved fields",priority:true,summary:"Check record"}] as const}
  const date=String(metrics["Due date"]||d.next||d.due||d.delivery||d.valid||d.warranty||d.date||d.last||d.purchased||"");
  const time=d.time||(["book","time","team"].includes(m.id)?d.start:"");
  const fields:Record<string,string[]>={
   order:["customer","currency"],quote:["customer","currency"],billing:["customer","currency"],pay:["customer","currency"],procure:["item","qty","currency"],
   lead:["contact","owner","fit"],follow:["stage","channel"],review:["service","rating"],retain:["segment"],connect:["phone"],chat:["kind","owner"],
   book:["resource","duration"],team:["role","end"],stock:["item","location"],insight:["currency"],web:["owner"],social:["channel"],voice:["urgency","owner"],
   expense:["employee","category","currency"],project:["project","task","owner"],asset:["asset","location","owner"],service:["customer","priority","assignee"],time:["employee","project","end"]
  };
  const extra:Record<string,string>={order:"Issues",pay:"Balance "+d.currency,procure:"Lowest landed cost "+d.currency,lead:"Priority /100",chat:"FAQ matches",stock:"Available",insight:"Margin %",web:"Severity",expense:"Requested",project:"Completion %",asset:"Warranty",service:"Days overdue",time:"Net minutes"};
  const metric=extra[m.id];
  const info=[date,time,...(fields[m.id]||[]).map(k=>k==="duration"?d.duration+" min":k==="end"?"until "+d.end:d[k]),metric&&metrics[metric]!=null?metric+" "+metrics[metric]:"",d.permission?(blocked?"Contact suppressed":"Eligible for review"):""].filter(Boolean).join(" · ");
  return [row.id,{date,time,info,priority,summary}] as const
 })),[m,rows,day,needsWork]);
 const queue=rows.filter(row=>details.get(row.id)?.priority).sort((a,b)=>{
 const key=(r:Row)=>{const t=details.get(r.id);return (t?.date||"9999")+(t?.time||"")};
 return key(a).localeCompare(key(b))});
 function showList(only:boolean){find("");filter("");onDate("");focus(only);sortDates(only);go("records")}
 const preview=useMemo(()=>{if(!dirty)return null;try{return validate(m,data,status,rows,editing??"").result}catch{return null}},[m,data,status,rows,editing,dirty]);
 useEffect(()=>{if(!dirty)return;function warn(e:BeforeUnloadEvent){e.preventDefault();e.returnValue=""}window.addEventListener("beforeunload",warn);return ()=>window.removeEventListener("beforeunload",warn)},[dirty]);
 
 const hasDates=m.fields.some(f=>f.kind==="date");
 const visible=(focusOnly?queue:rows).filter(row=>(!dateOnly||details.get(row.id)?.date===dateOnly)&&(!stage||row.status===stage)&&(!search.trim()||m.fields.some(f=>f.kind!=="logo"&&String(row.data[f.key]??"").toLowerCase().includes(search.trim().toLowerCase()))));
 if(schedule)visible.sort((a,b)=>{const key=(r:Row)=>{const d=details.get(r.id);return (d?.date||"9999")+(d?.time||"")};return key(a).localeCompare(key(b))});
 function discard(){return !dirty||window.confirm("Discard unsaved edits to this record?")}
 function go(id:string){requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({block:"start"}))}
 const [busy,setBusy]=useState(false);
 useEffect(()=>{if(live)return;const samples=sampleRows(m);setRows(samples);if(samples[0]){setEditing(samples[0].id);setData(samples[0].data);setStatus(samples[0].status);}},[m,live]);
 const [drafts,setDrafts]=useState<Fields[]>([]),[choice,pick]=useState(0),[problem,report]=useState("");
 async function importBook(file:File){
  setBusy(true);report("");setDrafts([]);pick(0);
  try{
   const [records,...tabs]=await readTables(file);
   const lines=m.fields.filter(f=>lineSchemaFor(m.id,f.key));
   const simple=m.fields.filter(f=>f.kind!=="logo"&&!lines.includes(f));
   if(records.length<2||records.length>501||lines.length!==tabs.length||JSON.stringify(records[0])!==JSON.stringify(["Record ID","Status",...simple.map(f=>f.label)]))throw Error("Use this product’s original headers and 1–500 records.");
   const ids=new Set(records.slice(1).map(r=>r[0]));
   if(ids.size!==records.length-1||Array.from(ids).some(id=>!id?.trim()))throw Error("Give each record a unique Record ID to match its lines.");
   const groups=lines.map((f,i)=>{
    const schema=lineSchemaFor(m.id,f.key)!;
    const [header,...values]=tabs[i];
    if(!header||header[0]!=="Record ID"||JSON.stringify(header.slice(2))!==JSON.stringify(schema.columns))throw Error("Restore the original "+f.label+" headings.");
    const grouped=new Map<string,string[][]>();
    for(const row of values){
     if(!ids.has(row[0])||row.length>header.length)throw Error("Check the Record ID and columns in "+f.label+".");
     const rows=grouped.get(row[0])??[];
     rows.push(schema.columns.map((_,j)=>row[j+2]??""));grouped.set(row[0],rows);
    }
    return grouped;
   });
   setDrafts(records.slice(1).map(r=>{
    if(r.length>records[0].length)throw Error("Remove extra columns before importing.");
    const fields=defaults();
    simple.forEach((f,i)=>{fields[f.key]=r[i+2]??""});
    lines.forEach((f,i)=>{fields[f.key]=encodeRows(groups[i].get(r[0])??[])});
    return fields;
   }));
  }catch(e){report(e instanceof Error?e.message:"Unable to read workbook.")}finally{setBusy(false)}
 }
 function change(key:string,value:string){mark(true);setData(prev=>({...prev,[key]:value}));setResult(null);setError("");setNotice("");}
 function clear(){mark(false);setEditing(null);setData(defaults());setStatus(m.statuses[0]);setResult(null);setError("");setNotice("");}
 async function checked(save:boolean){if(busy)return;try{
  const id=editing??crypto.randomUUID();
  const v=validate(m,data,status,rows,id);
  setResult(v.result);setError("");
  if(save){const now=new Date().toISOString();const old=rows.find(r=>r.id===id);
   let next:Row={id,data:v.data,status,createdAt:old?.createdAt??now,updatedAt:now};
   if(workspace){
    setBusy(true);
    const res=await fetch("/api/workspaces/"+workspace.subdomain+"/records",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"save",id,data:v.data,status,previousUpdatedAt:old?.updatedAt})});
    const response=await res.json();if(!res.ok)throw Error(response.error||"Could not save record.");
    next=response.row;setResult(response.result);setNotice("Record saved securely to your workspace.");
   }else setNotice("Record saved in this sample session.");
   mark(false);find("");filter("");onDate("");focus(false);setRows(prev=>[next,...prev.filter(r=>r.id!==id)]);setEditing(id);setData(next.data);
  }else setNotice("Checks completed.");go("results");
 }catch(e){setError(e instanceof Error?e.message:"Check your input.");setResult(null);setNotice("");}finally{setBusy(false)}}
 async function remove(row:Row){if(busy)return;if(!window.confirm("Remove this record and any changes to it?"))return;setError("");try{if(workspace){setBusy(true);const res=await fetch("/api/workspaces/"+workspace.subdomain+"/records",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"delete",id:row.id})});const d=await res.json();if(!res.ok)throw Error(d.error||"Could not remove record.");}setRows(prev=>prev.filter(r=>r.id!==row.id));if(editing===row.id)clear();setNotice(workspace?"Record removed.":"Sample record removed.");}catch(e){setError(e instanceof Error?e.message:"Could not remove record.");}finally{setBusy(false)}}
 function open(row:Row){if(!discard())return;mark(false);go("editor");setEditing(row.id);setData(row.data);setStatus(row.status);setNotice("");try{setResult(validate(m,row.data,row.status,rows,row.id).result);setError("")}catch{setResult(null);setError("Review this record before saving.")}}
 function download(){try{
  const lineFields=m.fields.filter(f=>!!lineSchemaFor(m.id,f.key)),main=m.fields.filter(f=>f.kind!=="logo"&&!lineFields.includes(f));
  const cell=(value:string|undefined,kind:string)=>kind==="number"&&value!==undefined&&value!==""&&Number.isFinite(Number(value))?Number(value):value??"";
  const sheets:{name:string;rows:(string|number)[][]}[]=[{name:"Records",rows:[["Record ID","Status",...main.map(f=>f.label)],...rows.map(r=>[r.id,r.status,...main.map(f=>cell(r.data[f.key]??(f.key==="currency"?"INR":""),f.kind))])]}];
  for(const f of lineFields){const schema=lineSchemaFor(m.id,f.key)!;sheets.push({name:f.key==="charges"?"Charges":f.key==="additionalTaxes"?"Additional taxes":"Line items",rows:[["Record ID",m.fields.find(x=>x.key===m.summary)?.label??"Reference",...schema.columns],...rows.flatMap(r=>editableRows(r.data[f.key]??"",schema.columns.length).filter((line:string[])=>line.some(Boolean)).map((line:string[])=>[r.id,r.data[m.summary]??"",...line.map((v,i)=>cell(v,schema.types[i]))]))]})}
  sheets.push({name:"Results",rows:[["Record ID","Metric","Value"],...rows.flatMap(r=>Object.entries(validate(m,r.data,r.status,m.id==="chat"?rows:[],r.id).result.metrics).map(([k,v])=>[r.id,k,v]))]});
  const bytes=createWorkbook(sheets);const blob=new Blob([new Uint8Array(bytes).buffer],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=m.slug+(live?"-records.xlsx":"-sample.xlsx");a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }catch(e){setError(e instanceof Error?e.message:"Excel export could not be created.");}}
 return <main className={s.main}><div className={s.wrap}>
  <nav className={s.crumb}>{workspace?<><strong>{workspace.businessName}</strong><WorkspaceSignOut/></>:<><Link href={"/products/"+m.slug}><ArrowLeft size={16}/> {m.name} overview</Link><Link href="/dashboard">My account</Link></>}</nav>
  <div className={s.heading}><div><span className={s.tag}>{m.group} / {live?"My workspace":"Interactive sample"}</span><h1>{m.name}</h1><p>{workspace?workspace.businessName+" · "+m.description:m.description}</p></div><button onClick={download} disabled={!rows.length} className={s.secondary}><Download size={16}/> Export Excel workbook</button></div>
  <aside className={s.notice}><div><strong>{workspace?(workspace.environment==="sandbox"?"Simulator QA workspace":workspace.environment==="paypal_sandbox"?"Verified PayPal sandbox workspace":workspace.environment==="trial"?"14-day trial · see dashboard for expiry":"Active subscription"):"Sample workspace"}</strong><span>{workspace?(workspace.environment==="sandbox"?"Existing simulator only. No PayPal payment or entitlement is implied. Use fictional QA data.":workspace.environment==="paypal_sandbox"?"Records are saved to your verified private PayPal sandbox workspace. No real payments are collected; use fictional data.":"Your records are saved to your private workspace."):"Use fictional test data only. Demo changes stay in this page session. Open a trial to save records privately."}</span>{workspace&&workspace.environment!=="trial"&&<span className={s.reservedAddress}>{workspace.environment==="live"?"Workspace address: ":"Preview workspace · reserved address: "}{tenantHostname(workspace)}</span>}</div>{!workspace&&<Link className={s.subscribe} href={"/checkout/"+m.slug}>Start or open trial<ArrowUpRight size={16}/></Link>}</aside>
  {workspace&&<p><Link href="/dashboard/profile">Edit business profile and tax defaults ↗</Link></p>}
  <section className={s.board} aria-label={heading}>
   <div className={s.cardHead}><h2>{heading}</h2>
   <button className={s.primary} disabled={busy} onClick={()=>{if(discard()){clear();go("editor")}}}><Plus size={16}/>New {noun}</button></div>
   {sales&&<p>Sales across recorded periods · {sales}</p>}<div className={s.queueTabs}>
    <button onClick={()=>showList(true)}>{queueName} <b>{queue.length}</b></button>
    <button onClick={()=>showList(false)}>All records <b>{rows.length}</b></button>
   </div>
   {rows.length===0?<p>Add your first {noun} to get started.</p>:queue.length===0?<p>No records in this queue. Open all records to review past work.</p>:queue.slice(0,3).map(r=><button key={r.id} className={s.queueRow} disabled={busy} onClick={()=>open(r)}>
   <strong>{r.data[m.summary]}</strong><span>{details.get(r.id)?.summary}</span><small>{details.get(r.id)?.date} {details.get(r.id)?.time} ↗</small>
   </button>)}
  </section>
  <details className={s.card} style={{marginBlock:16}}>
   <summary style={{cursor:"pointer",fontWeight:650}}>Import from Excel</summary>
   <p>Choose an exported {m.name} workbook. Keep dates as YYYY-MM-DD text and paste values without formulas. Select one record to review as a new draft. IDs, statuses and saved records stay unchanged.</p>
   <label>Workbook (.xlsx, up to 8 MB) <input type="file" accept=".xlsx" disabled={busy} onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value="";if(file)void importBook(file)}}/></label>
   {problem&&<p role="alert">{problem}</p>}
   {drafts.length>0&&<div style={{display:"flex",flexWrap:"wrap",gap:12,marginBlock:12}}>
    <select aria-label="Record to review" style={{maxWidth:"100%"}} value={choice} onChange={e=>pick(Number(e.target.value))}>{drafts.map((r,i)=><option key={i} value={i}>{i+1}. {r[m.summary]?.slice(0,90)||"Record"}</option>)}</select>
    <button type="button" className={s.secondary} disabled={busy} onClick={()=>{if(!window.confirm("Replace unsaved form entries with this draft? Saved records will stay unchanged."))return;clear();setData(drafts[choice]);mark(true);go('editor');setNotice("Review the imported fields and totals, then save as a new record.")}}>Load into form</button>
    <button type="button" className={s.secondary} onClick={()=>setDrafts([])}>Clear workbook</button>
   </div>}
  </details>
  <div id="docs" style={{minWidth:0,scrollMarginTop:96}}><Reports m={m} profile={profile} rows={rows} workspace={workspace}/></div>
  <nav className={s.shortcuts} aria-label="Workspace tools">
 <button onClick={()=>go("editor")}>Editor</button>
 <button onClick={()=>showList(false)}>Records ({rows.length})</button>
 <button onClick={()=>{const panel=document.querySelector<HTMLDetailsElement>("#docs details");if(panel)panel.open=true;go("docs")}}>Documents</button>
 {live&&<Link href="/dashboard/applications">All apps ↗</Link>}</nav>
 <div className={s.layout} id="editor" style={{scrollMarginTop:96}}><section className={s.card}><div className={s.cardHead}><h2>{editing?(live?"Edit record":"Edit sample record"):(live?"New record":"New sample record")}</h2><button className={s.secondary} onClick={()=>{if(discard()){clear();go("editor")}}} disabled={busy}><Plus size={16}/> New record</button></div>
   <p className={s.guide}>{m.guide}</p><form className={s.form} onSubmit={e=>{e.preventDefault();checked(true);}}>
   {m.fields.map(f=>{const schema=lineSchemaFor(m.id,f.key);if(schema)return <LineItemEditor key={f.key} label={f.label} schema={schema} value={data[f.key]??""} onChange={v=>change(f.key,v)} disabled={busy} required={f.required}/>;if(f.kind==="logo")return <BusinessLogoField key={f.key} value={data[f.key]??""} onChange={v=>change(f.key,v)} disabled={busy}/>;return <label data-field={f.key} className={f.kind==="textarea"?s.wide:undefined} key={f.key}>{f.label}{f.required?" *":""}{f.kind==="textarea"?<textarea disabled={busy} value={data[f.key]??""} rows={4} required={f.required} onChange={e=>change(f.key,e.target.value)}/>:f.kind==="select"?<select disabled={busy} value={data[f.key]??(f.key==="currency"?"INR":"")} required={f.required} onChange={e=>change(f.key,e.target.value)}>{f.key==="permission"&&<option value="">Choose permission</option>}{!f.required&&<option value="">None</option>}{f.options.map(o=><option key={o}>{o}</option>)}</select>:<input disabled={busy} type={f.key==="email"?"email":f.key==="phone"?"tel":f.kind} placeholder={f.key==="phone"&&m.id==="connect"?"Country code and digits":f.key==="site"?"https://example.com":undefined} step={f.kind==="number"?"any":undefined} value={data[f.key]??""} required={f.required} onChange={e=>change(f.key,e.target.value)}/>}</label>})}
   <label>Status<select disabled={busy} value={status} onChange={e=>{mark(true);setStatus(e.target.value);setResult(null);setError("");setNotice("");}}>{m.statuses.map(st=><option key={st}>{st}</option>)}</select></label>
   {dirty&&<div className={s.wide} style={{fontSize:14,color:"#234866"}}>{preview?<><strong>Preview · unsaved</strong><div className={s.metrics}>{Object.entries(preview.metrics).map(([k,v])=><div key={k}><small>{k}</small><strong>{String(v)}</strong></div>)}</div></>:<span>Unsaved changes · Complete the required fields (*) to see a preview.</span>}</div>}
   <div className={s.actions}><button type="button" className={s.secondary} onClick={()=>checked(false)} disabled={busy}>Calculate / check</button><button className={s.primary} type="submit" disabled={busy}>{busy?"Saving…":live?"Save record":"Save sample record"}</button></div>
   {error&&<p className={s.error} role="alert">{error}</p>}{notice&&<p className={s.success} role="status"><CheckCircle2 size={16}/>{notice}</p>}
   </form></section><aside id="results" style={{scrollMarginTop:96}} className={s.card}><h2>Calculated results</h2>
 {notice&&<p className={s.success}>{notice}</p>}{result?<><div className={s.metrics}>{Object.entries(result.metrics).map(([k,v])=><div key={k}><small>{k}</small><strong>{String(v)}</strong></div>)}</div><p className={result.blocked?s.error:s.guide}>{result.action}</p>{result.detail.length>0&&<div className={s.tableScroll}><table><thead><tr>{(detailColumns[m.id]??[]).map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>{result.detail.map((row,i)=><tr key={i}>{row.map((value,j)=><td key={j}>{String(value)}</td>)}</tr>)}</tbody></table></div>}{result.draft&&<><h3>Draft for review</h3><p className={s.draft}>{result.draft}</p><button className={s.secondary} onClick={async()=>{try{await navigator.clipboard.writeText(result.draft);setNotice("Draft copied.")}catch{setNotice("Select the draft text to copy it.")}}}>Copy draft</button>
 {m.id==="connect"&&!result.blocked&&data.permission==="Yes"&&<a className={s.secondary} rel="noopener noreferrer" target="_blank" href={"https://wa.me/"+data.phone.trim()+"?text="+encodeURIComponent(result.draft)}>Review in WhatsApp ↗</a>}</>}</>:<p className={s.guide}>Run the checks to see calculations, workflow results and next steps.</p>}{m.id==="web"&&result&&/^https?:\/\//i.test(data.site.trim())&&<a className={s.secondary} href={data.site.trim()} rel="noopener noreferrer" target="_blank">Open website ↗</a>}<h3>Integration scope</h3><p className={s.guide}>{m.external}</p></aside></div>
  {(m.id==="billing"||m.id==="quote")&&result&&<InvoiceDocument kind={m.id==="quote"?"quote":"invoice"} data={data} result={result} status={status} sample={!workspace||workspace.environment.includes("sandbox")}/>}
  <section id="records" style={{scrollMarginTop:96}} className={s.card}><div className={s.cardHead}><h2>{focusOnly?queueName:live?"Saved records":"Sample records"} ({rows.length})</h2>{!live&&<button className={s.secondary} onClick={()=>{if(!discard())return;setRows(sampleRows(m));clear();find("");filter("");onDate("");focus(false);}}><RotateCcw size={16}/> Reset examples</button>}</div><div className={s.shortcuts}>
 <input type="search" aria-label="Search records" placeholder="Search records" value={search} onChange={e=>find(e.target.value)}/>
 <select aria-label="Filter status" value={stage} onChange={e=>filter(e.target.value)}><option value="">All statuses</option>{m.statuses.map(st=><option key={st}>{st}</option>)}</select>
 <span aria-live="polite">{visible.length} of {rows.length} records</span>
 {hasDates&&<><label>Calendar day <input type="date" value={dateOnly} onChange={e=>{onDate(e.target.value);sortDates(true)}}/></label><button aria-pressed={schedule} onClick={()=>sortDates(!schedule)}>{schedule?"Show recent edits":"Sort by date"}</button></>}
 {(stage||search||dateOnly||focusOnly)&&<button onClick={()=>{find("");filter("");onDate("");focus(false)}}>Clear filters</button>}</div>
 <div className={s.tableScroll}><table className={s.records}><thead><tr><th>Record</th><th>Status</th><th>Action</th></tr></thead><tbody>{visible.map(row=><tr key={row.id}><td>{row.data[m.summary]}<small>{details.get(row.id)?.info}</small></td><td>{row.status}</td><td><button className={s.rowButton} onClick={()=>open(row)} disabled={busy}>Edit</button><button className={s.rowButton} onClick={()=>remove(row)} disabled={busy}>Remove</button></td></tr>)}</tbody></table></div>{rows.length===0&&<p className={s.guide}>{live?"No saved records yet. Add your first record using the editor.":"No sample records. Add one using the editor."}</p>}</section>
 </div></main>
}
