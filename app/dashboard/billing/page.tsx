import Link from "next/link";
import AccountShell from "@/components/AccountShell";
import {requireAccount} from "@/lib/account-server";
import {workspacesFor,sandboxEnabled} from "@/lib/subscription-server";
import {billingHistory,BILLING_PAGE_SIZE,type BillingPayment} from "@/lib/billing-server";
import {workspaceActive,formatAmount,formatDate,type Workspace,managePath} from "@/lib/subscriptions";
import {getProduct} from "@/lib/products";
import {ArrowRight,ArrowUpRight,ReceiptText,Wallet,CalendarDays,AlertCircle} from "lucide-react";
import s from "../customer.module.css";
export const dynamic="force-dynamic";
export const metadata={title:"Billing",robots:{index:false,follow:false}};
export default async function Billing({searchParams}:{searchParams:Promise<{page?:string|string[]}>}){
 const {client,user,name,email}=await requireAccount("/dashboard/billing");
 const query=await searchParams;const parsed=Number(typeof query.page==="string"?query.page:"1");const page=Number.isSafeInteger(parsed)&&parsed>=1&&parsed<=10000?parsed:1;
 let workspaces:Workspace[]=[];let payments:BillingPayment[]=[];let count=0;let failed=false;
 try{workspaces=await workspacesFor(client,user.id);const h=await billingHistory(client,workspaces,page);payments=h.payments;count=h.count}catch{failed=true}
 const active=workspaces.filter(workspaceActive);const monthly=active.reduce((sum,w)=>sum+w.amount_minor,0);
 const sandbox=sandboxEnabled();const exp=active.map(w=>w.period_end).sort()[0];
 const byId=new Map(workspaces.map(w=>[w.id,w]));
 const numPages=Math.max(1,Math.ceil(count/BILLING_PAGE_SIZE));
 return <AccountShell current="billing" name={name} email={email}>
  <header className={s.pageHead}><div><span className={s.eyebrow}>Your account</span><h1>Billing</h1><p>Review your EURABYTE subscription charges, payment history and receipts.</p></div><Link className={s.secondary} href="/dashboard/subscriptions">Manage subscriptions <ArrowUpRight size={16}/></Link></header>
  {sandbox&&<div className={s.info}><span className={s.infoDot}/><div><strong>Test billing mode</strong><p>PayPal is not connected. All recorded simulator payments are fictional; no money is collected and there are no automatic renewals.</p></div></div>}
  {failed?<div className={s.errorState}><AlertCircle size={19}/><div><strong>Billing information is temporarily unavailable.</strong><p>Try refreshing this page.</p><Link href="/dashboard/billing">Reload billing</Link></div></div>:<>
  <div className={s.stats}><div className={s.stat}><span className={s.statIcon}><Wallet size={19}/></span><span className={s.statLabel}>{sandbox?"Monthly test plan value":"Monthly active plan value"}</span><strong className={s.moneyStat}>{formatAmount(monthly,"EUR")}</strong><span className={s.statAction}>{sandbox?"Actual charge: €0.00":"Active subscriptions"}</span></div><div className={s.stat}><span className={s.statIcon}><ReceiptText size={19}/></span><span className={s.statLabel}>Payment records</span><strong>{count}</strong><span className={s.statAction}>{sandbox?"Simulated history":"Payment history"}</span></div><div className={s.stat}><span className={s.statIcon}><CalendarDays size={19}/></span><span className={s.statLabel}>Next access expiry</span><strong className={s.moneyStat}>{exp?formatDate(exp):"—"}</strong><span className={s.statAction}>{active.length} active subscriptions</span></div></div>
  <section className={s.panel}><div className={s.panelHeading}><Wallet size={20}/><h2>Current plans</h2></div>{workspaces.length?<div className={s.billingScroll}><table className={s.billingTable}><thead><tr><th>Product</th><th>Plan value</th><th>Access</th><th>Period end</th><th></th></tr></thead><tbody>{workspaces.map(w=><tr key={w.id}><td><strong>{getProduct(w.product_slug)?.name??w.product_slug}</strong><small>{w.business_name}</small></td><td>{formatAmount(w.amount_minor,w.currency)}/mo</td><td><span className={workspaceActive(w)?s.activePill:s.inactivePill}>{workspaceActive(w)?"Active":"Inactive"}</span></td><td>{formatDate(w.period_end)}</td><td><Link className={s.textLink} href={managePath(w)}>Manage <ArrowUpRight size={14}/></Link></td></tr>)}</tbody></table></div>:<div className={s.empty}><div className={s.emptyIcon}><Wallet size={24}/></div><h3>No current plans</h3><p>Choose an application and activate a workspace to see its billing details.</p><Link href="/dashboard/applications" className={s.primary}>Explore applications <ArrowRight size={16}/></Link></div>}</section>
  <section className={s.panel}><div className={s.panelHeading}><ReceiptText size={20}/><h2>Payment history</h2></div>{payments.length?<div className={s.billingScroll}><table className={s.billingTable}><thead><tr><th>Date</th><th>Product</th><th>Amount</th><th>Status</th><th>Receipt</th></tr></thead><tbody>{payments.map(p=>{const w=byId.get(p.workspace_id);return <tr key={p.id}><td>{formatDate(p.created_at)}</td><td><strong>{getProduct(w?.product_slug)?.name??w?.product_slug??"Subscription"}</strong><small>{p.payment_ref}</small></td><td>{formatAmount(p.amount_minor,p.currency)}</td><td><span className={s.activePill}>{p.state==="simulated_paid"?"Simulated · no charge":"Paid"}</span></td><td><Link className={s.textLink} href={"/dashboard/billing/receipt/"+p.id}>View receipt <ArrowUpRight size={14}/></Link></td></tr>})}</tbody></table></div>:<p className={s.helpNote}>{count?"No payments on this page.":"No payment records yet."}</p>}{numPages>1&&<div className={s.pagination}><span>Page {page} of {numPages}</span><div>{page>1&&<Link className={s.secondary} href={"/dashboard/billing?page="+(page-1)}>Previous</Link>}{page<numPages&&<Link className={s.secondary} href={"/dashboard/billing?page="+(page+1)}>Next</Link>}</div></div>}</section>
  </>}
  <section className={s.panel}><div className={s.panelHeading}><ReceiptText size={20}/><h2>Payment method</h2></div><p className={s.helpNote}>{sandbox?"Payment simulator only. No payment method or credentials are stored. PayPal will be added before live billing.":"Payment method management will be available after PayPal integration."}</p></section>
 </AccountShell>;
}
