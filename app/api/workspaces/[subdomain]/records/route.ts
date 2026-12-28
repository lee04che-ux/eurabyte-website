import {NextResponse} from "next/server";
import {customerSession,workspaceFor,rowsFor,isSameOrigin} from "@/lib/subscription-server";
import {workspaceActive,MAX_WORKSPACE_RECORDS,tenantLabel} from "@/lib/subscriptions";
import {moduleFor,validate,type Row} from "@/lib/workspace";
export const dynamic="force-dynamic";
const reply=(data:object,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
export async function POST(request:Request,{params}:{params:Promise<{subdomain:string}>}){
 if(!isSameOrigin(request))return reply({error:"Invalid request origin."},403);
 const {client,user}=await customerSession();if(!user)return reply({error:"Your session has expired. Sign in again."},401);
 const {subdomain}=await params;const label=tenantLabel(request.headers,new URL(request.url).hostname);if(label&&label!==subdomain)return reply({error:"Workspace not found."},404);const w=await workspaceFor(client,user.id,subdomain,true);if(!w||!workspaceActive(w))return reply({error:"An active subscription is required."},403);
 const m=moduleFor(w.product_slug);if(!m)return reply({error:"Unknown product."},404);
 if(Number(request.headers.get("content-length")||0)>150000)return reply({error:"Record is too large."},413);
 const text=await request.text();if(text.length>150000)return reply({error:"Record is too large."},413);
 let body;try{body=JSON.parse(text)}catch{return reply({error:"Invalid request."},400)}
 if(!body||typeof body.id!=="string"||!/^([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i.test(body.id))return reply({error:"Invalid record."},400);
 if(body.action==="delete"){
  const {error}=await client.from("workspace_records").delete().eq("workspace_id",w.id).eq("id",body.id);
  return error?reply({error:"Could not remove record."},500):reply({ok:true});
 }
 if(body.action!=="save"||typeof body.status!=="string")return reply({error:"Invalid request."},400);
 try{
  const rows=await rowsFor(client,w);const old=rows.find(r=>r.id===body.id);
  if(!old&&rows.length>=MAX_WORKSPACE_RECORDS)return reply({error:"Preview limit reached. Export or remove records before adding more."},400);
  if(old&&body.previousUpdatedAt!==old.updatedAt)return reply({error:"This record was edited elsewhere. Refresh your workspace and try again."},409);
  const v=validate(m,body.data,body.status,rows,body.id);
  const now=new Date().toISOString();
  const change={payload:v.data,status:body.status,updated_at:now};
  const q=old?client.from("workspace_records").update(change).eq("workspace_id",w.id).eq("id",body.id).eq("updated_at",old.updatedAt):client.from("workspace_records").insert({workspace_id:w.id,id:body.id,...change});
  const {data,error}=await q.select("id,payload,status,created_at,updated_at").single();
  if(error||!data)return reply({error:"Record could not be saved. Refresh and try again."},409);
  const row:Row={id:data.id,data:data.payload,status:data.status,createdAt:data.created_at,updatedAt:data.updated_at};
  return reply({row,result:v.result});
 }catch(e){return reply({error:e instanceof Error?e.message:"Check the record."},400)}
}
