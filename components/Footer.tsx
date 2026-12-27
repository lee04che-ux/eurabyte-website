import Link from "next/link";
export default function Footer() {
  return <footer style={{background:"#17213b",color:"white",padding:"54px 0 25px"}}>
    <div className="container">
      <div className="footer-grid">
        <div><Link href="/" style={{display:"inline-flex",alignItems:"center",gap:10,fontSize:25,fontWeight:850,letterSpacing:"-.06em"}}><img src="/favicon.svg?v=folded-e" alt="" width={24} style={{display:"block",flexShrink:0}}/>EURABYTE</Link><p style={{color:"#aab4c2",maxWidth:380,lineHeight:1.8,fontSize:14}}>We build software that helps businesses grow. Custom applications, business systems, integrations and intelligent automation.</p></div>
        <div><b style={{fontSize:13}}>Explore</b><p><a href="/#services" style={{color:"#aab4c2",fontSize:13}}>Services</a></p><p><Link href="/products" style={{color:"#aab4c2",fontSize:13}}>Products</Link></p><p><a href="/#work" style={{color:"#aab4c2",fontSize:13}}>Our work</a></p><p><a href="/#about" style={{color:"#aab4c2",fontSize:13}}>About</a></p></div>
        <div><b style={{fontSize:13}}>Get in touch</b><p><Link href="/contact" style={{color:"#aab4c2",fontSize:13}}>Start a project ↗</Link></p><p><a href="mailto:contactus@eurabyte.com" style={{color:"#aab4c2",fontSize:13}}>contactus@eurabyte.com</a></p></div>
      </div>
      <div style={{borderTop:"1px solid #293447",marginTop:42,paddingTop:20,color:"#8995a5",fontSize:11,display:"flex",justifyContent:"space-between",gap:15,flexWrap:"wrap"}}><span>© {new Date().getFullYear()} EURABYTE. All rights reserved.</span><Link href="/privacy">Privacy policy</Link></div>
    </div>
  </footer>;
}
