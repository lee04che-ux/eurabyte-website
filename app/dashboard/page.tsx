import Link from "next/link";
import AccountShell from "@/components/AccountShell";
import AccountLegacyRedirect from "@/components/AccountLegacyRedirect";
import ProductArt from "@/components/ProductArt";
import {products,getProduct} from "@/lib/products";
import {requireAccount} from "@/lib/account-server";
import {workspacesFor,sandboxEnabled,rowsFor} from "@/lib/subscription-server";
import {type Workspace,workspaceActive,workspacePath,formatDate} from "@/lib/subscriptions";
import {ArrowRight,ArrowUpRight,Layers3,CheckCircle2,Grid2X2,AlertCircle} from "lucide-react";
import s from "./customer.module.css";
import {moduleFor} from "@/lib/workspace";
import {workspaceDecisions,decisionNames} from "@/lib/workspace-decisions";
export const dynamic="force-dynamic";
export const metadata={title:"Dashboard",robots:{index:false,follow:false}};
export default async function Dashboard(){
 const {client,user,name,email}=await requireAccount("/dashboard");
 let workspaces:Workspace[]=[];let loadFailed=false;
 try{workspaces=await workspacesFor(client,user.id)}catch{loadFailed=true}
 const active=workspaces.filter(workspaceActive);
 const reviewed=active.slice(0,8);
 const queues=await Promise.allSettled(reviewed.map(async w=>{const m=moduleFor(w.product_slug);if(!m)throw Error("Unknown product");return {w,name:m.name,title:decisionNames[m.id],items:workspaceDecisions(m,await rowsFor(client,w))}}));
 const actions=queues.flatMap(q=>q.status==="fulfilled"?q.value.items.map(item=>({item,w:q.value.w,name:q.value.name})):[]);
 const severity={critical:0,high:1,normal:2};
 actions.sort((a,b)=>severity[a.item.severity]-severity[b.item.severity]||(a.item.due||"9999-12-31").localeCompare(b.item.due||"9999-12-31"));
 const queueFailures=queues.filter(q=>q.status==="rejected").length;
 return <AccountShell current="dashboard" name={name} email={email}>
  <AccountLegacyRedirect/>
  <header className={s.pageHead}><div><span className={s.eyebrow}>Your account</span><h1>Dashboard</h1><p>Welcome back, {name}. Pick up where you left off.</p></div><Link className={s.primary} href="/dashboard/applications">Explore applications <ArrowUpRight size={16}/></Link></header>
  {loadFailed?<div className={s.errorState}><AlertCircle size={20}/><div><strong>We couldn’t load your workspaces.</strong><p>Try opening the dashboard again.</p><Link href="/dashboard">Reload dashboard</Link></div></div>:<>
  <div className={s.stats}>
   <Link href="/dashboard/subscriptions?status=active" className={s.stat}><span className={s.statIcon}><CheckCircle2 size={19}/></span><span className={s.statLabel}>Active workspaces</span><strong>{active.length}</strong><span className={s.statAction}>View workspaces <ArrowRight size={14}/></span></Link>
   <Link href="/dashboard/subscriptions" className={s.stat}><span className={s.statIcon}><Layers3 size={19}/></span><span className={s.statLabel}>My subscriptions</span><strong>{workspaces.length}</strong><span className={s.statAction}>Manage subscriptions <ArrowRight size={14}/></span></Link>
   <Link href="/dashboard/applications" className={s.stat}><span className={s.statIcon}><Grid2X2 size={19}/></span><span className={s.statLabel}>Available applications</span><strong>{products.length}</strong><span className={s.statAction}>Browse catalogue <ArrowRight size={14}/></span></Link>
  </div>
  {active.length>0&&<section className={s.section}><div className={s.sectionHead}><div><h2>Business priorities</h2><p>{actions.length} recorded actions across {reviewed.length-queueFailures} reviewed workspaces{active.length>reviewed.length?" (first "+reviewed.length+" active workspaces)":""}. {queueFailures>0?queueFailures+" could not be reviewed.":""}</p></div></div>
 {actions.length?<div className={s.quickList}>{actions.slice(0,8).map(({item,w,name})=><Link key={w.id+":"+item.id} className={s.quickRow} href={workspacePath(w)}><div style={{display:"grid",gap:5}}><span style={{fontSize:11,fontWeight:700,color:item.severity==="critical"?"#a62929":item.severity==="high"?"#93550c":"#52616b"}}>{item.severity.toUpperCase()} · {name}</span><h3>{item.title}</h3><p>{item.record} · {item.reason}</p></div><ArrowUpRight size={18}/></Link>)}</div>:<p>{queueFailures===reviewed.length?"Could not load workspace priorities.":queueFailures?"No actions found in the workspaces reviewed successfully.":"No open exceptions were identified in the reviewed workspaces."}</p>}
 </section>}
 <section className={s.section}><div className={s.sectionHead}><div><h2>Continue working</h2><p>Open any of your active product workspaces.</p></div>{active.length>0&&<Link className={s.textLink} href="/dashboard/subscriptions">View all subscriptions <ArrowRight size={15}/></Link>}</div>
   {active.length? <div className={s.quickList}>{active.slice(0,4).map(w=>{const p=getProduct(w.product_slug);return p?<Link key={w.id} className={s.quickRow} href={workspacePath(w)}><ProductArt slug={p.slug} className={s.quickImage}/><div><h3>{p.name}</h3><p>{w.business_name}</p></div><span className={s.quickUntil}>Until {formatDate(w.period_end)}</span><ArrowUpRight size={18}/></Link>:null})}</div>:<div className={s.empty}><div className={s.emptyIcon}><Layers3 size={25}/></div><h3>No active workspaces</h3><p>Try a product demo and activate your own dedicated workspace when you’re ready.</p><Link className={s.primary} href="/dashboard/applications">Find an application <ArrowRight size={16}/></Link></div>}
  </section>
  </>}
  {sandboxEnabled()&&<div className={s.info}><span className={s.infoDot}/><div><strong>Sandbox billing is enabled</strong><p>Test subscriptions are isolated from live billing. No real charges are made. <Link className={s.textLink} href="/dashboard/billing">View billing <ArrowRight size={14}/></Link></p></div></div>}
 </AccountShell>;
}

