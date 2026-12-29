// Exact rational inputs, round half up at line and tax component boundaries.
const unit=1000000n, pct=100n*unit;
const decimal=value=>{
 const s=String(value).trim();
 if(!/^(?:\d{1,10}(?:\.\d{0,6})?|\.\d{1,6})$/.test(s))throw Error("Use nonnegative amounts with up to six decimal places.");
 const [a,b=""]=s.split(".");
 return BigInt(a||0)*unit+BigInt(b.padEnd(6,"0"))
};
const round=(n,d)=>(n+d/2n)/d;
export function calculate(x,items,taxes,fees){
 const digits=new Intl.NumberFormat("en",{style:"currency",currency:x.currency}).resolvedOptions().maximumFractionDigits;
 const scale=10n**BigInt(digits),money=n=>Number(n)/Number(scale);
 let gross=0n;
 const detail=items.map(([name,q,p])=>{
 const quantity=decimal(q),price=decimal(p);
 if(!quantity||!name.trim())throw Error("Enter a description and positive quantity.");
 const line=round(quantity*price*scale,unit*unit);
 gross+=line;return [name,Number(q),Number(p),money(line)]
 });
 if(!detail.length||gross>1000000000n*scale)throw Error("Check items and subtotal.");
 const fixed=x.discountMode==="Fixed",v=decimal(x.discount);
 if(!fixed&&v>pct)throw Error("Discount exceeds 100%.");
 const discount=fixed?round(v*scale,unit):round(gross*v,pct);
 if(discount>gross)throw Error("Discount exceeds subtotal.");
 let base=gross-discount,other=0n;
 const extras=fees.map(([name,value,treatment])=>{
 const taxable=treatment.trim().toLowerCase();
 if(!name.trim()||!["yes","no"].includes(taxable))throw Error("Name each charge and enter yes or no for taxable.");
 const fee=round(decimal(value)*scale,unit);
 if(taxable==="yes")base+=fee;else other+=fee;
 return [name,money(fee)]
 });
 if(base+other>1000000000n*scale)throw Error("Total exceeds supported amount.");
 const labels=new Set();
 const rates=taxes.map(([label,rate])=>{
 const key=label.trim().toLowerCase(),n=decimal(rate);
 if(!key||key.length>80||labels.has(key)||n>pct||labels.size>=11)throw Error("Use distinct tax names and rates up to 100%.");
 labels.add(key);return n
 });
 const inclusive=x.taxMode==="Inclusive",compound=x.taxMode==="Compound";
 const combined=rates.reduce((s,n)=>s+n,0n);
 if(["Exempt","Zero-rated","Reverse charge"].includes(x.taxMode)&&combined)throw Error("Enter zero seller tax for this treatment.");
 let tax=0n,cumulative=0n;
 const breakdown=rates.map((n,i)=>{
 cumulative+=n;
 const fee=inclusive?round(base*cumulative,pct+combined)-tax:round((base+(compound?tax:0n))*n,pct);
 tax+=fee;return {label:taxes[i][0],rate:Number(taxes[i][1]),amount:money(fee)}
 });
 const total=base+other+(inclusive?0n:tax);
 if(total>1000000000n*scale)throw Error("Total exceeds supported amount.");
 return {detail,breakdown,extras,metrics:{Currency:x.currency,Subtotal:money(gross),Discount:money(discount),Charges:money(base+other-gross+discount),Tax:money(tax),Total:money(total)}}
}