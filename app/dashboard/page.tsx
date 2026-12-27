import {redirect} from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductArt from "@/components/ProductArt";
import {products,getProduct} from "@/lib/products";
import {customerSession,workspacesFor,sandboxEnabled} from "@/lib/subscription-server";
import {workspacePath,managePath,workspaceActive,displayStatus,formatDate,tenantHostname} from "@/lib/subscriptions";
import {ArrowUpRight,LogOut,ArrowRight,Settings} from "lucide-react";
import s from "./customer.module.css";
export const dynamic="force-dynamic";
export default async function Dashboard(){
 const {client,user}=await customerSession();if(!user)redirect("/login?next=/dashboard");
 const name=typeof user.user_metadata?.full_name==="string"?user.user_metadata.full_name:"Customer";
 const workspaces=await workspacesFor(client,user.id);const active=workspaces.filter(workspaceActive);
 const available=products.filter(p=>!workspaces.some(w=>w.product_slug===p.slug));
 return <><Header/><main className={s.main}><div className={s.wrap}>
 <section className={s.hero}><div><span>My account</span><h1>Welcome, {name}.</h1><p>Manage your product subscriptions and dedicated business workspaces.</p><Link className={s.primary} href="/products">Browse all products <ArrowUpRight size={16}/></Link></div><div className={s.heroTools}><div className={s.heroToolsHead}><strong>Your account</strong><small>{sandboxEnabled()?"Sandbox billing":"Product billing"}</small></div><div className={s.accountMetrics}><div><strong>{active.length}</strong><span>Active workspaces</span></div><div><strong>{workspaces.length}</strong><span>Subscriptions</span></div></div>{sandboxEnabled()&&<p className={s.accountNote}>Test subscriptions and records are isolated from future live payments.</p>}</div></section>
 <section id="subscriptions" className={s.section}><div className={s.head}><div><h2>My subscriptions</h2><p>Open an active workspace or manage your individual product subscription.</p></div></div>{workspaces.length===0?<div className={s.empty}><strong>No subscriptions yet</strong><p>Try an application, then activate its dedicated workspace.</p><Link className={s.primary} href="/products">Explore products <ArrowRight size={16}/></Link></div>:<div className={s.subscriptionGrid}>{workspaces.map(w=>{const p=getProduct(w.product_slug);if(!p)return null;const on=workspaceActive(w);return <article className={s.subscriptionCard} key={w.id}><ProductArt className={s.photo} slug={p.slug}/><div className={s.subscriptionBody}><div className={s.subscriptionTop}><h3>{p.name}</h3><span className={on?s.activePill:s.inactivePill}>{displayStatus(w)}</span></div><p>{w.business_name}</p><small className={s.domain}>{tenantHostname(w)}</small><span className={s.expiry}>{w.environment==="sandbox"?"Simulated payment · ":""}{on?"Available until "+formatDate(w.period_end):"Access locked"}</span><div className={s.subscriptionActions}><Link className={s.primary} href={on?workspacePath(w):"/checkout/"+w.product_slug}>{on?"Open workspace":"Reactivate"} <ArrowUpRight size={15}/></Link><Link className={s.manage} href={managePath(w)}><Settings size={15}/> Manage</Link></div></div></article>})}</div>}</section>
 <section id="applications" className={s.section}><div className={s.head}><div><h2>Explore applications</h2><p>Browse the demos and subscribe to the products that suit your workflow.</p></div><Link href="/products">View catalogue ↗</Link></div><div className={s.grid}>{available.map(p=><article key={p.slug} className={s.card}><Link href={"/products/"+p.slug}><ProductArt slug={p.slug} className={s.photo}/></Link><div><small>{p.title}</small><h3>{p.name}</h3><div className={s.exploreActions}><Link href={"/workspace/tools/"+p.slug}>Try demo <ArrowUpRight size={14}/></Link><Link href={"/checkout/"+p.slug}>Subscribe <ArrowRight size={14}/></Link></div></div></article>)}</div>{!available.length&&<p>You've explored all available subscription products.</p>}</section>
 <section id="account" className={s.profile}><div><h2>Profile</h2><p>Signed in securely with Google.</p></div><dl><div><dt>Name</dt><dd>{name}</dd></div><div><dt>Email</dt><dd>{user.email}</dd></div><div><dt>Account</dt><dd>Signed in</dd></div></dl><form action="/auth/logout" method="post"><button className={s.secondary} type="submit"><LogOut size={16}/> Sign out</button></form></section>
 </div></main><Footer/></>;
}
