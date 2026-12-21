import test from 'node:test';
import assert from 'node:assert/strict';
import {createPublicSpyStore,publicTeam,readPublicTeam} from '../worker/src/public-spy.js';
import {createPublicSpyApi} from '../worker/src/public-spy-api.js';
const raw=(id='123',name='Team')=>({Status:0,TeamId:id,TeamName:name,ownerSecret:'never',Members:[{UserId:'9',Name:'Player',Level:100,Crown:8,Cup:7,HelpCount:999,token:'private'}],Tournament:{secret:true}});
function fixture(){let time=1_800_000_000_000,alarm=null,reads=0;const map=new Map([['rk:watches:v1',{123:{private:true}}]]);const storage={get:async k=>map.get(k),put:async(k,v)=>map.set(k,structuredClone(v)),delete:async k=>{for(const x of Array.isArray(k)?k:[k])map.delete(x);},list:async({prefix,limit})=>new Map([...map].filter(([k])=>k.startsWith(prefix)).slice(0,limit))};
 const service=createPublicSpyStore({storage,privateMonitor:async(_g,b)=>{assert.equal(b.operation,'purge');return {complete:true};},readTeam:async(g,id)=>{reads++;return publicTeam(raw(id),g,id);},now:()=>time,setAlarm:async t=>alarm=t,deleteAlarm:async()=>alarm=null});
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
 await f.service.perform({operation:'unwatch',game:'rk',teamId:'123'});assert.ok(f.alarm);await f.service.alarm();assert.equal(f.alarm,null);assert.deepEqual((await f.service.perform({operation:'list'})).watches,[]);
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
 env.SOSISKA_ANALYSIS={idFromName:n=>{assert.equal(n,'spy-analysis-rm-v1');return n;},get:()=>({fetch:async(_u,o)=>{calls++;assert.equal(o.headers['X-Sosiska-Public-Game'],'rm');return Response.json({ok:true,data:{available:true,teams:[{teamId:'999'}]}});}})};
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

test('merged history includes pre-public private snapshots and independent public captures, pinned paging, exact-time tie, and old members',async()=>{
 const {createPeriodAccumulator}=await import('../worker/src/sosiska-period.js');
 let now=Date.parse('2026-12-12T11:00:00.000Z'),privateReads=0;
 const privateRows={rm:[],rk:[]},m=new Map(),storage={get:async k=>m.get(k),put:async(k,v)=>m.set(k,structuredClone(v))};
 function add(game,at,player,level,score){
  const rows=privateRows[game],sequence=rows.length+1;
  rows.push({sequence,snapshot:{teamId:'123',capturedAt:new Date(at).toISOString(),raw:{Status:0,TeamId:'123',TeamName:'Team',Members:[{UserId:player,Name:'Player '+player,Level:level,Crown:score,Cup:score,HelpCount:999,token:'PRIVATE_TOKEN'}],ownerSecret:'never'},tournament:{secret:'never'}},changes:{secret:'never'}});
 }
 const service=createPublicSpyStore({storage,now:()=>now,privateMonitor:async()=>({complete:true}),readTeam:async(g,id)=>publicTeam(raw(id),g,id),readPrivateHistory:async(game,id,{before,limit})=>{
  privateReads++;assert.equal(id,'123');const rows=privateRows[game],end=Math.min(rows.length,(before??Infinity)-1),records=rows.slice(Math.max(0,end-limit),end).reverse();
  return {teamId:id,records,nextBefore:records.at(-1)?.sequence>1?records.at(-1).sequence:null};
 }});
 const op=(operation,game='rm',params={})=>service.perform({operation,game,teamId:'123',...params});
 for(const game of ['rm','rk']){
  for(let n=0;n<24;n++)add(game,now-180*60000+n*60000,n===0?'777':'9',60+n,3+n);
  add(game,now,'9',100,8);
 }
 await assert.rejects(op('viewHistory'),/SPY_NOT_PUBLISHED/);assert.equal(privateReads,0);
 await op('watch','rm',{intervalMinutes:1});await op('watch','rk',{intervalMinutes:1});
 now+=60000;await service.alarm();
 add('rm',now+30000,'9',102,9);
 const first=await op('viewHistory','rm',{limit:5});
 assert.equal(first.records[0].snapshot.capturedAt,new Date(now+30000).toISOString());
 assert.equal(first.records[0].sequence,27);assert.equal(first.watch.startedAt,'2026-12-12T08:00:00.000Z');
 assert.equal(first.records[1].snapshot.capturedAt,new Date(now).toISOString());
 assert.doesNotMatch(JSON.stringify(first),/HelpCount|PRIVATE_TOKEN|ownerSecret|tournament/);
 // A new snapshot between source heads would otherwise shift the combined rank.
 add('rm',now+60000,'9',103,10);
 const acc=createPeriodAccumulator('123');first.records.forEach(r=>acc.add(r));
 let before=first.nextBefore,last;
 while(before){last=await op('viewHistory','rm',{limit:5,before,historyToken:first.historyToken});assert.equal(last.historyToken,first.historyToken);last.records.forEach(r=>acc.add(r));before=last.nextBefore;}
 assert.equal(acc.result().complete,true);assert.equal(acc.result().snapshotCount,27);
 assert.equal(acc.result().from,'2026-12-12T08:00:00.000Z');assert.equal(acc.result().players.some(p=>p.userId==='777'),true);
 assert.equal(last.records.at(-1).sequence,1);assert.equal(last.records.at(-1).changes.baseline,true);
 assert.equal((await op('member','rm',{userId:'777'})).allowed,true);
 await assert.rejects(op('member','rm',{userId:'999'}),/SPY_MEMBER_NOT_PUBLISHED/);
 const current=await op('viewHistory','rm',{limit:1});assert.equal(current.records[0].sequence,28);assert.notEqual(current.historyToken,first.historyToken);
 const rk=await op('viewHistory','rk',{limit:1});assert.equal(rk.records[0].sequence,26);assert.equal(rk.records[0].snapshot.raw.Members[0].Crown,7);
 const count=privateReads;await op('unwatch');await assert.rejects(op('viewHistory','rm',{historyToken:first.historyToken}),/SPY_NOT_PUBLISHED/);assert.equal(privateReads,count);
 assert.ok((await op('viewHistory','rk')).records.length>0);
});
test('public profile GET without a content type reaches the actual JSON-only Sosiska profile handler',async()=>{
 const {handleSpyView}=await import('../worker/src/public-spy-view-api.js');
 const {createSosiskaApi}=await import('../worker/src/sosiska-api.js');
 let calls=0;const env={RM_AGENT_API_KEY:'x'.repeat(40)};
 const handler=createSosiskaApi({authorizeAdmin:async()=>({telegramId:''}),fetchAgent:async(url,opts)=>{
  calls++;assert.match(url,/v1\/invoke$/);assert.deepEqual(JSON.parse(opts.body).payload,{userId:'9'});
  return Response.json({ok:true,data:{RequestedUserId:'9',Profile:{Name:'Player',Level:100,Crown:8,JoinDate:'123',TeamId:'123',TeamName:'Team'},Stats:[{Id:2,Value:'20'}]}});
 }});
 const read=async b=>{assert.equal(b.teamId,'123');assert.equal(b.game,'rm');if(b.operation==='member'&&b.userId!=='9')throw Object.assign(Error('SPY_MEMBER_NOT_PUBLISHED'),{status:404});return {allowed:true};};
 const request=new Request('https://app.test/spy?view=sosiska&operation=profile&game=rm&teamId=123&userId=9',{headers:{Authorization:'Bearer member'}});
 const r=await handleSpyView(request,env,{},read,handler);assert.equal(r.status,200);const d=await r.json();assert.equal(d.data.userId,'9');assert.equal(d.data.stats.firstTryWins,'20');assert.equal(d.capabilities.ownerTeamMetrics,false);assert.equal(calls,1);
});

test('1001 private snapshots: fast latest, bounded resumable index, warm paging and forged-head denial',async()=>{
 let reads=0;const head=1001,teamId='123',game='rm',now=Date.parse('2026-12-12T11:00:00.000Z');
 const storageMap=new Map(),storage={get:async k=>storageMap.get(k),put:async(k,v)=>storageMap.set(k,structuredClone(v))};
 const rawAt=n=>({sequence:n,snapshot:{teamId,capturedAt:new Date(now-(head-n+1)*60000).toISOString(),raw:{TeamId:teamId,TeamName:'Long archive',TeamLogo:3,Members:[{UserId:'9',Name:'Player',Level:n,Crown:n,HelpCount:999,token:'secret'}]}}});
 const service=createPublicSpyStore({storage,now:()=>now,readTeam:async(g,id)=>publicTeam(raw(id),g,id),readPrivateHistory:async(g,id,{before,limit})=>{
  reads++;assert.equal(g,game);assert.equal(id,teamId);
  const end=Math.min(head,(before??Infinity)-1),records=Array.from({length:Math.min(end,limit)},(_,i)=>rawAt(end-i));
  return {teamId,records,nextBefore:records.at(-1)?.sequence>1?records.at(-1).sequence:null};
 }});
 const op=(operation,params={})=>service.perform({operation,game,teamId,...params});
 await op('watch',{intervalMinutes:60});
 const latest=await op('latest');assert.equal(reads,1);assert.equal(latest.raw.TeamId,teamId);
 reads=0;await assert.rejects(op('viewHistory',{limit:20,historyToken:'1:999999999999999:1'}),/SPY_PAGE_INVALID/);assert.equal(reads,1);
 reads=0;await assert.rejects(op('viewHistory',{limit:20}),/SPY_HISTORY_PREPARING/);assert.equal(reads,40);
 const beforeRetry=reads,first=await op('viewHistory',{limit:20});
 assert.equal(first.records[0].sequence,1002);assert.equal(first.watch.startedAt,rawAt(1).snapshot.capturedAt);
 assert.ok(reads-beforeRetry<16,'retry resumes already indexed pages');
 const beforePage=reads,second=await op('viewHistory',{limit:20,before:first.nextBefore,historyToken:first.historyToken});
 assert.equal(second.records[0].sequence,982);assert.equal(second.historyToken,first.historyToken);assert.ok(reads-beforePage<=2,'warm page does not rebuild index');
 assert.doesNotMatch(JSON.stringify(first),/HelpCount|secret/);
});
