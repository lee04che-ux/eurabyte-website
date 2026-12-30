// Amounts use ISO 4217 minor units (JPY and KRW have zero decimal digits).
export function minorUnitDigits(currency){
 if(typeof currency!=="string"||! /^[A-Z]{3}$/.test(currency))throw Error("Invalid currency");
 // IDR precision varies by ICU release. The catalogue stores rupiah in hundredths.
 if(currency==="IDR")return 2;
 return new Intl.NumberFormat("en-IE",{style:"currency",currency}).resolvedOptions().maximumFractionDigits??2;
}
export function formatMinorAmount(amount,currency){
 if(!Number.isSafeInteger(amount))throw Error("Invalid minor amount");
 const digits=minorUnitDigits(currency);
 return new Intl.NumberFormat("en-IE",{style:"currency",currency,minimumFractionDigits:digits,maximumFractionDigits:digits}).format(amount/10**digits);
}
export function groupMonthlyAmounts(rows){
 const sums=new Map();
 for(const row of rows){if(!Number.isSafeInteger(row.amount_minor)||row.amount_minor<0||! /^[A-Z]{3}$/.test(row.currency))throw Error("Invalid monthly amount");sums.set(row.currency,(sums.get(row.currency)||0)+row.amount_minor)}
 return [...sums].sort(([a],[b])=>a.localeCompare(b)).map(([currency,amount])=>({currency,amount}));
}
