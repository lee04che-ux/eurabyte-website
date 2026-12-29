"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import s from "./Subscription.module.css";
type BillingState={state?:string;approvalUrl?:string;workspacePath?:string;verifiedPayment?:boolean;canStart?:boolean;canCancel?:boolean;renewalStopped?:boolean;paymentAwaitingVerification?:boolean;error?:string};
const safeApproval=(value:string|undefined)=>{try{const u=new URL(value??"");return u.protocol==="https:"&&u.hostname==="www.paypal.com"&&!u.port&&!u.username&&!u.password&&u.pathname==="/webapps/billing/subscriptions"?u.href:null}catch{return null}};
export default function PayPalLiveCheckout(){
 const [name,setName]=useState(""),[market,setMarket]=useState(false),[confirmed,setConfirmed]=useState(false),[cancelConfirmed,setCancelConfirmed]=useState(false),[busy,setBusy]=useState(false),[result,setResult]=useState<BillingState>({});
 const pending=useRef(false);
 const call=useCallback(async(action:"status"|"start"|"cancel")=>{
  if(pending.current)return;pending.current=true;setBusy(true);
  try{const r=await fetch("/api/paypal/live-checkout",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,country:market?"DE":null,currency:"EUR",businessName:name,confirm:action==="cancel"?cancelConfirmed:confirmed&&market})});const data=await r.json();setResult(data);const approval=safeApproval(data.approvalUrl);if(r.ok&&action==="start"&&approval)window.location.assign(approval);}
  catch{setResult(prev=>({...prev,error:"Billing service unavailable. Refresh your status before trying again."}))}
  finally{pending.current=false;setBusy(false)}
 },[name,market,confirmed,cancelConfirmed]);
 useEffect(()=>{void call("status")},[]);
 useEffect(()=>{if(!result.state||!["ACTIVE","APPROVAL_PENDING","CANCELLATION_PENDING","SUSPENDED"].includes(result.state)||result.verifiedPayment&&!result.renewalStopped)return;const timer=window.setInterval(()=>{if(document.visibilityState==="visible")void call("status")},30000);return()=>window.clearInterval(timer)},[call,result.state,result.verifiedPayment,result.renewalStopped]);
 const approval=safeApproval(result.approvalUrl),workspace=typeof result.workspacePath==="string"&&/^\/workspace\/tenant\/w-[a-f0-9]{32}$/.test(result.workspacePath)?result.workspacePath:null;
 return <section className={s.card} style={{marginTop:20}}><h2>PayPal subscription</h2><p className={s.muted}>OrderFlow · €49 per month · Germany. PayPal collects the recurring subscription payment; your workspace opens only after verified payment. Cancel recurring billing at any time.</p>
 {result.canStart&&!workspace?<form className={s.form} onSubmit={e=>{e.preventDefault();void call("start")}}><label>Workspace name<input value={name} onChange={e=>setName(e.target.value)} required minLength={2} maxLength={80}/></label><label className={s.checkbox}><input type="checkbox" checked={market} onChange={e=>setMarket(e.target.checked)} required/><span>My billing country is Germany.</span></label><label className={s.checkbox}><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} required/><span>I agree to the recurring €49 monthly PayPal subscription.</span></label><button className={s.primary} type="submit" disabled={busy||!market||!confirmed||name.trim().length<2}>Subscribe with PayPal</button></form>:null}
 {approval&&result.state==="APPROVAL_PENDING"&&<><p role="status">Your subscription is waiting for approval. Resume your existing checkout instead of creating another.</p><a className={s.primary} href={approval}>Continue to PayPal</a></>}
 {result.state==="reconciliation_required"&&<p role="alert">Your previous checkout requires reconciliation. Contact EURABYTE support before attempting another subscription.</p>}
 {result.paymentAwaitingVerification&&<p role="status">Awaiting confirmed payment. Your workspace will appear once PayPal confirms settlement. Do not pay again.</p>}
 {workspace&&<a className={s.primary} href={workspace}>Open your workspace</a>}
 {result.renewalStopped&&<p role="status">Recurring billing has stopped. If your paid term is still active, workspace access continues until it ends.</p>}
 {result.canCancel&&<div className={s.form}><label className={s.checkbox}><input type="checkbox" checked={cancelConfirmed} onChange={e=>setCancelConfirmed(e.target.checked)}/><span>Stop future recurring payments. Existing paid access remains until the end of the paid term.</span></label><button type="button" className={s.secondary} disabled={!cancelConfirmed||busy} onClick={()=>void call("cancel")}>Cancel recurring billing</button></div>}
 {result.state==="not_started"&&!result.canStart&&<p role="status">Live checkout is not open yet.</p>}
 <button type="button" className={s.secondary} disabled={busy} onClick={()=>void call("status")}>Refresh billing status</button>{busy&&<p role="status">Checking billing…</p>}{result.error&&<p role="alert" className={s.error}>{result.error}</p>}</section>
}
