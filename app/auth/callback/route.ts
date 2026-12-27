import {createServerClient, type CookieOptions} from "@supabase/ssr";
import {cookies} from "next/headers";
import {NextRequest,NextResponse} from "next/server";
import {safeReturnTo} from "@/lib/return-to";
export async function GET(request:NextRequest){
 const code=request.nextUrl.searchParams.get("code");
 const jar=await cookies();
 let raw=jar.get("eb_return_to")?.value;
 try{if(raw)raw=decodeURIComponent(raw);}catch{raw=undefined;}
 const host=(request.headers.get("host")||request.nextUrl.hostname).toLowerCase();
 const match=host.match(/^([a-z0-9][a-z0-9-]{1,61}[a-z0-9])\.apps\.eurabyte\.com$/);
 const next=match?"/workspace/tenant/"+match[1]:safeReturnTo(raw);
 if(code){
  const client=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{cookies:{getAll:()=>jar.getAll(),setAll:(items:{name:string;value:string;options:CookieOptions}[])=>items.forEach(({name,value,options})=>jar.set(name,value,options))}});
  const {error}=await client.auth.exchangeCodeForSession(code);
  if(!error){jar.delete("eb_return_to");return NextResponse.redirect(new URL(next,request.url));}
 }
 return NextResponse.redirect(new URL("/login?error=oauth&next="+encodeURIComponent(next),request.url));
}
