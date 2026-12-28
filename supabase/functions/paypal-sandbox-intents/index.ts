// Sandbox checkout intent writer. Restricted to the preview server plus a verified customer JWT.
import { createClient } from "npm:@supabase/supabase-js@2";
const TOKEN_DIGEST=Deno.env.get("EURABYTE_SANDBOX_INTENT_WRITER_SHA256")||""; // Deployment must inject the generated digest.
const json=(data:object,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const select="id,product_slug,business_name,amount_minor,currency,provider_plan_id,subscription_id,approval_url,state,created_at";
const same=(a:string,b:string)=>{if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0};
function approval(raw:unknown){try{if(typeof raw!=="string"||raw.length>2048)return false;const u=new URL(raw);return u.protocol==="https:"&&u.hostname==="www.sandbox.paypal.com"&&!u.username&&!u.password&&!u.port;}catch{return false}}
async function body(req:Request){const read=req.body?.getReader();if(!read)throw Error("body");const chunks:Uint8Array[]=[];let n=0;while(true){const x=await read.read();if(x.done)break;n+=x.value.length;if(n>4096){await read.cancel();throw Error("body")}chunks.push(x.value)}const b=new Uint8Array(n);let i=0;for(const c of chunks){b.set(c,i);i+=c.length}return JSON.parse(new TextDecoder().decode(b))}
Deno.serve(async(req)=>{
 if(req.method!=="POST")return json({error:"POST only"},405);
 const supplied=req.headers.get("x-eurabyte-sandbox-writer")||"";
 if(!/^[a-f0-9]{64}$/.test(supplied))return json({error:"Not authorized"},403);
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(supplied))),x=>x.toString(16).padStart(2,"0")).join("");
 if(!same(digest,TOKEN_DIGEST))return json({error:"Not authorized"},403);
 const jwt=req.headers.get("authorization")?.match(/^Bearer ([^\s]+)$/i)?.[1];
 if(!jwt)return json({error:"Sign in required"},401);
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!key)return json({error:"Sandbox writer unavailable"},503);
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error:authError}=await db.auth.getUser(jwt);
 if(authError||!user||user.is_anonymous)return json({error:"Sign in required"},401);
 let p;try{p=await body(req)}catch{return json({error:"Invalid request"},400)}
 if(!p||p.product!=="orderflow")return json({error:"Only the OrderFlow EUR sandbox pilot is enabled"},400);
 const lookup=()=>db.from("paypal_checkout_intents").select(select).eq("environment","sandbox").eq("user_id",user.id).eq("product_slug","orderflow").in("state",["creating","awaiting_approval","paid"]).maybeSingle();
 if(p.action==="status"){const {data,error}=await lookup();return error?json({error:"Intent lookup unavailable"},503):json({intent:data})}
 if(p.action==="record_payment"){
  // Both the customer JWT and server-only writer token were checked above.
  // Only authenticated server reads of a completed sandbox provider transaction use this branch.
  if(typeof p.id!=="string"||typeof p.subscription!=="string"||!/^I-[A-Z0-9]+$/.test(p.subscription)||typeof p.payment!=="string"||! /^[A-Za-z0-9-]{3,50}$/.test(p.payment)||p.currency!=="EUR"||p.amountMinor!==4900||typeof p.paidAt!=="string"||typeof p.periodEnd!=="string")return json({error:"Invalid payment verification details"},400);
  const paid=Date.parse(p.paidAt),end=Date.parse(p.periodEnd),now=Date.now();
  if(!Number.isFinite(paid)||!Number.isFinite(end)||paid>now+300000||paid<now-7*86400000||end<=now||end<=paid||end>paid+35*86400000)return json({error:"Invalid billing period"},400);
  const existing=await lookup();
  if(existing.error||!existing.data||existing.data.id!==p.id||existing.data.subscription_id!==p.subscription||existing.data.currency!==p.currency||existing.data.amount_minor!==p.amountMinor||!["awaiting_approval","paid"].includes(existing.data.state)||paid<Date.parse(existing.data.created_at)-300000)return json({error:"Intent mismatch"},409);
  // The atomic provision RPC is sandbox-only and never writes live or simulator workspaces.
  // The event ID identifies a provider GET reconciliation, not a webhook delivery.
  const record=await db.rpc("paypal_provision_sandbox_workspace",{p_intent:p.id,p_user:user.id,p_subscription:p.subscription,p_payment:p.payment,p_paid_at:p.paidAt,p_period_end:p.periodEnd});
  if(record.error||typeof record.data!=="string"||!/^sb-[a-f0-9]{32}$/.test(record.data))return json({error:"Sandbox payment recording unavailable"},503);
  const saved=await lookup();
  if(saved.error||saved.data?.state!=="paid"||saved.data?.id!==p.id)return json({error:"Payment not verified"},409);
  return json({intent:saved.data,verified:true,workspacePath:"/workspace/tenant/"+record.data});
 }
 if(p.action==="reserve"){
  const name=typeof p.businessName==="string"?p.businessName.trim():"";
  if(name.length<2||name.length>80)return json({error:"Enter a valid workspace name"},400);
  const old=await lookup();if(old.error)return json({error:"Intent lookup unavailable"},503);
  if(old.data)return json({intent:old.data,created:false});
  const {data:price,error:priceError}=await db.from("product_prices").select("amount_minor").eq("product_slug","orderflow").eq("currency","EUR").eq("active",true).maybeSingle();
  if(priceError||price?.amount_minor!==4900)return json({error:"Pilot price does not match the active catalogue"},409);
  const {data:plan,error:planError}=await db.from("paypal_plan_registry").select("provider_plan_id").eq("environment","sandbox").eq("product_slug","orderflow").eq("currency","EUR").eq("amount_minor",price.amount_minor).eq("active",true).maybeSingle();
  if(planError||!plan||!/^P-[A-Z0-9]+$/.test(plan.provider_plan_id))return json({error:"Matching sandbox plan unavailable"},409);
  const {data,error}=await db.from("paypal_checkout_intents").insert({environment:"sandbox",user_id:user.id,product_slug:"orderflow",business_name:name,country:"DE",currency:"EUR",amount_minor:price.amount_minor,provider_plan_id:plan.provider_plan_id,state:"creating"}).select(select).single();
  if(!error)return json({intent:data,created:true});
  if(error.code==="23505"){const existing=await lookup();if(!existing.error&&existing.data)return json({intent:existing.data,created:false})}
  return json({error:"Could not reserve the sandbox checkout"},503);
 }
 if(p.action==="attach"){
  if(typeof p.id!=="string"||!/^[a-f0-9-]{36}$/i.test(p.id)||typeof p.subscription!=="string"||!/^I-[A-Z0-9]+$/.test(p.subscription)||!approval(p.approval))return json({error:"Invalid provider details"},400);
  const {data,error}=await db.from("paypal_checkout_intents").update({subscription_id:p.subscription,approval_url:p.approval,state:"awaiting_approval"}).eq("id",p.id).eq("environment","sandbox").eq("user_id",user.id).eq("product_slug","orderflow").eq("state","creating").is("subscription_id",null).select(select).maybeSingle();
  return error||!data?json({error:"Could not attach approval; reconciliation required"},409):json({intent:data})
 }
 return json({error:"Unsupported action"},400);
});
