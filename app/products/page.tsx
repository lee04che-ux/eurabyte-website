import ProductArt from "@/components/ProductArt";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {products,productGroups} from "@/lib/products";
import {ArrowUpRight,ArrowRight} from "lucide-react";
import s from "./catalogue.module.css";

const groupInfo:Record<string,string>={Commerce:"Orders, quotations, billing, expenses, payments and purchasing.",Customers:"Manage relationships, communication and support.",Operations:"Manage projects, assets, work orders, time and everyday operations.",Marketing:"Plan and organise the content that represents your business."};
export default function Products(){
 return <><Header/><main className={s.main}><div className={s.wrap}>
  <section className={s.intro}><div><p className={s.kicker}>EURABYTE product suite</p><h1>Find the right tool <em>for your workflow.</em></h1><p>Explore {products.length} applications across your business. Open a product to understand its workflow, then sign in when you are ready to test.</p></div><aside className={s.introAside}><span>{products.length} applications · {productGroups.length} categories</span><a href="/pricing">View regional prices ↗</a><a href="#commerce">Explore products <ArrowRight size={16}/></a></aside></section>
  <nav className={s.filters} aria-label="Product categories">{productGroups.map(group=><a key={group} href={"#"+group.toLowerCase()}>{group}<span>{products.filter(p=>p.group===group).length}</span></a>)}</nav>
  {productGroups.map(group=><section key={group} id={group.toLowerCase()} className={s.group}><div className={s.groupHead}><div><h2>{group}</h2><p>{groupInfo[group]}</p></div><span>{products.filter(p=>p.group===group).length} {products.filter(p=>p.group===group).length===1?"application":"applications"}</span></div><div className={s.grid+(products.filter(p=>p.group===group).length===1?" "+s.single:"")}>{products.filter(p=>p.group===group).map((p,i)=><Link className={s.item} key={p.slug} href={"/products/"+p.slug} aria-label={"Explore "+p.name+" — "+p.title}>
  <div className={s.visual}><ProductArt slug={p.slug} className={s.productArt} priority={group==="Commerce"&&i<3}/><span className={s.arrow}><ArrowUpRight size={19}/></span></div>
  <div className={s.body}><span className={s.title}>{p.title}</span><h3>{p.name}</h3><p>{p.description}</p><span className={s.status}>Explore product <ArrowRight size={15}/></span></div></Link>)}</div></section>)}
  <section className={s.bottom}><div><h2>Need a more tailored solution?</h2><p>We can help you adapt these workflows to your business.</p></div><Link href="/contact">Talk to us <ArrowUpRight size={17}/></Link></section>
 </div></main><Footer/></>
}
