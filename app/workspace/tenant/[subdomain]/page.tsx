import {headers} from "next/headers";
import {notFound,redirect} from "next/navigation";
import TrialWorkspace, {WorkspaceSignOut} from "@/components/TrialWorkspace";
import {customerSession,workspaceFor,rowsFor} from "@/lib/subscription-server";
import {workspaceActive,tenantLabel} from "@/lib/subscriptions";
import {moduleFor} from "@/lib/workspace";
export const dynamic="force-dynamic";
export const metadata={title:"My workspace",robots:{index:false,follow:false}};
export default async function Tenant({params}:{params:Promise<{subdomain:string}>}){
 const {subdomain}=await params;
 const label=tenantLabel(await headers());if(label&&label!==subdomain)notFound();
 const {client,user}=await customerSession();if(!user)redirect("/login?next="+encodeURIComponent("/workspace/tenant/"+subdomain));
 const workspace=await workspaceFor(client,user.id,subdomain,true);if(!workspace)return <main style={{maxWidth:640,margin:"12vh auto",padding:32}}><h1>Workspace access unavailable</h1><p>Sign in with the account that owns this subscription.</p><WorkspaceSignOut/></main>;
 if(!workspaceActive(workspace))return <main style={{maxWidth:640,margin:"12vh auto",padding:32}}><h1>Subscription inactive</h1><p>Contact your account owner or EURABYTE support to renew access.</p><WorkspaceSignOut/></main>;
 const module=moduleFor(workspace.product_slug);if(!module)notFound();
 const {data:profile}=await client.from("eb_profiles").select("settings").eq("user_id",user.id).maybeSingle();
 const records=await rowsFor(client,workspace);
 return <TrialWorkspace key={workspace.id} module={module} profile={profile?.settings||{}} workspace={{id:workspace.id,subdomain:workspace.subdomain,businessName:workspace.business_name,environment:workspace.environment}} initialRows={records}/>;
}
