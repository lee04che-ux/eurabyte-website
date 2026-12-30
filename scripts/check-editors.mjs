
import {chromium} from 'playwright-core'
if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='qa/app-editors-20261230')throw Error('QA preview only')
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
const bundle=await build({stdin:{contents:'import {createRoot} from "react-dom/client";import Editor from "./components/TrialWorkspace";import {modules} from "./lib/workspace";const root=createRoot(document.getElementById("app"));window.show=i=>root.render(<Editor key={i} module={modules[i]}/>);',resolveDir:process.cwd(),loader:'tsx'},jsx:'automatic',bundle:true,write:false,outfile:'app.js',define:{'process.env.NODE_ENV':'"production"'},plugins:[{name:"links",setup(b){b.onResolve({filter:/^next\/link$/},()=>({path:"link",namespace:"stub"}));b.onLoad({filter:/.*/,namespace:"stub"},()=>({contents:'export default "a"'}))}}]})
let fails=[]
try{
const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:320,height:740}})
p.setDefaultTimeout(2400)
p.on("dialog",d=>d.accept());p.on("pageerror",e=>console.log("QA_ERR",e.message.slice(0,125)))
await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width"><style>*{box-sizing:border-box}body{margin:0;font-family:Arial}</style><div id="app"></div>'}))
await p.goto("https://localhost/")
for(const file of bundle.outputFiles)if(file.path.endsWith(".css"))await p.addStyleTag({content:file.text});else await p.addScriptTag({content:file.text})
const click=name=>p.getByRole("button",{name,exact:true}).first().click()
for(const [i,m] of catalog.entries()){
let step='mount'
try{
await p.evaluate(i=>window.show(i),i)
await p.getByRole("heading",{name:m.name,exact:true}).waitFor()
await p.locator("#records tbody tr").nth(2).waitFor()
step="save"
const note=p.locator('#editor textarea').last()
if(await note.count() && !['order','quote','billing','stock','procure','pay'].includes(m.id))await note.fill("Updated sample")
await click("Save sample record")
await p.locator("form [role=status]").waitFor()
step="search"
const query=p.getByLabel("Search records")
const first=await p.locator("#records td").first().evaluate(el=>el.firstChild.textContent)
await query.fill(first)
await p.getByLabel("Filter status").selectOption(await p.locator('#records td').nth(1).textContent())
await click("Edit")
await p.locator("#results strong").first().waitFor()
step="export"
const [dl]=await Promise.all([p.waitForEvent("download"),click("Export Excel workbook")])
if(!dl.suggestedFilename().endsWith(".xlsx"))throw Error("download")
step="import"
await p.locator('input[accept=".xlsx"]').setInputFiles(await dl.path().then(path=>({name:dl.suggestedFilename(),mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:readFileSync(path)})))
await p.getByLabel("Record to review").waitFor({state:"attached"})
step="documents"
await click("Documents")
await click("Preview / PDF")
step="pdf"
const [pdf]=await Promise.all([p.waitForEvent("download",{timeout:8000}),click("Download PDF")])
if(readFileSync(await pdf.path()).subarray(0,5).toString()!=="%PDF-")throw Error("bad pdf")
await click("Close preview")
step="blank"
await click("New record")
if(await p.locator("#editor input:not([type=file]),#editor textarea").evaluateAll(els=>els.some(el=>el.value)))throw Error("not blank")
step="remove"
await click("Clear filters")
await click("Remove")
if(await p.locator("#records tbody tr").count()!==2)throw Error("remove failed")
await click("Reset examples")
await p.locator("#records tbody tr").nth(2).waitFor()
const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
console.log("QA_OK",m.id,overflow)
}catch(e){fails.push(m.id);console.log("QA_FAIL",m.id,step,e.message.slice(0,120),await p.locator('[role=alert]').allTextContents());if(fails.length>=4)break}
}
console.log("QA_TOTAL",catalog.length,fails)
}finally{await browser.close()}
if(fails.length)process.exitCode=1
