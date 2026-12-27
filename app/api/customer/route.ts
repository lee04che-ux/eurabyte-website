import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {supabaseAdmin} from "@/lib/supabaseAdmin";
import {active,canDownload,storagePath,uuid,type Access,type Delivery} from "@/lib/customer-delivery";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers});
export async function GET(req:Request){
 if(process.env.CUSTOMER_DELIVERY_ENABLED!=="true")return reply({error:"Customer delivery is not yet enabled."},503);
 try{
  const token=req.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
  if(!token)return reply({error:"Sign in first."},401);
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,db=supabaseAdmin();
  if(!url||!key||!db)return reply({error:"Customer delivery unavailable."},503);
  const auth=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await auth.auth.getUser(token);
  if(error||!data.user||data.user.is_anonymous||!data.user.email_confirmed_at)return reply({error:"Sign in with a verified email."},401);
  const owner=data.user.id;
  const e=await db.from("suite_entitlements").select("plan,status,modules,expires_at").eq("owner_id",owner).maybeSingle();
  if(e.error)return reply({error:"Subscription lookup unavailable."},503);
  const entitlement=e.data as Access|null;
  const id=new URL(req.url).searchParams.get("download");
  if(id!==null){
   if(!uuid(id)||!active(entitlement))return reply({error:"Download unavailable."},403);
   const d=await db.from("suite_deliveries").select("*").eq("owner_id",owner).eq("id",id).maybeSingle();
   if(d.error)return reply({error:"Download lookup unavailable."},503);
   if(!d.data||!canDownload(owner,entitlement,d.data))return reply({error:"Download unavailable."},403);
   const file=d.data as Delivery;
   const item=await db.storage.from("eurabyte-customer-deliveries").download(storagePath(file));
   if(item.error||!item.data||item.data.size>3_000_000||item.data.size===0)return reply({error:"File unavailable. Contact support."},503);
   return new Response(item.data,{headers:{...headers,"Content-Type":"application/octet-stream","Content-Disposition":'attachment; filename="'+file.filename+'"',"Content-Length":String(item.data.size)}});
  }
  if(!active(entitlement))return reply({subscription:entitlement?{plan:entitlement.plan,status:entitlement.status,expiresAt:entitlement.expires_at}:null,downloads:[],active:false});
  const d=await db.from("suite_deliveries").select("*").eq("owner_id",owner).eq("enabled",true).order("created_at",{ascending:false}).limit(100);
  if(d.error)return reply({error:"Delivery lookup unavailable."},503);
  return reply({subscription:{plan:entitlement.plan,status:entitlement.status,expiresAt:entitlement.expires_at,modules:entitlement.modules},active:true,downloads:(d.data||[]).filter(x=>canDownload(owner,entitlement,x)).map(x=>({id:x.id,kind:x.kind,filename:x.filename,modules:x.modules,validUntil:x.valid_until}))});
 }catch{return reply({error:"Customer delivery unavailable."},503)}
}
