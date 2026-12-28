import {parseCSV,type Fields,type Result} from "@/lib/workspace";
import {calculateDocument} from "@/lib/document-engine";
import PrintButton from "./PrintButton";
import s from "./InvoiceDocument.module.css";
export default function InvoiceDocument({data,result,status,sample,kind="invoice"}:{data:Fields;result:Result;status:string;sample:boolean;kind?:"invoice"|"quote"}){
 void result;
 const doc=calculateDocument(data,parseCSV(data.lines,3)),fmt=(n:number)=>new Intl.NumberFormat("en",{style:"currency",currency:doc.currency}).format(n);
 const name=kind==="quote"?"Quotation":"Invoice",accent=data.brandColor||"#1266b4";
 return <section className={s.shell} data-print-document aria-label={"Printable "+name.toLowerCase()}>
 <div className={s.controls} data-no-print><div><h2>{name} preview</h2><p>Review the branded document before printing or saving as PDF.</p></div><PrintButton className={s.print}/></div>
 <div className={s.paper}><div className={s.header}><div>{data.logo&&<img className={s.logo} src={data.logo} alt="Company logo"/>}<span className={s.brand}>{data.seller||"Your business"}</span><p>{data.sellerAddress}{data.country?"\n"+data.country:""}</p>{data.taxId&&<p>Tax reference: {data.taxId}</p>}</div><div className={s.title}><h2 style={{color:accent}}>{name.toUpperCase()}</h2><strong>{data.ref}</strong><span>{sample?"Sample document":status}</span></div></div>
 {sample&&<div className={s.sample}>SAMPLE · Not a tax invoice or payment request</div>}{status==="Void"&&<div className={s.sample}>VOID · Do not use for payment</div>}
 <div className={s.details}><div><span>{kind==="quote"?"Prepared for":"Bill to"}</span><h3>{data.customer}</h3><p>{data.customerAddress}{data.customerCountry?"\n"+data.customerCountry:""}</p>{data.customerTaxId&&<p>Tax reference: {data.customerTaxId}</p>}</div><dl><div><dt>{name} date</dt><dd>{data.date}</dd></div><div><dt>{kind==="quote"?"Valid until":"Payment due"}</dt><dd>{kind==="quote"?data.valid:data.due}</dd></div><div><dt>Currency</dt><dd>{doc.currency}</dd></div>{doc.fields.map(f=><div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl></div>
 <div className={s.tableWrap}><table className={s.table} style={doc.extras.length?{tableLayout:"auto"}:undefined}><thead><tr><th>Description</th>{doc.extras.map(c=><th key={c.label}>{c.label}</th>)}<th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>{doc.detail.map((r,i)=><tr key={i}><td>{r[0]}</td>{doc.extras.map(c=><td key={c.label}>{c.values[i]}</td>)}<td>{r[1]}</td><td>{fmt(Number(r[2]))}</td><td>{fmt(Number(r[3]))}</td></tr>)}</tbody></table></div>
 <dl className={s.totals}><div><dt>Subtotal {doc.inclusive?"(tax included)":""}</dt><dd>{fmt(doc.subtotal)}</dd></div><div><dt>Discount ({data.discount}%)</dt><dd>−{fmt(doc.discount)}</dd></div><div><dt>Net before tax</dt><dd>{fmt(doc.net)}</dd></div>{doc.taxes.map(t=><div key={t.label}><dt>{t.label} ({t.rate}%)</dt><dd>{fmt(t.amount)}</dd></div>)}<div className={s.total} style={{color:accent,borderColor:accent}}><dt>Total</dt><dd>{fmt(doc.total)}</dd></div></dl>
 {data.notes&&<div className={s.notes}><strong>Terms / notes</strong><p>{data.notes}</p></div>}<p className={s.disclaimer}>Tax rates and registration details are supplied by the issuing business. Verify applicable local requirements before issuing.</p>
 </div></section>
}
