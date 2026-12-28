const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),ts=require("typescript");
require.extensions[".ts"]=(mod,file)=>mod._compile(ts.transpileModule(fs.readFileSync(file,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,file);
const {modules,example,today}=require("../lib/workspace.ts");
const {workspaceDecisions,decisionNames,decisionCSV}=require("../lib/workspace-decisions.ts");
const {sampleRows}=require("../lib/workspace-ui.ts");
const m=id=>modules.find(m=>m.id===id);
const day=n=>new Date(Date.parse(today())+n*86400000).toISOString().slice(0,10);
const row=(id,overrides={},status)=>({id:"id-"+id,data:{...example(m(id)),...overrides},status:status||m(id).statuses[0],createdAt:day(0),updatedAt:day(0)});
test("all 23 workflows have a named decision queue and valid sample analysis",()=>{assert.equal(modules.length,23);for(const mod of modules){assert.ok(decisionNames[mod.id]);const samples=sampleRows(mod);assert.ok(samples.length,mod.id);const decisions=workspaceDecisions(mod,samples);assert.ok(decisions.every(x=>x.id&&x.title&&x.next&&x.reason),mod.id)}});
test("order exceptions take precedence over overdue delivery",()=>{const r=row("order",{date:day(-5),delivery:day(-1),lines:"ABC,2,90,100"});const [i]=workspaceDecisions(m("order"),[r]);assert.equal(i.severity,"critical");assert.equal(i.title,"Order pricing exception")});
test("overdue invoice exposes balance without counting closed records",()=>{const r=row("pay",{invoice:"1000",due:day(-3),payments:day(-5)+",200,P1"});const [i]=workspaceDecisions(m("pay"),[r]);assert.equal(i.severity,"critical");assert.match(i.reason,/800/);assert.equal(workspaceDecisions(m("pay"),[{...r,status:"Written off"}]).length,0)});
test("marketing opt-outs and contact permission are respected",()=>{assert.equal(workspaceDecisions(m("lead"),[row("lead",{permission:"No",next:day(-1)})]).length,0);assert.equal(workspaceDecisions(m("follow"),[row("follow",{permission:"No"})]).length,0)});
test("replenishment triggered by available quantity",()=>{const r=row("stock",{opening:"10",reserved:"8",threshold:"5",target:"20",moves:""});const [i]=workspaceDecisions(m("stock"),[r]);assert.equal(i.title,"Replenishment needed");assert.match(i.reason,/18 units/)});
test("completed and cancelled work never surfaces as overdue",()=>{const r=row("project",{start:day(-5),due:day(-1),completion:"100"},"Completed");assert.equal(workspaceDecisions(m("project"),[r]).length,0)});
test("invalid prior records surface explicit error not fake findings",()=>{const r=row("order",{lines:"broken"});assert.equal(workspaceDecisions(m("order"),[r])[0].title,"Review invalid record")});
test("CSV guards spreadsheet formulas and escapes quotes",()=>{const csv=decisionCSV([{id:"1",record:"=CMD()",status:"Open",severity:"high",title:'A "quote"',reason:"r",next:"n",owner:"o"}]);assert.match(csv,/"'=CMD\(\)"/);assert.match(csv,/"A ""quote"""/)});
const {workspacePerformance}=require("../lib/workspace-performance.ts");
test("business snapshots support every module",()=>{for(const mod of modules){const v=workspacePerformance(mod,sampleRows(mod));assert.ok(v.length,mod.id);assert.ok(v.every(x=>x.label&&x.value&&x.detail),mod.id)}});
test("outstanding balances exclude written-off or settled records",()=>{const open=row("pay",{invoice:"1000",due:day(-35),payments:day(-40)+",200,P1"}),closed={...open,id:"closed",data:{...open.data,ref:"Other"},status:"Written off"};const result=workspacePerformance(m("pay"),[open,closed]);assert.equal(result[0].value,"₹800");assert.equal(result[2].value,"₹800")});
const {calculateDocument}=require("../lib/document-engine.ts");
test("multiple taxes and discount produce exact inclusive/exclusive totals",()=>{const d={currency:"EUR",discount:"10",tax:"0",taxRates:JSON.stringify([{label:"VAT",value:"20"},{label:"Local",value:"5"}])};const doc=calculateDocument(d,[["Service","2","50"]]);assert.equal(doc.total,112.5);assert.equal(doc.taxes[0].amount,18);assert.equal(doc.taxes[1].amount,4.5);const included=calculateDocument({...d,taxMode:"Included in prices"},[["Service","1","100"]]);assert.equal(included.total,90);assert.equal(included.net,72);assert.equal(included.tax,18)});
test("zero-decimal and three-decimal currencies respect rounding",()=>{assert.equal(calculateDocument({currency:"JPY",discount:"0",tax:"10"},[["Product","1","101"]]).total,111);assert.equal(calculateDocument({currency:"KWD",discount:"0",tax:"0"},[["Product","1","1.123"]]).total,1.123)});
test("custom fields and item columns persist without accepting remote logo URLs",()=>{const d={currency:"INR",discount:"0",tax:"0",customFields:'[{"label":"PO","value":"A-1"}]',extraColumns:'[{"label":"SKU","values":["S1"]}]'};assert.equal(calculateDocument(d,[["Item","1","10"]]).extras[0].values[0],"S1");assert.throws(()=>calculateDocument({...d,logo:"https://example.test/logo.png"},[["Item","1","10"]]));assert.throws(()=>calculateDocument({...d,extraColumns:'[{"label":"SKU","values":[]}]'},[["Item","1","10"]]))});
const {workbook}=require("../lib/xlsx-export.ts");
test("native Excel output has ZIP signature and stores formula-like input as text",()=>{const bytes=workbook([{name:"Records",rows:[["=1+1","<tag>"]]}]);assert.deepEqual(Array.from(bytes.slice(0,4)),[80,75,3,4]);const s=Buffer.from(bytes).toString();assert.match(s,/t="inlineStr"/);assert.match(s,/=1\+1/);assert.match(s,/&lt;tag&gt;/);assert.doesNotMatch(s,/<f>/)});
const {paypalConfig,approvalUrl,payableCurrency,minorAmount,assertPlan,assertPayment}=require("../lib/paypal-server.ts");
test("payment environments fail closed and approval URLs cannot cross environments",()=>{
 const env={PAYPAL_MODE:"live",PAYPAL_CLIENT_ID:"test",PAYPAL_CLIENT_SECRET:"test",VERCEL_ENV:"preview"};
 assert.throws(()=>paypalConfig(env));assert.throws(()=>paypalConfig({...env,PAYPAL_MODE:"sandbox",VERCEL_ENV:"production"}));
 assert.equal(paypalConfig({...env,VERCEL_ENV:"production"}).mode,"live");
 assert.throws(()=>approvalUrl("https://www.sandbox.paypal.com/approve","live"));
 assert.throws(()=>approvalUrl("https://www.paypal.com.evil.test/approve","live"));
 assert.equal(approvalUrl("https://www.paypal.com/approve","live"),"https://www.paypal.com/approve");
 assert.equal(payableCurrency("IN","USD"),false);assert.equal(payableCurrency("DE","EUR"),true);assert.equal(payableCurrency("US","INR"),false);
 assert.equal(minorAmount("7.49","EUR"),749);assert.throws(()=>minorAmount("7.491","EUR"));
});
test("provider plan must exactly match the approved price and recurring billing terms",()=>{
 const expected={provider_plan_id:"P-TEST",currency:"EUR",amount_minor:749};
 const plan={id:"P-TEST",status:"ACTIVE",billing_cycles:[{tenure_type:"REGULAR",frequency:{interval_unit:"MONTH",interval_count:1},total_cycles:0,pricing_scheme:{fixed_price:{currency_code:"EUR",value:"7.49"}}}]};
 assert.doesNotThrow(()=>assertPlan(plan,expected));assert.throws(()=>assertPlan(plan,{...expected,amount_minor:750}));assert.throws(()=>assertPlan({...plan,taxes:{percentage:"10"}},expected));assert.throws(()=>assertPlan({...plan,payment_preferences:{setup_fee:{value:"1.00"}}},expected));
});
test("paid entitlement proof requires matching subscription, record, currency, amount and period",()=>{
 const intent={id:"intent",provider_plan_id:"P-TEST",currency:"EUR",amount_minor:749,subscription_id:"I-TEST123"};
 const sub={id:intent.subscription_id,custom_id:intent.id,plan_id:intent.provider_plan_id,status:"ACTIVE",billing_info:{next_billing_time:new Date(Date.now()+30*86400000).toISOString()}};
 const sale={id:"sale",state:"completed",billing_agreement_id:sub.id,amount:{currency:"EUR",total:"7.49"},create_time:new Date().toISOString()};
 assert.equal(assertPayment(sub,intent,sale).paymentId,"sale");assert.throws(()=>assertPayment({...sub,status:"APPROVAL_PENDING"},intent,sale));assert.throws(()=>assertPayment(sub,intent,{...sale,amount:{currency:"EUR",total:"1.00"}}));assert.throws(()=>assertPayment({...sub,custom_id:"wrong"},intent,sale));
});

const {checkoutCreationDecision}=require("../lib/paypal-server.ts");
test("checkout retries never create another provider subscription for an unresolved intent",()=>{assert.equal(checkoutCreationDecision(null),"create");assert.equal(checkoutCreationDecision({state:"creating"}),"block");assert.equal(checkoutCreationDecision({state:"creating",approval_url:"https://www.paypal.com/"}),"block");assert.equal(checkoutCreationDecision({state:"awaiting_approval",approval_url:"https://www.paypal.com/"}),"reuse");assert.equal(checkoutCreationDecision({state:"awaiting_approval"}),"block");assert.equal(checkoutCreationDecision({state:"paid"}),"block")});

const {assertWebhook,requiredPaymentEvents}=require("../lib/paypal-server.ts");
test("live checkout must have correct webhook URL and all required event types",()=>{const id="0H12345",url="https://eurabyte.com/api/paypal/webhook",hook={id,url,event_types:requiredPaymentEvents.map(name=>({name}))};assert.doesNotThrow(()=>assertWebhook(hook,id,url));assert.throws(()=>assertWebhook({...hook,url:"https://preview.example.com/api/paypal/webhook"},id,url));assert.throws(()=>assertWebhook({...hook,event_types:hook.event_types.slice(1)},id,url));assert.throws(()=>assertWebhook(hook,"OTHER",url));});
