import {createVerify} from "node:crypto";
import {Buffer} from "node:buffer";
const hosts=new Set(["api.sandbox.paypal.com","api-m.sandbox.paypal.com"]);
const kinds=new Set(["PAYMENT.SALE.COMPLETED","BILLING.SUBSCRIPTION.ACTIVATED","BILLING.SUBSCRIPTION.CANCELLED","BILLING.SUBSCRIPTION.PAYMENT.FAILED","PAYMENT.SALE.REFUNDED"]);
function crc32(bytes:Uint8Array){let crc=0xffffffff;for(const b of bytes){crc^=b;for(let k=0;k<8;k++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}return (crc^0xffffffff)>>>0}
const reply=(status:number,body:object)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
Deno.serve(async req=>{
 if(req.method!=="POST")return reply(405,{error:"POST only"});
 const t=req.headers.get("paypal-transmission-time"),id=req.headers.get("paypal-transmission-id"),sig=req.headers.get("paypal-transmission-sig"),algo=req.headers.get("paypal-auth-algo"),cert=req.headers.get("paypal-cert-url");
 if(!t||!id||!sig||!cert||algo!=="SHA256withRSA"||id.length>160||t.length>60||sig.length>4096||!Number.isFinite(Date.parse(t))||Math.abs(Date.now()-Date.parse(t))>3*86400000)return reply(400,{error:"Invalid signature headers"});
 if(!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return reply(415,{error:"JSON required"});
 try{
 const url=new URL(cert);if(url.protocol!=="https:"||!hosts.has(url.hostname)||url.username||url.password||url.port||url.search||url.hash||!/^\/v1\/notifications\/certs\/CERT-[a-zA-Z0-9-]+$/.test(url.pathname))return reply(400,{error:"Unexpected certificate URL"});
 const reader=req.body?.getReader();if(!reader)return reply(400,{error:"Missing body"});const chunks=[];let size=0;while(true){const r=await reader.read();if(r.done)break;size+=r.value.length;if(size>262144){await reader.cancel();return reply(413,{error:"Body too large"})}chunks.push(r.value)}
 const bytes=Buffer.concat(chunks),event=JSON.parse(bytes.toString("utf8"));
 if(typeof event?.id!=="string"||event.id.length>150||!kinds.has(event.event_type))return reply(400,{error:"Unsupported QA event"});
 const res=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(5000)});if(!res.ok)return reply(503,{error:"Certificate unavailable"});const pem=await res.text();if(pem.length>32768||!pem.includes("BEGIN CERTIFICATE"))return reply(503,{error:"Certificate invalid"});
 const valid=(hookId:string)=>{const verify=createVerify("SHA256");verify.update(id+"|"+t+"|"+hookId+"|"+crc32(bytes));return verify.verify(pem,Buffer.from(sig,"base64"))};
 const simulatorOnly=valid("WEBHOOK_ID");if(!simulatorOnly&&!valid("0H946663CM823582W"))return reply(401,{error:"Invalid signature"});
 console.log("PAYPAL_SANDBOX_QA_VERIFIED "+JSON.stringify({eventType:event.event_type,eventId:event.id,simulatorOnly,fulfillment:false}));
 return reply(200,{verified:true,simulatorOnly,fulfillment:false});
 }catch{return reply(400,{error:"Could not verify test event"})}
});
