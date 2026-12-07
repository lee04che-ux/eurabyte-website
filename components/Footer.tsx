import Link from "next/link";
export default function Footer() {
  return <footer style={{background:"#101827",color:"white",padding:"54px 0 25px"}}>
    <div className="container">
      <div style={{display:"grid",gridTemplateColumns:"2fr 1fr 1fr",gap:35}}>
        <div><div style={{fontSize:25,fontWeight:850,letterSpacing:"-.06em"}}>EURABYTE<span style={{color:"#39B6A5"}}>.</span></div><p style={{color:"#aab4c2",maxWidth:380,lineHeight:1.8,fontSize:14}}>We build software that helps businesses grow. Custom applications, business systems, integrations and intelligent automation.</p></div>
        <div><b style={{fontSize:13}}>Explore</b><p><a href="/#services" style={{color:"#aab4c2",fontSize:13}}>Services</a></p><p><a href="/#work" style={{color:"#aab4c2",fontSize:13}}>Our work</a></p><p><a href="/#about" style={{color:"#aab4c2",fontSize:13}}>About</a></p></div>
        <div><b style={{fontSize:13}}>Get in touch</b><p><Link href="/contact" style={{color:"#aab4c2",fontSize:13}}>Start a project ↗</Link></p><p><a href="mailto:hello@eurabyte.com" style={{color:"#aab4c2",fontSize:13}}>hello@eurabyte.com</a></p></div>
      </div>
      <div style={{borderTop:"1px solid #293447",marginTop:42,paddingTop:20,color:"#8995a5",fontSize:11,display:"flex",justifyContent:"space-between",gap:15,flexWrap:"wrap"}}><span>© {new Date().getFullYear()} EURABYTE. All rights reserved.</span><Link href="/privacy">Privacy policy</Link></div>
    </div>
  </footer>;
}
