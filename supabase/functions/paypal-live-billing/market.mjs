// Provider reference: https://developer.paypal.com/reference/country-codes
// and https://developer.paypal.com/reference/currency-codes (reviewed 2026-12-29).
// ISO country choices are not a promise of buyer account/payment-method eligibility.
export const BILLING_COUNTRIES=Object.freeze("AD AE AG AI AL AM AO AR AT AU AW AZ BA BB BE BF BG BH BI BJ BM BN BO BR BS BT BW BZ CA CD CG CH CI CK CL CM CN CO CR CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GI GL GM GN GP GR GT GW GY HK HN HR HU ID IE IL IN IS IT JM JO JP KE KG KH KI KM KN KR KW KY KZ LA LC LI LK LS LT LU LV MA MC MD ME MG MH MK ML MN MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PL PM PN PT PW PY QA RE RO RS RW SA SB SC SE SG SH SI SJ SK SL SM SN SO SR ST SV SZ TC TD TG TH TJ TM TN TO TT TV TW TZ UA UG US UY VA VC VE VG VN VU WF WS YE YT ZA ZM ZW".split(" "));
// Catalog intersection with generally supported PayPal REST currencies. Currencies
// limited to in-country merchant accounts (BRL/MYR) and unsupported INR are excluded.
export const PAYPAL_BILLING_CURRENCIES=Object.freeze("AUD CAD CHF CZK DKK EUR GBP HKD ILS JPY MXN NOK NZD PHP PLN SEK SGD THB USD".split(" "));
const countries=new Set(BILLING_COUNTRIES),currencies=new Set(PAYPAL_BILLING_CURRENCIES);
export const paypalMarketAllowed=country=>typeof country==="string"&&country!=="IN"&&countries.has(country);
export const paypalCurrencyAllowed=currency=>typeof currency==="string"&&currencies.has(currency);
export const paypalDigits=currency=>paypalCurrencyAllowed(currency)?(currency==="JPY"?0:2):null;
export function paypalAmountMinor(value,currency){
 const digits=paypalDigits(currency);
 if(digits===null||typeof value!=="string"||!/^\d{1,10}(?:\.\d{1,2})?$/.test(value))return null;
 if(digits===0&&!/^\d{1,10}$/.test(value))return null;
 const [whole,fraction=""]=value.split(".");
 const result=Number(whole)*10**digits+Number(fraction.padEnd(digits,"0"));
 return Number.isSafeInteger(result)?result:null;
}
export function paypalAmountValue(amountMinor,currency){
 const digits=paypalDigits(currency);
 if(digits===null||!Number.isSafeInteger(amountMinor)||amountMinor<=0)return null;
 return digits===0?String(amountMinor):Math.floor(amountMinor/100)+"."+String(amountMinor%100).padStart(2,"0");
}
const mapping={AU:"AUD",CA:"CAD",CH:"CHF",LI:"CHF",CZ:"CZK",DK:"DKK",FO:"DKK",GL:"DKK",GB:"GBP",HK:"HKD",IL:"ILS",JP:"JPY",MX:"MXN",NO:"NOK",SJ:"NOK",NZ:"NZD",PH:"PHP",PL:"PLN",SE:"SEK",SG:"SGD",TH:"THB",US:"USD"};
for(const c of "AD AT BE CY DE EE ES FI FR GF GP GR HR IE IT LT LU LV MC MQ MT NL PT RE SI SK SM VA YT".split(" "))mapping[c]="EUR";
export function preferredBillingCurrency(country,available){
 if(!paypalMarketAllowed(country)||!Array.isArray(available))return null;
 const options=available.filter(paypalCurrencyAllowed);const preferred=mapping[country]??"USD";
 return options.includes(preferred)?preferred:options.includes("USD")?"USD":options.includes("EUR")?"EUR":options.includes("GBP")?"GBP":options[0]??null;
}
