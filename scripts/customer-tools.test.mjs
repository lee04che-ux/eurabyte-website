import test from "node:test";import assert from "node:assert/strict";
import {editableRows,encodeRows} from "../lib/line-items.mjs";
import {formatMinorAmount,groupMonthlyAmounts} from "../lib/money-format.mjs";
import {createWorkbook} from "../lib/xlsx-export.mjs";
test("line entry preserves incomplete rows and quoted descriptions",()=>{const rows=[['Item, "quoted"',"2","120"],["","",""]];assert.deepEqual(editableRows(encodeRows(rows),3),rows)});
test("regional prices use ISO minor units, and dashboard totals preserve currencies",()=>{assert.match(formatMinorAmount(7500,"JPY"),/7,500/);assert.match(formatMinorAmount(399900,"INR"),/3,999/);assert.deepEqual(groupMonthlyAmounts([{currency:"EUR",amount_minor:4900},{currency:"USD",amount_minor:4900},{currency:"USD",amount_minor:4900}]),[{currency:"EUR",amount:4900},{currency:"USD",amount:9800}])});
test("native Excel workbook uses plain inline strings and multiple worksheets",()=>{const data=createWorkbook([{name:"Records",rows:[["=1+1",100]]},{name:"Line items",rows:[["Item",2]]}]);assert.equal(new DataView(data.buffer).getUint32(0,true),0x04034b50);const raw=new TextDecoder().decode(data);assert.match(raw,/xl\/worksheets\/sheet2.xml/);assert.match(raw,/<t xml:space="preserve">=1\+1<\/t>/);assert.doesNotMatch(raw,/<f>/)});

test("regional catalogue uses a fixed rupiah scale across JS engines",()=>{
 assert.match(formatMinorAmount(14500000,"IDR"),/145,000\.00$/);
 assert.match(formatMinorAmount(139200000,"IDR"),/1,392,000\.00$/);
 assert.match(formatMinorAmount(13000,"KRW"),/13,000$/);
});
