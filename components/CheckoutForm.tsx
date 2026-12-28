"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {ArrowRight,CheckCircle2} from "lucide-react";
import {DEMO_PLAN} from "@/lib/subscriptions";
import s from "./Subscription.module.css";
export default function CheckoutForm({slug,existingName,enabled}:{slug:string;existingName?:string;enabled:boolean}){
 const [name,setName]=useState(existingName??"");
 const [confirm,setConfirm]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const router=useRouter();
 async function activate(e:React.FormEvent){e.preventDefault();if(busy||!enabled||!confirm)return;setBusy(true);setError("");try{
  const res=await fetch("/api/subscriptions",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"activate",product:slug,businessName:name,confirm})});
  const result=await res.json();if(!res.ok)throw Error(result.error||"Could not activate subscription.");
  if(typeof result.workspace!=="string"||!/^\/workspace\/tenant\/[a-z0-9-]+$/.test(result.workspace))throw Error("Unexpected workspace response.");
  router.push(result.workspace);router.refresh();
 }catch(e){setError(e instanceof Error?e.message:"Please try again.");setBusy(false);}}
 if(!enabled)return <div className={s.warning}><strong>Live checkout is not available yet.</strong><p>International PayPal and INR domestic checkout are being verified separately. You can continue using the product demo.</p></div>;
 return <form onSubmit={activate} className={s.form}>
 <label>Business or workspace name<input required minLength={2} maxLength={80} value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Acme Studio" readOnly={!!existingName}/></label>
 <p className={s.muted}>A unique address will be assigned automatically. {existingName?"Your previous workspace and records will be restored.":"You can start adding your own records after activation."}</p>
 <div className={s.method}><div><CheckCircle2 size={20} color="#27866a"/><strong>Payment simulator</strong></div><span>PayPal is not connected. No payment credentials or card details are needed.</span></div>
 <div className={s.summary}><span>Test total (monthly)</span><strong>{DEMO_PLAN.display}</strong></div><div className={s.summary}><span>Actual charge</span><strong>€0.00</strong></div>
 <label className={s.checkbox}><input type="checkbox" required checked={confirm} onChange={e=>setConfirm(e.target.checked)}/><span>I understand this is a simulated payment and no money will be charged.</span></label>
 <button className={s.primary} disabled={busy||!confirm||name.trim().length<2} type="submit">{busy?"Activating workspace…":existingName?"Reactivate test subscription":"Simulate payment & activate"} <ArrowRight size={18}/></button>
 {error&&<p role="alert" className={s.error}>{error}</p>}
 </form>
}

