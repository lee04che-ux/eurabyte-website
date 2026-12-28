import {cookies,headers} from "next/headers";
import {redirect,notFound} from "next/navigation";
import {customerSession} from "@/lib/subscription-server";
import {tenantLabel,workspacePath} from "@/lib/subscriptions";
import ResetForm from "./ResetForm";
import {tenantFromPath} from "@/lib/auth-origin.mjs";
import {safeReturnTo} from "@/lib/return-to";

export const metadata={title:"Reset password",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";
export default async function ResetPassword({searchParams}:{searchParams:Promise<{next?:string|string[]}>}){
 const query=await searchParams;
 const targetPath=safeReturnTo(typeof query.next==="string"?query.next:null);
 const label=tenantLabel(await headers())??tenantFromPath(targetPath);
 if(!label)notFound();
 const target=workspacePath({subdomain:label});
 const {user}=await customerSession();
 const marker=(await cookies()).get("eb_reset_ready")?.value;
 if(!user||marker!==user.id)redirect("/login?next="+encodeURIComponent(target)+"&error=recovery");
 return <ResetForm target={target} expectedUser={user.id}/>;
}
