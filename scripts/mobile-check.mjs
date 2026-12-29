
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
const catalog = ["orderflow","quoteflow","payflow","procureflow","leadflow","followflow","reviewflow","retainflow","connectflow","chatflow","bookflow","stockflow","insightflow","teamflow","webcare","socialflow","voiceflow","billingflow","expenseflow","projectflow","assetflow","serviceflow","timeflow"]
for(const path of ['/pricing','/','/products','/login','/contact','/privacy',...catalog.map(s=>'/products/'+s)]){
 try{
 const res=await page.goto('https://eurabyte.com'+path,{waitUntil:'load',timeout:20000})
 if(!res.ok())throw Error('HTTP '+res.status())
 await page.locator('h1').first().waitFor({timeout:4000})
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
}finally{await browser.close()}
console.log('MOBILE_RESULT',failures)
if(failures)process.exitCode=1
