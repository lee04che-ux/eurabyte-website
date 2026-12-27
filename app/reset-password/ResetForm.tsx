"use client";
import {useState} from "react";
import {ArrowRight,Eye,EyeOff,ShieldCheck,LoaderCircle} from "lucide-react";
import {supabaseBrowser} from "@/lib/supabaseBrowser";
import s from "../login/login.module.css";

export default function ResetForm({target,expectedUser}:{target:string;expectedUser:string}){
 const [password,setPassword]=useState("");
 const [confirm,setConfirm]=useState("");
 const [visible,setVisible]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 async function save(e:React.FormEvent){
  e.preventDefault();setError("");
  if(password!==confirm){setError("Passwords do not match.");return;}
  setBusy(true);
  try{
   const client=supabaseBrowser();
   const {data,error}=await client.auth.getUser();
   if(error||!data.user||data.user.id!==expectedUser||data.user.is_anonymous)throw Error("Session changed");
   const result=await client.auth.updateUser({password});
   if(result.error)throw result.error;
   window.location.replace(target);
  }catch{setError("Unable to update your password. Use a stronger password, request a new link, or contact support.");setBusy(false);}
 }
 return <main className={s.shell+" "+s.tenantShell}><div className={s.inner}><section className={s.card} aria-labelledby="reset-title">
  <div className={s.brand}><img src="/favicon.svg?v=folded-e" width={32} height={39} alt=""/><div><strong>EURABYTE</strong></div></div>
  <h1 id="reset-title">Choose a new password</h1><p className={s.desc}>Use at least 8 characters and choose a password you haven't used before.</p>
  <form className={s.form} onSubmit={save}>
   <div className={s.field}><label htmlFor="new-password">New password</label><div className={s.passwordField}><input id="new-password" name="new-password" required minLength={8} type={visible?"text":"password"} autoComplete="new-password" disabled={busy} value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" className={s.visibility} aria-label={visible?"Hide password":"Show password"} aria-pressed={visible} disabled={busy} onClick={()=>setVisible(v=>!v)}>{visible?<EyeOff size={19}/>:<Eye size={19}/>}</button></div></div>
   <div className={s.field}><label htmlFor="confirm-password">Confirm password</label><input id="confirm-password" name="confirm-password" required minLength={8} type={visible?"text":"password"} autoComplete="new-password" disabled={busy} value={confirm} onChange={e=>setConfirm(e.target.value)}/></div>
   <button type="submit" className={s.primary} disabled={busy} aria-busy={busy}>{busy?"Updating password…":"Update password"}{busy?<LoaderCircle size={17} className={s.spin}/>:<ArrowRight size={17}/>}</button>
  </form>{error&&<p className={s.error} role="alert">{error}</p>}<div className={s.secure}><ShieldCheck size={17}/> Secure password recovery</div>
 </section><div className={s.support}><a href="mailto:contactus@eurabyte.com">Contact support</a></div></div></main>
}
