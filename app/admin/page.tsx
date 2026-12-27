"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabaseBrowser";

type Enquiry = { id:string; created_at:string; name:string; email:string; company:string|null; country:string; service:string; budget:string|null; timeline:string|null; details:string; status:string; internal_notes:string|null; attribution?: Record<string,string> };
const statuses = ["new","reviewing","qualified","contacted","meeting","proposal","won","lost","spam"];
export default function AdminDashboard() {
 const [rows,setRows] = useState<Enquiry[]>([]);
 const [loading,setLoading] = useState(true);
 const [error,setError] = useState("");
 const [email,setEmail] = useState("");
 const [notes,setNotes] = useState<Record<string,string>>({});
 const [filter,setFilter] = useState("all");

 async function load() {
   setLoading(true); setError("");
   try {
   const supabase = supabaseBrowser();
   const {data:{session}} = await supabase.auth.getSession();
   if(!session) { window.location.href="/admin/login"; return; }
   setEmail(session.user.email || "");
   const response = await fetch("/api/admin/enquiries",{headers:{Authorization:`Bearer ${session.access_token}`}});
   const result = await response.json();
   if(!response.ok) { setRows([]); setNotes({}); setError(result.error || "Unable to load enquiries."); }
   else { setRows(result.enquiries || []); setNotes(Object.fromEntries((result.enquiries || []).map((r:Enquiry)=>[r.id,r.internal_notes || ""]))); }
   } catch { setRows([]); setNotes({}); setEmail(""); setError("Admin is unavailable. Check the Supabase environment configuration or try again."); }
   finally { setLoading(false); }
 }
 useEffect(()=>{ load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ },[]);
 async function update(id:string, patch:Record<string,string>) {
   try {
   const supabase = supabaseBrowser();
   const {data:{session}} = await supabase.auth.getSession();
   if(!session) { window.location.href="/admin/login"; return; }
   const response = await fetch("/api/admin/enquiries",{method:"PATCH",headers:{"Content-Type":"application/json",Authorization:`Bearer ${session.access_token}`},body:JSON.stringify({id,...patch})});
   const result = await response.json();
   if(!response.ok) setError(result.error || "Update failed."); else await load();
   } catch { setError("Unable to update enquiries. Check your connection or configuration."); }
 }
 async function logout(){ try { await supabaseBrowser().auth.signOut(); } catch { setError("Admin connection is unavailable."); } finally { setRows([]); setNotes({}); setEmail(""); window.location.href="/admin/login"; } }
 const sources = Object.entries(rows.reduce<Record<string, number>>((counts, row) => {
   const source = row.attribution?.utm_source || "Untagged";
   counts[source] = (counts[source] || 0) + 1;
   return counts;
 }, Object.create(null))).sort((a, b) => b[1] - a[1]);
 const visible = filter==="all" ? rows : rows.filter(r=>r.status===filter);
 return <main className="crm-page" style={{minHeight:"100vh",background:"#f4f7f8"}}>
  <header style={{background:"white",borderBottom:"1px solid #e5e9ee"}}><div className="container" style={{height:75,display:"flex",justifyContent:"space-between",alignItems:"center"}}><Link href="/" style={{fontSize:21,fontWeight:850}}><img src="/brand-mark-transparent.svg" alt="" width={32} height={32} style={{borderRadius:7,display:"inline-block",verticalAlign:"middle",marginRight:8,flexShrink:0}}/>EURABYTE<span className="muted" style={{fontSize:11,fontWeight:500,marginLeft:10}}>ADMIN</span></Link><div style={{display:"flex",gap:15,alignItems:"center"}}><span className="muted" style={{fontSize:12}}>{email}</span><button className="btn btn-light" onClick={logout} style={{padding:"9px 13px",fontSize:12}}>Sign out</button></div></div></header>
  <div className="container" style={{padding:"42px 0"}}>
   <div style={{display:"flex",justifyContent:"space-between",gap:15,alignItems:"end",flexWrap:"wrap"}}><div><div className="eyebrow">Lead management</div><h1 style={{fontSize:34,letterSpacing:"-.04em",margin:"10px 0"}}>Project enquiries</h1><p className="muted" style={{fontSize:13}}>Review incoming website enquiries and manage their progress.</p></div><button className="btn btn-dark" onClick={load}>Refresh ↻</button></div>
   <div style={{display:"flex",gap:8,flexWrap:"wrap",margin:"25px 0"}}><button className="btn btn-light" onClick={()=>setFilter("all")}>All ({rows.length})</button>{statuses.map(s=><button key={s} className="btn btn-light" onClick={()=>setFilter(s)} style={{padding:"9px 12px",fontSize:12,borderColor:filter===s?"#39B6A5":undefined}}>{s}</button>)}</div>
   {!loading && !error && rows.length > 0 && <section className="card" style={{marginBottom:20}}>
     <h2 style={{marginTop:0}}>Lead sources</h2>
     <p className="muted">Campaign sources across the enquiries loaded here.</p>
     <ul>{sources.map(([source, count]) => <li key={source}>{source} · {count}</li>)}</ul>
   </section>}
   {error && <p style={{color:"#a33125",background:"#fff0ee",padding:12,borderRadius:7}}>{error}</p>}
   {loading ? <p className="muted">Loading enquiries…</p> : visible.length===0 ? <div className="card"><b>No enquiries found.</b><p className="muted" style={{fontSize:13}}>New submissions will appear here after the database is configured.</p></div> :
    <div style={{display:"grid",gap:14}}>{visible.map(r=><article className="card" key={r.id}>
      <div style={{display:"flex",justifyContent:"space-between",gap:15,flexWrap:"wrap"}}><div><b style={{fontSize:17}}>{r.name}</b><div className="muted" style={{fontSize:12,marginTop:5}}>{r.email} · {r.company || "No company"} · {r.country}</div></div><div className="muted" style={{fontSize:11}}>{new Date(r.created_at).toLocaleString()}</div></div>
      <div style={{display:"flex",gap:8,flexWrap:"wrap",margin:"17px 0"}}><span className="eyebrow">{r.service}</span><span className="muted" style={{fontSize:11}}>Budget: {r.budget || "Not provided"}</span><span className="muted" style={{fontSize:11}}>Timeline: {r.timeline || "Not provided"}</span></div>
      {r.attribution?.workflow && <p>Workflow · {r.attribution.workflow}</p>}
      {r.attribution?.utm_campaign && <p className="muted">Campaign · {r.attribution.utm_campaign}</p>}
      <p style={{fontSize:13,lineHeight:1.7,whiteSpace:"pre-wrap"}}>{r.details}</p>
      <div style={{display:"grid",gridTemplateColumns:"minmax(150px,.5fr) 1fr auto",gap:10,alignItems:"end"}}>
       <div><label>Status</label><select value={r.status} onChange={e=>update(r.id,{status:e.target.value})}>{statuses.map(s=><option key={s}>{s}</option>)}</select></div>
       <div><label>Internal notes</label><input value={notes[r.id] || ""} onChange={e=>setNotes(p=>({...p,[r.id]:e.target.value}))} placeholder="Add a private note"/></div>
       <button className="btn btn-dark" onClick={()=>update(r.id,{internal_notes:notes[r.id] || ""})} style={{padding:"12px 15px",fontSize:12}}>Save note</button>
      </div>
    </article>)}</div>}
  </div>
 </main>;
}
