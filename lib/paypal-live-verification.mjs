// Pure validation for live billing. No API mutation, keys, or entitlement issuance.
// Run only against authenticated provider responses and a server-owned checkout intent.
export const PAYPAL_LIVE_BASE = "https://api-m.paypal.com";
import {paypalCurrencyAllowed,paypalAmountMinor,paypalMarketAllowed} from "./paypal-market.mjs";
const subscriptionId = v => typeof v==="string" && /^I-[A-Z0-9]{1,40}$/.test(v);
const planId = v => typeof v==="string" && /^P-[A-Z0-9]{1,40}$/.test(v);
const paymentId = v => typeof v==="string" && /^[A-Za-z0-9-]{3,50}$/.test(v);
const uuid = v=>typeof v==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);
const date=v=>typeof v==="string"?Date.parse(v):NaN;
const matchesMoney=(price,intent)=>price?.currency_code===intent.currency&&paypalAmountMinor(price?.value,intent.currency)===intent.amount_minor;
const intentOK=i=>i?.environment==="live"&&uuid(i.id)&&uuid(i.user_id)&&subscriptionId(i.subscription_id)&&planId(i.provider_plan_id)&&paypalCurrencyAllowed(i.currency)&&Number.isSafeInteger(i.amount_minor)&&i.amount_minor>0&&["awaiting_approval","paid"].includes(i.state)&&paypalMarketAllowed(i.country)&&Number.isFinite(date(i.created_at));
export function verifiedLiveApprovalUrl(value){
 if(typeof value!=="string"||value.length>2048)return null;
 try{const u=new URL(value);return u.protocol==="https:"&&u.hostname==="www.paypal.com"&&!u.port&&!u.username&&!u.password&&u.pathname==="/webapps/billing/subscriptions"?u.href:null}catch{return null}
}
export function validateLivePlan(plan,registry){
 if(registry?.environment!=="live"||registry.active!==true||!paypalCurrencyAllowed(registry.currency)||!Number.isSafeInteger(registry.amount_minor)||registry.amount_minor<=0||!planId(registry.provider_plan_id))return false;
 const cycles=plan?.billing_cycles,c=cycles?.[0];
 return plan?.id===registry.provider_plan_id&&plan.status==="ACTIVE"&&Array.isArray(cycles)&&cycles.length===1&&c?.tenure_type==="REGULAR"&&c.sequence===1&&c.total_cycles===0&&["annual","monthly"].includes(registry.billing_term??"monthly")&&c.frequency?.interval_unit===(registry.billing_term==="annual"?"YEAR":"MONTH")&&c.frequency.interval_count===1&&matchesMoney(c.pricing_scheme?.fixed_price,registry)&&Number(plan.payment_preferences?.setup_fee?.value??0)===0&&Number(plan.taxes?.percentage??0)===0;
}
export function verifiedLivePayment({event,detail,intent,registry,transactions,now=Date.now()}){
 if(!intentOK(intent)||!registry||registry.environment!=="live"||registry.product_slug!==intent.product_slug||registry.provider_plan_id!==intent.provider_plan_id||registry.currency!==intent.currency||registry.amount_minor!==intent.amount_minor)return null;
 // Registry may be disabled for new sales after a subscriber has paid; existing
 // renewal proof must remain valid against the original immutable price/plan.
 if(!detail||detail.id!==intent.subscription_id||detail.plan_id!==intent.provider_plan_id||detail.custom_id!==intent.id||detail.status!=="ACTIVE"||detail.plan_overridden===true||String(detail.quantity??"1")!=="1")return null;
 if(event?.event_type!=="PAYMENT.SALE.COMPLETED"||typeof event.id!=="string"||event.id.length<3||event.id.length>150||event.resource?.billing_agreement_id!==intent.subscription_id||!paymentId(event.resource.id))return null;
 const annual=registry.billing_term==="annual",limit=(annual?370:35)*86400000;
 if(!["monthly","annual"].includes(registry.billing_term??"monthly"))return null;
 const last=detail.billing_info?.last_payment,paid=date(last?.time),period=date(detail.billing_info?.next_billing_time),created=date(intent.created_at),eventAt=date(event.create_time);
 if(!matchesMoney(last?.amount,intent)||!Number.isFinite(paid)||!Number.isFinite(period)||!Number.isFinite(eventAt)||paid<created-300000||paid>now+300000||eventAt<created-300000||eventAt>now+300000||period<=now||period<=paid||period>paid+limit||(annual&&period<paid+330*86400000)||!Array.isArray(transactions))return null;
 const hits=transactions.filter(t=>t?.id===event.resource.id);
 if(hits.length!==1)return null;
 const tx=hits[0],txAt=date(tx.time);
 if(tx.status!=="COMPLETED"||!matchesMoney(tx.amount_with_breakdown?.gross_amount,intent)||!Number.isFinite(txAt)||Math.abs(txAt-paid)>300000||txAt<created-300000||txAt>now+300000||period<=txAt||period>txAt+limit||Math.abs(eventAt-txAt)>35*86400000)return null;
 return {event:event.id,subscription:intent.subscription_id,payment:tx.id,paidAt:new Date(txAt).toISOString(),periodEnd:new Date(period).toISOString(),currency:intent.currency,amountMinor:intent.amount_minor};
}
