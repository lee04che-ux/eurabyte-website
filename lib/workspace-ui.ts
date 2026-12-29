import {example,validate,type Module,type Row,type Fields} from "./workspace";
export const quickFields:Record<string,string[]>={order:["lines"],quote:["discount","tax"],pay:["invoice"],procure:["qty"],lead:["fit","urgency","permission"],follow:["delay","permission"],review:["completed","permission"],retain:["cutoff","permission"],connect:["permission"],chat:["kind","subject"],book:["start","duration"],stock:["reserved","threshold"],insight:["sales","cost"],team:["start","end"],web:["code","ms"],social:["channel","time"],voice:["urgency"],billing:["lines","discount","tax"],expense:["amount","claim"],project:["completion","planned","logged"],asset:["condition","warranty"],service:["priority","estimate","actual"],time:["start","end","break","rate"]};
export const lineSchemas:Record<string,{key:string;columns:string[];types:string[]}>={order:{key:"lines",columns:["Item reference","Quantity","Unit price","Expected price"],types:["text","number","number","number"]},quote:{key:"lines",columns:["Item","Quantity","Unit price"],types:["text","number","number"]},pay:{key:"payments",columns:["Receipt date","Amount","Reference"],types:["date","number","text"]},procure:{key:"offers",columns:["Supplier","Unit price","Freight","Delivery days"],types:["text","number","number","number"]},billing:{key:"lines",columns:["Description","Quantity","Unit price"],types:["text","number","number"]},stock:{key:"moves",columns:["Movement date","Quantity (+/−)","Reference"],types:["date","number","text"]}};
export function lineSchemaFor(moduleId:string,key:string){if(key==="charges")return {key,columns:["Charge","Amount","Taxable? yes/no"],types:["text","number","text"]};if((moduleId==="billing"||moduleId==="quote")&&key==="additionalTaxes")return {key,columns:["Tax label","Rate (%)"],types:["text","number"]};const schema=lineSchemas[moduleId];return schema?.key===key?schema:undefined}
export const detailColumns:Record<string,string[]>={order:["Item","Quantity","Unit price","Expected price","Amount"],quote:["Item","Quantity","Unit price","Amount"],pay:["Date","Amount","Reference"],procure:["Supplier","Unit price","Freight","Days","Landed cost"],stock:["Date","Quantity","Reference"],billing:["Description","Quantity","Unit price","Amount"]};
export function serializeLines(lines:string[][]){return lines.map(r=>r.map(v=>/[",\r\n]/.test(v)?'"'+v.replaceAll('"','""')+'"':v).join(",")).join("\n")}
export function sampleRows(m:Module):Row[]{
 const now=new Date().toISOString();const output:Row[]=[];
 for(let i=0;i<3;i++){
  const data:Fields=example(m);let status=m.statuses[Math.min(i,m.statuses.length-1)];
  if(["order","quote","pay","procure","stock","billing","expense","project","asset","service","time"].includes(m.id))data[m.summary]=data[m.summary].replace(/\d+$/,String(1001+i));
  else if(m.id==="web")data.site="https://example"+(i+1)+".test";
  else if(m.id==="social")data.title=["Product announcement","Customer story","Weekly update"][i];
  else if(m.id==="insight")data.period=["Current period","Previous period","Earlier period"][i];
  else data[m.summary]=[data[m.summary],data[m.summary]+" B",data[m.summary]+" C"][i];
  if(m.id==="order")status=i===0?"Draft":"Review";
  if(m.id==="pay")status=i===0?"Open":"Disputed";
  if(m.id==="book")data.start=["10:00","11:00","13:00"][i];
  if(m.id==="team"){data.start=["08:00","11:00","14:00"][i];data.end=["10:00","13:00","16:00"][i]}
  if(m.id==="chat"){data.kind=i===0?"FAQ":"Ticket";status=i===0?"Approved":"Open";data.subject=i===0?"How long does delivery take?":i===1?"Delivery timing question":"Account access question";}
  if(m.id==="social")status=i===0?"Draft":"Approved";
  if(m.id==="quote")data.discount=String(i*5);
  if(m.id==="web")data.code=["200","404","503"][i];
  if(m.id==="stock")data.reserved=String(10+i*20);
  if(m.id==="lead")data.fit=["High","Medium","Low"][i];
  if(m.id==="voice")data.urgency=m.fields.find(f=>f.key==="urgency")!.options[i%m.fields.find(f=>f.key==="urgency")!.options.length];
  if(m.id==="billing"){status=["Draft","Issued manually","Paid manually"][i];if(i>0)data.discount=String(i*5)}
  if(m.id==="expense"){status=["Draft","Submitted","Approved"][i];data.receipt="RCPT-00"+(i+1)}
  if(m.id==="project"){status=["In progress","Blocked","Completed"][i];data.completion=String([60,35,100][i]);data.logged=String([8,4,12][i])}
  if(m.id==="asset")status=["Active","Under maintenance","Retired"][i];
  if(m.id==="service"){status=["Open","In progress","Completed"][i];if(i===2)data.completed=data.requested;}
  if(m.id==="time"){data.start=["09:00","13:00","17:00"][i];data.end=["12:30","16:00","19:30"][i];status=["Draft","Submitted","Approved"][i];}
  const id=globalThis.crypto.randomUUID();
  try{const checked=validate(m,data,status,output,id);output.push({id,data:checked.data,status,createdAt:now,updatedAt:now})}catch{}
 }
 return output
}

export function workspaceKpi(m:Module,rows:Row[]){
 const rs=rows.map(r=>{try{return validate(m,r.data,r.status,rows,r.id).result}catch{return null}}).filter(r=>r!==null);
 const sum=(key:string)=>rs.reduce((n,r)=>n+(typeof r.metrics[key]==="number"?Number(r.metrics[key]):0),0);
 const currencies=[...new Set(rs.map(r=>r!.metrics.Currency).filter(x=>typeof x==="string"))];
 const monetary=(key:string,label:string)=>currencies.length===1?{label:label+" "+currencies[0],value:sum(key+" "+currencies[0]),note:"All recorded amounts in "+currencies[0]}:{label:"Records",value:rows.length,note:"Amounts in different currencies are not combined"};
 const count=(predicate:(r:NonNullable<typeof rs[number]>)=>boolean)=>rs.filter(predicate).length;
 switch(m.id){
 case "order":return monetary("Order total","Order value");
 case "quote":return monetary("Total","Quotation value");
 case "pay":return monetary("Balance","Outstanding");
 case "procure":return monetary("Lowest landed cost","Lowest costs");
 case "lead":return {label:"High-priority leads",value:count(r=>Number(r.metrics["Priority /100"])>=75),note:"Priority score ≥ 75"};
 case "follow":return {label:"Due today or earlier",value:count(r=>r.metrics["Due now"]==="Yes"),note:"Eligible follow-ups"};
 case "review":case "retain":case "connect":return {label:"Eligible contacts",value:count(r=>!r.blocked),note:"Permission and workflow checks"};
 case "chat":return {label:"Approved FAQs",value:rows.filter(r=>r.status==="Approved"&&r.data.kind==="FAQ").length,note:"Available knowledge entries"};
 case "book":case "team":return {label:"Recorded minutes",value:sum("Minutes"),note:"All recorded time slots"};
 case "stock":return {label:"Available units",value:sum("Available"),note:"Across recorded items"};
 case "insight":return monetary("Sales","Sales");
 case "web":return {label:"Critical observations",value:count(r=>r.metrics.Severity==="Critical"),note:"Observed HTTP status"};
 case "social":return {label:"Approved posts",value:rows.filter(r=>r.status==="Approved").length,note:"Ready for manual publishing"};
 case "voice":return {label:"Urgent callbacks",value:rows.filter(r=>r.data.urgency==="Urgent"&&!["Closed","Resolved"].includes(r.status)).length,note:"Unresolved urgent calls"};
 case "billing":return {label:"Invoices",value:rows.filter(r=>r.status!=="Void").length,note:"Non-void invoices across currencies"};
 case "expense":return {label:"Expense claims",value:rows.length,note:"Recorded claims across currencies"};
 case "project":return {label:"Completed tasks",value:rows.filter(r=>r.status==="Completed").length,note:"Completed project tasks"};
 case "asset":return {label:"Active assets",value:rows.filter(r=>r.status==="Active").length,note:"Assets currently active"};
 case "service":return {label:"Open jobs",value:rows.filter(r=>["Open","In progress"].includes(r.status)).length,note:"Open or in-progress work orders"};
 case "time":return {label:"Logged minutes",value:sum("Net minutes"),note:"Across recorded time entries"};
 default:return {label:"Active stages",value:new Set(rows.map(r=>r.status)).size,note:"In use"};
 }
}
