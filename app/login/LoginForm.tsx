"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {ArrowLeft,ArrowRight,ShieldCheck,LifeBuoy,Eye,EyeOff,LoaderCircle,Mail} from "lucide-react";
import {supabaseBrowser} from "@/lib/supabaseBrowser";
import ProductArt from "@/components/ProductArt";
import type {Product} from "@/lib/products";
import s from "./login.module.css";

type LoginProduct={slug:Product["slug"];name:string;title:string};
type Busy="google"|"email"|"reset"|"signup"|null;
export default function LoginForm({target,product,business,initialError,tenant=false}:{target:string;product?:LoginProduct;business?:string;initialError:boolean;tenant?:boolean}){
 const [error,setError]=useState(initialError?"Sign-in wasn't completed. Please try again.":"");
 const [busy,setBusy]=useState<Busy>(null);
 const [email,setEmail]=useState("");
 const [password,setPassword]=useState("");
 const [visible,setVisible]=useState(false);
 const [mode,setMode]=useState<"signin"|"reset"|"sent"|"signup"|"signup-sent">("signin");
 const cookieFlags="; Path=/; SameSite=Lax";
 const secureFlag=()=>window.location.protocol==="https:"?"; Secure":"";
 function clearRecovery(){document.cookie="eb_recovery=; Max-Age=0"+cookieFlags+secureFlag();}
 function rememberTarget(seconds:number){document.cookie="eb_return_to="+encodeURIComponent(target)+"; Max-Age="+seconds+cookieFlags+secureFlag();}
 async function emailLogin(e:React.FormEvent){
  e.preventDefault();setBusy("email");setError("");
  try{clearRecovery();const {error}=await supabaseBrowser().auth.signInWithPassword({email:email.trim(),password});if(error)throw error;window.location.replace(target);}
  catch{setError("Could not sign in. Check your email and password, or continue with Google.");setBusy(null);}
 }
 useEffect(()=>{
  let active=true;
  try{supabaseBrowser().auth.getUser().then(({data})=>{if(active&&data.user&&!data.user.is_anonymous)window.location.replace(target);}).catch(()=>{});}
  catch{if(active)setError("Sign-in is temporarily unavailable. Please try again later.");}
  return()=>{active=false;};
 },[target]);
 async function google(){
  setBusy("google");setError("");
  try{clearRecovery();rememberTarget(900);const {error}=await supabaseBrowser().auth.signInWithOAuth({provider:"google",options:{redirectTo:window.location.origin+"/auth/callback"}});if(error)throw error;}
  catch{setError("We couldn't connect to Google. Please try again.");setBusy(null);}
 }
 async function signup(e:React.FormEvent){
  e.preventDefault();if(password.length<12){setError("Choose a password with at least 12 characters.");return;}setBusy("signup");setError("");
  try{clearRecovery();rememberTarget(3600);const {data,error}=await supabaseBrowser().auth.signUp({email:email.trim(),password,options:{emailRedirectTo:window.location.origin+"/auth/callback"}});
   if(error)throw error;if(data.session&&data.user&&!data.user.is_anonymous){window.location.replace(target);return;}setPassword("");setMode("signup-sent");
  }catch{setError("Account registration could not be completed. Try again, sign in if you already have an account, or contact support.");}
  finally{setBusy(null);}
 }
 async function requestReset(e:React.FormEvent){
  e.preventDefault();setBusy("reset");setError("");
  try{
   rememberTarget(3600);
   document.cookie="eb_recovery=1; Max-Age=3600"+cookieFlags+secureFlag();
   const {error}=await supabaseBrowser().auth.resetPasswordForEmail(email.trim(),{redirectTo:window.location.origin+"/auth/callback"});
   if(error)throw error;
   setMode("sent");
  }catch{clearRecovery();setError("We couldn't request a reset link right now. Try again later or contact support.");}
  finally{setBusy(null);}
 }
 function changeMode(next:"signin"|"reset"|"signup"){setError("");setPassword("");setVisible(false);setMode(next);}
 const title=mode==="signup"?"Create your EURABYTE account":mode==="signup-sent"?"Check your email":mode==="reset"?"Reset your password":mode==="sent"?"Check your email":tenant?"Welcome back.":product?(target.startsWith("/checkout/")?"Subscribe to ":"Try ")+product.name:"Sign in to your workspace";
 const desc=mode==="signup"?"Register with your email and a secure password.":mode==="signup-sent"?"If registration is available for this address, open the verification link in this same browser.":mode==="reset"?"Enter the email address you use for this workspace.":mode==="sent"?"If an eligible account exists, a password reset link has been requested. Open it in this same browser.":tenant?business?"Sign in to your "+business+" workspace.":"Sign in to access your subscribed application.":product?(target.startsWith("/checkout/")?"Sign in to set up your subscription and private workspace.":"Sign in to open the interactive sample workspace."):"Use your Google account or email and password to access your EURABYTE applications.";
 return <main className={s.shell+(tenant?" "+s.tenantShell:"")}>
  <div className={s.inner}>
   {!tenant&&<Link href={product?"/products/"+product.slug:"/products"} className={s.back}><ArrowLeft size={17}/> {product?"Back to "+product.name:"Back to products"}</Link>}
   <section className={s.card} aria-labelledby="sign-in-title">
    <div className={s.brand}><img src="/favicon.svg?v=folded-e" width={32} height={39} alt=""/><div>{tenant&&product?<><strong>{product.name}</strong><small>by EURABYTE</small></>:<strong>EURABYTE</strong>}</div></div>
    <h1 id="sign-in-title">{title}</h1>
    <p className={s.desc}>{desc}</p>
    {!tenant&&product&&<div className={s.context}><ProductArt slug={product.slug} className={s.cover} priority/><div><strong>{product.name}</strong><span>{product.title}</span><small>{target.startsWith("/checkout/")?"Subscription checkout":"Interactive sample"}</small></div></div>}
    {mode==="signin"&&<>
     <button className={s.google} disabled={!!busy} aria-busy={busy==="google"} type="button" onClick={google}><svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.9-3.6 6.1-8.8 6.1-14.9Z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.6l-6.6-5c-1.8 1.2-4.2 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.2A20 20 0 0 0 24 44Z"/><path fill="#FBBC05" d="M12.6 27.9a12 12 0 0 1 0-7.8v-5.2H5.8a20 20 0 0 0 0 18.2Z"/><path fill="#EA4335" d="M24 11.7c3 0 5.6 1 7.7 3l5.8-5.8A19.3 19.3 0 0 0 24 4 20 20 0 0 0 5.8 14.9l6.8 5.2A12 12 0 0 1 24 11.7Z"/></svg><span>{busy==="google"?"Connecting to Google…":"Continue with Google"}</span>{busy==="google"?<LoaderCircle className={s.spin} size={18}/>:<ArrowRight size={18}/>}</button>
     <>
      <div className={s.or}><span>or sign in with email</span></div>
      <form className={s.form} onSubmit={emailLogin}>
       <div className={s.field}><label htmlFor="login-email">Email address</label><input id="login-email" name="email" type="email" autoComplete="username" placeholder="you@company.com" required disabled={!!busy} value={email} onChange={e=>setEmail(e.target.value)}/></div>
       <div className={s.field}><div className={s.fieldHeading}><label htmlFor="login-password">Password</label><button type="button" className={s.textButton} disabled={!!busy} onClick={()=>changeMode("reset")}>Forgot password?</button></div><div className={s.passwordField}><input id="login-password" name="password" type={visible?"text":"password"} autoComplete="current-password" placeholder="Enter your password" required disabled={!!busy} value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" className={s.visibility} aria-label={visible?"Hide password":"Show password"} aria-pressed={visible} disabled={!!busy} onClick={()=>setVisible(v=>!v)}>{visible?<EyeOff size={19}/>:<Eye size={19}/>}</button></div></div>
       <button className={s.primary} disabled={!!busy} aria-busy={busy==="email"} type="submit"><span>{busy==="email"?"Signing in…":"Sign in"}</span>{busy==="email"?<LoaderCircle className={s.spin} size={17}/>:<ArrowRight size={17}/>}</button>
      </form>
      <button type="button" className={s.backToSignIn} disabled={!!busy} onClick={()=>changeMode("signup")}>New to EURABYTE? Create an account <ArrowRight size={16}/></button>
     </>
    </>}
    {mode==="signup"&&<form className={s.form} onSubmit={signup}>
     <div className={s.field}><label htmlFor="signup-email">Email address</label><input id="signup-email" type="email" autoComplete="email" required disabled={!!busy} value={email} onChange={e=>setEmail(e.target.value)}/></div>
     <div className={s.field}><label htmlFor="signup-password">Password (at least 12 characters)</label><div className={s.passwordField}><input id="signup-password" type={visible?"text":"password"} autoComplete="new-password" required minLength={12} maxLength={128} disabled={!!busy} value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" className={s.visibility} aria-label={visible?"Hide password":"Show password"} onClick={()=>setVisible(v=>!v)}>{visible?<EyeOff size={19}/>:<Eye size={19}/>}</button></div></div>
     <p className={s.desc}>Review our <Link href="/privacy">privacy policy</Link> before registering.</p>
     <button className={s.primary} type="submit" disabled={!!busy}>{busy==="signup"?"Creating account…":"Create account"} <ArrowRight size={17}/></button>
     <button type="button" className={s.backToSignIn} disabled={!!busy} onClick={()=>changeMode("signin")}><ArrowLeft size={16}/> Back to sign in</button>
    </form>}
    {mode==="signup-sent"&&<button type="button" className={s.primary} onClick={()=>changeMode("signin")}>Back to sign in <ArrowRight size={17}/></button>}
    {mode==="reset"&&<form className={s.form} onSubmit={requestReset}>
     <div className={s.field}><label htmlFor="reset-email">Email address</label><input id="reset-email" name="email" type="email" autoComplete="email" placeholder="you@company.com" required disabled={!!busy} value={email} onChange={e=>setEmail(e.target.value)}/></div>
     <button className={s.primary} type="submit" disabled={!!busy} aria-busy={busy==="reset"}><span>{busy==="reset"?"Requesting link…":"Send reset link"}</span>{busy==="reset"?<LoaderCircle size={17} className={s.spin}/>:<Mail size={17}/>}</button>
     <button type="button" className={s.backToSignIn} disabled={!!busy} onClick={()=>changeMode("signin")}><ArrowLeft size={16}/> Back to sign in</button>
    </form>}
    {mode==="sent"&&<button type="button" className={s.primary} onClick={()=>changeMode("signin")}>Back to sign in <ArrowRight size={17}/></button>}
    {error&&<p className={s.error} role="alert">{error}</p>}
    <div className={s.secure}><ShieldCheck size={17}/> {tenant?"Secure and private workspace":"Secure authentication"}</div>
    {!tenant&&<><div className={s.divider}/><Link className={s.browse} href="/products">Browse products without signing in <ArrowRight size={15}/></Link></>}
   </section>
   <div className={s.support}><a href="mailto:contactus@eurabyte.com"><LifeBuoy size={15}/> Contact support</a><a href="https://eurabyte.com/privacy">Privacy policy</a></div>
  </div>
 </main>
}

