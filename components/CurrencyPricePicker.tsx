"use client";
import {useEffect,useState} from "react";
import {formatAmount} from "@/lib/subscriptions";
import s from "./Subscription.module.css";
export type CatalogPrice={currency:string;amount_minor:number;annual?:number;tier?:string};
export default function CurrencyPricePicker({prices,active}:{prices:CatalogPrice[];active?:CatalogPrice & {yearly?:boolean}}){
 const [chosen,setChosen]=useState(active?.currency??(prices.some(p=>p.currency==="INR")?"INR":prices[0]?.currency??""));
 useEffect(()=>{try{const c=sessionStorage.getItem("eb-display-currency");if(!active&&c&&prices.some(p=>p.currency===c))setChosen(c)}catch{}},[prices,active]);
 const row=active??prices.find(p=>p.currency===chosen);
 if(!row)return <p className={s.muted}>Regional pricing is temporarily unavailable. Please contact support before subscribing.</p>;
 return <div className={s.pricePicker}>
 {!active&&<label htmlFor="pricing-currency">Display currency<select id="pricing-currency" value={chosen} onChange={e=>{setChosen(e.target.value);try{sessionStorage.setItem("eb-display-currency",e.target.value)}catch{}}}>{prices.map(p=><option key={p.currency} value={p.currency}>{p.currency}</option>)}</select></label>}
 {!active&&row.tier&&<strong>{row.tier} · One product</strong>}<div className={s.price}>{formatAmount(row.amount_minor,row.currency)} <small>{row.currency} / {active?.yearly?"year":"month"}</small></div>
 <p className={s.muted}>{active?"Current subscription amount.":"Reference price per product. Request access on the pricing page."}</p>
 {!active&&<strong>{formatAmount(row.annual??Math.round(row.amount_minor*48/5),row.currency)} annually · 20% off by request</strong>}{!active&&<p className={s.muted}>{row.currency==="INR"?"PayPal does not support domestic Indian payments or INR collection. Domestic checkout is not available yet.":["AUD","CAD","CHF","CZK","DKK","EUR","GBP","HKD","ILS","JPY","MXN","NOK","NZD","PHP","PLN","SEK","SGD","THB","USD"].includes(row.currency)?"International billing in this currency is subject to verified merchant support and plan activation.":"This currency is for price display only; a supported billing currency must be confirmed before payment."}</p>}
 </div>
}