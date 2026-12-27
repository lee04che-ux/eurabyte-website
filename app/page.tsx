import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductPreview from "@/components/ProductPreview";
import { MotionController, MotionServices, SignalStage } from "@/components/MotionExperience";
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Compass, PencilRuler, Rocket } from "lucide-react";

export default function Home() {
 return <><Header/><MotionController/><main className="motion-site">
  <section className="motion-hero">
   <div className="hero-backdrop" aria-hidden="true"><div className="hero-track"/><div className="hero-track second"/><div className="hero-texture"/></div>
   <div className="container motion-hero-inner">
    <div className="motion-hero-copy">
     <p className="motion-kicker"><span/> Custom software development</p>
     <h1><span className="hero-line"><span>Make work</span></span><span className="hero-line hero-blue"><span>move.</span></span></h1>
     <p className="motion-hero-lead">Software that fits your business — from custom applications and connected systems to intelligent automation.</p>
     <div className="motion-actions"><Link className="motion-primary" href="/contact">Build your next system <ArrowUpRight size={21}/></Link><a className="motion-secondary" href="#work">Explore our work <ArrowDown size={17}/></a></div>
    </div>
    <SignalStage/>
   </div>
   <div className="container hero-bottom"><a href="#services"><ArrowDown size={15}/> Discover what we build</a><span>Applications <span className="hero-divider"/> Integrations <span className="hero-divider"/> Automation</span></div>
  </section>
  <MotionServices/>
  <section className="suite-home-strip"><div className="container"><div><h2>17 tools. One business workspace.</h2><p>Explore our modular automation products, from order processing and finance to customer management, inventory and team operations.</p></div><Link href="/products" className="btn suite-primary">Explore the product suite <ArrowUpRight size={18}/></Link></div></section>
  <ProductPreview/>
  <section id="about" className="motion-process"><div className="container">
    <div className="motion-section-heading reveal"><p className="agency-eyebrow">Our approach</p><h2>Ideas don't ship.<br/><span>Good systems do.</span></h2><p>A transparent process designed to move from your first conversation to something your team actually uses.</p></div>
    <div className="process-line reveal">
     <article><div className="process-icon"><Compass size={30} strokeWidth={1.6}/></div><h3>Discover</h3><p>Understand your people, workflow, requirements and what success looks like.</p><span className="process-output"><Check size={15}/> Clear project scope</span></article>
     <article><div className="process-icon"><PencilRuler size={30} strokeWidth={1.6}/></div><h3>Design & validate</h3><p>Review a prototype and agree on the experience before development begins.</p><span className="process-output"><Check size={15}/> Validated design</span></article>
     <article><div className="process-icon"><Rocket size={30} strokeWidth={1.6}/></div><h3>Build & launch</h3><p>Develop in milestones, test integrations and hand over a usable product.</p><span className="process-output"><Check size={15}/> Working software</span></article>
    </div>
  </div></section>
  <section className="motion-cta"><div className="container reveal"><div><p>Let’s work together.</p><h2>What’s your<br/>next move?</h2></div><Link href="/contact" className="motion-cta-button" aria-label="Start a conversation"><ArrowUpRight size={52}/><span>Start a conversation</span></Link></div></section>
 </main><Footer/></>;
}
