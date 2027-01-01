"use client";
import {useEffect,useState} from "react";
import {products} from "@/lib/products";
import {formatAmount} from "@/lib/subscriptions";
import {supabaseBrowser} from "@/lib/supabaseBrowser";
type Offer={sku:string;tier:string;currency:string;monthly:number;annual:number};
export default function Offers({rows,signed}:{rows:Offer[];signed:boolean}){
 const [currency,set]=useState("INR"),[annual,toggle]=useState(false),[msg,say]=useState("");
 const [chosen,choose]=useState<string[]>([]),[busy,lock]=useState(false);
 useEffect(()=>{try{
 const pref=sessionStorage.getItem("eb-display-currency");if(pref&&rows.some(r=>r.currency===pref))set(pref);
 const draft=JSON.parse(sessionStorage.getItem("eb-offer")||"null");
 if(draft&&rows.some(r=>r.currency===draft.currency&&r.sku===draft.sku)){
 set(draft.currency);toggle(draft.annual===true);
 if(Array.isArray(draft.chosen))choose(products.filter(p=>draft.chosen.includes(p.slug)).slice(0,5).map(p=>p.slug));
 say("Review your "+draft.sku+" selection below and press Request to confirm.");
 sessionStorage.removeItem("eb-offer");
 }
 }catch{}},[rows]);
 const term=annual?"annual":"monthly";
 const selectedRates=rows.filter(o=>o.currency===currency&&chosen.includes(o.sku));
 const separate=selectedRates.reduce((sum,o)=>sum+o[term],0);
 async function ask(sku:string){
 if(busy)return;
 if(!signed){try{sessionStorage.setItem("eb-offer",JSON.stringify({sku,currency,annual,chosen}))}catch{}location.assign("/login?next=/pricing");return}
 lock(true);try{say("Saving request…");
 const db=supabaseBrowser();
 let {error}=await db.from("eb_requests").insert({sku,currency,term,...(sku==="business"?{requested_products:chosen}:{})});
 if(error?.code==="23505"&&sku==="business"){
 ({error}=await db.from("eb_requests").update({requested_products:chosen}).match({sku,currency,term}).select("sku").single());
 }
 say(error&&error.code!=="23505"?"Could not save your request. Please try again.":"Request saved for "+sku+" · "+term+" · "+currency+". No charge or subscription has been created.");}catch{say("Unable to confirm. Please try again.")}finally{lock(false)}
 }
 return <section><div style={{display:"flex",flexWrap:"wrap",gap:16,alignItems:"center",marginBlock:24}}>
 <label>Currency <select style={{padding:10}} value={currency} onChange={e=>{set(e.target.value);try{sessionStorage.setItem("eb-display-currency",e.target.value)}catch{}}}>{Array.from(new Set(rows.map(r=>r.currency))).sort().map(c=><option key={c}>{c}</option>)}</select></label>
 <label><input type="checkbox" checked={annual} onChange={e=>toggle(e.target.checked)}/> Annual billing · save 20%</label></div>
 <p>Individual prices apply to one product. Annual totals are rounded to the currency’s smallest unit. Paid plans are available by request while checkout is being verified.</p>
 <div role="status" style={{position:"sticky",top:80,background:"#ffefbc",zIndex:3}}>{msg}</div>
 <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,280px),1fr))",gap:16,marginBlock:28}}>
 {["Basic","Standard","Advanced","Business","Complete suite","Enterprise"].map(t=>{
 const list=rows.filter(x=>x.currency===currency&&x.tier===t),r=list[0];
 return <article key={t} style={{background:t==="Standard"?"#e2f4ed":"#f4f5f7",borderRadius:18,padding:24,lineHeight:1.65,color:"#122b35"}}>
 <h2>{t}</h2><strong style={{fontSize:26}}>{r?formatAmount(r[term],currency):t==="Enterprise"?"Custom":"Unavailable"}</strong>{r&&(annual?" / year":" / month")}
 {["Basic","Standard","Advanced"].includes(t)?<><p>Per product · 14 days free</p>{list.map(o=><div style={{display:"flex",flexWrap:"wrap",justifyContent:"space-between",alignItems:"center",borderTop:"1px solid #c9d6d6",paddingBlock:9}} key={o.sku}><a href={"/products/"+o.sku}>{products.find(p=>p.slug===o.sku)?.name} ↗</a> <button style={{float:"right",cursor:"pointer",padding:4}} onClick={()=>ask(o.sku)}>Request {term}</button></div>)}</>:r?<><p>{t==="Business"?"Select five preferred products for review. We’ll confirm availability before billing.":"Includes all 23 products."}</p>{t==="Business"&&<fieldset style={{marginBlock:14}}><legend>{chosen.length} of 5 selected</legend>
 <div style={{maxHeight:260,overflowY:"auto"}}>{products.map(p=>{const price=rows.find(o=>o.sku===p.slug&&o.currency===currency);return <label key={p.slug} style={{display:"block",paddingBlock:7}}><input type="checkbox" checked={chosen.includes(p.slug)} disabled={!price||busy||chosen.length===5&&!chosen.includes(p.slug)} onChange={e=>choose(e.target.checked?[...chosen,p.slug]:chosen.filter(x=>x!==p.slug))}/> {p.name} · {price?formatAmount(price[term],currency):"Unavailable"}</label>})}</div>
 {chosen.length===5&&selectedRates.length===5&&<div role="status" style={{marginTop:12,padding:12,background:"white",borderRadius:10}}>
 <p>Five individual plans cost {formatAmount(separate,currency)} per {annual?"year":"month"}.</p>
 <b>{separate>r[term]?"Business saves "+formatAmount(separate-r[term],currency):separate<r[term]?"Individual plans save "+formatAmount(r[term]-separate,currency):"Both options cost the same."}</b>
 </div>}
 </fieldset>}
 <button disabled={busy||t==="Business"&&chosen.length!==5} style={{padding:10,cursor:"pointer",border:"1px solid",borderRadius:10}} onClick={()=>ask(r.sku)}>Request {term}</button></>:<p><a href="/contact">Discuss your requirements ↗</a></p>}
 </article>})}</div></section>
}