"use client";
import { useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabaseBrowser";

export default function AdminLogin() {
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  async function submit(e:React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const supabase = supabaseBrowser();
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      window.location.href = "/admin";
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to sign in."); }
    finally { setBusy(false); }
  }
  return <main className="crm-login" style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:20,background:"#f4f7f8"}}>
    <div className="card" style={{width:"min(430px,100%)",padding:32}}>
      <Link href="/" style={{fontSize:22,fontWeight:850,letterSpacing:"-.06em"}}><img src="/brand-mark-transparent.svg" alt="" width={32} height={32} style={{borderRadius:7,display:"inline-block",verticalAlign:"middle",marginRight:8,flexShrink:0}}/>EURABYTE</Link>
      <div className="eyebrow" style={{marginTop:35}}>Private workspace</div><h1 style={{fontSize:30,letterSpacing:"-.04em"}}>Admin sign in</h1>
      <p className="muted" style={{fontSize:13,lineHeight:1.7}}>Sign in with an authorised EURABYTE administrator account.</p>
      <form onSubmit={submit} style={{display:"grid",gap:16,marginTop:25}}>
        <div><label htmlFor="email">Email</label><input id="email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} /></div>
        <div><label htmlFor="password">Password</label><input id="password" type="password" required value={password} onChange={e=>setPassword(e.target.value)} /></div>
        {error && <p style={{color:"#a33125",fontSize:13}}>{error}</p>}
        <button className="btn btn-dark" disabled={busy}>{busy?"Signing in…":"Sign in"}</button>
      </form>
      <p className="muted" style={{fontSize:11,marginTop:22}}>Administrator accounts must be created in Supabase Auth and included in the server-side ADMIN_EMAILS setting.</p>
    </div>
  </main>;
}
