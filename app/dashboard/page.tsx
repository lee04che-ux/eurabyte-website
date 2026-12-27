import {createServerClient} from "@supabase/ssr";
import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import Link from "next/link";
export const dynamic="force-dynamic";
export default async function Dashboard(){
 const jar=await cookies();
 const client=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{cookies:{getAll:()=>jar.getAll()}});
 const {data:{user},error}=await client.auth.getUser();
 if(error||!user)redirect("/login");
 return <main style={{minHeight:"100vh",background:"#f4f7f8"}}><header style={{background:"white",padding:"24px 5%",display:"flex",justifyContent:"space-between",alignItems:"center"}}><Link href="/"><img src="/logo.svg" alt="EURABYTE" width={170}/></Link><form action="/auth/logout" method="post"><button className="btn btn-light">Sign out</button></form></header><div className="container" style={{padding:"48px 0"}}><div className="eyebrow">Your workspace</div><h1 className="heading">Welcome to your dashboard.</h1><p className="muted">{user.email}</p><section className="card" style={{marginTop:32}}><h2>My applications</h2><p className="muted">Product access and subscription management are not yet available in this development version.</p></section></div></main>;
}