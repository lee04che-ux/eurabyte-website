
import {chromium} from 'playwright-core'
if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='qa/mobile-release-20261229')throw Error('QA preview only')
// Request the package's bundled AL2023 libraries on the Linux build worker.
const original = process.env.AWS_EXECUTION_ENV
process.env.AWS_EXECUTION_ENV = 'AWS_Lambda_nodejs22.x'
const {default:server} = await import('@sparticuz/chromium')
const executablePath = await server.executablePath()
if (original === undefined) delete process.env.AWS_EXECUTION_ENV
else process.env.AWS_EXECUTION_ENV = original
const browser=await chromium.launch({args:server.args,executablePath,env:{HOME:'/tmp',TMPDIR:'/tmp',LD_LIBRARY_PATH:'/tmp/al2023/lib:'+ (process.env.LD_LIBRARY_PATH||'/usr/lib64')}})
let failures=0
try{
const testPage=await browser.newPage()
const fixture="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"
const result=await testPage.evaluate(async base64=>{
 // Read only the tabular data in EURABYTE workbooks, entirely on this device.
async function readTables(file){
 const limit=8*1024*1024;
 if(!/\.xlsx$/i.test(file.name)||file.size>limit)throw Error("Choose an .xlsx export up to 8 MB.");
 const bytes=new Uint8Array(await file.arrayBuffer()),view=new DataView(bytes.buffer);
 const u16=(i)=>view.getUint16(i,true),u32=(i)=>view.getUint32(i,true);
 const decoder=new TextDecoder("utf-8",{fatal:true});
 const end=bytes.length-22;
 if(end<0||u32(end)!==0x06054b50||u16(end+10)>128)throw Error("Choose an unencrypted Excel workbook.");
 let pos=u32(end+16),remaining=limit;
 const docs=new Map();
 for(let i=0;i<u16(end+10);i++){
  if(u32(pos)!==0x02014b50)throw Error("Invalid workbook index.");
  const method=u16(pos+10),size=u32(pos+20),length=u32(pos+24),local=u32(pos+42),n=u16(pos+28);
  const name=decoder.decode(bytes.subarray(pos+46,pos+46+n)),crc=u32(pos+16);
  pos+=46+n+u16(pos+30)+u16(pos+32);
  if(!/^xl\/(workbook|sharedStrings|worksheets\/sheet[1-5])\.xml$/.test(name))continue;
  if(docs.has(name)||length>remaining||u32(local)!==0x04034b50||![0,8].includes(method))throw Error("Unsupported or oversized worksheet.");
  remaining-=length;
  const start=local+30+u16(local+26)+u16(local+28);
  if(start+size>end)throw Error("Incomplete worksheet.");
  const packed=bytes.slice(start,start+size);
  let raw=packed;
  if(method===8){
   const reader=new Blob([packed]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
   raw=new Uint8Array(length);let offset=0;
   for(;;){const chunk=await reader.read();if(chunk.done)break;
    if(offset+chunk.value.length>length){await reader.cancel();throw Error("Invalid workbook size.")}
    raw.set(chunk.value,offset);offset+=chunk.value.length}
   if(offset!==length)throw Error("Incomplete workbook.");
  }
  let checksum=0xffffffff;
  for(const b of raw){checksum^=b;for(let k=0;k<8;k++)checksum=(checksum>>>1)^((checksum&1)?0xedb88320:0)}
  if(length!==raw.length||((checksum^0xffffffff)>>>0)!==crc)throw Error("Damaged workbook.");
  const xml=decoder.decode(raw);
  if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error("Unsupported workbook XML.");
  const doc=new DOMParser().parseFromString(xml,"application/xml");
  if(doc.querySelector("parsererror"))throw Error("Invalid Excel XML.");
  docs.set(name,doc);
 }
 const names=Array.from(docs.get("xl/workbook.xml")?.querySelectorAll("sheet")??[],s=>s.getAttribute("name"));
 if(names[0]!=="Records"||names.at(-1)!=="Results"||names.length>5)throw Error("Use a workbook exported from this product.");
 const values=Array.from(docs.get("xl/sharedStrings.xml")?.querySelectorAll("si")??[],s=>s.textContent||"");
 return names.slice(0,-1).map((name,i)=>{
  if(name!==["Records","Line items","Charges","Additional taxes"][i])throw Error("Keep the original sheet order.");
  const doc=docs.get("xl/worksheets/sheet"+(i+1)+".xml");
  if(!doc||doc.querySelector("f"))throw Error("Keep the original sheets and paste values only, without formulas.");
  const rows=Array.from(doc.querySelectorAll("sheetData > row"));
  if(rows.length>15001)throw Error("Split this workbook into smaller files.");
  return rows.map(row=>{
   const cells=[];
   for(const cell of Array.from(row.querySelectorAll("c"))){
    const ref=cell.getAttribute("r")?.match(/^([A-Z]{1,2})\d+$/)?.[1];
    if(!ref)throw Error("Invalid cell reference.");
    const col=Array.from(ref).reduce((a,c)=>a*26+c.charCodeAt(0)-64,0)-1;
    if(col>100)throw Error("Too many columns.");
    const t=cell.getAttribute("t"),v=cell.querySelector("v")?.textContent??"";
    if(t==="e"||t==="s"&&values[Number(v)]===undefined)throw Error("Correct Excel cell errors before import.");
    cells[col]=t==="s"?values[Number(v)]:t==="inlineStr"?cell.querySelector("is")?.textContent??"":v;
   }
   return cells;
  }).filter(row=>row.some(Boolean));
 });
}

 const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0))
 const rows=await readTables(new File([bytes],"billing.xlsx"))
 if(rows.length!==4||rows[0].length!==4||rows[0][0][0]!=="Record ID")throw Error("Incorrect import")
 let failed=false
 try{await readTables(new File([bytes.slice(0,500)],"bad.xlsx"))}catch{failed=true}
 if(!failed)throw Error("Truncation not rejected")
 return rows.map(table=>table.length)
},fixture)
console.log('EXCEL_REVIEW_OK',JSON.stringify(result))
await testPage.close()
const page=await browser.newPage({isMobile:true,hasTouch:true})
await page.route('**/*',r=>{const req=r.request();return req.method()==='GET'&&new URL(req.url()).origin==='https://eurabyte.com'?r.continue():r.abort()})
const links=new Set()
page.on('pageerror',e=>{console.log('AUDIT_JS',new URL(page.url()).pathname,e.name);failures++})
const catalog = ["orderflow","quoteflow","payflow","procureflow","leadflow","followflow","reviewflow","retainflow","connectflow","chatflow","bookflow","stockflow","insightflow","teamflow","webcare","socialflow","voiceflow","billingflow","expenseflow","projectflow","assetflow","serviceflow","timeflow"]
for(const path of ['/pricing','/','/products','/login','/contact','/privacy',...catalog.map(s=>'/products/'+s)]){
 try{
 const res=await page.goto('https://eurabyte.com'+path,{waitUntil:'load',timeout:20000})
 if(!res.ok())throw Error('HTTP '+res.status())
 await page.locator('h1').first().waitFor({timeout:4000})
 const details=await page.evaluate(()=>({
 links:Array.from(document.links).filter(a=>a.origin===location.origin).map(a=>a.pathname),
 missingAlt:document.querySelectorAll("img:not([alt])").length,
 broken:Array.from(document.images).filter(i=>i.complete&&!i.naturalWidth).length,
 titles:document.querySelectorAll('h1').length,
 canonical:document.querySelector('link[rel=canonical]')?.href
 }))
 details.links.forEach(l=>links.add(l))
 if(details.missingAlt||details.broken||details.titles!==1)console.log('AUDIT_CONTENT',path,details.missingAlt,details.broken,details.titles)
 if(path.startsWith('/products/')&&details.canonical!==page.url())throw Error('Canonical mismatch')
 for(const width of [320,375,430,768,1440]){
 await page.setViewportSize({width,height:844})
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
 const info=await page.evaluate(()=>({width:document.documentElement.scrollWidth,overflow:Array.from(document.querySelectorAll('main *')).filter(x=>x.getBoundingClientRect().right>innerWidth+3).slice(0,3).map(e=>e.tagName+'.'+e.className)}))
 if(info.width>width+1){console.log("MOBILE_OVERFLOW",path,width,JSON.stringify(info));failures++}
 }
 if(path==='/pricing'){
 await page.setViewportSize({width:375,height:812})
 if(await page.locator('select').first().locator('option').count()!==28)throw Error('Expected 28 currencies')
 await page.getByRole('checkbox',{name:/Annual billing/}).check({timeout:4000})
 await page.getByText(/4,800\.00/).first().waitFor({timeout:3000})
 await page.locator('select').first().selectOption('EUR',{timeout:3000})
 await page.getByText(/182\.40/).first().waitFor({timeout:3000})
 }
 console.log('MOBILE_CHECK',path,'5 widths')
 }catch(e){failures++;console.log('MOBILE_ERROR',path,e.message.split('\n')[0].slice(0,120))}
}
console.log('AUDIT_LINKS',JSON.stringify([...links].filter(l=>!l.startsWith('/products/')&&!l.startsWith('/checkout/')&&!l.startsWith('/workspace/'))))
for(const slug of catalog){
 for(const path of ['/checkout/'+slug,'/workspace/tools/'+slug]){
 try{
 const response=await page.goto('https://eurabyte.com'+path,{waitUntil:'domcontentloaded',timeout:12000})
 const url=new URL(page.url())
 if(!response.ok()||url.pathname!='/login'||url.searchParams.get('next')!==path)throw Error('Unexpected sign-in destination')
 }catch{console.log('AUDIT_LOGIN_ERROR',path);failures++}
 }
}
console.log('AUDIT_LOGIN_CHECKS',catalog.length*2)
}finally{await browser.close()}
console.log('MOBILE_RESULT',failures)
if(failures)process.exitCode=1
