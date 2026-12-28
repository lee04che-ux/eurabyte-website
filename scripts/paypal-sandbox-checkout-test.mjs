// Provider checkout smoke test: sandbox only, no buyer approval, no real money or workspace activation.
import {configuration} from "./paypal-preflight.mjs";
import {randomUUID} from "node:crypto";
import {SANDBOX_ORIGIN} from "../lib/auth-origin.mjs";
async function run(){
 const env=process.env;
 if(env.VERCEL_ENV!=="preview"||env.VERCEL_GIT_COMMIT_REF!=="integration/paypal-billing-preflight"||env.PAYPAL_MODE!=="sandbox"||env.PAYPAL_SANDBOX_CHECKOUT_TEST!=="true")throw Error("TEST_DISABLED");
 const c=configuration(env),planId=env.PAYPAL_SANDBOX_ORDERFLOW_PLAN_ID,amount=Number(env.PAYPAL_SANDBOX_PILOT_PRICE_MINOR);
 if(!/^P-[A-Z0-9]+$/.test(planId||"")||!Number.isSafeInteger(amount)||amount<=0)throw Error("TEST_PLAN_MISSING");
 const oauth=await fetch(c.base+"/v1/oauth2/token",{method:"POST",headers:{Authorization:"Basic "+Buffer.from(c.client+":"+c.secret).toString("base64"),"Content-Type":"application/x-www-form-urlencoded"},body:"grant_type=client_credentials",redirect:"error",signal:AbortSignal.timeout(15000)});
 if(!oauth.ok)throw Error("OAUTH_HTTP_"+oauth.status);
 const token=(await oauth.json()).access_token;if(!token)throw Error("OAUTH_TOKEN_MISSING");
 async function call(path,body,ref){
 const r=await fetch(c.base+path,{method:body===undefined?"GET":"POST",headers:{Authorization:"Bearer "+token,Accept:"application/json",...(body===undefined?{}:{"Content-Type":"application/json",Prefer:"return=representation"}),...(ref?{"PayPal-Request-Id":ref}:{})},...(body===undefined?{}:{body:JSON.stringify(body)}),redirect:"error",signal:AbortSignal.timeout(15000)});
 if(!r.ok){let code="";try{const a=await r.json();code=[a.name,...(a.details||[]).map(d=>d.issue)].filter(s=>typeof s==="string"&&/^[A-Z0-9_]{1,80}$/.test(s)).join("_")}catch{}throw Error("HTTP_"+r.status+"_"+code);}
 return r.status===204?{}:r.json();
 }
 const plan=await call("/v1/billing/plans/"+planId),cycle=plan.billing_cycles?.[0],price=cycle?.pricing_scheme?.fixed_price;
 if(plan.status!=="ACTIVE"||plan.id!==planId||plan.billing_cycles?.length!==1||cycle.tenure_type!=="REGULAR"||cycle.total_cycles!==0||cycle.frequency.interval_unit!=="MONTH"||cycle.frequency.interval_count!==1||price.currency_code!=="EUR"||Math.round(Number(price.value)*100)!==amount||Number(plan.payment_preferences?.setup_fee?.value||0)!==0||Number(plan.taxes?.percentage||0)!==0)throw Error("PLAN_MISMATCH");
 const ref=randomUUID(),body={plan_id:planId,custom_id:ref,quantity:"1",application_context:{brand_name:"EURABYTE Sandbox QA",shipping_preference:"NO_SHIPPING",user_action:"SUBSCRIBE_NOW",return_url:SANDBOX_ORIGIN+"/dashboard/subscriptions",cancel_url:SANDBOX_ORIGIN+"/products"}};
 const sub=await call("/v1/billing/subscriptions",body,ref);
 if(!/^I-[A-Z0-9]+$/.test(sub.id||""))throw Error("SUBSCRIPTION_ID_MISSING");
 const path="/v1/billing/subscriptions/"+sub.id;
 try{
 const url=new URL(sub.links?.find(x=>x.rel==="approve")?.href||"");
 if(url.protocol!=="https:"||url.hostname!=="www.sandbox.paypal.com"||url.username||url.password||url.port)throw Error("INVALID_APPROVAL_URL");
 const detail=await call(path);
 if(detail.id!==sub.id||detail.plan_id!==planId||detail.custom_id!==ref||detail.status!=="APPROVAL_PENDING"||detail.billing_info?.last_payment)throw Error("SUBSCRIPTION_DETAIL_MISMATCH");
 const retry=await call("/v1/billing/subscriptions",body,ref);if(retry.id!==sub.id)throw Error("IDEMPOTENCY_MISMATCH");
 console.log("PAYPAL_CHECKOUT_TEST "+JSON.stringify({sandbox:true,oauth:true,planVerified:true,amount:price.value,currency:price.currency_code,interval:"MONTH",subscriptionCreated:true,approvalLinkVerified:true,status:detail.status,idempotencyPassed:true,paymentRecorded:false,liveCharge:false,workspaceActivated:false}));
 }finally{
 try{await call(path+"/cancel",{reason:"EURABYTE QA cleanup; buyer never approved"});const state=await call(path);console.log("PAYPAL_CHECKOUT_CLEANUP "+JSON.stringify({status:state.status,cancelled:state.status==="CANCELLED",paymentRecorded:!!state.billing_info?.last_payment}));if(state.status!=="CANCELLED")throw Error("CLEANUP_NOT_CANCELLED");}
 catch(e){console.log("PAYPAL_CHECKOUT_CLEANUP "+JSON.stringify({cancelled:false,reason:/^[A-Z0-9_]+$/.test(e.message)?e.message:"UNKNOWN",buyerApprovalNotPerformed:true,subscriptionId:sub.id}));}
 }
}
try{await run()}catch(e){console.error("PAYPAL_CHECKOUT_TEST_FAILED "+(/^[A-Z0-9_]+$/.test(e?.message)?e.message:"UNEXPECTED"));process.exitCode=1;}
