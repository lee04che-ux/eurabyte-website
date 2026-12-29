import Link from "next/link";
import AccountShell from "@/components/AccountShell";
import ProductArt from "@/components/ProductArt";
import {getProduct} from "@/lib/products";
import {requireAccount} from "@/lib/account-server";
import {workspacesFor,sandboxEnabled} from "@/lib/subscription-server";
import {type Workspace,workspacePath,managePath,workspaceActive,displayStatus,formatDate,formatAmount,tenantHostname} from "@/lib/subscriptions";
import {ArrowRight,ArrowUpRight,Settings,Layers3,AlertCircle} from "lucide-react";
import s from "../customer.module.css";
export const dynamic="force-dynamic";
export const metadata={title:"My subscriptions",robots:{index:false,follow:false}};
const filters=[{id:"all",label:"All subscriptions"},{id:"active",label:"Active"},{id:"inactive",label:"Inactive"}] as const;
export default async function Subscriptions({searchParams}:{searchParams:Promise<{status?:string|string[]}>}){
 const {client,user,name,email}=await requireAccount("/dashboard/subscriptions");
 const query=await searchParams;const current=query.status==="active"?"active":query.status==="inactive"?"inactive":"all";
 let workspaces:Workspace[]=[];let loadFailed=false;
 try{workspaces=await workspacesFor(client,user.id)}catch{loadFailed=true}
 const active=workspaces.filter(workspaceActive);
 const inactive=workspaces.filter(w=>!workspaceActive(w));
 const shown=current==="active"?active:current==="inactive"?inactive:workspaces;
 const counts={all:workspaces.length,active:active.length,inactive:inactive.length};
 return <AccountShell current="subscriptions" name={name} email={email}>
  <header className={s.pageHead}><div><span className={s.eyebrow}>Your account</span><h1>My subscriptions</h1><p>Manage product access, billing status and your dedicated workspaces.</p></div><Link className={s.primary} href="/dashboard/applications">Find a product <ArrowUpRight size={16}/></Link></header>
  {loadFailed?<div className={s.errorState}><AlertCircle size={20}/><div><strong>Subscriptions are temporarily unavailable.</strong><p>Refresh this page to try again.</p><Link href="/dashboard/subscriptions">Reload subscriptions</Link></div></div>:<>
  <nav className={s.filters} aria-label="Subscription status">{filters.map(f=><Link key={f.id} href={f.id==="all"?"/dashboard/subscriptions":"/dashboard/subscriptions?status="+f.id} className={current===f.id?s.filterActive:s.filter} aria-current={current===f.id?"page":undefined}>{f.label} <span>{counts[f.id]}</span></Link>)}</nav>
  {shown.length? <div className={s.subscriptionGrid}>{shown.map(w=>{const p=getProduct(w.product_slug);if(!p)return null;const on=workspaceActive(w);return <article className={s.subscriptionCard} key={w.id}>
    <ProductArt className={s.photo} slug={p.slug}/><div className={s.cardBody}><div className={s.subscriptionTop}><div><small>{p.title}</small><h2>{p.name}</h2></div><span className={on?s.activePill:s.inactivePill}>{displayStatus(w)}</span></div><p className={s.business}>{w.business_name}</p>
     <dl className={s.cardDetails}><div><dt>Plan</dt><dd>{formatAmount(w.amount_minor,w.currency)} / {w.plan_key==="annual"?"year":"month"}</dd></div><div><dt>Payment</dt><dd>{w.environment==="paypal_sandbox"?"PayPal sandbox · no real charge":w.environment==="sandbox"?"Simulated":w.payment_state==="paid"?"Paid":w.payment_state}</dd></div><div><dt>{on?"Period ends":"Access"}</dt><dd>{on?formatDate(w.period_end):"Locked"}</dd></div></dl>
     <div className={s.address}><span>{w.environment!=="live"?"Reserved workspace address":"Workspace address"}</span><strong>{tenantHostname(w)}</strong></div>
     <div className={s.cardActions}><Link className={s.primary} href={on?workspacePath(w):"/checkout/"+w.product_slug}>{on?"Open workspace":"Reactivate"} <ArrowUpRight size={15}/></Link><Link className={s.secondary} href={managePath(w)}><Settings size={15}/> Manage</Link></div>
    </div></article>})}</div>:<div className={s.empty}><div className={s.emptyIcon}><Layers3 size={25}/></div><h3>{current==="active"?"No active subscriptions":current==="inactive"?"No inactive subscriptions":"No subscriptions yet"}</h3><p>{current==="inactive"?"All your existing subscriptions are currently active.":"Choose a product, try the demo, and subscribe when you’re ready."}</p><Link className={s.primary} href={current==="inactive"?"/dashboard/subscriptions":"/dashboard/applications"}>{current==="inactive"?"View subscriptions":"Explore applications"} <ArrowRight size={16}/></Link></div>}
  </>}
  {sandboxEnabled()&&<div className={s.info}><span className={s.infoDot}/><div><strong>Test subscriptions only</strong><p>Payments are simulated. Your reserved subdomains will become accessible after DNS configuration.</p></div></div>}
 </AccountShell>;
}
