import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

export async function middleware(request: NextRequest) {
  // Only enable the reserved hostname entry points once DNS and TLS are verified.
  if(process.env.EURABYTE_TENANT_DOMAINS_ENABLED==="true"&&process.env.VERCEL_ENV==="production"){
    const host=request.nextUrl.hostname.toLowerCase();
    const suffix=".apps.eurabyte.com";
    if(host.endsWith(suffix)){
      const label=host.slice(0,-suffix.length);
      if(/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(label)){
        // Central authentication keeps the account session on the canonical site.
        return NextResponse.redirect(new URL("/workspace/tenant/"+label,"https://eurabyte.com"));
      }
    }
  }
  let response = NextResponse.next({ request });
  const client = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (items: { name: string; value: string; options: CookieOptions }[]) => {
        items.forEach(({name,value}) => request.cookies.set(name,value));
        response = NextResponse.next({request});
        items.forEach(({name,value,options}) => response.cookies.set(name,value,options));
      }
    }}
  );
  await client.auth.getUser();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
export const config = { matcher: ["/","/products/:path*","/contact","/dashboard/:path*","/workspace/:path*","/checkout/:path*","/api/subscriptions","/api/workspaces/:path*","/login"] };
