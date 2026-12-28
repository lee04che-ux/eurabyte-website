import {tenantLabel} from "./lib/subscriptions";
import {centralAuthOrigin,tenantPath} from "./lib/auth-origin.mjs";
import {safeReturnTo} from "./lib/return-to";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

export async function middleware(request: NextRequest) {
  const path=request.nextUrl.pathname;
  const label=tenantLabel(request.headers,request.nextUrl.hostname);
  const central=centralAuthOrigin();
  // A tenant address is a bookmark, not a separate authentication origin.
  // Only redirect navigations; never forward a POST, session token, or OAuth code.
  if(central&&(request.method==="GET"||request.method==="HEAD")){
    const workspace=tenantPath(label);
    const host=(request.headers.get("host")||request.nextUrl.hostname).toLowerCase();
    if(workspace&&(path==="/"||path===workspace||path==="/login")){
      const url=new URL(path==="/login"?"/login":workspace,central);
      if(path==="/login")url.searchParams.set("next",workspace);
      const response=NextResponse.redirect(url);response.headers.set("Cache-Control","private, no-store");return response;
    }
    if(path==="/login"&&host!==new URL(central).hostname){
      const url=new URL("/login",central);
      url.searchParams.set("next",safeReturnTo(request.nextUrl.searchParams.get("next")));
      if(request.nextUrl.searchParams.has("error"))url.searchParams.set("error","oauth");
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
