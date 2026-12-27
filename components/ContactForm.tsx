"use client";
import { useState } from "react";
import { workflows, type WorkflowKey } from "@/lib/workflows";
import { getCampaign } from "./CampaignCapture";

export default function ContactForm({ service = "", workflow, product }: { service?: string; workflow?: WorkflowKey; product?: string }) {
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const [kind,setKind] = useState<"success"|"error"|null>(null);

  const [selectedWorkflow,setSelectedWorkflow] = useState<WorkflowKey | "">(workflow || "");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (busy) return; setBusy(true); setMessage(""); setKind(null);
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    if (product) data.details = "Product interest: " + product + "\n\n" + String(data.details || "");
    try {
      const res = await fetch("/api/enquiries",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({ ...data, workflow: selectedWorkflow, attribution: getCampaign() })});
      const result = await res.json();
      if(!res.ok) throw new Error(result.error || "Unable to submit your enquiry.");
      setKind("success"); setMessage("Thank you. Your project enquiry has been received. We'll be in touch soon."); form.reset();
    } catch(err) { setKind("error"); setMessage(err instanceof Error ? err.message : "Something went wrong. Please try again."); }
    finally { setBusy(false); }
  }

  if (kind === "success") return <section role="status" className="card contact-form receipt"><h2>Project brief received.</h2><p>Thank you for sharing your project. Our team will review the details.</p><a href="mailto:contactus@eurabyte.com">contactus@eurabyte.com</a></section>;

  const field = (name:string,label:string,placeholder:string,required=true) => <div><label htmlFor={name}>{label}{required?" *":""}</label><input id={name} name={name} type={name === "email" ? "email" : "text"} autoComplete={name === "company" ? "organization" : name} placeholder={placeholder} required={required} /></div>;
  return <form onSubmit={submit} className="card contact-form" aria-label="Project enquiry">
    <h2>Your project brief</h2>
    <p className="brief-required">Fields marked * are required.</p>
    {product && <p className="suite-inquiry">Product enquiry: <strong>{product}</strong>. Tell us about your workflow and requirements.</p>}
    <div><label htmlFor="service">What do you need? *</label><select id="service" name="service" required defaultValue={service}><option value="" disabled>Select a service</option><option>Custom software development</option><option>Web application</option><option>Mobile application</option><option>ERP / CRM / business system</option><option>API integration</option><option>AI and workflow automation</option><option>Data analytics and dashboards</option><option>Maintenance and support</option><option>Subscription enquiry — Starter</option><option>Subscription enquiry — Managed Growth</option><option>Subscription enquiry — Managed Pro</option><option>Not sure yet</option></select></div>
    <div><label htmlFor="workflow">Example workflow (optional)</label><select id="workflow" value={selectedWorkflow} onChange={e=>setSelectedWorkflow(e.target.value as WorkflowKey | "")}><option value="">My own workflow</option>{Object.entries(workflows).map(([key,item])=><option key={key} value={key}>{item.name}</option>)}</select>
    {selectedWorkflow && <p className="workflow-hint">{workflows[selectedWorkflow].systems.join(" → ")}</p>}</div>
    <div><label htmlFor="details">Tell us about your project *</label><textarea id="details" name="details" rows={5} maxLength={product ? 7900 : 8000} placeholder="What are you looking to build or improve?" required /></div>
    <div className="form-row">
      {field("name","Your name","Full name")}
      {field("email","Business email","you@company.com")}
    </div>
    <div className="form-row">
      {field("company","Company","Company name",false)}
      <div><label htmlFor="country">Country (optional)</label><input id="country" name="country" placeholder="Country" autoComplete="country-name" /></div>
    </div>
    <details className="brief-options"><summary>Add budget and timeline <span>(optional)</span></summary>
    <div className="form-row">
      <div><label htmlFor="budget">Estimated budget</label><select id="budget" name="budget" defaultValue=""><option value="">Select if known</option><option>Under $2,000 / under ₹1.5 lakh</option><option>$2,000–$5,000 / ₹1.5–4 lakh</option><option>$5,000–$15,000 / ₹4–12 lakh</option><option>$15,000+ / ₹12 lakh+</option><option>To be discussed</option></select></div>
      <div><label htmlFor="timeline">Expected timeline</label><select id="timeline" name="timeline" defaultValue=""><option value="">Select timeline</option><option>As soon as possible</option><option>Within 1 month</option><option>1–3 months</option><option>3–6 months</option><option>Flexible</option></select></div>
    </div>
    </details>
    <div style={{position:"absolute",left:"-5000px"}} aria-hidden="true"><label htmlFor="website">Leave this field empty</label><input id="website" name="website" tabIndex={-1} autoComplete="off" /></div>
    <label style={{display:"flex",gap:9,alignItems:"flex-start",fontWeight:400,lineHeight:1.5}}><input type="checkbox" name="consent" value="yes" required style={{width:16,marginTop:2}}/><span>I agree that EURABYTE may use these details to respond to my project enquiry. See the <a href="/privacy" style={{textDecoration:"underline"}}>Privacy Policy</a>.</span></label>
    {message && <div role="status" style={{padding:12,borderRadius:7,background:"#fff0ee",color:"#a33125",fontSize:13}}>{message}</div>}
    <button className="btn btn-dark" disabled={busy} type="submit" style={{width:"100%",opacity:busy?.65:1}}>{busy?"Sending…":"Send project enquiry →"}</button>
    <p className="muted" style={{fontSize:11,margin:0}}>Please do not include passwords, payment details or other sensitive information.</p>
  </form>;
}
