import {NextResponse} from "next/server";
import {customerSession} from "@/lib/subscription-server";
import {LIVE_ORIGIN,liveBridgeConfigured,liveCheckoutAllowedForUser,liveWebhookEnabled,liveToken,liveProvider,liveWriter,readBoundedJson,matchesSubscription,validateLivePlan,verifiedLiveApprovalUrl,isSub} from "@/lib/paypal-live-server.mjs";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
type Intent={id:string;environment:string;state:string;subscription_id:string|null;provider_plan_id:string;approval_url:string|null;currency:string;amount_minor:number;country:string};
type Status={intent:Intent|null;workspacePath?:string|null;workspaceActive?:boolean};
async function status(data:Status,allowStart:boolean,token?:string){
 const i=data.intent;
 const path=data.workspaceActive&&typeof data.workspacePath==="string"&&/^\/workspace\/tenant\/w-[a-f0-9]{32}$/.test(data.workspacePath)?data.workspacePath:null;
 if(!i)return reply({state:"not_started",canStart:allowStart&&!path,workspacePath:path});
 if(i.state==="creating"||!i.subscription_id)return reply({state:"reconciliation_required",canStart:false,workspacePath:path},409);
 if(!isSub(i.subscription_id))return reply({error:"Invalid subscription reference"},503);
 const access=token??await liveToken();
 const d=await liveProvider(access,"/v1/billing/subscriptions/"+i.subscription_id);
 if(!matchesSubscription(d,i))return reply({error:"Subscription mismatch"},409);
 const approval=allowStart&&d.status==="APPROVAL_PENDING"&&i.state!=="closed"?verifiedLiveApprovalUrl(i.approval_url):null;
 return reply({state:d.status,approvalUrl:approval,workspacePath:path,verifiedPayment:!!path,canStart:allowStart&&i.state==="closed"&&!path&&["CANCELLED","EXPIRED"].includes(d.status),canCancel:i.state!=="closed"&&["ACTIVE","SUSPENDED"].includes(d.status),renewalStopped:i.state==="closed"||d.status==="CANCELLED"||d.status==="EXPIRED",paymentAwaitingVerification:d.status==="ACTIVE"&&!path});
}
export async function POST(req:Request){
 if(!liveBridgeConfigured())return reply({error:"Live checkout unavailable"},404);
 if(req.headers.get("origin")!==LIVE_ORIGIN||!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return reply({error:"Invalid request origin"},403);
 const {client,user}=await customerSession();if(!user)return reply({error:"Sign in to continue"},401);
 const {data:{session}}=await client.auth.getSession();if(!session?.access_token||session.user.id!==user.id)return reply({error:"Sign in again"},401);
 const jwt=session.access_token;const allowStart=liveCheckoutAllowedForUser(user.id);
 let input;try{input=await readBoundedJson(req,2048)}catch{return reply({error:"Invalid request"},400)}
 if(!input||!["start","status","cancel"].includes(input.action))return reply({error:"Unsupported action"},400);
 if(input.action==="start"&&!allowStart)return reply({error:"Live checkout is not open"},503);
 if(input.action==="cancel"&&!liveWebhookEnabled())return reply({error:"Cancellation service unavailable; contact support or cancel in PayPal"},503);
 try{
  if(input.action==="status")return await status(await liveWriter({action:"status"},jwt),allowStart);
  if(input.action==="cancel"){
   if(input.confirm!==true)return reply({error:"Confirm cancellation of recurring billing"},400);
   const before:Status=await liveWriter({action:"status"},jwt);
   const i=before.intent;if(!i||!i.subscription_id||!isSub(i.subscription_id))return reply({error:"No subscription to cancel"},409);
   const token=await liveToken(),d=await liveProvider(token,"/v1/billing/subscriptions/"+i.subscription_id);
   if(!matchesSubscription(d,i))return reply({error:"Subscription mismatch"},409);
   if(d.status==="CANCELLED"||d.status==="EXPIRED")return await status(before,allowStart,token);
   if(!["ACTIVE","SUSPENDED"].includes(d.status)||i.state==="closed")return reply({error:"Subscription cannot be cancelled through this screen"},409);
   await liveProvider(token,"/v1/billing/subscriptions/"+i.subscription_id+"/cancel",{reason:"Customer requested cancellation via EURABYTE"});
   return reply({state:"CANCELLATION_PENDING",renewalStopped:true,canStart:false,workspacePath:before.workspacePath??null});
  }
  if(input.country!=="DE"||input.currency!=="EUR"||typeof input.businessName!=="string"||input.businessName.trim().length<2||input.businessName.trim().length>80||input.confirm!==true)return reply({error:"Confirm Germany billing market, €49/month and workspace name"},400);
  const {registry}=await liveWriter({action:"plan",country:"DE",currency:"EUR"},jwt);
  if(!registry||registry.product_slug!=="orderflow"||registry.currency!=="EUR"||registry.amount_minor!==4900)return reply({error:"Price unavailable"},409);
  const token=await liveToken(),plan=await liveProvider(token,"/v1/billing/plans/"+registry.provider_plan_id);
  if(!validateLivePlan(plan,registry))return reply({error:"Billing plan does not match displayed price"},409);
  const reserved=await liveWriter({action:"reserve",country:"DE",currency:"EUR",businessName:input.businessName.trim(),confirm:true,providerPlanId:registry.provider_plan_id},jwt);
  if(reserved.created!==true)return await status(await liveWriter({action:"status"},jwt),allowStart,token);
  const i:Intent=reserved.intent;
  if(!i||i.environment!=="live"||i.state!=="creating"||i.subscription_id||i.currency!=="EUR"||i.amount_minor!==4900||i.country!=="DE"||i.provider_plan_id!==registry.provider_plan_id)return reply({error:"Intent mismatch; reconciliation required"},409);
  const d=await liveProvider(token,"/v1/billing/subscriptions",{plan_id:i.provider_plan_id,custom_id:i.id,quantity:"1",application_context:{brand_name:"EURABYTE",shipping_preference:"NO_SHIPPING",user_action:"SUBSCRIBE_NOW",return_url:LIVE_ORIGIN+"/checkout/orderflow?paypal=returned",cancel_url:LIVE_ORIGIN+"/checkout/orderflow?paypal=cancelled"}},i.id);
  const approval=verifiedLiveApprovalUrl(d.links?.find((x:{rel?:string})=>x.rel==="approve")?.href);
  if(!approval||!isSub(d.id)||d.status!=="APPROVAL_PENDING")throw Error("Provider response mismatch");
  const read=await liveProvider(token,"/v1/billing/subscriptions/"+d.id);
  if(!matchesSubscription(read,{...i,subscription_id:d.id})||read.status!=="APPROVAL_PENDING")throw Error("Provider detail mismatch");
  const attached=await liveWriter({action:"attach",id:i.id,subscription:d.id,approval},jwt);
  if(attached.intent?.subscription_id!==d.id)return reply({error:"Checkout requires reconciliation"},409);
  return reply({state:"APPROVAL_PENDING",approvalUrl:approval,canStart:false,verifiedPayment:false});
 }catch{console.error("PAYPAL_LIVE_CHECKOUT_RECONCILIATION_REQUIRED");return reply({error:"Billing could not complete. Refresh status before trying again; if a checkout was reserved, contact support to prevent duplicate subscriptions."},503)}
}
