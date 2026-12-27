import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SubscriptionSandboxTest from "@/components/SubscriptionSandboxTest";
import {config,sandboxPlanIds} from "@/lib/paypal-sandbox";
export const dynamic="force-dynamic";
export const metadata={title:"Subscription sandbox test",robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<{returned?:string;cancelled?:string}>}){const q=await searchParams,available=Object.entries(sandboxPlanIds()).filter(([,id])=>Boolean(id)).map(([name])=>name);return <><Header/><main className="container" style={{padding:"65px 0",maxWidth:760}}><h1 className="heading">Subscription test</h1>{q.cancelled&&<p>Test cancelled.</p>}{config()&&process.env.PAYPAL_SANDBOX_SUBSCRIPTIONS_ENABLED==="true"&&available.length?<SubscriptionSandboxTest returned={q.returned==="1"} available={available}/>:<div className="card"><h2>Sandbox subscriptions disabled</h2><p>Test credentials and active sandbox billing plan IDs must be configured. No real payments are available.</p></div>}</main><Footer/></>}
