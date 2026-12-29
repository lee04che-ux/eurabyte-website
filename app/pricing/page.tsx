import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {customerSession} from "@/lib/subscription-server";
import Offers from "@/components/Offers";
export const dynamic="force-dynamic";
export default async function Pricing(){
 const {client,user}=await customerSession();
 const {data}=await client.from("eb_offers").select("*").order("monthly");
 return <><Header/><main style={{maxWidth:1140,margin:"auto",padding:"120px 5% 80px"}}><h1 style={{fontSize:"clamp(36px,6vw,76px)",letterSpacing:"-.05em"}}>Start with one tool.</h1>
 <p style={{margin:"20px 0"}}>Try each product free for 14 days. No card required. Trials end automatically.</p>
 {data?.length?<Offers rows={data} signed={!!user}/>:<p>Pricing is temporarily unavailable. Please try again later.</p>}</main><Footer/></>
}