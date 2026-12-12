import test from 'node:test';
import assert from 'node:assert/strict';
import {createPublicSpyStore,publicTeam,readPublicTeam} from '../worker/src/public-spy.js';
import {createPublicSpyApi} from '../worker/src/public-spy-api.js';
const raw=(id='123',name='Team')=>({Status:0,TeamId:id,TeamName:name,ownerSecret:'never',Members:[{UserId:'9',Name:'Player',Level:100,Crown:8,Cup:7,HelpCount:999,token:'private'}],Tournament:{secret:true}});
function fixture(){let time=1_800_000_000_000,alarm=null,reads=0;const map=new Map([['rk:watches:v1',{123:{private:true}}]]);const storage={get:async k=>map.get(k),put:async(k,v)=>map.set(k,structuredClone(v))};
 const service=createPublicSpyStore({storage,readTeam:async(g,id)=>{reads++;return publicTeam(raw(id),g,id);},now:()=>time,setAlarm:async t=>alarm=t,deleteAlarm:async()=>alarm=null});
 return {map,storage,service,get reads(){return reads;},get alarm(){return alarm;},advance:ms=>time+=ms};}
test('public watches are opt-in, independent for RM/RK and separate from private history',async()=>{
 const f=fixture();assert.deepEqual(await f.service.perform({operation:'list'}),{watches:[]});
 await f.service.perform({operation:'watch',game:'rm',teamId:'123'});await f.service.perform({operation:'watch',game:'rk',teamId:'123',intervalMinutes:1});
 const list=await f.service.perform({operation:'list'});assert.equal(list.watches.length,2);assert.equal(list.watches.find(w=>w.game==='rm').intervalMinutes,60);
 assert.deepEqual(f.map.get('rk:watches:v1'),{123:{private:true}});assert.equal(f.reads,2);
 const history=await f.service.perform({operation:'history',game:'rm',teamId:'123'});assert.equal(history.records.length,1);assert.equal(history.records[0].team.members[0].score,8);assert.doesNotMatch(JSON.stringify(history),/HelpCount|ownerSecret|Tournament|private|token/);
 const rk=await f.service.perform({operation:'history',game:'rk',teamId:'123'});assert.equal(rk.records[0].team.members[0].score,7);
});
test('interval validation, alarms, cold-start data, pagination and disabling publication',async()=>{
 const f=fixture();for(const n of [0,-1,1.5,10081])await assert.rejects(f.service.perform({operation:'watch',game:'rk',teamId:'123',intervalMinutes:n}),/SPY_INTERVAL/);
 await f.service.perform({operation:'watch',game:'rk',teamId:'123',intervalMinutes:1});const before=f.alarm;f.advance(60000);await f.service.alarm();assert.ok(f.alarm>before);
 const h=await f.service.perform({operation:'history',game:'rk',teamId:'123',limit:1});assert.equal(h.records[0].sequence,2);assert.equal(h.nextBefore,2);
 const p=await f.service.perform({operation:'history',game:'rk',teamId:'123',before:h.nextBefore,limit:1});assert.equal(p.records[0].sequence,1);assert.equal(p.nextBefore,null);
 await f.service.perform({operation:'unwatch',game:'rk',teamId:'123'});assert.equal(f.alarm,null);assert.deepEqual((await f.service.perform({operation:'list'})).watches,[]);
 await assert.rejects(f.service.perform({operation:'history',game:'rk',teamId:'123'}),/SPY_NOT_PUBLISHED/);
 await f.service.perform({operation:'watch',game:'rk',teamId:'123',intervalMinutes:60});await assert.rejects(f.service.perform({operation:'history',game:'rk',teamId:'123',publication:h.watch.publication}),/SPY_NOT_PUBLISHED/);
});
test('a failed game read does not fabricate a snapshot and is retried by the alarm',async()=>{
 const map=new Map();let fail=true,time=1_800_000_000_000;const f=createPublicSpyStore({storage:{get:async k=>map.get(k),put:async(k,v)=>map.set(k,structuredClone(v))},readTeam:async(g,id)=>{if(fail)throw Error('secret upstream error');return publicTeam(raw(id),g,id);},now:()=>time});
 const r=await f.perform({operation:'watch',game:'rm',teamId:'123',intervalMinutes:1});assert.equal(r.watch.lastSuccessAt,null);assert.equal(r.watch.lastError,'Снимок пока недоступен');assert.equal((await f.perform({operation:'history',game:'rm',teamId:'123'})).records.length,0);
 fail=false;time+=60000;await f.alarm();assert.equal((await f.perform({operation:'history',game:'rm',teamId:'123'})).records.length,1);
});
function apiFixture(){const f=fixture();const deny=()=>{throw Object.assign(Error('DENIED'),{code:'DENIED',status:403});};let members=0,admins=0;
 const api=createPublicSpyApi({member:async r=>{members++;if(r.headers.get('Authorization')!=='Bearer member')deny();},admin:async r=>{admins++;if(r.headers.get('Authorization')!=='Bearer admin')deny();}});
 const env={SOSISKA_RK_MONITOR:{
  idFromName:x=>{assert.equal(x,'spy-public-v1');return x;},
  get:()=>({fetch:async(input,init)=>{
   try{const req=new Request(input,init);return Response.json({ok:true,data:await f.service.perform(await req.json())});}
   catch(e){return Response.json({ok:false,error:e.code},{status:e.status||502});}
  }})
 }};
 return {f,api,env,get members(){return members;},get admins(){return admins;}};}
