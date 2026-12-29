import test from "node:test";
import assert from "node:assert/strict";
import {calculate} from "../lib/finance.mjs";
const run=(fields={},fees=[],taxes=[["A","9"],["B","9"]])=>calculate({currency:"INR",discount:"10",...fields},[["item","2","500"]],taxes,fees).metrics;
test("fixed, percentage and mixed fee taxability",()=>{assert.equal(run({},[["Ship","50","yes"],["Other","30","no"]]).Total,1151);assert.equal(run({discountMode:"Fixed"}).Total,1168.2)});
test("inclusive and compound",()=>{assert.equal(run({taxMode:"Inclusive"}).Total,900);assert.equal(run({taxMode:"Compound"}).Total,1069.29);assert.throws(()=>run({taxMode:"Exempt"}));assert.throws(()=>run({discount:"110"}))});
test("minor-unit precision",()=>{assert.equal(calculate({currency:"USD",discount:"0"},[["a","1","1.005"]],[],[]).metrics.Total,1.01);assert.equal(run({currency:"JPY"}).Total,1062)})