export async function recordEnquiry(token,record,id,request=fetch,now=Date.now()){
 const api=async(path,body)=>{
 const r=await request("https://api.hubapi.com/crm/v3/objects/"+path,{
 method:body?"POST":"GET",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
 body:body?JSON.stringify(body):undefined,redirect:"error",signal:AbortSignal.timeout(4500)});
 if(!r.ok)throw Error((path==="tasks"?"TASK":"CONTACT")+"_"+r.status);
 const result=await r.json();
 if(!/^\d+$/.test(result?.id))throw Error("CRM_INVALID_RESPONSE");
 return String(result.id)
 };
 const {email,name,company,country}=record;
 let contact;
 try {contact=await api("contacts",{properties:{email,firstname:name,company:company||"",country,lifecyclestage:"lead"}})}
 catch(e){if(e.message!=="CONTACT_409")throw e;
 contact=await api("contacts/"+encodeURIComponent(email)+"?idProperty=email")}
 return api("tasks",{properties:{hs_timestamp:new Date(now+86400000).toISOString(),hs_task_subject:"Follow up on EURABYTE website enquiry",hs_task_body:"Review enquiry "+id+" in the website enquiry register.",hs_task_status:"NOT_STARTED",hs_task_priority:"MEDIUM",hs_task_type:"TODO"},
 associations:[{to:{id:contact},types:[{associationCategory:"HUBSPOT_DEFINED",associationTypeId:204}]}]});
}
