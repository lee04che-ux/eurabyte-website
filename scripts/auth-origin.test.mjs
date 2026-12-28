import test from "node:test";
import assert from "node:assert/strict";
import {centralAuthOrigin,SANDBOX_ORIGIN,PRODUCTION_ORIGIN,tenantPath,tenantFromPath} from "../lib/auth-origin.mjs";
test("integration preview uses one stable trusted origin",()=>assert.equal(centralAuthOrigin({VERCEL_ENV:"preview",VERCEL_GIT_COMMIT_REF:"integration/paypal-billing-preflight",VERCEL_URL:"other.vercel.app"}),SANDBOX_ORIGIN));
test("other preview and local origins are unchanged",()=>{assert.equal(centralAuthOrigin({VERCEL_ENV:"preview",VERCEL_GIT_COMMIT_REF:"clean-customer-release"}),null);assert.equal(centralAuthOrigin({}),null)});
test("production has explicit canonical origin",()=>assert.equal(centralAuthOrigin({VERCEL_ENV:"production",VERCEL_URL:"attacker.example"}),PRODUCTION_ORIGIN));
test("valid tenant identifiers round trip",()=>{for(const label of ["shop-orderflow-0123456789abcdef","abc","one-two-three"]){assert.equal(tenantFromPath(tenantPath(label)),label)}});
test("unsafe and non-tenant paths are rejected",()=>{for(const label of ["..","a/b","evil.example","https://evil.example","a%2fb","a","ab","-abc","abc-","abc?x=1"]){assert.equal(tenantPath(label),null)}for(const path of ["/dashboard","//evil.example","/workspace/tenant/abc/../def","/workspace/tenant/abc?next=x","/workspace/manage/abc",null])assert.equal(tenantFromPath(path),null)});
