import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

export async function middleware(request: NextRequest) {
  const path=request.nextUrl.pathname;
  const host=(request.headers.get("host")||request.nextUrl.hostname).toLowerCase().replace(/:\d+$/,"");
  const suffix=".apps.eurabyte.com";
  let rewrite:URL|undefined;
  if(host.endsWith(suffix)){
    const label=host.slice(0,-suffix.length);
    if(!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(label))return new NextResponse("Workspace not found",{status:404});
    const target="/workspace/tenant/"+label;
    if(path==="/"){rewrite=new URL(request.url);rewrite.pathname=target;}
    else if(path==="/login"){
      if(request.nextUrl.searchParams.get("next")!==target){
        const login=new URL("/login",request.url);login.searchParams.set("next",target);
        return NextResponse.redirect(login);
      }
    }
    else if(path!==target&&path!=="/auth/callback"&&path!=="/api/workspaces/"+label+"/records"){
      return new NextResponse("Workspace page not found",{status:404,headers:{"Cache-Control":"private, no-store"}});
    }
  }else if(!/^(?:\/$|\/(?:products|contact|dashboard|workspace|checkout|login|api\/subscriptions|api\/workspaces)(?:\/|$))/.test(path)){
    return NextResponse.next();
  }
  const makeResponse=()=>rewrite?NextResponse.rewrite(rewrite,{request}):NextResponse.next({request});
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
