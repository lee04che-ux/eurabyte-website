"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search, Package, Users, Layers3, Megaphone } from "lucide-react";
import { products, productGroups } from "@/lib/products";
const icons={Commerce:Package,Customers:Users,Operations:Layers3,Marketing:Megaphone};
export default function ProductCatalogue(){
 const [group,setGroup]=useState("All");
 const [query,setQuery]=useState("");
 const filtered=products.filter(p=>(group==="All"||p.group===group)&&[p.name,p.title,p.description,p.audience].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
 return <section id="catalogue" className="suite-catalogue container">
  <div className="suite-catalogue-head"><h2>Find the right workflow.</h2><label className="suite-search"><Search size={20}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search products or tasks" aria-label="Search products"/></label></div>
  <div className="suite-filter" role="group" aria-label="Filter by business function">{["All",...productGroups].map(g=><button type="button" aria-pressed={group===g} key={g} onClick={()=>setGroup(g)}>{g}</button>)}</div>
  <p className="suite-result" aria-live="polite">{filtered.length} {filtered.length===1?"product":"products"}</p>
  <div className="suite-grid">{filtered.map(p=>{const Icon=icons[p.group];return <Link href={"/products/"+p.slug} className="suite-card" key={p.slug}><div className="suite-card-top"><span className={"suite-icon suite-"+p.group.toLowerCase()}><Icon size={21}/></span><span>{p.group}</span></div><h3>{p.name}</h3><p>{p.description}</p><div className="suite-card-bottom"><span>{p.title}</span><ArrowUpRight size={21}/></div></Link>})}</div>
  {!filtered.length&&<div className="suite-empty"><h3>No matching products</h3><p>Try a different search or category.</p><button onClick={()=>{setGroup("All");setQuery("")}} className="btn btn-light">Clear filters</button></div>}
 </section>;
}
