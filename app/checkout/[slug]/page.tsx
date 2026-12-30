import {notFound,redirect} from "next/navigation";
import Link from "next/link";
import StartTrial from "@/components/StartTrial";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductArt from "@/components/ProductArt";
import CheckoutForm from "@/components/CheckoutForm";
import PayPalSandboxPilot from "@/components/PayPalSandboxPilot";
import PayPalLiveCheckout from "@/components/PayPalLiveCheckout";
import {liveCheckoutAllowedForUser} from "@/lib/paypal-live-server.mjs";
import CurrencyPricePicker from "@/components/CurrencyPricePicker";
import {sandboxPilotEnabled} from "@/lib/paypal-sandbox-checkout.mjs";
import {getProduct} from "@/lib/products";
import {customerSession,trialsFor,workspacesFor,sandboxEnabled} from "@/lib/subscription-server";
import {DEMO_PLAN,workspaceActive,workspacePath,managePath,formatDate} from "@/lib/subscriptions";
import {ArrowLeft,Check,ShieldCheck,LockKeyhole} from "lucide-react";
import s from "@/components/Subscription.module.css";
export const dynamic="force-dynamic";
export const metadata={title:"Trial and pricing",robots:{index:false,follow:false}};
export default async function Checkout({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const p=getProduct(slug);if(!p)notFound();
 const {client,user}=await customerSession();if(!user)redirect("/login?next="+encodeURIComponent("/checkout/"+slug));
 const trial=(await trialsFor(client,user.id)).find(w=>w.product_slug===slug);
 const existing=(await workspacesFor(client,user.id)).find(w=>w.product_slug===slug);const enabled=sandboxEnabled();const pilot=slug==="orderflow"&&sandboxPilotEnabled()&&process.env.EURABYTE_INTERNAL_PILOT_UI==="true";const live=liveCheckoutAllowedForUser(user.id);
 const {data:catalog}=await client.from("eb_offers").select("currency,amount_minor:monthly,annual,tier").eq("sku",slug).order("currency");
 const prices=(catalog??[]).filter(p=>typeof p.currency==="string"&&/^[A-Z]{3}$/.test(p.currency)&&Number.isSafeInteger(p.amount_minor)&&p.amount_minor>0);
 return <><Header/><main className={s.main}><div className={s.wrap}>
 <Link href={"/products/"+slug} className={s.back}><ArrowLeft size={16}/> Back to {p.name}</Link>
 <div className={s.intro}><span className={s.kicker}>Your EURABYTE subscription</span><h1>Make {p.name} yours.</h1><p>Activate a dedicated workspace for your business. Your records stay separate from the interactive demo.</p></div>
 <div className={s.grid}><section className={s.card}><div className={s.product}><ProductArt slug={p.slug} className={s.art} priority/><div><small>{p.title}</small><h2>{p.name}</h2><p>{p.description}</p></div></div><div className={s.divider}/><h3><Link href="/pricing">Compare plans and annual savings ↗</Link></h3>{(!existing||existing.environment!=="live")&&(trial?(workspaceActive(trial)?<Link className={s.primary} href={workspacePath(trial)}>Open trial · until {formatDate(trial.period_end)}</Link>:<p>Your free trial has ended. <Link href="/pricing">View plans</Link></p>):<StartTrial slug={slug}/>)}<CurrencyPricePicker prices={prices} active={existing&&workspaceActive(existing)?{yearly:existing.plan_key==="annual",currency:existing.currency,amount_minor:existing.amount_minor}:undefined}/><ul className={s.features}>{["Dedicated business workspace","Persistent, account-isolated records","Product calculations and workflow tools","Excel workbook export","Unique workspace address"].map(t=><li key={t}><Check size={17}/>{t}</li>)}</ul></section>
 <section className={s.card}><h2>{existing&&workspaceActive(existing)?"Your subscription is active":"Set up your workspace"}</h2>
 {existing&&workspaceActive(existing)?<><p className={s.muted}>{existing.business_name} · Available until {formatDate(existing.period_end)}</p><Link className={s.primary} href={workspacePath(existing)}>Open workspace</Link><Link className={s.secondary} href={managePath(existing)}>Manage subscription</Link></>:live?<div className={s.warning}><strong>Check available PayPal billing options below.</strong><p>When checkout is open, choose your billing country and one of the verified subscription prices. Workspace access is granted only after verified payment.</p></div>:pilot?<div className={s.warning}><strong>Sandbox checkout is available below.</strong><p>The current pilot is limited to OrderFlow at €49/month. It uses a test PayPal account and never charges real money.</p></div>:enabled?<CheckoutForm slug={slug} existingName={existing?.business_name} enabled={enabled}/>:<p>{!trial?"Start a trial or ":""}<Link href="/pricing">Request monthly or annual access</Link>. No payment is collected here.</p>}
 <div className={s.divider}/><div className={s.security}><LockKeyhole size={17}/><span>Only your signed-in account can open and manage your workspace.</span></div>
 </section></div>{pilot&&<PayPalSandboxPilot/>}{live&&<PayPalLiveCheckout slug={p.slug} productName={p.name}/>}<p className={s.foot}><ShieldCheck size={16}/> {live?"Secure recurring billing is processed by PayPal.":"Demo payment mode is separate from live billing. No real money is collected."}</p>
 </div></main><Footer/></>
}
