import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductShowcase from "@/components/ProductShowcase";
import {ArrowUpRight,ArrowRight} from "lucide-react";

export default function Home(){return <><Header/><main className="editorial-home">
 <section className="ed-hero container">
   <div className="ed-hero-copy"><p className="ed-kicker">Business software & automation</p><h1>Software that works for your business<span>.</span></h1><p className="ed-lead">17 adaptable products and custom software for teams across industries. Manage everyday work with tools that fit your business.</p><div className="ed-actions"><Link className="ed-button" href="/products">Explore our products <ArrowUpRight size={20}/></Link><Link className="ed-text-link" href="/contact">Talk to us <ArrowRight size={18}/></Link></div></div>
   <figure className="ed-hero-figure"><img src="/images/workspace-editorial.webp" alt="Hands reviewing a business document beside a laptop on a studio worktable" fetchPriority="high" width={1440} height={1120}/></figure>
 </section>

 <ProductShowcase/>
 <section id="services" className="ed-services"><div className="container"><div className="ed-section-heading"><p className="ed-kicker">What we do</p><div><h2>Custom software, built around your needs.</h2><p>We make technology fit your processes, not the other way around.</p></div></div><div className="ed-services-grid"><figure><img src="/images/business-collaboration.webp" width={1440} height={960} loading="lazy" alt="People reviewing a business workflow in a modern office"/></figure><div className="ed-service-list">
  <article><div><h3>Custom applications</h3><p>Web apps, customer portals and internal systems tailored to the way your team works.</p></div><Link href="/contact?service=Custom%20software%20development" aria-label="Discuss custom applications"><ArrowUpRight/></Link></article>
  <article><div><h3>Connected business systems</h3><p>Unify scattered records, workflows and tools with thoughtfully designed integrations.</p></div><Link href="/contact?service=ERP%20%2F%20CRM%20%2F%20business%20system" aria-label="Discuss connected business systems"><ArrowUpRight/></Link></article>
  <article><div><h3>Workflow automation</h3><p>Reduce repetitive tasks in orders, enquiries, follow-ups and everyday operations.</p></div><Link href="/contact?service=AI%20and%20workflow%20automation" aria-label="Discuss workflow automation"><ArrowUpRight/></Link></article>
 </div></div></div></section>
 <section id="about" className="ed-approach container"><div className="ed-section-heading"><p className="ed-kicker">How we work</p><div><h2>From idea to working software.</h2><p>Stay involved from the first conversation to the software you use.</p></div></div><div className="ed-process"><article><h3>Understand</h3><p>We learn your workflow, the people using it and the problem worth solving.</p></article><article><h3>Design & test</h3><p>We build a practical prototype and agree on the experience before expanding.</p></article><article><h3>Launch & support</h3><p>We test, hand over your working software and agree on the next steps.</p></article></div></section>
 <section className="ed-contact"><div className="container"><div><p className="ed-kicker">Have a project in mind?</p><h2>Let’s talk about your business.</h2></div><Link className="ed-button ed-button-light" href="/contact">Start a conversation <ArrowUpRight size={22}/></Link></div></section>
 </main><Footer/></>}