const request=(path,token,body)=>new Request('https://app.test'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
test('members can read only published histories; administration and forged direct calls are denied',async()=>{
 const {f,api,env}=apiFixture();let r=await api(request('/spy','outsider'),env);assert.equal(r.status,403);
 r=await api(request('/admin-spy','member',{operation:'watch',game:'rm',teamId:'123'}),env);assert.equal(r.status,403);assert.equal(f.reads,0);
 r=await api(request('/spy','member',{operation:'watch',game:'rm',teamId:'123'}),env);assert.equal(r.status,405);
 r=await api(request('/spy?game=rm&teamId=123','member'),env);assert.equal(r.status,404);
 r=await api(request('/admin-spy','admin',{operation:'watch',game:'rm',teamId:'123'}),env);assert.equal(r.status,200);
 r=await api(request('/spy?game=rm&teamId=123','member'),env);assert.equal(r.status,200);assert.equal((await r.json()).data.records.length,1);
 r=await api(request('/admin-spy','admin',{operation:'capture',game:'rm',teamId:'123'}),env);assert.equal(r.status,400);
 r=await api(new Request('https://app.test/spy',{headers:{Authorization:'Bearer member',Origin:'https://evil.test'}}),env);assert.equal(r.status,403);
});
test('download traverses all pages and publication is rechecked before streaming',async()=>{
 const {f,api,env}=apiFixture();await f.service.perform({operation:'watch',game:'rm',teamId:'123',intervalMinutes:1});
 for(let i=0;i<22;i++){f.advance(60000);await f.service.alarm();}
 const r=await api(request('/spy?game=rm&teamId=123&download=1','member'),env);assert.equal(r.status,200);assert.match(r.headers.get('Content-Disposition'),/attachment/);assert.equal((await r.json()).records.length,23);
 const revoked=await api(request('/spy?game=rm&teamId=123&download=1','member'),env);await f.service.perform({operation:'unwatch',game:'rm',teamId:'123'});await assert.rejects(revoked.json());
});

test('due public teams beyond one bounded batch resume without an extra minute delay',async()=>{
 const f=fixture();for(let n=1;n<=6;n++)await f.service.perform({operation:'watch',game:'rm',teamId:String(n),intervalMinutes:1});
 const firstDue=f.alarm;f.advance(60000);await f.service.alarm();assert.equal(f.reads,10);assert.equal(f.alarm,firstDue+1000);
 f.advance(1000);await f.service.alarm();assert.equal(f.reads,12);
 for(let n=1;n<=6;n++)assert.equal((await f.service.perform({operation:'history',game:'rm',teamId:String(n)})).records.length,2);
});
test('shared Sosiska view preserves public-only history, deltas, roster and date-range export',async()=>{
 const {f,api,env}=apiFixture();await f.service.perform({operation:'watch',game:'rm',teamId:'123',intervalMinutes:1});f.advance(60000);await f.service.alarm();
 const base='/spy?view=sosiska&game=rm&teamId=123&operation=';
 const h=await (await api(request(base+'history','member'),env)).json();assert.equal(h.data.records.length,2);assert.equal(h.data.records[0].snapshot.raw.Members[0].Name,'Player');assert.equal(h.data.records[1].changes.baseline,true);assert.doesNotMatch(JSON.stringify(h),/HelpCount|ownerSecret|Tournament|token/);
 const {createPeriodAccumulator}=await import('../worker/src/sosiska-period.js');const acc=createPeriodAccumulator('123');h.data.records.forEach(r=>acc.add(r));assert.equal(acc.result().complete,true);assert.equal(acc.result().players.length,1);
 const team=await (await api(request(base+'team','member'),env)).json();assert.equal(team.data.TeamId,'123');
 assert.equal((await api(request(base+'watch','member'),env)).status,405);assert.equal((await api(request(base+'profile&userId=888','member'),env)).status,404);
 const x=await (await api(request(base+'prepareExport&from=2000-01-01T00:00:00.000Z&to=2099-01-01T00:00:00.000Z','member'),env)).json();assert.equal(x.data.requiresOwnerSession,true);const file=await (await api(request(new URL(x.data.url).pathname+new URL(x.data.url).search,'member'),env)).json();assert.equal(file.records.length,2);assert.equal(file.records[1].snapshot.teamId,'123');
 await f.service.perform({operation:'unwatch',game:'rm',teamId:'123'});assert.equal((await api(request(base+'team','member'),env)).status,404);
});
test('Sosiska view analysis uses a separate public job namespace and checks every report team',async()=>{
 const {f,api,env}=apiFixture();await f.service.perform({operation:'watch',game:'rm',teamId:'123'});let calls=0;
 env.SOSISKA_ANALYSIS={idFromName:n=>{assert.equal(n,'spy-analysis-rm-v2');return n;},get:()=>({fetch:async(_u,o)=>{calls++;assert.equal(o.headers['X-Sosiska-Public-Game'],'rm');return Response.json({ok:true,data:{available:true,teams:[{teamId:'999'}]}});}})};
 const r=await api(request('/spy?view=sosiska&game=rm&teamId=123&operation=analysisStatus','member'),env);assert.equal(calls,1);assert.equal(r.status,404);
});
test('public AI jobs survive restart and read only public snapshots with RK metric meaning',async()=>{
 const {SosiskaAnalysisJobs}=await import('../worker/src/sosiska-analysis-jobs.js');
 const f=fixture();await f.service.perform({operation:'watch',game:'rk',teamId:'123'});const jobsMap=new Map();let reads=0,analyses=0;
 const ctx={storage:{get:async k=>jobsMap.get(k),put:async(k,v)=>jobsMap.set(k,structuredClone(v)),setAlarm:async()=>{},deleteAlarm:async()=>{}}};
 const env={SOSISKA_GROQ_KEY:'fixture',SOSISKA_RK_MONITOR:{idFromName:n=>{assert.equal(n,'spy-public-v1');return n;},get:()=>({fetch:async(_u,o)=>{const b=JSON.parse(o.body);assert.equal(b.publicSpy,true);assert.equal(b.game,'rk');assert.equal(b.operation,'viewHistory');reads++;return Response.json({ok:true,data:await f.service.perform(b)});}})}};
 const ai=async a=>{analyses++;assert.equal(a.ownerMetrics,false);assert.match(a.task,/Royal Kingdom/);assert.doesNotMatch(JSON.stringify(a.input),/HelpCount|ownerSecret|token/);return {text:'Fixture report',model:'fixture'};};
 const forbidden=async()=>{throw Error('Private agent must not be called');};let job=new SosiskaAnalysisJobs(ctx,env,forbidden,ai);
 const req=b=>new Request('https://internal',{method:'POST',headers:{'X-Sosiska-Public-Game':'rk'},body:JSON.stringify(b)});
 const started=await (await job.fetch(req({operation:'start',teamId:'123'}))).json();assert.equal(started.ok,true);
 job=new SosiskaAnalysisJobs(ctx,env,forbidden,ai);
 for(let i=0;i<12;i++){await job.alarm();const s=await job.jobs.status(started.data.jobId);if(s.state==='done')break;assert.notEqual(s.state,'failed');}
 const done=await job.jobs.status(started.data.jobId);assert.equal(done.state,'done');assert.equal(done.teams[0].count,1);assert.ok(reads>0&&analyses>0);assert.deepEqual(f.map.get('rk:watches:v1'),{123:{private:true}});
});
test('publishing later exposes the entire existing Sosiska archive, preserving original times and privacy',async()=>{
 const {createSharedHistoryReader}=await import('../worker/src/public-spy-shared-history.js');let requests=0;
 const originals=[2,1].map(n=>({sequence:n,snapshot:{teamId:'123',capturedAt:'2026-12-12T0'+(4+n)+':00:00.000Z',raw:raw('123','Shared')},changes:{baseline:n===1,joined:[],left:[],members:[]}}));const before=structuredClone(originals);
 const reader=createSharedHistoryReader({RM_AGENT_API_KEY:'m'.repeat(40)},async(u,o)=>{requests++;assert.match(u,/\/v1\/monitor$/);const b=JSON.parse(o.body);assert.equal(b.operation,'history');assert.equal(b.teamId,'123');const rows=originals.filter(r=>b.before===undefined||r.sequence<b.before).slice(0,b.limit);return Response.json({ok:true,data:{records:rows,nextBefore:rows.at(-1)?.sequence>1?rows.at(-1).sequence:null}});});
 const f=fixture();const service=createPublicSpyStore({storage:f.storage,readTeam:async(g,id)=>publicTeam(raw(id),g,id),readArchive:reader,now:()=>Date.parse('2026-12-12T11:00:00Z')});
 await assert.rejects(service.perform({operation:'viewHistory',game:'rm',teamId:'123'}),/SPY_NOT_PUBLISHED/);assert.equal(requests,0);
 await service.perform({operation:'watch',game:'rm',teamId:'123'});const h=await service.perform({operation:'viewHistory',game:'rm',teamId:'123'});assert.equal(h.watch.archiveSource,'sosiska');assert.equal(h.records.length,2);assert.equal(h.records.at(-1).snapshot.capturedAt,'2026-12-12T05:00:00.000Z');assert.equal(h.records.at(-1).changes.baseline,true);assert.doesNotMatch(JSON.stringify(h),/HelpCount|ownerSecret|Tournament|token/);
 const acc=(await import('../worker/src/sosiska-period.js')).createPeriodAccumulator('123');h.records.forEach(r=>acc.add(r));assert.equal(acc.result().from,'2026-12-12T05:00:00.000Z');assert.equal(acc.result().complete,true);
 const empty=await service.perform({operation:'history',game:'rm',teamId:'123',before:1});assert.equal(empty.watch.archiveSource,'sosiska');assert.equal(empty.records.length,0,'never fall back to the later public-only archive');
 await assert.rejects(service.perform({operation:'viewHistory',game:'rm',teamId:'123',archiveSource:'public'}),/SPY_HISTORY_SOURCE_CHANGED/);
 assert.deepEqual(originals,before);assert.equal(f.map.get('spy:meta:rm:123').head,1,'legacy public snapshots preserved');await service.perform({operation:'unwatch',game:'rm',teamId:'123'});await assert.rejects(service.perform({operation:'history',game:'rm',teamId:'123'}),/SPY_NOT_PUBLISHED/);
});
