import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
export const size={width:1200,height:630};
export const alt="EURABYTE — Make work move";
export default async function Image() {
 const brandMark = "data:image/png;base64," + (await readFile(join(process.cwd(), "public", "brand-mark.png"))).toString("base64");
 return new ImageResponse(<div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",justifyContent:"space-between",padding:70,color:"#f4f7ff",background:"#091421"}}>
 <div style={{display:"flex",alignItems:"center",gap:18,fontSize:34,color:"#f4f7ff"}}><img src={brandMark} width={72} height={72} style={{borderRadius:14}} alt=""/><span>EURABYTE</span></div><div style={{fontSize:112,maxWidth:930,fontWeight:700,letterSpacing:-6}}>Make work move.</div><div style={{fontSize:28,color:"#d2ff62"}}>Applications · Integrations · Automation</div></div>,size);
}
