"use client";
import {useRef,useState} from "react";
import s from "./TrialWorkspace.module.css";
export default function BusinessLogoField({value,onChange,disabled}:{value:string;onChange:(v:string)=>void;disabled:boolean}){
 const input=useRef<HTMLInputElement>(null);const [error,setError]=useState("");const [loading,setLoading]=useState(false);
 async function load(file:File|undefined){if(!file)return;setError("");setLoading(true);try{
  if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>3000000)throw Error("Choose a PNG, JPEG or WebP under 3 MB.");
  const bitmap=await createImageBitmap(file);try{
   const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");if(!ctx)throw Error("Image processing unavailable.");
   let max=260,encoded="";while(max>=96){const scale=Math.min(1,max/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);encoded=canvas.toDataURL("image/jpeg",0.78);if(encoded.length<=18000)break;max-=32}
   if(encoded.length>18000||!encoded.startsWith("data:image/jpeg;base64,"))throw Error("Logo is still too large. Choose a simpler image.");onChange(encoded);
  }finally{bitmap.close()}
 }catch(e){setError(e instanceof Error?e.message:"Logo could not be loaded.");}finally{setLoading(false);if(input.current)input.current.value="";}}
 return <fieldset className={s.logoField}><legend>Business logo (optional)</legend>{value&&/^data:image\/(?:jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)&&<img className={s.logoPreview} src={value} alt="Business logo preview"/>}<div className={s.logoActions}><input ref={input} type="file" accept="image/png,image/jpeg,image/webp" aria-label="Upload business logo" disabled={disabled||loading} onChange={e=>void load(e.target.files?.[0])}/>{value&&<button type="button" className={s.secondary} disabled={disabled||loading} onClick={()=>onChange("")}>Remove logo</button>}</div>{loading&&<p role="status">Preparing logo…</p>}{error&&<p className={s.error} role="alert">{error}</p>}</fieldset>
}