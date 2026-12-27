"use client";
import {useEffect,useRef,useState} from "react";
import { ArrowRight, ArrowUpRight, Check, CheckCircle2, ChevronRight, CirclePlay, Code2, Database, GitBranch, Inbox, Layers, Mail, Pause, RotateCcw, Send, Workflow, Zap } from "lucide-react";
import Link from "next/link";

const stages = [
 {name:"Capture",detail:"New export enquiry",icon:Inbox,caption:"Collect what matters.",code:"enquiry.created"},
 {name:"Connect",detail:"Assigned to sales",icon:GitBranch,caption:"Route it to the right place.",code:"owner.assigned"},
 {name:"Automate",detail:"Follow-up is ready",icon:Zap,caption:"Keep work moving.",code:"followup.queued"},
 {name:"Deliver",detail:"Ready for action",icon:CheckCircle2,caption:"See the outcome.",code:"workflow.completed"},
];
export function SignalStage(){
 const [step,setStep]=useState(0);
 const [playing,setPlaying]=useState(true);
 const host=useRef<HTMLDivElement>(null);
 useEffect(()=>{const m=window.matchMedia("(prefers-reduced-motion: reduce)");if(m.matches)setPlaying(false);},[]);
 useEffect(()=>{if(!playing)return;const time=window.setInterval(()=>setStep(s=>(s+1)%4),1700);return()=>window.clearInterval(time)},[playing]);
 function move(e:React.PointerEvent<HTMLDivElement>){
  if(window.matchMedia("(prefers-reduced-motion: reduce)").matches || e.pointerType==="touch")return;
  const r=e.currentTarget.getBoundingClientRect();e.currentTarget.style.setProperty("--mx",((e.clientX-r.left)/r.width-.5)*10+"deg");e.currentTarget.style.setProperty("--my",((e.clientY-r.top)/r.height-.5)*-8+"deg")
 }
 return <div ref={host} className="signal-stage" data-step={step} data-playing={playing} onPointerMove={move} onPointerLeave={e=>{e.currentTarget.style.setProperty("--mx","0deg");e.currentTarget.style.setProperty("--my","0deg")}}>
  <div className="stage-toolbar"><div className="stage-caption"><span className="stage-indicator"/> Workflow in motion</div><div className="stage-modes"><button type="button" aria-label={playing?"Pause workflow":"Play workflow"} onClick={()=>setPlaying(v=>!v)}>{playing?<Pause size={15}/>:<CirclePlay size={15}/>}</button><button type="button" aria-label="Restart workflow" onClick={()=>{setStep(0);setPlaying(true)}}><RotateCcw size={15}/></button></div></div>
  <div className="machine" aria-label="Illustrative enquiry management workflow">
   <div className="machine-grid" aria-hidden="true"/>
   <div className="machine-rail" aria-hidden="true"><div className="rail-fill"/><span className="rail-signal"/></div>
   <div className="machine-steps">
    {stages.map(({name,icon:Icon,detail},i)=><button key={name} type="button" className={"machine-node "+(i===step?"active":i<step?"done":"")} aria-pressed={step===i} onClick={()=>{setStep(i);setPlaying(false)}}><span className="node-icon"><Icon size={22} strokeWidth={1.7}/></span><span className="node-copy"><b>{name}</b><small>{detail}</small></span><span className="node-end">{i<step?<Check size={16}/>:i===step?<span className="node-pulse"/>:<ChevronRight size={15}/>}</span></button>)}
   </div>
   <div className="machine-outcome">
    <div className="machine-mark"><img src="/brand-mark-transparent.svg" alt="EURABYTE" width={42} height={42}/><span>Connecting the dots.</span></div>
    <div className="outcome-main"><div className="outcome-content" key={step}><span className="outcome-label">{stages[step].name}</span><strong>{stages[step].caption}</strong><p>{stages[step].detail}</p></div><div className="outcome-icon">{(()=>{const Icon=stages[step].icon;return <Icon size={36} strokeWidth={1.35}/>})()}</div></div>
    <div className="outcome-footer"><span className="code-dot"/><code>{stages[step].code}</code><span className="outcome-count">0{step+1}/04</span></div>
   </div>
  </div>
  <div className="stage-bottom"><span>Illustrative workflow · select any step</span><button type="button" className="stage-next" onClick={()=>{setPlaying(false);setStep(s=>(s+1)%4)}}>Next step <ArrowRight size={14}/></button></div>
 </div>
}

const serviceData=[
 {verb:"Build.",name:"Custom applications",detail:"Web and mobile applications, customer portals and internal tools made for the way your business operates.",deliverables:["Web apps","Mobile apps","Customer portals"],service:"Custom software development",icon:Code2},
 {verb:"Connect.",name:"Business systems & integrations",detail:"Bring orders, inventory, customers and teams together. Connect existing software or build a better system from scratch.",deliverables:["ERP / CRM","API integrations","Dashboards"],service:"API integration",icon:Layers},
 {verb:"Automate.",name:"Workflow automation",detail:"Remove repetitive tasks, improve visibility and help your team act on the right information at the right time.",deliverables:["Process automation","AI assistants","Reporting"],service:"AI and workflow automation",icon:Workflow}
];

