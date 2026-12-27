import {createServerClient, type CookieOptions} from "@supabase/ssr";
import {cookies} from "next/headers";
import {NextRequest,NextResponse} from "next/server";
export async function POST(request:NextRequest){
 if(request.headers.get("origin")!==request.nextUrl.origin)return new NextResponse("Forbidden",{status:403});
 const jar=await cookies();const client=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{cookies:{getAll:()=>jar.getAll(),setAll:(items: {name:string;value:string;options:CookieOptions}[])=>items.forEach(({name,value,options})=>jar.set(name,value,options))}});
 await client.auth.signOut();return NextResponse.redirect(new URL("/products",request.url),303);
}