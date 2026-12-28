import Link from "next/link";
import {redirect,notFound} from "next/navigation";
import AccountShell from "@/components/AccountShell";
import PrintButton from "@/components/PrintButton";
import {customerSession,workspacesFor} from "@/lib/subscription-server";
import {billingReceipt} from "@/lib/billing-server";
import {getProduct} from "@/lib/products";
import {formatAmount,formatDate} from "@/lib/subscriptions";
import {ArrowLeft} from "lucide-react";
import s from "../../../customer.module.css";
export const dynamic="force-dynamic";
export const metadata={title:"Payment receipt",robots:{index:false,follow:false}};
export default async function Receipt({params}:{params:Promise<{id:string}>}){
 const {id}=await params;if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id))notFound();
 const {client,user}=await customerSession();if(!user)redirect("/login?next="+encodeURIComponent("/dashboard/billing/receipt/"+id));
 const all=await workspacesFor(client,user.id);const p=await billingReceipt(client,all,id);if(!p)notFound();
 const w=all.find(w=>w.id===p.workspace_id);if(!w)notFound();const product=getProduct(w.product_slug);const name=typeof user.user_metadata?.full_name==="string"&&user.user_metadata.full_name.trim()?user.user_metadata.full_name:user.email?.split("@")[0]||"Customer";
 const paypalSandbox=w.environment==="paypal_sandbox";const test=w.environment!=="live";
 return <AccountShell current="billing" name={name} email={user.email??""}>
  <header className={s.pageHead} data-no-print><div><Link className={s.textLink} href="/dashboard/billing"><ArrowLeft size={15}/> Back to billing</Link><h1 style={{marginTop:12}}>Payment receipt</h1><p>{test?"View your test payment record.":"View your payment record."}</p></div><PrintButton className={s.primary}/></header>
  <article className={s.panel+" "+s.receipt} data-print-document><div className={s.receiptHead}><div><strong>EURABYTE</strong><span>Software subscription</span></div><div><h2>{test?"Test payment receipt":"Payment receipt"}</h2><span>{formatDate(p.created_at)}</span></div></div>
  {test&&<div className={s.info}><span className={s.infoDot}/><div><strong>{paypalSandbox?"PAYPAL SANDBOX · No actual charge":"SIMULATED · No actual charge"}</strong><p>This is a test payment record, not a tax invoice.</p></div></div>}
  <dl className={s.cardDetails}><div><dt>Payment reference</dt><dd>{p.payment_ref}</dd></div><div><dt>Account</dt><dd>{user.email}</dd></div><div><dt>Business</dt><dd>{w.business_name}</dd></div><div><dt>Product</dt><dd>{product?.name??w.product_slug}</dd></div><div><dt>Payment date</dt><dd>{formatDate(p.created_at)}</dd></div><div><dt>Provider</dt><dd>{paypalSandbox?"PayPal sandbox":test?"Payment simulator":"PayPal"}</dd></div><div><dt>{test?"Test amount":"Paid amount"}</dt><dd>{formatAmount(p.amount_minor,p.currency)}</dd></div></dl>
  <div className={s.receiptTotal}><span>Actual amount charged</span><strong>{formatAmount(test?0:p.amount_minor,p.currency)}</strong></div><p className={s.helpNote}>This receipt records subscription payment status. Contact EURABYTE support for questions.</p></article>
 </AccountShell>;
}
