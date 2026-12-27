import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, CheckCircle2, ChevronRight } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {getProduct,products} from "@/lib/products";

type Props={params:Promise<{slug:string}>};
export function generateStaticParams(){return products.map(p=>({slug:p.slug}));}
export const dynamicParams=false;
export async function generateMetadata({params}:Props):Promise<Metadata>{const p=getProduct((await params).slug);return p?{title:p.name+" — "+p.title,description:p.description}:{title:"Product not found"};}
export default async function ProductDetail({params}:Props){
 const p=getProduct((await params).slug);if(!p)notFound();
 const more=products.filter(x=>x.group===p.group&&x.slug!==p.slug).slice(0,3);
 return <><Header/><main className="suite-page suite-detail"><section className="suite-hero"><div className="container suite-hero-layout"><div>
 <Link className="suite-breadcrumb" href="/products"><ArrowLeft size={16}/> All products</Link><p className="suite-kicker">{p.group} / {p.title}</p><h1>{p.name}<span>.</span></h1><p className="suite-intro">{p.description}</p><p className="suite-audience">For {p.audience.toLowerCase()}</p><Link className="btn suite-primary" href={"/contact?service=AI%20and%20workflow%20automation&product="+p.slug}>Request a {p.name} demo <ArrowUpRight size={20}/></Link>{p.slug==="orderflow"&&<Link className="btn btn-light" style={{marginTop:12,display:"inline-flex"}} href="/workspace/orderflow">Try interactive OrderFlow <ArrowUpRight size={18}/></Link>}<p className="suite-note">Local pilot workflow · No live subscription checkout</p></div>
 <div className="suite-system suite-example"><div className="suite-system-head"><span><img src="/brand-mark.png" width="30" height="30" alt=""/> {p.name} workspace</span><span>Sample data</span></div><div className="suite-example-main"><p>Illustrative workflow outcome</p><div className="suite-example-metrics">{p.metrics.map(m=><div key={m.label}><small>{m.label}</small><strong>{m.value}</strong></div>)}</div><p className="suite-example-caption">Example only. Results depend on your input and configuration.</p></div><div className="suite-system-foot"><CheckCircle2 size={17}/> Workflow records and review controls</div></div>
 </div></section><section className="container suite-workflow"><h2>How {p.name} works</h2><div className="suite-steps">{p.steps.map((s,i)=><article key={s}><span>0{i+1}</span><h3>{s}</h3></article>)}</div><div className="suite-facts"><div><h2>Available in the local pilot</h2>{p.capabilities.map(c=><p key={c}>{c}</p>)}</div><div><h2>Integration scope</h2><p>{p.integration}</p><p>We will confirm your system requirements before enabling any live integration or payment.</p></div></div>
 {more.length>0&&<><h2>Related products</h2><div className="suite-related">{more.map(x=><Link href={"/products/"+x.slug} key={x.slug}><strong>{x.name}</strong><span>{x.title}</span><ChevronRight size={20}/></Link>)}</div></>}
 </section></main><Footer/></>
}
