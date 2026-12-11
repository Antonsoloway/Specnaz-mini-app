import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
const source=app.slice(app.indexOf('async function workerAuth('),app.indexOf('function bodyTimeoutError('));
function client(responses){
 const calls=[];const context={API_URL:'https://auth.test',AUTH_BODY_TIMEOUT_MS:5000,fetch:async(url,init)=>{calls.push({url,body:JSON.parse(init.body)});return responses.shift();},readJsonWithDeadline:r=>r.json(),setTimeout:fn=>setTimeout(fn,0),JSON,Promise,Error};
 vm.createContext(context);vm.runInContext(source,context);return {calls,login:()=>context.workerAuth('signed-fixture')};
}
test('a transient membership lookup retries signed authorization once and recovers',async()=>{
 const c=client([Response.json({error:'MEMBERSHIP_UNAVAILABLE',retryable:true},{status:503}),Response.json({ok:true,access:true,session:'verified'})]);
 assert.equal((await c.login()).session,'verified');assert.equal(c.calls.length,2);assert.ok(c.calls.every(r=>r.body.initData==='signed-fixture'));
});
for(const code of ['NOT_IN_CHAT','INVALID_HASH'])test(code+' is never retried',async()=>{
 const c=client([Response.json({error:code},{status:403})]);await assert.rejects(c.login(),e=>e.code===code);assert.equal(c.calls.length,1);
});
test('two unavailable checks never fabricate access',async()=>{
 const c=client([0,1].map(()=>Response.json({error:'MEMBERSHIP_UNAVAILABLE'},{status:503})));await assert.rejects(c.login(),e=>e.code==='MEMBERSHIP_UNAVAILABLE');assert.equal(c.calls.length,2);
});
test('a permanent membership configuration error is not retried',async()=>{
 const c=client([Response.json({error:'MEMBERSHIP_UNAVAILABLE',retryable:false},{status:503})]);await assert.rejects(c.login());assert.equal(c.calls.length,1);
});
