import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, CheckCircle2, LayoutGrid } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCatalogue from "@/components/ProductCatalogue";
import { productGroups, products } from "@/lib/products";

export const metadata:Metadata={title:"Business Automation Products",description:"Explore EURABYTE's 17 business automation modules for orders, finance, customers, inventory, workforce and marketing."};
export default function ProductsPage(){return <><Header/><main className="suite-page">
 <section className="suite-hero"><div className="container suite-hero-layout">
  <div><p className="suite-kicker"><LayoutGrid size={15}/> EURABYTE product suite</p><h1>Less repetitive work.<br/><span>More business.</span></h1><p className="suite-intro">Explore 17 modular business tools designed to make everyday operations easier to manage. Start with the workflow your team needs most.</p><div className="suite-hero-actions"><a className="btn suite-primary" href="#catalogue">Explore products <ArrowDownRight size={20}/></a><Link href="/contact?service=AI%20and%20workflow%20automation" className="suite-link">Discuss a pilot <ArrowUpRight size={18}/></Link></div><p className="suite-note">Local pilot implementations available for evaluation. Hosted subscriptions and live integrations are not yet available.</p></div>
  <div className="suite-system" aria-label="Product portfolio by business function"><div className="suite-system-head"><span><img src="/brand-mark.png" width="30" height="30" alt="" /> Business workspace</span><span>17 modules</span></div><div className="suite-system-grid">{productGroups.map(g=><div key={g}><span>{g}</span><strong>{products.filter(p=>p.group===g).length}</strong><p>{products.filter(p=>p.group===g).map(p=>p.name).join(" · ")}</p></div>)}</div><div className="suite-system-foot"><CheckCircle2 size={17}/> Shared workspace, independent workflows</div></div>
 </div></section>
 <ProductCatalogue/>
 <section className="suite-pilot"><div className="container"><div><h2>Start with one workflow.</h2><p>Tell us about your process. We’ll discuss requirements, demonstrate the relevant local workflow and agree on pilot scope before any commercial commitment.</p></div><Link href="/contact?service=AI%20and%20workflow%20automation" className="btn suite-primary">Request a product discussion <ArrowUpRight size={18}/></Link></div></section>
 </main><Footer/></>}
