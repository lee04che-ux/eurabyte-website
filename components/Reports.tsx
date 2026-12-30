"use client";
import {useState,useEffect} from "react";
import {snapshot,pdf,type Snapshot} from "@/lib/report";
import {supabaseBrowser} from "@/lib/supabaseBrowser";
import {zip,createWorkbook} from "@/lib/xlsx-export.mjs";
import type {Fields,Module,Row} from "@/lib/workspace";
import SummarySchedule from "./SummarySchedule";
import style from "./Reports.module.css";
function save(bytes:Uint8Array,name:string,type:string){
 const link=document.createElement("a");link.href=URL.createObjectURL(new Blob([new Uint8Array(bytes).buffer],{type}));link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
export function Viewer({doc,download=true}:{doc:Snapshot;download?:boolean}){
 const [letter,set]=useState(false),[msg,say]=useState(""),[file,ready]=useState<File>();
 return <section className={style.box}>
 <h2>{doc.name}</h2><h3>{doc.title}</h3>
 {doc.lines.map(([a,b],i)=><div className={style.row} key={i}><strong>{a}</strong><span>{b}</span></div>)}
 {download&&<div className={style.actions}><label><input type="checkbox" checked={letter} onChange={e=>{set(e.target.checked);ready(undefined)}}/> Letter instead of A4</label>
 <button onClick={async()=>{try{const bytes=await pdf(doc,letter);save(bytes,"report.pdf","application/pdf");ready(new File([new Uint8Array(bytes).buffer],"report.pdf",{type:"application/pdf"}))}catch{say("Could not create PDF. Check the logo and try again.")}}}>Download PDF</button>
 {file&&navigator.canShare?.({files:[file]})&&<button onClick={()=>navigator.share({files:[file]}).catch(()=>say("Sharing cancelled."))}>Share PDF</button>}
 <button onClick={async()=>{try{const bytes=await pdf(doc,letter);const u=URL.createObjectURL(new Blob([new Uint8Array(bytes).buffer],{type:"application/pdf"}));if(!window.open(u,"_blank"))say("Allow pop-ups or download the PDF to print.");setTimeout(()=>URL.revokeObjectURL(u),120000)}catch{say("Unable to prepare preview.")}}}>Print PDF</button></div>}<p role="status">{msg}</p></section>
}
type Doc={id:string;content:Snapshot;created_at:string};
type Share={token:string;document_id:string;expires:string;download:boolean};
export default function Reports({m,rows,profile,workspace}:{m:Module;rows:Row[];profile:Fields;workspace?:{id:string;businessName:string;environment:string}}){
 const [from,start]=useState(""),[to,end]=useState(""),[selected,choose]=useState<string[]>([]),[docs,list]=useState<Doc[]>([]),[links,update]=useState<Share[]>([]),[msg,say]=useState(""),[view,preview]=useState<Snapshot>(),[busy,lock]=useState(false),[days,expire]=useState(7),[allow,permit]=useState(false);
 const filtered=rows.filter(r=>{const d=r.data.date||r.createdAt.slice(0,10);return (!from||d>=from)&&(!to||d<=to)});
 const items=filtered.filter(r=>selected.includes(r.id));
 function make(r:Row){const doc=snapshot(m,r,profile,profile.seller||workspace?.businessName||"Sample",rows);if(!workspace||workspace.environment.includes("sandbox"))doc.title="SAMPLE · "+doc.title;return doc}
 async function reload(){
 if(!workspace)return;
 const db=supabaseBrowser();
 const {data,error}=await db.from("eb_documents").select("*").eq("workspace_id",workspace.id).order("created_at",{ascending:false}).limit(100);
 if(error)throw Error("Could not load archive.");
 list(data||[]);
 const result=await db.from("eb_links").select("*").gt("expires",new Date().toISOString());
 if(result.error)throw Error("Could not load sharing permissions.");
 update(result.data||[])
 }
 useEffect(()=>{reload().catch(()=>say("Archive unavailable."))},[workspace?.id]);
 async function run(fn:()=>Promise<void>){lock(true);say("");try{await fn()}catch(e){say(e instanceof Error?e.message:"Action failed. Please retry.")}finally{lock(false)}}
 const url=(l:Share)=>location.origin+"/shared#"+l.token;
 return <details className={style.box}><summary>Documents · PDF, Excel and sharing</summary>
 <fieldset disabled={busy} style={{border:0,minWidth:0}}>
 <div className={style.actions}>
 <label>From <input type="date" value={from} onChange={e=>start(e.target.value)}/></label>
 <label>Through <input type="date" value={to} onChange={e=>end(e.target.value)}/></label>
 <button onClick={()=>choose(filtered.map(r=>r.id))}>Select all {filtered.length}</button><button onClick={()=>choose([])}>Clear</button></div>
 <p>Uses document date when available, otherwise creation date in UTC. Review the full record before sharing.</p>
 <div style={{maxHeight:240,overflow:"auto"}}>{filtered.map(r=><div key={r.id} className={style.actions}>
 <label><input type="checkbox" checked={selected.includes(r.id)} onChange={e=>choose(e.target.checked?[...selected,r.id]:selected.filter(v=>v!==r.id))}/> {r.data[m.summary]} · {r.status}</label>
 <button onClick={()=>run(async()=>preview(make(r)))}>Preview / PDF</button>
 {workspace&&<button onClick={()=>run(async()=>{
 const {error}=await supabaseBrowser().from("eb_documents").insert({workspace_id:workspace.id,content:make(r)});
 if(error)throw Error("Archive save failed.");
 await reload();say("Saved a private copy.")})}>Archive copy</button>}</div>)}</div>
 <div className={style.actions}>
 <button disabled={!items.length} onClick={()=>run(async()=>{
 const files=[];let size=0;
 for(const r of items){const bytes=await pdf(make(r));size+=bytes.length;if(size>100000000)throw Error("Select fewer records for a ZIP under 100 MB.");files.push([m.slug+"-"+(files.length+1)+".pdf",bytes])}
 save(zip(files),m.slug+".zip","application/zip")
 })}>Download {items.length} PDFs as ZIP</button>
 <button disabled={!items.length} onClick={()=>run(async()=>save(createWorkbook([{name:"Reports",rows:[["Document","Field","Value"],...items.flatMap(r=>{const d=make(r);return d.lines.map(pair=>[d.title,...pair])})]}]),m.slug+".xlsx","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))}>Selected Excel</button>
 </div>
 {workspace&&<><SummarySchedule id={workspace.id}/><h3>Latest 100 archived copies</h3><div className={style.actions}><label>Link lifetime <select value={days} onChange={e=>expire(Number(e.target.value))}>{[1,7,30].map(d=><option key={d} value={d}>{d} days</option>)}</select></label>
 <label><input type="checkbox" checked={allow} onChange={e=>permit(e.target.checked)}/> Show download button</label></div>
 <p>Anyone with the link can read and copy this document until expiry or revocation.</p>
 {docs.map(d=><div key={d.id}><div className={style.actions}>
 <button onClick={()=>preview(d.content)}>{d.content.title} · {new Date(d.created_at).toLocaleDateString()}</button>
 <button onClick={()=>run(async()=>{const {error}=await supabaseBrowser().from("eb_links").insert({document_id:d.id,download:allow,expires:new Date(Date.now()+days*86400000).toISOString()});if(error)throw Error("Could not create link.");await reload()})}>Create link</button></div>
 {links.filter(l=>l.document_id===d.id).map(l=><div className={style.actions} key={l.token}>
 <span>Expires {new Date(l.expires).toLocaleString()} · {l.download?"PDF enabled":"View"}</span>
 <button onClick={()=>run(async()=>{await navigator.clipboard.writeText(url(l));say("Copied link.")})}>Copy link</button>
 <a href={"mailto:?body="+encodeURIComponent(url(l))}>Email</a>
 <a rel="noreferrer" target="_blank" href={"https://wa.me/?text="+encodeURIComponent(url(l))}>WhatsApp</a>
 <button onClick={()=>run(async()=>{const {error}=await supabaseBrowser().from("eb_links").delete().eq("token",l.token);if(error)throw Error("Revocation failed.");await reload();say("Revoked.")})}>Revoke</button></div>)}</div>)}</>}
 </fieldset><p role="status">{busy?"Working…":msg}</p>
 {view&&<><button onClick={()=>preview(undefined)}>Close preview</button><Viewer key={JSON.stringify(view)} doc={view}/></>}</details>
}