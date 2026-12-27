import type {Fields,Result} from "@/lib/workspace";
import PrintButton from "./PrintButton";
import s from "./InvoiceDocument.module.css";
const currency=(n:unknown,c:string)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:c}).format(Number(n));
export default function InvoiceDocument({data,result,status,sample}:{data:Fields;result:Result;status:string;sample:boolean}){
 const fmt=(v:unknown)=>currency(v,data.currency);
 return <section className={s.shell} data-print-document aria-label="Printable invoice">
 <div className={s.controls} data-no-print><div><h2>Invoice preview</h2><p>Review the document before printing or saving as PDF.</p></div><PrintButton className={s.print}/></div>
 <div className={s.paper}><div className={s.header}><div><span className={s.brand}>{data.seller}</span><p>{data.sellerAddress}</p>{data.taxId&&<p>Tax reference: {data.taxId}</p>}</div><div className={s.title}><h2>INVOICE</h2><strong>{data.ref}</strong><span>{sample?"Sample document":status}</span></div></div>
 {sample&&<div className={s.sample}>SAMPLE · Not a tax invoice or payment request</div>}{status==="Void"&&<div className={s.sample}>VOID · Do not use for payment</div>}
 <div className={s.details}><div><span>Bill to</span><h3>{data.customer}</h3><p>{data.customerAddress}</p></div><dl><div><dt>Invoice date</dt><dd>{data.date}</dd></div><div><dt>Payment due</dt><dd>{data.due}</dd></div><div><dt>Currency</dt><dd>{data.currency}</dd></div></dl></div>
 <div className={s.tableWrap}><table className={s.table}><thead><tr><th>Description</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>{result.detail.map((r,i)=><tr key={i}><td>{r[0]}</td><td>{r[1]}</td><td>{fmt(r[2])}</td><td>{fmt(r[3])}</td></tr>)}</tbody></table></div>
 <dl className={s.totals}><div><dt>Subtotal</dt><dd>{fmt(result.metrics.Subtotal)}</dd></div><div><dt>Discount ({data.discount}%)</dt><dd>−{fmt(result.metrics.Discount)}</dd></div><div><dt>Tax ({data.tax}%)</dt><dd>{fmt(result.metrics.Tax)}</dd></div><div className={s.total}><dt>Total</dt><dd>{fmt(result.metrics.Total)}</dd></div></dl>
 {data.notes&&<div className={s.notes}><strong>Payment terms / notes</strong><p>{data.notes}</p></div>}<p className={s.disclaimer}>Prepared in EURABYTE BillingFlow. Verify local invoice and tax requirements before issuing.</p>
 </div></section>
}
