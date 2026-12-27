import {createServerClient} from "@supabase/ssr";
import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductArt from "@/components/ProductArt";
import {products} from "@/lib/products";
import {ArrowUpRight,LogOut} from "lucide-react";
import s from "./customer.module.css";
export const dynamic="force-dynamic";
export default async function Dashboard(){
 const jar=await cookies();
 const client=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{cookies:{getAll:()=>jar.getAll()}});
 const {data:{user},error}=await client.auth.getUser();
 if(error||!user||user.is_anonymous)redirect("/login?next=/dashboard");
 const name=typeof user.user_metadata?.full_name==="string"?user.user_metadata.full_name:"Customer";
 return <><Header/><main className={s.main}><div className={s.wrap}>
 <section className={s.hero}><div><span>My account</span><h1>Welcome, {name}.</h1><p>Explore your business applications and manage your EURABYTE account.</p><Link className={s.primary} href="/products">Browse all products <ArrowUpRight size={16}/></Link></div><div className={s.heroTools}><div className={s.heroToolsHead}><strong>Explore your workspace</strong><small>Interactive samples</small></div>{products.slice(0,3).map(p=><Link key={p.slug} href={"/workspace/tools/"+p.slug} className={s.quick}><ProductArt slug={p.slug} className={s.quickImage}/><div><strong>{p.name}</strong><small>{p.title}</small></div><ArrowUpRight size={16}/></Link>)}</div></section>
 <section id="applications" className={s.section}><div className={s.head}><div><h2>My applications</h2><p>Try any of the sample workspaces. No active subscriptions are available in this release.</p></div><Link href="/products">View catalogue ↗</Link></div><div className={s.grid}>{products.map(p=><Link key={p.slug} href={"/workspace/tools/"+p.slug} className={s.card}><ProductArt slug={p.slug} className={s.photo}/><div><small>{p.title}</small><h3>{p.name}</h3><span>Try workspace <ArrowUpRight size={14}/></span></div></Link>)}</div></section>
 <section id="account" className={s.profile}><div><h2>Profile</h2><p>Signed in securely with Google.</p></div><dl><div><dt>Name</dt><dd>{name}</dd></div><div><dt>Email</dt><dd>{user.email}</dd></div><div><dt>Account</dt><dd>Signed in</dd></div></dl><form action="/auth/logout" method="post"><button className={s.secondary} type="submit"><LogOut size={16}/> Sign out</button></form></section>
 </div></main><Footer/></>;
}
