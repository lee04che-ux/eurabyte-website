"use client";
import {useEffect,useState} from "react";
import {Plus,Trash2,Upload} from "lucide-react";
import {parseCSV} from "@/lib/workspace";
import {serializeLines} from "@/lib/workspace-ui";
export default function LineEditor({value,onChange,schema,compact=false}:{value:string;onChange:(v:string)=>void;schema:{columns:string[];types:string[]};compact?:boolean}){
 const read=(v:string)=>{try{return parseCSV(v,schema.columns.length)}catch{return null}};
 const [lines,setLines]=useState<string[][]|null>(()=>read(value)),[raw,setRaw]=useState(false),[notice,setNotice]=useState("");
 useEffect(()=>{if(serializeLines(lines||[])!==value)setLines(read(value))},[value]); // Sync external record changes.
 function edit(next:string[][]){setLines(next);onChange(serializeLines(next))}
 return <div className="line-editor"><div className="line-toolbar"><strong>Line items</strong><button type="button" onClick={()=>setRaw(!raw)}>{raw?"Table view":"CSV view"}</button>{!compact&&<label className="line-upload"><Upload size={14}/> Import CSV<input type="file" accept=".csv,text/csv" onChange={async e=>{const f=e.target.files?.[0];if(!f)return; if(f.size>20000){setNotice("CSV exceeds the 20 KB field limit.");e.target.value="";return}setNotice("");const v=await f.text();setRaw(true);onChange(v);e.target.value=""}}/></label>}</div>{notice&&<p role="alert" className="live-warning">{notice}</p>}{raw||lines===null?<textarea aria-label="CSV rows" rows={4} maxLength={20000} value={value} onChange={e=>onChange(e.target.value)}/>:<><div className="line-scroll"><table><thead><tr>{schema.columns.map(c=><th key={c}>{c}</th>)}<th/></tr></thead><tbody>{lines.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}><input aria-label={schema.columns[j]+" "+(i+1)} type={schema.types[j]} step={schema.types[j]==="number"?"any":undefined} value={v} onChange={e=>edit(lines.map((row,k)=>k===i?row.map((cell,l)=>l===j?e.target.value:cell):row))}/></td>)}<td><button type="button" aria-label={"Remove line "+(i+1)} onClick={()=>edit(lines.filter((_,k)=>k!==i))}><Trash2 size={14}/></button></td></tr>)}</tbody></table></div><button type="button" disabled={lines.length>=100} onClick={()=>edit([...lines,schema.columns.map(()=>"")])}><Plus size={14}/> Add line</button></>}</div>
}
