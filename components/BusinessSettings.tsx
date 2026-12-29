"use client";
import {useState} from "react";
import BusinessLogoField from "./BusinessLogoField";
import {supabaseBrowser} from "@/lib/supabaseBrowser";
import {modules,type Fields} from "@/lib/workspace";
const labels:Fields={seller:"Business name",sellerAddress:"Registered address",country:"Tax country (two-letter code)",taxId:"Tax registration",taxName:"Tax label",tax:"Default tax %",currency:"Currency",contact:"Email or phone",notes:"Terms and payment instructions",color:"Brand colour"};
export default function BusinessSettings({initial,owner}:{initial:Fields;owner:string}){
 const [v,set]=useState(initial),[msg,say]=useState("");
 const currencies=modules.find(m=>m.id==="billing")!.fields.find(f=>f.key==="currency")!.options;
 function change(k:string,s:string){set(old=>({...old,[k]:s}));say("")}
 return <form style={{display:"grid",gap:12,padding:24,background:"#f4f7fa",borderRadius:16}} onSubmit={async e=>{
 e.preventDefault();const {error}=await supabaseBrowser().from("eb_profiles").upsert({user_id:owner,settings:v});say(error?"Could not save settings.":"Saved for new records. Existing documents stay unchanged.")}}>
 <h2>Business profile</h2><p>For new invoices, quotations and reports. Confirm tax rules for each transaction.</p>
 <BusinessLogoField value={v.logo||""} onChange={s=>change("logo",s)} disabled={false}/>
 {Object.entries(labels).map(([k,label])=><label key={k} style={{display:"grid",gap:4}}>{label}
 {k==="currency"?<select value={v.currency||"INR"} onChange={e=>change(k,e.target.value)}>{currencies.map(c=><option key={c}>{c}</option>)}</select>:<input style={{padding:10}} maxLength={k==="country"?2:600} type={k==="color"?"color":k==="tax"?"number":"text"} min={0} max={100} step="any" value={v[k]||(k==="color"?"#124d56":"")} onChange={e=>change(k,e.target.value)} onBlur={e=>{if(k==="country"){const c=e.target.value.toUpperCase();const taxName=({IN:"GST",DE:"MwSt.",FR:"TVA",GB:"VAT",US:"Sales tax",AU:"GST",SG:"GST",AE:"VAT",CA:"GST/HST"} as Fields)[c];if(!v.taxName&&taxName)change("taxName",taxName)}}}/>}</label>)}
 <button style={{padding:12,color:"white",background:"#124d56"}}>Save business profile</button><p role="status">{msg}</p></form>
}