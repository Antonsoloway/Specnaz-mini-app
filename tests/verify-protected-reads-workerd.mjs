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
let status='administrator',telegramCalls=0,mediaCalls=0,agentCalls=0,adminReads=0,registryReads=0;
const members=Array.from({length:257},(_,i)=>({telegramId:String(123+i),name:'Fixture '+i,chatState:'В чате',avatarFileId:'fixture',memberships:[{team:'Fixture',game:'Royal Match',role:'Игрок'}]}));
const team={name:'Fixture',game:'Royal Match',gameTeamId:'12345',status:'Активен',games:['Royal Match']};
const options={rootPath:dirname(scriptPath),name:'protected-reads-fixture',modules:true,scriptPath,compatibilityDate:'2026-08-15',durableObjects:{SOSISKA_RK_MONITOR:{className:'SosiskaKingdomMonitor',useSQLite:true}},durableObjectsPersist:persist,bindings:{SESSION_SECRET:secret,BOT_TOKEN:'fixture',TELEGRAM_CHAT_ID:'-1',GITHUB_TOKEN:'fixture',DATA_REPO:'fixture/data',FRONTEND_ORIGIN:'https://antonsoloway.github.io',RM_AGENT_API_KEY:'m'.repeat(40),RK_AGENT_API_KEY:'r'.repeat(40)},outboundService:async request=>{
 const u=new URL(request.url);
 if(u.pathname==='/api/internal/competition-index')return Response.json({ok:true,version:'competition-index-api-v1',results:[],generatedAt:new Date().toISOString()});
 if(u.hostname==='api.telegram.org'){telegramCalls++;return Response.json({ok:true,result:{status}})}
 if(u.hostname==='api.github.com'){
  if(u.pathname.includes('/media/')){mediaCalls++;return new Response(new Uint8Array([255,216,255]),{headers:{'Content-Type':'image/jpeg'}})}
  if(u.pathname.includes('admin-snapshot')){adminReads++;return Response.json({ok:true,adminData:{participants:members,teams:[team],journal:{rows:[]}}})}
  if(u.pathname.includes('achievements')){registryReads++;return Response.json({catalog:[],participants:{}})}
  return Response.json({participants:members,teams:[team],specnazHistory:{sections:[]}});
 }
 if(u.hostname.includes('agent-stage1')||u.hostname.includes('royal-kingdom-search')){
  agentCalls++;const body=await request.json();
  if(body.operation==='history'){
   assert.equal(body.teamId,'12345');const rows=[2,1].map(n=>({sequence:n,snapshot:{teamId:'12345',capturedAt:'2026-12-12T0'+(4+n)+':00:00.000Z',raw:{Status:0,TeamId:'12345',TeamName:'Fixture',Leader:'9',CoLeaders:[],Members:[{UserId:'9',Name:'Game player',Level:100+n,Crown:10+n,HelpCount:999}],privateRaw:'never'}},changes:{baseline:n===1,...(n===2?{from:'2026-12-12T05:00:00.000Z',to:'2026-12-12T06:00:00.000Z'}:{}),joined:[],left:[],members:[]}}));
   const filtered=rows.filter(r=>body.before===undefined||r.sequence<body.before).slice(0,body.limit||20);return Response.json({ok:true,data:{records:filtered,nextBefore:filtered.at(-1)?.sequence>1?filtered.at(-1).sequence:null}});
  }
  if(body.operation==='getProfile'){
   assert.equal(body.payload.userId,'9');return Response.json({ok:true,data:{RequestedUserId:'9',Profile:{UserId:'9',Name:'Game player',Level:102,Crown:12,Cup:12,JoinDate:'1700000000',TeamId:'12345',TeamName:'Fixture'},Stats:[{Id:9,Value:'512'},{Id:8,Value:'51'},{Id:10,Value:'11'},{Id:2,Value:'123'},{Id:5,Value:'30'},{Id:31,Value:'7'},{Id:30,Value:'8'},{Id:3,Value:'999'}],ClientStats:[{key:9,value:'512'},{key:10,value:'51'},{key:11,value:'11'},{key:1,value:'123'}],BackendStats:[],statsAvailable:true}});
  }
  assert.equal(body.operation,'getTeamInfo');assert.equal(body.payload.teamId,'12345');return Response.json({ok:true,data:{Status:0,TeamId:'12345',TeamName:'Fixture',Members:[{UserId:'9',Name:'Game player',Level:102,Crown:12,Cup:12}],Leader:'9',CoLeaders:[]}});
 }
 throw Error('Unexpected host '+u.hostname);
}};
let mf;
try{
 mf=new Miniflare(convertV4MiniflareOptions?{...convertV4MiniflareOptions(options),resourcePersistencePath:persist}:options);
 const read=(path,h=headers())=>mf.dispatchFetch('https://miniapp.test'+path,{headers:h});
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
 const adapted=await read('/spy?view=sosiska&operation=history&game=rm&teamId=12345',headers('member'));assert.equal(adapted.status,200);const adaptedData=await adapted.json();assert.equal(adaptedData.data.records.at(-1).changes.baseline,true);assert.equal(adaptedData.data.records[0].snapshot.raw.TeamId,'12345');assert.equal((await read('/spy?view=sosiska&operation=watch&game=rm&teamId=12345',headers('member'))).status,405);
 assert.equal(adaptedData.data.records.at(-1).snapshot.capturedAt,'2026-12-12T05:00:00.000Z');assert.equal(adaptedData.data.watch.archiveSource,'sosiska');assert.doesNotMatch(JSON.stringify(adaptedData),/HelpCount|privateRaw/);
 const fullProfile=await read('/spy?view=sosiska&operation=profile&game=rm&teamId=12345&userId=9',headers('member'));assert.equal(fullProfile.status,200,await fullProfile.clone().text());const profileData=await fullProfile.json();assert.equal(profileData.data.stats.totalCrown,'512');assert.equal(profileData.data.stats.highestCrown,'51');assert.equal(profileData.data.stats.leagueWins,'11');assert.equal(profileData.data.stats.firstTryWins,'123');assert.equal(profileData.data.stats.areasCompleted,'30');assert.equal(profileData.data.stats.collectionsCompleted,'7');assert.equal(profileData.data.stats.setsCompleted,'8');assert.equal(profileData.data.stats.helpsMade,undefined);
 status='administrator';const rkCapture=await mf.dispatchFetch('https://miniapp.test/admin-agent',{method:'POST',headers:{...headers(),'Content-Type':'application/json'},body:JSON.stringify({operation:'capture',game:'rk',teamId:'12345'})});assert.equal(rkCapture.status,200,await rkCapture.clone().text());assert.equal((await manage({operation:'watch',game:'rk',teamId:'12345'})).status,200);status='member';
 const rkProfile=await read('/spy?view=sosiska&operation=profile&game=rk&teamId=12345&userId=9',headers('member'));assert.equal(rkProfile.status,200,await rkProfile.clone().text());assert.equal((await rkProfile.json()).data.stats.totalCup,'512');
 const snapshots=await read('/spy?game=rm&teamId=12345',headers('member'));assert.equal(snapshots.status,200);assert.equal((await snapshots.json()).data.records.length,2);
 const file=await read('/spy?game=rm&teamId=12345&download=1',headers('member'));assert.equal((await file.json()).records.length,2);
 status='left';for(const path of ['/spy','/battle-base','/verify-battle-session'])assert.equal((await read(path,headers('member'))).status,403);
 status='administrator';assert.equal((await manage({operation:'unwatch',game:'rm',teamId:'12345'})).status,200);
 status='member';assert.equal((await read('/spy?game=rm&teamId=12345',headers('member'))).status,404);
 assert.equal((await read('/spy',{...headers('member'),Authorization:'Bearer forged'})).status,401);
 const health=await read('/health',{});assert.equal((await health.json()).version,'1.49.0');
 console.log(JSON.stringify({workerd:'PASS',participants:257,protectedMedia:6,singleMembershipReadPerRequest:true,gameCache:true,demotionExitOriginTokenGuards:true,registryReads,adminReads,realNetworkCalls:0}));
}finally{await mf?.dispose();await rm(persist,{recursive:true,force:true});}
