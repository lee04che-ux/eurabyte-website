// One controlled, idempotent Sandbox catalogue pilot. Never creates a subscription or charge.
import {pathToFileURL} from "node:url";
import {configuration} from "./paypal-preflight.mjs";
const productName="EURABYTE OrderFlow Sandbox";
export async function provisionPilot(env=process.env,request=fetch){
 if(env.VERCEL_ENV!=="preview"||env.VERCEL_GIT_COMMIT_REF!=="integration/paypal-billing-preflight"||env.PAYPAL_SANDBOX_PILOT_PROVISION!=="true"||env.PAYPAL_MODE!=="sandbox")throw Error("Sandbox pilot provisioning is disabled.");
 const c=configuration(env);
 // Explicit one-time test quote, retrieved from the product_prices table by the operator.
 // Never use this input as a production or customer-facing price source.
 const rawMinor=env.PAYPAL_SANDBOX_PILOT_PRICE_MINOR;
 const minor=Number(rawMinor);
 if(!/^[1-9][0-9]{0,7}$/.test(rawMinor||"")||!Number.isSafeInteger(minor))throw Error("OrderFlow test quote missing.");
 const amount=(minor/100).toFixed(2);
 const auth=await request(c.base+"/v1/oauth2/token",{method:"POST",headers:{Authorization:"Basic "+Buffer.from(c.client+":"+c.secret).toString("base64"),"Content-Type":"application/x-www-form-urlencoded"},body:"grant_type=client_credentials",redirect:"error",signal:AbortSignal.timeout(12000)});
 if(!auth.ok)throw Error("Sandbox OAuth failed ("+auth.status+").");
 const token=(await auth.json()).access_token;if(typeof token!=="string"||!token)throw Error("Missing Sandbox access token.");
 const call=async(path,body,requestId,allowMissing=false)=>{
  const res=await request(c.base+path,{method:body?"POST":"GET",headers:{Authorization:"Bearer "+token,Accept:"application/json",...(body?{"Content-Type":"application/json",Prefer:"return=representation","PayPal-Request-Id":requestId}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:"error",signal:AbortSignal.timeout(12000)});
  if(allowMissing&&res.status===404)return null;
  if(!res.ok){let codes=[];try{const data=await res.json();codes=[data.name,...(Array.isArray(data.details)?data.details.map(d=>d.issue):[])].filter(x=>typeof x==="string"&&/^[A-Z0-9_]{1,80}$/.test(x));}catch{}throw Error("Sandbox API "+(body?"POST":"GET")+" "+path.split("?")[0]+" failed ("+res.status+"): "+codes.join(", "));}
  return res.json();
 };
 let product=null;
 for(let page=1;page<=10;page++){
  const data=await call("/v1/catalogs/products?page_size=20&page="+page+"&total_required=true");
  const products=Array.isArray(data.products)?data.products:[];
  const matches=products.filter(p=>p.name===productName);
  if(matches.length>1)throw Error("Existing product was ambiguous.");
  if(matches.length===1){product=await call("/v1/catalogs/products/"+encodeURIComponent(matches[0].id));break;}
  if(products.length<20)break;
  if(page===10)throw Error("Too many plans or products to check safely.");
 }
 let createdProduct=false;
 if(!product){product=await call("/v1/catalogs/products",{name:productName,description:"Sandbox-only recurring business software test; no real money.",type:"SERVICE"},"eurabyte-of-sb-prod-v2");createdProduct=true;product=await call("/v1/catalogs/products/"+encodeURIComponent(product.id));}
 if(typeof product?.id!=="string"||product.name!==productName||product.type!=="SERVICE")throw Error("Existing product did not match the approved pilot.");
 const productId=product.id;
 const name="EURABYTE OrderFlow Sandbox EUR "+amount+" monthly";
 let plan=null;
 for(let page=1;page<=10;page++){
  const result=await call("/v1/billing/plans?product_id="+productId+"&page_size=20&page="+page+"&total_required=true");
  const plans=Array.isArray(result.plans)?result.plans:[];
  const match=plans.find(p=>p.name===name&&p.status==="ACTIVE");
  if(match){plan=await call("/v1/billing/plans/"+encodeURIComponent(match.id));break;}
  if(plans.length<20)break;
  if(page===10)throw Error("Too many plans to check safely.");
 }
 let createdPlan=false;
 if(!plan){
  plan=await call("/v1/billing/plans",{product_id:productId,name,description:"Sandbox monthly plan only. No live billing.",status:"ACTIVE",billing_cycles:[{frequency:{interval_unit:"MONTH",interval_count:1},tenure_type:"REGULAR",sequence:1,total_cycles:0,pricing_scheme:{fixed_price:{value:amount,currency_code:"EUR"}}}],payment_preferences:{auto_bill_outstanding:false,setup_fee_failure_action:"CANCEL",payment_failure_threshold:1}},"eurabyte-of-sb-eur-"+minor+"-v1");
  if(!plan.id)throw Error("Plan creation did not return an ID.");
  plan=await call("/v1/billing/plans/"+encodeURIComponent(plan.id));createdPlan=true;
 }
 const cycle=plan.billing_cycles?.[0];
 if(plan.product_id!==productId||plan.name!==name||plan.status!=="ACTIVE"||plan.billing_cycles?.length!==1||cycle.frequency?.interval_unit!=="MONTH"||cycle.frequency?.interval_count!==1||cycle.tenure_type!=="REGULAR"||cycle.total_cycles!==0||cycle.pricing_scheme?.fixed_price?.currency_code!=="EUR"||Number(cycle.pricing_scheme?.fixed_price?.value)!==Number(amount))throw Error("Provider plan does not match the server price and interval.");
 return {sandboxOnly:true,productId,planId:plan.id,amount,currency:"EUR",interval:"MONTH",createdProduct,createdPlan,subscriptionCreated:false,chargeCreated:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{console.log("PAYPAL_SANDBOX_PILOT "+JSON.stringify(await provisionPilot()));}
 catch(e){console.error(/^(Sandbox pilot|Unexpected price|Price database|Price query|OrderFlow test|Sandbox OAuth|Missing Sandbox|Sandbox API|Existing product|Too many plans|Plan creation|Provider plan)/.test(e?.message||"")?e.message:"Sandbox pilot could not complete.");process.exitCode=1;}
}
