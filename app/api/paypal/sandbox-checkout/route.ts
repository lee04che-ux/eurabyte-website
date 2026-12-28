import {NextResponse} from "next/server";
import {customerSession} from "@/lib/subscription-server";
import {SANDBOX_ORIGIN} from "@/lib/auth-origin.mjs";
import {PAYPAL_SANDBOX_BASE,sandboxPilotEnabled,verifiedApprovalUrl,validPilotPlan,validSubscription,mayCreateProviderSubscription,verifiedSandboxTransaction} from "@/lib/paypal-sandbox-checkout.mjs";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const reply=(data:object,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
type Intent={id:string;business_name:string;currency:string;amount_minor:number;provider_plan_id:string;subscription_id:string|null;approval_url:string|null;state:string;created_at:string};
type WriterResult={intent:Intent|null;created?:boolean;verified?:boolean;workspacePath?:string};
async function providerToken(){
 const client=process.env.PAYPAL_CLIENT_ID,secret=process.env.PAYPAL_CLIENT_SECRET;
 if(!client||!secret)throw Error("No sandbox credentials");
 const r=await fetch(PAYPAL_SANDBOX_BASE+"/v1/oauth2/token",{method:"POST",headers:{Authorization:"Basic "+Buffer.from(client.trim()+":"+secret.trim()).toString("base64"),"Content-Type":"application/x-www-form-urlencoded"},body:"grant_type=client_credentials",redirect:"error",signal:AbortSignal.timeout(12000),cache:"no-store"});
 if(!r.ok)throw Error("Sandbox unavailable");
 const {access_token}=await r.json();if(typeof access_token!=="string")throw Error("Sandbox unavailable");return access_token as string;
}
async function provider(token:string,path:string,body?:object,id?:string){
 const r=await fetch(PAYPAL_SANDBOX_BASE+path,{method:body?"POST":"GET",headers:{Authorization:"Bearer "+token,Accept:"application/json",...(body?{"Content-Type":"application/json",Prefer:"return=representation"}:{}),...(id?{"PayPal-Request-Id":id}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:"error",signal:AbortSignal.timeout(15000),cache:"no-store"});
 if(!r.ok)throw Error("Sandbox provider unavailable");
 return r.json();
}
async function writer(jwt:string,payload:object):Promise<WriterResult>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL!,api=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,secret=process.env.PAYPAL_SANDBOX_INTENT_WRITER_KEY!;
 const r=await fetch(url+"/functions/v1/paypal-sandbox-intents",{method:"POST",headers:{"Content-Type":"application/json",apikey:api,Authorization:"Bearer "+jwt,"x-eurabyte-sandbox-writer":secret},body:JSON.stringify({...payload,product:"orderflow"}),redirect:"error",cache:"no-store",signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error("Sandbox intent service unavailable");return r.json();
}
async function state(intent:Intent|null,jwt:string,token?:string){
 if(!intent)return reply({state:"not_started",sandboxOnly:true,fulfillment:false});
 if(intent.state==="creating"||!intent.subscription_id)return reply({state:"reconciliation_required",sandboxOnly:true,fulfillment:false},409);
 if(!/^I-[A-Z0-9]+$/.test(intent.subscription_id))return reply({error:"Invalid subscription reference"},503);
 const access=token??await providerToken();
 const detail=await provider(access,"/v1/billing/subscriptions/"+intent.subscription_id);
 if(!validSubscription(detail,intent))return reply({error:"Subscription mismatch. Contact support."},409);
 const approval=detail.status==="APPROVAL_PENDING"?verifiedApprovalUrl(intent.approval_url):null;
 let verifiedPayment=false;let workspacePath:string|null=null;let transactionStatus:string|null=null;
 if(detail.status==="ACTIVE"&&detail.billing_info?.last_payment){
  const end=new Date(),start=new Date(end.getTime()-7*86400000);
  const query=new URLSearchParams({start_time:start.toISOString(),end_time:end.toISOString()});
  const transactions=await provider(access,"/v1/billing/subscriptions/"+intent.subscription_id+"/transactions?"+query.toString());
  const rows=Array.isArray(transactions.transactions)?transactions.transactions:[];
  const known=new Set(["UNCLAIMED","PENDING","COMPLETED","DENIED","REFUNDED","PARTIALLY_REFUNDED","REVERSED"]);
  const statuses=[...new Set(rows.map((t:{status?:string})=>t?.status).filter((s:unknown)=>typeof s==="string"&&known.has(s)))];
  if(statuses.length===1)transactionStatus=statuses[0] as string;
  const payment=verifiedSandboxTransaction(detail,intent,transactions.transactions);
  if(!payment){
   // Sandbox-only diagnostic: no provider IDs, credentials, names, amounts or response body.
   const last=detail.billing_info?.last_payment,rows=Array.isArray(transactions.transactions)?transactions.transactions:[];
   const lastAt=Date.parse(last?.time),nextAt=Date.parse(detail.billing_info?.next_billing_time),created=Date.parse(intent.created_at);
   const now=Date.now();
   console.info("PAYPAL_SANDBOX_RECONCILIATION_PENDING",JSON.stringify({
    transactionListPresent:Array.isArray(transactions.transactions),
    transactionCount:rows.length,
    completedCount:rows.filter((t:{status?:string})=>t?.status==="COMPLETED").length,
    lastAmountPresent:!!last?.amount,
    lastCurrencyMatches:last?.amount?.currency_code===intent.currency,
    lastValueMatches:Number(last?.amount?.value)===intent.amount_minor/100,
    lastTimeValid:Number.isFinite(lastAt),
    intentTimeValid:Number.isFinite(created),
    periodTimeValid:Number.isFinite(nextAt),
    lastWithinIntentWindow:lastAt>=created-300000&&lastAt<=now+300000,
    periodWithinWindow:nextAt>now&&nextAt>lastAt&&nextAt<=lastAt+35*86400000,
    completedGrossMatches:rows.filter((t:any)=>t?.status==="COMPLETED"&&t?.amount_with_breakdown?.gross_amount?.currency_code===intent.currency&&Number(t?.amount_with_breakdown?.gross_amount?.value)===intent.amount_minor/100).length,
    completedTimeMatches:rows.filter((t:any)=>t?.status==="COMPLETED"&&Number.isFinite(Date.parse(t.time))&&Math.abs(Date.parse(t.time)-lastAt)<=300000).length
   }));
  }
  if(payment){
   const recorded=await writer(jwt,{action:"record_payment",id:intent.id,subscription:intent.subscription_id,...payment});
   verifiedPayment=recorded.verified===true&&recorded.intent?.state==="paid"&&typeof recorded.workspacePath==="string"&&/^\/workspace\/tenant\/sb-[a-f0-9]{32}$/.test(recorded.workspacePath);
   if(verifiedPayment)workspacePath=recorded.workspacePath!;
  }
 }
 return reply({state:detail.status,approvalUrl:approval,sandboxOnly:true,fulfillment:verifiedPayment,providerReportedPayment:!!detail.billing_info?.last_payment,transactionStatus,verifiedPayment,workspacePath});
}
export async function POST(req:Request){
 if(!sandboxPilotEnabled())return reply({error:"Sandbox PayPal pilot unavailable."},404);
 if(req.headers.get("origin")!==SANDBOX_ORIGIN||!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return reply({error:"Invalid origin."},403);
 const {client,user}=await customerSession();if(!user)return reply({error:"Sign in to continue."},401);
 const {data:{session}}=await client.auth.getSession();if(!session?.access_token||session.user.id!==user.id)return reply({error:"Sign in again."},401);
 let input;try{const raw=await req.text();if(raw.length>1024)throw Error("body");input=JSON.parse(raw)}catch{return reply({error:"Invalid request."},400)}
 if(input?.action!=="start"&&input?.action!=="status")return reply({error:"Unsupported action."},400);
 try{
  if(input.action==="status"){const x=await writer(session.access_token,{action:"status"});return await state(x.intent,session.access_token)}
  const businessName=typeof input.businessName==="string"?input.businessName.trim():"";
  if(businessName.length<2||businessName.length>80||input.confirm!==true)return reply({error:"Confirm the EUR 49 sandbox pilot and enter a workspace name."},400);
  const token=await providerToken(),planId=process.env.PAYPAL_SANDBOX_ORDERFLOW_PLAN_ID!;
  const plan=await provider(token,"/v1/billing/plans/"+planId);
  if(!validPilotPlan(plan,planId))return reply({error:"Sandbox plan does not match the displayed price."},409);
  // Atomic open-intent reservation occurs before any provider mutation. Concurrent
  // clicks and retries read the existing intent; an unknown result is not repeated.
  const reserved=await writer(session.access_token,{action:"reserve",businessName});
  if(!mayCreateProviderSubscription(reserved))return await state(reserved.intent,session.access_token,token);
  const intent=reserved.intent!;
  if(intent.currency!=="EUR"||intent.amount_minor!==4900||intent.provider_plan_id!==planId)return reply({error:"Price changed; reconciliation required."},409);
  const details=await provider(token,"/v1/billing/subscriptions",{plan_id:planId,custom_id:intent.id,quantity:"1",application_context:{brand_name:"EURABYTE Sandbox QA",shipping_preference:"NO_SHIPPING",user_action:"SUBSCRIBE_NOW",return_url:SANDBOX_ORIGIN+"/checkout/orderflow?paypal=returned",cancel_url:SANDBOX_ORIGIN+"/checkout/orderflow?paypal=cancelled"}},intent.id);
  const approval=verifiedApprovalUrl(details.links?.find((x:{rel?:string})=>x.rel==="approve")?.href);
  if(!approval||!/^I-[A-Z0-9]+$/.test(details.id||"")||details.status!=="APPROVAL_PENDING")throw Error("Provider response mismatch");
  const read=await provider(token,"/v1/billing/subscriptions/"+details.id);if(!validSubscription(read,{...intent,subscription_id:details.id})||read.status!=="APPROVAL_PENDING")throw Error("Provider detail mismatch");
  const saved=await writer(session.access_token,{action:"attach",id:intent.id,subscription:details.id,approval});
  return saved.intent?.subscription_id===details.id?reply({state:"APPROVAL_PENDING",approvalUrl:approval,sandboxOnly:true,fulfillment:false}):reply({error:"Checkout needs reconciliation."},409);
 }catch{return reply({error:"Sandbox checkout could not complete. If an intent was reserved, do not create another; contact support to reconcile it."},503)}
}
