import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://eurabyte.com"),
  icons: { icon: [{ url: "/eurabyte-icon.svg", type: "image/svg+xml", sizes: "any" }] },
  title: { default: "EURABYTE | Software That Moves Business Forward", template: "%s | EURABYTE" },
  description: "EURABYTE builds custom software, business systems, API integrations and intelligent automation for growing businesses.",
  openGraph: { title: "EURABYTE", description: "We build software that helps businesses grow.", type: "website" }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
