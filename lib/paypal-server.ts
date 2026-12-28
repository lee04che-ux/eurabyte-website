import {createClient} from "@supabase/supabase-js";
export type PayPalMode="sandbox"|"live";
export function paypalConfig(env=process.env):{mode:PayPalMode;client:string;secret:string;base:string}{
 const mode=env.PAYPAL_MODE;
 if(mode!=="sandbox"&&mode!=="live")throw Error("Payment mode is not configured.");
 if(mode==="live"&&env.VERCEL_ENV!=="production"||mode==="sandbox"&&env.VERCEL_ENV==="production")throw Error("Payment environment mismatch.");
 const client=env.PAYPAL_CLIENT_ID?.trim(),secret=env.PAYPAL_CLIENT_SECRET?.trim();if(!client||!secret)throw Error("Payment credentials unavailable.");
 return {mode,client,secret,base:mode==="live"?"https://api-m.paypal.com":"https://api-m.sandbox.paypal.com"};
}
export function paypalCheckoutReady(){try{paypalConfig();return process.env.PAYPAL_CHECKOUT_ENABLED==="true"&&!!process.env.PAYPAL_WEBHOOK_ID&&!!process.env.PAYPAL_WEBHOOK_ENABLED&&process.env.PAYPAL_WEBHOOK_ENABLED==="true"&&!!process.env.SUPABASE_SERVICE_ROLE_KEY}catch{return false}}
export function billingDb(){const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)throw Error("Billing storage not configured.");return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}})}
export function minorAmount(value:unknown,currency:string){if(typeof value!=="string"||!/^\d{1,9}(\.\d{1,2})?$/.test(value)||!["USD","EUR","GBP"].includes(currency))throw Error("Unsupported payment amount or currency.");const [a,b=""]=value.split(".");return Number(a)*100+Number(b.padEnd(2,"0"))}
export function payableCurrency(country:string,currency:string){return /^[A-Z]{2}$/.test(country)&&country!=="IN"&&["USD","EUR","GBP"].includes(currency)}
export function approvalUrl(value:unknown,mode:PayPalMode){if(typeof value!=="string")throw Error("Missing payment approval URL.");const url=new URL(value);if(url.protocol!=="https:"||url.username||url.password||url.port||url.hostname!==(mode==="live"?"www.paypal.com":"www.sandbox.paypal.com"))throw Error("Unexpected approval URL.");return url.href}
export async function paypalApi(config=paypalConfig(),request=fetch){
 const r=await request(config.base+"/v1/oauth2/token",{method:"POST",headers:{Authorization:"Basic "+Buffer.from(config.client+":"+config.secret).toString("base64"),"Content-Type":"application/x-www-form-urlencoded"},body:"grant_type=client_credentials",redirect:"error",signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error("PayPal authentication failed.");const token=(await r.json()).access_token;if(typeof token!=="string"||!token)throw Error("PayPal authentication failed.");
 return async(path:string,body?:unknown,idempotency?:string)=>{const response=await request(config.base+path,{method:body===undefined?"GET":"POST",headers:{Authorization:"Bearer "+token,Accept:"application/json",...(body===undefined?{}:{"Content-Type":"application/json",Prefer:"return=representation"}),...(idempotency?{"PayPal-Request-Id":idempotency}:{})},...(body===undefined?{}:{body:JSON.stringify(body)}),redirect:"error",signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error("PayPal request failed ("+response.status+").");return response.status===204?{}:response.json()}
}
export function assertPlan(plan:any,expected:{provider_plan_id:string;currency:string;amount_minor:number}){
 const c=plan?.billing_cycles?.[0],price=c?.pricing_scheme?.fixed_price,setup=plan?.payment_preferences?.setup_fee;
 if(plan?.id!==expected.provider_plan_id||plan.status!=="ACTIVE"||plan.billing_cycles?.length!==1||c?.tenure_type!=="REGULAR"||c.frequency?.interval_unit!=="MONTH"||c.frequency?.interval_count!==1||c.total_cycles!==0||price?.currency_code!==expected.currency||minorAmount(price?.value,expected.currency)!==expected.amount_minor||setup&&Number(setup.value)!==0||Number(plan?.taxes?.percentage||0)!==0)throw Error("PayPal plan does not match the approved total.");
}
export const validSubscription=(id:unknown):id is string=>typeof id==="string"&&/^I-[A-Z0-9]{5,64}$/.test(id);
export function assertPayment(subscription:any,intent:{id:string;provider_plan_id:string;currency:string;amount_minor:number;subscription_id:string},resource:any){
 if(subscription?.id!==intent.subscription_id||subscription.plan_id!==intent.provider_plan_id||subscription.custom_id!==intent.id||subscription.status!=="ACTIVE")throw Error("Subscription verification failed.");
 if(resource?.state!=="completed"||resource?.billing_agreement_id!==intent.subscription_id||resource.amount?.currency!==intent.currency||minorAmount(resource.amount?.total,intent.currency)!==intent.amount_minor||typeof resource.id!=="string"||!resource.id||resource.id.length>100)throw Error("Payment verification failed.");
 const saleTime=Date.parse(resource.create_time),end=Date.parse(subscription.billing_info?.next_billing_time);if(!Number.isFinite(saleTime)||saleTime>Date.now()+300000||!Number.isFinite(end)||end<=saleTime||end>saleTime+35*86400000)throw Error("Unexpected subscription period.");
 return {paidAt:new Date(saleTime).toISOString(),periodEnd:new Date(end).toISOString(),paymentId:resource.id}
}

// Never rely solely on provider idempotency: unresolved requests are not retried automatically.
export function checkoutCreationDecision(intent:{state:string;approval_url?:string|null}|null|undefined):"create"|"reuse"|"block"{
 if(!intent)return "create";
 if(intent.state==="awaiting_approval"&&intent.approval_url)return "reuse";
 return "block";
}

// Do not create a paid checkout if the provider cannot deliver all fulfillment lifecycle events.
export const requiredPaymentEvents=["PAYMENT.SALE.COMPLETED","PAYMENT.SALE.REFUNDED","PAYMENT.SALE.REVERSED","BILLING.SUBSCRIPTION.CANCELLED","BILLING.SUBSCRIPTION.SUSPENDED","BILLING.SUBSCRIPTION.EXPIRED","BILLING.SUBSCRIPTION.PAYMENT.FAILED"] as const;
export function assertWebhook(hook:any,expectedId:string,expectedUrl:string){
 const events=new Set(Array.isArray(hook?.event_types)?hook.event_types.map((e:any)=>e?.name):[]);
 if(!/^[A-Z0-9]+$/.test(expectedId)||hook?.id!==expectedId||hook?.url!==expectedUrl||!requiredPaymentEvents.every(e=>events.has(e)||events.has("*")))throw Error("PayPal webhook registration does not match the checkout environment.");
}
