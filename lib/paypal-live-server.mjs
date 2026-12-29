// Server side only. Live mode can never fall back to Sandbox.
import {PAYPAL_LIVE_BASE,verifiedLiveApprovalUrl,validateLivePlan,verifiedLivePayment} from "./paypal-live-verification.mjs";
export {verifiedLiveApprovalUrl,validateLivePlan};
export const LIVE_DB_ORIGIN="https://xcbxtyouiyswewvxpvgn.supabase.co";
export const LIVE_ORIGIN="https://eurabyte.com";
export const isSub=v=>typeof v==="string"&&/^I-[A-Z0-9]{1,40}$/.test(v);
export const isPayment=v=>typeof v==="string"&&/^[A-Za-z0-9-]{3,50}$/.test(v);
export const liveBridgeConfigured=(e=process.env)=>e.VERCEL_ENV==="production"&&e.PAYPAL_MODE==="live"&&e.NEXT_PUBLIC_SUPABASE_URL===LIVE_DB_ORIGIN&&!!e.NEXT_PUBLIC_SUPABASE_ANON_KEY&&/^[a-f0-9]{64}$/.test(e.PAYPAL_LIVE_WRITER_KEY||"");
export const liveWebhookEnabled=(e=process.env)=>liveBridgeConfigured(e)&&!!e.PAYPAL_CLIENT_ID&&!!e.PAYPAL_CLIENT_SECRET&&e.PAYPAL_LIVE_WEBHOOK_ENABLED==="true"&&/^[A-Za-z0-9-]{3,100}$/.test(e.PAYPAL_LIVE_WEBHOOK_ID||"");
export const liveCheckoutEnabled=(e=process.env)=>liveWebhookEnabled(e)&&e.PAYPAL_LIVE_CHECKOUT_ENABLED==="true";
// Initial release requires a single explicitly allowlisted buyer. Public access is a separate switch.
export const liveCheckoutAllowedForUser=(userId,e=process.env)=>liveCheckoutEnabled(e)&&typeof userId==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(userId)&&(e.PAYPAL_LIVE_CHECKOUT_ACCESS==="public"||(e.PAYPAL_LIVE_CHECKOUT_ACCESS==="pilot"&&userId===e.PAYPAL_LIVE_CHECKOUT_TEST_USER_ID));
const failed=()=>{throw Error("Live billing service unavailable")};
/** @param {object} payload @param {string|undefined} [jwt] @param {NodeJS.ProcessEnv} [env] @param {typeof fetch} [request] */
export async function liveWriter(payload,jwt=undefined,env=process.env,request=fetch){
 if(!liveBridgeConfigured(env))failed();
 const r=await request(LIVE_DB_ORIGIN+"/functions/v1/paypal-live-billing",{method:"POST",headers:{"Content-Type":"application/json",apikey:env.NEXT_PUBLIC_SUPABASE_ANON_KEY,"x-eurabyte-live-writer":env.PAYPAL_LIVE_WRITER_KEY,...(jwt?{Authorization:"Bearer "+jwt}:{})},body:JSON.stringify(payload),redirect:"error",cache:"no-store",signal:AbortSignal.timeout(12000)});
 if(!r.ok)failed();return r.json();
}
export async function liveToken(env=process.env,request=fetch){
 if(!liveBridgeConfigured(env)||!env.PAYPAL_CLIENT_ID||!env.PAYPAL_CLIENT_SECRET)failed();
 const r=await request(PAYPAL_LIVE_BASE+"/v1/oauth2/token",{method:"POST",headers:{Authorization:"Basic "+Buffer.from(env.PAYPAL_CLIENT_ID.trim()+":"+env.PAYPAL_CLIENT_SECRET.trim()).toString("base64"),"Content-Type":"application/x-www-form-urlencoded"},body:"grant_type=client_credentials",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(12000)});
 if(!r.ok)failed();const result=await r.json();if(typeof result.access_token!=="string"||!result.access_token)failed();return result.access_token;
}
/** @param {string} token @param {string} path @param {object|undefined} [body] @param {string|undefined} [requestId] @param {typeof fetch} [request] */
export async function liveProvider(token,path,body=undefined,requestId=undefined,request=fetch){
 if(typeof path!=="string"||!/^\/v1\/(billing|notifications)\//.test(path)||path.includes("..")||path.includes("\\"))failed();
 const r=await request(PAYPAL_LIVE_BASE+path,{method:body?"POST":"GET",headers:{Authorization:"Bearer "+token,Accept:"application/json",...(body?{"Content-Type":"application/json",Prefer:"return=representation"}:{}),...(requestId?{"PayPal-Request-Id":requestId}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:"error",cache:"no-store",signal:AbortSignal.timeout(15000)});
 if(!r.ok)failed();return r.status===204?{}:r.json();
}
export function matchesSubscription(detail,intent){
 return !!detail&&isSub(detail.id)&&(!intent.subscription_id||detail.id===intent.subscription_id)&&detail.plan_id===intent.provider_plan_id&&detail.custom_id===intent.id&&detail.plan_overridden!==true&&String(detail.quantity??"1")==="1";
}
export function readSignatureHeaders(headers){
 const h=Object.fromEntries(["transmission-id","transmission-time","transmission-sig","auth-algo","cert-url"].map(x=>[x.replaceAll("-","_"),headers.get("paypal-"+x)]));
 if(Object.values(h).some(x=>typeof x!=="string"||!x||x.length>4096)||h.auth_algo!=="SHA256withRSA"||!Number.isFinite(Date.parse(h.transmission_time)))return null;
 try{const url=new URL(h.cert_url);if(url.protocol!=="https:"||!["api.paypal.com","api-m.paypal.com"].includes(url.hostname)||url.port||url.username||url.password||url.search||url.hash||!/^\/v1\/notifications\/certs\/[A-Za-z0-9-]+$/.test(url.pathname))return null;}catch{return null}
 return h;
}
const lifecycle=new Set(["BILLING.SUBSCRIPTION.CANCELLED","BILLING.SUBSCRIPTION.EXPIRED","BILLING.SUBSCRIPTION.SUSPENDED","BILLING.SUBSCRIPTION.PAYMENT.FAILED"]);
const refunds=new Set(["PAYMENT.SALE.REFUNDED","PAYMENT.SALE.REVERSED"]);
export const liveEventValid=e=>typeof e?.id==="string"&&e.id.length>=3&&e.id.length<=150&&typeof e.event_type==="string"&&Number.isFinite(Date.parse(e.create_time))&&e.resource&&typeof e.resource==="object";
const result=(status,body)=>({status,body});
export async function processLiveEvent({event,headers,webhookId,provider,writer,now=Date.now()}){
 if(!liveEventValid(event)||!headers)return result(400,{error:"Invalid event"});
 const v=await provider("/v1/notifications/verify-webhook-signature",{...headers,webhook_id:webhookId,webhook_event:event});
 if(v?.verification_status!=="SUCCESS")return result(401,{error:"Unverified event"});
 const type=event.event_type,r=event.resource;
 if(type!=="PAYMENT.SALE.COMPLETED"&&!lifecycle.has(type)&&!refunds.has(type))return result(200,{verified:true,result:"ignored_event"});
 if((await writer({action:"seen",event:event.id})).seen===true)return result(200,{verified:true,result:"duplicate_event"});
 const base={action:"apply",event:event.id,type,eventAt:event.create_time};
 if(refunds.has(type)){
  const sale=r.sale_id??(type==="PAYMENT.SALE.REVERSED"?r.id:null);
  if(!isPayment(sale))return result(409,{error:"Refund reference requires reconciliation"});
  const applied=await writer({...base,payment:sale});
  return result(200,{verified:true,result:applied.result});
 }
 const id=type==="PAYMENT.SALE.COMPLETED"?r.billing_agreement_id:r.id;
 if(!isSub(id))return type==="PAYMENT.SALE.COMPLETED"?result(200,{verified:true,result:"not_subscription"}):result(409,{error:"Invalid subscription reference"});
 const {intent,registry}=await writer({action:"lookup",subscription:id});
 if(!intent||!registry)return result(503,{error:"Unknown subscription; retry after reconciliation"});
 const detail=await provider("/v1/billing/subscriptions/"+id);
 if(!matchesSubscription(detail,intent))return result(409,{error:"Subscription mismatch"});
 if(type!=="PAYMENT.SALE.COMPLETED"){
  // Signed events are authoritative history. The database rejects stale lifecycle transitions.
  const applied=await writer({...base,subscription:id});return result(200,{verified:true,result:applied.result});
 }
 // Only a matched, independently retrieved settled transaction can grant access.
 const lastAt=Date.parse(detail.billing_info?.last_payment?.time);
 if(!Number.isFinite(lastAt)||lastAt>now+300000)return result(503,{error:"Awaiting settled payment"});
 const start=new Date(lastAt-86400000),end=new Date(Math.min(now+300000,lastAt+86400000));
 const fmt=d=>d.toISOString().replace(/\.\d{3}Z$/,"Z");
 const rows=await provider("/v1/billing/subscriptions/"+id+"/transactions?"+new URLSearchParams({start_time:fmt(start),end_time:fmt(end)}).toString());
 const proof=verifiedLivePayment({event,detail,intent,registry,transactions:rows.transactions,now});
 if(!proof)return result(503,{error:"Payment proof not yet reconciled"});
 const applied=await writer({...base,...proof});
 return result(200,{verified:true,result:applied.result});
}
export async function readBoundedJson(req,max=262144){
 const reader=req.body?.getReader();if(!reader)throw Error("Missing body");
 let n=0,body="";const decoder=new TextDecoder();
 while(true){const x=await reader.read();if(x.done)break;n+=x.value.length;if(n>max){await reader.cancel();throw Error("Body too large")}body+=decoder.decode(x.value,{stream:true})}
 return JSON.parse(body+decoder.decode());
}
