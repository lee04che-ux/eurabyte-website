import {headers} from "next/headers";
import {tenantLabel,workspacePath} from "@/lib/subscriptions";
import Header from "@/components/Header";
import LoginForm from "./LoginForm";
import {getProduct} from "@/lib/products";
import {safeReturnTo} from "@/lib/return-to";
export const metadata={title:"Sign in",robots:{index:false,follow:false}};
export default async function LoginPage({searchParams}:{searchParams:Promise<{next?:string|string[];error?:string|string[]}>}){
 const query=await searchParams;
 const label=tenantLabel(await headers());
 const tenant=!!label;
 const target=label?workspacePath({subdomain:label}):safeReturnTo(typeof query.next==="string"?query.next:null);
 const product=target.startsWith("/workspace/tools/")?getProduct(target.slice("/workspace/tools/".length)):target.startsWith("/checkout/")?getProduct(target.slice("/checkout/".length)):undefined;
 return <>{!tenant&&<Header/>}<LoginForm tenant={tenant} target={target} product={product?{slug:product.slug,name:product.name,title:product.title}:undefined} initialError={typeof query.error==="string"}/></>;
}
