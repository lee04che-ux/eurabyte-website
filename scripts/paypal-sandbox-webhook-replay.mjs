// One-shot, sandbox-only verification: extend exactly the existing sandbox hook,
// then request re-delivery of one already-paid pilot event. Never create a payment.
import {configuration} from "./paypal-preflight.mjs";
const must=(ok,message)=>{if(!ok)throw Error(message)};
const types=["PAYMENT.SALE.COMPLETED","PAYMENT.SALE.REFUNDED","PAYMENT.SALE.REVERSED","BILLING.SUBSCRIPTION.ACTIVATED","BILLING.SUBSCRIPTION.CANCELLED","BILLING.SUBSCRIPTION.SUSPENDED","BILLING.SUBSCRIPTION.EXPIRED","BILLING.SUBSCRIPTION.PAYMENT.FAILED"];
async function main(){
 must(process.env.VERCEL_ENV==="preview"&&process.env.VERCEL_GIT_COMMIT_REF==="integration/paypal-billing-preflight"&&process.env.PAYPAL_SANDBOX_WEBHOOK_REPLAY==="true","Not authorized for sandbox replay");
 const c=configuration();must(c.mode==="sandbox"&&c.webhookId,"Missing sandbox hook");
 const check=await fetch("https://sandbox-webhook.apps.eurabyte.com/api/paypal/sandbox-webhook",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}",redirect:"error",signal:AbortSignal.timeout(12000)});
 console.log("QA_PREVIEW_ALIAS_HTTP_STATUS",check.status);must(check.status>=400&&check.status<500,"Preview alias accepted unsigned POST");
 const edge=await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL+"/functions/v1/paypal-sandbox-reconcile",{method:"POST",headers:{"Content-Type":"application/json",apikey:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY},body:"{}",redirect:"error",signal:AbortSignal.timeout(12000)});
 console.log("QA_UNAUTHENTICATED_WRITER_STATUS",edge.status);must(edge.status===403,"Writer authentication check failed");console.log("QA_UNAUTHENTICATED_WRITER_REJECTED");
 const t=await fetch(c.base+"/v1/oauth2/token",{method:"POST",headers:{Authorization:"Basic "+Buffer.from(c.client+":"+c.secret).toString("base64"),"Content-Type":"application/x-www-form-urlencoded"},body:"grant_type=client_credentials",redirect:"error",signal:AbortSignal.timeout(12000)});
 must(t.ok,"Sandbox OAuth unavailable");const {access_token}=await t.json();
 async function provider(path,method="GET",body){
  const q=await fetch(c.base+path,{method,headers:{Authorization:"Bearer "+access_token,Accept:"application/json",...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:"error",signal:AbortSignal.timeout(15000)});
  if(!q.ok){let code="UNKNOWN";try{const e=await q.json();if(typeof e.name==="string"&&/^[A-Z][A-Z0-9_]{0,79}$/.test(e.name))code=e.name}catch{};const error=Error("PayPal "+method+" HTTP "+q.status+" "+code);error.status=q.status;throw error;}
  const raw=await q.text();return raw?JSON.parse(raw):null;
 }
 const hookPath="/v1/notifications/webhooks/"+encodeURIComponent(c.webhookId);
 let hook=await provider(hookPath);
 must(hook.url===process.env.NEXT_PUBLIC_SUPABASE_URL+"/functions/v1/paypal-sandbox-qa","Existing sandbox webhook does not match expected receiver");
 const wanted=[...new Set([...(hook.event_types??[]).map(x=>x.name),...types])];
 if(!types.every(x=>hook.event_types?.some(y=>y.name===x||y.name==="*"))){await provider(hookPath,"PATCH",[{op:"replace",path:"/event_types",value:wanted.map(name=>({name}))}]);hook=await provider(hookPath);}
 must(types.every(x=>hook.event_types?.some(y=>y.name===x||y.name==="*")),"Webhook event coverage incomplete");console.log("QA_ALL_EIGHT_WEBHOOK_TYPES_REGISTERED");
 const unsigned=await fetch(hook.url,{method:"POST",headers:{"Content-Type":"application/json"},body:"{}",redirect:"error",signal:AbortSignal.timeout(12000)});
 console.log("QA_REGISTERED_RECEIVER_UNSIGNED_STATUS",unsigned.status);must(unsigned.status===400,"Registered receiver did not reject unsigned request at handler");
 const end=new Date(),start=new Date(end.getTime()-3*86400000),utcSeconds=d=>d.toISOString().replace(/\.\d{3}Z$/,"Z");
 const eventPath="/v1/notifications/webhooks-events";let ev;
 try{ev=await provider(eventPath+"?"+new URLSearchParams({event_type:"PAYMENT.SALE.COMPLETED",start_time:utcSeconds(start),end_time:utcSeconds(end),page_size:"10"}));}
 catch(error){if(error.status!==400)throw error;console.log("QA_EVENT_FILTER_REJECTED",error.message);ev=await provider(eventPath+"?"+new URLSearchParams({event_type:"PAYMENT.SALE.COMPLETED"}));}
 must(Array.isArray(ev?.events),"Provider event-list response is invalid");
 console.log("QA_EVENT_LIST_READ_OK",ev.events.length);
 let matches=0;
 for(const e of ev.events??[]){
  const eventAt=Date.parse(e.create_time);if(e.event_type!=="PAYMENT.SALE.COMPLETED"||!Number.isFinite(eventAt)||eventAt<start.getTime()||eventAt>end.getTime()+60000)continue;
  const sub=e.resource?.billing_agreement_id;if(!/^I-[A-Z0-9]+$/.test(sub??"")||typeof e.id!=="string"||!/^WH-[A-Za-z0-9-]+$/.test(e.id))continue;
  const detail=await provider("/v1/billing/subscriptions/"+sub);
  if(detail.plan_id!==process.env.PAYPAL_SANDBOX_ORDERFLOW_PLAN_ID||detail.status!=="ACTIVE"||!detail.custom_id||detail.billing_info?.last_payment?.amount?.currency_code!=="EUR"||Number(detail.billing_info?.last_payment?.amount?.value)!==49)continue;
  matches++;await provider("/v1/notifications/webhooks-events/"+encodeURIComponent(e.id)+"/resend","POST",{webhook_ids:[c.webhookId]});
  console.log("QA_GENUINE_SANDBOX_EVENT_REDELIVERY_REQUESTED");break;
 }
 must(matches===1,"No matching genuine paid sandbox event available for replay");
}
try{await main()}catch(error){console.warn("SANDBOX_WEBHOOK_QA_PENDING",error instanceof Error?error.message:"unknown");}
