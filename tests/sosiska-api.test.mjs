import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {createSosiskaApi,validateAgentAction,queryVariants,rankTeamCandidates} from '../worker/src/sosiska-api.js';
import {authorizeAdmin} from '../worker/src/entry-v1380.js';
if(!globalThis.crypto)Object.defineProperty(globalThis,'crypto',{value:webcrypto});
const env={FRONTEND_ORIGIN:'https://antonsoloway.github.io',RM_AGENT_API_KEY:'private-test-agent-key-'.repeat(3)};
const req=body=>new Request('https://miniapp.invalid/admin-agent',{method:'POST',headers:{'Content-Type':'application/json',Origin:env.FRONTEND_ORIGIN,Authorization:'Bearer session'},body:JSON.stringify(body)});
const response=data=>Response.json({ok:true,data});
test('non-admin rejected before any game call',async()=>{let calls=0;const handle=createSosiskaApi({authorizeAdmin:async()=>{throw Object.assign(new Error(),{status:403});},fetchAgent:async()=>{calls++;}});const r=await handle(req({operation:'search',query:'Mamonovo'}),env);assert.equal(r.status,403);assert.equal(calls,0);});
test('unconfigured agent returns actionable error after authorization',async()=>{const handle=createSosiskaApi({authorizeAdmin:async()=>({telegramId:'1456874273'})});const r=await handle(req({operation:'list'}),{});assert.equal(r.status,503);assert.equal((await r.json()).error,'AGENT_NOT_CONFIGURED');});
test('hybrid search deduplicates exact int64 IDs and finds leaderboard-only team',async()=>{const messages=[];const handle=createSosiskaApi({authorizeAdmin:async()=>({telegramId:'1456874273'}),fetchAgent:async(url,init)=>{const m=JSON.parse(init.body);messages.push(m);assert.equal(init.headers.Authorization,`Bearer ${env.RM_AGENT_API_KEY}`);return response(m.operation==='searchTeam'?{Status:0,Teams:[{TeamId:'4297277823',Name:'Mamonovo'}]}:{Status:0,WorldTeams:[{TeamId:'4297277823',TeamName:'Mamonovo'},{TeamId:'9223372036854775807',TeamName:'Mamonovo Elite'}],LocalTeams:[]});}});const r=await handle(req({operation:'search',query:'Mamonovo'}),env),data=await r.json();assert.equal(r.status,200);assert.equal(data.data.candidates.length,2);assert.equal(data.data.candidates[1].teamId,'9223372036854775807');assert.deepEqual(data.data.candidates[0].sources,['search','WorldTeams']);assert.equal(messages.length,2);assert.ok(!JSON.stringify(data).includes(env.RM_AGENT_API_KEY));});
test('BORDER from world leaderboard precedes 48 fuzzy RM search hits, with exact case-insensitive name',async()=>{
 const fuzzy=Array.from({length:48},(_,i)=>({TeamId:String(4300000000+i),Name:'Border collie '+i}));
 const target={TeamId:'4309268559',TeamName:'BORDER'};
 const handle=createSosiskaApi({authorizeAdmin:async()=>({telegramId:'1456874273'}),fetchAgent:async(url,init)=>{
  const {operation}=JSON.parse(init.body);
  return response(operation==='searchTeam'?{Status:0,Teams:fuzzy}:{Status:0,WorldTeams:[target],LocalTeams:[]});
 }});
 const r=await handle(req({operation:'search',query:'border'}),env),data=await r.json();
 assert.equal(r.status,200);
 assert.equal(data.data.candidates.length,49);
 assert.equal(data.data.candidates[0].teamId,'4309268559');
 assert.deepEqual(data.data.candidates[0].sources,['WorldTeams']);
});
test('RM title ranking prioritizes exact original, then variant exact, prefix and substring without losing IDs',()=>{
 const input=[{teamId:'1',name:'NEW HAOC club'},{teamId:'2',name:'KHAOS'},{teamId:'3',name:'ХАОС'},{teamId:'4',name:'KHAOS king'},{teamId:'5',name:'ХАОС'}];
 const out=rankTeamCandidates(input,'ХАОС',queryVariants('ХАОС'));
 assert.deepEqual(out.map(c=>c.teamId),['3','5','2','4','1']);
 assert.deepEqual(input.map(c=>c.teamId),['1','2','3','4','5']);
});
test('partial search failure is distinguished from empty complete search',async()=>{const handle=createSosiskaApi({authorizeAdmin:async()=>({telegramId:'1456874273'}),fetchAgent:async(url,init)=>JSON.parse(init.body).operation==='searchTeam'?response({Status:0,Teams:[]}):Response.json({ok:false},{status:503})});const data=await(await handle(req({operation:'search',query:'None'}),env)).json();assert.equal(data.ok,true);assert.equal(data.data.warnings.length,1);});
test('all unavailable sources return failure, never false empty result',async()=>{const handle=createSosiskaApi({authorizeAdmin:async()=>({telegramId:'1456874273'}),fetchAgent:async()=>Response.json({ok:false},{status:503})});assert.equal((await handle(req({operation:'search',query:'None'}),env)).status,502);});
test('Russian visual and transliteration variants preserved',()=>{assert.deepEqual(queryVariants('СВОИ'),['СВОИ','CBOU','SVOI']);assert.deepEqual(queryVariants('Mamonovo'),['Mamonovo']);});
test('only approved operations and bounded parameters accepted',()=>{for(const b of [{operation:'register'},{operation:'watch',teamId:'1',intervalMinutes:0},{operation:'team',teamId:4297277823},{operation:'team',teamId:'9223372036854775808'},{operation:'list',apiKey:'secret'},{operation:'history',teamId:'1',limit:21},{operation:'search',query:''}])assert.throws(()=>validateAgentAction(b));assert.doesNotThrow(()=>validateAgentAction({operation:'watch',teamId:'1',intervalMinutes:60}));});
test('browse and history never enable monitoring',async()=>{const messages=[];const handle=createSosiskaApi({authorizeAdmin:async()=>({telegramId:'1456874273'}),fetchAgent:async(url,init)=>{messages.push([url,JSON.parse(init.body)]);return response(url.endsWith('/v1/invoke')?{Status:0,TeamId:'4297277823',Members:[]}:{records:[]});}});await handle(req({operation:'team',teamId:'4297277823'}),env);await handle(req({operation:'history',teamId:'4297277823',limit:5}),env);assert.deepEqual(messages.map(x=>x[1].operation),['getTeamInfo','history']);assert.equal(messages[0][1].payload.includeMembers,true);});
test('ordinary manual stop requires paired cleanup coordinator; no unsafe legacy fallback',async()=>{
 const messages=[];const handle=createSosiskaApi({authorizeAdmin:async()=>({telegramId:'1456874273'}),fetchAgent:async(url,init)=>{messages.push(JSON.parse(init.body));return response({});}});
 await handle(req({operation:'watch',teamId:'1',intervalMinutes:1}),env);
 const result=await handle(req({operation:'unwatch',teamId:'1'}),env);assert.equal(result.status,503);
 assert.deepEqual(messages,[{operation:'watch',teamId:'1',intervalMinutes:1}]);
 for(const game of ['rm','rk']){
  const coordinator={...env,SOSISKA_RK_MONITOR:{idFromName:n=>{assert.equal(n,'spy-public-v1');return n;},get:()=>({fetch:async(_u,o)=>{assert.deepEqual(JSON.parse(o.body),{operation:'privateUnwatch',game,teamId:'1',publicSpy:true});return Response.json({ok:true,data:{watching:false,cleanupPending:true}});}})}};
  const r=await handle(req({operation:'unwatch',game,teamId:'1'}),coordinator);assert.equal(r.status,200);assert.equal((await r.json()).data.cleanupPending,true);
 }
});
test('wrong origin and oversize body never reach agent',async()=>{let calls=0;const handle=createSosiskaApi({authorizeAdmin:async()=>({telegramId:'1456874273'}),fetchAgent:async()=>{calls++;}});const originReq=new Request(req({operation:'list'}),{headers:{Origin:'https://evil.invalid','Content-Type':'application/json'}});assert.equal((await handle(originReq,env)).status,403);assert.equal((await handle(req({operation:'search',query:'x'.repeat(5000)}),env)).status,400);assert.equal(calls,0);});
test('upstream errors do not expose response, keys or exception details',async()=>{const handle=createSosiskaApi({authorizeAdmin:async()=>({telegramId:'1456874273'}),fetchAgent:async()=>{throw new Error(env.RM_AGENT_API_KEY);}});const r=await handle(req({operation:'list'}),env);assert.equal(r.status,502);assert.ok(!(await r.text()).includes(env.RM_AGENT_API_KEY));});
test('real shared authorization rejects forged and expired signed sessions',async()=>{
  const authEnv={SESSION_SECRET:'test-session-secret',BOT_TOKEN:'test-bot-token',TELEGRAM_CHAT_ID:'-1001'};
  const signed=async payload=>{const body=Buffer.from(JSON.stringify(payload)).toString('base64url');const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(authEnv.SESSION_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);return body+'.'+Buffer.from(await crypto.subtle.sign('HMAC',k,new TextEncoder().encode(body))).toString('base64url');};
  await assert.rejects(()=>authorizeAdmin(new Request('https://x',{headers:{Authorization:'Bearer forged.fake'}}),authEnv),e=>e.status===401);
  const expired=await signed({tg:'101',exp:1});await assert.rejects(()=>authorizeAdmin(new Request('https://x',{headers:{Authorization:`Bearer ${expired}`}}),authEnv),e=>e.status===401);
  const original=globalThis.fetch;globalThis.fetch=async()=>Response.json({ok:true,result:{status:'member'}});
  try{const valid=await signed({tg:'102',exp:Math.floor(Date.now()/1000)+600});await assert.rejects(()=>authorizeAdmin(new Request('https://x',{headers:{Authorization:`Bearer ${valid}`}}),authEnv),e=>e.status===403);}finally{globalThis.fetch=original;}
});

