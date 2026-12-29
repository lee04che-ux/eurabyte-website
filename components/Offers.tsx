"use client";
import {useState} from "react";
import {products} from "@/lib/products";
import {formatAmount} from "@/lib/subscriptions";
import {supabaseBrowser} from "@/lib/supabaseBrowser";
type Offer={sku:string;tier:string;currency:string;monthly:number;annual:number};
export default function Offers({rows,signed}:{rows:Offer[];signed:boolean}){
 const [currency,set]=useState("INR"),[annual,toggle]=useState(false),[msg,say]=useState("");
 const term=annual?"annual":"monthly";
 async function ask(sku:string){
 if(!signed){location.assign("/login?next=/pricing");return}
 say("Saving request…");
 const {error}=await supabaseBrowser().from("eb_requests").insert({sku,currency,term});
 say(error&&error.code!=="23505"?"Could not save your request. Please try again.":"Request saved for "+sku+" · "+term+" · "+currency+". No charge or subscription has been created.");
 }
 return <section><div style={{display:"flex",flexWrap:"wrap",gap:16,alignItems:"center",marginBlock:24}}>
 <label>Currency <select style={{padding:10}} value={currency} onChange={e=>set(e.target.value)}>{Array.from(new Set(rows.map(r=>r.currency))).sort().map(c=><option key={c}>{c}</option>)}</select></label>
 <label><input type="checkbox" checked={annual} onChange={e=>toggle(e.target.checked)}/> Annual billing · save 20%</label></div>
 <p>Individual prices apply to one product. Annual totals are rounded to the currency’s smallest unit. Paid plans are available by request while checkout is being verified.</p>
 <div role="status" style={{position:"sticky",top:80,background:"#ffefbc",zIndex:3}}>{msg}</div>
 <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,280px),1fr))",gap:16,marginBlock:28}}>
 {["Basic","Standard","Advanced","Business","Complete suite","Enterprise"].map(t=>{
 const list=rows.filter(x=>x.currency===currency&&x.tier===t),r=list[0];
 return <article key={t} style={{background:t==="Standard"?"#e2f4ed":"#f4f5f7",borderRadius:18,padding:24,lineHeight:1.65,color:"#122b35"}}>
 <h2>{t}</h2><strong style={{fontSize:26}}>{r?formatAmount(r[term],currency):"Custom"}</strong>{r&&(annual?" / year":" / month")}
 {list.length>1?<>{list.map(o=><div style={{borderTop:"1px solid #c9d6d6",paddingBlock:9}} key={o.sku}><a href={"/checkout/"+o.sku}>{products.find(p=>p.slug===o.sku)?.name} ↗</a> <button style={{float:"right",cursor:"pointer",padding:4}} onClick={()=>ask(o.sku)}>Request {term}</button></div>)}</>:r?<><p>{t==="Business"?"Discuss your product selection before ordering.":"Includes all 23 products."}</p><button style={{padding:10,cursor:"pointer"}} onClick={()=>ask(r.sku)}>Request {term}</button></>:<p><a href="/contact">Discuss your requirements ↗</a></p>}
 </article>})}</div></section>
}