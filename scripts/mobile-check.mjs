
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
const testPage=await browser.newPage({isMobile:true,hasTouch:true})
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
const page=testPage
await page.route('**/*',r=>{const req=r.request();return req.method()==='GET'&&new URL(req.url()).origin==='https://eurabyte.com'?r.continue():r.abort()})
const links=new Set()
page.on('pageerror',e=>{console.log('AUDIT_JS',new URL(page.url()).pathname,e.name);failures++})
const catalog = ["orderflow","quoteflow","payflow","procureflow","leadflow","followflow","reviewflow","retainflow","connectflow","chatflow","bookflow","stockflow","insightflow","teamflow","webcare","socialflow","voiceflow","billingflow","expenseflow","projectflow","assetflow","serviceflow","timeflow"]
for(const path of ['/','/products','/pricing','/login','/contact','/privacy','/products/orderflow']){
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
 for(const width of [320,375,390,430,768,1440]){
 await page.setViewportSize({width,height:844})
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
 const info=await page.evaluate(()=>({width:document.documentElement.scrollWidth,overflow:Array.from(document.querySelectorAll('main *')).filter(x=>x.getBoundingClientRect().right>innerWidth+3).slice(0,3).map(e=>e.tagName+'.'+e.className)}))
 if(width===390&&['/','/products','/pricing','/contact','/login','/products/orderflow'].includes(path)){
 if(['/','/products','/pricing'].includes(path)){
 const shot=await page.screenshot({type:'jpeg',quality:54})
 const data=shot.toString('base64')
 for(let start=0;start<data.length;start+=1500)console.log('MOBILE_JPEG',path,start,data.slice(start,start+1500))
 }
 const metrics=await page.evaluate(()=>({
 h1:Math.round(document.querySelector('h1').getBoundingClientRect().height),
 minInput:Math.min(...Array.from(document.querySelectorAll('input:not([type=checkbox]),select,textarea')).filter(el=>el.clientWidth>0).map(el=>parseFloat(getComputedStyle(el).fontSize))),
 menu:document.querySelector('[aria-label="Navigation menu"]')?.clientHeight
 }))
 console.log("PHONE_LAYOUT",path,JSON.stringify(metrics))
 if(metrics.minInput<16||metrics.menu<44)throw Error("Phone control size")
 if(path==='/'){
 const menu=page.locator('[aria-label="Navigation menu"]')
 const pop=page.getByRole('navigation',{name:'Mobile navigation'})
 await menu.tap({timeout:5000})
 await pop.waitFor({state:'visible',timeout:2500})
 await page.keyboard.press('Escape')
 await pop.waitFor({state:'hidden',timeout:2500})
 await menu.tap({timeout:2500})
 await pop.getByText('Services',{exact:true}).tap({timeout:2500})
 await pop.waitFor({state:'hidden',timeout:2500})
 if(!page.url().endsWith('#services'))throw Error('Section navigation failed')
 await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
 console.log('PHONE_MENU_OK')
 }
 }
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
 console.log('MOBILE_CHECK',path,'6 widths')
 }catch(e){failures++;console.log('MOBILE_ERROR',path,e.message.split('\n')[0].slice(0,120))}
}
console.log('AUDIT_LINKS',JSON.stringify([...links].filter(l=>!l.startsWith('/products/')&&!l.startsWith('/checkout/')&&!l.startsWith('/workspace/'))))
for(const loc of ['/dashboard','/dashboard/profile','/dashboard/subscriptions','/dashboard/billing','/dashboard/applications','/shared','/reset-password','/admin/login']){
 const res=await page.goto("https://eurabyte.com"+loc,{waitUntil:'load'})
 console.log('AUDIT_PAGE',loc,res.status(),new URL(page.url()).pathname)
}
for(const slug of []){
 for(const path of ['/checkout/'+slug,'/workspace/tools/'+slug]){
 try{
 const response=await page.goto('https://eurabyte.com'+path,{waitUntil:'domcontentloaded',timeout:12000})
 const url=new URL(page.url())
 if(!response.ok()||url.pathname!='/login'||url.searchParams.get('next')!==path)throw Error('Unexpected sign-in destination')
 }catch{console.log('AUDIT_LOGIN_ERROR',path);failures++}
 }
}

