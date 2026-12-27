import {createServerClient} from "@supabase/ssr";
import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import {LayoutDashboard,LayoutGrid,LifeBuoy,LogOut,ArrowUpRight,Package,UserRound} from "lucide-react";
import styles from "./dashboard.module.css";
export const dynamic="force-dynamic";
export default async function Dashboard(){
 const jar=await cookies();
 const client=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{cookies:{getAll:()=>jar.getAll()}});
 const {data:{user},error}=await client.auth.getUser();
 if(error||!user)redirect("/login");
 const name=typeof user.user_metadata?.full_name==="string"?user.user_metadata.full_name.split(" ")[0]:"there";
 return <><Header/><main className={styles.shell}><aside className={styles.sidebar}><Link href="/" className={styles.brand}><img src="/logo.svg" alt="EURABYTE" width={160}/></Link><span className={styles.label}>WORKSPACE</span><nav className={styles.nav} aria-label="Workspace"><Link href="/dashboard" aria-current="page"><LayoutDashboard size={19}/> Overview</Link><Link href="/products">Product catalogue</Link><a href="#applications"><LayoutGrid size={19}/> My applications</a><a href="#account"><UserRound size={19}/> Account</a></nav><div className={styles.bottom}><a href="mailto:contactus@eurabyte.com"><LifeBuoy size={19}/> Help & support</a><form action="/auth/logout" method="post"><button><LogOut size={19}/> Sign out</button></form></div></aside><div className={styles.content}><header className={styles.top}><span>Workspace / Overview</span><a href="#account" className={styles.avatar} aria-label="Your account">{(user.email||"U").charAt(0).toUpperCase()}</a></header><div className={styles.body}><section className={styles.welcome}><div><span className={styles.label}>YOUR WORKSPACE</span><h1>Welcome, {name}.</h1><p>Manage your EURABYTE account and applications in one place.</p></div><Link href="/" className={styles.secondary}>Visit website <ArrowUpRight size={16}/></Link></section><section id="applications" className={styles.card}><div className={styles.cardhead}><div><h2>My applications</h2><p>Your business software workspace.</p></div><LayoutGrid size={22}/></div><div className={styles.empty}><div className={styles.icon}><Package size={28}/></div><h3>Applications are coming soon</h3><p>Product access and subscription management are still in development. Your account is ready.</p><Link href="/products" className={styles.primary}>Browse products <ArrowUpRight size={16}/></Link></div></section><section id="account" className={styles.card}><div className={styles.cardhead}><div><h2>Account details</h2><p>Information from your authenticated account.</p></div><UserRound size={22}/></div><div className={styles.account}><div><span>Email address</span><strong>{user.email}</strong></div><div><span>Account status</span><strong>Signed in</strong></div></div></section><footer className={styles.footer}>EURABYTE · Customer workspace <span>Development preview</span></footer></div></div></main></>;
}
