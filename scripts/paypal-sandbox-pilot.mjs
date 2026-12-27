// One controlled, idempotent Sandbox catalogue pilot. Never creates a subscription or charge.
import {pathToFileURL} from "node:url";
import {configuration} from "./paypal-preflight.mjs";
const productId="PROD-EURABYTE-ORDERFLOW-SB";
const productName="EURABYTE OrderFlow Sandbox";
export async function provisionPilot(env=process.env,request=fetch){
 if(env.VERCEL_ENV!=="preview"||env.VERCEL_GIT_COMMIT_REF!=="integration/paypal-billing-preflight"||env.PAYPAL_SANDBOX_PILOT_PROVISION!=="true"||env.PAYPAL_MODE!=="sandbox")throw Error("Sandbox pilot provisioning is disabled.");
 const c=configuration(env);
 const url=new URL(env.NEXT_PUBLIC_SUPABASE_URL||"");
 if(url.hostname!=="xcbxtyouiyswewvxpvgn.supabase.co"||url.protocol!=="https:")throw Error("Unexpected price database.");
 const publicKey=env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!publicKey)throw Error("Price database credentials missing.");
 const pricing=await request(url.origin+"/rest/v1/product_prices?select=amount_minor,currency&product_slug=eq.orderflow&currency=eq.EUR&active=eq.true",{headers:{apikey:publicKey,...(publicKey.startsWith("eyJ")?{Authorization:"Bearer "+publicKey}:{})},redirect:"error",signal:AbortSignal.timeout(12000)});
 if(!pricing.ok)throw Error("Price query failed ("+pricing.status+").");
 const rows=await pricing.json();
 if(!Array.isArray(rows)||rows.length!==1||rows[0].currency!=="EUR"||!Number.isSafeInteger(rows[0].amount_minor)||rows[0].amount_minor<=0)throw Error("OrderFlow test price is unavailable or ambiguous.");
 const amount=(rows[0].amount_minor/100).toFixed(2);
 const auth=await request(c.base+"/v1/oauth2/token",{method:"POST",headers:{Authorization:"Basic "+Buffer.from(c.client+":"+c.secret).toString("base64"),"Content-Type":"application/x-www-form-urlencoded"},body:"grant_type=client_credentials",redirect:"error",signal:AbortSignal.timeout(12000)});
 if(!auth.ok)throw Error("Sandbox OAuth failed ("+auth.status+").");
 const token=(await auth.json()).access_token;if(typeof token!=="string"||!token)throw Error("Missing Sandbox access token.");
 const call=async(path,body,requestId,allowMissing=false)=>{
  const res=await request(c.base+path,{method:body?"POST":"GET",headers:{Authorization:"Bearer "+token,Accept:"application/json",...(body?{"Content-Type":"application/json",Prefer:"return=representation","PayPal-Request-Id":requestId}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:"error",signal:AbortSignal.timeout(12000)});
  if(allowMissing&&res.status===404)return null;
  if(!res.ok)throw Error("Sandbox API request failed ("+res.status+").");
  return res.json();
 };
 let product=await call("/v1/catalogs/products/"+productId,undefined,undefined,true);
 let createdProduct=false;
 if(!product){product=await call("/v1/catalogs/products",{id:productId,name:productName,description:"Sandbox-only recurring business software test; no real money.",type:"SERVICE"},"eurabyte-orderflow-sb-product-v1");createdProduct=true;}
 if(product.id!==productId||product.name!==productName||product.type!=="SERVICE")throw Error("Existing product did not match the approved pilot.");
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
  plan=await call("/v1/billing/plans",{product_id:productId,name,description:"Sandbox monthly plan only. No live billing.",status:"ACTIVE",billing_cycles:[{frequency:{interval_unit:"MONTH",interval_count:1},tenure_type:"REGULAR",sequence:1,total_cycles:0,pricing_scheme:{fixed_price:{value:amount,currency_code:"EUR"}}}],payment_preferences:{auto_bill_outstanding:false,setup_fee_failure_action:"CANCEL",payment_failure_threshold:1}},"eurabyte-of-sb-eur-"+rows[0].amount_minor+"-v1");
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
