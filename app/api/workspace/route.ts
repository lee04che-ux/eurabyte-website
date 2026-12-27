import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {supabaseAdmin} from "@/lib/supabaseAdmin";
import {moduleFor,validate,type Row} from "@/lib/workspace";
export const dynamic="force-dynamic";
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"no-store"}});
async function authorised(req:Request,slug:string){
 if(process.env.WORKSPACE_PILOT_ENABLED!=="true")return {error:reply({error:"Cloud pilot is not enabled."},503)} as const;
 const token=req.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1],url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,db=supabaseAdmin();
 if(!token)return {error:reply({error:"Sign in first."},401)} as const;
 if(!url||!key||!db)return {error:reply({error:"Pilot configuration unavailable."},503)} as const;
 const auth=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await auth.auth.getUser(token);
 if(error||!data.user||data.user.is_anonymous)return {error:reply({error:"Sign in first."},401)} as const;
 const owner=data.user.id;
 const check=await db.from("suite_entitlements").select("plan,status,modules,expires_at").eq("owner_id",owner).maybeSingle();
 if(check.error)return {error:reply({error:"Entitlement configuration unavailable."},503)} as const;
 const e=check.data;
 if(!e||!["pilot","active"].includes(e.status)||Date.parse(e.expires_at)<=Date.now()||!Array.isArray(e.modules)||!e.modules.includes(slug))return {error:reply({error:"No active access to this module. Request an approved pilot or subscription."},403)} as const;
 return {db,owner,plan:e.plan,expires_at:e.expires_at} as const;
}
export async function GET(req:Request){
 const slug=new URL(req.url).searchParams.get("module")||"";if(!moduleFor(slug))return reply({error:"Unknown module."},404);
 try{const a=await authorised(req,slug);if("error" in a)return a.error;
 const {data,error}=await a.db.from("suite_records").select("records,revision").eq("owner_id",a.owner).eq("module",slug).maybeSingle();
 if(error)return reply({error:"Unable to read records."},503);
 return reply({records:data?.records||[],revision:data?.revision||0,plan:a.plan,expiresAt:a.expires_at});
 }catch{return reply({error:"Workspace unavailable."},503)}
}
export async function POST(req:Request){
 const length=Number(req.headers.get("content-length")||0);if(length>100000)return reply({error:"Request too large."},413);
 try{
 const raw=await req.text();if(raw.length>100000)return reply({error:"Request too large."},413);
 const body=JSON.parse(raw),m=moduleFor(body.module);if(!m)return reply({error:"Unknown module."},404);
 const a=await authorised(req,m.slug);if("error" in a)return a.error;
 const {data,error}=await a.db.from("suite_records").select("records,revision").eq("owner_id",a.owner).eq("module",m.slug).maybeSingle();
 if(error)return reply({error:"Unable to read records."},503);
 const current:Row[]=data?.records||[],rev=data?.revision||0;
 if(!Number.isInteger(body.revision)||body.revision!==rev)return reply({error:"Records changed elsewhere; reload first."},409);
 if(!["save","remove"].includes(body.action)||typeof body.id!=="string"||!(/^[0-9a-f-]{36}$/i.test(body.id)))return reply({error:"Invalid action."},400);
 let next:Row[];const old=current.find(r=>r.id===body.id);
 if(body.action==="remove"){if(!old)return reply({error:"Record missing."},404);if(["Approved","Fulfilled","Final","Settled","Published manually"].includes(old.status))return reply({error:"Final records cannot be removed."},400);next=current.filter(r=>r.id!==body.id)}
 else {
   if(!old&&current.length>=200)return reply({error:"Pilot limit: 200 records per module."},400);
   if(old&&["Fulfilled","Cancelled","Final","Settled","Published manually"].includes(old.status))return reply({error:"Final records are read-only."},400);
   let checked;try{checked=validate(m,body.data,body.status,current,body.id)}catch(e){return reply({error:e instanceof Error?e.message:"Invalid record."},400)}
   if(m.id==="order"&&(!old&&body.status!=="Draft"||old&&old.status==="Approved"&&(JSON.stringify(old.data)!==JSON.stringify(checked.data)||!["Approved","Fulfilled","Cancelled"].includes(body.status))||old&&body.status==="Approved"&&!["Review","Approved"].includes(old.status)||old&&body.status==="Fulfilled"&&old.status!=="Approved"))return reply({error:"Use Draft → Review → Approved → Fulfilled. Approved details are locked."},400);
   const now=new Date().toISOString();const row:Row={id:body.id,status:body.status,data:checked.data,createdAt:old?.createdAt||now,updatedAt:now};next=[row,...current.filter(r=>r.id!==row.id)];
 }
 if(JSON.stringify(next).length>500000)return reply({error:"Workspace capacity exceeded."},400);
 const payload={records:next,revision:rev+1,updated_at:new Date().toISOString()};
 const result=data?await a.db.from("suite_records").update(payload).eq("owner_id",a.owner).eq("module",m.slug).eq("revision",rev).select("revision").maybeSingle():await a.db.from("suite_records").insert({owner_id:a.owner,module:m.slug,...payload}).select("revision").maybeSingle();
 if(result.error?.code==="23505"||!result.error&&!result.data)return reply({error:"Records changed elsewhere; reload first."},409);
 if(result.error)return reply({error:"Save failed."},503);
 return reply({records:next,revision:rev+1});
 }catch{return reply({error:"Workspace request failed."},400)}
}
