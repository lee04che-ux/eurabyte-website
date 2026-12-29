"use client";
import {supabaseBrowser} from "@/lib/supabaseBrowser";
import {useState} from "react";
export default function StartTrial({slug}:{slug:string}){
 const [msg,set]=useState(""),[busy,wait]=useState(false);
 return <form style={{paddingBlock:18,display:"grid",gap:12}} onSubmit={async e=>{
 e.preventDefault();if(busy)return;
 const business=String(new FormData(e.currentTarget).get("business")).trim();
 if(business.length<2)return set("Enter your business name.");
 wait(true);
 try{
 const db=supabaseBrowser();
 const {error}=await db.from("eb_trials").insert({slug,business});
 if(error&&error.code!=="23505")throw Error();
 const {data}=await db.from("product_workspaces").select("subdomain,status,period_end").eq("environment","trial").eq("product_slug",slug).single();
 if(!data)throw Error();
 if(data.status!=="active"||Date.parse(data.period_end)<=Date.now())set("Your trial has ended. See pricing for paid options.");
 else location.assign("/workspace/tenant/"+data.subdomain)
 }catch{set("Trial unavailable. Verify your email and check your dashboard for existing access.")}finally{wait(false)}
 }}>
 <h3>14-day free trial</h3><p>One per account and product. No card or automatic renewal.</p>
 <input style={{padding:12}} name="business" required maxLength={80} placeholder="Business name" aria-label="Business name"/>
 <button disabled={busy} style={{padding:14,borderRadius:8,background:"#123e3c",color:"white",cursor:"pointer"}}>{busy?"Checking access…":"Start or open trial"}</button><p role="status">{msg}</p></form>
}