import {notFound,redirect} from "next/navigation";
import {cookies} from "next/headers";
import {createServerClient} from "@supabase/ssr";
import {moduleFor} from "@/lib/workspace";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TrialWorkspace from "@/components/TrialWorkspace";

export const dynamic="force-dynamic";
export const metadata={title:"Product trial",robots:{index:false,follow:false}};
export default async function Page({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;
 const module=moduleFor(slug);
 if(!module)notFound();
 const jar=await cookies();
 const client=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{cookies:{getAll:()=>jar.getAll()}});
 const {data:{user},error}=await client.auth.getUser();
 if(error||!user||user.is_anonymous)redirect("/login?next="+encodeURIComponent("/workspace/tools/"+slug));
 return <><Header/><TrialWorkspace key={slug} module={module}/><Footer/></>;
}
