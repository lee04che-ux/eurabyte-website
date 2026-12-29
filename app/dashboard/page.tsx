import Link from "next/link";
import AccountShell from "@/components/AccountShell";
import AccountLegacyRedirect from "@/components/AccountLegacyRedirect";
import ProductArt from "@/components/ProductArt";
import {products,getProduct} from "@/lib/products";
import {requireAccount} from "@/lib/account-server";
import {workspacesFor,workspaceEnvironment} from "@/lib/subscription-server";
import {type Workspace,workspaceActive,workspacePath,formatDate} from "@/lib/subscriptions";
import {ArrowRight,ArrowUpRight,Layers3,CheckCircle2,Grid2X2,AlertCircle} from "lucide-react";
import s from "./customer.module.css";
export const dynamic="force-dynamic";
export const metadata={title:"Dashboard",robots:{index:false,follow:false}};
export default async function Dashboard(){
 const {client,user,name,email}=await requireAccount("/dashboard");
 let workspaces:Workspace[]=[];let loadFailed=false;
 try{workspaces=await workspacesFor(client,user.id)}catch{loadFailed=true}
 const {data:trials}=await client.from("product_workspaces").select("*").eq("user_id",user.id).eq("environment","trial");
 const active=workspaces.filter(workspaceActive);
 return <AccountShell current="dashboard" name={name} email={email}>
  <AccountLegacyRedirect/>{!!trials?.length&&<section className={s.panel}><h2>Product trials</h2>{(trials as Workspace[]).map(t=><p key={t.id}><Link href={workspaceActive(t)?workspacePath(t):"/pricing"}>{getProduct(t.product_slug)?.name} · {workspaceActive(t)?"Open trial until "+formatDate(t.period_end):"Trial ended · view plans"} ↗</Link></p>)}</section>}
  <header className={s.pageHead}><div><span className={s.eyebrow}>Your account</span><h1>Dashboard</h1><p>Welcome back, {name}. Pick up where you left off.</p></div><Link className={s.primary} href="/dashboard/applications">Explore applications <ArrowUpRight size={16}/></Link></header>
  {loadFailed?<div className={s.errorState}><AlertCircle size={20}/><div><strong>We couldn’t load your workspaces.</strong><p>Try opening the dashboard again.</p><Link href="/dashboard">Reload dashboard</Link></div></div>:<>
  <div className={s.stats}>
   <Link href="/dashboard/subscriptions?status=active" className={s.stat}><span className={s.statIcon}><CheckCircle2 size={19}/></span><span className={s.statLabel}>Active workspaces</span><strong>{active.length}</strong><span className={s.statAction}>View workspaces <ArrowRight size={14}/></span></Link>
   <Link href="/dashboard/subscriptions" className={s.stat}><span className={s.statIcon}><Layers3 size={19}/></span><span className={s.statLabel}>My subscriptions</span><strong>{workspaces.length}</strong><span className={s.statAction}>Manage subscriptions <ArrowRight size={14}/></span></Link>
   <Link href="/dashboard/applications" className={s.stat}><span className={s.statIcon}><Grid2X2 size={19}/></span><span className={s.statLabel}>Available applications</span><strong>{products.length}</strong><span className={s.statAction}>Browse catalogue <ArrowRight size={14}/></span></Link>
  </div>
  <section className={s.section}><div className={s.sectionHead}><div><h2>Continue working</h2><p>Open any of your active product workspaces.</p></div>{active.length>0&&<Link className={s.textLink} href="/dashboard/subscriptions">View all subscriptions <ArrowRight size={15}/></Link>}</div>
   {active.length? <div className={s.quickList}>{active.slice(0,4).map(w=>{const p=getProduct(w.product_slug);return p?<Link key={w.id} className={s.quickRow} href={workspacePath(w)}><ProductArt slug={p.slug} className={s.quickImage}/><div><h3>{p.name}</h3><p>{w.business_name}</p></div><span className={s.quickUntil}>Until {formatDate(w.period_end)}</span><ArrowUpRight size={18}/></Link>:null})}</div>:<div className={s.empty}><div className={s.emptyIcon}><Layers3 size={25}/></div><h3>No active workspaces</h3><p>Try a product demo and activate your own dedicated workspace when you’re ready.</p><Link className={s.primary} href="/dashboard/applications">Find an application <ArrowRight size={16}/></Link></div>}
  </section>
  </>}
  {workspaceEnvironment()!=="live"&&<div className={s.info}><span className={s.infoDot}/><div><strong>Sandbox billing is enabled</strong><p>Test subscriptions are isolated from live billing. No real charges are made. <Link className={s.textLink} href="/dashboard/billing">View billing <ArrowRight size={14}/></Link></p></div></div>}
 </AccountShell>;
}
