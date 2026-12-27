"use client";
import { useState } from "react";
export default function PayPalSandboxTest({token,cancelled}:{token?:string;cancelled:boolean}){
 const [busy,setBusy]=useState(false),[accessCode,setAccessCode]=useState(""),[message,setMessage]=useState(""),[done,setDone]=useState(false);
 async function submit(){if(busy)return;setBusy(true);setMessage("");
  try{const r=await fetch(token?"/api/paypal/sandbox/capture":"/api/paypal/sandbox/order",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(token?{orderId:token}:{accessCode})});
   const j=await r.json();if(!r.ok)throw new Error(j.error||"Request failed.");
   if(token){if(j.test===true&&j.status==="COMPLETED"){setDone(true);setMessage("Sandbox capture verified. No money was charged. Test capture ID: "+j.id);}else throw new Error("Capture not verified.");}
   else{const u=new URL(j.approvalUrl);if(u.protocol!=="https:"||u.hostname!=="www.sandbox.paypal.com")throw new Error("Unexpected payment URL.");window.location.assign(u.href);}
  }catch(e){setMessage(e instanceof Error?e.message:"Sandbox request failed.");}finally{setBusy(false);}
 }
 return <section className="card"><h2 className="text-xl font-semibold mb-3">Sandbox test payment · USD 1.00</h2><p className="muted mb-4">This is an engineering test with a PayPal sandbox buyer account, not a commercial transaction. No real purchase, refund, or product access will be created.</p>
  {cancelled&&<p className="suite-inquiry mb-4">The test was cancelled. No capture was requested.</p>}
  {!token&&!done&&<label className="block mb-4">Test access code<input className="block w-full border rounded px-3 py-2 mt-1" type="password" autoComplete="off" value={accessCode} onChange={e=>setAccessCode(e.target.value)}/></label>}
  {!done&&<button className="btn suite-primary" onClick={submit} disabled={busy||!token&&!accessCode}>{busy?"Working…":token?"Capture approved sandbox order":"Continue to PayPal Sandbox"}</button>}
  {message&&<p role="status" className="suite-inquiry mt-4 break-words">{message}</p>}
 </section>
}
