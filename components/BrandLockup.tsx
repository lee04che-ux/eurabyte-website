import Link from "next/link";
export default function BrandLockup({light=false}:{light?:boolean}){return <Link href="/" className={"brand-lockup"+(light?" brand-light":"")} aria-label="EURABYTE home"><img src="/brand-mark-transparent.svg" width="40" height="40" alt="" aria-hidden="true"/><span>EURABYTE</span></Link>}
