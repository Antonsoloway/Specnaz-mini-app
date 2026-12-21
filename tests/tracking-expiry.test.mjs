import test from 'node:test';
import assert from 'node:assert/strict';
import {durationSettings,validDuration} from '../worker/src/tracking-expiry.js';
import {createPublicSpyStore,publicTeam} from '../worker/src/public-spy.js';
import {createAnalysisJobs} from '../worker/src/sosiska-analysis-jobs.js';
import {createKingdomMonitor} from '../worker/src/sosiska-rk-monitor.js';
import {validateAgentAction} from '../worker/src/sosiska-api.js';
const H=3600000;
function db(){
 const rows=new Map();let alarm=null;
 return {rows,get alarm(){return alarm;},get:async k=>structuredClone(rows.get(k)),put:async(k,v)=>rows.set(k,structuredClone(v)),
  delete:async k=>{for(const key of Array.isArray(k)?k:[k])rows.delete(key);},
  list:async({prefix='',limit=128,startAfter=''})=>new Map([...rows].filter(([k])=>k.startsWith(prefix)&&k>startAfter).sort(([a],[b])=>a.localeCompare(b)).slice(0,limit)),
  setAlarm:async t=>{alarm=t;},deleteAlarm:async()=>{alarm=null;}};
}
const data=id=>({Status:0,TeamId:id,TeamName:'Team '+id,TeamLogo:1,Members:[{UserId:'9',Name:'Player',Level:100,Crown:8,Cup:7}]});
function fixture(){
 let clock=1800000000000,failPurge=false;
 const storage=db(),privateRows=new Map(),purges=[],reports=[],captureCalls=[];
 const privateMonitor=async(game,b)=>{
  const k=game+':'+b.teamId;
  if(b.operation==='list')return {watches:[...privateRows].filter(([k,v])=>k.startsWith(game+':')&&v.active).map(([,v])=>({teamId:v.teamId,intervalMinutes:v.intervalMinutes}))};
  if(b.operation==='watch'){privateRows.set(k,{teamId:b.teamId,active:true,intervalMinutes:b.intervalMinutes,records:[1,2]});return {watching:true};}
  if(b.operation==='unwatch'){privateRows.get(k).active=false;return {watching:false};}
  if(b.operation==='purge'){purges.push(k);if(failPurge)throw Error('unavailable');privateRows.delete(k);return {complete:true};}
  if(b.operation==='history')return {records:privateRows.get(k)?.records||[]};
  throw Error(b.operation);
 };
 const create=()=>createPublicSpyStore({storage,now:()=>clock,readTeam:async(g,id)=>{captureCalls.push(g+':'+id);return publicTeam(data(id),g,id);},privateMonitor,purgeAnalysis:async(g,id)=>reports.push(g+':'+id),setAlarm:t=>storage.setAlarm(t),deleteAlarm:()=>storage.deleteAlarm()});
 let service=create();
 return {storage,privateRows,purges,reports,captureCalls,at:()=>clock,advance:ms=>{clock+=ms;},restart:()=>{service=create();},fail:v=>{failPurge=v;},call:(operation,game='rm',teamId='1',rest={})=>service.perform({operation,game,...(teamId?{teamId}:{}),...rest}),alarm:()=>service.alarm()};
}
test('default 80 hours, indefinite grandfathering, custom hours and unchanged interval preserve deadline',()=>{
 assert.deepEqual(durationSettings(undefined,false,undefined,100),{durationHours:80,expiresAt:100+80*H});
 assert.deepEqual(durationSettings(undefined,true,undefined,100),{durationHours:null,expiresAt:null});
 const a=durationSettings(undefined,false,12,100);
 assert.deepEqual(durationSettings(a,true,12,200),a);
 assert.equal(durationSettings(a,true,20,200).expiresAt,200+20*H);
 assert.equal(durationSettings(a,true,null,200).expiresAt,null);
 for(const v of [-1,0,1.2,'80',8761,true,{},NaN])assert.equal(validDuration(v),false);
 assert.throws(()=>validateAgentAction({operation:'watch',teamId:'1',intervalMinutes:60,durationHours:0}));
 assert.throws(()=>validateAgentAction({operation:'purge',teamId:'1'}));
});
test('private deadline on its own persists, stops both modes and erases only that exact game/team after restart',async()=>{
 const f=fixture();
 await f.call('privateWatch','rm','1',{intervalMinutes:60,durationHours:1});
 await f.call('watch','rm','1',{intervalMinutes:60,durationHours:null});
 await f.call('privateWatch','rk','1',{intervalMinutes:60,durationHours:null});
 await f.call('watch','rk','1',{intervalMinutes:60,durationHours:null});
 await f.call('watch','rm','11',{intervalMinutes:60,durationHours:null});
 assert.equal(f.storage.alarm,f.at()+H);
 assert.equal((await f.call('list','rm',null)).watches.find(w=>w.teamId==='1').effectiveExpiresAt,f.at()+H);
 f.advance(H);f.restart();
 assert.equal((await f.call('list','rm',null)).watches.some(w=>w.teamId==='1'),false);
 await assert.rejects(f.call('history','rm','1'),/SPY_NOT_PUBLISHED/);
 await assert.rejects(f.call('privateWatch','rm','1',{intervalMinutes:60}),/SPY_EXPIRY_CLEANUP/);
 await f.alarm();
 assert.deepEqual(f.purges,['rm:1']);assert.deepEqual(f.reports,['rm:1']);
 assert.equal(f.privateRows.has('rm:1'),false);assert.equal(f.privateRows.has('rk:1'),true);
 assert.equal(f.storage.rows.has('spy:record:rm:1:1'),false);assert.equal(f.storage.rows.has('spy:meta:rm:1'),false);
 assert.equal(f.storage.rows.has('spy:record:rk:1:1'),true);assert.equal(f.storage.rows.has('spy:record:rm:11:1'),true);
 await f.call('watch','rm','1',{durationHours:null});
 assert.equal((await f.call('history','rm','1')).records[0].sequence,1);
});
test('public deadline purges private legacy history; a transient failure keeps publication closed and retries',async()=>{
 const f=fixture();
 f.privateRows.set('rk:1',{teamId:'1',active:true,intervalMinutes:60,records:[1,2]});
 f.storage.rows.set('spy:watches',{'rm:2':{game:'rm',teamId:'2',enabled:true,nextDueAt:f.at()+99*H,publication:1}});
 await f.call('watch','rk','1',{intervalMinutes:10080,durationHours:2});
 assert.equal((await f.call('privateList','rk',null)).watches[0].effectiveExpiresAt,f.at()+2*H);
 f.advance(2*H);f.fail(true);await f.alarm();assert.equal(f.storage.alarm,f.at()+60000);
 assert.equal((await f.call('list','rk',null)).watches.length,0);
 assert.equal((await f.call('privateList','rk',null)).watches.length,0);
 await assert.rejects(f.call('privateHistory','rk','1'),/SPY_EXPIRY_CLEANUP/);
 f.restart();f.advance(60000);f.fail(false);await f.alarm();assert.equal(f.privateRows.has('rk:1'),false);
 assert.equal((await f.call('list','rm',null)).watches[0].durationHours,null);
});
for(const [game,stop] of [['rm','privateUnwatch'],['rm','unwatch'],['rk','privateUnwatch'],['rk','unwatch']])test('manual '+stop+' cleans both '+game+' archives and reports; only exact team',async()=>{
 const f=fixture(),other=game==='rm'?'rk':'rm';
 for(const [g,id] of [[game,'1'],[game,'11'],[other,'1']]){
  await f.call('privateWatch',g,id,{intervalMinutes:60,durationHours:null});
  await f.call('watch',g,id,{intervalMinutes:60,durationHours:null});
 }
 const old=(await f.call('history',game,'1')).watch.publication;
 assert.deepEqual(await f.call(stop,game,'1'),{watching:false,cleanupPending:true});
 // Both endpoints close immediately, even while storage deletion is being retried.
 assert.equal((await f.call('list',game,null)).watches.some(x=>x.teamId==='1'),false);
 assert.equal((await f.call('privateList',game,null)).watches.some(x=>x.teamId==='1'),false);
 await assert.rejects(f.call('privateHistory',game,'1'),/SPY_EXPIRY_CLEANUP/);
 await assert.rejects(f.call('history',game,'1'),/SPY_NOT_PUBLISHED/);
 await assert.rejects(f.call('privateCapture',game,'1'),/SPY_EXPIRY_CLEANUP/);
 await assert.rejects(f.call('watch',game,'1',{intervalMinutes:60}),/SPY_EXPIRY_CLEANUP/);
 const original=f.storage.rows.get('spy:expiry-pending')[game+':1'].at;
 f.fail(true);await f.alarm();f.restart();f.advance(1000);
 await f.call(stop==='unwatch'?'privateUnwatch':'unwatch',game,'1');
 assert.equal(f.storage.rows.get('spy:expiry-pending')[game+':1'].at,original);
 assert.equal(f.storage.alarm,original+60000);
 f.advance(60000);f.fail(false);await f.alarm();
 assert.deepEqual(f.reports,[game+':1']);assert.equal(f.privateRows.has(game+':1'),false);
 assert.equal(f.privateRows.has(game+':11'),true);assert.equal(f.privateRows.has(other+':1'),true);
 assert.equal(f.storage.rows.has('spy:record:'+game+':1:1'),false);
 assert.equal(f.storage.rows.has('spy:meta:'+game+':1'),false);
 assert.equal(f.storage.rows.has('spy:record:'+game+':11:1'),true);
 assert.equal(f.storage.rows.has('spy:record:'+other+':1:1'),true);
 assert.deepEqual((await f.call('privateHistory',game,'1')).records,[]);
 await f.call('watch',game,'1',{durationHours:null});
 assert.equal((await f.call('history',game,'1')).records[0].sequence,1);
 await assert.rejects(f.call('history',game,'1',{publication:old}),/SPY_NOT_PUBLISHED/);
});
test('manual public stop purges legacy private history even if private watcher is inactive',async()=>{
 const f=fixture();f.privateRows.set('rm:1',{teamId:'1',active:false,records:[1,2]});
 await f.call('watch','rm','1',{durationHours:null});
 await f.call('unwatch','rm','1');f.restart();await f.alarm();
 assert.equal(f.privateRows.has('rm:1'),false);
 assert.equal(f.storage.rows.has('spy:meta:rm:1'),false);
});
test('manual ordinary stop clears private-only tracking; old public tombstones never consume active limit',async()=>{
 const f=fixture();await f.call('privateWatch','rk','1',{intervalMinutes:60,durationHours:null});
 await f.call('privateUnwatch','rk','1');await f.alarm();assert.equal(f.privateRows.has('rk:1'),false);
 f.storage.rows.set('spy:watches',Object.fromEntries(Array.from({length:200},(_,i)=>['rm:'+(i+100),{game:'rm',teamId:String(i+100),enabled:false,purgedAt:1,publication:2}])));
 await f.call('watch','rm','1',{durationHours:null});assert.equal((await f.call('list','rm',null)).watches.length,1);
});
test('RK physical purge is scoped, idempotent, removes watch + snapshots and restarts at baseline',async()=>{
 const storage=db();let clock=1800000000000;
 const fetcher=async(url,opts)=>{const b=JSON.parse(opts.body);return Response.json({ok:true,data:b.operation==='getTeamInfo'?data(b.payload.teamId):{available:false}});};
 const monitor=createKingdomMonitor({storage,env:{RK_AGENT_API_KEY:'x'.repeat(64),RK_EVENT_API_KEY:'y'.repeat(64)},fetcher,now:()=>clock,setAlarm:t=>storage.setAlarm(t),deleteAlarm:()=>storage.deleteAlarm()});
 for(const teamId of ['1','11'])await monitor.perform({operation:'watch',teamId,intervalMinutes:60});
 clock+=1000;await monitor.perform({operation:'capture',teamId:'1'});
 const done=await monitor.perform({operation:'purge',teamId:'1',purgeAt:clock});assert.deepEqual(done,{complete:true});
 assert.equal((await monitor.perform({operation:'list'})).watches.length,1);
 const empty=await monitor.perform({operation:'history',teamId:'1'});assert.equal(empty.records.length,0);assert.equal(empty.archiveGeneration,1);
 assert.equal((await monitor.perform({operation:'history',teamId:'11'})).records.length,1);
 assert.equal(storage.rows.has('rk:record:1:1'),false);assert.equal(storage.rows.has('rk:record:1:2'),false);
 await monitor.perform({operation:'watch',teamId:'1',intervalMinutes:60});
 await monitor.perform({operation:'purge',teamId:'1',purgeAt:clock});
 const fresh=await monitor.perform({operation:'history',teamId:'1'});assert.equal(fresh.records[0].sequence,1);assert.equal(fresh.records[0].changes.baseline,true);
});

