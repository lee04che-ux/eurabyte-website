
import {chromium} from 'playwright-core'
if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='qa/blank-records-20270101')throw Error('QA preview only')
// Request the package's bundled AL2023 libraries on the Linux build worker.
const original = process.env.AWS_EXECUTION_ENV
process.env.AWS_EXECUTION_ENV = 'AWS_Lambda_nodejs22.x'
const {default:server} = await import('@sparticuz/chromium')
const executablePath = await server.executablePath()
if (original === undefined) delete process.env.AWS_EXECUTION_ENV
else process.env.AWS_EXECUTION_ENV = original
const browser=await chromium.launch({args:server.args,executablePath,env:{HOME:'/tmp',TMPDIR:'/tmp',LD_LIBRARY_PATH:'/tmp/al2023/lib:'+ (process.env.LD_LIBRARY_PATH||'/usr/lib64')}})

import {build} from "esbuild"
import {readFileSync} from "node:fs"
const catalog=JSON.parse(readFileSync("lib/workspace-catalog.json","utf8"))
const bundle=await build({stdin:{contents:'import {createRoot} from "react-dom/client";import Editor from "./components/TrialWorkspace";import {modules} from "./lib/workspace";const root=createRoot(document.getElementById("app"));window.show=(i,rows=[],v=0)=>root.render(<Editor key={i+"-"+v} module={modules[i]} workspace={{id:"test",environment:"trial",businessName:"Local QA",subdomain:"isolated"}} initialRows={rows}/>);',resolveDir:process.cwd(),loader:'tsx'},jsx:'automatic',bundle:true,write:false,outfile:'app.js',define:{'process.env.NEXT_PUBLIC_SUPABASE_URL':'"https://localhost"','process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY':'"test-only"','process.env.NODE_ENV':'"production"'},plugins:[{name:"links",setup(b){b.onResolve({filter:/^next\/link$/},()=>({path:"link",namespace:"stub"}));b.onLoad({filter:/.*/,namespace:"stub"},()=>({contents:'export default "a"'}))}}]})
let fails=[]
try{
const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:320,height:740}})
p.setDefaultTimeout(3500)
p.on("dialog",d=>d.accept());p.on("pageerror",e=>console.log("QA_ERR",e.message.slice(0,125)))
await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width"><style>*{box-sizing:border-box}body{margin:0;font-family:Arial}</style><div id="app"></div>'}))
await p.goto("https://localhost/")
for(const file of bundle.outputFiles)if(file.path.endsWith(".css"))await p.addStyleTag({content:file.text});else await p.addScriptTag({content:file.text})
const click=name=>p.getByRole("button",{name,exact:true}).first().click()
await p.route('**/rest/v1/**',r=>r.fulfill({json:[]}));let records=[]
await p.route("**/api/workspaces/isolated/records",async route=>{
const b=route.request().postDataJSON(),now=new Date().toISOString()
const row={...b,updatedAt:now,createdAt:now}
records=records.filter(x=>x.id!==b.id)
if(b.action==="save")records.unshift(row)
await route.fulfill({json:{row,result:null,ok:true}})
})
for(const [i,m] of catalog.entries()){
records=[]
let step='mount'
try{
await p.evaluate(i=>window.show(i),i)
await p.getByRole("heading",{name:m.name,exact:true}).waitFor()

step='blank'
const form=p.locator('#editor form')
if(await p.locator('#records tbody tr').count())throw Error("expected empty")
let values={ref:"QA-701",phone:"919876543210",site:"https://qa.example.com/",opening:40,threshold:12,target:48,reserved:32,qty:5,discount:5,tax:10,amount:400,claim:300,completion:0,code:503,ms:700,invoice:100,delay:2,cutoff:30,sales:520,cost:140,prior:400,orders:5,rate:120,duration:60,break:15,planned:5,logged:0,estimate:4,actual:0}
let lines={order:[["Cable",2,140,140]],quote:[["Design",2,100]],billing:[["Install",2,100]],procure:[["Supplier A",50,10,2],["Supplier B",45,12,3]],stock:[["2026-10-01",-1,"Dispatch"]],pay:[["2026-10-01",40,"Receipt"]]}
for(const f of m.fields){
 if(!f.required||['lines','offers'].includes(f.key))continue
 const field=form.locator('[data-field="'+f.key+'"] :is(input,textarea,select)').first()
 step=f.key
 if(f.kind==='select'){if(f.key==='permission')await field.selectOption("Yes");continue}
 const val=f.kind==="date"?"2026-10-01":f.kind==="time"?(f.key==="end"?"15:00":"12:00"):String(values[f.key]??("Test "+f.key))
 await field.fill(val)
}
if(lines[m.id]){
 step='line items';const box=form.locator('fieldset').filter({has:p.locator('table')}).first()
 for(const [j,line] of lines[m.id].entries()){
 if(j)await box.getByText('Add row').click()
 for(const [col,value] of line.entries())await box.locator('tbody tr').nth(j).locator('input').nth(col).fill(String(value))
 }
}
step="save"
await click("Save record")
await p.locator('#records tbody tr').first().waitFor()
if(records.length!==1)throw Error("no record")
step="reload"
await p.evaluate(([i,rows])=>window.show(i,rows,1),[i,records])
await click("Edit")
await p.locator('#results strong').first().waitFor()
if((await p.locator('#results').innerText()).includes('NaN'))throw Error("NaN")
step="modify"
const field=form.locator('[data-field="'+m.summary+'"] input,[data-field="'+m.summary+'"] textarea').first()
const updated=m.id==="web"?"https://edit.example.com/":"Revised "+m.id
await field.fill(updated)
await click("Save record")
await p.locator('#records tbody').getByText(updated,{exact:false}).first().waitFor()
if(records.length!==1||records[0].data[m.summary]!==updated)throw Error("update")
step="document"
await click("Documents")
await click("Preview / PDF")
const [dl]=await Promise.all([p.waitForEvent("download",{timeout:9000}),click("Download PDF")])
if(readFileSync(await dl.path()).subarray(0,5).toString()!=="%PDF-")throw Error("invalid PDF")
await click("Close preview")
step="excel"
const [xl]=await Promise.all([p.waitForEvent("download"),click("Export Excel workbook")])
if(!readFileSync(await xl.path()).includes(Buffer.from(updated)))throw Error("missing edit")
step="remove"
await click("Remove")
await p.locator("#records tbody tr").waitFor({state:"detached"})
const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
if(overflow>1)throw Error("overflow "+overflow)
console.log("QA_OK",m.id)
}catch(e){fails.push(m.id);console.log("QA_FAIL",m.id,step,e.message.slice(0,130),await p.locator("form [role=alert]").allTextContents());if(fails.length>3)break}
}
console.log("QA_TOTAL",catalog.length,fails)
}finally{await browser.close()}
if(fails.length)process.exitCode=1
