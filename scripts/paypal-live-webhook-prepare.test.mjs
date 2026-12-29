import test from "node:test";
import assert from "node:assert/strict";
import {prepareLiveWebhook} from "./paypal-live-webhook-prepare.mjs";
const env={VERCEL_ENV:"production",VERCEL_GIT_COMMIT_REF:"integration/paypal-billing-preflight",PAYPAL_MODE:"live",NEXT_PUBLIC_SUPABASE_URL:"https://xcbxtyouiyswewvxpvgn.supabase.co",NEXT_PUBLIC_SUPABASE_ANON_KEY:"mock",PAYPAL_LIVE_WRITER_KEY:"a".repeat(64),PAYPAL_CLIENT_ID:"mock",PAYPAL_CLIENT_SECRET:"mock",PAYPAL_LIVE_WEBHOOK_PREPARE:"register-dedicated-closed-v1"};
const url="https://live-webhook.apps.eurabyte.com/api/paypal/live-webhook";
const event_types=["PAYMENT.SALE.COMPLETED","PAYMENT.SALE.REFUNDED","PAYMENT.SALE.REVERSED","BILLING.SUBSCRIPTION.ACTIVATED","BILLING.SUBSCRIPTION.CANCELLED","BILLING.SUBSCRIPTION.EXPIRED","BILLING.SUBSCRIPTION.SUSPENDED","BILLING.SUBSCRIPTION.PAYMENT.FAILED"].map(name=>({name}));
const row={id:"WH-FAKE",url,event_types};
const response=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{"Content-Type":"application/json"}});
function mock({active=false,ready=true,existing=false,duplicate=false,mismatch=false}={}){const seen=[];let created=existing;const request=async(path,opts={})=>{seen.push({path,method:opts.method??"GET"});const u=new URL(path);
 if(u.hostname==="xcbxtyouiyswewvxpvgn.supabase.co")return response({ok:true,planRegistered:true,planActive:active});
 if(path===url)return ready?response({service:"eurabyte-paypal-live-webhook",configured:false}):response({},404);
 if(u.pathname==="/v1/oauth2/token")return response({access_token:"mock"});
 if(u.pathname==="/v1/notifications/webhooks"&&opts.method==="POST"){const payload=JSON.parse(opts.body);assert.equal(payload.url,url);assert.deepEqual(payload.event_types,event_types);created=true;return response(row,201)}
 if(u.pathname==="/v1/notifications/webhooks")return response({webhooks:duplicate?[row,row]:created?[row]:[]});
 if(u.pathname==="/v1/notifications/webhooks/"+row.id)return response(mismatch?{...row,event_types:[]}:row);
 throw Error(path);
};return {request,seen}}
test("webhook preparation fails before any provider mutation if plan active or receiver missing",async()=>{for(const options of [{active:true},{ready:false}]){const m=mock(options);await assert.rejects(prepareLiveWebhook(env,m.request));assert.ok(!m.seen.some(x=>x.path.includes("paypal.com")))}});
test("creates the exact dedicated webhook once with the verified event set and no charges",async()=>{const m=mock();const r=await prepareLiveWebhook(env,m.request);assert.equal(r.created,true);assert.equal(r.chargeCreated,false);assert.equal(r.checkoutEnabled,false);assert.equal(m.seen.filter(x=>x.method==="POST"&&x.path.includes("/v1/notifications/webhooks")).length,1)});
test("existing exact webhook is reused, duplicate and mismatched configuration rejected",async()=>{let m=mock({existing:true});assert.equal((await prepareLiveWebhook(env,m.request)).created,false);assert.equal(m.seen.filter(x=>x.method==="POST"&&x.path.includes("/v1/notifications/webhooks")).length,0);for(const options of [{duplicate:true},{existing:true,mismatch:true}]){m=mock(options);await assert.rejects(prepareLiveWebhook(env,m.request));assert.equal(m.seen.filter(x=>x.method==="POST"&&x.path.includes("/v1/notifications/webhooks")).length,0)}});
test("no calls when gate is missing or sales are open",async()=>{for(const extra of [{PAYPAL_LIVE_WEBHOOK_PREPARE:"disabled"},{PAYPAL_LIVE_CHECKOUT_ENABLED:"true"},{VERCEL_ENV:"preview"}]){const m=mock();await assert.rejects(prepareLiveWebhook({...env,...extra},m.request));assert.equal(m.seen.length,0)}});
