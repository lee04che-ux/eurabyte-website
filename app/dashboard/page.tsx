import {createServerClient} from "@supabase/ssr";
import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {ArrowUpRight,UserRound,LayoutGrid,LogOut} from "lucide-react";
import s from "../home.module.css";
export const dynamic="force-dynamic";
export default async function Dashboard(){
 const jar=await cookies();
 const client=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{cookies:{getAll:()=>jar.getAll()}});
 const {data:{user},error}=await client.auth.getUser();
 if(error||!user)redirect("/login");
 const name=typeof user.user_metadata?.full_name==="string"?user.user_metadata.full_name:"Customer";
 return <><Header/><main className={s.studio}><section className={s.hero}><div className={s.wrap}><div className={s.eyebrow}>EURABYTE / Your account</div><h1>Welcome, <em>{name}.</em></h1><div className={s.heroFoot}><p>Manage your account and explore your business applications without leaving the website.</p><div className={s.actions}><Link className={s.primary} href="/products">Browse products <ArrowUpRight size={18}/></Link></div></div></div></section><section id="applications" className={s.section}><div className={s.wrap+" "+s.split}><div><LayoutGrid size={28}/><h2>My applications</h2></div><div><p>Product trials and subscriptions are not yet released. Explore the public catalogue for planned applications.</p><Link className={s.textlink} href="/products">View catalogue <ArrowUpRight size={16}/></Link></div></div></section><section id="account" className={s.section}><div className={s.wrap+" "+s.split}><div><UserRound size={28}/><h2>Profile</h2></div><div className={s.rows}><div className={s.row}><small>01</small><div><h3>Name</h3><p>{name}</p></div></div><div className={s.row}><small>02</small><div><h3>Email address</h3><p style={{overflowWrap:"anywhere"}}>{user.email}</p></div></div><div className={s.row}><small>03</small><div><h3>Account status</h3><p>Signed in</p></div></div><form action="/auth/logout" method="post" style={{marginTop:24}}><button className={s.primary} type="submit"><LogOut size={18}/> Sign out</button></form></div></div></section></main><Footer/></>;
}