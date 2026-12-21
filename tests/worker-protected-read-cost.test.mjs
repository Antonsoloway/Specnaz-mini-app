import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';

// Exercise the complete production wrapper chain. Count actual crypto/network
// work, rather than replacing the authorization or snapshot helper under test.
const work={sign:0,telegram:0,snapshot:0,admin:0,registry:0,media:0,agent:0};
const nativeSign=crypto.subtle.sign.bind(crypto.subtle);
crypto.subtle.sign=(...args)=>{work.sign++;return nativeSign(...args)};
let actorStatus='administrator',telegramGate=null,sourceExited=false,duplicate=false,hidden=false;
let mediaMode='normal',agentGame='Royal Match';
const members=Array.from({length:257},(_,i)=>({telegramId:String(123+i),name:'Fixture '+i,chatState:'В чате',avatarFileId:'fixture-avatar',memberships:[{team:'Fixture',game:'Royal Match',role:'Игрок'},{team:'Fixture',game:'Royal Kingdom',role:'Игрок'}]}));
const record={name:'Fixture',game:'Royal Match',gameTeamId:'12345',status:'Активен',photoUrl:'https://private.invalid/photo',games:['Royal Match']};
const snapshot=()=>({participants:members.map(p=>({...p,...(sourceExited&&p.telegramId==='123'?{chatState:'Вышел'}:{})})),teams:[{...record,...(hidden?{status:'Неактивен'}:{})},{...record,game:'Royal Kingdom',games:['Royal Kingdom']},...(duplicate?[record]:[])],specnazHistory:{sections:[]},privateField:'must-never-leak'});
const envBase={SESSION_SECRET:'fixture-session-secret',BOT_TOKEN:'fixture-bot',TELEGRAM_CHAT_ID:'-1',DATA_REPO:'fixture/data',GITHUB_TOKEN:'fixture-github',RM_AGENT_API_KEY:'m'.repeat(40),RK_AGENT_API_KEY:'k'.repeat(40),FRONTEND_ORIGIN:'https://antonsoloway.github.io'};
let generation=0;
const freshEnv=()=>({...envBase,DATA_REPO:'fixture/data-'+(++generation)});
const token=(tg='123',role='admin',exp=Math.floor(Date.now()/1000)+600)=>{
 const p=Buffer.from(JSON.stringify({tg,role,exp})).toString('base64url');return p+'.'+createHmac('sha256',envBase.SESSION_SECRET).update(p).digest('base64url');
};
const context={waitUntil:p=>p.catch(()=>{})};
let seenMediaRange=null;
globalThis.fetch=async(input,init)=>{
 const u=new URL(typeof input==='string'?input:input.url);
 if(u.hostname==='api.telegram.org'){
  work.telegram++;if(telegramGate)await telegramGate;
  return Response.json({ok:true,result:{status:actorStatus}});
 }
 if(u.hostname==='api.github.com'){
  if(u.pathname.includes('admin-snapshot')){work.admin++;return Response.json({ok:true,adminData:{participants:members,teams:[record],journal:{rows:[]}}})}
  if(u.pathname.includes('achievements')){work.registry++;return Response.json({catalog:[],participants:{}})}
  if(u.pathname.includes('/media/')){
   work.media++;if(new Headers(init?.headers).get('Accept')==='application/vnd.github+json')return Response.json({content:Buffer.from([255,216,255]).toString('base64')});seenMediaRange=new Headers(init?.headers).get('Range');
   assert.equal(new Headers(init?.headers).get('Authorization'),'Bearer '+envBase.GITHUB_TOKEN);
   if(mediaMode==='stream')return new Response(new ReadableStream({start(c){c.enqueue(new Uint8Array([1,2,3]))}}),{headers:{'Content-Type':'image/jpeg'}});
   return new Response(new Uint8Array([1,2,3]),{status:seenMediaRange?206:200,headers:{'Content-Range':'bytes 0-2/3','Content-Type':'image/jpeg'}});
  }
  work.snapshot++;return Response.json(snapshot());
 }
 if(u.hostname.includes('agent-stage1')||u.hostname.includes('royal-kingdom-search-stage1')){
  assert.equal(new Headers(init.headers).get('Authorization'),'Bearer '+envBase[u.hostname.includes('kingdom')?'RK_AGENT_API_KEY':'RM_AGENT_API_KEY']);
  work.agent++;const body=JSON.parse(init.body);
  assert.equal(body.operation,'getTeamInfo');
  assert.equal(body.payload.teamId,'12345');
  return Response.json({ok:true,data:{Status:0,TeamId:'12345',TeamName:'Fixture',Members:[],Leader:'',CoLeaders:[],...(agentGame==='Royal Kingdom'?{TeamScore:0}:{} )}});
 }
 throw Error('Unexpected outbound host '+u.hostname);
};
const worker=(await import('../worker/src/entry-v1440.js')).default;
const request=(path,t=token(),extra={})=>new Request('https://miniapp.test'+path,{headers:{Origin:envBase.FRONTEND_ORIGIN,...(t?{Authorization:'Bearer '+t}:{}),...extra}});
const read=(path,env,t,extra)=>worker.fetch(request(path,t,extra),env,context);
const before=()=>({...work});
const diff=old=>Object.fromEntries(Object.keys(work).map(k=>[k,work[k]-old[k]]));

