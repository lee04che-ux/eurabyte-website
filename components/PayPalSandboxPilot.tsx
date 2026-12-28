"use client";
import {useEffect,useState} from "react";
import s from "./Subscription.module.css";
type Result={state?:string;approvalUrl?:string;providerReportedPayment?:boolean;verifiedPayment?:boolean;transactionStatus?:string;workspacePath?:string;error?:string};
export default function PayPalSandboxPilot(){
 const [name,setName]=useState("");const [confirm,setConfirm]=useState(false);const [busy,setBusy]=useState(false);
 const [result,setResult]=useState<Result>({});
 async function call(action:"status"|"start"){
  setBusy(true);try{const res=await fetch("/api/paypal/sandbox-checkout",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,businessName:name,confirm})});const value=await res.json();setResult(value);if(action==="start"&&res.ok&&typeof value.approvalUrl==="string"){const u=new URL(value.approvalUrl);if(u.protocol==="https:"&&u.hostname==="www.sandbox.paypal.com"&&!u.username&&!u.password&&!u.port)window.location.assign(u.href);}}catch{setResult({error:"Sandbox checkout is temporarily unavailable."})}finally{setBusy(false)}
 }
 useEffect(()=>{void call("status")},[]);
 const status=result.state;
 return <section className={s.card} style={{marginTop:20}}><h2>PayPal sandbox pilot</h2><p className={s.muted}>OrderFlow · EUR 49 monthly · Germany test market. Use a PayPal sandbox buyer only. No real money is charged. A completed sandbox payment opens a separate test workspace. No live workspace or real money is involved.</p>
 {status==="APPROVAL_PENDING"&&result.approvalUrl?<><p>Subscription created. PayPal buyer approval is pending.</p><a className={s.primary} href={result.approvalUrl}>Continue to PayPal sandbox</a></>:status==="reconciliation_required"?<p role="alert">An earlier attempt needs reconciliation. To prevent duplicate subscriptions, starting another checkout is blocked.</p>:status&&status!=="not_started"?<p role="status">Provider status: {status.replaceAll("_"," ")}. {result.verifiedPayment?"Sandbox payment verified. Your test workspace is ready.":result.transactionStatus==="UNCLAIMED"?"PayPal is waiting for the sandbox seller to accept this payment. Do not pay again.":result.providerReportedPayment?"PayPal reports a payment; completed transaction verification is pending.":"No verified payment recorded."}</p>:<form className={s.form} onSubmit={e=>{e.preventDefault();void call("start")}}><label>Workspace name<input value={name} onChange={e=>setName(e.target.value)} required minLength={2} maxLength={80}/></label><label className={s.checkbox}><input type="checkbox" checked={confirm} onChange={e=>setConfirm(e.target.checked)} required/><span>I understand this is a sandbox recurring subscription, not a live purchase.</span></label><button type="submit" className={s.primary} disabled={busy||!confirm||name.trim().length<2}>Continue to PayPal sandbox</button></form>}
 {result.verifiedPayment&&typeof result.workspacePath==="string"&&/^\/workspace\/tenant\/sb-[a-f0-9]{32}$/.test(result.workspacePath)&&<a className={s.primary} href={result.workspacePath}>Open PayPal sandbox workspace</a>}
 <button type="button" className={s.secondary} disabled={busy} onClick={()=>void call("status")}>Refresh payment status</button>{busy&&<p role="status">Checking sandbox checkout…</p>}{result.error&&<p className={s.error} role="alert">{result.error}</p>}</section>
}
