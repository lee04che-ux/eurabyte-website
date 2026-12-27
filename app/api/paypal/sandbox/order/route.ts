import { NextResponse } from "next/server";
import { config, sameOrigin, validAccess, createTestOrder, signSession, SESSION_COOKIE } from "@/lib/paypal-sandbox";
export const runtime="nodejs";
export async function POST(req:Request){
 const c=config();if(!c)return NextResponse.json({error:"Sandbox checkout is not configured."},{status:503});
 if(!sameOrigin(req,c))return NextResponse.json({error:"Invalid origin."},{status:403});
 try{
  if(Number(req.headers.get("content-length")||0)>2000)return NextResponse.json({error:"Invalid request."},{status:400});
  const b=await req.json();if(!validAccess(b?.accessCode,c.accessCode))return NextResponse.json({error:"Test access not authorized."},{status:403});
  const {approvalUrl,session}=await createTestOrder(c);
  const res=NextResponse.json({approvalUrl,test:true},{headers:{"Cache-Control":"no-store"}});
  res.cookies.set(SESSION_COOKIE,signSession(session,c),{httpOnly:true,secure:c.secure,sameSite:"lax",maxAge:1200,path:"/api/paypal/sandbox"});
  return res;
 }catch{return NextResponse.json({error:"Unable to create a sandbox order. Check configuration and try again."},{status:502});}
}
