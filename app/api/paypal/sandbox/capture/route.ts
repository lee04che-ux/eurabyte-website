import { NextRequest, NextResponse } from "next/server";
import { config,sameOrigin,readSession,captureTestOrder,SESSION_COOKIE } from "@/lib/paypal-sandbox";
export const runtime="nodejs";
export async function POST(req:NextRequest){
 const c=config();if(!c)return NextResponse.json({error:"Sandbox checkout is not configured."},{status:503});
 if(!sameOrigin(req,c))return NextResponse.json({error:"Invalid origin."},{status:403});
 try{
  if(Number(req.headers.get("content-length")||0)>2000)return NextResponse.json({error:"Invalid request."},{status:400});
  const b=await req.json(),session=readSession(req.cookies.get(SESSION_COOKIE)?.value,c);
  if(!session||b?.orderId!==session.orderId)return NextResponse.json({error:"The test order is missing, expired or not authorized."},{status:400});
  const result=await captureTestOrder(c,session);
  const res=NextResponse.json(result,{headers:{"Cache-Control":"no-store"}});
  res.cookies.set(SESSION_COOKIE,"",{httpOnly:true,secure:c.secure,sameSite:"lax",maxAge:0,path:"/api/paypal/sandbox"});
  return res;
 }catch{return NextResponse.json({error:"Sandbox capture was not verified. Check the PayPal sandbox dashboard before retrying."},{status:502});}
}
