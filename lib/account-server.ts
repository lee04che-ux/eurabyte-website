import {redirect} from "next/navigation";
import {customerSession} from "./subscription-server";
import type {AccountPath} from "./account-nav";
export async function requireAccount(path:AccountPath){
 const {client,user}=await customerSession();
 if(!user)redirect("/login?next="+encodeURIComponent(path));
 const fullName=user.user_metadata?.full_name;
 const name=typeof fullName==="string"&&fullName.trim()?fullName.trim():user.email?.split("@")[0]||"Customer";
 return {client,user,name,email:user.email||""};
}
