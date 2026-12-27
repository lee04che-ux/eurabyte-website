// Sandbox-only signature verification. This endpoint NEVER grants an entitlement.
import {NextResponse} from "next/server";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const base="https://api-m.sandbox.paypal.com";
const eventTypes=new Set(["PAYMENT.SALE.COMPLETED","PAYMENT.SALE.REFUNDED","PAYMENT.SALE.REVERSED","BILLING.SUBSCRIPTION.ACTIVATED","BILLING.SUBSCRIPTION.CANCELLED","BILLING.SUBSCRIPTION.SUSPENDED","BILLING.SUBSCRIPTION.EXPIRED","BILLING.SUBSCRIPTION.PAYMENT.FAILED"]);
const reply=(status:number,body:object)=>NextResponse.json(body,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(req:Request){
 if(process.env.VERCEL_ENV!=="preview"||process.env.VERCEL_GIT_COMMIT_REF!=="integration/paypal-billing-preflight"||process.env.PAYPAL_MODE!=="sandbox"||process.env.PAYPAL_SANDBOX_WEBHOOK_ENABLED!=="true")return reply(404,{error:"Not available."});
 const client=process.env.PAYPAL_CLIENT_ID?.trim(),secret=process.env.PAYPAL_CLIENT_SECRET?.trim(),webhookId=process.env.PAYPAL_WEBHOOK_ID?.trim();
 if(!client||!secret||!webhookId)return reply(503,{error:"Sandbox webhook not configured."});
 const required=["paypal-auth-algo","paypal-cert-url","paypal-transmission-id","paypal-transmission-sig","paypal-transmission-time"];
 if(required.some(name=>!req.headers.get(name)))return reply(400,{error:"Missing PayPal signature headers."});
 if(!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return reply(415,{error:"Expected JSON."});
 // Bound request body before JSON parsing (and avoid logging raw data).
 const stream=req.body?.getReader();if(!stream)return reply(400,{error:"No event."});
 const chunks:Uint8Array[]=[];let size=0;
 try{for(;;){const {done,value}=await stream.read();if(done)break;size+=value.byteLength;if(size>256*1024){await stream.cancel();return reply(413,{error:"Event too large."});}chunks.push(value);}}catch{return reply(400,{error:"Invalid request body."});}
 let event:Record<string,unknown>;
 try{event=JSON.parse(Buffer.concat(chunks).toString("utf8"));}catch{return reply(400,{error:"Invalid JSON."});}
 if(!event||typeof event!=="object"||Array.isArray(event)||typeof event.id!=="string"||!event.id||typeof event.event_type!=="string")return reply(400,{error:"Malformed event."});
 try{
 const oauth=await fetch(base+"/v1/oauth2/token",{method:"POST",headers:{Authorization:"Basic "+Buffer.from(client+":"+secret).toString("base64"),"Content-Type":"application/x-www-form-urlencoded"},body:"grant_type=client_credentials",redirect:"error",signal:AbortSignal.timeout(12000)});
 if(!oauth.ok)return reply(503,{error:"Signature service temporarily unavailable."});
 const token=(await oauth.json()).access_token;if(typeof token!=="string"||!token)return reply(503,{error:"Signature service temporarily unavailable."});
 const verification=await fetch(base+"/v1/notifications/verify-webhook-signature",{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({auth_algo:req.headers.get(required[0]),cert_url:req.headers.get(required[1]),transmission_id:req.headers.get(required[2]),transmission_sig:req.headers.get(required[3]),transmission_time:req.headers.get(required[4]),webhook_id:webhookId,webhook_event:event}),redirect:"error",signal:AbortSignal.timeout(12000)});
 if(!verification.ok)return reply(503,{error:"Signature service temporarily unavailable."});
 if((await verification.json()).verification_status!=="SUCCESS")return reply(401,{error:"Invalid PayPal signature."});
 // No payment processing or customer access. This route is exclusively a signature test.
 if(eventTypes.has(event.event_type))console.info("PAYPAL_SANDBOX_VERIFIED",event.event_type);
 return reply(200,{verified:true,sandboxOnly:true,fulfillment:false});
 }catch{return reply(503,{error:"Signature service temporarily unavailable."});}
}
