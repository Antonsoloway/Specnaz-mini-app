import {createRequire} from 'node:module';
import {createHmac} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import assert from 'node:assert/strict';
const require=createRequire(process.argv[2]||import.meta.url);
const {Miniflare,convertV4MiniflareOptions}=require('miniflare');
const scriptPath=process.argv[3];if(!scriptPath)throw Error('Provide bundled Worker path');
const persist=await mkdtemp(join(tmpdir(),'protected-reads-workerd-'));
const secret='protected-read-runtime-session';
const signed=(role='admin')=>{const p=Buffer.from(JSON.stringify({tg:'123',role,exp:Math.floor(Date.now()/1000)+600})).toString('base64url');return p+'.'+createHmac('sha256',secret).update(p).digest('base64url')};
const headers=(role='admin')=>({Origin:'https://antonsoloway.github.io',Authorization:'Bearer '+signed(role)});
let snapshotCalls=0,snapshotGate=null,telegramGate=null;
let status='administrator',telegramCalls=0,mediaCalls=0,agentCalls=0,adminReads=0,registryReads=0,rmPurged=false;
const members=Array.from({length:257},(_,i)=>({telegramId:String(123+i),name:'Fixture '+i,chatState:'В чате',avatarFileId:'fixture',memberships:[{team:'Fixture',game:'Royal Match',role:'Игрок'}]}));
const team={name:'Fixture',game:'Royal Match',gameTeamId:'12345',status:'Активен',games:['Royal Match']};
const options={rootPath:dirname(scriptPath),name:'protected-reads-fixture',modules:true,scriptPath,compatibilityDate:'2026-08-15',durableObjects:{SOSISKA_RK_MONITOR:{className:'SosiskaKingdomMonitor',useSQLite:true}},durableObjectsPersist:persist,bindings:{SESSION_SECRET:secret,BOT_TOKEN:'fixture',TELEGRAM_CHAT_ID:'-1',GITHUB_TOKEN:'fixture',DATA_REPO:'fixture/data',FRONTEND_ORIGIN:'https://antonsoloway.github.io',RM_AGENT_API_KEY:'m'.repeat(40)},outboundService:async request=>{
 const u=new URL(request.url);
 if(u.pathname==='/api/internal/competition-index')return Response.json({ok:true,version:'competition-index-api-v1',results:[],generatedAt:new Date().toISOString()});
 if(u.hostname==='api.telegram.org'){telegramCalls++;const gate=telegramGate;telegramGate=null;if(gate)await gate();return Response.json({ok:true,result:{status}})}
 if(u.hostname==='api.github.com'){
  if(u.pathname.includes('/media/')){mediaCalls++;return new Response(new Uint8Array([255,216,255]),{headers:{'Content-Type':'image/jpeg'}})}
  if(u.pathname.includes('admin-snapshot')){adminReads++;return Response.json({ok:true,adminData:{participants:members,teams:[team],journal:{rows:[]}}})}
  if(u.pathname.includes('achievements')){registryReads++;return Response.json({catalog:[],participants:{}})}
  snapshotCalls++;const gate=snapshotGate;snapshotGate=null;if(gate)await gate();
  return Response.json({participants:members,teams:[team],specnazHistory:{sections:[]}});
 }
 if(u.hostname.includes('agent-stage1')){agentCalls++;const body=await request.json();
  if(u.pathname==='/v1/monitor'){if(body.operation==='purge'){assert.equal(body.teamId,'12345');rmPurged=true;return Response.json({ok:true,data:{complete:true}})}if(body.operation==='list')return Response.json({ok:true,data:{watches:rmPurged?[]:[{teamId:'12345',intervalMinutes:60}]}});assert.equal(body.operation,'history');assert.equal(body.teamId,'12345');const records=rmPurged||body.before===1?[]:[{sequence:1,snapshot:{teamId:'12345',capturedAt:'2026-12-12T08:00:00.000Z',raw:{TeamId:'12345',TeamName:'Fixture',Members:[{UserId:'777',Name:'Former player',Level:10,Crown:2,HelpCount:999}],ownerSecret:'never'}}}];return Response.json({ok:true,data:{teamId:'12345',records,nextBefore:null}})}
  if(body.operation==='getProfile'){assert.equal(body.payload.userId,'777');return Response.json({ok:true,data:{RequestedUserId:'777',Profile:{Name:'Former player',Level:10,Crown:2,JoinDate:'123',TeamId:'12345',TeamName:'Fixture'},Stats:[{Id:2,Value:'10'}]}})}
  assert.equal(body.operation,'getTeamInfo');assert.equal(body.payload.teamId,'12345');return Response.json({ok:true,data:{Status:0,TeamId:'12345',TeamName:'Fixture',Members:[],Leader:'',CoLeaders:[]}})}
 throw Error('Unexpected host '+u.hostname);
}};
let mf;
try{
 mf=new Miniflare(convertV4MiniflareOptions?{...convertV4MiniflareOptions(options),resourcePersistencePath:persist}:options);
 const read=(path,h=headers())=>mf.dispatchFetch('https://miniapp.test'+path,{headers:h});
 // Real signed startup requests, with a deliberately stalled first invocation.
 const auth=()=>{
  const params=new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify({id:123,first_name:'Fixture'})});
  const check=[...params].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>k+'='+v).join('\n');
  const key=createHmac('sha256','WebAppData').update('fixture').digest();
  params.set('hash',createHmac('sha256',key).update(check).digest('hex'));
  return mf.dispatchFetch('https://miniapp.test/auth',{method:'POST',headers:{Origin:'https://antonsoloway.github.io','Content-Type':'application/json'},body:JSON.stringify({initData:params.toString()})});
 };
 const verifyAuth=async response=>{const body=await response.json();assert.equal(response.status,200,JSON.stringify(body));assert.equal(body.access,true);};
 const independentAuth=async arm=>{
  let started,release;const entered=new Promise(r=>started=r),blocked=new Promise(r=>release=r);
  arm(async()=>{started();await blocked});
  const first=auth();await entered;
  try{await verifyAuth(await auth())}finally{release()}
  await verifyAuth(await first);
 };
 await independentAuth(gate=>{snapshotGate=gate});
 assert.equal(snapshotCalls,2,'cold requests independently fetch snapshot');
 const membershipBefore=telegramCalls;
 await independentAuth(gate=>{telegramGate=gate});
 assert.equal(telegramCalls-membershipBefore,2,'each login obtains its own Telegram membership verdict');
 status='left';const denied=await auth();assert.notEqual((await denied.json()).access,true);status='administrator';

 for(const asset of ['leaderboard-team','leaderboard-players','audio','video','background-v0600','music-v061-02']){
  const before=telegramCalls;const r=await read('/project-mayak-media?asset='+asset);assert.equal(r.status,200);assert.equal((await r.arrayBuffer()).byteLength,3);assert.equal(telegramCalls-before,1);
 }
 const role=await read('/participant-role?telegramId=123');assert.equal((await role.json()).isChatAdmin,true);
 assert.equal(adminReads,0);assert.equal(registryReads,0);
 for(const path of ['/team-live','/admin-team-live']){const before=telegramCalls;const r=await read(path+'?team=Fixture&game=Royal+Match');assert.equal(r.status,200);assert.equal((await r.json()).data.teamId,'12345');assert.equal(telegramCalls-before,1)}
 assert.equal(agentCalls,1,'shared game cache');assert.equal(adminReads,1,'one private admin read, no public directory enrichment');assert.equal(registryReads,0);
 const before=mediaCalls;status='left';assert.equal((await read('/project-mayak-media?asset=video')).status,403);assert.equal((await read('/team-live?team=Fixture&game=Royal+Match')).status,403);assert.equal(mediaCalls,before);
 status='member';assert.equal((await read('/admin-team-live?team=Fixture&game=Royal+Match')).status,403);
 status='administrator';assert.equal((await read('/project-mayak-media?asset=video',{...headers(),Origin:'https://evil.test'})).status,403);
 assert.equal((await read('/project-mayak-media?asset=video',{Origin:'https://antonsoloway.github.io',Authorization:'Bearer broken'})).status,401);
 // Current member APIs versus unchanged admin gates, using real workerd/SQLite.
 status='member';
 assert.equal((await read('/battle-base',headers('member'))).status,200);
 assert.equal((await read('/verify-battle-session',headers('member'))).status,200);
 assert.equal((await read('/verify-admin-session',headers('member'))).status,403);
 assert.equal((await read('/admin-battle-base',headers('member'))).status,403);
 const manage=body=>mf.dispatchFetch('https://miniapp.test/admin-spy',{method:'POST',headers:{...headers(),'Content-Type':'application/json'},body:JSON.stringify(body)});
 assert.equal((await manage({operation:'watch',game:'rm',teamId:'12345'})).status,403);
 status='administrator';const watch=await manage({operation:'watch',game:'rm',teamId:'12345',intervalMinutes:1});assert.equal(watch.status,200,await watch.clone().text());
 status='member';const listing=await read('/spy',headers('member'));assert.equal(listing.status,200);assert.equal((await listing.json()).data.watches.length,1);
 const adapted=await read('/spy?view=sosiska&operation=history&game=rm&teamId=12345',headers('member'));assert.equal(adapted.status,200);const adaptedData=await adapted.json();assert.equal(adaptedData.data.records.length,2);assert.equal(adaptedData.data.records.at(-1).changes.baseline,true);assert.equal(adaptedData.data.records.at(-1).snapshot.capturedAt,'2026-12-12T08:00:00.000Z');assert.equal(adaptedData.data.records[0].snapshot.raw.TeamId,'12345');assert.doesNotMatch(JSON.stringify(adaptedData),/HelpCount|ownerSecret/);const profile=await read('/spy?view=sosiska&operation=profile&game=rm&teamId=12345&userId=777',headers('member'));assert.equal(profile.status,200,await profile.clone().text());assert.equal((await profile.json()).data.stats.firstTryWins,'10');assert.equal((await read('/spy?view=sosiska&operation=watch&game=rm&teamId=12345',headers('member'))).status,405);
 const snapshots=await read('/spy?game=rm&teamId=12345',headers('member'));assert.equal(snapshots.status,200);assert.equal((await snapshots.json()).data.records.length,1);
 const file=await read('/spy?game=rm&teamId=12345&download=1',headers('member'));assert.equal((await file.json()).records.length,1);
 status='left';for(const path of ['/spy','/battle-base','/verify-battle-session'])assert.equal((await read(path,headers('member'))).status,403);
 status='member';assert.equal((await manage({operation:'unwatch',game:'rm',teamId:'12345'})).status,403);
 status='administrator';const stopped=await manage({operation:'unwatch',game:'rm',teamId:'12345'});assert.equal(stopped.status,200);assert.equal((await stopped.json()).data.cleanupPending,true);
 const ordinary=body=>mf.dispatchFetch('https://miniapp.test/admin-agent',{method:'POST',headers:{...headers(),'Content-Type':'application/json'},body:JSON.stringify(body)});
 const gate=await ordinary({operation:'history',teamId:'12345'});assert.equal(gate.status,409);
 for(let n=0;n<40&&!rmPurged;n++)await new Promise(resolve=>setTimeout(resolve,100));
 assert.equal(rmPurged,true,'actual durable alarm executed paired RM purge');
 const empty=await ordinary({operation:'history',teamId:'12345'});assert.equal(empty.status,200);assert.deepEqual((await empty.json()).data.records,[]);

 status='member';assert.equal((await read('/spy?game=rm&teamId=12345',headers('member'))).status,404);
 assert.equal((await read('/spy',{...headers('member'),Authorization:'Bearer forged'})).status,401);
 const health=await read('/health',{});assert.equal((await health.json()).version,'1.50.2');
 console.log(JSON.stringify({workerd:'PASS',participants:257,protectedMedia:6,singleMembershipReadPerRequest:true,gameCache:true,demotionExitOriginTokenGuards:true,registryReads,adminReads,realNetworkCalls:0}));
}finally{await mf?.dispose();await rm(persist,{recursive:true,force:true});}
