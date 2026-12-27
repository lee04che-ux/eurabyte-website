import { getProduct } from "@/lib/products";
import { isWorkflowKey } from "@/lib/workflows";
import type { Metadata } from "next";
import { ArrowUpRight, Mail } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ContactForm from "@/components/ContactForm";

export const metadata: Metadata = { title: "Discuss a project" };

export default async function Contact({ searchParams }: { searchParams: Promise<{service?: string; workflow?: string; product?: string}> }) {
  const {service, workflow, product} = await searchParams;
  const selectedProduct = getProduct(product);
  return <><Header/><main className="brief-page">
    <div className="container contact-layout">
      <section className="brief-intro motion-brief-intro">
        <p className="agency-eyebrow">Start a conversation</p>
        <h1>Let’s make your <span>next move.</span></h1>
        <p>Share the problem you want to solve or the product you want to build. We’ll review your brief and follow up by email.</p>
        <a className="brief-email" href="mailto:contactus@eurabyte.com"><Mail size={18}/>contactus@eurabyte.com<ArrowUpRight size={16}/></a>
      </section>
      <ContactForm product={selectedProduct?.name} service={selectedProduct ? "AI and workflow automation" : service} workflow={isWorkflowKey(workflow) ? workflow : undefined}/>
    </div>
  </main><Footer/></>;
}
