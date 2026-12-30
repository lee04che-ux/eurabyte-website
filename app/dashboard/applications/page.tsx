import Link from "next/link";
import AccountShell from "@/components/AccountShell";
import ApplicationBrowser from "@/components/ApplicationBrowser";
import {requireAccount} from "@/lib/account-server";
import {workspacesFor,trialsFor} from "@/lib/subscription-server";
import {type Workspace,workspaceActive,displayStatus,workspacePath,managePath} from "@/lib/subscriptions";
import {AlertCircle,ArrowUpRight} from "lucide-react";
import s from "../customer.module.css";
export const dynamic="force-dynamic";
export const metadata={title:"Explore applications",robots:{index:false,follow:false}};
export default async function Applications(){
 const {client,user,name,email}=await requireAccount("/dashboard/applications");
 let workspaces:Workspace[]=[];let loadFailed=false;
 try{workspaces=(await Promise.all([workspacesFor(client,user.id),trialsFor(client,user.id)])).flat().sort((a,b)=>Number(workspaceActive(b))-Number(workspaceActive(a)))}catch{loadFailed=true}
 const subscriptions=workspaces.map(w=>({slug:w.product_slug,active:workspaceActive(w),status:w.environment==='trial'?(workspaceActive(w)?'Free trial':'Trial ended'):displayStatus(w),workspace:workspacePath(w),manage:w.environment==='trial'?'/pricing':managePath(w)}));
 return <AccountShell current="applications" name={name} email={email}>
 <header className={s.pageHead}><div><span className={s.eyebrow}>Your account</span><h1>Explore applications</h1><p>Find the tools that fit your business. Try any demo or open a product with an active trial or subscription.</p></div><Link className={s.secondary} href="/products">Public catalogue <ArrowUpRight size={16}/></Link></header>
 {loadFailed&&<div className={s.errorState}><AlertCircle size={20}/><div><strong>Current subscription status is unavailable.</strong><p>You can still browse product details and try demos.</p></div></div>}
 <ApplicationBrowser subscriptions={subscriptions} loadFailed={loadFailed}/>
 </AccountShell>
}
