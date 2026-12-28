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
