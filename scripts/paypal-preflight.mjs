// Read-only deployment setup check. Never prints credentials or creates payments.
import { pathToFileURL } from "node:url";
const host = {sandbox:"https://api-m.sandbox.paypal.com", live:"https://api-m.paypal.com"};
export function configuration(env=process.env){
  const mode=env.PAYPAL_MODE;
  if(!Object.hasOwn(host,mode??"")) throw Error("Set PAYPAL_MODE to sandbox or live explicitly.");
  if(env.VERCEL_ENV==="production"&&mode!=="live") throw Error("Production requires live mode.");
  if(env.VERCEL_ENV==="preview"&&mode!=="sandbox") throw Error("Preview requires sandbox mode.");
  if(mode==="live"&&env.VERCEL_ENV!=="production"&&env.PAYPAL_ALLOW_LIVE_PREFLIGHT!=="true") throw Error("Live preflight outside production is disabled.");
  if(!env.PAYPAL_CLIENT_ID?.trim()||!env.PAYPAL_CLIENT_SECRET?.trim()) throw Error("PayPal credentials are missing.");
  return {mode,base:host[mode],client:env.PAYPAL_CLIENT_ID.trim(),secret:env.PAYPAL_CLIENT_SECRET.trim(),webhookId:(mode==="live"?env.PAYPAL_LIVE_WEBHOOK_ID:env.PAYPAL_WEBHOOK_ID)?.trim()};
}
export async function preflight(env=process.env, request=fetch){
  const c=configuration(env);
  const response=await request(c.base+"/v1/oauth2/token",{
    method:"POST",
    headers:{Authorization:"Basic "+Buffer.from(c.client+":"+c.secret).toString("base64"),"Content-Type":"application/x-www-form-urlencoded"},
    body:"grant_type=client_credentials",redirect:"error",signal:AbortSignal.timeout(12000)
  });
  if(!response.ok) throw Error("PayPal OAuth authentication failed (HTTP "+response.status+").");
  const auth=await response.json();
  if(typeof auth.access_token!=="string"||!auth.access_token) throw Error("PayPal did not return an access token.");
  const read=async(path,label)=>{
    const r=await request(c.base+path,{headers:{Authorization:"Bearer "+auth.access_token,Accept:"application/json"},redirect:"error",signal:AbortSignal.timeout(12000)});
    if(!r.ok) throw Error(label+" access failed (HTTP "+r.status+").");
    return r.json();
  };
  const plans=await read("/v1/billing/plans?page_size=1&total_required=true","Billing plans");
  const hooks=await read("/v1/notifications/webhooks","Webhooks");
  const webhook=Array.isArray(hooks.webhooks)&&c.webhookId?hooks.webhooks.find(h=>h.id===c.webhookId):undefined;
  const expectedEvents=["PAYMENT.SALE.COMPLETED","PAYMENT.SALE.REFUNDED","PAYMENT.SALE.REVERSED","BILLING.SUBSCRIPTION.ACTIVATED","BILLING.SUBSCRIPTION.CANCELLED","BILLING.SUBSCRIPTION.SUSPENDED","BILLING.SUBSCRIPTION.EXPIRED","BILLING.SUBSCRIPTION.PAYMENT.FAILED"];
  const events=new Set(Array.isArray(webhook?.event_types)?webhook.event_types.map(e=>e.name):[]);
  return {mode:c.mode,authenticated:true,billingPlanReadAccess:true,planCount:typeof plans.total_items==="number"?plans.total_items:null,webhookReadAccess:true,configuredWebhookFound:!!webhook,configuredWebhookUrlMatches:c.mode==="live"?webhook?.url==="https://live-webhook.apps.eurabyte.com/api/paypal/live-webhook":null,missingWebhookEvents:expectedEvents.filter(e=>!events.has(e)&&!events.has("*")),checkoutEnabled:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{console.log(JSON.stringify(await preflight(),null,2));}
  catch(e){console.error(e instanceof Error&&/^(Set PAYPAL|Production requires|Preview requires|Live preflight|PayPal credentials|PayPal OAuth|PayPal did not|Billing plans access|Webhooks access)/.test(e.message)?e.message:"PayPal preflight could not complete.");process.exitCode=1;}
}
