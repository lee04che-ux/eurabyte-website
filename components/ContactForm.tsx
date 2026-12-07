"use client";
import { useState } from "react";

export default function ContactForm() {
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const [kind,setKind] = useState<"success"|"error"|null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMessage(""); setKind(null);
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    try {
      const res = await fetch("/api/enquiries",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
      const result = await res.json();
      if(!res.ok) throw new Error(result.error || "Unable to submit your enquiry.");
      setKind("success"); setMessage("Thank you. Your project enquiry has been received. We'll be in touch soon."); form.reset();
    } catch(err) { setKind("error"); setMessage(err instanceof Error ? err.message : "Something went wrong. Please try again."); }
    finally { setBusy(false); }
  }

  const field = (name:string,label:string,placeholder:string,required=true) => <div><label htmlFor={name}>{label}{required?" *":""}</label><input id={name} name={name} placeholder={placeholder} required={required} /></div>;
  return <form onSubmit={submit} className="card" style={{display:"grid",gap:17}}>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
      {field("name","Your name","Full name")}
      {field("email","Business email","you@company.com")}
    </div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
      {field("company","Company","Company name",false)}
      <div><label htmlFor="country">Country *</label><input id="country" name="country" placeholder="Country" required /></div>
    </div>
    <div><label htmlFor="service">What do you need? *</label><select id="service" name="service" required defaultValue=""><option value="" disabled>Select a service</option><option>Custom software development</option><option>Web application</option><option>Mobile application</option><option>ERP / CRM / business system</option><option>API integration</option><option>AI and workflow automation</option><option>Data analytics and dashboards</option><option>Maintenance and support</option><option>Not sure yet</option></select></div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
      <div><label htmlFor="budget">Estimated budget</label><select id="budget" name="budget" defaultValue=""><option value="">Select if known</option><option>Under $2,000 / under ₹1.5 lakh</option><option>$2,000–$5,000 / ₹1.5–4 lakh</option><option>$5,000–$15,000 / ₹4–12 lakh</option><option>$15,000+ / ₹12 lakh+</option><option>To be discussed</option></select></div>
      <div><label htmlFor="timeline">Expected timeline</label><select id="timeline" name="timeline" defaultValue=""><option value="">Select timeline</option><option>As soon as possible</option><option>Within 1 month</option><option>1–3 months</option><option>3–6 months</option><option>Flexible</option></select></div>
    </div>
    <div><label htmlFor="details">Tell us about your project *</label><textarea id="details" name="details" rows={5} placeholder="What are you looking to build or improve?" required /></div>
    <div style={{position:"absolute",left:"-5000px"}} aria-hidden="true"><label htmlFor="website">Leave this field empty</label><input id="website" name="website" tabIndex={-1} autoComplete="off" /></div>
    <label style={{display:"flex",gap:9,alignItems:"flex-start",fontWeight:400,lineHeight:1.5}}><input type="checkbox" name="consent" value="yes" required style={{width:16,marginTop:2}}/><span>I agree that EURABYTE may use these details to respond to my project enquiry. See the <a href="/privacy" style={{textDecoration:"underline"}}>Privacy Policy</a>.</span></label>
    {message && <div role="status" style={{padding:12,borderRadius:7,background:kind==="success"?"#e9f8f3":"#fff0ee",color:kind==="success"?"#176b55":"#a33125",fontSize:13}}>{message}</div>}
    <button className="btn btn-dark" disabled={busy} type="submit" style={{width:"100%",opacity:busy?.65:1}}>{busy?"Sending…":"Send project enquiry →"}</button>
    <p className="muted" style={{fontSize:11,margin:0}}>Please do not include passwords, payment details or other sensitive information.</p>
  </form>;
}
