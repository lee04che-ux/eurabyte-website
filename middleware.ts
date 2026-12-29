import {tenantLabel} from "./lib/subscriptions";
import {centralAuthOrigin,canonicalWorkspaceRedirect} from "./lib/auth-origin.mjs";
import {safeReturnTo} from "./lib/return-to";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

export async function middleware(request: NextRequest) {
  const path=request.nextUrl.pathname;
  // Dedicated payment receiver is not a customer tenant or authentication origin.
  if((request.headers.get("host")||request.nextUrl.hostname).toLowerCase()==="live-webhook.apps.eurabyte.com"){
    if(process.env.VERCEL_ENV==="production"&&path==="/api/paypal/live-webhook"&&(request.method==="GET"||request.method==="POST"))return NextResponse.next();
    return new NextResponse("Not found",{status:404,headers:{"Cache-Control":"no-store"}});
  }
  if(path==="/api/paypal/sandbox-webhook"&&process.env.VERCEL_ENV==="preview"&&process.env.VERCEL_GIT_COMMIT_REF==="integration/paypal-billing-preflight")return NextResponse.next();
  const label=tenantLabel(request.headers,request.nextUrl.hostname);
  const central=centralAuthOrigin();
  // A tenant address is a bookmark, not a separate authentication origin.
  // Only redirect navigations; never forward a POST, session token, or OAuth code.
  if(central&&(request.method==="GET"||request.method==="HEAD")){
    const tenantRedirect=canonicalWorkspaceRedirect(path,label);
    const host=(request.headers.get("host")||request.nextUrl.hostname).toLowerCase();
    if(tenantRedirect){const response=NextResponse.redirect(tenantRedirect);response.headers.set("Cache-Control","private, no-store");return response;}
    if(!label&&/^(?:\/login|\/dashboard(?:\/|$)|\/workspace(?:\/|$)|\/checkout(?:\/|$)|\/reset-password$)/.test(path)&&host!==new URL(central).hostname){
      const url=new URL(path,central);
      if(path==="/login"||path==="/reset-password")url.searchParams.set("next",safeReturnTo(request.nextUrl.searchParams.get("next")));
      if(path==="/login"&&request.nextUrl.searchParams.has("error"))url.searchParams.set("error","oauth");
      const response=NextResponse.redirect(url);response.headers.set("Cache-Control","private, no-store");return response;
    }
  }
  if(label){
    const origin="https://"+label+".apps.eurabyte.com";
    const target="/workspace/tenant/"+label;
    if(path==="/"){const response=NextResponse.redirect(new URL(target,origin));response.headers.set("Cache-Control","private, no-store");return response;}
    else if(path==="/login"){
      if(request.nextUrl.searchParams.get("next")!==target){
        const login=new URL("/login",origin);login.searchParams.set("next",target);
        return NextResponse.redirect(login);
      }
    }
    else if(path!==target&&path!=="/auth/callback"&&path!=="/reset-password"&&path!=="/api/workspaces/"+label+"/records"){
      return new NextResponse("Workspace page not found",{status:404,headers:{"Cache-Control":"private, no-store"}});
    }
  }else if(!/^(?:\/$|\/(?:products|contact|dashboard|workspace|checkout|login|api\/subscriptions|api\/workspaces)(?:\/|$))/.test(path)){
    return NextResponse.next();
  }
  const makeResponse=()=>NextResponse.next({request});
  let response=makeResponse();
  const client=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{
    cookies:{
      getAll:()=>request.cookies.getAll(),
      setAll:(items:{name:string;value:string;options:CookieOptions}[])=>{
        items.forEach(({name,value})=>request.cookies.set(name,value));
        response=makeResponse();
        items.forEach(({name,value,options})=>response.cookies.set(name,value,options));
      }
    }
  });
  await client.auth.getUser();
  response.headers.set("Cache-Control","private, no-store");
  return response;
}
export const config={matcher:["/((?!_next/static|_next/image|favicon.ico|favicon.svg|eurabyte-icon.svg|images/|brand-mark|logo\\.svg).*)"]};

