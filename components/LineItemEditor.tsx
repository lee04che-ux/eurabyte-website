"use client";
import {Plus,Trash2} from "lucide-react";
import {editableRows,encodeRows} from "@/lib/line-items.mjs";
import s from "./TrialWorkspace.module.css";
type Schema={columns:string[];types:string[];key:string};
export default function LineItemEditor({label,schema,value,onChange,disabled,required}:{label:string;schema:Schema;value:string;onChange:(v:string)=>void;disabled:boolean;required:boolean}){
 let rows:string[][];try{rows=editableRows(value,schema.columns.length)}catch{return <fieldset className={s.lineEditor}><legend>{label}</legend><p role="alert">Saved line items could not be read. Contact support before editing this record.</p></fieldset>}
 const width=schema.columns.length;
 if(!rows.length)rows=[Array(width).fill("")];
 function update(i:number,j:number,v:string){onChange(encodeRows(rows.map((r,ri)=>ri===i?r.map((c,ci)=>ci===j?v:c):r)))}
 return <fieldset className={s.lineEditor}><legend>{label}{required?" *":""}</legend>
 <div className={s.lineScroll}><table className={s.lineTable}><thead><tr>{schema.columns.map(c=><th scope="col" key={c}>{c}</th>)}<th scope="col"><span className={s.srOnly}>Actions</span></th></tr></thead>
 <tbody>{rows.map((r,i)=><tr key={i} data-row={"Row "+(i+1)}>{r.map((v,j)=><td key={j} data-label={schema.columns[j]}><input aria-label={label+" row "+(i+1)+" "+schema.columns[j]} type={schema.types[j]} step={schema.types[j]==="number"?"any":undefined} inputMode={schema.types[j]==="number"?"decimal":undefined} maxLength={schema.types[j]==="text"?256:undefined} disabled={disabled} value={v} onChange={e=>update(i,j,e.target.value)}/></td>)}<td><button type="button" className={s.removeLine} aria-label={"Remove "+label+" row "+(i+1)} disabled={disabled} onClick={()=>onChange(encodeRows(rows.filter((_,ri)=>ri!==i)))}><Trash2 size={16}/></button></td></tr>)}</tbody></table></div>
 <button type="button" className={s.secondary} disabled={disabled||rows.length>=100} onClick={()=>onChange(encodeRows([...rows,Array(width).fill("")]))}><Plus size={16}/> Add row</button>
 </fieldset>
}