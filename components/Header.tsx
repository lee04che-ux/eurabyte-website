"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import {usePathname} from "next/navigation";
import BrandLockup from "./BrandLockup";
import { ArrowUpRight, Menu, X } from "lucide-react";

const items = [["Products","/products"],["Services","/#services"],["Pricing","/pricing"],["Our approach","/#about"],["My products","/customer"]];
export default function Header() {
  const [open,setOpen] = useState(false);
  const path=usePathname();
  const toggle = useRef<HTMLButtonElement>(null);
  return <header className="site-nav" onKeyDown={event => {
    if (event.key === "Escape" && open) { setOpen(false); toggle.current?.focus(); }
  }}>
    <div className="container nav-inner">
      <BrandLockup/>
      <nav id="primary-links" aria-label="Main navigation" className={open ? "nav-links expanded" : "nav-links"}>
        {items.map(([name,url]) => <a key={name} href={url} aria-current={!url.includes("#")&&(path===url||path.startsWith(url+"/"))?"page":undefined} onClick={()=>setOpen(false)}>{name}</a>)}
      </nav>
      <Link href="/contact" className="nav-cta" onClick={()=>setOpen(false)}>Let’s talk <ArrowUpRight size={15}/></Link>
      <button ref={toggle} className="nav-toggle" aria-expanded={open} aria-controls="primary-links" aria-label={open ? "Close menu" : "Open menu"} onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
    </div>
  </header>;
}
