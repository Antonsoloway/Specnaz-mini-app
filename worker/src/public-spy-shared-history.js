import {publicTeam} from './public-spy.js';
import {spySnapshot} from './public-spy-view.js';
const ORIGIN='https://specnaz-royal-match-agent-stage1.specnaz-sosiska.workers.dev';
const caches=new WeakMap();
const bad=()=>{throw Object.assign(Error('SPY_SHARED_HISTORY_UNAVAILABLE'),{code:'SPY_SHARED_HISTORY_UNAVAILABLE',status:503});};
const member=m=>({UserId:String(m.UserId),Name:String(m.Name??'').slice(0,160),Level:Number.isSafeInteger(m.Level)?m.Level:null,Crown:Number.isSafeInteger(m.Crown??m.Cup)?(m.Crown??m.Cup):null});
const changes=rows=>(rows||[]).filter(c=>['Level','Crown','Name','Description','MinLevel','MinCrown','Type','TeamName'].includes(c.field)).map(c=>({field:c.field,before:typeof c.before==='string'?c.before.slice(0,1024):typeof c.before==='number'||typeof c.before==='boolean'?c.before:null,after:typeof c.after==='string'?c.after.slice(0,1024):typeof c.after==='number'||typeof c.after==='boolean'?c.after:null,...(Number.isSafeInteger(c.delta)?{delta:c.delta}:{})}));
export function projectSharedRecord(record,game,teamId){
 const s=record?.snapshot;if(s?.teamId!==teamId||!Number.isSafeInteger(record.sequence)||record.sequence<1||!Number.isFinite(Date.parse(s.capturedAt)))bad();
 const raw=game==='rk'?{...s.raw,Members:s.raw.Members.map(m=>({...m,Cup:m.Cup??m.Crown}))}:s.raw;
 const projected={sequence:record.sequence,game,teamId,capturedAt:s.capturedAt,team:publicTeam({...raw,Status:0},game,teamId)};
 const c=record.changes||{};
 const view={sequence:record.sequence,snapshot:spySnapshot(projected),changes:{baseline:record.sequence===1&&c.baseline===true,...(c.from?{from:c.from,to:s.capturedAt}:{}),joined:(c.joined||[]).map(member),left:(c.left||[]).map(member),members:(c.members||[]).map(m=>({userId:String(m.userId),name:String(m.name??'').slice(0,160),changes:changes(m.changes)})),team:changes(c.team),derived:[]}};
 return {projected,view};
}
export function createSharedHistoryReader(env,fetcher=fetch){
 const cache=caches.get(env)||new Map();caches.set(env,cache);
 async function page(game,teamId,params){
  const key=game+':'+teamId+':'+JSON.stringify(params),entry=cache.get(key);
  if(entry&&Date.now()-entry.at<10000)return entry.data;
  const controller=new AbortController();let timer;
  try{return await Promise.race([(async()=>{
   let r;
   const body={operation:'history',teamId,...params};
   if(game==='rk'){
    if(!env.SOSISKA_RK_MONITOR)bad();const stub=env.SOSISKA_RK_MONITOR.get(env.SOSISKA_RK_MONITOR.idFromName('kingdom-monitor-v1'));
    r=await stub.fetch('https://rk-monitor.internal',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
   }else{
    if(typeof env.RM_AGENT_API_KEY!=='string'||env.RM_AGENT_API_KEY.length<32)bad();
    r=await fetcher(ORIGIN+'/v1/monitor',{method:'POST',headers:{Authorization:'Bearer '+env.RM_AGENT_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(body),redirect:'manual',signal:controller.signal});
   }
   const d=await r.json();if(!r.ok||!d.ok||!Array.isArray(d.data?.records))bad();
   const data={records:d.data.records.map(record=>projectSharedRecord(record,game,teamId)),nextBefore:d.data.nextBefore===0?null:d.data.nextBefore??null};
   if(data.records.length>params.limit||data.records.some((r,i)=>i>0&&r.projected.sequence!==data.records[i-1].projected.sequence-1)||data.nextBefore!==null&&data.nextBefore!==data.records.at(-1)?.projected.sequence||data.records.length&&data.nextBefore===null&&data.records.at(-1).projected.sequence!==1)bad();
   if(cache.size>=64)cache.delete(cache.keys().next().value);cache.set(key,{at:Date.now(),data});return data;
  })(),new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Object.assign(Error('SPY_SHARED_HISTORY_TIMEOUT'),{code:'SPY_SHARED_HISTORY_TIMEOUT',status:504}));},15000);})]);}finally{clearTimeout(timer);}
 }
 return async(game,teamId,params)=>{
  // Empty pages of an existing archive must never fall back to a different timeline.
  if(params.before!==undefined){const head=await page(game,teamId,{limit:1});if(!head.records.length)return null;}
  const d=await page(game,teamId,params);if(!d.records.length&&params.before===undefined)return null;return d;
 };
}
