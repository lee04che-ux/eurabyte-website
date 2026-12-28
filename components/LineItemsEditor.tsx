"use client";
import {useState} from "react";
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
export default function LineItemsEditor({schema,value,onChange,disabled}:{schema:Schema;value:string;onChange:(v:string)=>void;disabled:boolean}){
 const [raw,setRaw]=useState(false),rows=editableRows(value,schema.columns.length),useRaw=raw||rows===null;
 const update=(r:number,c:number,v:string)=>{if(!rows)return;onChange(serializeLines(rows.map((row,i)=>i===r?row.map((x,j)=>j===c?v:x):row)))};
 return <div className={s.editor}><div className={s.toolbar}><span>{rows===null?"Check pasted lines":rows.length+" line items"}</span><button type="button" disabled={disabled} onClick={()=>setRaw(!useRaw)}>{useRaw?"Use table editor":"Paste CSV"}</button></div>
 {useRaw?<><textarea rows={4} disabled={disabled} value={value} aria-label="CSV line items" onChange={e=>onChange(e.target.value)}/><small>Columns: {schema.columns.join(", ")}. One row per line. Correct the column count to return to the table.</small></>:<><div className={s.scroll}><table><thead><tr>{schema.columns.map(c=><th key={c}>{c}</th>)}<th aria-label="Remove"/></tr></thead><tbody>{(rows??[]).map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j}><input aria-label={schema.columns[j]+" line "+(i+1)} type={schema.types[j]} step={schema.types[j]==="number"?"any":undefined} value={v} disabled={disabled} onChange={e=>update(i,j,e.target.value)}/></td>)}<td><button title="Remove line" type="button" aria-label={"Remove line "+(i+1)} disabled={disabled} onClick={()=>onChange(serializeLines((rows??[]).filter((_,j)=>j!==i)))}><Trash2 size={16}/></button></td></tr>)}</tbody></table></div><button type="button" disabled={disabled||(rows?.length??0)>=100} onClick={()=>onChange(serializeLines([...(rows??[]),schema.columns.map(()=>"")]))}><Plus size={16}/> Add line</button></>}
 </div>
}
