"use client";
import { useState } from "react";
import { ArrowUpRight, CheckCircle2, Inbox, LayoutGrid, ListFilter } from "lucide-react";

const enquiries = [
  { id:"ENQ-024", title:"Export catalogue request", customer:"Textile buyer", status:"New enquiry", date:"Today" },
  { id:"ENQ-023", title:"Wholesale order enquiry", customer:"Distribution partner", status:"Reviewing", date:"Today" },
  { id:"ENQ-022", title:"Portal integration", customer:"Business customer", status:"Followed up", date:"Yesterday" },
];

export default function HeroWorkspace(){
  const [followed,setFollowed]=useState(false);
  const [filter,setFilter]=useState(false);
  const rows=enquiries.map((row,i)=>i===0&&followed?{...row,status:"Followed up"}:row).filter(row=>!filter||row.status!=="Followed up");
  return <div className="hero-visual-wrap">
    <div className="workspace-caption"><span>Example: enquiry management workspace</span><span>Illustrative data</span></div>
    <div className="workspace">
      <div className="workspace-top">
        <div className="workspace-brand"><img src="/brand-mark-transparent.svg" width="26" height="26" alt=""/><strong>Workspace</strong></div>
        <span className="workspace-quiet">Business operations</span>
      </div>
      <div className="workspace-layout">
        <aside aria-label="Workspace section" className="workspace-side">
          <span><LayoutGrid size={15}/> Overview</span><strong><Inbox size={15}/> Enquiries</strong>
        </aside>
        <div className="workspace-main">
          <div className="workspace-heading"><div><h2>Enquiries</h2><p>Keep every conversation moving.</p></div><button type="button" className={filter?"filter-button active":"filter-button"} aria-pressed={filter} onClick={()=>setFilter(!filter)}><ListFilter size={14}/>{filter?"Open only":"Filter"}</button></div>
          <div className="workspace-summary">
            <div><span>New</span><strong>{followed?0:1}</strong></div><div><span>In review</span><strong>1</strong></div><div><span>Followed up</span><strong>{followed?2:1}</strong></div>
          </div>
          <div className="workspace-table">
            <div className="workspace-table-head"><span>Enquiry</span><span>Status</span></div>
            {rows.map(row=><div className="workspace-row" key={row.id}><div><b>{row.title}</b><small>{row.customer} · {row.date}</small></div><span className={"workspace-status "+(row.status==="New enquiry"?"new":row.status==="Reviewing"?"review":"done")}>{row.status}</span></div>)}
          </div>
          <div className="workspace-action"><span>{followed?<><CheckCircle2 size={14}/> Sample enquiry updated</>:<>Try a sample workflow</>}</span><button type="button" onClick={()=>setFollowed(!followed)}>{followed?"Reset demo":"Mark followed up"} <ArrowUpRight size={13}/></button></div>
        </div>
      </div>
    </div>
    <p className="workspace-footnote">A practical example of how we turn scattered enquiries into an organized workflow.</p>
  </div>;
}
