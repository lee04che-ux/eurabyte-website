"use client";
import {useEffect,useState,useRef} from "react";
import Link from "next/link";
import {supabaseBrowser} from "@/lib/supabaseBrowser";
export function WorkspaceSignOut(){const [error,setError]=useState("");return <><button type="button" onClick={async()=>{try{const {error}=await supabaseBrowser().auth.signOut({scope:"local"});if(error)throw error;window.location.reload();}catch{setError("Unable to sign out. Please try again.");}}}>Sign out</button>{error&&<p role="alert">{error}</p>}</>;}
import {ArrowLeft,Download,Plus,RotateCcw,CheckCircle2,ArrowUpRight} from "lucide-react";
import {parseCSV,example,validate,type Fields,type Module,type Result,type Row} from "@/lib/workspace";
import {tenantHostname} from "@/lib/subscriptions";
import InvoiceDocument from "./InvoiceDocument";
import {sampleRows,detailColumns,lineSchemas} from "@/lib/workspace-ui";
import s from "./TrialWorkspace.module.css";
import DecisionCenter from "./DecisionCenter";
import LineItemsEditor from "./LineItemsEditor";
import {PairEditor,LogoEditor} from "./DocumentSettings";
import {downloadWorkbook} from "@/lib/xlsx-export";

