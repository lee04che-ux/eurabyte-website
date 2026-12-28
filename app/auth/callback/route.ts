import {createServerClient, type CookieOptions} from "@supabase/ssr";
import {cookies} from "next/headers";
import {NextRequest,NextResponse} from "next/server";
import {safeReturnTo} from "@/lib/return-to";
import {centralAuthOrigin,canonicalCallbackAllowed} from "@/lib/auth-origin.mjs";
import {tenantLabel,workspacePath,tenantHostname} from "@/lib/subscriptions";
export async function GET(request:NextRequest){
 const central=centralAuthOrigin();
 if(central&&!canonicalCallbackAllowed(request.nextUrl.origin)){
  const login=new URL("/login",central);login.searchParams.set("error","oauth");return NextResponse.redirect(login);
 }
 const code=request.nextUrl.searchParams.get("code");
 const jar=await cookies();
 let raw=jar.get("eb_return_to")?.value;
 try{if(raw)raw=decodeURIComponent(raw);}catch{raw=undefined;}
 const label=tenantLabel(request.headers,request.nextUrl.hostname);
 const next=label?workspacePath({subdomain:label}):safeReturnTo(raw);
 const recovery=jar.get("eb_recovery")?.value==="1";
 jar.delete("eb_recovery");
 const origin=central??(label?"https://"+tenantHostname({subdomain:label}):request.url);
 if(code){
  const client=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{cookies:{getAll:()=>jar.getAll(),setAll:(items:{name:string;value:string;options:CookieOptions}[])=>items.forEach(({name,value,options})=>jar.set(name,value,options))}});
  const {data,error}=await client.auth.exchangeCodeForSession(code);
  if(!error){
   jar.delete("eb_return_to");
   if(recovery&&data.user&&!data.user.is_anonymous){
    jar.set("eb_reset_ready",data.user.id,{httpOnly:true,secure:true,sameSite:"lax",path:"/reset-password",maxAge:900});
    const reset=new URL("/reset-password",origin);reset.searchParams.set("next",next);
    return NextResponse.redirect(reset);
   }
   return NextResponse.redirect(new URL(next,origin));
  }
 }
 return NextResponse.redirect(new URL("/login?error=oauth&next="+encodeURIComponent(next),origin));
}

