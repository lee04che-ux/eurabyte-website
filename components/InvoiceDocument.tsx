import {parseCSV} from "@/lib/workspace";
import type {Fields,Result} from "@/lib/workspace";
import PrintButton from "./PrintButton";
import s from "./InvoiceDocument.module.css";
import {minorUnitDigits} from "@/lib/money-format.mjs";
const currency=(n:unknown,c:string)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:c,minimumFractionDigits:minorUnitDigits(c),maximumFractionDigits:minorUnitDigits(c)}).format(Number(n));
export default function InvoiceDocument({data,result,status,sample,kind="invoice"}:{data:Fields;result:Result;status:string;sample:boolean;kind?:"invoice"|"quote"}){
 const fmt=(v:unknown)=>currency(v,data.currency||"INR");const quote=kind==="quote";
 return <section className={s.shell} data-print-document aria-label={quote?"Printable quotation":"Printable invoice"}>
 <div className={s.controls} data-no-print><div><h2>{quote?"Quotation preview":"Invoice preview"}</h2><p>Review the document before printing or saving as PDF.</p></div><PrintButton className={s.print}/></div>
 <div className={s.paper}><div className={s.header}><div>{data.logo&&/^data:image\/(?:jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(data.logo)&&<img src={data.logo} alt="Business logo" className={s.logo}/>}<span className={s.brand}>{data.seller||"Your business"}</span><p>{data.sellerAddress}</p>{data.taxId&&<p>Tax reference: {data.taxId}</p>}</div><div className={s.title}><h2>{quote?"QUOTATION":"INVOICE"}</h2><strong>{data.ref}</strong><span>{sample?"Sample document":status}</span></div></div>
 {sample&&<div className={s.sample}>SAMPLE · Not a tax invoice or payment request</div>}{status==="Void"&&<div className={s.sample}>VOID · Do not use for payment</div>}
 <div className={s.details}><div><span>{quote?"Prepared for":"Bill to"}</span><h3>{data.customer}</h3><p>{data.customerAddress}</p><p>{data.buyerTax} {data.supply}</p></div><dl><div><dt>{quote?"Quote date":"Invoice date"}</dt><dd>{data.date}</dd></div><div><dt>{quote?"Valid until":"Payment due"}</dt><dd>{quote?data.valid:data.due}</dd></div><div><dt>Currency</dt><dd>{data.currency||"INR"}</dd></div></dl></div>
 <div className={s.tableWrap}><table className={s.table}><thead><tr><th>Description</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>{result.detail.map((r,i)=><tr key={i}><td>{r[0]}</td><td>{r[1]}</td><td>{fmt(r[2])}</td><td>{fmt(r[3])}</td></tr>)}</tbody></table></div>
 <dl className={s.totals}><div><dt>Subtotal</dt><dd>{fmt(result.metrics.Subtotal)}</dd></div><div><dt>Discount {data.discountMode==="Fixed"?"":" ("+data.discount+"%)"}</dt><dd>−{fmt(result.metrics.Discount)}</dd></div>{parseCSV(data.charges||"",3).map(([label,value],i)=><div key={i}><dt>{label}</dt><dd>{fmt(value)}</dd></div>)}<div><dt>Tax method</dt><dd>{data.taxMode||"Exclusive"}</dd></div>{(result.taxBreakdown??[{label:data.taxName||"Tax",rate:Number(data.tax),amount:Number(result.metrics.Tax)}]).map(t=><div key={t.label}><dt>{t.label} ({t.rate}%)</dt><dd>{fmt(t.amount)}</dd></div>)}<div className={s.total}><dt>Total</dt><dd>{fmt(result.metrics.Total)}</dd></div></dl>
 {data.notes&&<div className={s.notes}><strong>Payment terms / notes</strong><p>{data.notes}</p></div>}<p className={s.disclaimer}>Prepared in EURABYTE. Verify local document and tax requirements before issuing. Tax rates are user-supplied.</p>
 </div></section>
}
