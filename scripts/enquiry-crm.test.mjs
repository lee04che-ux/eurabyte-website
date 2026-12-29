import test from "node:test";
import assert from "node:assert/strict";
import {recordEnquiry,nextBusinessDay} from "../lib/enquiry-crm.mjs";
for(const duplicate of [false,true])test("one contact follow-up for "+(duplicate?"existing":"new")+" lead",async()=>{
 let tasks=0;
 await recordEnquiry("test",{email:"x+lead@example.com"},"sample",async(url,o)=>{
 if(url.endsWith("/contacts")&&duplicate)return new Response("",{status:409});
 if(url.includes("?"))assert.ok(url.endsWith("x%2Blead%40example.com?idProperty=email&properties=hubspot_owner_id"));
 if(url.endsWith("/tasks")){
 tasks++;const body=JSON.parse(o.body);
 assert.equal(body.associations[0].to.id,"234");
 assert.equal(Date.parse(body.properties.hs_timestamp),86400000);
 }
 return Response.json({id:"234"})
 },0);
 assert.equal(tasks,1)
});
test("surface denied contacts without creating a task",async()=>{await assert.rejects(recordEnquiry("mock",{},"test",async()=>new Response("",{status:403})),/CONTACT_403/)});

test("India business days including a Friday just after midnight",()=>{
 for(const [from,to] of [[3,6],[4,6],[5,6],[6,7]]){
  const now=Date.UTC(2026,11,from,19);
  assert.equal(Date.parse(nextBusinessDay(now)),Date.UTC(2026,11,to,19));
 }
});
for(const existing of [null,"123",""])test("route new tasks and respect existing ownership "+JSON.stringify(existing),async()=>{
 const result=await recordEnquiry("mock",{email:"test@example.com"},"sample",async(url,o)=>{
 const body=o.body&&JSON.parse(o.body);
 if(url.endsWith("/contacts")){
  assert.equal(body.properties.hubspot_owner_id,"456");
  if(existing!==null)return new Response("",{status:409});
 }else if(url.includes("?")){
  assert.equal(o.method,"GET");
  return Response.json({id:"234",properties:{hubspot_owner_id:existing}});
 }else{
  assert.ok(url.endsWith("/tasks"));
  assert.equal(body.properties.hubspot_owner_id,existing||"456");
  return Response.json({id:"678"});
 }
 return Response.json({id:"234"});
 },0,"456");
 assert.equal(result,"678");
});
