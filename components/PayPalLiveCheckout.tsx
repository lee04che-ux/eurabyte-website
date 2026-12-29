"use client";
import {useCallback,useEffect,useMemo,useRef,useState} from "react";
import {BILLING_COUNTRIES,paypalMarketAllowed,preferredBillingCurrency,paypalCurrencyAllowed} from "@/lib/paypal-market.mjs";
import {formatAmount} from "@/lib/subscriptions";
import s from "./Subscription.module.css";
type Option={billing_term:"annual"|"monthly";currency:string;amount_minor:number};
type BillingState={state?:string;approvalUrl?:string;workspacePath?:string;verifiedPayment?:boolean;canStart?:boolean;canCancel?:boolean;renewalStopped?:boolean;paymentAwaitingVerification?:boolean;options?:Option[];error?:string};
const safeApproval=(value:string|undefined)=>{try{const u=new URL(value??"");return u.protocol==="https:"&&u.hostname==="www.paypal.com"&&!u.port&&!u.username&&!u.password&&u.pathname==="/webapps/billing/subscriptions"?u.href:null}catch{return null}};
export default function PayPalLiveCheckout({slug,productName}:{slug:string;productName:string}){
 const [name,setName]=useState(""),[country,setCountry]=useState(""),[currency,setCurrency]=useState(""),[confirmed,setConfirmed]=useState(false),[cancelConfirmed,setCancelConfirmed]=useState(false),[busy,setBusy]=useState(false),[result,setResult]=useState<BillingState>({});
 const pending=useRef(false);
 const [term,setTerm]=useState("monthly");
 const available=(result.options??[]).filter(x=>paypalCurrencyAllowed(x.currency)&&Number.isSafeInteger(x.amount_minor)&&x.amount_minor>0);
 const options=available.filter(x=>x.billing_term===term);
 const preferred=preferredBillingCurrency(country,options.map(x=>x.currency));
 const chosen=options.find(x=>x.currency===currency)??options.find(x=>x.currency===preferred);
 const countries=useMemo(()=>{const labels=new Intl.DisplayNames(["en"],{type:"region"});return BILLING_COUNTRIES.map(code=>({code,name:labels.of(code)??code})).sort((a,b)=>a.name.localeCompare(b.name))},[]);
 useEffect(()=>{setConfirmed(false)},[country,chosen?.currency,chosen?.amount_minor]);
 const call=useCallback(async(action:"status"|"start"|"cancel")=>{
  if(pending.current)return;pending.current=true;setBusy(true);
  try{const r=await fetch("/api/paypal/live-checkout",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,product:slug,term,country,currency:chosen?.currency,amountMinor:chosen?.amount_minor,businessName:name,confirm:action==="cancel"?cancelConfirmed:confirmed&&paypalMarketAllowed(country)})});const data=await r.json();setResult(data);const approval=safeApproval(data.approvalUrl);if(r.ok&&action==="start"&&approval)window.location.assign(approval);}
  catch{setResult(prev=>({...prev,error:"Billing service unavailable. Refresh your status before trying again."}))}
  finally{pending.current=false;setBusy(false)}
 },[slug,name,term,country,chosen?.currency,chosen?.amount_minor,confirmed,cancelConfirmed]);
 useEffect(()=>{void call("status")},[slug]);
 useEffect(()=>{if(!result.state||!["ACTIVE","APPROVAL_PENDING","CANCELLATION_PENDING","SUSPENDED"].includes(result.state)||result.verifiedPayment&&!result.renewalStopped)return;const timer=window.setInterval(()=>{if(document.visibilityState==="visible")void call("status")},30000);return()=>window.clearInterval(timer)},[call,result.state,result.verifiedPayment,result.renewalStopped]);
 const approval=safeApproval(result.approvalUrl),workspace=typeof result.workspacePath==="string"&&/^\/workspace\/tenant\/w-[a-f0-9]{32}$/.test(result.workspacePath)?result.workspacePath:null;
 return <section className={s.card} style={{marginTop:20}}><h2>PayPal subscription</h2><p className={s.muted}>{productName} · Choose a verified billing period. Available payment options depend on your country, verified catalog plans and PayPal buyer eligibility. Your workspace opens after confirmed payment.</p>
 {result.canStart&&!workspace?<form className={s.form} onSubmit={e=>{e.preventDefault();void call("start")}}><label>Billing period<select value={term} onChange={e=>{setTerm(e.target.value);setConfirmed(false);setCurrency("")}}><option value="monthly">Monthly</option><option value="annual">Annual · save 20%</option></select></label>{!options.length&&<p>No verified {term} plan is available yet.</p>}<label>Billing country or region<select value={country} onChange={e=>{setCountry(e.target.value);setCurrency("");setConfirmed(false)}} required><option value="">Select your actual billing country</option>{countries.map(x=><option key={x.code} value={x.code}>{x.name}</option>)}</select></label>
 {country==="IN"?<p role="status" className={s.warning}>PayPal cannot collect domestic payments from Indian customers. Contact EURABYTE for domestic billing options.</p>:country&&paypalMarketAllowed(country)?<><label>Billing currency<select value={chosen?.currency??""} onChange={e=>{setCurrency(e.target.value);setConfirmed(false)}} required>{options.map(x=><option key={x.currency} value={x.currency}>{x.currency} — {formatAmount(x.amount_minor,x.currency)} / {term==="annual"?"year":"month"}</option>)}</select></label>
 {chosen&&<p className={s.muted}>You will authorize {formatAmount(chosen.amount_minor,chosen.currency)} {chosen.currency} each {term==="annual"?"year":"month"}. PayPal may apply currency conversion or funding-method costs.</p>}
 <label>Workspace name<input value={name} onChange={e=>setName(e.target.value)} required minLength={2} maxLength={80}/></label><label className={s.checkbox}><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} required/><span>I confirm my billing country and agree to this {term} recurring PayPal price.</span></label><button className={s.primary} type="submit" disabled={busy||!confirmed||!chosen||name.trim().length<2}>Subscribe with PayPal</button></>:null}</form>:null}
 {approval&&result.state==="APPROVAL_PENDING"&&<><p role="status">Your subscription is waiting for approval. Resume your existing checkout instead of creating another.</p><a className={s.primary} href={approval}>Continue to PayPal</a></>}
 {result.state==="reconciliation_required"&&<p role="alert">Your previous checkout requires reconciliation. Contact EURABYTE support before attempting another subscription.</p>}
 {result.paymentAwaitingVerification&&<p role="status">Awaiting confirmed payment. Your workspace will appear once PayPal confirms settlement. Do not pay again.</p>}
 {workspace&&<a className={s.primary} href={workspace}>Open your workspace</a>}
 {result.renewalStopped&&<p role="status">Recurring billing has stopped. If your paid term is still active, workspace access continues until it ends.</p>}
 {result.canCancel&&<div className={s.form}><label className={s.checkbox}><input type="checkbox" checked={cancelConfirmed} onChange={e=>setCancelConfirmed(e.target.checked)}/><span>Stop future recurring payments. Existing paid access remains until the end of the paid term.</span></label><button type="button" className={s.secondary} disabled={!cancelConfirmed||busy} onClick={()=>void call("cancel")}>Cancel recurring billing</button></div>}
 {result.state==="not_started"&&!result.canStart&&<p role="status">Online billing for this product is not open yet. Contact EURABYTE for availability.</p>}
 <button type="button" className={s.secondary} disabled={busy} onClick={()=>void call("status")}>Refresh billing status</button>{busy&&<p role="status">Checking billing…</p>}{result.error&&<p role="alert" className={s.error}>{result.error}</p>}</section>
}
