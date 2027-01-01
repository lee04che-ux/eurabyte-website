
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

const tiers={"billingflow":"Basic","expenseflow":"Basic","bookflow":"Basic","followflow":"Basic","reviewflow":"Basic","retainflow":"Basic","assetflow":"Standard","projectflow":"Standard","serviceflow":"Standard","stockflow":"Standard","teamflow":"Standard","socialflow":"Standard","chatflow":"Advanced","connectflow":"Advanced","insightflow":"Advanced","voiceflow":"Advanced","webcare":"Advanced","quoteflow":"Basic","leadflow":"Standard","orderflow":"Standard","payflow":"Standard","procureflow":"Standard","timeflow":"Basic","business":"Business","suite":"Complete suite"}
const offers=[{"currency":"AED","prices":{"Basic":3300,"Advanced":14300,"Complete suite":47300,"Standard":7000,"Business":29000}},{"currency":"AUD","prices":{"Business":13200,"Advanced":6500,"Basic":1500,"Complete suite":21500,"Standard":3200}},{"currency":"BRL","prices":{"Complete suite":65900,"Business":40400,"Advanced":19900,"Basic":4600,"Standard":9700}},{"currency":"CAD","prices":{"Basic":1200,"Advanced":5200,"Complete suite":17200,"Business":10500,"Standard":2500}},{"currency":"CHF","prices":{"Standard":1900,"Complete suite":12900,"Business":7900,"Basic":900,"Advanced":3900}},{"currency":"CZK","prices":{"Advanced":95300,"Standard":46400,"Complete suite":315300,"Basic":22000,"Business":193100}},{"currency":"DKK","prices":{"Advanced":29500,"Complete suite":97500,"Standard":14400,"Basic":6800,"Business":59700}},{"currency":"EUR","prices":{"Basic":900,"Business":7900,"Advanced":3900,"Standard":1900,"Complete suite":12900}},{"currency":"GBP","prices":{"Basic":700,"Advanced":3000,"Business":6100,"Standard":1500,"Complete suite":10000}},{"currency":"HKD","prices":{"Complete suite":100300,"Basic":7000,"Standard":14800,"Advanced":30300,"Business":61400}},{"currency":"IDR","prices":{"Standard":30611100,"Complete suite":207833300,"Basic":14500000,"Business":127277800,"Advanced":62833300}},{"currency":"ILS","prices":{"Standard":7000,"Complete suite":47300,"Advanced":14300,"Basic":3300,"Business":29000}},{"currency":"INR","prices":{"Standard":149900,"Complete suite":999900,"Business":599900,"Basic":50000,"Advanced":299900}},{"currency":"JPY","prices":{"Complete suite":20067,"Basic":1400,"Standard":2956,"Advanced":6067,"Business":12289}},{"currency":"KRW","prices":{"Business":114111,"Standard":27444,"Advanced":56333,"Basic":13000,"Complete suite":186333}},{"currency":"MXN","prices":{"Basic":16500,"Standard":34800,"Business":144800,"Advanced":71500,"Complete suite":236500}},{"currency":"MYR","prices":{"Standard":8900,"Complete suite":60200,"Business":36900,"Basic":4200,"Advanced":18200}},{"currency":"NOK","prices":{"Business":87800,"Standard":21100,"Basic":10000,"Complete suite":143300,"Advanced":43300}},{"currency":"NZD","prices":{"Business":14000,"Basic":1600,"Complete suite":22900,"Standard":3400,"Advanced":6900}},{"currency":"PHP","prices":{"Standard":107700,"Complete suite":731000,"Basic":51000,"Advanced":221000,"Business":447700}},{"currency":"PLN","prices":{"Business":32500,"Standard":7800,"Advanced":16000,"Complete suite":53000,"Basic":3700}},{"currency":"SAR","prices":{"Standard":7200,"Advanced":14700,"Basic":3400,"Complete suite":48700,"Business":29800}},{"currency":"SEK","prices":{"Business":87800,"Standard":21100,"Basic":10000,"Complete suite":143300,"Advanced":43300}},{"currency":"SGD","prices":{"Standard":2500,"Advanced":5200,"Complete suite":17200,"Business":10500,"Basic":1200}},{"currency":"THB","prices":{"Advanced":134300,"Complete suite":444300,"Standard":65400,"Basic":31000,"Business":272100}},{"currency":"TRY","prices":{"Standard":78100,"Business":324800,"Advanced":160300,"Basic":37000,"Complete suite":530300}},{"currency":"USD","prices":{"Advanced":3900,"Business":7900,"Basic":900,"Complete suite":12900,"Standard":1900}},{"currency":"ZAR","prices":{"Complete suite":236500,"Business":144800,"Basic":16500,"Standard":34800,"Advanced":71500}}]
const errors=[]
const clean=x=>x.replace(/[\s\u00a0]/g,"")
const amt=(n,c)=>{const digits=["KRW","JPY"].includes(c)?0:2;const fmt=new Intl.NumberFormat("en-IE",{style:"currency",currency:c,maximumFractionDigits:digits,minimumFractionDigits:digits});return clean(fmt.format(n/10**digits))}
try{
const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:375,height:812}})
p.setDefaultTimeout(6500)
await p.goto("https://eurabyte.com/pricing",{waitUntil:"domcontentloaded",timeout:22000});await p.waitForLoadState("networkidle",{timeout:8500}).catch(()=>{})
await p.reload({waitUntil:"networkidle",timeout:25000})
const choices=p.locator('main fieldset input[type=checkbox]')
if(await choices.count()!==23)throw Error('Missing products')
for(const plan of ["Basic","Advanced"]){
const ids=catalog.map((m,i)=>tiers[m.slug]===plan?i:-1).filter(i=>i>=0).slice(0,5)
for(const i of ids)await choices.nth(i).check()
console.log("QA_SELECTION",plan,await p.locator("main fieldset legend").innerText(),await p.locator("main fieldset label").first().innerText())
const compare=clean(await p.locator('main fieldset [role=status]').innerText().catch(()=> 'no comparison'))
if(!compare.includes(plan==="Basic"?"Individualplanssave₹3,499.00":"Businesssaves₹8,996.00"))errors.push([plan,compare])
for(const i of ids)await choices.nth(i).uncheck()
}
console.log("QA_BUNDLES",errors)
const toggle=p.getByLabel(/Annual billing/)
for(const annual of [false,true]){
await toggle.setChecked(annual)
for(const {currency,prices} of offers){
await p.locator("main select").first().selectOption(currency)
const cards=await p.locator("main article").evaluateAll(nodes=>nodes.map(n=>[n.querySelector("h2").textContent,n.querySelector("strong").textContent]))
if(cards.length!==6)throw Error("Missing tiers")
for(const [t,price] of cards)if(t!=="Enterprise"&&amt(annual?Math.round(prices[t]*9.6):prices[t],currency)!==clean(price))errors.push([currency,t,price])
}}
console.log("QA_PRICES",errors.length,JSON.stringify(errors.slice(0,2)))
const pending=[...catalog];await Promise.all([0,1,2].map(async()=>{const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:375,height:812}});p.setDefaultTimeout(12500);while(pending.length){const m=pending.shift();
try{
await p.goto("https://eurabyte.com/products/"+m.slug,{waitUntil:"domcontentloaded"})
const select=p.getByLabel("Price currency")
await select.waitFor()
if(await select.locator('option').count()!==28)throw Error("missing currencies")
for(const {currency,prices} of offers){
await select.selectOption(currency)
const content=clean(await select.locator('xpath=../..').innerText())
const n=prices[tiers[m.slug]]
if(!content.includes(amt(n,currency)+'/month')||!content.includes(amt(Math.round(n*9.6),currency)+'/year'))errors.push([m.slug,currency,content.slice(0,140)])
}
if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))errors.push([m.slug,"overflow"])
console.log("QA_PRODUCT",m.slug,errors.length)
}catch(e){errors.push([m.slug,e.message.slice(0,90)]);if(errors.length>3)break}
}
}))
console.log("QA_FINAL",errors.length,JSON.stringify(errors.slice(0,3)))
}finally{await browser.close()}
if(errors.length)process.exitCode=1
