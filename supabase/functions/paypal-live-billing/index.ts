// Server-only live billing bridge. Deploy with a fresh production-only writer digest.
// The raw key is never stored here or in the database.
import {createClient} from "npm:@supabase/supabase-js@2.49.1";
import {paypalMarketAllowed,paypalCurrencyAllowed} from "./market.mjs";
const DIGEST="__DEPLOY_WRITER_DIGEST__";
const reply=(data:object,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const sub=(v:unknown):v is string=>typeof v==="string"&&/^I-[A-Z0-9]{1,40}$/.test(v);
const uuid=(v:unknown):v is string=>typeof v==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);
const pilotPrice={product_slug:"orderflow",currency:"EUR",amount_minor:4900};
const open=["creating","awaiting_approval","paid"];
const excluded=new Set(["BILLING.SUBSCRIPTION.CANCELLED","BILLING.SUBSCRIPTION.EXPIRED","BILLING.SUBSCRIPTION.SUSPENDED","BILLING.SUBSCRIPTION.PAYMENT.FAILED","PAYMENT.SALE.REFUNDED","PAYMENT.SALE.REVERSED","PAYMENT.SALE.COMPLETED"]);
const approval=(value:unknown)=>{if(typeof value!=="string"||value.length>2048)return false;try{const u=new URL(value);return u.protocol==="https:"&&u.hostname==="www.paypal.com"&&!u.port&&!u.username&&!u.password&&u.pathname==="/webapps/billing/subscriptions"}catch{return false}};
const fields="id,environment,user_id,product_slug,business_name,country,currency,amount_minor,provider_plan_id,subscription_id,approval_url,state,created_at,last_paid_at,last_lifecycle_at";
async function bounded(req:Request){const reader=req.body?.getReader();if(!reader)throw Error();let n=0;const decoder=new TextDecoder();let body="";while(true){const x=await reader.read();if(x.done)break;n+=x.value.length;if(n>8192){await reader.cancel();throw Error()}body+=decoder.decode(x.value,{stream:true})}return JSON.parse(body+decoder.decode())}
Deno.serve(async req=>{
 if(req.method!=="POST")return reply({error:"POST only"},405);
 const supplied=req.headers.get("x-eurabyte-live-writer")||"";
 if(!/^[a-f0-9]{64}$/.test(supplied)||!/^[a-f0-9]{64}$/.test(DIGEST))return reply({error:"Unauthorized"},403);
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(supplied))),x=>x.toString(16).padStart(2,"0")).join("");
 let diff=0;for(let i=0;i<DIGEST.length;i++)diff|=DIGEST.charCodeAt(i)^digest.charCodeAt(i);if(diff)return reply({error:"Unauthorized"},403);
 if(!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return reply({error:"Invalid content"},400);
 let p;try{p=await bounded(req)}catch{return reply({error:"Invalid body"},400)}
 if(!p||typeof p!=="object")return reply({error:"Invalid request"},400);
 const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
 const registry=async (i:{product_slug:string,currency:string,amount_minor:number,provider_plan_id?:string})=>{
  let q=db.from("paypal_plan_registry").select("environment,product_slug,currency,amount_minor,provider_plan_id,active,billing_term").eq("environment","live").eq("product_slug",i.product_slug).eq("currency",i.currency).eq("amount_minor",i.amount_minor);
  if(i.provider_plan_id)q=q.eq("provider_plan_id",i.provider_plan_id);
  return q.maybeSingle();
 };
 if(p.action==="health"){
  const {data:r,error}=await registry(pilotPrice);if(error||!r)return reply({error:"Catalog unavailable"},503);
  return reply({ok:true,environment:"live",planRegistered:true,planActive:r.active===true});
 }
 if(p.action==="lookup"){
  if(!sub(p.subscription))return reply({error:"Invalid subscription"},400);
  const {data:i,error}=await db.from("paypal_checkout_intents").select(fields).eq("environment","live").eq("subscription_id",p.subscription).maybeSingle();
  if(error)return reply({error:"Lookup unavailable"},503);if(!i)return reply({intent:null,registry:null});
  const {data:r,error:e}=await registry(i);if(e||!r)return reply({error:"Plan mismatch"},503);
  return reply({intent:i,registry:r});
 }
 if(p.action==="seen"){
  if(typeof p.event!=="string"||p.event.length<3||p.event.length>150)return reply({error:"Invalid event"},400);
  const {data,error}=await db.from("paypal_event_receipts").select("event_id").eq("environment","live").eq("event_id",p.event).maybeSingle();
  if(error)return reply({error:"Receipt unavailable"},503);return reply({seen:!!data});
 }
 if(p.action==="apply"){
  if(!excluded.has(p.type)||typeof p.event!=="string"||p.event.length<3||p.event.length>150||typeof p.eventAt!=="string"||!Number.isFinite(Date.parse(p.eventAt)))return reply({error:"Invalid event"},400);
  const r=await db.rpc("paypal_live_apply_event",{p_event:p.event,p_type:p.type,p_subscription:sub(p.subscription)?p.subscription:null,p_payment:typeof p.payment==="string"?p.payment:null,p_event_at:p.eventAt,p_paid_at:typeof p.paidAt==="string"?p.paidAt:null,p_period_end:typeof p.periodEnd==="string"?p.periodEnd:null,p_currency:typeof p.currency==="string"?p.currency:null,p_amount_minor:Number.isSafeInteger(p.amountMinor)?p.amountMinor:null});
  if(r.error)return reply({error:"Payment or lifecycle requires reconciliation"},409);
  return reply({result:r.data});
 }
 // Customer actions require BOTH the server writer credential and a verified
 // Supabase user session. Never accept an account ID from the request body.
 if(!["status","plan","reserve","attach"].includes(p.action))return reply({error:"Unsupported action"},400);
 const jwt=req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
 if(!jwt)return reply({error:"Sign in required"},401);
 const {data:{user},error:authError}=await db.auth.getUser(jwt);
 if(authError||!user||user.is_anonymous)return reply({error:"Sign in required"},401);
 const owner=user.id;
 const product=p.product??"orderflow"; // backward-compatible while the staged client is upgraded
 if(typeof product!=="string"||!/^[a-z0-9-]{2,40}$/.test(product))return reply({error:"Invalid product"},400);
 const {data:validProduct,error:productError}=await db.from("products").select("slug").eq("slug",product).maybeSingle();
 if(productError||!validProduct)return reply({error:"Product unavailable"},404);
 const options=async()=>{
  const {data:prices,error:pe}=await db.from("product_prices").select("currency,amount_minor").eq("product_slug",product).eq("active",true);
  const {data:plans,error:re}=await db.from("paypal_plan_registry").select("currency,amount_minor,provider_plan_id,billing_term").eq("environment","live").eq("product_slug",product).eq("active",true);
  if(pe||re)throw Error("Catalog unavailable");
  return (plans??[]).flatMap(y=>{
   const price=prices?.find(x=>x.currency===y.currency);
   if(!price||!paypalCurrencyAllowed(y.currency)||!Number.isSafeInteger(price.amount_minor)||price.amount_minor<=0)return [];
   const expected=y.billing_term==="annual"?Math.round(price.amount_minor*48/5):price.amount_minor;
   return expected===y.amount_minor?[{currency:y.currency,amount_minor:expected,billing_term:y.billing_term}]:[];
  });
 };
 const latest=async()=>db.from("paypal_checkout_intents").select(fields).eq("environment","live").eq("user_id",owner).eq("product_slug",product).in("state",open).maybeSingle();
 const workspace=async()=>db.from("product_workspaces").select("subdomain,status,period_end,payment_ref").eq("environment","live").eq("user_id",owner).eq("product_slug",product).maybeSingle();
 if(p.action==="status"){
  let {data:i,error}=await latest();if(error)return reply({error:"Status unavailable"},503);
  if(!i){const r=await db.from("paypal_checkout_intents").select(fields).eq("environment","live").eq("user_id",owner).eq("product_slug",product).eq("state","closed").order("created_at",{ascending:false}).limit(1).maybeSingle();if(r.error)return reply({error:"Status unavailable"},503);i=r.data}
  const {data:w,error:e}=await workspace();if(e)return reply({error:"Workspace unavailable"},503);
  const active=!!w&&w.status==="active"&&Date.parse(w.period_end)>Date.now()&&/^w-[a-f0-9]{32}$/.test(w.subdomain);
  let available;try{available=await options()}catch{return reply({error:"Catalog unavailable"},503)}
  return reply({intent:i,workspacePath:active?"/workspace/tenant/"+w!.subdomain:null,workspaceActive:active,options:available});
 }
 if(p.action==="plan"||p.action==="reserve"){
  if(!paypalMarketAllowed(p.country)||!paypalCurrencyAllowed(p.currency))return reply({error:"This billing market or currency is not enabled"},403);
  const {data:current,error:err}=await db.from("product_prices").select("amount_minor,active").eq("product_slug",product).eq("currency",p.currency).maybeSingle();
  if(err||!current||current.active!==true||!Number.isSafeInteger(current.amount_minor)||!["annual","monthly"].includes(p.term)||(p.term==="annual"?Math.round(current.amount_minor*48/5):current.amount_minor)!==p.amountMinor)return reply({error:"Price changed or is unavailable"},409);
  const price={product_slug:product,currency:p.currency,amount_minor:p.amountMinor,country:p.country};
  const {data:r,error}=await registry(price);if(error||!r||r.billing_term!==p.term||r.active!==true)return reply({error:"Live plan is not open for checkout"},409);
  if(p.action==="plan")return reply({registry:r});
  if(typeof p.businessName!=="string"||p.businessName.trim().length<2||p.businessName.trim().length>80||p.confirm!==true||p.providerPlanId!==r.provider_plan_id)return reply({error:"Invalid checkout confirmation"},400);
  const {data:i,error:e}=await latest();if(e)return reply({error:"Intent unavailable"},503);if(i)return reply({intent:i,created:false});
  const {data:w,error:we}=await workspace();if(we)return reply({error:"Workspace unavailable"},503);
  if(w&&w.status==="active"&&Date.parse(w.period_end)>Date.now())return reply({error:"A paid workspace is still active"},409);
  const inserted=await db.from("paypal_checkout_intents").insert({environment:"live",user_id:owner,product_slug:product,country:price.country,currency:price.currency,amount_minor:price.amount_minor,provider_plan_id:r.provider_plan_id,business_name:p.businessName.trim(),state:"creating"}).select(fields).single();
  if(inserted.error?.code==="23505"){const next=await latest();if(next.error||!next.data)return reply({error:"Checkout needs reconciliation"},409);return reply({intent:next.data,created:false})}
  if(inserted.error||!inserted.data)return reply({error:"Checkout unavailable"},503);
  return reply({intent:inserted.data,created:true});
 }
 if(p.action==="attach"){
  if(!uuid(p.id)||!sub(p.subscription)||!approval(p.approval))return reply({error:"Invalid provider details"},400);
  const {data:i,error}=await db.from("paypal_checkout_intents").update({subscription_id:p.subscription,approval_url:p.approval,state:"awaiting_approval"}).eq("environment","live").eq("user_id",owner).eq("product_slug",product).eq("id",p.id).eq("state","creating").is("subscription_id",null).select(fields).maybeSingle();
  if(error||!i)return reply({error:"Checkout needs reconciliation"},409);
  return reply({intent:i});
 }
 return reply({error:"Unsupported action"},400);
});