import {headers} from "next/headers";
import {tenantLabel,workspacePath} from "@/lib/subscriptions";
import Header from "@/components/Header";
import LoginForm from "./LoginForm";
import {getProduct,products} from "@/lib/products";
import {safeReturnTo} from "@/lib/return-to";
import {tenantFromPath} from "@/lib/auth-origin.mjs";

export const metadata={title:"Sign in",robots:{index:false,follow:false}};

// This is display-only context from the public URL, never a workspace lookup or an access check.
function tenantBrand(label:string){
 const base=label.replace(/-[a-f0-9]{16}$/,"");
 const product=[...products].sort((a,b)=>b.slug.length-a.slug.length).find(p=>base.endsWith("-"+p.slug));
 if(!product)return {};
 const business=base.slice(0,-product.slug.length-1).split("-").filter(Boolean).map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(" ");
 return {product,business:business||undefined};
}
export default async function LoginPage({searchParams}:{searchParams:Promise<{next?:string|string[];error?:string|string[]}>}){
 const query=await searchParams;
 const label=tenantLabel(await headers());
 const target=label?workspacePath({subdomain:label}):safeReturnTo(typeof query.next==="string"?query.next:null);
 const workspaceLabel=label??tenantFromPath(target);
 const tenant=!!workspaceLabel;
 const brand=workspaceLabel?tenantBrand(workspaceLabel):undefined;
 const product=brand?.product??(target.startsWith("/workspace/tools/")?getProduct(target.slice("/workspace/tools/".length)):target.startsWith("/checkout/")?getProduct(target.slice("/checkout/".length)):undefined);
 return <>{!tenant&&<Header/>}<LoginForm tenant={tenant} target={target} business={brand?.business} product={product?{slug:product.slug,name:product.name,title:product.title}:undefined} initialError={typeof query.error==="string"}/></>;
}