test('team status failure or wrong identity never becomes a usable card',async()=>{for(const data of [{Status:1,TeamId:'1',Members:[]},{Status:0,TeamId:'2',Members:[]}]){const handle=createSosiskaApi({authorizeAdmin:async()=>({telegramId:'1456874273'}),fetchAgent:async()=>response(data)});assert.equal((await handle(req({operation:'team',teamId:'1'}),env)).status,502);}});
test('single-team analysis and status use protected job binding, never two-snapshot history',async()=>{
  const calls=[];const binding={idFromName:n=>n,get:()=>({fetch:async(url,init)=>{calls.push(JSON.parse(init.body));return Response.json({ok:true,data:{state:'running',jobId:'00000000-0000-4000-8000-000000000001'}});}})};
  const handle=createSosiskaApi({authorizeAdmin:async()=>({telegramId:'1456874273'}),fetchAgent:()=>{throw new Error('No game calls allowed');}});
  assert.equal((await handle(req({operation:'analysis',teamId:'1'}),{...env,SOSISKA_ANALYSIS:binding})).status,200);
  assert.equal((await handle(req({operation:'analysisStatus'}),{...env,SOSISKA_ANALYSIS:binding})).status,200);
  assert.deepEqual(calls,[{operation:'start',teamId:'1'},{operation:'status'}]);
  assert.throws(()=>validateAgentAction({operation:'analysis',records:[{forged:true}]}));
});
test('selected analysis IDs are bounded, unique and mutually exclusive with single team',()=>{
 assert.deepEqual(validateAgentAction({operation:'analysis',teamIds:['1','2']}).teamIds,['1','2']);
 for(const teamIds of [[],['1'],['1','1'],['1','x'],['1','2','3','4','5','6']])assert.throws(()=>validateAgentAction({operation:'analysis',teamIds}));
 assert.throws(()=>validateAgentAction({operation:'analysis',teamId:'1',teamIds:['1','2']}));
});

test('unscoped analysis is rejected, scoped status forwards exact selection',()=>{assert.throws(()=>validateAgentAction({operation:'analysis'}));assert.doesNotThrow(()=>validateAgentAction({operation:'analysisStatus',teamId:'1'}));assert.doesNotThrow(()=>validateAgentAction({operation:'analysisStatus',teamIds:['1','2']}));});
