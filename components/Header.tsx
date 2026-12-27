import Link from "next/link";
export default function Header() {
  return <header style={{borderBottom:"1px solid #edf0f2",background:"#ffffffed",position:"sticky",top:0,zIndex:20,backdropFilter:"blur(12px)"}}>
    <div className="container" style={{height:76,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
      <Link href="/" aria-label="EURABYTE home" style={{display:"flex",alignItems:"center",gap:10}}><img src="/logo.svg" alt="EURABYTE" style={{width:196,height:"auto",display:"block"}} /></Link>
      <nav className="desktop-nav" style={{display:"flex",gap:27,alignItems:"center"}}>
        <a className="navlink" href="/#services">Services</a><a className="navlink" href="/#industries">Industries</a><a className="navlink" href="/#work">Our work</a><a className="navlink" href="/#about">About</a><Link className="navlink" href="/login">Sign in</Link>
        <Link className="btn btn-dark" href="/contact" style={{padding:"11px 16px",fontSize:13}}>Discuss a project ↗</Link>
      </nav>
      <Link className="btn btn-dark" href="/login" style={{padding:"10px 13px",fontSize:12}}>Sign in</Link>
    </div>
  </header>;
}
