export type DocumentField={label:string;value:string};
export type TaxLine={label:string;rate:number;amount:number};
export const documentCurrencies=["INR","USD","EUR","GBP","CAD","AUD","NZD","CHF","AED","SAR","SGD","HKD","JPY","KRW","BRL","MXN","ZAR","IDR","MYR","PHP","THB","PLN","SEK","NOK","DKK","CZK","ILS","TRY","CNY","HUF","TWD","KWD","BHD","OMR"] as const;
export function currencyDigits(currency:string){if(!documentCurrencies.includes(currency as typeof documentCurrencies[number]))throw Error("Choose a supported document currency.");return new Intl.NumberFormat("en",{style:"currency",currency}).resolvedOptions().maximumFractionDigits??2}
const safeNumber=(v:unknown,max=1e9)=>{if((typeof v!=="string"&&typeof v!=="number")||String(v).trim()===""||!Number.isFinite(Number(v))||Number(v)<0||Number(v)>max)throw Error("Enter a valid non-negative amount or rate.");return Number(v)};
export function readPairs(raw:string|undefined,max=15):DocumentField[]{
 if(!raw)return [];
 let v:unknown;try{v=JSON.parse(raw)}catch{throw Error("Invalid custom fields.")}
 if(!Array.isArray(v)||v.length>max)throw Error("Too many custom fields.");
 const seen=new Set<string>();return v.map(x=>{if(!x||typeof x.label!=="string"||typeof x.value!=="string"||!x.label.trim()||x.label.length>50||x.value.length>250)throw Error("Each extra field needs a label and value.");const label=x.label.trim();if(seen.has(label.toLowerCase()))throw Error("Duplicate custom field label.");seen.add(label.toLowerCase());return {label,value:x.value.trim()}})
}
export type ExtraColumn={label:string;values:string[]};
export function readColumns(raw:string|undefined,rowCount:number):ExtraColumn[]{
 if(!raw)return [];
 let v:unknown;try{v=JSON.parse(raw)}catch{throw Error("Invalid extra columns.")}
 if(!Array.isArray(v)||v.length>5)throw Error("Maximum five extra document columns.");
 const seen=new Set(["description","item","qty","quantity","unit price","amount"]);return v.map(x=>{if(!x||typeof x.label!=="string"||!x.label.trim()||x.label.length>35||!Array.isArray(x.values)||x.values.length!==rowCount||x.values.some((v:unknown)=>typeof v!=="string"||v.length>150))throw Error("Check custom column labels and cells.");const label=x.label.trim();if(seen.has(label.toLowerCase()))throw Error("Duplicate column label.");seen.add(label.toLowerCase());return {label,values:x.values.map((v:string)=>v.trim())}})
}
export function calculateDocument(data:Record<string,string>,lines:string[][]){
 const currency=data.currency||"INR",digits=currencyDigits(currency),factor=10**digits;
 const minor=(v:number)=>{if(!Number.isFinite(v)||v<0||v>1e9)throw Error("Document amount exceeds the supported limit.");return Math.round((v+Number.EPSILON)*factor)};
 const discount=safeNumber(data.discount,100),rawRates=readPairs(data.taxRates,8);
 const rates=rawRates.length?rawRates.map(r=>({label:r.label,rate:safeNumber(r.value,100)})):[{label:data.taxLabel?.trim()||"Tax",rate:safeNumber(data.tax||"0",100)}];
 const totalRate=rates.reduce((a,b)=>a+b.rate,0);if(totalRate>100)throw Error("Combined tax rate must not exceed 100%.");const inclusive=data.taxMode==="Included in prices";
 if(data.logo&&!/^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(data.logo))throw Error("Upload a PNG or JPEG logo.");
 if(data.logo&&data.logo.length>19000)throw Error("Logo is too large.");
 if(data.brandColor&&!/^#[0-9a-fA-F]{6}$/.test(data.brandColor))throw Error("Choose a valid brand colour.");
 const fields=readPairs(data.customFields);const extras=readColumns(data.extraColumns,lines.length);
 const detail=lines.map(([label,q,p])=>{const qty=safeNumber(q);if(qty<=0)throw Error("Quantity must be positive.");const price=safeNumber(p);return [label,qty,price,minor(qty*price)/factor]});
 if(!detail.length)throw Error("Add at least one item.");
 const subtotalMinor=detail.reduce((s,r)=>s+minor(Number(r[3])),0);if(subtotalMinor>1e9*factor)throw Error("Document amount exceeds the supported limit.");
 const discountMinor=Math.round(subtotalMinor*discount/100),after=subtotalMinor-discountMinor;
 const net=inclusive?Math.round(after/(1+totalRate/100)):after;
 const taxTotal=inclusive?after-net:Math.round(net*totalRate/100);
 // Largest-remainder allocation keeps component rounded amounts equal to total tax.
 const allocations=rates.map((r,i)=>{const exact=totalRate?taxTotal*r.rate/totalRate:0;return {...r,i,whole:Math.floor(exact),fraction:exact-Math.floor(exact)}});
 const remaining=taxTotal-allocations.reduce((s,r)=>s+r.whole,0);for(const a of [...allocations].sort((a,b)=>b.fraction-a.fraction||a.i-b.i).slice(0,remaining))a.whole++;
 return {currency,subtotal:subtotalMinor/factor,discount:discountMinor/factor,net:net/factor,tax:taxTotal/factor,total:(net+taxTotal)/factor,taxes:allocations.map(a=>({label:a.label,rate:a.rate,amount:a.whole/factor})),detail,fields,extras,inclusive};
}
