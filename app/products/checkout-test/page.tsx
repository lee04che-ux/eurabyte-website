import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PayPalSandboxTest from "@/components/PayPalSandboxTest";
import { config } from "@/lib/paypal-sandbox";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Sandbox payment verification",robots:{index:false,follow:false}};
export default async function CheckoutTest({searchParams}:{searchParams:Promise<{token?:string;cancelled?:string}>}){
 const c=config(),q=await searchParams;
 return <><Header/><main className="container" style={{padding:"58px 0 90px",maxWidth:760}}><Link href="/products" className="suite-breadcrumb" style={{color:"#1758de"}}>← Product suite</Link><h1 className="heading mb-6">PayPal checkout test</h1>{c?<PayPalSandboxTest token={typeof q.token==="string"&&/^[A-Z0-9]{5,64}$/.test(q.token)?q.token:undefined} cancelled={q.cancelled==="1"}/>:<div className="card"><h2 className="text-xl font-semibold mb-3">Sandbox checkout is disabled</h2><p className="muted">This engineering-only payment test requires sandbox configuration. Real payments and subscriptions are not available.</p></div>}</main><Footer/></>
}
