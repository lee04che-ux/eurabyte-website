import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
export default function NotFound() {
 return <><Header/><main className="studio studio-section"><div className="container"><p className="studio-kicker">404</p><h1>Page unavailable.</h1><p className="studio-intro">Find our services and example projects on the homepage.</p><Link className="btn studio-primary" href="/">Back to EURABYTE</Link></div></main><Footer/></>;
}
