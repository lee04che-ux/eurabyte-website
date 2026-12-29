import BusinessSettings from "@/components/BusinessSettings";
import Link from "next/link";
import AccountShell from "@/components/AccountShell";
import {requireAccount} from "@/lib/account-server";
import {UserRound,ShieldCheck,LogOut,Mail,LifeBuoy,ArrowUpRight} from "lucide-react";
import s from "../customer.module.css";
export const dynamic="force-dynamic";
export const metadata={title:"Profile",robots:{index:false,follow:false}};
export default async function Profile(){
 const {client,user,name,email}=await requireAccount("/dashboard/profile");
 const {data}=await client.from("eb_profiles").select("settings").eq("user_id",user.id).maybeSingle();
 const verified=!!user.email_confirmed_at;
 return <AccountShell current="profile" name={name} email={email}>
  <header className={s.pageHead}><div><span className={s.eyebrow}>Your account</span><h1>Profile</h1><p>View your account information and sign-in details.</p></div></header>
  <section className={s.panel}><div className={s.panelHeading}><UserRound size={20}/><h2>Personal information</h2></div>
   <div className={s.profileIdentity}><span className={s.profileAvatar}>{name.charAt(0).toUpperCase()}</span><div><h3>{name}</h3><p>{email}</p></div></div>
   <dl className={s.profileList}><div><dt><UserRound size={16}/> Name</dt><dd>{name}</dd></div><div><dt><Mail size={16}/> Email address</dt><dd>{email||"Not provided"}{verified&&<span className={s.activePill}>Verified</span>}</dd></div></dl>
   <p className={s.helpNote}>Your name and email are provided by your sign-in account. Contact support if they need to be updated.</p>
  </section>
  <section className={s.panel}><div className={s.panelHeading}><ShieldCheck size={20}/><h2>Account security</h2></div>
   <dl className={s.profileList}><div><dt>Sign-in method</dt><dd>Google authentication</dd></div><div><dt>Session status</dt><dd><span className={s.activePill}>Signed in</span></dd></div></dl>
   <div className={s.profileFooter}><p>Sign out when you are ready to end your session.</p><form action="/auth/logout" method="post"><button type="submit" className={s.secondary}><LogOut size={17}/> Sign out</button></form></div>
  </section>
  <BusinessSettings initial={data?.settings||{}} owner={user.id}/><div className={s.profileSupport}><a href="mailto:contactus@eurabyte.com"><LifeBuoy size={17}/> Contact support</a><Link href="/privacy">Privacy policy <ArrowUpRight size={15}/></Link></div>
 </AccountShell>
}
