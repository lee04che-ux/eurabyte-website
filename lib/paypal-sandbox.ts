import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

const API="https://api-m.sandbox.paypal.com";
const PRICE="1.00", CURRENCY="USD", REFERENCE="eurabyte-sandbox-test";
export const SESSION_COOKIE="eurabyte_paypal_test";
type Config={clientId:string;clientSecret:string;secret:string;accessCode:string;origin:string;secure:boolean};
export function config():Config|null {
 // No live endpoint or live mode exists. Explicit opt-in required.
 if(process.env.PAYPAL_SANDBOX_TEST_ENABLED!=="true" || process.env.VERCEL_ENV==="production")return null;
 const clientId=process.env.PAYPAL_SANDBOX_CLIENT_ID,clientSecret=process.env.PAYPAL_SANDBOX_CLIENT_SECRET,secret=process.env.PAYPAL_SANDBOX_SESSION_SECRET,accessCode=process.env.PAYPAL_SANDBOX_ACCESS_CODE,raw=process.env.PAYPAL_SANDBOX_RETURN_ORIGIN;
 if(!clientId||!clientSecret||!secret||secret.length<32||!accessCode||accessCode.length<16||!raw)return null;
 try {const u=new URL(raw);if(u.origin!==raw||u.username||u.password||!(u.protocol==="https:" || u.protocol==="http:" && ["localhost","127.0.0.1"].includes(u.hostname)))return null;
 return {clientId,clientSecret,secret,accessCode,origin:u.origin,secure:u.protocol==="https:"};}catch{return null;}
}
export function validAccess(a:unknown,b:string){if(typeof a!=="string")return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);}
export function sameOrigin(req:Request,c:Config){return req.headers.get("origin")===c.origin;}
type Session={orderId:string;captureKey:string;expires:number};
export function signSession(s:Session,c:Config){const body=Buffer.from(JSON.stringify(s)).toString("base64url");return body+"."+createHmac("sha256",c.secret).update(body).digest("base64url");}
export function readSession(raw:string|undefined,c:Config):Session|null {
 try {if(!raw||raw.length>2048)return null;const [body,signature,...rest]=raw.split(".");if(rest.length||!body||!signature)return null;
 const expected=createHmac("sha256",c.secret).update(body).digest("base64url");if(!validAccess(signature,expected))return null;
 const s=JSON.parse(Buffer.from(body,"base64url").toString()) as Session;
 return typeof s.orderId==="string"&&/^[A-Z0-9]{5,64}$/.test(s.orderId)&&typeof s.captureKey==="string"&&/^[a-z0-9-]{36}$/.test(s.captureKey)&&Number.isFinite(s.expires)&&s.expires>Date.now()?s:null;
 }catch{return null;}
}
async function accessToken(c:Config){const r=await fetch(API+"/v1/oauth2/token",{method:"POST",headers:{Authorization:"Basic "+Buffer.from(c.clientId+":"+c.clientSecret).toString("base64"),"Content-Type":"application/x-www-form-urlencoded"},body:"grant_type=client_credentials",cache:"no-store",signal:AbortSignal.timeout(12000)});if(!r.ok)throw new Error("Sandbox authentication failed");const j=await r.json();if(typeof j.access_token!=="string")throw new Error("Sandbox response invalid");return j.access_token as string;}
async function call(c:Config,path:string,method:"GET"|"POST",body?:unknown,idempotency?:string){const token=await accessToken(c);
 const r=await fetch(API+path,{method,headers:{Authorization:"Bearer "+token,"Content-Type":"application/json",...(idempotency?{"PayPal-Request-Id":idempotency}:{})},...(body===undefined?{}:{body:JSON.stringify(body)}),cache:"no-store",signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw new Error("Sandbox request unsuccessful");return await r.json();
}
export async function createTestOrder(c:Config){
 const j=await call(c,"/v2/checkout/orders","POST",{intent:"CAPTURE",purchase_units:[{reference_id:REFERENCE,description:"EURABYTE sandbox checkout verification — no real purchase",amount:{currency_code:CURRENCY,value:PRICE}}],payment_source:{paypal:{experience_context:{shipping_preference:"NO_SHIPPING",user_action:"PAY_NOW",return_url:c.origin+"/products/checkout-test?approved=1",cancel_url:c.origin+"/products/checkout-test?cancelled=1"}}}},randomUUID());
 if(typeof j.id!=="string"||!/^[A-Z0-9]{5,64}$/.test(j.id)||!Array.isArray(j.links))throw new Error("Invalid order response");
 const link=j.links.find((l:{rel?:string;href?:string})=>["payer-action","approve"].includes(l.rel||"")&&typeof l.href==="string");
 if(!link)throw new Error("No PayPal approval link");
 const u=new URL(link.href);if(u.protocol!=="https:"||u.hostname!=="www.sandbox.paypal.com"||u.username||u.password)throw new Error("Invalid sandbox approval host");
 const session:Session={orderId:j.id,captureKey:randomUUID(),expires:Date.now()+20*60*1000};
 return {approvalUrl:u.href,session};
}
export async function captureTestOrder(c:Config,s:Session) {
 const path="/v2/checkout/orders/"+encodeURIComponent(s.orderId);
 const order=await call(c,path,"GET");const unit=order.purchase_units?.[0];
 if(order.id!==s.orderId||order.intent!=="CAPTURE"||order.purchase_units?.length!==1||unit?.reference_id!==REFERENCE||unit?.amount?.currency_code!==CURRENCY||unit?.amount?.value!==PRICE)throw new Error("Order validation failed");
 if(!["APPROVED","COMPLETED"].includes(order.status))throw new Error("Order not approved");
 const captured=order.status==="COMPLETED"?order:await call(c,path+"/capture","POST",{},s.captureKey);
 const completedUnit=captured.purchase_units?.[0];const captures=completedUnit?.payments?.captures;
 const payment=Array.isArray(captures)&&captures.length===1?captures[0]:null;
 if(captured.id!==s.orderId||captured.status!=="COMPLETED"||captured.purchase_units?.length!==1||completedUnit?.reference_id!==REFERENCE||payment?.status!=="COMPLETED"||payment?.amount?.value!==PRICE||payment?.amount?.currency_code!==CURRENCY||typeof payment?.id!=="string")throw new Error("Sandbox payment not complete");
 return {id:payment.id,status:"COMPLETED",amount:PRICE,currency:CURRENCY,test:true};
}

export const SUBSCRIPTION_COOKIE="eurabyte_subscription_test";
export const sandboxPlanIds=()=>({starter:process.env.PAYPAL_SANDBOX_STARTER_PLAN_ID,growth:process.env.PAYPAL_SANDBOX_GROWTH_PLAN_ID,pro:process.env.PAYPAL_SANDBOX_PRO_PLAN_ID});
type SubSession={id:string;planId:string;customId:string;expires:number};
export function sealSubscription(s:SubSession,c:Config){const body=Buffer.from(JSON.stringify(s)).toString("base64url");return body+"."+createHmac("sha256",c.secret).update("subscription:"+body).digest("base64url")}
export function unsealSubscription(raw:string|undefined,c:Config):SubSession|null{try{if(!raw||raw.length>2048)return null;const [body,sig,...rest]=raw.split(".");if(rest.length||!body||!sig||!validAccess(sig,createHmac("sha256",c.secret).update("subscription:"+body).digest("base64url")))return null;const s=JSON.parse(Buffer.from(body,"base64url").toString());return /^I-[A-Z0-9-]+$/.test(s.id)&&/^P-[A-Z0-9-]+$/.test(s.planId)&&typeof s.customId==="string"&&s.expires>Date.now()?s:null}catch{return null}}
export async function createSandboxSubscription(c:Config,plan:string){const ids=sandboxPlanIds();const planId=ids[plan as keyof typeof ids];if(!planId||!/^P-[A-Z0-9-]+$/.test(planId))throw Error("Sandbox billing plan is not configured.");const customId="eurabyte-test-"+randomUUID();
 const p=await call(c,"/v1/billing/plans/"+encodeURIComponent(planId),"GET");if(p.id!==planId||p.status!=="ACTIVE")throw Error("Sandbox billing plan is not active.");
 const j=await call(c,"/v1/billing/subscriptions","POST",{plan_id:planId,custom_id:customId,application_context:{brand_name:"EURABYTE Sandbox",shipping_preference:"NO_SHIPPING",user_action:"SUBSCRIBE_NOW",return_url:c.origin+"/products/subscription-test?returned=1",cancel_url:c.origin+"/products/subscription-test?cancelled=1"}},randomUUID());
 if(typeof j.id!=="string"||!/^I-[A-Z0-9-]+$/.test(j.id))throw Error("Invalid subscription response.");
 const link=j.links?.find((l:{rel?:string;href?:string})=>l.rel==="approve"&&typeof l.href==="string");if(!link)throw Error("Missing approval link.");const u=new URL(link.href);if(u.protocol!=="https:"||u.hostname!=="www.sandbox.paypal.com"||u.username||u.password)throw Error("Unexpected approval URL.");
 return {approvalUrl:u.href,session:{id:j.id,planId,customId,expires:Date.now()+30*60*1000}};
}
export async function verifySandboxSubscription(c:Config,s:SubSession){const j=await call(c,"/v1/billing/subscriptions/"+encodeURIComponent(s.id),"GET");if(j.id!==s.id||j.plan_id!==s.planId||j.custom_id!==s.customId)throw Error("Subscription verification failed.");if(!["APPROVAL_PENDING","APPROVED","ACTIVE","SUSPENDED","CANCELLED","EXPIRED"].includes(j.status))throw Error("Unknown status.");return {status:j.status,test:true,accessGranted:false}}
