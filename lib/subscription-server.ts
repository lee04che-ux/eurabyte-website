import {createServerClient,type CookieOptions} from "@supabase/ssr";
import {cookies} from "next/headers";
import {type Workspace,validSubdomain,tenantLabel,tenantHostname,workspaceActive,MAX_WORKSPACE_RECORDS} from "./subscriptions";
import type {Row} from "./workspace";
import {sandboxPilotEnabled} from "./paypal-sandbox-checkout.mjs";
import {workspaceAccessEnvironments} from "./workspace-access.mjs";

export function sandboxEnabled(){return process.env.VERCEL_ENV==="preview"&&process.env.EURABYTE_DEMO_CHECKOUT==="true"&&!!process.env.EURABYTE_SANDBOX_CHECKOUT_TOKEN}
export function workspaceEnvironment():"sandbox"|"paypal_sandbox"|"live"{return sandboxPilotEnabled()?"paypal_sandbox":sandboxEnabled()?"sandbox":"live"}
export async function customerSession(){
 const jar=await cookies();
 const client=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{cookies:{getAll:()=>jar.getAll(),setAll:(items:{name:string;value:string;options:CookieOptions}[])=>{try{items.forEach(({name,value,options})=>jar.set(name,value,options));}catch{/* Middleware refreshes server-component cookies. */}}}});
 const {data:{user},error}=await client.auth.getUser();
 return {client,user:!error&&user&&!user.is_anonymous?user:null};
}
export type CustomerClient=Awaited<ReturnType<typeof customerSession>>["client"];
export async function workspacesFor(client:CustomerClient,userId:string){
 const {data,error}=await client.from("product_workspaces").select("*").eq("user_id",userId).eq("environment",workspaceEnvironment()).order("created_at",{ascending:false});
 if(error)throw Error("Workspace service is temporarily unavailable.");
 return (data??[]) as Workspace[];
}
export async function workspaceFor(client:CustomerClient,userId:string,subdomain:string,allowPreviewSimulator=false){
 if(!validSubdomain(subdomain))return null;
 const {data,error}=await client.from("product_workspaces").select("*").eq("user_id",userId).in("environment",[...workspaceAccessEnvironments(process.env,allowPreviewSimulator),"trial"]).eq("subdomain",subdomain).maybeSingle();
 if(error)throw Error("Workspace service is temporarily unavailable.");
 return data as Workspace|null;
}
export async function rowsFor(client:CustomerClient,w:Workspace):Promise<Row[]>{
 if(!workspaceActive(w))throw Error("An active subscription is required.");
 const {data,error}=await client.from("workspace_records").select("id,payload,status,created_at,updated_at").eq("workspace_id",w.id).order("updated_at",{ascending:false}).limit(MAX_WORKSPACE_RECORDS+1);
 if(error||!data)throw Error("We couldn't load your records.");
 if(data.length>MAX_WORKSPACE_RECORDS)throw Error("This workspace exceeds the preview record limit.");
 return data.map(r=>({id:r.id,data:r.payload,status:r.status,createdAt:r.created_at,updatedAt:r.updated_at}));
}
export function isSameOrigin(request:Request){
 const origin=request.headers.get("origin");const url=new URL(request.url);const label=tenantLabel(request.headers,url.hostname);
 const expected=label?"https://"+tenantHostname({subdomain:label}):url.origin;
 return !!origin&&origin===expected&&request.headers.get("content-type")?.toLowerCase().includes("application/json");
}

export async function trialsFor(client:CustomerClient,userId:string){
 const {data,error}=await client.from("product_workspaces").select("*").eq("user_id",userId).eq("environment","trial").order("created_at",{ascending:false});
 if(error)throw Error("Could not load trials.");
 return (data??[]) as Workspace[];
}
