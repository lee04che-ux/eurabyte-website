"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import s from "./Subscription.module.css";
export default function ManageSubscription({workspaceId,live=false}:{workspaceId:string;live?:boolean}){
 const [confirm,setConfirm]=useState(false);const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [notice,setNotice]=useState("");const router=useRouter();
 async function cancel(){if(!confirm||busy)return;setBusy(true);setError("");try{const r=await fetch(live?"/api/paypal/cancel":"/api/subscriptions",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"cancel",workspaceId,confirm:true})});const d=await r.json();if(!r.ok)throw Error(d.error||"Could not cancel.");router.refresh();setConfirm(false);if(live)setNotice(d.message||"Cancellation requested.")}catch(e){setError(e instanceof Error?e.message:"Try again.")}finally{setBusy(false)}}
 return <div className={s.cancel}>{confirm?<><p>{live?"Cancel this recurring PayPal subscription? Access changes after verified provider confirmation.":"Cancel this test subscription and immediately lock the workspace?"}</p><button className={s.danger} onClick={cancel} disabled={busy}>{busy?"Cancelling…":"Confirm cancellation"}</button><button className={s.secondary} disabled={busy} onClick={()=>setConfirm(false)}>Keep subscription</button></>:<button className={s.danger} onClick={()=>setConfirm(true)}>{live?"Cancel PayPal subscription":"Cancel test subscription"}</button>}{notice&&<p role="status">{notice}</p>}{error&&<p role="alert" className={s.error}>{error}</p>}</div>;
}

