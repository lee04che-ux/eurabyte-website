import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

async function authorised(req:Request) {
 const header=req.headers.get("authorization") || "";
 const token=header.startsWith("Bearer ") ? header.slice(7) : "";
 if(!token || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return false;
 const authClient=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
 const {data,error}=await authClient.auth.getUser(token);
 if(error || !data.user?.email) return false;
 const allow=(process.env.ADMIN_EMAILS || "").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
 return allow.includes(data.user.email.toLowerCase());
}
export async function GET(req:Request) {
 if(!(await authorised(req))) return NextResponse.json({error:"Not authorised."},{status:401});
 const db=supabaseAdmin(); if(!db) return NextResponse.json({error:"Database is not configured."},{status:503});
 const {data,error}=await db.from("enquiries").select("*").order("created_at",{ascending:false}).limit(500);
 if(error) return NextResponse.json({error:"Unable to retrieve enquiries."},{status:500});
 return NextResponse.json({enquiries:data});
}
export async function PATCH(req:Request) {
 if(!(await authorised(req))) return NextResponse.json({error:"Not authorised."},{status:401});
 const body=await req.json(); const {id,status,internal_notes}=body;
 if(!id || (!status && internal_notes===undefined)) return NextResponse.json({error:"Missing update fields."},{status:400});
 const patch:Record<string,string>={};
 if(status) {
   const allowed=["new","reviewing","qualified","contacted","meeting","proposal","won","lost","spam"];
   if(!allowed.includes(status)) return NextResponse.json({error:"Invalid status."},{status:400});
   patch.status=status;
 }
 if(internal_notes!==undefined) patch.internal_notes=String(internal_notes).slice(0,5000);
 const db=supabaseAdmin(); if(!db) return NextResponse.json({error:"Database is not configured."},{status:503});
 const {error}=await db.from("enquiries").update(patch).eq("id",id);
 if(error) return NextResponse.json({error:"Unable to update enquiry."},{status:500});
 return NextResponse.json({ok:true});
}
