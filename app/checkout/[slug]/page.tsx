import {notFound,redirect} from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductArt from "@/components/ProductArt";
import CheckoutForm from "@/components/CheckoutForm";
import {getProduct} from "@/lib/products";
import {customerSession,workspacesFor,sandboxEnabled} from "@/lib/subscription-server";
import {DEMO_PLAN,workspaceActive,workspacePath,managePath,formatDate} from "@/lib/subscriptions";
import {ArrowLeft,Check,ShieldCheck,LockKeyhole} from "lucide-react";
import s from "@/components/Subscription.module.css";
import {launchPrices,formatLaunchPrice} from "@/lib/launch-pricing";
export const dynamic="force-dynamic";
export const metadata={title:"Subscribe",robots:{index:false,follow:false}};
export default async function Checkout({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const p=getProduct(slug);if(!p)notFound();
 const {client,user}=await customerSession();if(!user)redirect("/login?next="+encodeURIComponent("/checkout/"+slug));
 const existing=(await workspacesFor(client,user.id)).find(w=>w.product_slug===slug);const enabled=sandboxEnabled();
 return <><Header/><main className={s.main}><div className={s.wrap}>
 <Link href={"/products/"+slug} className={s.back}><ArrowLeft size={16}/> Back to {p.name}</Link>
 <div className={s.intro}><span className={s.kicker}>Your EURABYTE subscription</span><h1>Make {p.name} yours.</h1><p>Activate a dedicated workspace for your business. Your records stay separate from the interactive demo.</p></div>
 <div className={s.grid}><section className={s.card}><div className={s.product}><ProductArt slug={p.slug} className={s.art} priority/><div><small>{p.title}</small><h2>{p.name}</h2><p>{p.description}</p></div></div><div className={s.divider}/><h3>{DEMO_PLAN.name} · Monthly</h3>{enabled?<><div className={s.price}>{DEMO_PLAN.display}<small> / month</small></div><p className={s.muted}>Simulator price only · No actual charge</p></>:<><p className={s.muted}>Proposed introductory pricing · One product · Checkout not yet available</p><div style={{display:"grid",gap:8,marginTop:10}}>{launchPrices.map(p=><div key={p.currency} className={s.summary}><span>{p.market} · {p.currency}</span><strong>{formatLaunchPrice(p.currency,p.minor)} / month</strong></div>)}</div></>}<ul className={s.features}>{["Dedicated business workspace","Persistent, account-isolated records","Product calculations and workflow tools","Native Excel workbook export","Unique workspace address"].map(t=><li key={t}><Check size={17}/>{t}</li>)}</ul></section>
 <section className={s.card}><h2>{existing&&workspaceActive(existing)?"Your subscription is active":"Set up your workspace"}</h2>
 {existing&&workspaceActive(existing)?<><p className={s.muted}>{existing.business_name} · Available until {formatDate(existing.period_end)}</p><Link className={s.primary} href={workspacePath(existing)}>Open workspace</Link><Link className={s.secondary} href={managePath(existing)}>Manage subscription</Link></>:<CheckoutForm slug={slug} existingName={existing?.business_name} enabled={enabled}/>}
 <div className={s.divider}/><div className={s.security}><LockKeyhole size={17}/><span>Only your signed-in account can open and manage your workspace.</span></div>
 </section></div><p className={s.foot}><ShieldCheck size={16}/> Demo payment mode is separate from live billing. No real money is collected.</p>
 </div></main><Footer/></>
}

