// Amounts use ISO 4217 minor units (JPY and KRW have zero decimal digits).
export function minorUnitDigits(currency){
 if(typeof currency!=="string"||! /^[A-Z]{3}$/.test(currency))throw Error("Invalid currency");
 return new Intl.NumberFormat("en-IE",{style:"currency",currency}).resolvedOptions().maximumFractionDigits??2;
}
export function formatMinorAmount(amount,currency){
 if(!Number.isSafeInteger(amount))throw Error("Invalid minor amount");
 return new Intl.NumberFormat("en-IE",{style:"currency",currency}).format(amount/10**minorUnitDigits(currency));
}
export function groupMonthlyAmounts(rows){
 const sums=new Map();
 for(const row of rows){if(!Number.isSafeInteger(row.amount_minor)||row.amount_minor<0||! /^[A-Z]{3}$/.test(row.currency))throw Error("Invalid monthly amount");sums.set(row.currency,(sums.get(row.currency)||0)+row.amount_minor)}
 return [...sums].sort(([a],[b])=>a.localeCompare(b)).map(([currency,amount])=>({currency,amount}));
}
