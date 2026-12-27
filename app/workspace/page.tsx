import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {modules} from "@/lib/workspace";
import {ArrowUpRight} from "lucide-react";
export const metadata={title:"Business workspace | EURABYTE"};
export default function Page(){return <><Header/><main className="suite-page"><section className="suite-hero"><div className="container"><p className="suite-kicker">EURABYTE WORKSPACE</p><h1>Choose your workflow<span>.</span></h1><p className="suite-intro">Explore all 17 interactive product pilots using sample data. Invite-only cloud workspaces require an approved account and plan entitlement.</p><Link href="/pricing" className="btn suite-primary">View subscription plans <ArrowUpRight size={19}/></Link> <Link href="/customer" className="btn suite-primary">My products <ArrowUpRight size={19}/></Link></div></section><section className="container suite-catalogue"><div className="suite-grid">{modules.map(m=><Link key={m.id} href={"/workspace/tools/"+m.slug} className="suite-card"><div className="suite-card-top"><span>{m.group}</span></div><h3>{m.name}</h3><p>{m.description}</p><div className="suite-card-bottom">Open workspace <ArrowUpRight size={18}/></div></Link>)}</div></section></main><Footer/></>}
