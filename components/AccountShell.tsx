import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {LayoutDashboard,Layers3,ReceiptText,Grid2X2,UserRound,LogOut,ChevronRight} from "lucide-react";
import {accountPages,type AccountPageId} from "@/lib/account-nav";
import s from "@/app/dashboard/customer.module.css";

const icons={dashboard:LayoutDashboard,subscriptions:Layers3,billing:ReceiptText,applications:Grid2X2,profile:UserRound};
export default function AccountShell({current,name,email,children}:{current:AccountPageId;name:string;email:string;children:React.ReactNode}){
 return <><Header/><main className={s.main}><div className={s.shell}>
 <aside className={s.sidebar}>
  <Link className={s.accountIdentity} href="/dashboard/profile"><span className={s.avatar}>{(name||email||"C").charAt(0).toUpperCase()}</span><span><strong>{name}</strong><small>{email||"EURABYTE account"}</small></span></Link>
  <nav aria-label="Account navigation" className={s.accountNav}>
   {accountPages.map(item=>{const Icon=icons[item.id];const active=current===item.id;return <Link key={item.id} aria-label={item.label} data-short={({dashboard:"Home",subscriptions:"Plans",billing:"Billing",applications:"Apps",profile:"Profile"})[item.id]} href={item.href} className={active?s.navActive:s.navLink} aria-current={active?"page":undefined}><Icon size={18}/><span>{item.label}</span>{active&&<ChevronRight className={s.navChevron} size={15}/>}</Link>})}
  </nav>
  <form className={s.logoutForm} action="/auth/logout" method="post"><button type="submit"><LogOut size={17}/> Sign out</button></form>
 </aside>
 <section className={s.content}>{children}</section>
 </div></main><Footer/></>;
}
