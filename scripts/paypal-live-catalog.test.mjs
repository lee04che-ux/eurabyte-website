import test from "node:test";
import assert from "node:assert/strict";
import {prepareLiveCatalog} from "./paypal-live-catalog.mjs";
const env={VERCEL_ENV:"production",VERCEL_GIT_COMMIT_REF:"integration/paypal-billing-preflight",PAYPAL_MODE:"live",PAYPAL_LIVE_CATALOG_PREPARE:"orderflow-eur-1900-18240-v2",PAYPAL_CLIENT_ID:"mock-id",PAYPAL_CLIENT_SECRET:"mock-secret",PAYPAL_LIVE_CATALOG_PRICE_SNAPSHOT:"orderflow:EUR:1900:18240:active"};
const product={id:"PROD-EURABYTEORDERFLOW",name:"EURABYTE OrderFlow",type:"SERVICE"};
const plan={id:"P-MOCKPLAN",product_id:product.id,name:"EURABYTE OrderFlow EUR 19.00 monthly",status:"CREATED",billing_cycles:[{frequency:{interval_unit:"MONTH",interval_count:1},tenure_type:"REGULAR",total_cycles:0,pricing_scheme:{fixed_price:{currency_code:"EUR",value:"19.00"}}}],payment_preferences:{setup_fee:{value:"0"}}};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json"}});
const mock=({price=1900,year=false,existing=false,active=false}={})=>{
 const current=year?{...plan,name:"EURABYTE OrderFlow EUR 182.40 annual",billing_cycles:[{...plan.billing_cycles[0],frequency:{interval_unit:"YEAR",interval_count:1},pricing_scheme:{fixed_price:{currency_code:"EUR",value:"182.40"}}}]}:plan;
 const seen=[];let hasProduct=existing,hasPlan=existing;
 const request=async(url,opts={})=>{
  const u=new URL(url),method=opts.method??"GET",body=opts.body&&opts.headers["Content-Type"]==="application/json"?JSON.parse(opts.body):null;
  seen.push({host:u.hostname,path:u.pathname,method,body});
  if(u.hostname==="xcbxtyouiyswewvxpvgn.supabase.co")return json([{product_slug:"orderflow",currency:"EUR",amount_minor:price}]);
  assert.equal(u.hostname,"api-m.paypal.com");
  if(u.pathname==="/v1/oauth2/token")return json({access_token:"mock"});
  if(u.pathname==="/v1/catalogs/products/"+product.id)return hasProduct?json(product):json({},404);
  if(u.pathname==="/v1/catalogs/products"){
   if(method==="GET")return json({products:hasProduct?[product]:[]});
   assert.equal(body.id,undefined);assert.equal(body.name,product.name);hasProduct=true;return json(product,201);
  }
  if(u.pathname==="/v1/billing/plans"){
   if(method==="GET")return json({plans:hasPlan?[current]:[]});
   assert.equal(body.status,"CREATED");assert.equal(body.billing_cycles[0].pricing_scheme.fixed_price.currency_code,"EUR");assert.equal(body.billing_cycles[0].pricing_scheme.fixed_price.value,year?"182.40":"19.00");hasPlan=true;return json(plan,201);
  }
  if(u.pathname==="/v1/billing/plans/"+plan.id)return json({...current,status:active?"ACTIVE":"CREATED"});
  throw Error("Unexpected path "+u.pathname);
 };
 return {seen,request};
};
test("requires exact production-only gate before any API requests",async()=>{const m=mock();await assert.rejects(prepareLiveCatalog({...env,VERCEL_ENV:"preview"},m.request),/GATE_CLOSED/);assert.equal(m.seen.length,0)});
test("stops before PayPal on catalog price mismatch",async()=>{const m=mock({price:4901});await assert.rejects(prepareLiveCatalog({...env,PAYPAL_LIVE_CATALOG_PRICE_SNAPSHOT:"orderflow:EUR:4901:active"},m.request),/PRICE_MISMATCH/);assert.equal(m.seen.length,0)});
test("creates only inactive catalog resources and verifies exact amount and interval",async()=>{const m=mock();const result=await prepareLiveCatalog(env,m.request);assert.equal(result.status,"CREATED");assert.equal(result.chargeCreated,false);assert.equal(result.checkoutEnabled,false);assert.deepEqual(m.seen.filter(x=>x.method==="POST").map(x=>x.path),["/v1/oauth2/token","/v1/catalogs/products","/v1/billing/plans"])});
test("rerunning with existing plan performs no catalog writes",async()=>{const m=mock({existing:true});const result=await prepareLiveCatalog(env,m.request);assert.equal(result.createdPlan,false);assert.deepEqual(m.seen.filter(x=>x.method==="POST").map(x=>x.path),["/v1/oauth2/token"])});
test("refuses already active plan rather than changing its status",async()=>{const m=mock({existing:true,active:true});await assert.rejects(prepareLiveCatalog(env,m.request),/PLAN_MISMATCH_OR_ACTIVE/);assert.deepEqual(m.seen.filter(x=>x.method==="POST").map(x=>x.path),["/v1/oauth2/token"])});

test("annual plan discounted, inactive and yearly",async()=>{const m=mock({year:true});const r=await prepareLiveCatalog(env,m.request,"annual");assert.equal(r.amountMinor,18240);assert.equal(r.interval,"YEAR");assert.equal(m.seen.find(s=>s.body?.billing_cycles).body.billing_cycles[0].frequency.interval_unit,"YEAR")});
test("legacy provisioning flag cannot issue requests",async()=>{const m=mock();await assert.rejects(prepareLiveCatalog({...env,PAYPAL_LIVE_CATALOG_PREPARE:"orderflow-eur-4900-v1"},m.request),/GATE_CLOSED/);assert.equal(m.seen.length,0)});
