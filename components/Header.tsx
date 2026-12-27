"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {supabaseBrowser} from "@/lib/supabaseBrowser";
import {UserRound,ChevronDown,Menu,LayoutDashboard,LogOut} from "lucide-react";
import styles from "./Header.module.css";
export default function Header(){
 const [email,setEmail]=useState<string|null>(null);
 useEffect(()=>{let active=true;try{const client=supabaseBrowser();client.auth.getUser().then(({data})=>{if(active)setEmail(data.user?.email??null);}).catch(()=>{});const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>{if(active)setEmail(session?.user.email??null);});return()=>{active=false;subscription.unsubscribe();};}catch{return()=>{active=false;};}},[]);
 return <header className={styles.header}><div className={styles.inner}><Link href="/" aria-label="EURABYTE home" className={styles.logo}><img src="/logo.svg" alt="EURABYTE" width={172}/></Link><nav className={styles.nav} aria-label="Main navigation"><a href="/#services">Services</a><a href="/#products">Products</a><a href="/#work">Our work</a><a href="/#about">About</a></nav><div className={styles.actions}><Link href="/contact" className={styles.contact}>Let's talk ↗</Link>{email?<details className={styles.dropdown}><summary aria-label="Account menu"><span className={styles.avatar}>{email.charAt(0).toUpperCase()}</span><span className={styles.accountLabel}>My account</span><ChevronDown size={15}/></summary><div className={styles.pop}><small>{email}</small><Link href="/dashboard"><LayoutDashboard size={16}/> Dashboard</Link><Link href="/dashboard#applications">My applications</Link><Link href="/dashboard#account">Profile</Link><form action="/auth/logout" method="post"><button><LogOut size={16}/> Sign out</button></form></div></details>:<Link href="/login" className={styles.signin}><UserRound size={17}/> Sign in</Link>}<details className={styles.mobile}><summary aria-label="Navigation menu"><Menu size={22}/></summary><nav className={styles.pop}><a href="/#services">Services</a><a href="/#products">Products</a><a href="/#work">Our work</a><a href="/#about">About</a><Link href="/contact">Contact</Link></nav></details></div></div></header>;
}
