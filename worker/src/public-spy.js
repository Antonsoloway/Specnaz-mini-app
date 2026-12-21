import {spyViewRecord} from './public-spy-view.js';
import {createMergedSpyHistory} from './public-spy-merged-history.js';
import {durationSettings, validDuration, expired, purgePrefix} from './tracking-expiry.js';
// Independent public observations; explicitly published teams may also expose
// their Sosiska history through the same allowlisted game-data projection.
const id=v=>typeof v==='string'&&/^[1-9]\d{0,18}$/.test(v)&&BigInt(v)<=9223372036854775807n;
const num=v=>Number.isSafeInteger(v)&&v>=0?v:null;
const text=(v,n=160)=>String(v??'').slice(0,n);
const fail=(code,status=400)=>{throw Object.assign(new Error(code),{code,status});};
export function publicTeam(raw,game,teamId){
 if(raw?.Status!==0||String(raw.TeamId)!==teamId||!Array.isArray(raw.Members)||raw.Members.length>50)fail('SPY_INVALID_TEAM',502);
 const members=raw.Members.map(m=>{
  if(!id(String(m.UserId)))fail('SPY_INVALID_MEMBER',502);
  return {id:String(m.UserId),name:text(m.Name),level:num(m.Level),score:num(game==='rk'?m.Cup:m.Crown)};
 });
 if(new Set(members.map(m=>m.id)).size!==members.length)fail('SPY_INVALID_MEMBER',502);
 return {id:teamId,name:text(raw.TeamName),game,members,metadata:{score:num(raw.Score),description:text(raw.Description,1024),logo:num(raw.TeamLogo??raw.Logo),leader:id(String(raw.Leader))?String(raw.Leader):null,coLeaders:(Array.isArray(raw.CoLeaders)?raw.CoLeaders:[]).map(String).filter(id).slice(0,50),minLevel:num(raw.MinLevel),minScore:num(game==='rk'?raw.MinCup:raw.MinCrown),open:typeof (raw.Type??raw.IsOpen)==='boolean'?(raw.Type??raw.IsOpen):null}};
}
export async function readPublicTeam(env,game,teamId,fetcher=fetch){
 const origin=game==='rm'?'https://specnaz-royal-match-agent-stage1.specnaz-sosiska.workers.dev':'https://specnaz-royal-kingdom-search-stage1.soloway3852.workers.dev';
 const key=env[game==='rm'?'RM_AGENT_API_KEY':'RK_AGENT_API_KEY'];
 if(typeof key!=='string'||key.length<32)fail('SPY_AGENT_UNAVAILABLE',503);
 const c=new AbortController();let timer;
 try{
  return await Promise.race([(async()=>{
   const r=await fetcher(origin+'/v1/invoke',{method:'POST',redirect:'manual',signal:c.signal,headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({protocolVersion:1,operation:'getTeamInfo',payload:{teamId,includeMembers:true}})});
   const d=await r.json();if(!r.ok||d?.ok!==true)fail('SPY_AGENT_UNAVAILABLE',502);
   return publicTeam(d.data,game,teamId);
  })(),new Promise((_,reject)=>{timer=setTimeout(()=>{c.abort();reject(Object.assign(new Error('SPY_AGENT_TIMEOUT'),{code:'SPY_AGENT_TIMEOUT',status:504}));},15000);})]);
 }finally{clearTimeout(timer);}
}
// Internal source reader: exactly one game/team and read-only history.
export async function readSpyPrivateHistory(env,game,teamId,params,fetcher=fetch){
 if(!['rm','rk'].includes(game)||!id(teamId)||!Number.isInteger(params.limit)||params.limit<1||params.limit>20||
   params.before!==undefined&&(!Number.isSafeInteger(params.before)||params.before<1))fail('SPY_PAGE_INVALID');
 const body=JSON.stringify({operation:'history',teamId,limit:params.limit,...(params.before!==undefined?{before:params.before}:{})});
 const controller=new AbortController();let timer;
 try{return await Promise.race([(async()=>{
  let r;
  if(game==='rk'){
   const binding=env.SOSISKA_RK_MONITOR;if(!binding)fail('SPY_HISTORY_UNAVAILABLE',503);
   const stub=binding.get(binding.idFromName('kingdom-monitor-v1'));
   r=await stub.fetch('https://rk-monitor.internal',{method:'POST',headers:{'Content-Type':'application/json'},body,signal:controller.signal});
  }else{
   const secret=env.RM_AGENT_API_KEY;if(typeof secret!=='string'||secret.length<32)fail('SPY_HISTORY_UNAVAILABLE',503);
   r=await fetcher('https://specnaz-royal-match-agent-stage1.specnaz-sosiska.workers.dev/v1/monitor',{method:'POST',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},body,signal:controller.signal,redirect:'manual'});
  }
  const d=await r.json();
  if(!r.ok||d?.ok!==true||!Array.isArray(d.data?.records)||d.data.teamId!==undefined&&d.data.teamId!==teamId)fail('SPY_HISTORY_UNAVAILABLE',503);
  return d.data;
 })(),new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Object.assign(Error('SPY_HISTORY_UNAVAILABLE'),{code:'SPY_HISTORY_UNAVAILABLE',status:503}));},12000);})]);}
 finally{clearTimeout(timer);}
}
export function projectSpyPrivateRecord(record,game,teamId){
 const s=record?.snapshot,t=s?.raw;
 if(s?.teamId!==teamId||String(t?.TeamId)!==teamId||!Array.isArray(t?.Members))fail('SPY_HISTORY_INVALID',502);
 // RM/RK monitors may already normalize Cup as Crown. Rebuild the same
 // public allowlist; never pass through raw, changes, tournament or HelpCount.
 const raw={...t,Status:0,TeamId:teamId,...(game==='rk'?{MinCup:t.MinCup??t.MinCrown,Members:t.Members.map(m=>({...m,Cup:m.Cup??m.Crown}))}:{})};
 return {sequence:record.sequence,game,teamId,capturedAt:s.capturedAt,team:publicTeam(raw,game,teamId)};
}
export function createPublicSpyStore({storage,readTeam,readPrivateHistory,privateMonitor,purgeAnalysis=async()=>{},now=Date.now,setAlarm=async()=>{},deleteAlarm=async()=>{}}){
 const all=async()=>await storage.get('spy:watches')||{};
 const key=b=>b.game+':'+b.teamId;
 const privateSettings=async()=>await storage.get('spy:private-expiry')||{};
 const pending=async()=>await storage.get('spy:expiry-pending')||{};
 const valid=(b)=>{if(!['rm','rk'].includes(b.game)||!id(b.teamId))fail('SPY_TEAM_INVALID');};
 async function expireDue(w,p,q){
  let changed=false;
  for(const k of new Set([...Object.keys(w),...Object.keys(p)])){
   if(!q[k]&&(w[k]?.enabled&&expired(w[k],now())||expired(p[k],now()))){
    q[k]={game:k.split(':')[0],teamId:k.split(':')[1],at:now()};
    changed=true;
   }
  }
  if(!changed)return;
  // Persist the purge intent FIRST; even after a crash no read or re-enable
  // can bypass it. Both modes are scoped to exactly this game/team.
  await storage.put('spy:expiry-pending',q);
  await schedule(w,p,q);
 }
 // Manual stop persists the same paired-purge intent as expiration.
 async function requestStop(w,p,q,k){
  if(!privateMonitor)fail('SPY_STORE_UNAVAILABLE',503);
  if(!q[k]){
   q[k]={game:k.split(':')[0],teamId:k.split(':')[1],at:now()};
   await storage.put('spy:expiry-pending',q);
  }
  await schedule(w,p,q);
  return {watching:false,cleanupPending:true};
 }
 async function cleanup(w,p,q,k){
  const {game,teamId,at}=q[k];
  if(w[k]&&w[k].purgedAt!==at){
   w[k]={game,teamId,enabled:false,purgedAt:at,publication:(w[k].publication||0)+1};
   await storage.put('spy:watches',w);
  }
  if(p[k]){delete p[k];await storage.put('spy:private-expiry',p);}
  merged?.invalidate(game,teamId);
  await storage.delete('spy:meta:'+k);
  const publicDone=await purgePrefix(storage,'spy:record:'+k+':');
  const privateDone=await privateMonitor(game,{operation:'purge',teamId,purgeAt:at});
  if(publicDone&&privateDone.complete===true){
   await purgeAnalysis(game,teamId,at);
   delete q[k];await storage.put('spy:expiry-pending',q);
  }
 }

 const recordKey=(k,n)=>'spy:record:'+k+':'+n;
 const merged=readPrivateHistory&&createMergedSpyHistory({
  readPrivate:readPrivateHistory,projectPrivate:projectSpyPrivateRecord,
  readPublic:(game,teamId,n)=>storage.get(recordKey(game+':'+teamId,n)),
  publicHead:async(game,teamId)=>(await storage.get('spy:meta:'+game+':'+teamId))?.head||0
 });
 async function schedule(w,p=undefined,q=undefined){
  p??=await privateSettings();q??=await pending();
  const due=[...Object.entries(w).filter(([k,x])=>x.enabled&&!q[k]).flatMap(([,x])=>[x.nextDueAt,x.expiresAt]),...Object.entries(p).filter(([k])=>!q[k]).map(([,x])=>x.expiresAt)].filter(Number.isFinite);
  for(const x of Object.values(q))due.push(x.retryAt??now()+1000);
  if(due.length)await setAlarm(Math.max(now()+1000,Math.min(...due)));else await deleteAlarm();
 }
 async function capture(w,k){
  const item=w[k];const team=await readTeam(item.game,item.teamId);
  if(expired(item,now()))return;
  const meta=await storage.get('spy:meta:'+k)||{head:0};const n=meta.head+1;
  const at=new Date(Math.max(now(),Date.parse(meta.lastAt||'')+1||0)).toISOString();
  const record={sequence:n,game:item.game,teamId:item.teamId,capturedAt:at,team};
  await storage.put(recordKey(k,n),record);await storage.put('spy:meta:'+k,{head:n,lastAt:at});
  w[k]={...item,teamName:team.name,teamLogo:team.metadata?.logo??null,lastSuccessAt:at,lastError:null,nextDueAt:now()+item.intervalMinutes*60000};
 }
 async function perform(b){
  if(!['list','watch','unwatch','history','viewHistory','member','latest','privateList','privateWatch','privateUnwatch','privateCapture','privateHistory','privateGate'].includes(b.operation))fail('SPY_OPERATION_INVALID');
  if(b.game!==undefined&&!['rm','rk'].includes(b.game))fail('SPY_GAME_INVALID');
  const w=await all(),p=await privateSettings(),q=await pending();
  await expireDue(w,p,q);
  const effective=k=>Math.min(w[k]?.enabled&&Number.isFinite(w[k]?.expiresAt)?w[k].expiresAt:Infinity,Number.isFinite(p[k]?.expiresAt)?p[k].expiresAt:Infinity);
  const effectiveExpiry=k=>Number.isFinite(effective(k))?effective(k):null;
  if(b.operation==='list')return {watches:Object.entries(w).filter(([k,x])=>x.enabled&&!q[k]&&(!b.game||x.game===b.game)).map(([k, {nextDueAt,enabled,...x}])=>({...x,durationHours:x.durationHours??null,expiresAt:x.expiresAt??null,effectiveExpiresAt:effectiveExpiry(k)}))};
  if(b.operation==='privateList'){
   if(!privateMonitor||!['rm','rk'].includes(b.game))fail('SPY_OPERATION_INVALID');
   const result=await privateMonitor(b.game,{operation:'list'});
   return {...result,watches:result.watches.filter(x=>!q[b.game+':'+x.teamId]).map(x=>({...x,durationHours:p[b.game+':'+x.teamId]?.durationHours??null,expiresAt:p[b.game+':'+x.teamId]?.expiresAt??null,effectiveExpiresAt:effectiveExpiry(b.game+':'+x.teamId)}))};
  }
  if(b.operation.startsWith('private')){
   valid(b);if(!privateMonitor)fail('SPY_OPERATION_INVALID');
   const k=key(b);if(b.operation==='privateUnwatch')return requestStop(w,p,q,k);
   if(q[k])fail('SPY_EXPIRY_CLEANUP',409);
   if(b.operation==='privateGate')return {allowed:true};
   if(b.operation==='privateHistory'){const result=await privateMonitor(b.game,{operation:'history',teamId:b.teamId,...(b.limit!==undefined?{limit:b.limit}:{}),...(b.before!==undefined?{before:b.before}:{})});if(effective(k)<=now()){await expireDue(w,p,q);fail('SPY_EXPIRY_CLEANUP',409);}return result;}
   if(b.operation==='privateCapture')return privateMonitor(b.game,{operation:'capture',teamId:b.teamId});
   if(!validDuration(b.durationHours)||!Number.isInteger(b.intervalMinutes)||b.intervalMinutes<1||b.intervalMinutes>10080)fail('SPY_INTERVAL_INVALID');
   const upstream=await privateMonitor(b.game,{operation:'list'});
   const previous=p[k],wasActive=upstream.watches.some(x=>x.teamId===b.teamId&&x.enabled!==false);
   const setting=durationSettings(previous,wasActive,b.durationHours,now());
   // Durable deadline precedes enabling; revert only on a confirmed error.
   p[k]=setting;await storage.put('spy:private-expiry',p);await schedule(w,p,q);
   try{return {...await privateMonitor(b.game,{operation:'watch',teamId:b.teamId,intervalMinutes:b.intervalMinutes}),...setting};}
   catch(e){if(previous)p[k]=previous;else delete p[k];await storage.put('spy:private-expiry',p);await schedule(w,p,q);throw e;}
  }
  if(!id(b.teamId)||!b.game)fail('SPY_TEAM_INVALID');const k=key(b);
   if(b.operation==='unwatch')return requestStop(w,p,q,k);
   if(q[k])fail(b.operation==='watch'?'SPY_EXPIRY_CLEANUP':'SPY_NOT_PUBLISHED',b.operation==='watch'?409:404);
  if(b.operation==='watch'){
   if(!validDuration(b.durationHours))fail('SPY_DURATION_INVALID');
   const minutes=b.intervalMinutes??60;if(!Number.isInteger(minutes)||minutes<1||minutes>10080)fail('SPY_INTERVAL_INVALID');
    if(!w[k]?.enabled&&Object.values(w).filter(x=>x.enabled).length>=200)fail('SPY_WATCH_LIMIT');
   const setting=durationSettings(w[k],w[k]?.enabled===true,b.durationHours,now());
   w[k]={...setting,game:b.game,teamId:b.teamId,teamName:text(b.teamName||w[k]?.teamName||'Команда'),intervalMinutes:minutes,enabled:true,publication:(w[k]?.publication||0)+1,startedAt:w[k]?.startedAt||new Date(now()).toISOString(),lastSuccessAt:w[k]?.lastSuccessAt||null,lastError:null,nextDueAt:now()+minutes*60000};
   // Publish first, then attempt the initial read. A failed game read is explicit.
   await storage.put('spy:mode',true);await storage.put('spy:watches',w);await schedule(w);
   try{await capture(w,k);}catch{w[k].lastError='Снимок пока недоступен';}
   await storage.put('spy:watches',w);await schedule(w);return {watch:w[k]};
  }
  if(!w[k]?.enabled||b.publication!==undefined&&b.publication!==w[k].publication)fail('SPY_NOT_PUBLISHED',404);
  const checkDeadline=async value=>{if(effective(k)<=now()){await expireDue(w,p,q);fail('SPY_NOT_PUBLISHED',404);}return value;};
  if(b.operation==='latest'){
   if(merged)return checkDeadline({raw:await merged.latest(b)});
   const meta=await storage.get('spy:meta:'+k)||{head:0};
   if(!meta.head)return {raw:null};
   const r=await storage.get(recordKey(k,meta.head));if(!r)fail('SPY_HISTORY_INCOMPLETE',502);
   return {raw:spyViewRecord(r,null).snapshot.raw};
  }
  if(b.operation==='member'){if(!id(b.userId))fail('SPY_MEMBER_INVALID');if(merged)return checkDeadline(await merged.member(b,w[k]));const meta=await storage.get('spy:meta:'+k)||{head:0};for(let n=meta.head;n>0;n--){const r=await storage.get(recordKey(k,n));if(r?.team.members.some(p=>p.id===b.userId))return {allowed:true};}fail('SPY_MEMBER_NOT_PUBLISHED',404);}
  if(b.limit!==undefined&&(!Number.isInteger(b.limit)||b.limit<1||b.limit>20)||b.before!==undefined&&(!Number.isSafeInteger(b.before)||b.before<1))fail('SPY_PAGE_INVALID');
  if(b.operation==='viewHistory'&&merged)return checkDeadline(await merged.page(b,w[k]));
  const meta=await storage.get('spy:meta:'+k)||{head:0};let n=Math.min(meta.head,b.before===undefined?meta.head:b.before-1);const records=[];
  for(;n>0&&records.length<(b.limit??10);n--){const r=await storage.get(recordKey(k,n));if(!r)fail('SPY_HISTORY_INCOMPLETE',502);records.push(b.operation==='viewHistory'?spyViewRecord(r,n>1?await storage.get(recordKey(k,n-1)):null):r);}
  return {watch:{...w[k],nextDueAt:undefined,enabled:undefined},records,nextBefore:n>0?records.at(-1).sequence:null};
 }
 async function alarm(){
  const w=await all(),p=await privateSettings(),q=await pending();
  await expireDue(w,p,q);
  for(const k of Object.keys(q).filter(k=>(q[k].retryAt??0)<=now()).slice(0,4)){
   try{await cleanup(w,p,q,k);}catch{q[k].retryAt=now()+60000;await storage.put('spy:expiry-pending',q);}
  }
  for(const item of Object.values(w).filter(x=>x.enabled&&!q[key(x)]&&!expired(x,now())&&x.nextDueAt<=now()).sort((a,b)=>a.nextDueAt-b.nextDueAt).slice(0,4)){
   const k=key(item);try{await capture(w,k);}catch{w[k]={...item,lastError:'Не удалось обновить снимок',nextDueAt:now()+Math.min(item.intervalMinutes,15)*60000};}
   await storage.put('spy:watches',w);
  }await expireDue(w,p,q);await schedule(w,p,q);
 }
 return {perform,alarm};
}
