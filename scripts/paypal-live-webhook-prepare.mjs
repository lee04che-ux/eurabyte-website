// One-shot non-billing configuration: create only the dedicated live webhook.
// Does not activate a plan, make a subscription, create a charge or grant access.
import {pathToFileURL} from "node:url";
import {liveBridgeConfigured,liveCheckoutEnabled,liveToken,liveProvider,liveWriter} from "../lib/paypal-live-server.mjs";
const URL="https://live-webhook.apps.eurabyte.com/api/paypal/live-webhook";
const events=["PAYMENT.SALE.COMPLETED","PAYMENT.SALE.REFUNDED","PAYMENT.SALE.REVERSED","BILLING.SUBSCRIPTION.ACTIVATED","BILLING.SUBSCRIPTION.CANCELLED","BILLING.SUBSCRIPTION.EXPIRED","BILLING.SUBSCRIPTION.SUSPENDED","BILLING.SUBSCRIPTION.PAYMENT.FAILED"];
const must=(c,msg)=>{if(!c)throw Error(msg)};
export async function prepareLiveWebhook(env=process.env,request=fetch){
 must(liveBridgeConfigured(env)&&env.VERCEL_GIT_COMMIT_REF==="integration/paypal-billing-preflight"&&env.PAYPAL_LIVE_WEBHOOK_PREPARE==="register-dedicated-closed-v1"&&!liveCheckoutEnabled(env)&&env.PAYPAL_LIVE_CHECKOUT_ENABLED!=="true","WEBHOOK_PREPARE_GATE_CLOSED");
 const health=await liveWriter({action:"health"},undefined,env,request);
 must(health.ok===true&&health.planRegistered===true&&health.planActive===false,"PLAN_MUST_REMAIN_INACTIVE");
 const probe=await request(URL,{redirect:"error",cache:"no-store",signal:AbortSignal.timeout(12000)});
 must(probe.ok,"WEBHOOK_RECEIVER_UNREACHABLE");
 const data=await probe.json();must(data.service==="eurabyte-paypal-live-webhook"&&data.configured===false,"WRONG_RECEIVER_OR_ALREADY_ENABLED");
 const token=await liveToken(env,request),call=(path,body)=>liveProvider(token,path,body,undefined,request);
 const listed=await call("/v1/notifications/webhooks");
 must(Array.isArray(listed.webhooks),"WEBHOOK_LIST_INVALID");
 const matches=listed.webhooks.filter(x=>x.url===URL);must(matches.length<=1,"DUPLICATE_WEBHOOK");
 const created=matches.length===0;
 const entry=matches[0]??await call("/v1/notifications/webhooks",{url:URL,event_types:events.map(name=>({name}))});
 must(typeof entry.id==="string"&&/^[A-Za-z0-9-]{3,100}$/.test(entry.id),"WEBHOOK_ID_INVALID");
 const current=await call("/v1/notifications/webhooks/"+entry.id);
 const names=current.event_types?.map(x=>x.name)??[];
 must(current.id===entry.id&&current.url===URL&&events.every(name=>names.includes(name))&&names.every(name=>events.includes(name)),"WEBHOOK_CONFIG_MISMATCH");
 return {environment:"live",webhookId:current.id,url:URL,eventTypes:names,created,planActive:false,checkoutEnabled:false,chargeCreated:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{console.log("PAYPAL_LIVE_WEBHOOK_PREPARED "+JSON.stringify(await prepareLiveWebhook()))}catch(e){console.error("PAYPAL_LIVE_WEBHOOK_PREPARE_FAILED "+(/^[A-Z_]+$/.test(e?.message??"")?e.message:"UNAVAILABLE"));process.exitCode=1}
}
