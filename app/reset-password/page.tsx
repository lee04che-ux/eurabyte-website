import {cookies,headers} from "next/headers";
import {redirect,notFound} from "next/navigation";
import {customerSession} from "@/lib/subscription-server";
import {tenantLabel,workspacePath} from "@/lib/subscriptions";
import ResetForm from "./ResetForm";

export const metadata={title:"Reset password",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";
export default async function ResetPassword(){
 const label=tenantLabel(await headers());
 if(!label)notFound();
 const target=workspacePath({subdomain:label});
 const {user}=await customerSession();
 const marker=(await cookies()).get("eb_reset_ready")?.value;
 if(!user||marker!==user.id)redirect("/login?next="+encodeURIComponent(target)+"&error=recovery");
 return <ResetForm target={target} expectedUser={user.id}/>;
}
