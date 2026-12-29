import {NextResponse} from "next/server";
import {liveWebhookEnabled,liveToken,liveProvider,liveWriter,readBoundedJson,readSignatureHeaders,liveEventValid,processLiveEvent} from "@/lib/paypal-live-server.mjs";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(req:Request){
 if(!liveWebhookEnabled())return reply({error:"Live webhook disabled"},404);
 const headers=readSignatureHeaders(req.headers);
 if(!headers||!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return reply({error:"Invalid signature headers"},400);
 let event;try{event=await readBoundedJson(req);if(!liveEventValid(event))return reply({error:"Invalid event"},400)}catch{return reply({error:"Invalid body"},400)}
 try{
  const token=await liveToken();
  const output=await processLiveEvent({event,headers,webhookId:process.env.PAYPAL_LIVE_WEBHOOK_ID!,provider:(path:string,body?:object)=>liveProvider(token,path,body),writer:(data:object)=>liveWriter(data)});
  return reply(output.body,output.status);
 }catch{console.error("PAYPAL_LIVE_WEBHOOK_RECONCILIATION_REQUIRED");return reply({error:"Reconciliation unavailable; retry delivery"},503)}
}
