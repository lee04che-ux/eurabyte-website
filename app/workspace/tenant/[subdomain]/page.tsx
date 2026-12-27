import {notFound,redirect} from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TrialWorkspace from "@/components/TrialWorkspace";
import {customerSession,workspaceFor,rowsFor} from "@/lib/subscription-server";
import {workspaceActive,managePath} from "@/lib/subscriptions";
import {moduleFor} from "@/lib/workspace";
export const dynamic="force-dynamic";
export const metadata={title:"My workspace",robots:{index:false,follow:false}};
export default async function Tenant({params}:{params:Promise<{subdomain:string}>}){
 const {subdomain}=await params;
 const {client,user}=await customerSession();if(!user)redirect("/login?next="+encodeURIComponent("/workspace/tenant/"+subdomain));
 const workspace=await workspaceFor(client,user.id,subdomain);if(!workspace)notFound();
 if(!workspaceActive(workspace))redirect(managePath(workspace));
 const module=moduleFor(workspace.product_slug);if(!module)notFound();
 const records=await rowsFor(client,workspace);
 return <><Header/><TrialWorkspace key={workspace.id} module={module} workspace={{subdomain:workspace.subdomain,businessName:workspace.business_name,environment:workspace.environment}} initialRows={records}/><Footer/></>;
}
