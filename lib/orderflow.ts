export type OrderStatus = "Draft" | "Review" | "Approved" | "Fulfilled" | "Cancelled";
export type OrderLine = { sku:string; quantity:number; unitPrice:number; expectedPrice:number };
export type Order = { id:string; reference:string; customer:string; orderDate:string; deliveryDate:string; currency:"INR"|"EUR"|"USD"; notes:string; lines:OrderLine[]; status:OrderStatus; version:number };
export const statuses:OrderStatus[]=["Draft","Review","Approved","Fulfilled","Cancelled"];
export const transitions:Record<OrderStatus,OrderStatus[]>={Draft:["Review","Cancelled"],Review:["Draft","Approved","Cancelled"],Approved:["Fulfilled","Cancelled"],Fulfilled:[],Cancelled:[]};
export function validateOrder(o:Order) {
 const errors:string[]=[], issues:string[]=[]; const seen=new Set<string>();
 const date=(v:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
 if(!o.reference.trim()||o.reference.length>80)errors.push("Enter a purchase order reference (maximum 80 characters).");
 if(!o.customer.trim()||o.customer.length>160)errors.push("Enter a customer (maximum 160 characters).");
 if(!date(o.orderDate)||!date(o.deliveryDate)||o.deliveryDate<o.orderDate)errors.push("Delivery must be on or after the order date.");
 if(!["INR","EUR","USD"].includes(o.currency)||!statuses.includes(o.status)||o.notes.length>2000)errors.push("Check currency, status and notes.");
 if(o.lines.length<1||o.lines.length>100)errors.push("Add 1–100 order lines.");
 let total=0; o.lines.forEach((l,i)=>{
  const sku=l.sku.trim().toLowerCase(); const prefix="Line "+(i+1)+": ";
  if(!sku||l.sku.length>100)errors.push(prefix+"SKU is required (maximum 100 characters).");
  if(seen.has(sku))issues.push(prefix+"duplicate SKU."); seen.add(sku);
  if(!Number.isInteger(l.quantity)||l.quantity<1||l.quantity>1000000)errors.push(prefix+"quantity must be a whole number from 1 to 1,000,000.");
  const valid=(p:number)=>Number.isFinite(p)&&p>=0&&p<=1000000&&Math.abs(p*100-Math.round(p*100))<0.00001;
  if(!valid(l.unitPrice)||!valid(l.expectedPrice))errors.push(prefix+"enter valid non-negative prices (up to 2 decimal places).");
  if(Math.round(l.unitPrice*100)!==Math.round(l.expectedPrice*100))issues.push(prefix+"submitted price differs from expected price.");
  total+=l.quantity*Math.round(l.unitPrice*100);
 });
 if(["Approved","Fulfilled"].includes(o.status)&&issues.length)errors.push("Resolve all exceptions before approval.");
 return {errors,issues,total:total/100};
}
export function csvOrders(orders:Order[]) {
 const cell=(value:unknown)=>{let v=String(value??"");if(/^[\s]*[=+\-@\t\r]/.test(v))v="'"+v;return '"'+v.replaceAll('"','""')+'"'};
 const rows=[["PO","Customer","Order date","Delivery","Currency","Status","SKU","Quantity","Unit price","Expected price","Line total"],...orders.flatMap(o=>o.lines.map(l=>[o.reference,o.customer,o.orderDate,o.deliveryDate,o.currency,o.status,l.sku,l.quantity,l.unitPrice,l.expectedPrice,(l.quantity*Math.round(l.unitPrice*100)/100).toFixed(2)]))];return rows.map(r=>r.map(cell).join(",")).join("\r\n");
}
