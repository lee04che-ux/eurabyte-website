import { GeistSans } from "geist/font/sans";
import { Analytics } from "@vercel/analytics/next";
import CampaignCapture from "@/components/CampaignCapture";
import type { Metadata } from "next";
import "./globals.css";
import "./polish.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://eurabyte.com"),
  icons: { icon: { url: "/eurabyte-favicon.png", type: "image/png", sizes: "192x192" }, apple: "/eurabyte-favicon.png" },
  title: { default: "EURABYTE | Software That Moves Business Forward", template: "%s | EURABYTE" },
  description: "EURABYTE builds custom software, business systems, API integrations and intelligent automation for growing businesses.",
  openGraph: { title: "EURABYTE", description: "We build software that helps businesses grow.", type: "website" }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body className={GeistSans.className}><CampaignCapture/>{children}<Analytics/></body></html>;
}
