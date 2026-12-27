const assert=require("node:assert/strict"),ts=require("typescript"),fs=require("node:fs"),vm=require("node:vm");
const source=ts.transpileModule(fs.readFileSync("lib/workspace.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
const box={exports:{},require:(p)=>p==="./workspace-catalog.json"?require("../lib/workspace-catalog.json"):require(p),URL}; vm.runInNewContext(source,box);
const {modules,example,validate,csv,parseCSV}=box.exports;assert.equal(modules.length,17);
const m=(slug)=>modules.find(m=>m.slug===slug);const v=(slug,patch={},status,others=[])=>{const mod=m(slug);return validate(mod,{...example(mod),...patch},status||mod.statuses[0],others)};
for(const mod of modules){const res=v(mod.slug);assert.ok(Object.keys(res.result.metrics).length,mod.name);console.log(mod.name,"sample and calculation OK")}
assert.equal(v("orderflow").result.metrics["Order total ₹"],18500);
assert.throws(()=>v("orderflow",{lines:"SKU,1,20,10"},"Approved"),/Resolve/);
assert.throws(()=>v("quoteflow",{discount:"101"}),/rates/);
assert.throws(()=>v("payflow",{invoice:"100",payments:"2020-01-01,110,P-01"}),/receipts/);
assert.equal(v("followflow",{permission:"No"}).result.draft,"");
assert.equal(v("connectflow",{permission:"No"}).result.draft,"");
assert.throws(()=>v("stockflow",{reserved:"999999"}),/Stock/);
assert.throws(()=>v("socialflow",{published:""},"Published manually"),/HTTPS/);
assert.throws(()=>v("bookflow",{},"Scheduled",[{id:"other",status:"Scheduled",data:example(m("bookflow"))}]),/Overlapping/);
assert.throws(()=>v("reviewflow",{rating:"6"}),/Rating/);
assert.equal(parseCSV('"Fabric, blue",2,5',3)[0][0],"Fabric, blue");
assert.ok(csv(m("leadflow"),[{status:"New",data:{...example(m("leadflow")),company:"=1+1"}}]).includes("'=1+1"));
console.log("Cross-module exception checks passed.");
