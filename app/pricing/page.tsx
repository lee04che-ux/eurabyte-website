import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {customerSession} from "@/lib/subscription-server";
import Offers from "@/components/Offers";
export const metadata = {
 title:"Product pricing and 14-day trials",
 description:"Compare EURABYTE plans in 28 currencies. Start at ₹500 per month in India or save 20% with annual billing. Try a product for 14 days without a card.",
 alternates:{canonical:"https://eurabyte.com/pricing"}
};
export const dynamic="force-dynamic";
export default async function Pricing(){
 const {client,user}=await customerSession();
 const {data}=await client.from("eb_offers").select("*").order("monthly");
 return <><Header/><main className="mobile-prices" style={{maxWidth:1140,margin:"auto",padding:"120px 5% 80px"}}><h1 style={{fontSize:"clamp(36px,6vw,76px)",letterSpacing:"-.05em"}}>Start with one tool.</h1>
 <p style={{margin:"20px 0"}}>Try each product free for 14 days. No card required. Trials end automatically.</p>
 {data?.length?<Offers rows={data} signed={!!user}/>:<p>Pricing is temporarily unavailable. Please try again later.</p>}</main><Footer/></>
}