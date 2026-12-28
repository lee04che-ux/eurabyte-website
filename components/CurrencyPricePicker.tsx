"use client";
import {useState} from "react";
import {formatAmount} from "@/lib/subscriptions";
import s from "./Subscription.module.css";
export type CatalogPrice={currency:string;amount_minor:number};
export default function CurrencyPricePicker({prices,active}:{prices:CatalogPrice[];active?:CatalogPrice}){
 const [chosen,setChosen]=useState(active?.currency??(prices.some(p=>p.currency==="EUR")?"EUR":prices[0]?.currency??""));
 const row=active??prices.find(p=>p.currency===chosen);
 if(!row)return <p className={s.muted}>Regional pricing is temporarily unavailable. Please contact support before subscribing.</p>;
 return <div className={s.pricePicker}>
 {!active&&<label htmlFor="pricing-currency">Display currency<select id="pricing-currency" value={chosen} onChange={e=>setChosen(e.target.value)}>{prices.map(p=><option key={p.currency} value={p.currency}>{p.currency}</option>)}</select></label>}
 <div className={s.price}>{formatAmount(row.amount_minor,row.currency)} <small>{row.currency} / month</small></div>
 <p className={s.muted}>{active?"Current subscription amount.":"Regional catalogue price · live checkout not enabled. PayPal sandbox testing uses its own fixed EUR plan."}</p>
 </div>
}