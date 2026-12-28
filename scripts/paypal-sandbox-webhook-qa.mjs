import {configuration} from "./paypal-preflight.mjs";
const url="https://xcbxtyouiyswewvxpvgn.supabase.co/functions/v1/paypal-sandbox-qa";
const events=["PAYMENT.SALE.COMPLETED","BILLING.SUBSCRIPTION.ACTIVATED","BILLING.SUBSCRIPTION.CANCELLED","BILLING.SUBSCRIPTION.PAYMENT.FAILED","PAYMENT.SALE.REFUNDED","PAYMENT.SALE.REVERSED","BILLING.SUBSCRIPTION.SUSPENDED","BILLING.SUBSCRIPTION.EXPIRED"];
async function run(){
 const env=process.env;if(env.VERCEL_ENV!=="preview"||env.VERCEL_GIT_COMMIT_REF!=="integration/paypal-billing-preflight"||env.PAYPAL_MODE!=="sandbox"||env.PAYPAL_SANDBOX_WEBHOOK_QA!=="true")throw Error("QA_DISABLED");
 const c=configuration(env);const oauth=await fetch(c.base+"/v1/oauth2/token",{method:"POST",headers:{Authorization:"Basic "+Buffer.from(c.client+":"+c.secret).toString("base64"),"Content-Type":"application/x-www-form-urlencoded"},body:"grant_type=client_credentials",redirect:"error",signal:AbortSignal.timeout(12000)});if(!oauth.ok)throw Error("OAUTH_HTTP_"+oauth.status);
 const token=(await oauth.json()).access_token;if(!token)throw Error("TOKEN_MISSING");
 async function api(path,body,method=body===undefined?"GET":"POST"){const r=await fetch(c.base+path,{method,headers:{Authorization:"Bearer "+token,Accept:"application/json",...(body===undefined?{}:{"Content-Type":"application/json"})},...(body===undefined?{}:{body:JSON.stringify(body)}),redirect:"error",signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error("HTTP_"+r.status+"_"+path.split("/").pop().replace(/[^a-z0-9-]/gi,""));return r.status===204?null:r.json()}
 // Do not create duplicates, do not modify other application hooks.
 const list=await api("/v1/notifications/webhooks");const matches=(list.webhooks||[]).filter(h=>h.url===url);
 if(matches.length>1)throw Error("DUPLICATE_WEBHOOK");
 const hook=matches[0]||await api("/v1/notifications/webhooks",{url,event_types:events.map(name=>({name}))});
 if(!/^[A-Z0-9]+$/.test(hook.id||""))throw Error("INVALID_WEBHOOK_ID");
 const existing=await api("/v1/notifications/webhooks/"+hook.id);
 if(existing.url!==url)throw Error("WEBHOOK_URL_MISMATCH");
 const names=[...new Set([...existing.event_types.map(t=>t.name),...events])];
 if(!events.every(e=>existing.event_types.some(t=>t.name===e)))await api("/v1/notifications/webhooks/"+hook.id,[{op:"replace",path:"/event_types",value:names.map(name=>({name}))}],"PATCH");
 const verified=await api("/v1/notifications/webhooks/"+hook.id);
 if(verified.url!==url||!events.every(e=>verified.event_types.some(t=>t.name===e)))throw Error("WEBHOOK_MISMATCH");
 console.log("PAYPAL_SANDBOX_WEBHOOK_REGISTERED "+JSON.stringify({sandbox:true,id:hook.id,eventCount:events.length,created:!matches.length}));
 if(env.PAYPAL_SANDBOX_SIMULATE_EVENTS==="true")for(const event_type of ["PAYMENT.SALE.COMPLETED","BILLING.SUBSCRIPTION.CANCELLED"]){const mock=await api("/v1/notifications/simulate-event",{url,event_type});console.log("PAYPAL_MOCK_EVENT_QUEUED "+JSON.stringify({eventType:event_type,id:mock.id,simulatorOnly:true}));}
}
try{await run()}catch(e){console.error("PAYPAL_WEBHOOK_QA_FAILED "+(/^[A-Za-z0-9_-]+$/.test(e?.message)?e.message:"UNEXPECTED"));process.exitCode=1}
