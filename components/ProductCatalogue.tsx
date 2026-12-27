"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import { products, productGroups } from "@/lib/products";
import {displayMetric,displayLabel} from "@/lib/product-display";
export default function ProductCatalogue(){
 const [group,setGroup]=useState("All"),[query,setQuery]=useState("");
 const filtered=products.filter(p=>(group==="All"||p.group===group)&&[p.name,p.title,p.description,p.audience].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
 return <section id="catalogue" className="ed-catalogue container">
 <div className="suite-catalogue-head"><h2>Explore the suite</h2><label className="suite-search"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search products or tasks" aria-label="Search products"/></label></div>
 <div className="ed-filter" role="group" aria-label="Filter by business function">{["All",...productGroups].map(g=><button type="button" aria-pressed={group===g} key={g} onClick={()=>setGroup(g)}>{g}</button>)}</div><p className="suite-result" aria-live="polite">{filtered.length} {filtered.length===1?"product":"products"}</p>
 <div className="ed-product-grid">{filtered.map(p=><Link href={"/products/"+p.slug} className="ed-product-card" key={p.slug}><div className={"ed-card-visual ed-card-"+p.group.toLowerCase()}><div className="ed-mini-app"><div><strong>{p.name}</strong><small>Sample workspace</small></div><dl>{p.metrics.slice(0,2).map(m=><div key={m.label}><dt>{displayLabel(m.label)}</dt><dd>{displayMetric(m.label,m.value)}</dd></div>)}</dl></div></div><div className="ed-card-content"><p className="ed-kicker">{p.group} / {p.title}</p><h3>{p.name}</h3><p>{p.description}</p><span>Explore product <ArrowUpRight size={18}/></span></div></Link>)}</div>
 {!filtered.length&&<div className="suite-empty"><h3>No matching products</h3><p>Try a different search or category.</p><button onClick={()=>{setGroup("All");setQuery("")}} className="btn btn-light">Clear filters</button></div>}
 </section>;
}
