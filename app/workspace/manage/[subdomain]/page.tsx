import {notFound,redirect} from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ManageSubscription from "@/components/ManageSubscription";
import {getProduct} from "@/lib/products";
import {customerSession,workspaceFor,sandboxEnabled} from "@/lib/subscription-server";
import {type Payment,displayStatus,formatDate,formatAmount,workspaceActive,workspacePath,tenantHostname} from "@/lib/subscriptions";
import {ArrowLeft} from "lucide-react";
import s from "@/components/Subscription.module.css";
export const dynamic="force-dynamic";
export const metadata={title:"Manage subscription",robots:{index:false,follow:false}};
export default async function Manage({params}:{params:Promise<{subdomain:string}>}){
 const {subdomain}=await params;const {client,user}=await customerSession();if(!user)redirect("/login?next="+encodeURIComponent("/workspace/manage/"+subdomain));
 const w=await workspaceFor(client,user.id,subdomain);if(!w)notFound();if(w.environment==="trial")redirect("/dashboard");
 const product=getProduct(w.product_slug);if(!product)notFound();
 const {data,error}=await client.from("workspace_payments").select("id,provider,payment_ref,currency,amount_minor,state,created_at").eq("workspace_id",w.id).order("created_at",{ascending:false}).limit(50);
 const payments=(data??[]) as Payment[];
 const active=workspaceActive(w);const domainReady=w.environment==="live"&&process.env.EURABYTE_TENANT_DOMAINS_ENABLED==="true";
 return <><Header/><main className={s.main}><div className={s.wrap}><Link href="/dashboard/subscriptions" className={s.back}><ArrowLeft size={16}/> My subscriptions</Link>
 <div className={s.intro}><span className={s.kicker}>{product.name} · {w.environment!=="live"?"Sandbox subscription":"Subscription"}</span><h1>{w.business_name}</h1><p>Manage this product subscription and workspace access.</p></div>
 <div className={s.grid}><section className={s.card}><div className={active?s.pill:s.pill+" "+s.pillOff}>{displayStatus(w)}</div><h2 style={{marginTop:12}}>{product.name}</h2><dl className={s.details}>
 <div><dt>Plan</dt><dd>{w.plan_key==="annual"?"Annual":"Monthly"}</dd></div><div><dt>Subscription price</dt><dd>{formatAmount(w.amount_minor,w.currency)}</dd></div><div><dt>Payment</dt><dd>{w.environment==="paypal_sandbox"?"PayPal sandbox · no real money charged":w.payment_state==="simulated_paid"?"Simulated · no money charged":"Paid"}</dd></div><div><dt>Current period ends</dt><dd>{formatDate(w.period_end)}</dd></div>
 </dl><div className={s.address}><strong>{domainReady?"Workspace address":"Reserved workspace address"}</strong>{domainReady?<a href={"https://"+tenantHostname(w)}>{tenantHostname(w)}</a>:<span>{tenantHostname(w)}</span>}<small>{domainReady?"Opens your secure workspace.":"Unique name reserved. Use the secure workspace link below while custom domain activation is pending."}</small></div>
 <div className={s.navActions}>{active?<Link className={s.primary} href={workspacePath(w)}>Open workspace</Link>:<Link className={s.primary} href={"/checkout/"+w.product_slug}>Reactivate subscription</Link>}<Link className={s.secondary} href={"/products/"+w.product_slug}>Product overview</Link></div>
 </section><section className={s.card}><h2>Manage access</h2><p className={s.muted}>{w.environment==="paypal_sandbox"?"This is a PayPal sandbox subscription. Use the PayPal sandbox account to manage it. No real payments are collected.":w.environment==="sandbox"?"This simulator subscription does not renew or charge automatically.":"Your access depends on verified payment status."}</p>{active&&w.environment==="sandbox"&&sandboxEnabled()&&<ManageSubscription workspaceId={w.id}/>}{w.environment==="live"&&<Link className={s.secondary} href={"/checkout/"+w.product_slug}>Manage PayPal billing</Link>}<div className={s.divider}/><p className={s.muted}>{w.environment==="live"?"Stopping recurring billing retains active access through the paid term. Refunds, reversals, or failed payments may suspend the workspace. Your records are retained.":"Cancelling removes workspace access immediately. Your existing records are retained for reactivation."}</p></section></div>
 <section className={s.card+" "+s.history}><h2>Payment history</h2>{w.environment==="live"&&<p className={s.muted}>Original settled payments. Check PayPal for refund or reversal details.</p>}{error?<p className={s.error}>Payment history is temporarily unavailable.</p>:<div className={s.scroll}><table className={s.table}><thead><tr><th>Date</th><th>Reference</th><th>Amount</th><th>Status</th></tr></thead><tbody>{payments.map(p=><tr key={p.id}><td>{formatDate(p.created_at)}</td><td>{p.payment_ref}</td><td>{formatAmount(p.amount_minor,p.currency)}</td><td>{w.environment==="paypal_sandbox"?"PayPal sandbox (no real charge)":p.state==="simulated_paid"?"Simulated (no charge)":"Paid"}</td></tr>)}</tbody></table>{!payments.length&&<p className={s.muted}>No payment records.</p>}</div>}</section>
 </div></main><Footer/></>
}
