"use client";
import {useState,useEffect} from "react";
import {Viewer} from "@/components/Reports";
import type {Snapshot} from "@/lib/report";
import {supabaseBrowser} from "@/lib/supabaseBrowser";
export default function Shared(){
 const [doc,set]=useState<{content:Snapshot;download:boolean}>(),[msg,say]=useState("Opening document…");
 useEffect(()=>{
 const k=location.hash.slice(1);
 async function read(){
 try{
 if(!/^[0-9a-f-]{36}$/.test(k))throw Error();
 const {data}=await supabaseBrowser().rpc("eb_open_document",{k});
 const c=data?.content;
 if(!c||![c.name,c.title,c.logo,c.color].every(x=>typeof x==="string")||!Array.isArray(c.lines)||!c.lines.every((l:unknown)=>Array.isArray(l)&&l.length===2&&l.every(v=>typeof v==="string")))throw Error();
 set(data)
 }catch{set(undefined);say("This document is unavailable or the link has expired.")}}
 read();const timer=setInterval(read,60000);return()=>clearInterval(timer)
 },[]);
 return doc?<Viewer doc={doc.content} download={doc.download}/>:<p style={{padding:48}}>{msg}</p>
}