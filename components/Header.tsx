"use client";
import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import {usePathname} from "next/navigation";
import {accountPages,currentAccountPage} from "@/lib/account-nav";
import {supabaseBrowser} from "@/lib/supabaseBrowser";
import {UserRound,ChevronDown,Menu,X,LayoutDashboard,LogOut,Layers3,ReceiptText,Grid2X2} from "lucide-react";
import styles from "./Header.module.css";
const accountIcons={dashboard:LayoutDashboard,subscriptions:Layers3,billing:ReceiptText,applications:Grid2X2,profile:UserRound};
export default function Header(){
 const [email,setEmail]=useState<string|null>(null);
 const pathname=usePathname();const accountMenu=useRef<HTMLDetailsElement>(null);const mobileMenu=useRef<HTMLDetailsElement>(null);
 const activePage=currentAccountPage(pathname);
 useEffect(()=>{
  const menus=[accountMenu.current,mobileMenu.current];
  const close=(event?:Event)=>{
   for(const menu of menus)if(menu?.open&&!(event?.target instanceof Node&&menu.contains(event.target)))menu.open=false;
  };
  const escape=(e:KeyboardEvent)=>{
   if(e.key!=="Escape")return;
   for(const menu of menus)if(menu?.open){menu.open=false;menu.querySelector("summary")?.focus()}
  };
  close();
  document.addEventListener("pointerdown",close);
  document.addEventListener("focusin",close);
  document.addEventListener("keydown",escape);
  return ()=>{document.removeEventListener("pointerdown",close);document.removeEventListener("focusin",close);document.removeEventListener("keydown",escape)};
 },[pathname,email]);
 const closeMenu=()=>{if(accountMenu.current)accountMenu.current.open=false};
 
 useEffect(()=>{let active=true;try{const client=supabaseBrowser();client.auth.getUser().then(({data})=>{if(active)setEmail(data.user&&!data.user.is_anonymous?data.user.email??null:null);}).catch(()=>{});const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>{if(active)setEmail(session?.user&&!session.user.is_anonymous?session.user.email??null:null);});return()=>{active=false;subscription.unsubscribe();};}catch{return()=>{active=false;};}},[]);
 return <header className={styles.header}><div className={styles.inner}><Link href="/" aria-label="EURABYTE home" className={styles.logo}><img src="/favicon.svg?v=folded-e" alt="" width={24}/><span>EURABYTE</span></Link><nav className={styles.nav} aria-label="Main navigation"><a href="/#services">Services</a><a href="/products">Products</a><a href="/pricing">Pricing</a><a href="/#work">Our work</a><a href="/#about">About</a></nav><div className={styles.actions}><Link href="/contact" className={styles.contact}>Let's talk ↗</Link>{email?<details className={styles.dropdown} ref={accountMenu}><summary aria-label="Account menu"><span className={styles.avatar}>{email.charAt(0).toUpperCase()}</span><span className={styles.accountLabel}>My account</span><ChevronDown size={15}/></summary><div className={styles.pop}><small>{email}</small>{accountPages.map(page=>{const Icon=accountIcons[page.id];return <Link key={page.id} href={page.href} onClick={closeMenu} aria-current={activePage===page.id?"page":undefined} className={activePage===page.id?styles.active:undefined}><Icon size={16}/> {page.label}</Link>})}<form action="/auth/logout" method="post"><button><LogOut size={16}/> Sign out</button></form></div></details>:<Link href="/login" className={styles.signin}><UserRound size={17}/> Sign in</Link>}<details ref={mobileMenu} className={styles.mobile}><summary aria-label="Navigation menu"><Menu size={22}/><X size={22}/></summary><nav aria-label="Mobile navigation" className={styles.pop} onClick={()=>{if(mobileMenu.current)mobileMenu.current.open=false}}><a href="/#services">Services</a><a href="/products">Products</a><a href="/pricing">Pricing</a><a href="/#work">Our work</a><a href="/#about">About</a><Link href="/contact">Contact</Link></nav></details></div></div></header>;
}
