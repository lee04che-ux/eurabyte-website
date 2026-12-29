"use client";
import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import {usePathname} from "next/navigation";
import {accountPages,currentAccountPage} from "@/lib/account-nav";
import {supabaseBrowser} from "@/lib/supabaseBrowser";
import {UserRound,ChevronDown,Menu,LayoutDashboard,LogOut,Layers3,ReceiptText,Grid2X2} from "lucide-react";
import styles from "./Header.module.css";
const accountIcons={dashboard:LayoutDashboard,subscriptions:Layers3,billing:ReceiptText,applications:Grid2X2,profile:UserRound};
export default function Header(){
 const pathname=usePathname();const accountMenu=useRef<HTMLDetailsElement>(null);const activePage=currentAccountPage(pathname);
 useEffect(()=>{if(accountMenu.current)accountMenu.current.open=false},[pathname]);
 const closeMenu=()=>{if(accountMenu.current)accountMenu.current.open=false};
 const [email,setEmail]=useState<string|null>(null);
 useEffect(()=>{let active=true;try{const client=supabaseBrowser();client.auth.getUser().then(({data})=>{if(active)setEmail(data.user&&!data.user.is_anonymous?data.user.email??null:null);}).catch(()=>{});const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>{if(active)setEmail(session?.user&&!session.user.is_anonymous?session.user.email??null:null);});return()=>{active=false;subscription.unsubscribe();};}catch{return()=>{active=false;};}},[]);
 return <header className={styles.header}><div className={styles.inner}><Link href="/" aria-label="EURABYTE home" className={styles.logo}><img src="/favicon.svg?v=folded-e" alt="" width={24}/><span>EURABYTE</span></Link><nav className={styles.nav} aria-label="Main navigation"><a href="/#services">Services</a><a href="/products">Products</a><a href="/pricing">Pricing</a><a href="/#work">Our work</a><a href="/#about">About</a></nav><div className={styles.actions}><Link href="/contact" className={styles.contact}>Let's talk ↗</Link>{email?<details className={styles.dropdown} ref={accountMenu}><summary aria-label="Account menu"><span className={styles.avatar}>{email.charAt(0).toUpperCase()}</span><span className={styles.accountLabel}>My account</span><ChevronDown size={15}/></summary><div className={styles.pop}><small>{email}</small>{accountPages.map(page=>{const Icon=accountIcons[page.id];return <Link key={page.id} href={page.href} onClick={closeMenu} aria-current={activePage===page.id?"page":undefined} className={activePage===page.id?styles.active:undefined}><Icon size={16}/> {page.label}</Link>})}<form action="/auth/logout" method="post"><button><LogOut size={16}/> Sign out</button></form></div></details>:<Link href="/login" className={styles.signin}><UserRound size={17}/> Sign in</Link>}<details className={styles.mobile}><summary aria-label="Navigation menu"><Menu size={22}/></summary><nav className={styles.pop}><a href="/#services">Services</a><a href="/products">Products</a><a href="/pricing">Pricing</a><a href="/#work">Our work</a><a href="/#about">About</a><Link href="/contact">Contact</Link></nav></details></div></div></header>;
}
