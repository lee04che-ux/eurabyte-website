"use client";
import {useMemo,useState} from "react";
import {AlertTriangle,ArrowRight,Download,Search,CheckCircle2,Clock3} from "lucide-react";
import {workspaceDecisions,decisionNames,type Decision} from "@/lib/workspace-decisions";
import type {Module,Row} from "@/lib/workspace";
import s from "./DecisionCenter.module.css";
import BusinessSnapshot from "./BusinessSnapshot";
import {downloadWorkbook} from "@/lib/xlsx-export";

export default function DecisionCenter({module:m,rows,onOpen,busy}:{module:Module;rows:Row[];onOpen:(r:Row)=>void;busy:boolean}){
 const items=useMemo(()=>workspaceDecisions(m,rows),[m,rows]);
 const [filter,setFilter]=useState<"all"|Decision["severity"]>("all");
 const [search,setSearch]=useState("");
 const shown=items.filter(i=>(filter==="all"||i.severity===filter)&&[i.record,i.owner,i.title,i.reason,i.next].some(t=>t.toLowerCase().includes(search.trim().toLowerCase())));
 const critical=items.filter(i=>i.severity==="critical").length,high=items.filter(i=>i.severity==="high").length;
 function save(){downloadWorkbook(m.slug+"-action-queue",[{name:"Actions",rows:[["Record","Status","Priority","Issue","Evidence","Next step","Owner","Due"],...shown.map(i=>[i.record,i.status,i.severity,i.title,i.reason,i.next,i.owner,i.due||""])]}])}
 return <section className={s.panel} aria-label="Decision center">
  <div className={s.head}><div><span className={s.eyebrow}>WORK TO DO</span><h2>{decisionNames[m.id]||"Action queue"}</h2><p>Prioritized from your recorded data, not external monitoring. Review before taking action.</p></div><button type="button" className={s.control} disabled={!shown.length} onClick={save}><Download size={16}/> Export actions</button></div>
  <BusinessSnapshot module={m} rows={rows}/>
  <div className={s.stats}>
   <button type="button" aria-pressed={filter==="all"} onClick={()=>setFilter("all")}><span><Clock3 size={17}/> All actions</span><strong>{items.length}</strong></button>
   <button type="button" aria-pressed={filter==="critical"} onClick={()=>setFilter("critical")}><span><AlertTriangle size={17}/> Critical</span><strong className={s.red}>{critical}</strong></button>
   <button type="button" aria-pressed={filter==="high"} onClick={()=>setFilter("high")}><span>High priority</span><strong className={s.amber}>{high}</strong></button>
   <button type="button" aria-pressed={filter==="normal"} onClick={()=>setFilter("normal")}><span>Routine</span><strong>{items.length-critical-high}</strong></button>
  </div>
  <label className={s.search}><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Find record, owner or action" aria-label="Search action queue"/></label>
  {shown.length?<div className={s.list}>{shown.map(i=><article className={s.item} key={i.id}><div className={s.itemMain}><div className={s.meta}><span className={s.priority} data-level={i.severity}>{i.severity}</span><span>{i.record} · {i.status}</span></div><h3>{i.title}</h3><p>{i.reason}</p><p className={s.next}>{i.next}</p><small>{i.owner}{i.due?" · "+i.due:""}</small></div><button type="button" disabled={busy} className={s.control} onClick={()=>{const r=rows.find(r=>r.id===i.id);if(r)onOpen(r)}}>Open record <ArrowRight size={16}/></button></article>)}</div>:<div className={s.empty}><CheckCircle2 size={24}/><div><strong>{rows.length?items.length?"No matching actions":"No actions identified":"No records yet"}</strong><p>{rows.length?items.length?"Change your search or priority filter.":"Current records show no open exceptions under this product’s rules.":"Add records below to generate relevant next actions."}</p></div></div>}
 </section>
}
