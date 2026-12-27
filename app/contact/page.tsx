import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ContactForm from "@/components/ContactForm";
export const metadata: Metadata = { title: "Contact" };
export default function Contact() {
 return <><Header/><main className="section"><div className="container" style={{display:"grid",gridTemplateColumns:"0.8fr 1.2fr",gap:55,alignItems:"start"}}><div><div className="eyebrow">Start a conversation</div><h1 className="heading" style={{margin:"18px 0"}}>Tell us what you're looking to build.</h1><p className="muted" style={{lineHeight:1.8}}>Share a little about your business challenge or product idea. We'll review your enquiry and get back to you about the next steps.</p><div style={{marginTop:35}}><b>Prefer email?</b><p><a href="mailto:contactus@eurabyte.com" style={{color:"#3953b9"}}>contactus@eurabyte.com</a></p></div><div className="card" style={{marginTop:30,background:"#e6eaff"}}><b style={{fontSize:14}}>What happens next?</b><p className="muted" style={{fontSize:13,lineHeight:1.7,marginBottom:0}}>We'll review your requirements, ask any necessary questions and arrange an introductory discussion if there's a good fit.</p></div></div><ContactForm/></div></main><Footer/></>;
}
