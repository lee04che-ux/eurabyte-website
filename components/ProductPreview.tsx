"use client";
import { useState } from "react";
import { Boxes, CalendarDays, Layers, ArrowUpRight } from "lucide-react";
import { workflows, type WorkflowKey } from "@/lib/workflows";
import Link from "next/link";

const examples = [
  { workflow:"dispatch" as WorkflowKey, label:"Operations", icon:Boxes, title:"From order to dispatch.", copy:"Give a dispatcher one place to see which orders can ship and which still need stock.", app:"Dispatch desk", columns:["Order","Item","Status"], rows:[["SO-1042","Indigo twill","Ready to ship"],["SO-1043","Cotton poplin","Picking"],["SO-1044","Linen blend","Awaiting stock"]], service:"ERP / CRM / business system" },
  { workflow:"appointment" as WorkflowKey, label:"Client services", icon:CalendarDays, title:"Keep every appointment moving.", copy:"Help a care coordinator move a client from intake to booking and follow-up without chasing updates across spreadsheets.", app:"Appointment desk", columns:["Visit","Service","Status"], rows:[["09:30","Consultation","Confirmed"],["11:00","Follow-up","Check-in"],["14:15","Intake","Awaiting reply"]], service:"Web application" },
  { workflow:"release" as WorkflowKey, label:"Product teams", icon:Layers, title:"Turn feedback into a release.", copy:"Give a product team a shared view of what users requested, what is being tested and what is ready to launch.", app:"Release desk", columns:["Item","Feature","Status"], rows:[["PR-28","Account setup","Ready to ship"],["PR-31","Billing portal","Testing"],["PR-36","Mobile search","In review"]], service:"Custom software development" }
];
export default function ProductPreview() {
 const [active,setActive]=useState(0);
 const [completed,setCompleted]=useState(false);
 const item=examples[active];
 const workflow=workflows[item.workflow];
 return <section id="work" className="product-section"><div className="container">
   <div className="section-heading-grid examples-heading reveal"><div><p className="agency-eyebrow">Software in practice</p><h2>See software in action.</h2></div><p>Try these illustrative workflows. Each example shows how a business process could become simpler and more connected.</p></div>
   <div className="example-switch reveal">{examples.map(({label,icon:Icon},index)=><button key={label} aria-pressed={active===index} onClick={()=>{setActive(index);setCompleted(false);}}><Icon size={16}/>{label}</button>)}</div>
   <div className="product-spread reveal" aria-live="polite"><div><h3>{item.title}</h3><p>{item.copy}</p>
   <Link className="product-link" href={'/contact?service='+encodeURIComponent(item.service)+'&workflow='+item.workflow}>Build something like this <ArrowUpRight size={17}/></Link></div>
   <div className="desk-frame"><div className="desk"><header><item.icon size={22}/><strong>{item.app}</strong></header><table><caption>Illustrative data</caption><thead><tr>{item.columns.map(col=><th key={col}>{col}</th>)}</tr></thead><tbody>{item.rows.map(([id,name,status],index)=><tr key={id}><td>{id}</td><td>{name}</td><td><span className={'desk-status state-'+index}>{completed && index===0 ? workflow.result : status}</span></td></tr>)}</tbody></table>
   <div className="desk-demo"><p>{workflow.systems.join(" → ")}</p><button type="button" onClick={()=>setCompleted(!completed)}>{completed ? "Reset example" : workflow.action}</button>
   {completed && <p role="status">{workflow.detail}</p>}</div></div></div></div>
 </div></section>;
}
