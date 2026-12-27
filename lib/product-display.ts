/** Presentation-only formatting for demo results. Currency units are not converted. */
export function displayMetric(label:string,value:string|number){
 const numeric=typeof value==="number"?value:/^-?\d+(\.\d+)?$/.test(value)?Number(value):null;
 if(numeric===null||!Number.isFinite(numeric))return String(value);
 if(label.includes("₹"))return new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",minimumFractionDigits:2,maximumFractionDigits:2}).format(numeric);
 if(label.includes("%"))return new Intl.NumberFormat("en-US",{maximumFractionDigits:2}).format(numeric)+"%";
 return new Intl.NumberFormat("en-US",{maximumFractionDigits:2}).format(numeric);
}
export function displayLabel(label:string){return label.replace(/\s*₹\s*$/,"").replace(/\s*%\s*$/,"");}
