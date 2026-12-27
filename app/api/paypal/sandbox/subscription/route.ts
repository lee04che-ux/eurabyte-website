import {NextRequest,NextResponse} from "next/server";
import {config,sameOrigin,validAccess,createSandboxSubscription,verifySandboxSubscription,sealSubscription,unsealSubscription,SUBSCRIPTION_COOKIE} from "@/lib/paypal-sandbox";
export const runtime="nodejs";
export async function POST(req:NextRequest){
 const c=config();if(!c||process.env.PAYPAL_SANDBOX_SUBSCRIPTIONS_ENABLED!=="true")return NextResponse.json({error:"Sandbox subscriptions are not configured."},{status:503});
 if(!sameOrigin(req,c))return NextResponse.json({error:"Invalid origin."},{status:403});
 try{
 const raw=await req.text();if(raw.length>2000)return NextResponse.json({error:"Invalid request."},{status:400});
 const b=JSON.parse(raw);if(b.action==="verify"){const s=unsealSubscription(req.cookies.get(SUBSCRIPTION_COOKIE)?.value,c);if(!s)return NextResponse.json({error:"Missing or expired test session."},{status:400});return NextResponse.json(await verifySandboxSubscription(c,s),{headers:{"Cache-Control":"no-store"}})}
 if(b.action!=="create"||!["starter","growth","pro"].includes(b.plan)||!validAccess(b.accessCode,c.accessCode))return NextResponse.json({error:"Test access not authorized."},{status:403});
 const {approvalUrl,session}=await createSandboxSubscription(c,b.plan);
 const res=NextResponse.json({approvalUrl,test:true},{headers:{"Cache-Control":"no-store"}});
 res.cookies.set(SUBSCRIPTION_COOKIE,sealSubscription(session,c),{httpOnly:true,secure:c.secure,sameSite:"lax",maxAge:1800,path:"/api/paypal/sandbox/subscription"});return res;
 }catch{return NextResponse.json({error:"Sandbox subscription request failed. Check test plan configuration."},{status:502})}
}
