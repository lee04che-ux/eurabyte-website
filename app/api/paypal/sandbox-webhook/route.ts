// Sandbox only. The registered PayPal webhook is verified again with the provider.
// No browser session or checkout return is necessary to provision a paid workspace.
import {NextResponse} from "next/server";
import {PAYPAL_SANDBOX_BASE,sandboxPilotEnabled,validSubscription,verifiedSandboxTransaction} from "@/lib/paypal-sandbox-checkout.mjs";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"no-store"}});
const subscription=(s:unknown):s is string=>typeof s==="string"&&/^I-[A-Z0-9]+$/.test(s);
const payment=(s:unknown):s is string=>typeof s==="string"&&/^[A-Za-z0-9-]{3,50}$/.test(s);
const lifecycle=new Set(["BILLING.SUBSCRIPTION.CANCELLED","BILLING.SUBSCRIPTION.EXPIRED","BILLING.SUBSCRIPTION.SUSPENDED","BILLING.SUBSCRIPTION.PAYMENT.FAILED","PAYMENT.SALE.REFUNDED","PAYMENT.SALE.REVERSED"]);
async function token(){
 const id=process.env.PAYPAL_CLIENT_ID,secret=process.env.PAYPAL_CLIENT_SECRET;if(!id||!secret)throw Error("Configuration");
 const r=await fetch(PAYPAL_SANDBOX_BASE+"/v1/oauth2/token",{method:"POST",headers:{Authorization:"Basic "+Buffer.from(id.trim()+":"+secret.trim()).toString("base64"),"Content-Type":"application/x-www-form-urlencoded"},body:"grant_type=client_credentials",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error("Provider authentication");const x=await r.json();if(typeof x.access_token!=="string")throw Error("Provider response");return x.access_token;
}
async function provider(access:string,path:string,body?:object){
 const r=await fetch(PAYPAL_SANDBOX_BASE+path,{method:body?"POST":"GET",headers:{Authorization:"Bearer "+access,Accept:"application/json",...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000),redirect:"error",cache:"no-store"});
 if(!r.ok)throw Error("Provider read failed");return r.json();
}
async function write(payload:object){
 const r=await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL+"/functions/v1/paypal-sandbox-reconcile",{method:"POST",headers:{"Content-Type":"application/json",apikey:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,"x-eurabyte-sandbox-writer":process.env.PAYPAL_SANDBOX_INTENT_WRITER_KEY!},body:JSON.stringify(payload),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error("Reconciliation unavailable");return r.json();
}
async function limitedBody(req:Request){
 const reader=req.body?.getReader();if(!reader)throw Error("Missing body");let n=0;const parts:Uint8Array[]=[];
 while(true){const x=await reader.read();if(x.done)break;n+=x.value.length;if(n>262144){await reader.cancel();throw Error("Body too large")}parts.push(x.value)}
 return JSON.parse(Buffer.concat(parts).toString("utf8"));
}
export async function POST(req:Request){
 if(!sandboxPilotEnabled()||!process.env.PAYPAL_WEBHOOK_ID)return reply({error:"Sandbox webhook disabled"},404);
 const headers=Object.fromEntries(["transmission-id","transmission-time","transmission-sig","auth-algo","cert-url"].map(x=>[x.replaceAll("-","_"),req.headers.get("paypal-"+x)]));
 if(Object.values(headers).some(x=>!x||x.length>4096)||headers.auth_algo!=="SHA256withRSA"||!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return reply({error:"Invalid signature headers"},400);
 let event;try{event=await limitedBody(req)}catch{return reply({error:"Invalid body"},400)}
 if(typeof event?.id!=="string"||event.id.length>150||typeof event.event_type!=="string"||!Number.isFinite(Date.parse(event.create_time)))return reply({error:"Invalid event"},400);
 try{
  const access=await token();
  const verified=await provider(access,"/v1/notifications/verify-webhook-signature",{...headers,webhook_id:process.env.PAYPAL_WEBHOOK_ID,webhook_event:event});
  if(verified.verification_status!=="SUCCESS")return reply({error:"Unverified event"},401);
  const type=event.event_type,r=event.resource;
  if(type==="PAYMENT.SALE.COMPLETED"||type==="BILLING.SUBSCRIPTION.ACTIVATED"){
   const id=type==="PAYMENT.SALE.COMPLETED"?r?.billing_agreement_id:r?.id;
   if(!subscription(id))return reply({verified:true,result:"not_subscription"});
   const {intent}=await write({action:"lookup",subscription:id});
   if(!intent)return reply({verified:true,result:"unknown_subscription"});
   if(intent.state==="closed")return reply({verified:true,result:"closed_intent"});
   const detail=await provider(access,"/v1/billing/subscriptions/"+id);
   if(!validSubscription(detail,intent))return reply({error:"Provider mismatch"},409);
   if(detail.status!=="ACTIVE"||!detail.billing_info?.last_payment)return type==="BILLING.SUBSCRIPTION.ACTIVATED"?reply({verified:true,result:"awaiting_payment"}):reply({error:"Payment not yet settled"},503);
   const end=new Date(),start=new Date(end.getTime()-7*86400000);
   const rows=await provider(access,"/v1/billing/subscriptions/"+id+"/transactions?"+new URLSearchParams({start_time:start.toISOString(),end_time:end.toISOString()}).toString());
   const proof=verifiedSandboxTransaction(detail,intent,rows.transactions);
   if(!proof)return reply({error:"Provider transaction not yet verified"},503);
   if(type==="PAYMENT.SALE.COMPLETED"&&proof.payment!==r?.id)return reply({error:"Transaction mismatch; review required"},409);
   const applied=await write({action:"payment",subscription:id,...proof});return reply({verified:true,fulfillment:applied.verified===true});
  }
  if(lifecycle.has(type)){
   const refund=type.startsWith("PAYMENT.SALE.");const id=refund?null:r?.id;const sale=refund?(r?.sale_id??(type==="PAYMENT.SALE.REVERSED"?r?.id:null)):null;
   if(refund?!payment(sale):!subscription(id))return reply({error:"Missing lifecycle reference"},409);
   if(!refund){const {intent}=await write({action:"lookup",subscription:id});if(!intent)return reply({verified:true,result:"unknown_subscription"});if(intent.state==="closed")return reply({verified:true,result:"closed_intent"});}
   return reply({verified:true,...await write({action:"lifecycle",event:event.id,type,subscription:id,payment:sale,eventAt:event.create_time})});
  }
  return reply({verified:true,result:"ignored_event"});
 }catch{return reply({error:"Sandbox reconciliation unavailable; retry delivery"},503)}
}