function ServiceIllustration({active}:{active:number}){
 if(active===0)return <div className="service-visual app-build" key="build">
  <div className="mini-browser"><div className="mini-browser-bar"><span/><span/><span/><b>Customer portal</b></div><div className="mini-app"><div className="mini-app-side"><span className="mini-brand"><img src="/brand-mark-transparent.svg" width={30} height={30} alt=""/></span><span/><span/><span/></div><div className="mini-app-main"><div className="mini-app-heading">Your orders <span>View all ↗</span></div><div className="mini-stat"><b>Orders</b><span>In progress</span><span className="mini-stat-graphic"><i/><i/><i/><i/><i/></span></div>{["Order received","In production","Ready to ship"].map((t,i)=><div className="mini-order" key={t}><span>0{i+1}</span><b>{t}</b><Check size={14}/></div>)}</div></div></div>
  <div className="mini-phone"><span className="phone-notch"/><img src="/brand-mark-transparent.svg" width={26} height={26} alt=""/><strong>Track your order.</strong><span className="phone-progress"/><span className="phone-check"><Check size={13}/> Order received</span><div className="phone-button">View status</div></div>
 </div>
 if(active===1)return <div className="service-visual integration-visual" key="connect"><div className="integration-hub"><img src="/brand-mark-transparent.svg" width={45} height={45} alt=""/><b>Connected system</b></div><div className="integration-nodes">{[{text:"CRM",icon:Inbox},{text:"ERP",icon:Database},{text:"Store",icon:Layers},{text:"Analytics",icon:GitBranch}].map(({text,icon:Icon},i)=><div className={"integration-node i-"+i} key={text}><Icon size={23}/><span>{text}</span></div>)}</div><div className="integration-track t1"/><div className="integration-track t2"/><div className="integration-track t3"/><div className="integration-track t4"/></div>
 return <div className="service-visual automation-visual" key="automate">{[{text:"New inquiry",icon:Mail},{text:"Assign owner",icon:GitBranch},{text:"Prepare follow-up",icon:Send},{text:"Update status",icon:CheckCircle2}].map(({text,icon:Icon},i)=><div className={"automation-node auto-"+i} key={text}><span><Icon size={21}/></span><b>{text}</b><Check size={16} className="automation-check"/></div>)}<div className="automation-rail"/></div>
}
export function MotionServices(){
 const [active,setActive]=useState(0);const item=serviceData[active];
 return <section id="services" className="motion-services"><div className="container">
  <div className="motion-section-heading reveal"><p className="agency-eyebrow">What we do</p><h2>Three ways to<br/><span>move forward.</span></h2><p>Build the right tool. Connect the right systems. Let the repetitive work happen automatically.</p></div>
  <div className="service-experience reveal">
   <div className="motion-service-tabs">{serviceData.map(({verb,name,icon:Icon},i)=><button key={name} type="button" aria-pressed={active===i} onClick={()=>setActive(i)}><span><Icon size={22} strokeWidth={1.6}/></span><div><strong>{verb}</strong><small>{name}</small></div><ArrowUpRight size={22}/></button>)}</div>
   <div className="motion-service-detail"><div className="service-illustration"><ServiceIllustration active={active}/></div><div className="service-detail-copy" key={active}><h3>{item.name}</h3><p>{item.detail}</p><div className="deliverables">{item.deliverables.map(v=><span key={v}>{v}</span>)}</div><Link href={"/contact?service="+encodeURIComponent(item.service)} className="service-detail-link">Discuss this project <ArrowUpRight size={17}/></Link></div></div>
  </div>
 </div></section>
}

export function MotionController(){
 useEffect(()=>{
  const prefers=window.matchMedia("(prefers-reduced-motion: reduce)");
  if(prefers.matches)return;
  document.documentElement.classList.add("motion-enabled");
  const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add("is-visible");observer.unobserve(e.target)}}),{threshold:0.13,rootMargin:"0px 0px -25px 0px"});
  document.querySelectorAll(".reveal").forEach(n=>observer.observe(n));
  let raf=0;const update=()=>{raf=0;const max=document.documentElement.scrollHeight-innerHeight;document.documentElement.style.setProperty("--page-progress",max>0?Math.min(1,scrollY/max).toString():"0"); const hero=document.querySelector<HTMLElement>(".motion-hero");if(hero){hero.style.setProperty("--scroll-shift",Math.min(scrollY,600)*.18+"px")}};
  const schedule=()=>{if(!raf)raf=requestAnimationFrame(update)};update();window.addEventListener("scroll",schedule,{passive:true});window.addEventListener("resize",schedule);
  return()=>{observer.disconnect();window.removeEventListener("scroll",schedule);window.removeEventListener("resize",schedule);if(raf)cancelAnimationFrame(raf);document.documentElement.classList.remove("motion-enabled");}
 },[]);
 return <div className="scroll-progress" aria-hidden="true"/>;
}
