// One-shot, non-billing catalog preparation. Does not create subscriptions,
// payment approvals, orders, charges, entitlements or webhooks.
import {pathToFileURL} from "node:url";
import {configuration} from "./paypal-preflight.mjs";
const PRODUCT_ID="PROD-EURABYTEORDERFLOW";
const PRODUCT_NAME="EURABYTE OrderFlow";
const PLAN_NAME="EURABYTE OrderFlow EUR 49.00 monthly";
const GATE="orderflow-eur-4900-v1";
const must=(ok,code)=>{if(!ok)throw Error(code)};
const validPlan=(p,productId)=>{
 const c=p?.billing_cycles?.[0],price=c?.pricing_scheme?.fixed_price;
 return /^P-[A-Z0-9]+$/.test(p?.id??"")&&p.product_id===productId&&p.name===PLAN_NAME&&p.status==="CREATED"&&p.billing_cycles.length===1&&c?.tenure_type==="REGULAR"&&c.total_cycles===0&&c.frequency?.interval_unit==="MONTH"&&c.frequency.interval_count===1&&price?.currency_code==="EUR"&&/^(49|49\.0|49\.00)$/.test(price.value)&&Number(p.payment_preferences?.setup_fee?.value??0)===0&&Number(p.taxes?.percentage??0)===0;
};
export async function prepareLiveCatalog(env=process.env,request=fetch){
 must(env.VERCEL_ENV==="production"&&env.VERCEL_GIT_COMMIT_REF==="integration/paypal-billing-preflight"&&env.PAYPAL_MODE==="live"&&env.PAYPAL_LIVE_CATALOG_PREPARE===GATE,"LIVE_CATALOG_GATE_CLOSED");
 const c=configuration(env);
 const db=new URL(env.NEXT_PUBLIC_SUPABASE_URL??"");
 must(db.origin==="https://xcbxtyouiyswewvxpvgn.supabase.co"&&!!env.NEXT_PUBLIC_SUPABASE_ANON_KEY,"CATALOG_DATABASE_UNAVAILABLE");
 const priceResponse=await request(db.origin+"/rest/v1/product_prices?select=product_slug,currency,amount_minor&product_slug=eq.orderflow&currency=eq.EUR&active=eq.true",{headers:{apikey:env.NEXT_PUBLIC_SUPABASE_ANON_KEY,Authorization:"Bearer "+env.NEXT_PUBLIC_SUPABASE_ANON_KEY},redirect:"error",signal:AbortSignal.timeout(12000)});
 must(priceResponse.ok,"PRICE_READ_FAILED");
 const prices=await priceResponse.json();
 must(Array.isArray(prices)&&prices.length===1&&prices[0].product_slug==="orderflow"&&prices[0].currency==="EUR"&&prices[0].amount_minor===4900,"PRICE_MISMATCH");
 const auth=await request(c.base+"/v1/oauth2/token",{method:"POST",headers:{Authorization:"Basic "+Buffer.from(c.client+":"+c.secret).toString("base64"),"Content-Type":"application/x-www-form-urlencoded"},body:"grant_type=client_credentials",redirect:"error",signal:AbortSignal.timeout(12000)});
 must(auth.ok,"LIVE_OAUTH_FAILED_"+auth.status);
 const token=(await auth.json()).access_token;must(typeof token==="string"&&token.length>0,"OAUTH_TOKEN_MISSING");
 async function call(path,body,requestId,allowMissing=false){
  const r=await request(c.base+path,{method:body?"POST":"GET",headers:{Authorization:"Bearer "+token,Accept:"application/json",...(body?{"Content-Type":"application/json",Prefer:"return=representation","PayPal-Request-Id":requestId}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:"error",signal:AbortSignal.timeout(15000)});
  if(allowMissing&&r.status===404)return null;
  if(!r.ok){let codes=[];try{const data=await r.json();codes=[data.name,...(Array.isArray(data.details)?data.details.map(d=>d.issue):[])].filter(x=>typeof x==="string"&&/^[A-Z0-9_]{1,80}$/.test(x));}catch{}throw Error("PROVIDER_"+(body?"POST":"GET")+"_"+r.status+"_"+codes.join("_"))}
  return r.json();
 }
 // Fixed product identifier prevents duplicate product creation across retries.
 let product=await call("/v1/catalogs/products/"+PRODUCT_ID,undefined,undefined,true),createdProduct=false;
 if(!product){
  // Reject a conflicting existing catalog product by name rather than creating another.
  for(let page=1;page<=10;page++){
   const list=await call("/v1/catalogs/products?page_size=20&page="+page+"&total_required=true");
   must(Array.isArray(list.products),"PRODUCT_LIST_INVALID");
   must(!list.products.some(x=>x.name===PRODUCT_NAME),"PRODUCT_NAME_ALREADY_EXISTS");
   if(list.products.length<20)break;
   must(page<10,"PRODUCT_LIST_LIMIT");
  }
  const result=await call("/v1/catalogs/products",{id:PRODUCT_ID,name:PRODUCT_NAME,description:"Business purchase-order management software subscription.",type:"SERVICE"},"eurabyte-live-orderflow-product-v1");
  must(result.id===PRODUCT_ID,"PRODUCT_ID_MISMATCH");
  product=await call("/v1/catalogs/products/"+PRODUCT_ID);createdProduct=true;
 }
 must(product?.id===PRODUCT_ID&&product.name===PRODUCT_NAME&&product.type==="SERVICE","PRODUCT_MISMATCH");
 let plan=null,createdPlan=false,matches=[];
 for(let page=1;page<=10;page++){
  const list=await call("/v1/billing/plans?product_id="+PRODUCT_ID+"&page_size=20&page="+page+"&total_required=true");
  must(Array.isArray(list.plans),"PLAN_LIST_INVALID");
  matches.push(...list.plans.filter(p=>p.name===PLAN_NAME));
  if(list.plans.length<20)break;
  must(page<10,"PLAN_LIST_LIMIT");
 }
 must(matches.length<=1,"PLAN_DUPLICATE");
 if(matches.length===1){must(/^P-[A-Z0-9]+$/.test(matches[0].id??""),"PLAN_ID_INVALID");plan=await call("/v1/billing/plans/"+matches[0].id)}
 if(!plan){
  const res=await call("/v1/billing/plans",{product_id:PRODUCT_ID,name:PLAN_NAME,description:"Monthly OrderFlow workspace. Activation pending release acceptance.",status:"CREATED",billing_cycles:[{frequency:{interval_unit:"MONTH",interval_count:1},tenure_type:"REGULAR",sequence:1,total_cycles:0,pricing_scheme:{fixed_price:{value:"49.00",currency_code:"EUR"}}}],payment_preferences:{auto_bill_outstanding:false,setup_fee_failure_action:"CANCEL",payment_failure_threshold:1}},"eurabyte-live-of-eur-4900-v1");
  must(/^P-[A-Z0-9]+$/.test(res?.id??""),"PLAN_ID_INVALID");
  plan=await call("/v1/billing/plans/"+res.id);createdPlan=true;
 }
 must(validPlan(plan,PRODUCT_ID),"PLAN_MISMATCH_OR_ACTIVE");
 return {environment:"live",product:PRODUCT_ID,plan:plan.id,status:plan.status,currency:"EUR",amountMinor:4900,interval:"MONTH",createdProduct,createdPlan,subscriptionCreated:false,chargeCreated:false,checkoutEnabled:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{console.log("PAYPAL_LIVE_CATALOG_PREPARED "+JSON.stringify(await prepareLiveCatalog()));}
 catch(e){console.error("PAYPAL_LIVE_CATALOG_FAILED "+(/^[A-Z0-9_]{1,240}$/.test(e?.message??"")?e.message:"UNEXPECTED"));process.exitCode=1}
}
