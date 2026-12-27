"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";

const items = [["Services","/#services"],["Products","/products"],["Pricing","/pricing"],["Workspace","/workspace"],["Examples","/#work"],["Our approach","/#about"]];
export default function Header() {
  const [open,setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return <header className="site-nav" onKeyDown={event => {
    if (event.key === "Escape" && open) { setOpen(false); toggle.current?.focus(); }
  }}>
    <div className="container nav-inner">
      <Link href="/" aria-label="EURABYTE home"><img width="170" height="33" src="/logo-dark.svg" alt="EURABYTE"/></Link>
      <nav id="primary-links" aria-label="Main navigation" className={open ? "nav-links expanded" : "nav-links"}>
        {items.map(([name,url]) => <a key={name} href={url} onClick={()=>setOpen(false)}>{name}</a>)}
      </nav>
      <Link href="/contact" className="nav-cta" onClick={()=>setOpen(false)}>Let’s talk <ArrowUpRight size={15}/></Link>
      <button ref={toggle} className="nav-toggle" aria-expanded={open} aria-controls="primary-links" aria-label={open ? "Close menu" : "Open menu"} onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
    </div>
  </header>;
}