await page.goto('about:blank')
await page.setContent("<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><style>*{box-sizing:border-box}body{margin:0}input{width:100%;font-size:16px}.main{background:#faf9f6;min-height:78vh;color:#17213b}.wrap{width:min(1180px,calc(100% - 48px));margin:auto;padding:32px 0 64px;display:grid;gap:22px}.crumb{display:flex;justify-content:space-between;align-items:center;gap:14px;font-size:13px;color:#1266b4}.crumb a{display:flex;align-items:center;gap:7px}.heading{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;flex-wrap:wrap}.tag{font-size:12px;font-weight:650;color:#1266b4}.heading h1{margin:6px 0;font-size:clamp(32px,5vw,52px);letter-spacing:-.05em}.heading p,.guide{color:#52616b;line-height:1.6;font-size:14px}.heading p{margin:0}.notice{background:#eaf4f7;border:1px solid #d5e8ed;border-radius:8px;padding:14px 17px;display:flex;gap:10px;flex-wrap:wrap;font-size:13px;color:#294b63}.layout{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:18px;align-items:start}.card{background:white;border:1px solid #e4e2db;border-radius:12px;padding:22px;min-width:0}.cardHead{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.card h2{font-size:21px;margin:0;letter-spacing:-.03em}.card h3{font-size:16px;font-weight:650;margin:20px 0 8px}.form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:18px}.form label{margin:0;display:grid;gap:7px;color:#26374b;font-size:13px;min-width:0}.form input,.form select,.form textarea{font-weight:400;min-width:0}.wide,.actions,.success,.error{grid-column:1/-1}.actions{display:flex;flex-wrap:wrap;gap:9px;margin-top:8px}.primary,.secondary{display:inline-flex;align-items:center;gap:8px;padding:10px 14px;border:1px solid #d8e0e3;border-radius:7px;background:white;color:#17213b;font-size:13px;font-weight:650;cursor:pointer}.primary{background:#17213b;color:#fff;border-color:#17213b}.primary:hover{background:#1266b4}.secondary:hover{border-color:#1266b4;color:#1266b4}.secondary:disabled{opacity:.5;cursor:default}.metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:10px;margin-top:16px}.metrics>div{display:grid;gap:6px;border-radius:8px;padding:14px;background:#eef5f7;min-width:0}.metrics small{color:#52616b;font-size:12px}.metrics strong{font-size:20px;overflow-wrap:anywhere}.tableScroll{overflow:auto;margin-top:14px}.tableScroll table{border-collapse:collapse;width:100%;font-size:13px}.tableScroll th,.tableScroll td{text-align:left;padding:10px 12px;border-bottom:1px solid #e4e2db;white-space:nowrap}.tableScroll th{color:#52616b;font-weight:650;background:#f8f8f5}.draft{white-space:pre-wrap;font-size:14px;line-height:1.6}.rowButton{color:#1266b4;padding:5px 8px;border:0;background:none;cursor:pointer}.success{display:flex;gap:6px;align-items:center;color:#156a55;font-size:13px}.error{color:#a62929;font-size:13px}.main a:focus-visible,.main button:focus-visible{outline:3px solid #1266b4;outline-offset:3px}@media(max-width:760px){.wrap{width:calc(100% - 32px);padding:24px 0 40px}.layout{grid-template-columns:1fr}.card{padding:17px}.form{grid-template-columns:1fr}}\n.notice{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}.notice>div{display:grid;gap:5px;flex:1;min-width:220px}.subscribe{display:inline-flex;align-items:center;gap:8px;background:#1266b4;border:1px solid #1266b4;color:white;padding:10px 15px;border-radius:8px;font-size:13px;font-weight:700;white-space:normal}.subscribe:hover{background:#0d569c}.primary:disabled,.secondary:disabled,.rowButton:disabled{opacity:.55;cursor:not-allowed}\n.reservedAddress{font-size:12px;color:#1266b4;overflow-wrap:anywhere;line-height:1.4}\n.lineEditor,.logoField{grid-column:1/-1;min-width:0;margin:0;border:1px solid #e4e2db;border-radius:9px;padding:12px}.lineEditor legend,.logoField legend{font-size:13px;font-weight:650;color:#26374b;padding:0 5px}.lineScroll{overflow-x:auto;margin-bottom:11px}.lineTable{border-collapse:collapse;width:100%;min-width:350px;table-layout:auto}.lineTable th{font-size:11px;font-weight:650;color:#52616b;text-align:left;padding:5px}.lineTable td{padding:4px}.lineTable td input{min-width:100px;width:100%;border:1px solid #d6dce0;border-radius:6px;padding:8px;font-size:13px}.lineTable td input[type=number]{min-width:70px}.lineTable td input[type=date]{min-width:125px}.removeLine{display:flex;align-items:center;justify-content:center;width:30px;height:34px;cursor:pointer;border:0;background:#fff;color:#82504b;border-radius:6px}.removeLine:hover{background:#fff0ed}.srOnly{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}.logoPreview{max-width:140px;max-height:65px;object-fit:contain;margin-bottom:10px}.logoActions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.logoActions input{max-width:100%}.logoField p{font-size:12px;margin:8px 0 0}\n@media(max-width:600px){.lineEditor,.logoField{padding:8px}.lineScroll{max-width:100%}.lineTable{min-width:320px}}\n\n@media screen and (max-width:760px){\n .wrap{width:calc(100% - 28px);grid-template-columns:minmax(0,1fr);gap:14px;padding:14px 0 44px}\n .wrap>*{min-width:0;max-width:100%;overflow-wrap:anywhere}\n .layout,.form{grid-template-columns:minmax(0,1fr);gap:14px}\n .card{padding:15px;border-radius:16px}.heading{gap:14px}.heading h1{font-size:32px;line-height:1.1}\n .heading .secondary,.actions button,.lineEditor>.secondary{width:100%;justify-content:center}\n .wrap button,.wrap summary,.crumb a{min-height:44px}.wrap summary{line-height:1.4;padding-block:11px}\n .wrap details{margin-block:0!important;width:100%;padding:6px 14px}\n .wrap details[open]{padding-bottom:16px}.wrap details fieldset{min-inline-size:0}\n .notice>div,.wrap .notice{min-width:0}.notice{padding:13px}\n .form label{font-size:14px}.form input,.form select,.form textarea{max-width:100%;min-height:46px}\n .lineEditor{padding:0;border:0}.lineEditor legend{font-size:15px;padding:0;margin-bottom:8px}\n .lineScroll{overflow:visible}.lineTable,.lineTable tbody{display:block;width:100%;min-width:0}\n .lineTable thead{display:none}\n .lineTable tr{display:grid;position:relative;grid-template-columns:repeat(2,minmax(0,1fr));align-items:end;gap:10px;padding:48px 11px 13px;background:#f2f6fa;border-radius:13px;margin-bottom:10px;border:1px solid #dce6ef}\n .lineTable tr::before{content:attr(data-row);position:absolute;top:13px;left:12px;font-size:13px;font-weight:700;color:#315278}\n .lineTable td{display:block;min-width:0;padding:0}\n .lineTable td:first-child,.lineTable td:has(input[type=date]),.lineTable td:nth-last-child(2):nth-child(even){grid-column:1/-1}\n .lineTable td[data-label]::before{content:attr(data-label);display:block;font-size:13px;color:#344e68;font-weight:600;margin-bottom:5px}\n .lineTable td input[type]{display:block;min-width:0;width:100%;padding:10px 8px}\n .lineTable td:last-child{position:absolute;right:2px;top:0}\n .removeLine{width:44px;height:44px;background:transparent;color:#9c3737}\n .tableScroll{max-width:100%;overscroll-behavior-inline:contain}.cardHead{gap:8px}.success,.error{font-size:15px}\n .metrics{grid-template-columns:repeat(auto-fit,minmax(min(115px,100%),1fr))}\n}\n@media screen and (max-width:359px){.lineTable tr{grid-template-columns:minmax(0,1fr)}}</style><main class=\"main\"><div class=\"wrap\"><div class=\"layout\"><section class=\"card\"><div class=\"form\"><fieldset class=\"lineEditor\"><legend>Line items</legend><div class=\"lineScroll\"><table class=\"lineTable\"><thead><tr><th>Product</th></tr></thead><tbody><tr data-row=\"Row 1\"><td data-label=\"Item reference\"><input type=\"text\"></td><td data-label=\"Quantity\"><input type=\"number\"></td><td data-label=\"Unit price\"><input type=\"number\"></td><td data-label=\"Expected price\"><input type=\"number\"></td><td><button class=\"removeLine\">×</button></td></tr></tbody></table></div></fieldset></div></section></div></div></main>")
for(const width of [320,375,390,430,600]){
 await page.setViewportSize({width,height:800})
 const issues=await page.evaluate(()=>[...document.querySelectorAll('input,button')].some(el=>el.getBoundingClientRect().right>innerWidth||el.clientHeight<42)||document.querySelector('.lineScroll').scrollWidth>document.querySelector('.lineScroll').clientWidth+1)
 if(issues){console.log('LINE_LAYOUT_FAILURE',width);failures++}
}
console.log('LINE_LAYOUT_CHECKS',5)
}finally{await browser.close()}
console.log('MOBILE_RESULT',failures)
if(failures)process.exitCode=1
