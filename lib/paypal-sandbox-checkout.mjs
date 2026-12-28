// Restricted single-plan sandbox pilot. No live host, monetary entitlement or client price input.
export const PAYPAL_SANDBOX_BASE="https://api-m.sandbox.paypal.com";
export function sandboxPilotEnabled(env=process.env){
 return env.VERCEL_ENV==="preview"&&env.VERCEL_GIT_COMMIT_REF==="integration/paypal-billing-preflight"&&env.PAYPAL_MODE==="sandbox"&&env.PAYPAL_SANDBOX_CHECKOUT_PILOT==="true"&&!!env.PAYPAL_SANDBOX_INTENT_WRITER_KEY&&/^P-[A-Z0-9]+$/.test(env.PAYPAL_SANDBOX_ORDERFLOW_PLAN_ID||"");
}
export function verifiedApprovalUrl(value){
 if(typeof value!=="string"||value.length>2048)return null;
 try{const u=new URL(value);return u.protocol==="https:"&&u.hostname==="www.sandbox.paypal.com"&&!u.username&&!u.password&&!u.port?u.href:null}catch{return null}
}
export function validPilotPlan(plan,id){
 const c=plan?.billing_cycles?.[0],p=c?.pricing_scheme?.fixed_price;
 return !!plan&&plan.id===id&&plan.status==="ACTIVE"&&plan.billing_cycles?.length===1&&c?.tenure_type==="REGULAR"&&c.total_cycles===0&&c.frequency?.interval_unit==="MONTH"&&c.frequency?.interval_count===1&&p?.currency_code==="EUR"&&Number(p.value)===49&&Number(plan.payment_preferences?.setup_fee?.value||0)===0&&Number(plan.taxes?.percentage||0)===0;
}
export function validSubscription(detail,intent){
 return !!detail&&/^I-[A-Z0-9]+$/.test(detail.id||"")&&(!intent.subscription_id||detail.id===intent.subscription_id)&&detail.plan_id===intent.provider_plan_id&&detail.custom_id===intent.id;
}
export function mayCreateProviderSubscription(result){
 return result?.created===true&&result?.intent?.state==="creating"&&!result?.intent?.subscription_id;
}

const moneyMinor=(value)=>typeof value==="string"&&/^\d{1,8}(?:\.\d{1,2})?$/.test(value)?Number(value.split(".")[0])*100+Number((value.split(".")[1]||"").padEnd(2,"0")):null;
// Authoritative provider reads only. A return URL, ACTIVE alone or last_payment alone never proves payment.
export function verifiedSandboxTransaction(detail,intent,transactions,now=Date.now()){
 if(!validSubscription(detail,intent)||detail.status!=="ACTIVE"||intent.currency!=="EUR"||intent.amount_minor!==4900||!Array.isArray(transactions))return null;
 const last=detail.billing_info?.last_payment,period=detail.billing_info?.next_billing_time;
 const lastAt=Date.parse(last?.time),periodAt=Date.parse(period),created=Date.parse(intent.created_at);
 if(last?.amount?.currency_code!==intent.currency||moneyMinor(last?.amount?.value)!==intent.amount_minor||!Number.isFinite(lastAt)||!Number.isFinite(periodAt)||!Number.isFinite(created)||lastAt<created-300000||lastAt>now+300000||periodAt<=now||periodAt<=lastAt||periodAt>lastAt+35*86400000)return null;
 const matches=transactions.filter(t=>t?.status==="COMPLETED"&&/^[A-Za-z0-9-]{3,50}$/.test(t.id||"")&&t.amount_with_breakdown?.gross_amount?.currency_code===intent.currency&&moneyMinor(t.amount_with_breakdown.gross_amount.value)===intent.amount_minor&&Number.isFinite(Date.parse(t.time))&&Math.abs(Date.parse(t.time)-lastAt)<=300000&&Date.parse(t.time)>=created-300000&&Date.parse(t.time)<=now+300000);
 if(matches.length!==1)return null;
 const tx=matches[0],paidAt=Date.parse(tx.time);if(periodAt<=paidAt||periodAt>paidAt+35*86400000)return null;
 return {payment:tx.id,paidAt:new Date(paidAt).toISOString(),periodEnd:new Date(periodAt).toISOString(),currency:intent.currency,amountMinor:intent.amount_minor};
}
