import type {CustomerClient} from "./subscription-server";
import {type Payment,type Workspace} from "./subscriptions";
export type BillingPayment=Payment&{workspace_id:string};
export const BILLING_PAGE_SIZE=30;
export async function billingHistory(client:CustomerClient,workspaces:Workspace[],page:number){
 if(!workspaces.length)return {payments:[] as BillingPayment[],count:0};
 const ids=workspaces.map(w=>w.id);
 const {data,error,count}=await client.from("workspace_payments").select("id,workspace_id,provider,payment_ref,currency,amount_minor,state,created_at",{count:"exact"}).in("workspace_id",ids).order("created_at",{ascending:false}).order("id",{ascending:false}).range((page-1)*BILLING_PAGE_SIZE,page*BILLING_PAGE_SIZE-1);
 if(error)throw Error("Billing history is temporarily unavailable.");
 return {payments:(data??[]) as BillingPayment[],count:count??0};
}
export async function billingReceipt(client:CustomerClient,workspaces:Workspace[],id:string){
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)||!workspaces.length)return null;
 const {data,error}=await client.from("workspace_payments").select("id,workspace_id,provider,payment_ref,currency,amount_minor,state,created_at").eq("id",id).in("workspace_id",workspaces.map(w=>w.id)).maybeSingle();
 if(error)throw Error("Receipt service is temporarily unavailable.");
 return data as BillingPayment|null;
}
