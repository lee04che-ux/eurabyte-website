// Read-only production build gate: no provider or database write operations.
import {liveBridgeConfigured,liveWriter,liveCheckoutEnabled,liveWebhookEnabled,LIVE_DB_ORIGIN} from "../lib/paypal-live-server.mjs";
import {preflight} from "./paypal-preflight.mjs";
async function main(){
 if(!liveBridgeConfigured())throw Error("LIVE_BRIDGE_CONFIG");
 const health=await liveWriter({action:"health"});
 if(health.ok!==true||health.environment!=="live"||health.planRegistered!==true)throw Error("HEALTH_RESPONSE");
 const endpoint=LIVE_DB_ORIGIN+"/functions/v1/paypal-live-billing",headers={"Content-Type":"application/json",apikey:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY};
 const denied=await fetch(endpoint,{method:"POST",headers,body:JSON.stringify({action:"health"}),redirect:"error",signal:AbortSignal.timeout(12000)});
 const noUser=await fetch(endpoint,{method:"POST",headers:{...headers,"x-eurabyte-live-writer":process.env.PAYPAL_LIVE_WRITER_KEY},body:JSON.stringify({action:"status"}),redirect:"error",signal:AbortSignal.timeout(12000)});
 if(denied.status!==403||noUser.status!==401)throw Error("ACCESS_CONTROL");
 if(liveCheckoutEnabled()&&health.planActive!==true)throw Error("PLAN_CLOSED");
 let webhookVerified=false;
 if(process.env.PAYPAL_LIVE_WEBHOOK_ENABLED==="true"){
  if(!liveWebhookEnabled())throw Error("WEBHOOK_CONFIG");
  const check=await preflight();
  if(!check.configuredWebhookFound||!check.configuredWebhookUrlMatches||check.missingWebhookEvents.length!==0)throw Error("WEBHOOK_PROVIDER_MISMATCH");
  webhookVerified=true;
 }
 console.log("PAYPAL_LIVE_BRIDGE_VERIFIED "+JSON.stringify({authenticated:true,planRegistered:true,planActive:health.planActive===true,unauthorizedWriterStatus:denied.status,missingUserStatus:noUser.status,checkoutEnabled:liveCheckoutEnabled(),webhookVerified}));
}
try{await main()}catch(e){console.error("PAYPAL_LIVE_BRIDGE_FAILED "+(/^[A-Z_]+$/.test(e?.message??"")?e.message:"UNAVAILABLE"));process.exitCode=1}
