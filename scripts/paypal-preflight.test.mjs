import test from "node:test";
import assert from "node:assert/strict";
import {configuration,preflight} from "./paypal-preflight.mjs";
const env={PAYPAL_MODE:"sandbox",VERCEL_ENV:"preview",PAYPAL_CLIENT_ID:"test-client",PAYPAL_CLIENT_SECRET:"test-secret",PAYPAL_WEBHOOK_ID:"WH-test"};
test("rejects incorrect environment and missing credentials",()=>{
 assert.throws(()=>configuration({...env,PAYPAL_MODE:"live"}),/Preview requires/);
 assert.throws(()=>configuration({...env,VERCEL_ENV:"production"}),/Production requires/);
 assert.throws(()=>configuration({...env,PAYPAL_CLIENT_SECRET:""}),/credentials/);
});
test("read-only OAuth then plan and webhook lookup",async()=>{
 const calls=[];
 const request=async(url,opts)=>{
 calls.push([url,opts.method||"GET"]);
 if(url.endsWith("/v1/oauth2/token"))return Response.json({access_token:"test-token"});
 if(url.includes("/v1/billing/plans"))return Response.json({total_items:2});
 return Response.json({webhooks:[{id:"WH-test",event_types:[{name:"*"}]}]});
 };
 const result=await preflight(env,request);
 assert.equal(result.authenticated,true);
 assert.equal(result.planCount,2);
 assert.equal(result.configuredWebhookFound,true);
 assert.deepEqual(result.missingWebhookEvents,[]);
 assert.equal(result.checkoutEnabled,false);
 assert.deepEqual(calls.map(x=>x[1]),["POST","GET","GET"]);
 assert.ok(calls.every(x=>x[0].startsWith("https://api-m.sandbox.paypal.com/")));
 assert.ok(!JSON.stringify(result).includes("test-secret"));
 assert.ok(!JSON.stringify(result).includes("test-token"));
});
test("rejects failed OAuth and does not continue",async()=>{
 let calls=0;
 await assert.rejects(preflight(env,async()=>{calls++;return new Response("",{status:401});}),/HTTP 401/);
 assert.equal(calls,1);
});
test("flags missing webhook and does not falsely report readiness",async()=>{
 const result=await preflight(env,async url=>Response.json(url.includes("oauth2")?{access_token:"t"}:url.includes("billing/plans")?{total_items:0}:{webhooks:[]}));
 assert.equal(result.configuredWebhookFound,false);
 assert.ok(result.missingWebhookEvents.includes("PAYMENT.SALE.COMPLETED"));
 assert.equal(result.checkoutEnabled,false);
});
