import {spyViewRecord} from './public-spy-view.js';
// Explicit publication gate. Selected teams expose their full standard archive; owner metrics stay private.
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
export function createPublicSpyStore({storage,readTeam,now=Date.now,setAlarm=async()=>{},deleteAlarm=async()=>{},readArchive=async()=>null}){
 const all=async()=>await storage.get('spy:watches')||{};
 const key=b=>b.game+':'+b.teamId;
 const recordKey=(k,n)=>'spy:record:'+k+':'+n;
 async function schedule(w){const due=Object.values(w).filter(x=>x.enabled).map(x=>x.nextDueAt);if(due.length)await setAlarm(Math.max(now()+1000,Math.min(...due)));else await deleteAlarm();}
 async function capture(w,k){
  const item=w[k];const team=await readTeam(item.game,item.teamId);
  const meta=await storage.get('spy:meta:'+k)||{head:0};const n=meta.head+1;
  const at=new Date(Math.max(now(),Date.parse(meta.lastAt||'')+1||0)).toISOString();
  const record={sequence:n,game:item.game,teamId:item.teamId,capturedAt:at,team};
  await storage.put(recordKey(k,n),record);await storage.put('spy:meta:'+k,{head:n,lastAt:at});
  w[k]={...item,teamName:team.name,lastSuccessAt:at,lastError:null,nextDueAt:now()+item.intervalMinutes*60000};
 }
 async function perform(b){
  if(!['list','watch','unwatch','history','viewHistory','member'].includes(b.operation))fail('SPY_OPERATION_INVALID');
  if(b.game!==undefined&&!['rm','rk'].includes(b.game))fail('SPY_GAME_INVALID');
  const w=await all();
  if(b.operation==='list')return {watches:Object.values(w).filter(x=>x.enabled&&(!b.game||x.game===b.game)).map(({nextDueAt,enabled,...x})=>x)};
  if(!id(b.teamId)||!b.game)fail('SPY_TEAM_INVALID');const k=key(b);
  if(b.operation==='watch'){
   const minutes=b.intervalMinutes??60;if(!Number.isInteger(minutes)||minutes<1||minutes>10080)fail('SPY_INTERVAL_INVALID');
   if(!w[k]&&Object.keys(w).length>=200)fail('SPY_WATCH_LIMIT');
   w[k]={game:b.game,teamId:b.teamId,teamName:text(b.teamName||w[k]?.teamName||'Команда'),intervalMinutes:minutes,enabled:true,publication:(w[k]?.publication||0)+1,startedAt:w[k]?.startedAt||new Date(now()).toISOString(),lastSuccessAt:w[k]?.lastSuccessAt||null,lastError:null,nextDueAt:now()+minutes*60000};
   // Publish first, then attempt the initial read. A failed game read is explicit.
   await storage.put('spy:mode',true);await storage.put('spy:watches',w);await schedule(w);
   try{await capture(w,k);}catch{w[k].lastError='Снимок пока недоступен';}
   await storage.put('spy:watches',w);await schedule(w);return {watch:w[k]};
  }
  if(b.operation==='unwatch'){
   if(w[k])w[k]={...w[k],enabled:false,publication:w[k].publication+1};await storage.put('spy:watches',w);await schedule(w);return {watching:false};
  }
  if(!w[k]?.enabled||b.publication!==undefined&&b.publication!==w[k].publication)fail('SPY_NOT_PUBLISHED',404);
  if(b.limit!==undefined&&(!Number.isInteger(b.limit)||b.limit<1||b.limit>20)||b.before!==undefined&&(!Number.isSafeInteger(b.before)||b.before<1))fail('SPY_PAGE_INVALID');
  const shared=await readArchive(b.game,b.teamId,{limit:b.operation==='member'?20:(b.limit??10),...(b.before!==undefined?{before:b.before}:{})});
  if(shared){
   if(b.archiveSource&&b.archiveSource!=='sosiska')fail('SPY_HISTORY_SOURCE_CHANGED',409);
   if(b.operation==='member'){
    if(!id(b.userId))fail('SPY_MEMBER_INVALID');let page=shared;
    for(;;){if(page.records.some(r=>r.projected.team.members.some(m=>m.id===b.userId)))return {allowed:true};if(!page.nextBefore)fail('SPY_MEMBER_NOT_PUBLISHED',404);page=await readArchive(b.game,b.teamId,{limit:20,before:page.nextBefore});if(!page)fail('SPY_SHARED_HISTORY_UNAVAILABLE',503);}
   }
   const first=shared.records[0]?.projected;
   return {watch:{...w[k],archiveSource:'sosiska',...(first?{teamName:first.team.name,lastSuccessAt:first.capturedAt}:{}),nextDueAt:undefined,enabled:undefined},records:shared.records.map(r=>b.operation==='viewHistory'?r.view:r.projected),nextBefore:shared.nextBefore};
  }
  if(b.archiveSource&&b.archiveSource!=='public')fail('SPY_HISTORY_SOURCE_CHANGED',409);
  if(b.operation==='member'){if(!id(b.userId))fail('SPY_MEMBER_INVALID');const meta=await storage.get('spy:meta:'+k)||{head:0};for(let n=meta.head;n>0;n--){const r=await storage.get(recordKey(k,n));if(r?.team.members.some(p=>p.id===b.userId))return {allowed:true};}fail('SPY_MEMBER_NOT_PUBLISHED',404);}
  if(b.limit!==undefined&&(!Number.isInteger(b.limit)||b.limit<1||b.limit>20)||b.before!==undefined&&(!Number.isSafeInteger(b.before)||b.before<1))fail('SPY_PAGE_INVALID');
  const meta=await storage.get('spy:meta:'+k)||{head:0};let n=Math.min(meta.head,b.before===undefined?meta.head:b.before-1);const records=[];
  for(;n>0&&records.length<(b.limit??10);n--){const r=await storage.get(recordKey(k,n));if(!r)fail('SPY_HISTORY_INCOMPLETE',502);records.push(b.operation==='viewHistory'?spyViewRecord(r,n>1?await storage.get(recordKey(k,n-1)):null):r);}
  return {watch:{...w[k],archiveSource:'public',nextDueAt:undefined,enabled:undefined},records,nextBefore:n>0?records.at(-1).sequence:null};
 }
 async function alarm(){
  const w=await all();for(const item of Object.values(w).filter(x=>x.enabled&&x.nextDueAt<=now()).sort((a,b)=>a.nextDueAt-b.nextDueAt).slice(0,4)){
   const k=key(item);try{await capture(w,k);}catch{w[k]={...item,lastError:'Не удалось обновить снимок',nextDueAt:now()+Math.min(item.intervalMinutes,15)*60000};}
   await storage.put('spy:watches',w);
  }await schedule(w);
 }
 return {perform,alarm};
}
