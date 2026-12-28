"use client";
import {Plus,Trash2} from "lucide-react";
import {serializeLines} from "@/lib/workspace-ui";
import s from "./LineItemsEditor.module.css";
type Schema={key:string;columns:string[];types:string[]};
// Parse partial cell edits without applying the business rules until the user checks/saves.
export function editableRows(text:string,width:number):string[][]|null{
 if(!text)return [];
 const rows:string[][]=[];let row:string[]=[],field="",quoted=false,closed=false;
 function cell(){row.push(field);field="";closed=false}
 function line(){cell();if(row.length!==width)throw Error("width");rows.push(row);row=[]}
 try{for(let i=0;i<text.length;i++){const c=text[i];
 if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++}else{quoted=false;closed=true}}else field+=c;continue}
 if(c==='"'&&!field&&!closed){quoted=true;continue}
 if(c===","){cell();continue}
 if(c==="\r"||c==="\n"){if(c==="\r"&&text[i+1]==="\n")i++;line();continue}
 if(closed||c==='"')return null;field+=c;
 }if(quoted)return null;if(row.length||field||closed)line();return rows.length<=100?rows:null}catch{return null}
}
export default function LineItemsEditor({schema,value,onChange,disabled,extraColumns,onColumns}:{schema:Schema;value:string;onChange:(v:string)=>void;disabled:boolean;extraColumns?:string;onColumns?:(v:string)=>void}){
 const rows=editableRows(value,schema.columns.length);
 let columns:{label:string;values:string[]}[]=[];try{const parsed=JSON.parse(extraColumns||"[]");if(Array.isArray(parsed))columns=parsed.filter(x=>x&&typeof x.label==="string"&&Array.isArray(x.values))}catch{}
 const sync=(next:typeof columns)=>onColumns?.(JSON.stringify(next));
 const update=(r:number,c:number,v:string)=>{if(!rows)return;onChange(serializeLines(rows.map((row,i)=>i===r?row.map((x,j)=>j===c?v:x):row)))};
 if(rows===null)return <div className={s.editor}><p role="alert">These legacy line items could not be opened safely. Review the saved record before resetting them.</p><button type="button" disabled={disabled} onClick={()=>{if(window.confirm("Clear incompatible line items?")){onChange("");sync([])}}}>Reset line items</button></div>;
 return <div className={s.editor}><div className={s.toolbar}><span>{rows.length} line items</span></div><div className={s.scroll}><table><thead><tr>{schema.columns.map(c=><th key={c}>{c}</th>)}{columns.map((c,i)=><th key={"x"+i}><input aria-label={"Custom column name "+(i+1)} placeholder="Column name" value={c.label} maxLength={35} disabled={disabled} onChange={e=>sync(columns.map((x,j)=>j===i?{...x,label:e.target.value}:x))}/><button type="button" aria-label={"Remove custom column "+(i+1)} disabled={disabled} onClick={()=>sync(columns.filter((_,j)=>i!==j))}><Trash2 size={12}/></button></th>)}<th aria-label="Remove"/></tr></thead><tbody>{rows.map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j}><input aria-label={schema.columns[j]+" line "+(i+1)} type={schema.types[j]} step={schema.types[j]==="number"?"any":undefined} value={v} disabled={disabled} onChange={e=>update(i,j,e.target.value)}/></td>)}{columns.map((c,j)=><td key={"x"+j}><input aria-label={(c.label||"Custom column")+" line "+(i+1)} value={c.values[i]??""} maxLength={150} disabled={disabled} onChange={e=>sync(columns.map((x,k)=>k===j?{...x,values:rows.map((_,n)=>n===i?e.target.value:x.values[n]??"")}:x))}/></td>)}<td><button title="Remove line" type="button" aria-label={"Remove line "+(i+1)} disabled={disabled} onClick={()=>{onChange(serializeLines(rows.filter((_,j)=>j!==i)));sync(columns.map(c=>({...c,values:rows.filter((_,j)=>j!==i).map((_,k)=>c.values[k>=i?k+1:k]??"")})))}}><Trash2 size={16}/></button></td></tr>)}</tbody></table></div><div className={s.toolbar}><button type="button" disabled={disabled||rows.length>=100} onClick={()=>{onChange(serializeLines([...rows,schema.columns.map(()=>"")]));sync(columns.map(c=>({...c,values:[...rows.map((_,i)=>c.values[i]??""),""]})))}}><Plus size={16}/> Add row</button>{onColumns&&<button type="button" disabled={disabled||columns.length>=5} onClick={()=>sync([...columns,{label:"",values:rows.map(()=>"")}])}><Plus size={16}/> Add column</button>}</div></div>
}
