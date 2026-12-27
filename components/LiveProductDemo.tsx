"use client";
import {useState} from "react";
import {RotateCcw,CheckCircle2,AlertCircle,ArrowUpRight} from "lucide-react";
import Link from "next/link";
import {example,validate,type Module} from "@/lib/workspace";
import {quickFields,lineSchemas} from "@/lib/workspace-ui";
import {displayMetric,displayLabel} from "@/lib/product-display";
import LineEditor from "./LineEditor";
export default function LiveProductDemo({module:m,compact=false}:{module:Module;compact?:boolean}){
 const [data,setData]=useState(()=>example(m)),[status,setStatus]=useState(m.statuses[0]);
 let result:ReturnType<typeof validate>["result"]|null=null,error="";try{result=validate(m,data,status).result}catch(e){error=e instanceof Error?e.message:"Check inputs"}
 const keys=quickFields[m.id]||[m.summary],fields=m.fields.filter(f=>keys.includes(f.key));const schema=lineSchemas[m.id];
 const compactOrder=compact&&m.id==="order",line=data.lines?.split("\n")[0].split(",")||[];
 function editOrder(index:number,value:string){setData(d=>{const rows=d.lines.split("\n"),first=rows[0].split(",");first[index]=value;rows[0]=first.join(",");return {...d,lines:rows.join("\n")}})}
 const focusMetrics:Record<string,string[]>={order:["Order total ₹","Issues"],quote:["Total ₹","Discount ₹"],pay:["Balance ₹","Days overdue"],stock:["Available","Suggested reorder"],insight:["Contribution ₹","Margin %"]};
 const shown=result?Object.entries(result.metrics):[];const preferred=compact&&focusMetrics[m.id]?shown.filter(([k])=>focusMetrics[m.id].includes(k)):shown;

 return <div className={"live-demo "+(compact?"live-compact":"")}><div className="live-head"><span><i/> Interactive sample</span><button type="button" aria-label={"Reset "+m.name+" sample"} onClick={()=>{setData(example(m));setStatus(m.statuses[0])}}><RotateCcw size={15}/></button></div><div className="live-fields">{compactOrder?<><label>First item quantity<input aria-label="First item quantity" type="number" min="1" step="any" value={line[1]||""} onChange={e=>editOrder(1,e.target.value)}/></label><label>First item unit price<input aria-label="First item unit price" type="number" min="0" step="any" value={line[2]||""} onChange={e=>editOrder(2,e.target.value)}/></label></>:fields.map(f=>schema?.key===f.key?<LineEditor key={f.key} compact value={data[f.key]} schema={schema} onChange={v=>setData(d=>({...d,[f.key]:v}))}/>:<label key={f.key}>{f.label}{f.kind==="select"?<select value={data[f.key]} onChange={e=>setData(d=>({...d,[f.key]:e.target.value}))}>{f.options.map(o=><option key={o}>{o}</option>)}</select>:<input type={["number","date","time"].includes(f.kind)?f.kind:"text"} step={f.kind==="number"?"any":undefined} value={data[f.key]} onChange={e=>setData(d=>({...d,[f.key]:e.target.value}))}/>}</label>)}</div>{!compact&&<label className="live-status">Workflow status<select value={status} onChange={e=>setStatus(e.target.value)}>{m.statuses.map(s=><option key={s}>{s}</option>)}</select></label>}
 <div className="live-results" aria-live="polite">{result?<><div className="live-metrics">{preferred.slice(0,compact?2:4).map(([k,v])=><div key={k}><small>{displayLabel(k)}</small><strong>{displayMetric(k,v)}</strong></div>)}</div><p className={result.blocked?"live-warning":"live-ok"}>{result.blocked?<AlertCircle size={15}/>:<CheckCircle2 size={15}/>} {result.action}</p></>:<p className="live-warning"><AlertCircle size={16}/> {error}</p>}</div>{!compact&&<Link className="live-link" href={"/workspace/tools/"+m.slug}>Open full workspace <ArrowUpRight size={16}/></Link>}</div>
}
