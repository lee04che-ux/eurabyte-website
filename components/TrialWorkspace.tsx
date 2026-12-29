"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {supabaseBrowser} from "@/lib/supabaseBrowser";
export function WorkspaceSignOut(){const [error,setError]=useState("");return <><button type="button" onClick={async()=>{try{const {error}=await supabaseBrowser().auth.signOut({scope:"local"});if(error)throw error;window.location.reload();}catch{setError("Unable to sign out. Please try again.");}}}>Sign out</button>{error&&<p role="alert">{error}</p>}</>;}
import {ArrowLeft,Download,Plus,RotateCcw,CheckCircle2,ArrowUpRight} from "lucide-react";
import {example,validate,type Fields,type Module,type Result,type Row} from "@/lib/workspace";
import {tenantHostname} from "@/lib/subscriptions";
import Reports from "./Reports";
import InvoiceDocument from "./InvoiceDocument";
import {sampleRows,detailColumns,lineSchemaFor} from "@/lib/workspace-ui";
import {editableRows} from "@/lib/line-items.mjs";
import {createWorkbook} from "@/lib/xlsx-export.mjs";
import LineItemEditor from "./LineItemEditor";
import BusinessLogoField from "./BusinessLogoField";
import s from "./TrialWorkspace.module.css";

type PaidWorkspace={id:string;subdomain:string;businessName:string;environment:"sandbox"|"paypal_sandbox"|"live"|"trial"};
function emptyFields(m:Module):Fields{return Object.fromEntries(m.fields.map(f=>[f.key,f.kind==="select"&&f.required?f.key==="currency"?"INR":f.options[0]??"": ""]))}
export default function TrialWorkspace({module:m,workspace,profile={},initialRows=[]}:{profile?:Fields;module:Module;workspace?:PaidWorkspace;initialRows?:Row[]}){
 const live=!!workspace;
 function defaults(){const values=emptyFields(m);if(["quote","billing"].includes(m.id))for(const k of ["seller","logo","sellerAddress","taxName","taxId","tax","currency","notes"])if(typeof profile[k]==="string"&&profile[k])values[k]=profile[k];return values}
 const [rows,setRows]=useState<Row[]>(initialRows);
 const [data,setData]=useState<Fields>(()=>live?defaults():example(m));
 const [status,setStatus]=useState(m.statuses[0]);
 const [editing,setEditing]=useState<string|null>(null);
 const [result,setResult]=useState<Result|null>(null);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [busy,setBusy]=useState(false);
 useEffect(()=>{if(live)return;const samples=sampleRows(m);setRows(samples);if(samples[0]){setEditing(samples[0].id);setData(samples[0].data);setStatus(samples[0].status);}},[m,live]);
 function change(key:string,value:string){setData(prev=>({...prev,[key]:value}));setResult(null);setError("");setNotice("");}
 function clear(){setEditing(null);setData(live?defaults():example(m));setStatus(m.statuses[0]);setResult(null);setError("");setNotice("");}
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
 function open(row:Row){setEditing(row.id);setData(row.data);setStatus(row.status);setResult(null);setError("");setNotice("");}
 function download(){try{
  const lineFields=m.fields.filter(f=>!!lineSchemaFor(m.id,f.key)),main=m.fields.filter(f=>f.kind!=="logo"&&!lineFields.includes(f));
  const cell=(value:string|undefined,kind:string)=>kind==="number"&&value!==undefined&&value!==""&&Number.isFinite(Number(value))?Number(value):value??"";
  const sheets:{name:string;rows:(string|number)[][]}[]=[{name:"Records",rows:[["Record ID","Status",...main.map(f=>f.label)],...rows.map(r=>[r.id,r.status,...main.map(f=>cell(r.data[f.key]??(f.key==="currency"?"INR":""),f.kind))])]}];
  for(const f of lineFields){const schema=lineSchemaFor(m.id,f.key)!;sheets.push({name:f.key==="charges"?"Charges":f.key==="additionalTaxes"?"Additional taxes":"Line items",rows:[["Record ID",m.fields.find(x=>x.key===m.summary)?.label??"Reference",...schema.columns],...rows.flatMap(r=>editableRows(r.data[f.key]??"",schema.columns.length).filter((line:string[])=>line.some(Boolean)).map((line:string[])=>[r.id,r.data[m.summary]??"",...line.map((v,i)=>cell(v,schema.types[i]))]))]})}
  sheets.push({name:"Results",rows:[["Record ID","Metric","Value"],...rows.flatMap(r=>Object.entries(validate(m,r.data,r.status).result.metrics).map(([k,v])=>[r.id,k,v]))]});
  const bytes=createWorkbook(sheets);const blob=new Blob([new Uint8Array(bytes).buffer],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=m.slug+(live?"-records.xlsx":"-sample.xlsx");a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }catch(e){setError(e instanceof Error?e.message:"Excel export could not be created.");}}
 return <main className={s.main}><div className={s.wrap}>
  <nav className={s.crumb}>{workspace?<><strong>{workspace.businessName}</strong><WorkspaceSignOut/></>:<><Link href={"/products/"+m.slug}><ArrowLeft size={16}/> {m.name} overview</Link><Link href="/dashboard">My account</Link></>}</nav>
  <div className={s.heading}><div><span className={s.tag}>{m.group} / {live?"My workspace":"Interactive sample"}</span><h1>{m.name}</h1><p>{workspace?workspace.businessName+" · "+m.description:m.description}</p></div><button onClick={download} disabled={!rows.length} className={s.secondary}><Download size={16}/> Export Excel workbook</button></div>
  <aside className={s.notice}><div><strong>{workspace?(workspace.environment==="sandbox"?"Simulator QA workspace":workspace.environment==="paypal_sandbox"?"Verified PayPal sandbox workspace":workspace.environment==="trial"?"14-day trial · see dashboard for expiry":"Active subscription"):"Sample workspace"}</strong><span>{workspace?(workspace.environment==="sandbox"?"Existing simulator only. No PayPal payment or entitlement is implied. Use fictional QA data.":workspace.environment==="paypal_sandbox"?"Records are saved to your verified private PayPal sandbox workspace. No real payments are collected; use fictional data.":"Your records are saved to your private workspace."):"Use fictional test data only. Demo changes stay in this page session. Subscribe to create a private, persistent workspace."}</span>{workspace&&workspace.environment!=="trial"&&<span className={s.reservedAddress}>{workspace.environment==="live"?"Workspace address: ":"Preview workspace · reserved address: "}{tenantHostname(workspace)}</span>}</div>{!workspace&&<Link className={s.subscribe} href={"/checkout/"+m.slug}>Subscribe to {m.name}<ArrowUpRight size={16}/></Link>}</aside>
  {workspace&&<p><Link href="/dashboard/profile">Edit business profile and tax defaults ↗</Link></p>}
  <Reports m={m} profile={profile} rows={rows} workspace={workspace}/>
  <div className={s.layout}><section className={s.card}><div className={s.cardHead}><h2>{editing?(live?"Edit record":"Edit sample record"):(live?"New record":"New sample record")}</h2><button className={s.secondary} onClick={clear} disabled={busy}><Plus size={16}/> New record</button></div>
   <p className={s.guide}>{m.guide}</p><form className={s.form} onSubmit={e=>{e.preventDefault();checked(true);}}>
   {m.fields.map(f=>{const schema=lineSchemaFor(m.id,f.key);if(schema)return <LineItemEditor key={f.key} label={f.label} schema={schema} value={data[f.key]??""} onChange={v=>change(f.key,v)} disabled={busy} required={f.required}/>;if(f.kind==="logo")return <BusinessLogoField key={f.key} value={data[f.key]??""} onChange={v=>change(f.key,v)} disabled={busy}/>;return <label className={f.kind==="textarea"?s.wide:undefined} key={f.key}>{f.label}{f.required?" *":""}{f.kind==="textarea"?<textarea disabled={busy} value={data[f.key]??""} rows={4} required={f.required} onChange={e=>change(f.key,e.target.value)}/>:f.kind==="select"?<select disabled={busy} value={data[f.key]??(f.key==="currency"?"INR":"")} required={f.required} onChange={e=>change(f.key,e.target.value)}>{!f.required&&<option value="">None</option>}{f.options.map(o=><option key={o}>{o}</option>)}</select>:<input disabled={busy} type={f.kind==="number"?"number":f.kind} step={f.kind==="number"?"any":undefined} value={data[f.key]??""} required={f.required} onChange={e=>change(f.key,e.target.value)}/>}</label>})}
   <label>Status<select disabled={busy} value={status} onChange={e=>{setStatus(e.target.value);setResult(null);setNotice("");}}>{m.statuses.map(st=><option key={st}>{st}</option>)}</select></label>
   <div className={s.actions}><button type="button" className={s.secondary} onClick={()=>checked(false)} disabled={busy}>Calculate / check</button><button className={s.primary} type="submit" disabled={busy}>{busy?"Saving…":live?"Save record":"Save sample record"}</button></div>
   {error&&<p className={s.error} role="alert">{error}</p>}{notice&&<p className={s.success} role="status"><CheckCircle2 size={16}/>{notice}</p>}
   </form></section><aside className={s.card}><h2>Calculated results</h2>{result?<><div className={s.metrics}>{Object.entries(result.metrics).map(([k,v])=><div key={k}><small>{k}</small><strong>{String(v)}</strong></div>)}</div><p className={result.blocked?s.error:s.guide}>{result.action}</p>{result.detail.length>0&&<div className={s.tableScroll}><table><thead><tr>{(detailColumns[m.id]??[]).map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>{result.detail.map((row,i)=><tr key={i}>{row.map((value,j)=><td key={j}>{String(value)}</td>)}</tr>)}</tbody></table></div>}{result.draft&&<><h3>Draft for review</h3><p className={s.draft}>{result.draft}</p></>}</>:<p className={s.guide}>Run the checks to see calculations, workflow results and next steps.</p>}<h3>Integration scope</h3><p className={s.guide}>{m.external}</p></aside></div>
  {(m.id==="billing"||m.id==="quote")&&result&&<InvoiceDocument kind={m.id==="quote"?"quote":"invoice"} data={data} result={result} status={status} sample={!workspace||workspace.environment.includes("sandbox")}/>}
  <section className={s.card}><div className={s.cardHead}><h2>{live?"Saved records":"Sample records"} ({rows.length})</h2>{!live&&<button className={s.secondary} onClick={()=>{setRows(sampleRows(m));clear();}}><RotateCcw size={16}/> Reset examples</button>}</div><div className={s.tableScroll}><table><thead><tr><th>Record</th><th>Status</th><th>Action</th></tr></thead><tbody>{rows.map(row=><tr key={row.id}><td>{row.data[m.summary]}</td><td>{row.status}</td><td><button className={s.rowButton} onClick={()=>open(row)} disabled={busy}>Edit</button><button className={s.rowButton} onClick={()=>remove(row)} disabled={busy}>Remove</button></td></tr>)}</tbody></table></div>{rows.length===0&&<p className={s.guide}>{live?"No saved records yet. Add your first record using the editor.":"No sample records. Add one using the editor."}</p>}</section>
 </div></main>
}
