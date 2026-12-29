// The sales desk works Monday to Friday in India (UTC+05:30).
export function nextBusinessDay(now) {
 const offset=330*60000;
 const local=new Date(now+offset);
 do { local.setUTCDate(local.getUTCDate()+1); }
 while ([0,6].includes(local.getUTCDay()));
 return new Date(local.getTime()-offset).toISOString();
}

export async function recordEnquiry(token,record,id,request=fetch,now=Date.now(),owner=process.env.HUBSPOT_ENQUIRY_OWNER_ID){
 const api=async(path,body)=>{
 const r=await request("https://api.hubapi.com/crm/v3/objects/"+path,{
 method:body?"POST":"GET",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
 body:body?JSON.stringify(body):undefined,redirect:"error",signal:AbortSignal.timeout(4500)});
 if(!r.ok)throw Error((path==="tasks"?"TASK":"CONTACT")+"_"+r.status);
 const result=await r.json();
 if(!/^\d+$/.test(result?.id))throw Error("CRM_INVALID_RESPONSE");
 return result
 };
 const {email,name,company,country}=record;
 const assignment=value=>/^[1-9]\d*$/.test(String(value))?{hubspot_owner_id:String(value)}:{};
 let contact;
 try {contact=await api("contacts",{properties:{...assignment(owner),email,firstname:name,company:company||"",country,lifecyclestage:"lead"}})}
 catch(e){if(e.message!=="CONTACT_409")throw e;
 contact=await api("contacts/"+encodeURIComponent(email)+"?idProperty=email&properties=hubspot_owner_id")}
 const taskOwner=contact.properties?.hubspot_owner_id || owner;
 const task=await api("tasks",{properties:{...assignment(taskOwner),hs_timestamp:nextBusinessDay(now),hs_task_subject:"Follow up on EURABYTE website enquiry",hs_task_body:"Review enquiry "+id+" in the website enquiry register.",hs_task_status:"NOT_STARTED",hs_task_priority:"MEDIUM",hs_task_type:"TODO"},
 associations:[{to:{id:String(contact.id)},types:[{associationCategory:"HUBSPOT_DEFINED",associationTypeId:204}]}]});
 return String(task.id);
}
