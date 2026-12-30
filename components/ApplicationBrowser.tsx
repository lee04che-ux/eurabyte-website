"use client";
import Link from "next/link";
import {useMemo,useState} from "react";
import {products,productGroups} from "@/lib/products";
import ProductArt from "@/components/ProductArt";
import {Search,ArrowUpRight,ArrowRight,X,Grid2X2} from "lucide-react";
import s from "@/app/dashboard/customer.module.css";
type SubscriptionPreview={slug:string;active:boolean;status:string;workspace:string;manage:string};
export default function ApplicationBrowser({subscriptions,loadFailed}:{subscriptions:SubscriptionPreview[];loadFailed:boolean}){
 const [group,setGroup]=useState<string>("All");
 const [query,setQuery]=useState("");
 const shown=useMemo(()=>{const term=query.trim().toLowerCase();return products.filter(p=>(group==="All"||p.group===group)&&(!term||[p.name,p.title,p.description,p.group].join(" ").toLowerCase().includes(term)))},[query,group]);
 return <>
 <div className={s.catalogueTools}><div className={s.searchBox}><Search size={18}/><input aria-label="Search applications" placeholder="Search applications…" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button type="button" onClick={()=>setQuery("")} aria-label="Clear search"><X size={17}/></button>}</div><span className={s.resultCount} aria-live="polite">{shown.length} of {products.length} applications</span></div>
 <div className={s.filters} aria-label="Filter applications">{["All",...productGroups].map(g=><button type="button" key={g} className={g===group?s.filterActive:s.filter} aria-pressed={g===group} onClick={()=>setGroup(g)}>{g}</button>)}</div>
 {shown.length?<div className={s.appGrid}>{shown.map(p=>{const sub=subscriptions.find(w=>w.slug===p.slug);return <article className={s.appCard} key={p.slug}>
 <Link className={s.photoLink} href={"/products/"+p.slug} aria-label={"View "+p.name}><ProductArt slug={p.slug} className={s.photo} priority={shown.indexOf(p)<3}/></Link>
 <div className={s.appBody}><div className={s.appHeading}><small>{p.group} · {p.title}</small>{sub&&<span className={sub.active?s.activePill:s.inactivePill}>{sub.status}</span>}</div><Link href={"/products/"+p.slug}><h2>{p.name}</h2></Link><p>{p.description}</p>
 <div className={s.appActions}><Link className={s.textLink} href={"/workspace/tools/"+p.slug}>Try demo <ArrowUpRight size={14}/></Link>{!loadFailed&&(sub?<Link className={s.appAction} href={sub.active?sub.workspace:sub.manage}>{sub.active?"Open workspace":sub.manage==="/pricing"?"View plans":"Manage"} <ArrowRight size={15}/></Link>:<Link className={s.appAction} href={"/checkout/"+p.slug}>Start free trial <ArrowRight size={15}/></Link>)}</div>
 </div></article>})}</div>:<div className={s.empty}><div className={s.emptyIcon}><Grid2X2 size={25}/></div><h3>No applications match your search</h3><button className={s.secondary} onClick={()=>{setQuery("");setGroup("All")}}>Clear filters</button></div>}
 </>
}
