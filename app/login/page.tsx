"use client";
import {useState} from "react";
import Link from "next/link";
import {supabaseBrowser} from "@/lib/supabaseBrowser";
export default function Login(){
 const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
 async function google(){setBusy(true);setError("");try{const {error}=await supabaseBrowser().auth.signInWithOAuth({provider:"google",options:{redirectTo:window.location.origin+"/auth/callback"}});if(error)throw error;}catch(e){setError(e instanceof Error?e.message:"Unable to sign in");setBusy(false);}}
 return <main style={{minHeight:"100vh",background:"#f4f7f8",display:"grid",placeItems:"center",padding:24}}><section className="card" style={{width:"100%",maxWidth:460,padding:40}}><Link href="/"><img src="/logo.svg" alt="EURABYTE" width={180}/></Link><div className="eyebrow" style={{marginTop:32}}>Customer workspace</div><h1 style={{fontSize:36,letterSpacing:"-.04em"}}>Welcome to EURABYTE</h1><p className="muted">Sign in to access your business applications.</p><button className="btn btn-dark" style={{width:"100%",marginTop:20}} disabled={busy} onClick={google}>{busy?"Connecting…":"Continue with Google"}</button>{error&&<p role="alert">{error}</p>}<p><Link href="/">Back to website</Link></p></section></main>;
}