"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {ArrowLeft,Download,Plus,RotateCcw,CheckCircle2} from "lucide-react";
import {csv,example,validate,type Fields,type Module,type Result,type Row} from "@/lib/workspace";
import {sampleRows,detailColumns} from "@/lib/workspace-ui";
import s from "./TrialWorkspace.module.css";

export default function TrialWorkspace({module:m}:{module:Module}){
 const [rows,setRows]=useState<Row[]>([]);
 const [data,setData]=useState<Fields>(()=>example(m));
 const [status,setStatus]=useState(m.statuses[0]);
 const [editing,setEditing]=useState<string|null>(null);
 const [result,setResult]=useState<Result|null>(null);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 useEffect(()=>{const samples=sampleRows(m);setRows(samples);if(samples[0]){setEditing(samples[0].id);setData(samples[0].data);setStatus(samples[0].status);}},[m]);
 function change(key:string,value:string){setData(prev=>({...prev,[key]:value}));setResult(null);setError("");setNotice("");}
 function clear(){setEditing(null);setData(example(m));setStatus(m.statuses[0]);setResult(null);setError("");setNotice("");}
 function checked(save:boolean){try{
  const id=editing??crypto.randomUUID();
  const v=validate(m,data,status,rows,id);
  setResult(v.result);setError("");
  if(save){const now=new Date().toISOString();const old=rows.find(r=>r.id===id);
   const next:Row={id,data:v.data,status,createdAt:old?.createdAt??now,updatedAt:now};
   setRows(prev=>[next,...prev.filter(r=>r.id!==id)]);setEditing(id);setNotice("Record saved in this sample session.");
  }else setNotice("Sample checks completed.");
 }catch(e){setError(e instanceof Error?e.message:"Check your input.");setResult(null);setNotice("");}}
 function open(row:Row){setEditing(row.id);setData(row.data);setStatus(row.status);setResult(null);setError("");setNotice("");}
 function download(){const blob=new Blob(["\ufeff"+csv(m,rows)],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=m.slug+"-sample.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 return <main className={s.main}><div className={s.wrap}>
  <nav className={s.crumb}><Link href={"/products/"+m.slug}><ArrowLeft size={16}/> {m.name} overview</Link><Link href="/dashboard">My account</Link></nav>
  <div className={s.heading}><div><span className={s.tag}>{m.group} / Interactive sample</span><h1>{m.name}</h1><p>{m.description}</p></div><button onClick={download} disabled={!rows.length} className={s.secondary}><Download size={16}/> Export CSV for Excel</button></div>
  <aside className={s.notice}><strong>Sample workspace</strong><span>Use fictional test data only. Changes stay in this page session; cloud records, payments and subscriptions are not active.</span></aside>
  <div className={s.layout}><section className={s.card}><div className={s.cardHead}><h2>{editing?"Edit sample record":"New sample record"}</h2><button className={s.secondary} onClick={clear}><Plus size={16}/> New record</button></div>
   <p className={s.guide}>{m.guide}</p><form className={s.form} onSubmit={e=>{e.preventDefault();checked(true);}}>
   {m.fields.map(f=><label className={f.kind==="textarea"?s.wide:undefined} key={f.key}>{f.label}{f.required?" *":""}{f.kind==="textarea"?<textarea value={data[f.key]??""} rows={4} required={f.required} onChange={e=>change(f.key,e.target.value)}/>:f.kind==="select"?<select value={data[f.key]??""} required={f.required} onChange={e=>change(f.key,e.target.value)}>{!f.required&&<option value="">None</option>}{f.options.map(o=><option key={o}>{o}</option>)}</select>:<input type={f.kind==="number"?"number":f.kind} step={f.kind==="number"?"any":undefined} value={data[f.key]??""} required={f.required} onChange={e=>change(f.key,e.target.value)}/>}</label>)}
   <label>Status<select value={status} onChange={e=>{setStatus(e.target.value);setResult(null);setNotice("");}}>{m.statuses.map(st=><option key={st}>{st}</option>)}</select></label>
   <div className={s.actions}><button type="button" className={s.secondary} onClick={()=>checked(false)}>Calculate / check</button><button className={s.primary} type="submit">Save sample record</button></div>
   {error&&<p className={s.error} role="alert">{error}</p>}{notice&&<p className={s.success} role="status"><CheckCircle2 size={16}/>{notice}</p>}
   </form></section><aside className={s.card}><h2>Calculated results</h2>{result?<><div className={s.metrics}>{Object.entries(result.metrics).map(([k,v])=><div key={k}><small>{k}</small><strong>{String(v)}</strong></div>)}</div><p className={result.blocked?s.error:s.guide}>{result.action}</p>{result.detail.length>0&&<div className={s.tableScroll}><table><thead><tr>{(detailColumns[m.id]??[]).map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>{result.detail.map((row,i)=><tr key={i}>{row.map((value,j)=><td key={j}>{String(value)}</td>)}</tr>)}</tbody></table></div>}{result.draft&&<><h3>Draft for review</h3><p className={s.draft}>{result.draft}</p></>}</>:<p className={s.guide}>Run the checks to see calculations, workflow results and next steps.</p>}<h3>Integration scope</h3><p className={s.guide}>{m.external}</p></aside></div>
  <section className={s.card}><div className={s.cardHead}><h2>Sample records ({rows.length})</h2><button className={s.secondary} onClick={()=>{setRows(sampleRows(m));clear();}}><RotateCcw size={16}/> Reset examples</button></div><div className={s.tableScroll}><table><thead><tr><th>Record</th><th>Status</th><th>Action</th></tr></thead><tbody>{rows.map(row=><tr key={row.id}><td>{row.data[m.summary]}</td><td>{row.status}</td><td><button className={s.rowButton} onClick={()=>open(row)}>Edit</button><button className={s.rowButton} onClick={()=>{setRows(prev=>prev.filter(r=>r.id!==row.id));if(editing===row.id)clear();}}>Remove</button></td></tr>)}</tbody></table></div>{rows.length===0&&<p className={s.guide}>No sample records. Add one using the editor.</p>}</section>
 </div></main>
}
