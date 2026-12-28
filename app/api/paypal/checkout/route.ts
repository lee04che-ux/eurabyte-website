import {NextResponse} from "next/server";
import {customerSession,isSameOrigin} from "@/lib/subscription-server";
import {getProduct} from "@/lib/products";
import {paypalConfig,paypalCheckoutReady,payableCurrency,billingDb,paypalApi,assertPlan,approvalUrl,validSubscription,checkoutCreationDecision,assertWebhook} from "@/lib/paypal-server";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const reply=(data:object,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
export async function POST(req:Request){
 if(!isSameOrigin(req))return reply({error:"Invalid request origin."},403);
 if(!paypalCheckoutReady())return reply({error:"PayPal checkout is not enabled."},503);
 const {client,user}=await customerSession();if(!user)return reply({error:"Sign in to continue."},401);
 let b;try{const raw=await req.text();if(raw.length>2000)throw Error();b=JSON.parse(raw)}catch{return reply({error:"Invalid request."},400)}
 if(!b||!getProduct(b.product)||typeof b.businessName!=="string"||b.businessName.trim().length<2||b.businessName.trim().length>80||typeof b.country!=="string"||typeof b.currency!=="string"||!payableCurrency(b.country,b.currency)||b.confirm!==true)return reply({error:"Choose an international charge currency and confirm the subscription. Indian domestic payments require a different gateway."},400);
 try{
 const c=paypalConfig(),db=billingDb();
 const {data:price,error:priceError}=await client.from("product_prices").select("amount_minor").eq("product_slug",b.product).eq("currency",b.currency).eq("active",true).single();
 if(priceError||!price||!Number.isSafeInteger(price.amount_minor))return reply({error:"This price is not available."},409);
 if(b.amountMinor!==price.amount_minor)return reply({error:"The price changed. Refresh and review before paying."},409);
 const {data:plan,error:planError}=await db.from("paypal_plan_registry").select("*").eq("environment",c.mode).eq("product_slug",b.product).eq("currency",b.currency).eq("amount_minor",price.amount_minor).eq("active",true).single();
 if(planError||!plan)return reply({error:"No verified provider plan for this price."},503);
 const api=await paypalApi(c);assertPlan(await api("/v1/billing/plans/"+encodeURIComponent(plan.provider_plan_id)),plan);
 const webhookId=process.env.PAYPAL_WEBHOOK_ID!;
 assertWebhook(await api("/v1/notifications/webhooks/"+encodeURIComponent(webhookId)),webhookId,(c.mode==="live"?"https://eurabyte.com":new URL(req.url).origin)+"/api/paypal/webhook");
 let {data:intent,error}=await db.from("paypal_checkout_intents").select("*").eq("environment",c.mode).eq("user_id",user.id).eq("product_slug",b.product).in("state",["creating","awaiting_approval","paid"]).maybeSingle();
 if(error)throw Error("Could not inspect current checkout.");
 if(intent?.state==="paid")return reply({error:"An existing subscription must be managed before creating another."},409);
 if(intent&&(intent.currency!==b.currency||intent.amount_minor!==price.amount_minor||intent.provider_plan_id!==plan.provider_plan_id||intent.business_name!==b.businessName.trim()||intent.country!==b.country))return reply({error:"An existing checkout is pending. Contact support before changing its terms."},409);
 const decision=checkoutCreationDecision(intent);
 if(decision==="reuse")return reply({approvalUrl:approvalUrl(intent.approval_url,c.mode)});
 if(decision!=="create")return reply({error:"Existing checkout is unresolved. Contact support before retrying; no second subscription will be created."},409);
 if(!intent){const inserted=await db.from("paypal_checkout_intents").insert({environment:c.mode,user_id:user.id,product_slug:b.product,business_name:b.businessName.trim(),country:b.country,currency:b.currency,amount_minor:price.amount_minor,provider_plan_id:plan.provider_plan_id,state:"creating"}).select("*").single();if(inserted.error||!inserted.data)return reply({error:"Checkout already in progress. Try again."},409);intent=inserted.data}
 // Only the request that successfully inserted the unique intent may call PayPal.\n // An ambiguous provider response remains blocked for explicit reconciliation.
 const origin=c.mode==="live"?"https://eurabyte.com":new URL(req.url).origin;
 const sub=await api("/v1/billing/subscriptions",{plan_id:intent.provider_plan_id,custom_id:intent.id,quantity:"1",application_context:{brand_name:"EURABYTE",shipping_preference:"NO_SHIPPING",user_action:"SUBSCRIBE_NOW",return_url:origin+"/dashboard/subscriptions",cancel_url:origin+"/checkout/"+b.product}},intent.id);
 if(!validSubscription(sub.id)||sub.status!=="APPROVAL_PENDING"||!Array.isArray(sub.links))throw Error("Invalid PayPal response.");
 const approve=approvalUrl(sub.links.find((l:any)=>l.rel==="approve")?.href,c.mode);
 const saved=await db.from("paypal_checkout_intents").update({subscription_id:sub.id,approval_url:approve,state:"awaiting_approval"}).eq("id",intent.id).eq("state","creating").select("id").single();if(saved.error)throw Error("Checkout not linked.");
 return reply({approvalUrl:approve});
 }catch{return reply({error:"Unable to start verified PayPal checkout. No workspace was activated."},503)}
}
