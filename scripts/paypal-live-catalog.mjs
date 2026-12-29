// One-shot, non-billing catalog preparation. Does not create subscriptions,
// payment approvals, orders, charges, entitlements or webhooks.
import {pathToFileURL} from "node:url";
import {configuration} from "./paypal-preflight.mjs";
const productIdOK=id=>typeof id==="string"&&/^PROD-[A-Z0-9]{17}$/.test(id);
const PRODUCT_NAME="EURABYTE OrderFlow";

const GATE="orderflow-eur-1900-18240-v2";
const must=(ok,code)=>{if(!ok)throw Error(code)};
const validPlan=(p,productId,PLAN_NAME,interval,amount)=>{
 const c=p?.billing_cycles?.[0],price=c?.pricing_scheme?.fixed_price;
 return /^P-[A-Z0-9]+$/.test(p?.id??"")&&p.product_id===productId&&p.name===PLAN_NAME&&p.status==="CREATED"&&p.billing_cycles.length===1&&c?.tenure_type==="REGULAR"&&c.total_cycles===0&&c.frequency?.interval_unit===interval&&c.frequency.interval_count===1&&price?.currency_code==="EUR"&&/^\d+(\.\d{1,2})?$/.test(price.value)&&Number(price.value)===Number(amount)&&Number(p.payment_preferences?.setup_fee?.value??0)===0&&Number(p.taxes?.percentage??0)===0;
};
export async function prepareLiveCatalog(env=process.env,request=fetch,term="monthly"){
 must(["monthly","annual"].includes(term),"TERM_INVALID");
 const interval=term==="monthly"?"MONTH":"YEAR",amountMinor=term==="monthly"?1900:18240,amount=(amountMinor/100).toFixed(2),PLAN_NAME=`EURABYTE OrderFlow EUR ${amount} ${term}`;
 must(env.VERCEL_ENV==="production"&&env.VERCEL_GIT_COMMIT_REF==="integration/paypal-billing-preflight"&&env.PAYPAL_MODE==="live"&&env.PAYPAL_LIVE_CATALOG_PREPARE===GATE,"LIVE_CATALOG_GATE_CLOSED");
 const c=configuration(env);
 // Snapshot verified by an authorized SQL read before enabling this one-shot gate.
 // No anonymous table privileges are needed. Recheck the actual row before registry insertion.
 const snapshot=env.PAYPAL_LIVE_CATALOG_PRICE_SNAPSHOT;
 must(snapshot==="orderflow:EUR:1900:18240:active","PRICE_MISMATCH");
 const auth=await request(c.base+"/v1/oauth2/token",{method:"POST",headers:{Authorization:"Basic "+Buffer.from(c.client+":"+c.secret).toString("base64"),"Content-Type":"application/x-www-form-urlencoded"},body:"grant_type=client_credentials",redirect:"error",signal:AbortSignal.timeout(12000)});
 must(auth.ok,"LIVE_OAUTH_FAILED_"+auth.status);
 const token=(await auth.json()).access_token;must(typeof token==="string"&&token.length>0,"OAUTH_TOKEN_MISSING");
 async function call(path,body,requestId,allowMissing=false){
  const r=await request(c.base+path,{method:body?"POST":"GET",headers:{Authorization:"Bearer "+token,Accept:"application/json",...(body?{"Content-Type":"application/json",Prefer:"return=representation","PayPal-Request-Id":requestId}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:"error",signal:AbortSignal.timeout(15000)});
  if(allowMissing&&r.status===404)return null;
  if(!r.ok){let codes=[];try{const data=await r.json();codes=[data.name,...(Array.isArray(data.details)?data.details.flatMap(d=>[d.issue,typeof d.field==="string"?d.field.replace(/[^A-Za-z0-9_]/g,"_").toUpperCase():null]):[])].filter(x=>typeof x==="string"&&/^[A-Z0-9_]{1,80}$/.test(x));}catch{}throw Error("PROVIDER_"+(path.startsWith("/v1/catalogs/")?"CATALOG":"BILLING")+"_"+(body?"POST":"GET")+"_"+r.status+"_"+codes.join("_"))}
  return r.json();
 }
 // PayPal rejects a merchant-specified PROD-prefixed ID in live mode.
 // Search all pages by exact name, and use the returned provider-generated ID.
 // Stable PayPal-Request-Id protects retries if the creation response is lost.
 let product=null,createdProduct=false,products=[];
 for(let page=1;page<=10;page++){
  const list=await call("/v1/catalogs/products?page_size=20&page="+page+"&total_required=true");
  must(Array.isArray(list.products),"PRODUCT_LIST_INVALID");
  products.push(...list.products.filter(x=>x.name===PRODUCT_NAME));
  if(list.products.length<20)break;
  must(page<10,"PRODUCT_LIST_LIMIT");
 }
 must(products.length<=1,"PRODUCT_DUPLICATE");
 if(products.length===1){
  must(productIdOK(products[0].id),"PRODUCT_ID_INVALID");
  product=await call("/v1/catalogs/products/"+products[0].id);
 }else{
  const result=await call("/v1/catalogs/products",{name:PRODUCT_NAME,description:"Business purchase-order management software subscription.",type:"SERVICE"},"eurabyte-live-orderflow-product-v2");
  must(productIdOK(result.id),"PRODUCT_ID_INVALID");
  product=await call("/v1/catalogs/products/"+result.id);createdProduct=true;
 }
 must(productIdOK(product?.id)&&product.name===PRODUCT_NAME&&product.type==="SERVICE","PRODUCT_MISMATCH");
 const PRODUCT_ID=product.id;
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
  const res=await call("/v1/billing/plans",{product_id:PRODUCT_ID,name:PLAN_NAME,description:"OrderFlow workspace. Activation pending release acceptance.",status:"CREATED",billing_cycles:[{frequency:{interval_unit:interval,interval_count:1},tenure_type:"REGULAR",sequence:1,total_cycles:0,pricing_scheme:{fixed_price:{value:amount,currency_code:"EUR"}}}],payment_preferences:{auto_bill_outstanding:false,setup_fee_failure_action:"CANCEL",payment_failure_threshold:1}},`eurabyte-live-of-eur-${amountMinor}-v2`);
  must(/^P-[A-Z0-9]+$/.test(res?.id??""),"PLAN_ID_INVALID");
  plan=await call("/v1/billing/plans/"+res.id);createdPlan=true;
 }
 must(validPlan(plan,PRODUCT_ID,PLAN_NAME,interval,amount),"PLAN_MISMATCH_OR_ACTIVE");
 return {environment:"live",product:PRODUCT_ID,plan:plan.id,status:plan.status,currency:"EUR",amountMinor,interval,createdProduct,createdPlan,subscriptionCreated:false,chargeCreated:false,checkoutEnabled:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{for(const term of ["monthly","annual"])console.log("PAYPAL_LIVE_CATALOG_PREPARED "+JSON.stringify(await prepareLiveCatalog(process.env,fetch,term)));}
 catch(e){console.error("PAYPAL_LIVE_CATALOG_FAILED "+(/^[A-Z0-9_]{1,240}$/.test(e?.message??"")?e.message:"UNEXPECTED"));process.exitCode=1}
}
