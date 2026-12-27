import { isWorkflowKey, workflows } from "@/lib/workflows";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { Resend } from "resend";

export const runtime = "nodejs";
const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    if (body.website) return NextResponse.json({ ok: true });

    const limits = { name: 150, email: 254, company: 150, country: 100, service: 150, budget: 150, timeline: 150, details: 8000 };
    const fields = Object.fromEntries(Object.keys(limits).map((key) => [
      key, typeof body[key] === "string" ? body[key].trim() : "",
    ]));
    const { name, email, company, country, service, budget, timeline, details } = fields;
    if (!name || !emailOk.test(email) || !service || !details || body.consent !== "yes") {
      return NextResponse.json({ error: "Please complete the required fields with a valid email address." }, { status: 400 });
    }
    if (Object.entries(limits).some(([key, max]) => fields[key].length > max)) {
      return NextResponse.json({ error: "Some submitted fields are too long." }, { status: 400 });
    }

    const attribution = Object.fromEntries(["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].flatMap(key => {
      const value = body.attribution?.[key];
      return typeof value === "string" && value.trim() ? [[key, value.trim().slice(0, 120)]] : [];
    }));
    const workflow: unknown = body.workflow;
    if (isWorkflowKey(workflow)) attribution.workflow = workflows[workflow].name;
    const record = { attribution, name, email, company: company || null, country, service, budget: budget || null, timeline: timeline || null, details };
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const token = process.env.ENQUIRY_SUBMISSION_TOKEN;
    let enquiryId: string;

    if (url && key && token) {
      const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
      const { data, error } = await db.rpc("submit_website_enquiry", { submission_token: token, enquiry: record });
      if (error?.code === "P0001") {
        return NextResponse.json({ error: "Too many enquiries from this email. Please try again later." }, { status: 429 });
      }
      if (error || typeof data !== "string") {
        console.error("Enquiry insert failed", error?.code);
        return NextResponse.json({ error: "We couldn't save your enquiry. Please try again later." }, { status: 500 });
      }
      enquiryId = data;
    } else {
      const db = supabaseAdmin();
      if (!db) return NextResponse.json({ error: "The enquiry service is unavailable. Please email contactus@eurabyte.com." }, { status: 503 });

      const { data, error } = await db.from("enquiries").insert({
        ...record, status: "new", source: "website", consent_at: new Date().toISOString(),
      }).select("id").single();
      if (error || !data) {
        console.error("Enquiry insert failed", error?.code);
        return NextResponse.json({ error: "We couldn't save your enquiry. Please try again later." }, { status: 500 });
      }
      enquiryId = data.id;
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
          text: `New website enquiry\n\nName: ${name}\nEmail: ${email}\nCompany: ${company || "-"}\nCountry: ${country}\nService: ${service}\nBudget: ${budget || "-"}\nTimeline: ${timeline || "-"}\n\nProject details:\n${details}\n\nEnquiry ID: ${enquiryId}`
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
        const response = await fetch("https://api.hubapi.com/crm/v3/objects/contacts", {
          method: "POST",
          headers: { Authorization: `Bearer ${process.env.HUBSPOT_ACCESS_TOKEN}`, "Content-Type": "application/json" },
          signal: AbortSignal.timeout(5000),
          body: JSON.stringify({ properties: { email, firstname: name, ...(company ? { company } : {}), country } })
        });
        if (!response.ok && response.status !== 409) console.error("HubSpot sync failed", response.status);
      } catch { console.error("HubSpot request failed"); }
    }

    return NextResponse.json({ ok: true, id: enquiryId });
  } catch {
    return NextResponse.json({ error: "Invalid request. Please try again." }, { status: 400 });
  }
}
