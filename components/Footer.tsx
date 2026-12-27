import Link from "next/link";
export default function Footer() {
  return <footer className="agency-footer">
    <div className="container">
      <div className="footer-grid">
        <div><Link href="/" aria-label="EURABYTE home"><img width="170" height="33" src="/logo.svg" alt="EURABYTE"/></Link><p>Custom software, business systems, integrations and automation for growing businesses.</p></div>
        <div><h3>Explore</h3><a href="/#services">Services</a><Link href="/products">Product suite</Link><Link href="/pricing">Pricing</Link><Link href="/workspace">Try a workspace</Link><Link href="/customer">My products</Link><a href="/#about">Our approach</a></div>
        <div><h3>Get in touch</h3><Link href="/contact">Start a project ↗</Link><a href="mailto:contactus@eurabyte.com">contactus@eurabyte.com</a><a href="https://www.instagram.com/eurabyte/" target="_blank" rel="noopener noreferrer">Instagram ↗</a></div>
      </div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} EURABYTE. All rights reserved.</span><Link href="/privacy">Privacy policy</Link></div>
    </div>
  </footer>;
}
