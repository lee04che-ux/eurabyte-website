"use client";
import {useEffect,useState} from "react";
import {supabaseBrowser} from "@/lib/supabaseBrowser";
export default function SummarySchedule({id}:{id:string}){
 const [days,frequency]=useState(7),[zone,setZone]=useState("UTC"),[hour,setHour]=useState(9),[msg,say]=useState("Checking schedule…");
 useEffect(()=>{
 setZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
 supabaseBrowser().from("eb_schedules").select("*").eq("workspace_id",id).maybeSingle().then(({data,error})=>{
 if(data){frequency(data.cadence);setHour(data.hour);setZone(data.zone)}
 say(error?"Schedule unavailable.":data?"Active · last delivery "+(data.last_run||"pending"):"No schedule yet.")
 })
 },[id]);
 async function change(stop:boolean){
 const db=supabaseBrowser().from("eb_schedules");
 const {error}=await (stop?db.delete().eq("workspace_id",id):db.upsert({workspace_id:id,cadence:days,zone,hour}));
 say(error?"Could not save. Check your time zone and access.":stop?"Schedule stopped.":"Schedule saved. Look for the next report in your archive.")
 }
 return <details><summary>Schedule a private status report</summary><p>Get record counts by status in this archive. The first report arrives after the selected hour, then at the chosen interval. Monthly reports repeat on the first day of the month. No email is sent.</p>
 <label>Days between reports (0 monthly, 1 daily, 7 weekly) <input type="number" min={0} max={365} value={days} onChange={e=>frequency(+e.target.value)}/></label>
 <label> Local hour (0–23) <input type="number" min={0} max={23} value={hour} onChange={e=>setHour(+e.target.value)}/></label>
 <label> Time zone <input value={zone} onChange={e=>setZone(e.target.value)}/></label>
 <button onClick={()=>change(false)}>Save schedule</button> <button onClick={()=>change(true)}>Stop</button>
 <p role="status">{msg}</p></details>
}