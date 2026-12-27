const assert=require("node:assert/strict"),ts=require("typescript"),fs=require("node:fs"),vm=require("node:vm"),crypto=require("node:crypto").webcrypto;
const compile=(name,req)=>{const box={exports:{},require:req,URL,crypto};vm.runInNewContext(ts.transpileModule(fs.readFileSync(name,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,box);return box.exports};
const ws=compile("lib/workspace.ts",p=>p==="./workspace-catalog.json"?require("../lib/workspace-catalog.json"):require(p));
const ui=compile("lib/workspace-ui.ts",p=>p==="./workspace"?ws:require(p));
for(const m of ws.modules){
 const rows=ui.sampleRows(m);assert.equal(rows.length,3,m.name+" sample count");assert.equal(new Set(rows.map(r=>r.id)).size,3);
 for(const r of rows)assert.ok(ws.validate(m,r.data,r.status,rows,r.id).result);
 assert.ok(ui.quickFields[m.id].every(k=>m.fields.some(f=>f.key===k)));
 console.log(m.name,"3 valid demo records and editable preview fields");
}
assert.equal(ws.parseCSV(ui.serializeLines([["Item, A","1","2"]]),3)[0][0],"Item, A");
assert.equal(ws.validate(ws.moduleFor("orderflow"),{...ws.example(ws.moduleFor("orderflow")),lines:"ITEM-101,2,10,10"},"Draft").result.metrics["Order total ₹"],20);
console.log("Sample and live calculation tests passed.");
