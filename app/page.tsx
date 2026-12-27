import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ArrowUpRight, Code2, Workflow, Blocks, Smartphone, BrainCircuit, BarChart3, ShieldCheck, Layers3 } from "lucide-react";

const services = [
  {icon:Code2,title:"Custom software",desc:"Purpose-built web applications and internal tools that fit the way your business works."},
  {icon:Blocks,title:"Business systems",desc:"ERP, CRM, inventory, finance and operations platforms that bring work together."},
  {icon:Smartphone,title:"Mobile applications",desc:"Thoughtful Android, iOS and cross-platform experiences for customers and teams."},
  {icon:Workflow,title:"API & integrations",desc:"Connect platforms, automate data flows and make your systems work as one."},
  {icon:BrainCircuit,title:"AI & automation",desc:"Practical AI assistants and workflow automation that reduce repetitive work."},
  {icon:BarChart3,title:"Data & analytics",desc:"Dashboards and reporting that turn operational data into clearer decisions."}
];
export default function Home() {
 return <>
  <Header/>
  <main>
   <section style={{background:"#f4f7f8",overflow:"hidden",position:"relative"}}>
    <div className="container" style={{padding:"112px 0 105px",position:"relative"}}>
      <div style={{maxWidth:790}}>
       <div className="eyebrow" style={{marginBottom:24}}>Software development · Systems · Automation</div>
       <h1 className="display">We build software that <span style={{color:"#249f91"}}>moves business forward.</span></h1>
       <p className="muted" style={{fontSize:18,lineHeight:1.8,maxWidth:650,margin:"28px 0 30px"}}>From custom applications and business systems to API integrations and intelligent automation, EURABYTE helps turn complex challenges into dependable digital solutions.</p>
       <div className="hero-actions" style={{display:"flex",gap:12,alignItems:"center"}}><Link className="btn btn-dark" href="/contact">Discuss your project <ArrowUpRight size={16} style={{marginLeft:8}}/></Link><a className="btn btn-light" href="#services">Explore capabilities</a></div>
       <div style={{display:"flex",gap:22,flexWrap:"wrap",marginTop:44,color:"#667085",fontSize:12,fontWeight:650}}><span>✓ Business-first thinking</span><span>✓ Flexible technology</span><span>✓ End-to-end delivery</span></div>
      </div>
      <div aria-hidden="true" style={{position:"absolute",right:-120,bottom:-190,width:470,height:470,border:"1px solid #d6e4e3",borderRadius:"50%",pointerEvents:"none"}}><div style={{position:"absolute",inset:48,border:"1px solid #d6e4e3",borderRadius:"50%"}}/><div style={{position:"absolute",inset:100,border:"1px solid #d6e4e3",borderRadius:"50%"}}/></div>
    </div>
   </section>
   <section id="services" className="section"><div className="container">
    <div className="eyebrow">What we do</div><h2 className="heading" style={{maxWidth:650,margin:"17px 0"}}>Technology designed around your business.</h2><p className="muted" style={{maxWidth:620,lineHeight:1.8,marginBottom:35}}>We bring product thinking, engineering and practical problem-solving together to deliver technology that earns its place in your business.</p>
    <div className="grid-cards">{services.map((s)=><article className="card" key={s.title}><div style={{width:42,height:42,borderRadius:9,background:"#e9f6f4",color:"#168f82",display:"grid",placeItems:"center"}}><s.icon size={21}/></div><h3 style={{fontSize:18,margin:"22px 0 10px"}}>{s.title}</h3><p className="muted" style={{fontSize:14,lineHeight:1.75,margin:0}}>{s.desc}</p></article>)}</div>
   </div></section>
   <section id="products" className="section"><div className="container"><div className="eyebrow">EURABYTE workspace</div><h2 className="heading" style={{margin:"16px 0"}}>Business applications, in one place.</h2><p className="muted" style={{maxWidth:650,lineHeight:1.8}}>Our industry-independent product suite is in development. Create your account to explore the customer workspace.</p><Link href="/dashboard" className="btn btn-dark" style={{marginTop:20}}>Open your workspace <ArrowUpRight size={16}/></Link></div></section>
   <section id="industries" className="section section-soft"><div className="container"><div className="eyebrow">Who we work with</div><h2 className="heading" style={{margin:"16px 0 35px",maxWidth:650}}>Built for teams solving real business problems.</h2><div className="grid-cards">
    {[["Manufacturing & distribution","Streamline inventory, orders, production visibility and reporting."],["Healthcare & professional services","Improve client journeys, appointments, workflows and information access."],["Startups & growing businesses","Build MVPs, strengthen products and extend development capacity."]].map(([t,d])=><div className="card" key={t}><h3 style={{fontSize:18}}>{t}</h3><p className="muted" style={{fontSize:14,lineHeight:1.8}}>{d}</p></div>)}
   </div></div></section>
   <section id="work" className="section"><div className="container"><div className="eyebrow">Experience & capabilities</div><h2 className="heading" style={{margin:"16px 0",maxWidth:650}}>Practical experience across products, platforms and data.</h2><p className="muted" style={{maxWidth:690,lineHeight:1.8}}>Our experience includes healthcare software, financial workflows, business intelligence and API-focused product work. We present project details and client references with permission and respect for confidentiality.</p>
    <div className="grid-cards" style={{marginTop:32}}>{[["Healthcare software","Application design, development, integrations and production support."],["Financial workflows","Business software and reporting for buyer and supplier outstanding visibility."],["Data & API solutions","Analytics, data preparation, API requirements and field-mapping work."]].map(([t,d])=><div className="card" key={t}><div className="eyebrow">Selected experience</div><h3 style={{fontSize:18,margin:"14px 0 8px"}}>{t}</h3><p className="muted" style={{fontSize:14,lineHeight:1.7}}>{d}</p></div>)}</div>
   </div></section>
   <section id="about" className="section section-soft"><div className="container" style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:55,alignItems:"center"}}><div><div className="eyebrow">The EURABYTE approach</div><h2 className="heading" style={{margin:"17px 0"}}>A clear path from idea to impact.</h2><p className="muted" style={{lineHeight:1.8}}>Good software starts with understanding the problem. We work with you to define the right solution, choose suitable technology and guide delivery from discovery through launch.</p></div><div style={{display:"grid",gap:16}}>{[["01","Discover","Understand goals, users and constraints."],["02","Define","Shape scope, priorities and delivery plan."],["03","Build","Develop, review and test in clear milestones."],["04","Deliver","Launch, hand over and support what comes next."]].map(([n,t,d])=><div key={n} style={{display:"flex",gap:17,alignItems:"flex-start"}}><div style={{fontSize:12,color:"#168f82",fontWeight:800,paddingTop:4}}>{n}</div><div><b>{t}</b><p className="muted" style={{fontSize:13,margin:"5px 0 0"}}>{d}</p></div></div>)}</div></div></section>
   <section className="section"><div className="container"><div style={{background:"#101827",color:"white",borderRadius:15,padding:"55px clamp(25px,6vw,70px)",display:"flex",justifyContent:"space-between",alignItems:"center",gap:25,flexWrap:"wrap"}}><div><div style={{color:"#69cbbd",fontSize:11,fontWeight:800,letterSpacing:".15em"}}>LET'S BUILD SOMETHING USEFUL</div><h2 style={{fontSize:"clamp(29px,4vw,43px)",letterSpacing:"-.04em",margin:"14px 0"}}>Have a challenge in mind?</h2><p style={{color:"#b4bdc9",maxWidth:530,lineHeight:1.7,margin:0}}>Tell us what you're trying to achieve. We'll help you explore a practical way forward.</p></div><Link className="btn" href="/contact" style={{background:"#39B6A5",color:"#081b20"}}>Start a conversation <ArrowUpRight size={16} style={{marginLeft:8}}/></Link></div></div></section>
  </main><Footer/>
 </>;
}