type PaidWorkspace={subdomain:string;businessName:string;environment:"sandbox"|"live"};
function emptyFields(m:Module):Fields{return Object.fromEntries(m.fields.map(f=>[f.key,f.kind==="select"&&f.required?f.options[0]??"": ""]))}
export default function TrialWorkspace({module:m,workspace,initialRows=[]}:{module:Module;workspace?:PaidWorkspace;initialRows?:Row[]}){
 const live=!!workspace;
 const isDocument=m.id==="billing"||m.id==="quote";
 const defaultKeys=["seller","sellerAddress","taxId","country","logo","brandColor","currency","taxLabel","taxMode","taxRates"];
 const [rows,setRows]=useState<Row[]>(initialRows);
 const [data,setData]=useState<Fields>(()=>live?emptyFields(m):example(m));
 const [status,setStatus]=useState(m.statuses[0]);
 const [editing,setEditing]=useState<string|null>(null);
 const [result,setResult]=useState<Result|null>(null);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [busy,setBusy]=useState(false);
 const [recordSearch,setRecordSearch]=useState("");
 const [recordStatus,setRecordStatus]=useState("All");
 const editorRef=useRef<HTMLElement>(null);
 const filteredRows=rows.filter(r=>(recordStatus==="All"||recordStatus===r.status)&&Object.values(r.data).some(v=>v.toLowerCase().includes(recordSearch.trim().toLowerCase())));
 useEffect(()=>{if(live)return;const samples=sampleRows(m);setRows(samples);if(samples[0]){setEditing(samples[0].id);setData(samples[0].data);setStatus(samples[0].status);}},[m,live]);
 function change(key:string,value:string){setData(prev=>({...prev,[key]:value}));setResult(null);setError("");setNotice("");}
 function clear(){setEditing(null);const blanks=live?emptyFields(m):example(m);if(live&&isDocument&&rows[0])for(const k of defaultKeys)if(rows[0].data[k])blanks[k]=rows[0].data[k];setData(blanks);setStatus(m.statuses[0]);setResult(null);setError("");setNotice("");}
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
   setRows(prev=>[next,...prev.filter(r=>r.id!==id)]);setEditing(id);
  }else setNotice("Checks completed.");
 }catch(e){setError(e instanceof Error?e.message:"Check your input.");setResult(null);setNotice("");}finally{setBusy(false)}}
 async function remove(row:Row){if(busy)return;if(workspace&&!window.confirm("Remove this saved record from your workspace?"))return;setError("");try{if(workspace){setBusy(true);const res=await fetch("/api/workspaces/"+workspace.subdomain+"/records",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"delete",id:row.id})});const d=await res.json();if(!res.ok)throw Error(d.error||"Could not remove record.");}setRows(prev=>prev.filter(r=>r.id!==row.id));if(editing===row.id)clear();setNotice(workspace?"Record removed.":"Sample record removed.");}catch(e){setError(e instanceof Error?e.message:"Could not remove record.");}finally{setBusy(false)}}
 function open(row:Row){setEditing(row.id);setData(row.data);setStatus(row.status);setResult(null);setError("");setNotice("");editorRef.current?.scrollIntoView({behavior:"smooth",block:"start"});}
 function download(){const schema=lineSchemas[m.id],fields=m.fields.filter(f=>f.key!=="logo"&&f.key!=="extraColumns"&&f.key!==schema?.key);const overview=[["Record","Status",...fields.map(f=>f.label)],...rows.map(r=>[r.data[m.summary],r.status,...fields.map(f=>r.data[f.key]??"")])];const sheets=[{name:"Records",rows:overview}];if(schema){const lines:string[][]=[["Record",...schema.columns]];for(const r of rows){try{for(const line of parseCSV(r.data[schema.key]||"",schema.columns.length))lines.push([r.data[m.summary],...line])}catch{lines.push([r.data[m.summary],"Review invalid saved items"])}}sheets.push({name:"Line items",rows:lines})}downloadWorkbook(m.slug+(live?"-records":"-sample"),sheets);}
 return <main className={s.main}><div className={s.wrap}>
  <nav className={s.crumb}>{workspace?<><strong>{workspace.businessName}</strong><WorkspaceSignOut/></>:<><Link href={"/products/"+m.slug}><ArrowLeft size={16}/> {m.name} overview</Link><Link href="/dashboard">My account</Link></>}</nav>
  <div className={s.heading}><div><span className={s.tag}>{m.group} / {live?"My workspace":"Interactive sample"}</span><h1>{m.name}</h1><p>{workspace?workspace.businessName+" · "+m.description:m.description}</p></div><button onClick={download} disabled={!rows.length} className={s.secondary}><Download size={16}/> Export Excel workbook</button></div>
  <aside className={s.notice}><div><strong>{workspace?(workspace.environment==="sandbox"?"Active sandbox workspace":"Active subscription"):"Sample workspace"}</strong><span>{workspace?(workspace.environment==="sandbox"?"Records are saved to your private test workspace. No real payments are collected; use fictional data.":"Your records are saved to your private workspace."):"Use fictional test data only. Demo changes stay in this page session. Subscribe to create a private, persistent workspace."}</span>{workspace&&<span className={s.reservedAddress}>{ "Workspace address: "}{tenantHostname(workspace)}</span>}</div>{!workspace&&<Link className={s.subscribe} href={"/checkout/"+m.slug}>Subscribe to {m.name}<ArrowUpRight size={16}/></Link>}</aside>
  <DecisionCenter module={m} rows={rows} onOpen={open} busy={busy}/>
  <div className={s.layout}><section className={s.card} ref={editorRef}><div className={s.cardHead}><h2>{editing?(live?"Edit record":"Edit sample record"):(live?"New record":"New sample record")}</h2><button className={s.secondary} onClick={clear} disabled={busy}><Plus size={16}/> New record</button></div>
   <p className={s.guide}>{m.guide}</p><form className={s.form} onSubmit={e=>{e.preventDefault();checked(true);}}>
   {m.fields.filter(f=>f.key!=="extraColumns").map(f=>f.kind==="logo"||f.kind==="pairs"?<div className={s.lineField+" "+s.wide} key={f.key}><span>{f.label}</span>{f.kind==="logo"?<LogoEditor value={data[f.key]??""} onChange={v=>change(f.key,v)} disabled={busy}/>:<PairEditor value={data[f.key]??""} onChange={v=>change(f.key,v)} disabled={busy} taxes={f.key==="taxRates"}/>}</div>:lineSchemas[m.id]?.key===f.key?<div className={s.lineField+" "+s.wide} key={f.key}><span>{f.label}{f.required?" *":""}</span><LineItemsEditor schema={lineSchemas[m.id]} value={data[f.key]??""} onChange={v=>change(f.key,v)} disabled={busy} extraColumns={isDocument?data.extraColumns:undefined} onColumns={isDocument?v=>change("extraColumns",v):undefined}/></div>:<label className={f.kind==="textarea"?s.wide:undefined} key={f.key}>{f.label}{f.required?" *":""}{f.kind==="textarea"?<textarea disabled={busy} value={data[f.key]??""} rows={4} required={f.required} onChange={e=>change(f.key,e.target.value)}/>:f.kind==="select"?<select disabled={busy} value={data[f.key]??""} required={f.required} onChange={e=>change(f.key,e.target.value)}>{!f.required&&<option value="">None</option>}{f.options.map(o=><option key={o}>{o}</option>)}</select>:<input disabled={busy} type={f.kind==="number"?"number":f.kind} step={f.kind==="number"?"any":undefined} value={f.kind==="color"?(data[f.key]||"#1266b4"):(data[f.key]??"")} required={f.required} onChange={e=>change(f.key,e.target.value)}/>}</label>)}
   <label>Status<select disabled={busy} value={status} onChange={e=>{setStatus(e.target.value);setResult(null);setNotice("");}}>{m.statuses.map(st=><option key={st}>{st}</option>)}</select></label>
   <div className={s.actions}><button type="button" className={s.secondary} onClick={()=>checked(false)} disabled={busy}>Calculate / check</button><button className={s.primary} type="submit" disabled={busy}>{busy?"Saving…":live?"Save record":"Save sample record"}</button></div>
   {error&&<p className={s.error} role="alert">{error}</p>}{notice&&<p className={s.success} role="status"><CheckCircle2 size={16}/>{notice}</p>}
   </form></section><aside className={s.card}><h2>Calculated results</h2>{result?<><div className={s.metrics}>{Object.entries(result.metrics).map(([k,v])=><div key={k}><small>{k}</small><strong>{String(v)}</strong></div>)}</div><p className={result.blocked?s.error:s.guide}>{result.action}</p>{result.detail.length>0&&<div className={s.tableScroll}><table><thead><tr>{(detailColumns[m.id]??[]).map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>{result.detail.map((row,i)=><tr key={i}>{row.map((value,j)=><td key={j}>{String(value)}</td>)}</tr>)}</tbody></table></div>}{result.draft&&<><h3>Draft for review</h3><p className={s.draft}>{result.draft}</p></>}</>:<p className={s.guide}>Run the checks to see calculations, workflow results and next steps.</p>}<h3>Integration scope</h3><p className={s.guide}>{m.external}</p></aside></div>
  {isDocument&&result&&<InvoiceDocument kind={m.id==="quote"?"quote":"invoice"} data={data} result={result} status={status} sample={!workspace||workspace.environment==="sandbox"}/>}
  <section className={s.card}><div className={s.cardHead}><h2>{live?"Saved records":"Sample records"} ({rows.length})</h2>{!live&&<button className={s.secondary} onClick={()=>{setRows(sampleRows(m));clear();}}><RotateCcw size={16}/> Reset examples</button>}</div><div className={s.recordFilters}><input aria-label="Search saved records" placeholder="Search records" value={recordSearch} onChange={e=>setRecordSearch(e.target.value)}/><select aria-label="Filter record status" value={recordStatus} onChange={e=>setRecordStatus(e.target.value)}><option>All</option>{m.statuses.map(st=><option key={st}>{st}</option>)}</select><span>{filteredRows.length} of {rows.length}</span></div><div className={s.tableScroll}><table><thead><tr><th>Record</th><th>Status</th><th>Action</th></tr></thead><tbody>{filteredRows.map(row=><tr key={row.id}><td>{row.data[m.summary]}</td><td>{row.status}</td><td><button className={s.rowButton} onClick={()=>open(row)} disabled={busy}>Edit</button><button className={s.rowButton} onClick={()=>remove(row)} disabled={busy}>Remove</button></td></tr>)}</tbody></table></div>{rows.length>0&&filteredRows.length===0&&<p className={s.guide}>No records match these filters.</p>}{rows.length===0&&<p className={s.guide}>{live?"No saved records yet. Add your first record using the editor.":"No sample records. Add one using the editor."}</p>}</section>
 </div></main>
}

