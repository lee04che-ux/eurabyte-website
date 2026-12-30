"use client";
import {useEffect,useState} from "react";
import {supabaseBrowser} from "@/lib/supabaseBrowser";
import {formatAmount} from "@/lib/subscriptions";
type Rate={currency:string;monthly:number;annual:number;tier:string};
export default function ProductRate({slug}:{slug:string}){
 const [rows,set]=useState<Rate[]>([]),[currency,pick]=useState("INR");
 useEffect(()=>{
  let active=true;
  async function read(){
   try{
    const {data}=await supabaseBrowser().from("eb_offers").select("currency,monthly,annual,tier").eq("sku",slug).order("currency");
    if(!active||!data?.length)return;
    set(data);
    const c=sessionStorage.getItem("eb-display-currency");
    if(c&&data.some(r=>r.currency===c))pick(c);
   }catch{}
  }
  void read();return ()=>{active=false};
 },[slug]);
 const r=rows.find(x=>x.currency===currency);
 return <div style={{marginBlock:18,fontSize:16,lineHeight:1.65}}>
 {r&&<><label>{r.tier} · One product <select aria-label="Price currency" style={{padding:9,borderRadius:8,border:"1px solid #aabac8",fontSize:16}} value={currency} onChange={e=>{pick(e.target.value);try{sessionStorage.setItem("eb-display-currency",e.target.value)}catch{}}}>{rows.map(x=><option key={x.currency}>{x.currency}</option>)}</select></label>
 <div aria-live="polite"><strong>{formatAmount(r.monthly,currency)} / month</strong> or {formatAmount(r.annual,currency)} / year · save 20%</div></>}
 <a style={{textDecoration:"underline"}} href="/pricing">Compare prices and request access</a>
 </div>
}