test('complete protected-read pipeline is bounded and keeps access decisions',async t=>{
 await t.test('project image, audio, video and playlist use one signature, not one per participant',async()=>{
  const env=freshEnv();
  for(const asset of ['leaderboard-team','leaderboard-players','audio','video','background-v0600','music-v061-02']){
   const old=before(),r=await read('/project-mayak-media?asset='+asset,env);
   assert.equal(r.status,200);await r.arrayBuffer();const d=diff(old);
   assert.equal(d.sign,1,asset);assert.equal(d.telegram,1,asset);assert.equal(d.media,1);
   assert.equal(d.admin,0);assert.equal(d.registry,0);
  }
 });
 await t.test('media streaming and range remain intact',async()=>{
  const env=freshEnv();
  const range=await read('/project-mayak-media?asset=video',env,undefined,{Range:'bytes=0-2'});
  assert.equal(range.status,206);assert.equal(seenMediaRange,'bytes=0-2');assert.equal(range.headers.get('Content-Range'),'bytes 0-2/3');await range.arrayBuffer();
  mediaMode='stream';const r=await read('/project-mayak-media?asset=video',env);
  const reader=r.body.getReader();assert.deepEqual([...(await reader.read()).value],[1,2,3]);await reader.cancel();mediaMode='normal';
 });
 await t.test('own role reuses the current membership verdict; other target still checked',async()=>{
  const env=freshEnv();let old=before();let r=await read('/participant-role?telegramId=123',env);
  assert.equal((await r.json()).isChatAdmin,true);assert.equal(diff(old).sign,1);assert.equal(diff(old).telegram,1);
  old=before();r=await read('/participant-role?telegramId=124',env);assert.equal(r.status,200);assert.equal(diff(old).sign,1);assert.equal(diff(old).telegram,2);
 });
 await t.test('same name and numeric ID in RM/RK use their own agent and cache',async()=>{
  const env=freshEnv(),old=before();
  for(const game of ['Royal Match','Royal Kingdom']){
   const r=await read('/team-live?team=Fixture&game='+encodeURIComponent(game),env);assert.equal(r.status,200);assert.equal((await r.json()).data.game,game);
  }
  assert.equal(diff(old).agent,2);
 });
 await t.test('team reads use canonical binding without directory history or achievements',async()=>{
  const env=freshEnv();
  for(const path of ['/team-live','/admin-team-live']){
   const old=before(),r=await read(path+'?team=Fixture&game=Royal+Match',env);assert.equal(r.status,200);
   const body=await r.json();assert.equal(body.data.teamId,'12345');assert.equal(body.data.weeklyHelp,undefined);
   const d=diff(old);assert.equal(d.sign,1);assert.equal(d.telegram,1);assert.equal(d.registry,0);assert.equal(d.admin,path.startsWith('/admin')?1:0);
  }
 });
 await t.test('avatars and team photos do not regenerate participant identities or refetch CRM',async()=>{
  const env=freshEnv();
  // Warm the shared authoritative source, then resolve legacy media routes.
  await (await read('/project-mayak-media?asset=audio',env)).arrayBuffer();
  for(const path of ['/avatar?telegramId=123','/team-photo?team=Fixture&game=Royal+Match']){
   const old=before(),r=await read(path,env);assert.equal(r.status,200);await r.arrayBuffer();
   const d=diff(old);assert.ok(d.sign<=2);assert.equal(d.snapshot,0);assert.equal(d.admin,0);assert.equal(d.registry,0);
  }
 });
 await t.test('internal allowlist responses never include history, private fields or exited people',async()=>{
  const {internalReadSnapshotResponse}=await import('../worker/src/protected-read-response.js');
  const r=await internalReadSnapshotResponse(request('/team-photo'),freshEnv());assert.equal(r.status,200);
  const value=await r.json();assert.equal(value.snapshot.participants.length,257);
  assert.equal(value.snapshot.specnazHistory,undefined);assert.equal(value.snapshot.privateField,undefined);
  assert.equal(value.snapshot.participants[0].memberships,undefined);
 });
 await t.test('missing/invalid/expired tokens, wrong origin and unknown assets never fetch protected bytes',async()=>{
  const env=freshEnv(),old=before();
  for(const tok of ['', 'broken',token('123','admin',1)])assert.equal((await read('/project-mayak-media?asset=video',env,tok)).status,401);
  assert.equal((await read('/project-mayak-media?asset=video',env,undefined,{Origin:'https://evil.test'})).status,403);
  assert.equal((await read('/project-mayak-media?asset=../../private',env)).status,404);
  assert.equal(diff(old).media,0);
 });
 await t.test('fresh demotion and exit override cached game/media data, including reuse of Request',async()=>{
  const env=freshEnv(),req=request('/team-live?team=Fixture&game=Royal+Match');
  assert.equal((await worker.fetch(req,env,context)).status,200);
  actorStatus='member';const old=before();assert.equal((await worker.fetch(req,env,context)).status,403);
  actorStatus='left';assert.equal((await read('/project-mayak-media?asset=video',env)).status,403);assert.equal(diff(old).media,0);assert.equal(diff(old).agent,0);
  actorStatus='administrator';
 });
 await t.test('CRM exit, hidden teams and ambiguous bindings cannot be read',async()=>{
  let old=before();sourceExited=true;assert.equal((await read('/project-mayak-media?asset=video',freshEnv())).status,403);assert.equal(diff(old).media,0);sourceExited=false;
  hidden=true;old=before();assert.equal((await read('/team-live?team=Fixture&game=Royal+Match',freshEnv())).status,404);assert.equal(diff(old).agent,0);hidden=false;
  duplicate=true;assert.equal((await read('/team-live?team=Fixture&game=Royal+Match',freshEnv())).status,404);duplicate=false;
 });
 await t.test('simultaneous reads isolate membership checks; next request checks again',async()=>{
  const env=freshEnv();let release;telegramGate=new Promise(r=>{release=r});const old=before();
  const requests=Array.from({length:6},()=>read('/project-mayak-media?asset=leaderboard-team',env));
  await new Promise(r=>setTimeout(r,20));assert.equal(diff(old).telegram,6);telegramGate=null;release();
  const responses=await Promise.all(requests);for(const r of responses){assert.equal(r.status,200);await r.arrayBuffer()}
  assert.equal(diff(old).sign,6);assert.ok(diff(old).snapshot>=1 && diff(old).snapshot<=6);
  const next=before();actorStatus='left';assert.equal((await read('/project-mayak-media?asset=video',env)).status,403);assert.equal(diff(next).telegram,1);actorStatus='administrator';
 });
});
