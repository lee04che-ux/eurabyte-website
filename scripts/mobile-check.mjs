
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
