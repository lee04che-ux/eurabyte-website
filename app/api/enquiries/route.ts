import { NextResponse } from "next/server";
import {createClient} from "@supabase/supabase-js";
import { Resend } from "resend";

export const runtime = "nodejs";
const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    // Honeypot: silently accept bots without storing or emailing.
    if (body.website) return NextResponse.json({ ok: true });
    const { name, email, company, country, service, budget, timeline, details, consent } = body;
    if (!name || !email || !country || !service || !details || consent !== "yes" || !emailOk.test(email)) {
      return NextResponse.json({ error: "Please complete the required fields with a valid email address." }, { status: 400 });
    }
    if (String(details).length > 8000 || String(name).length > 150) {
      return NextResponse.json({ error: "Some submitted fields are too long." }, { status: 400 });
    }
    const token=process.env.ENQUIRY_SUBMISSION_TOKEN;
    const db=token&&process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,{auth:{persistSession:false}}):null;
    if (!db) return NextResponse.json({ error: "The enquiry service is not configured yet. Please email contactus@eurabyte.com." }, { status: 503 });

    const record = { name, email, company: company || null, country, service, budget: budget || null, timeline: timeline || null, details, status: "new", source: "website", consent_at: new Date().toISOString() };
    const {data,error}=await db.rpc("submit_website_enquiry",{submission_token:token,enquiry:record});
    if(error?.code==="P0001")return NextResponse.json({error:"Too many enquiries. Try again later."},{status:429});
    if (error) {
      console.error("Enquiry insert failed", error.message);
      return NextResponse.json({ error: "We couldn't save your enquiry. Please try again later." }, { status: 500 });
    }

    // Optional email: database remains the system of record if email is not configured.
    if (process.env.RESEND_API_KEY && process.env.CONTACT_FROM_EMAIL && process.env.CONTACT_TO_EMAIL) {
      try {
        const resend = new Resend(process.env.RESEND_API_KEY);
        await resend.emails.send({
          from: process.env.CONTACT_FROM_EMAIL,
          to: process.env.CONTACT_TO_EMAIL,
          replyTo: email,
          subject: `New EURABYTE project enquiry — ${name}`,
          text: `New website enquiry\n\nName: ${name}\nEmail: ${email}\nCompany: ${company || "-"}\nCountry: ${country}\nService: ${service}\nBudget: ${budget || "-"}\nTimeline: ${timeline || "-"}\n\nProject details:\n${details}\n\nEnquiry ID: ${data.id}`
        });
        await resend.emails.send({
          from: process.env.CONTACT_FROM_EMAIL,
          to: email,
          subject: "We received your EURABYTE enquiry",
          text: `Hi ${name},\n\nThank you for contacting EURABYTE. We've received your project enquiry and will review the details. We'll get back to you soon.\n\nEURABYTE\nhttps://eurabyte.com`
        });
      } catch (mailError) { console.error("Email notification failed", mailError); }
    }

    // Optional HubSpot sync. Failure does not discard the saved enquiry.
    if (process.env.HUBSPOT_ACCESS_TOKEN) {
      try {
        await fetch("https://api.hubapi.com/crm/v3/objects/contacts", {
          method: "POST",
          headers: { Authorization: `Bearer ${process.env.HUBSPOT_ACCESS_TOKEN}`, "Content-Type": "application/json" },
          body: JSON.stringify({ properties: { email, firstname: name, company: company || "", country, lifecyclestage: "lead" } })
        });
      } catch (crmError) { console.error("HubSpot sync failed", crmError); }
    }

    return NextResponse.json({ ok: true, id: data });
  } catch {
    return NextResponse.json({ error: "Invalid request. Please try again." }, { status: 400 });
  }
}
