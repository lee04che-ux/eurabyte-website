import {NextResponse} from "next/server";
import {paypalConfig,paypalApi,billingDb,assertPayment,validSubscription} from "@/lib/paypal-server";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const reply=(data:object,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
const lifecycle:Record<string,string>={"BILLING.SUBSCRIPTION.CANCELLED":"cancelled","BILLING.SUBSCRIPTION.SUSPENDED":"past_due","BILLING.SUBSCRIPTION.EXPIRED":"expired","BILLING.SUBSCRIPTION.PAYMENT.FAILED":"past_due"};
export async function POST(req:Request){
 if(process.env.PAYPAL_WEBHOOK_ENABLED!=="true"||!process.env.PAYPAL_WEBHOOK_ID)return reply({error:"Unavailable."},404);
 if(!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return reply({error:"JSON required."},415);
 const names=["paypal-auth-algo","paypal-cert-url","paypal-transmission-id","paypal-transmission-sig","paypal-transmission-time"];
 if(names.some(n=>!req.headers.get(n)))return reply({error:"Missing signature."},400);
 let event:any;try{const reader=req.body?.getReader();if(!reader)throw Error();let size=0;const chunks:Uint8Array[]=[];for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>256*1024){await reader.cancel();return reply({error:"Payload too large."},413)}chunks.push(value)}event=JSON.parse(Buffer.concat(chunks).toString("utf8"))}catch{return reply({error:"Invalid payload."},400)}
 if(typeof event?.id!=="string"||event.id.length>150||typeof event.event_type!=="string"||typeof event.resource!=="object"||!event.resource)return reply({error:"Malformed event."},400);
 try{
 const c=paypalConfig(),api=await paypalApi(c);
 const verified=await api("/v1/notifications/verify-webhook-signature",{auth_algo:req.headers.get(names[0]),cert_url:req.headers.get(names[1]),transmission_id:req.headers.get(names[2]),transmission_sig:req.headers.get(names[3]),transmission_time:req.headers.get(names[4]),webhook_id:process.env.PAYPAL_WEBHOOK_ID,webhook_event:event});
 if(verified.verification_status!=="SUCCESS")return reply({error:"Invalid signature."},401);
 const db=billingDb(),type=event.event_type,resource=event.resource;
 const existing=await db.from("paypal_event_receipts").select("event_id").eq("environment",c.mode).eq("event_id",event.id).maybeSingle();if(existing.error)throw Error();if(existing.data)return reply({ok:true,duplicate:true});
 const subscriptionId=type==="PAYMENT.SALE.COMPLETED"?resource.billing_agreement_id:lifecycle[type]?resource.id:null;
 if(type==="PAYMENT.SALE.REFUNDED"||type==="PAYMENT.SALE.REVERSED"){
  const sale=resource.sale_id??resource.parent_payment??resource.id;if(typeof sale!=="string"||sale.length>100)throw Error();
  const applied=await db.rpc("paypal_apply_verified_event",{p_environment:c.mode,p_event:event.id,p_type:type,p_subscription:null,p_payment:sale,p_paid_at:event.create_time,p_period_end:null,p_status:"past_due"});if(applied.error)throw Error();return reply({ok:true});
 }
 if(!validSubscription(subscriptionId)||!(type==="PAYMENT.SALE.COMPLETED"||lifecycle[type]))return reply({ok:true,ignored:true});
 const lookup=await db.from("paypal_checkout_intents").select("*").eq("environment",c.mode).eq("subscription_id",subscriptionId).maybeSingle();if(lookup.error)throw Error();
 const sub=await api("/v1/billing/subscriptions/"+encodeURIComponent(subscriptionId));
 let intent=lookup.data;
 if(!intent){
  if(typeof sub.custom_id!=="string"||!/^[-a-f0-9]{36}$/i.test(sub.custom_id))return reply({ok:true,ignored:true});
  const pending=await db.from("paypal_checkout_intents").select("*").eq("environment",c.mode).eq("id",sub.custom_id).maybeSingle();if(pending.error)throw Error();if(!pending.data)return reply({ok:true,ignored:true});
  if(pending.data.provider_plan_id!==sub.plan_id||pending.data.subscription_id&&pending.data.subscription_id!==subscriptionId)throw Error();
  // The checkout response must finish linking the provider subscription before this event can be applied.
  return reply({error:"Checkout linking is pending. Retry."},503);
 }
 if(sub.id!==subscriptionId||sub.custom_id!==intent.id||sub.plan_id!==intent.provider_plan_id)throw Error();
 let paymentId:string|null=null,paidAt=event.create_time,periodEnd:string|null=null,status=lifecycle[type]||"active";
 if(type==="PAYMENT.SALE.COMPLETED"){const proof=assertPayment(sub,intent,resource);paymentId=proof.paymentId;paidAt=proof.paidAt;periodEnd=proof.periodEnd}else if(type!=="BILLING.SUBSCRIPTION.PAYMENT.FAILED"&&sub.status!==(({cancelled:"CANCELLED",past_due:"SUSPENDED",expired:"EXPIRED"} as Record<string,string>)[status]))return reply({ok:true,ignored:true});
 const applied=await db.rpc("paypal_apply_verified_event",{p_environment:c.mode,p_event:event.id,p_type:type,p_subscription:subscriptionId,p_payment:paymentId,p_paid_at:paidAt,p_period_end:periodEnd,p_status:status});if(applied.error)throw Error();
 return reply({ok:true});
 }catch{return reply({error:"Event could not be reconciled. Retry."},503)}
}
