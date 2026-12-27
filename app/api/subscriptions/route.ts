import {NextResponse} from "next/server";
import {customerSession,sandboxEnabled,isSameOrigin} from "@/lib/subscription-server";
import {moduleFor} from "@/lib/workspace";
import {type Workspace,workspacePath,managePath} from "@/lib/subscriptions";
export const dynamic="force-dynamic";
const reply=(data:object,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
export async function POST(request:Request){
 if(!isSameOrigin(request))return reply({error:"Invalid request origin."},403);
 if(!sandboxEnabled())return reply({error:"Checkout is not available until live payments are configured."},503);
 const {client,user}=await customerSession();
 if(!user)return reply({error:"Sign in to continue."},401);
 const text=await request.text();if(text.length>2000)return reply({error:"Invalid request."},400);
 let body;try{body=JSON.parse(text)}catch{return reply({error:"Invalid request."},400)}
 if(!body||typeof body!=="object")return reply({error:"Invalid request."},400);
 const token=process.env.EURABYTE_SANDBOX_CHECKOUT_TOKEN!;
 if(body.action==="activate"){
  if(typeof body.product!=="string"||!moduleFor(body.product)||typeof body.businessName!=="string"||body.businessName.trim().length<2||body.businessName.trim().length>80||body.confirm!==true)return reply({error:"Choose a product and confirm the simulated payment."},400);
  const {data,error}=await client.rpc("activate_sandbox_workspace",{p_product:body.product,p_business:body.businessName.trim(),p_token:token});
  if(error||!data){console.error("Sandbox checkout error",error?.code);return reply({error:"Could not activate your test subscription. Please try again."},500)}
  const w=(Array.isArray(data)?data[0]:data) as Workspace;
  if(!w?.subdomain)return reply({error:"Could not resolve your workspace."},500);
  return reply({workspace:workspacePath(w),manage:managePath(w)});
 }
 if(body.action==="cancel"){
  if(typeof body.workspaceId!=="string"||!/^([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i.test(body.workspaceId)||body.confirm!==true)return reply({error:"Confirm cancellation."},400);
  const {data,error}=await client.rpc("cancel_sandbox_workspace",{p_workspace:body.workspaceId,p_token:token});
  if(error||!data)return reply({error:"Could not cancel this subscription."},403);
  const w=(Array.isArray(data)?data[0]:data) as Workspace;if(!w?.subdomain)return reply({error:"Could not resolve your workspace."},500);return reply({manage:managePath(w)});
 }
 return reply({error:"Unsupported action."},400);
}
