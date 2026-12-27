import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, ArrowRight, CheckCircle2 } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {getProduct,products} from "@/lib/products";
import {moduleFor,example,validate} from "@/lib/workspace";
import {displayMetric,displayLabel} from "@/lib/product-display";
type Props={params:Promise<{slug:string}>};
export function generateStaticParams(){return products.map(p=>({slug:p.slug}));}
export const dynamicParams=false;
export async function generateMetadata({params}:Props):Promise<Metadata>{const p=getProduct((await params).slug);return p?{title:p.name+" — "+p.title,description:p.description+" Designed for teams across industries."}:{title:"Product not found"};}
export default async function ProductDetail({params}:Props){
 const p=getProduct((await params).slug);if(!p)notFound();const m=moduleFor(p.slug);if(!m)notFound();
 const sample=example(m),status=m.statuses[0],checked=validate(m,sample,status);
 const metrics=Object.entries(checked.result.metrics).slice(0,3),fields=m.fields.filter(f=>f.kind!=="textarea"&&sample[f.key]).slice(0,3);
 const more=products.filter(x=>x.group===p.group&&x.slug!==p.slug).slice(0,3);
 return <><Header/><main className="product-detail-page"><div className="container"><Link className="detail-back" href="/products"><ArrowLeft size={17}/> All products</Link></div>
 <section className="container detail-hero"><div className="detail-copy"><p className="section-label">{p.group} / {p.title}</p><h1>{p.name}</h1><p className="detail-lead">{p.description}</p><p className="detail-audience">Built for this workflow across industries, with onboarding tailored to your requirements.</p><div className="action-row"><Link className="button-primary" href={"/workspace/tools/"+p.slug}>Try the workspace <ArrowUpRight size={18}/></Link><Link className="button-secondary" href={"/contact?service=AI%20and%20workflow%20automation&product="+p.slug}>Request a demo <ArrowRight size={18}/></Link></div><p className="detail-note">Try with sample data. Paid access and live integrations are not yet enabled.</p></div>
 <div className="detail-visual"><div className="detail-window"><header><div><strong>{p.name}</strong><small>{p.title}</small></div><span className="sample-label">Sample data</span></header><div className="detail-window-content"><div className="demo-field-list"><h2>Example record</h2><dl>{fields.map(f=><div key={f.key}><dt>{f.label}</dt><dd>{String(sample[f.key])}</dd></div>)}</dl></div><div className="demo-summary"><h2>Calculated result</h2><dl>{metrics.map(([label,value])=><div key={label}><dt>{displayLabel(label)}</dt><dd>{displayMetric(label,value)}</dd></div>)}</dl></div><div className="demo-review"><CheckCircle2 size={18}/><span>{checked.result.action}</span></div></div><footer><Link href={"/workspace/tools/"+p.slug}>Open interactive workspace <ArrowUpRight size={15}/></Link></footer></div></div>
 </section>
 <section className="detail-section container"><div className="detail-section-heading"><h2>How it works</h2><p>A clear workflow from input to review.</p></div><div className="detail-steps">{p.steps.map((s,i)=><article key={s}><span className="step-number">{i+1}</span><h3>{s}</h3></article>)}</div></section>
 <section className="detail-info"><div className="container detail-info-grid"><div><h2>What you can do today</h2>{p.capabilities.map(c=><p key={c}>{c}</p>)}<Link className="detail-inline-link" href={"/workspace/tools/"+p.slug}>Explore the local workflow <ArrowRight size={16}/></Link></div><div><h2>Adapt it to your business</h2><p>Share your existing process, fields and required integrations so we can agree on the right implementation.</p><p><strong>Current integration scope:</strong> {p.integration}</p><Link className="detail-inline-link" href={"/contact?product="+p.slug}>Discuss your requirements <ArrowRight size={16}/></Link></div></div></section>
 {more.length>0&&<section className="detail-section container"><div className="detail-section-heading"><h2>Related workflows</h2><Link href="/products" className="detail-inline-link">All products <ArrowRight size={16}/></Link></div><div className="related-grid">{more.map(x=><Link href={"/products/"+x.slug} key={x.slug}><div><strong>{x.name}</strong><span>{x.title}</span></div><ArrowUpRight size={20}/></Link>)}</div></section>}
 </main><Footer/></>
}
