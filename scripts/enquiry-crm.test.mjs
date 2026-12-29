import test from "node:test";
import assert from "node:assert/strict";
import {recordEnquiry} from "../lib/enquiry-crm.mjs";
for(const duplicate of [false,true])test("one contact follow-up for "+(duplicate?"existing":"new")+" lead",async()=>{
 let tasks=0;
 await recordEnquiry("test",{email:"x+lead@example.com"},"sample",async(url,o)=>{
 if(url.endsWith("/contacts")&&duplicate)return new Response("",{status:409});
 if(url.includes("?"))assert.ok(url.endsWith("x%2Blead%40example.com?idProperty=email"));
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
