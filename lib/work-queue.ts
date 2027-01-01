import type {Row,Result} from "./workspace";

type Rule = [string,string,string,(r:Row,v:Result,day:string)=>boolean];
const eligible:Rule[3]=(_,v)=>!v.blocked;
const pending=(...states:string[]):Rule[3]=>r=>states.includes(r.status);
export const tasks:Record<string,Rule>={
 order:["Purchase orders","order","Awaiting approval",pending("Draft","Review")],
 quote:["Quotations","quote","Awaiting response",r=>r.status==="Sent manually"],
 pay:["Receivables","invoice","Overdue",(r,v)=>r.status==="Open"&&Number(v.metrics["Days overdue"])>0],
 procure:["Supplier comparisons","comparison","Awaiting selection",pending("Open","Review")],
 lead:["Sales pipeline","lead","Follow up today",(r,v,d)=>!v.blocked&&r.data.next<=d],
 follow:["Follow-ups","follow-up","Due now",(_,v)=>v.metrics["Due now"]==="Yes"],
 review:["Customer feedback","review","Ready to request",eligible],
 retain:["Customer retention","customer","Eligible for contact",eligible],
 connect:["WhatsApp drafts","message","Ready to review",eligible],
 chat:["Support desk","ticket or FAQ","Open tickets",r=>r.data.kind==="Ticket"&&r.status==="Open"],
 book:["Booking schedule","booking","Upcoming",(r,_,d)=>["Confirmed","Scheduled"].includes(r.status)&&r.data.date>=d],
 stock:["Inventory","stock item","Reorder needed",(_,v)=>Number(v.metrics["Suggested reorder"])>0],
 insight:["Business results","period","Awaiting review",pending("Draft")],
 team:["Team shifts","shift","Upcoming",(r,_,d)=>["Confirmed","Scheduled"].includes(r.status)&&r.data.date>=d],
 web:["Website checks","check","Open incidents",(r,v)=>r.status!=="Resolved"&&["Critical","Warning"].includes(String(v.metrics.Severity))],
 social:["Publishing schedule","post","Ready to publish",pending("Approved")],
 voice:["Callback queue","call","Urgent calls",r=>!["Resolved","Closed"].includes(r.status)&&r.data.urgency==="Urgent"],
 billing:["Invoices","invoice","Past due",(r,_,d)=>r.status==="Issued manually"&&r.data.due<d],
 expense:["Expenses","expense","Awaiting approval",pending("Submitted")],
 project:["Project tasks","task","Blocked or overdue",(r,v)=>r.status==="Blocked"||Number(v.metrics["Days overdue"])>0],
 asset:["Asset register","asset","Needs attention",(r,v)=>r.status!=="Retired"&&(r.status==="Under maintenance"||["Needs repair","Unusable"].includes(r.data.condition)||v.metrics.Warranty==="Expired"||parseInt(String(v.metrics.Warranty))<=30)],
 service:["Service jobs","job","Urgent or overdue",(r,v)=>!["Completed","Cancelled"].includes(r.status)&&(r.data.priority==="Urgent"||Number(v.metrics["Days overdue"])>0)],
 time:["Timesheets","time entry","Awaiting approval",pending("Submitted")]
};
export function workSummary(id:string,r:Row,v:Result){
 const m=v.metrics,c=r.data.currency;
 const amount=(key:string)=>m[key+" "+c]??m[key];
 const total=amount("Total");
 const label:Record<string,string>={
 order:v.blocked?"Check order lines":c+" "+amount("Order total"),
 quote:c+" "+total,billing:c+" "+total,pay:c+" "+amount("Balance")+" outstanding",
 procure:c+" "+amount("Lowest landed cost")+" lowest cost",
 lead:v.blocked?"Contact suppressed":"Priority "+m["Priority /100"]+"/100",
 follow:String(m["Due date"]),review:r.data.service,retain:m["Inactive days"]+" days inactive",connect:r.data.contact,
 chat:m["FAQ matches"]+" matching FAQs",book:r.data.resource,team:r.data.role,stock:m.Available+" available · reorder "+m["Suggested reorder"],
 insight:m["Margin %"]+" margin (%)",web:String(m.Severity),social:r.data.channel,voice:r.data.owner,
 expense:c+" "+m.Requested+" requested",project:m["Completion %"]+"% complete",asset:r.data.asset,service:r.data.assignee,time:m["Net minutes"]+" min"
 };
 return label[id]||r.status;
}
