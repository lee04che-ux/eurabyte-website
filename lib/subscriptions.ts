import {formatMinorAmount} from "./money-format.mjs";
export const DEMO_PLAN={key:"starter_monthly",name:"Starter",currency:"EUR",amountMinor:4900,display:"€49",interval:"month"} as const;
export const TENANT_SUFFIX="apps.eurabyte.com";
export const MAX_WORKSPACE_RECORDS=500;
export type Workspace={id:string;user_id:string;product_slug:string;environment:"sandbox"|"paypal_sandbox"|"live"|"trial";business_name:string;subdomain:string;plan_key:string;currency:string;amount_minor:number;status:"active"|"cancelled"|"past_due"|"expired";payment_provider:"simulator"|"paypal"|"none";payment_state:"simulated_paid"|"paid"|"free";payment_ref:string;period_end:string;created_at:string;updated_at:string};
export type Payment={id:string;provider:string;payment_ref:string;currency:string;amount_minor:number;state:string;created_at:string};
export const workspacePath=(w:Pick<Workspace,"subdomain">)=>"/workspace/tenant/"+w.subdomain;
export const managePath=(w:Pick<Workspace,"subdomain">)=>"/workspace/manage/"+w.subdomain;
export const tenantHostname=(w:Pick<Workspace,"subdomain">)=>w.subdomain+"."+TENANT_SUFFIX;
export function workspaceActive(w:Workspace){return w.status==="active"&&Date.parse(w.period_end)>Date.now()&&((w.environment==="trial"&&w.plan_key==="trial_14"&&w.payment_state==="free"&&w.payment_provider==="none"&&w.amount_minor===0)||(w.environment==="sandbox"&&w.payment_state==="simulated_paid"&&w.payment_provider==="simulator")||((w.environment==="live"||w.environment==="paypal_sandbox")&&w.payment_state==="paid"&&w.payment_provider==="paypal"))}
export function displayStatus(w:Workspace){return workspaceActive(w)?"Active":w.status==="active"?"Expired":w.status==="past_due"?"Past due":w.status[0].toUpperCase()+w.status.slice(1)}
export function formatDate(d:string){return new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeZone:"UTC"}).format(new Date(d))}
export function formatAmount(amount:number,currency:string){return formatMinorAmount(amount,currency)}
export function validSubdomain(value:string){return /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(value)}

// Vercel forwards the requested hostname. Both values are checked against the owned suffix.
export function tenantLabel(headers:{get(name:string):string|null},fallback?:string){
 for(const candidate of [headers.get("host"),fallback]){
  const host=(candidate??"").trim().toLowerCase().replace(/:\d+$/,"").replace(/\.$/,"");
  const suffix="."+TENANT_SUFFIX;
  if(host.endsWith(suffix)){const label=host.slice(0,-suffix.length);if(validSubdomain(label))return label;}
 }
 return null;
}
