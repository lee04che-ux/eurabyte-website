import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {modules} from "@/lib/workspace";
import {ArrowUpRight,ArrowRight} from "lucide-react";
export const metadata={title:"Business workspace | EURABYTE"};
export default function Page(){return <><Header/><main className="suite-page workspace-index"><section className="container pricing-intro"><p className="section-label">Interactive workspaces</p><h1>Find the workflow that fits.</h1><p>Explore all 17 product pilots using sample data. The tools are designed around business activities across industries. Invite-only cloud access requires an approved account.</p><div className="action-row"><Link href="/pricing" className="button-primary">View plans <ArrowUpRight size={18}/></Link><Link href="/customer" className="button-secondary">My products <ArrowRight size={18}/></Link></div></section><section className="container workspace-list"><div className="workspace-index-grid">{modules.map(m=><Link key={m.id} href={"/workspace/tools/"+m.slug} className="workspace-index-card"><div><p className="section-label">{m.group} / {m.title}</p><h2>{m.name}</h2><p>{m.description}</p></div><span>Open workspace <ArrowUpRight size={18}/></span></Link>)}</div></section></main><Footer/></>}
