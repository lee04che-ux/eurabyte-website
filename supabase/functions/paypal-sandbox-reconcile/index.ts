// Server-only sandbox reconciler. A strong existing preview writer token is required.
// No caller-supplied user id, environment, price, or product is trusted.
import { createClient } from "npm:@supabase/supabase-js@2";
const DIGEST="bc017262c9bf2f87d1a3e92605472ec1176f93085cffdb6e2903f80ebfefc722";
const reply=(data:object,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const sub=(s:unknown)=>typeof s==="string"&&/^I-[A-Z0-9]+$/.test(s);
const pay=(s:unknown)=>typeof s==="string"&&/^[A-Za-z0-9-]{3,50}$/.test(s);
const kinds=new Set(["BILLING.SUBSCRIPTION.CANCELLED","BILLING.SUBSCRIPTION.EXPIRED","BILLING.SUBSCRIPTION.SUSPENDED","BILLING.SUBSCRIPTION.PAYMENT.FAILED","PAYMENT.SALE.REFUNDED","PAYMENT.SALE.REVERSED"]);
Deno.serve(async req=>{
 if(req.method!=="POST")return reply({error:"POST only"},405);
 const supplied=req.headers.get("x-eurabyte-sandbox-writer")||"";
 if(!/^[a-f0-9]{64}$/.test(supplied))return reply({error:"Unauthorized"},403);
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(supplied))),x=>x.toString(16).padStart(2,"0")).join("");
 let diff=0;for(let n=0;n<DIGEST.length;n++)diff|=DIGEST.charCodeAt(n)^digest.charCodeAt(n);if(diff)return reply({error:"Unauthorized"},403);
 let p;try{const raw=await req.text();if(raw.length>4096)throw Error();p=JSON.parse(raw)}catch{return reply({error:"Invalid body"},400)}
 const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
 const lookup=async()=>db.from("paypal_checkout_intents").select("id,user_id,provider_plan_id,subscription_id,currency,amount_minor,state,created_at").eq("environment","sandbox").eq("product_slug","orderflow").eq("currency","EUR").eq("amount_minor",4900).eq("subscription_id",p.subscription).maybeSingle();
 if(p.action==="lookup"||p.action==="payment"){
  if(!sub(p.subscription))return reply({error:"Invalid subscription"},400);
  const {data:i,error}=await lookup();if(error)return reply({error:"Database unavailable"},503);
  if(!i)return reply({intent:null});
  if(p.action==="lookup"){const {user_id,...safe}=i;return reply({intent:safe})}
  if(!pay(p.payment)||p.currency!=="EUR"||p.amountMinor!==4900||typeof p.paidAt!=="string"||typeof p.periodEnd!=="string")return reply({error:"Invalid payment"},400);
  const r=await db.rpc("paypal_provision_sandbox_workspace",{p_intent:i.id,p_user:i.user_id,p_subscription:i.subscription_id,p_payment:p.payment,p_paid_at:p.paidAt,p_period_end:p.periodEnd});
  if(r.error)return reply({error:"Payment needs reconciliation"},409);
  return reply({verified:true});
 }
 if(p.action==="lifecycle"){
  if(!kinds.has(p.type)||typeof p.event!=="string"||p.event.length>150||typeof p.eventAt!=="string"||(!sub(p.subscription)&&!pay(p.payment)))return reply({error:"Invalid event"},400);
  const r=await db.rpc("paypal_sandbox_lifecycle",{p_event:p.event,p_type:p.type,p_subscription:sub(p.subscription)?p.subscription:null,p_payment:pay(p.payment)?p.payment:null,p_event_at:p.eventAt});
  if(r.error)return reply({error:"Lifecycle needs reconciliation"},409);return reply({result:r.data});
 }
 return reply({error:"Unsupported action"},400);
});