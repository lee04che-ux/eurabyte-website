import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {ArrowUpRight,UsersRound,Boxes,Wallet,Workflow,ChartNoAxesCombined} from "lucide-react";
import type {CSSProperties} from "react";
import s from "./catalogue.module.css";
const products=[
{name:"Customer management",description:"Organise contacts, enquiries and follow-ups.",features:["Contacts","Enquiries","Follow-ups"],icon:UsersRound,tint:"#d6e6ff",accent:"#3953b9"},
{name:"Inventory management",description:"Track stock and business inventory.",features:["Stock","Inventory","Movement"],icon:Boxes,tint:"#e2d9ff",accent:"#3953b9"},
{name:"Financial workflows",description:"Manage outstanding balances and operational reporting.",features:["Balances","Receivables","Reporting"],icon:Wallet,tint:"#d6e6ff",accent:"#3953b9"},
{name:"Business automation",description:"Coordinate repetitive tasks and connected workflows.",features:["Tasks","Workflows","Integrations"],icon:Workflow,tint:"#e2d9ff",accent:"#3953b9"},
{name:"Reporting & analytics",description:"Understand business performance and activity.",features:["Metrics","Reports","Insights"],icon:ChartNoAxesCombined,tint:"#d6e6ff",accent:"#3953b9"}];
export default function Products(){return <><Header/><main className={s.main}><div className={s.wrap}><section className={s.intro}><div className={s.kicker}>EURABYTE / Product catalogue</div><h1>Software for <em>the way you work.</em></h1><p>Explore our planned business applications, designed for use across industries. Browse freely without signing in.</p></section><section className={s.grid} aria-label="Product catalogue">{products.map(({name,description,features,icon:Icon,tint,accent},i)=><article className={s.item} key={name} style={{"--tint":tint,"--accent":accent} as CSSProperties}><div className={s.visual}><span className={s.number}>EURABYTE / 0{i+1}</span><div className={s.symbol}><Icon size={44} strokeWidth={1.5} aria-hidden="true"/></div></div><div className={s.body}><h2>{name}</h2><p>{description}</p><div className={s.features} aria-label="Planned features">{features.map(f=><span key={f}>{f}</span>)}</div><div className={s.status}><span className={s.dot}/> In development · Trial not available yet</div></div></article>)}</section><div className={s.bottom}><p>Already have an EURABYTE account?</p><Link href="/dashboard#applications">Open customer workspace <ArrowUpRight size={18}/></Link></div></div></main><Footer/></>}