test('expiration invalidates and deletes derived reports across restart, leaving unrelated jobs intact',async()=>{
 const storage=db(),when=1800000000000;
 const old='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222';
 for(const [jobId,teamId] of [[old,'1'],[other,'11']]){
  await storage.put('analysis:'+jobId+':state',{jobId,scope:'team',state:'done',createdAt:new Date(when-1000).toISOString(),teams:[{teamId,headSequence:1}]});
  await storage.put('analysis:'+jobId+':report:'+teamId,{text:'sample'});
  await storage.put('analysis:'+jobId+':point:'+teamId+':1',{sequence:1});
  await storage.put('analysis:scope:team:'+teamId,jobId);
 }
 const service=()=>createAnalysisJobs({storage,env:{},now:()=>when});
 await service().requestPurge('1',when);
 await assert.rejects(service().status(old),/ANALYSIS_JOB_NOT_FOUND/);
 await assert.rejects(service().timeline(old,'1'),/ANALYSIS_JOB_NOT_FOUND/);
 await service().step();
 assert.equal(storage.rows.has('analysis:'+old+':state'),false);
 assert.equal(storage.rows.has('analysis:'+old+':point:1:1'),false);
 assert.equal(storage.rows.has('analysis:scope:team:1'),false);
 assert.equal(storage.rows.has('analysis:'+other+':state'),true);
 assert.equal(storage.rows.has('analysis:'+other+':report:11'),true);
});
