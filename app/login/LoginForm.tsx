"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {ArrowLeft,ArrowRight,LockKeyhole,LifeBuoy} from "lucide-react";
import {supabaseBrowser} from "@/lib/supabaseBrowser";
import ProductArt from "@/components/ProductArt";
import type {Product} from "@/lib/products";
import s from "./login.module.css";

type LoginProduct={slug:Product["slug"];name:string;title:string};
export default function LoginForm({target,product,initialError,tenant=false}:{target:string;product?:LoginProduct;initialError:boolean;tenant?:boolean}){
 const [error,setError]=useState(initialError?"Sign-in wasn't completed. Please try again.":"");
 const [busy,setBusy]=useState(false);
 const [email,setEmail]=useState("");const [password,setPassword]=useState("");
 async function emailLogin(e:React.FormEvent){e.preventDefault();setBusy(true);setError("");try{const {error}=await supabaseBrowser().auth.signInWithPassword({email,password});if(error)throw error;window.location.replace(target);}catch{setError("Could not sign in. Check your credentials or use Google.");setBusy(false);}}
 useEffect(()=>{
  let active=true;
  try{supabaseBrowser().auth.getUser().then(({data})=>{if(active&&data.user&&!data.user.is_anonymous)window.location.replace(target);}).catch(()=>{});}
  catch{if(active)setError("Sign-in is temporarily unavailable. Please try again later.");}
  return()=>{active=false;};
 },[target]);
 async function google(){
  setBusy(true);setError("");
  try{
   document.cookie="eb_return_to="+encodeURIComponent(target)+"; Path=/; Max-Age=900; SameSite=Lax"+(window.location.protocol==="https:"?"; Secure":"");
   const {error}=await supabaseBrowser().auth.signInWithOAuth({provider:"google",options:{redirectTo:window.location.origin+"/auth/callback"}});
   if(error)throw error;
  }catch{setError("We couldn't connect to Google. Please try again.");setBusy(false);}
 }
 return <main className={s.shell}>
  <div className={s.inner}>
   {!tenant&&<Link href={product?"/products/"+product.slug:"/products"} className={s.back}><ArrowLeft size={17}/> {product?"Back to "+product.name:"Back to products"}</Link>}
   <section className={s.card} aria-labelledby="sign-in-title">
    <div className={s.brand}><img src="/favicon.svg?v=folded-e" width={33} height={41} alt=""/><span>EURABYTE</span></div>
    <h1 id="sign-in-title">{product?(target.startsWith("/checkout/")?"Subscribe to ":"Try ")+product.name:"Sign in to your workspace"}</h1>
    <p className={s.desc}>{product?(target.startsWith("/checkout/")?"Sign in to set up your subscription and private workspace.":"Sign in to open the interactive sample workspace."):"Use your Google account to access your EURABYTE applications."}</p>
    {product&&<div className={s.context}><ProductArt slug={product.slug} className={s.cover} priority/><div><strong>{product.name}</strong><span>{product.title}</span><small>{target.startsWith("/checkout/")?"Subscription checkout":"Interactive sample"}</small></div></div>}
    <button className={s.google} disabled={busy} aria-busy={busy} onClick={google}><svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.9-3.6 6.1-8.8 6.1-14.9Z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.6l-6.6-5c-1.8 1.2-4.2 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.2A20 20 0 0 0 24 44Z"/><path fill="#FBBC05" d="M12.6 27.9a12 12 0 0 1 0-7.8v-5.2H5.8a20 20 0 0 0 0 18.2Z"/><path fill="#EA4335" d="M24 11.7c3 0 5.6 1 7.7 3l5.8-5.8A19.3 19.3 0 0 0 24 4 20 20 0 0 0 5.8 14.9l6.8 5.2A12 12 0 0 1 24 11.7Z"/></svg><span>{busy?"Connecting to Google…":"Continue with Google"}</span><ArrowRight size={18}/></button>
    {tenant&&<form onSubmit={emailLogin} style={{display:"grid",gap:12,marginTop:18}}><label>Email<input style={{display:"block",width:"100%",padding:12,border:"1px solid #aaa",borderRadius:8}} type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input style={{display:"block",width:"100%",padding:12,border:"1px solid #aaa",borderRadius:8}} type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label><button className={s.google} disabled={busy} type="submit">Sign in with email</button></form>}
    {error&&<p className={s.error} role="alert">{error}</p>}
    <div className={s.secure}><LockKeyhole size={15}/> Secure Google authentication</div>
    <div className={s.divider}/>
    {!tenant&&<Link className={s.browse} href="/products">Browse products without signing in <ArrowRight size={15}/></Link>}
   </section>
   <div className={s.support}><a href="mailto:contactus@eurabyte.com"><LifeBuoy size={15}/> Contact support</a><a href="https://eurabyte.com/privacy">Privacy policy</a></div>
  </div>
 </main>
}
