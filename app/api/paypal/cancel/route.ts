import {NextResponse} from "next/server";
import {customerSession,isSameOrigin} from "@/lib/subscription-server";
import {paypalConfig,paypalApi,validSubscription} from "@/lib/paypal-server";
export const dynamic="force-dynamic";
const reply=(data:object,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(req:Request){
 if(!isSameOrigin(req))return reply({error:"Invalid request origin."},403);
 const {client,user}=await customerSession();if(!user)return reply({error:"Sign in to continue."},401);
 let b;try{const raw=await req.text();if(raw.length>1000)throw Error();b=JSON.parse(raw)}catch{return reply({error:"Invalid request."},400)}
 if(b?.confirm!==true||typeof b.workspaceId!=="string"||!/^[-a-f0-9]{36}$/i.test(b.workspaceId))return reply({error:"Confirm cancellation."},400);
 try{const c=paypalConfig();if(c.mode!=="live")return reply({error:"Live subscriptions are unavailable."},503);
 const {data:w,error}=await client.from("product_workspaces").select("payment_ref,environment,payment_provider").eq("id",b.workspaceId).eq("user_id",user.id).eq("environment","live").single();if(error||w?.payment_provider!=="paypal"||!validSubscription(w.payment_ref))return reply({error:"Subscription not found."},404);
 const api=await paypalApi(c);const path="/v1/billing/subscriptions/"+encodeURIComponent(w.payment_ref);const sub=await api(path);
 if(sub.status!=="CANCELLED"&&sub.status!=="EXPIRED")await api(path+"/cancel",{reason:"Cancelled by authenticated customer"});
 return reply({ok:true,message:"Cancellation requested. The verified PayPal event updates workspace access."});
 }catch{return reply({error:"Could not confirm cancellation. Review the subscription in PayPal or contact support."},503)}
}
