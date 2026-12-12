/* Same Sosiska components, authenticated public reads, no tracking mutations. */
(() => {
 const root='https://royal-crm-miniapp-api.tropical-spoon.workers.dev/spy';
 const allowed=new Set(['list','search','team','history','profile','prepareExport','analysis','analysisStatus','analysisTimeline']);
 window.RoyalSpyTransport={async request(operation,params,{game,token,signal}){
  if(!allowed.has(operation))throw Error('Публичное отслеживание доступно только для просмотра.');
  const q=new URLSearchParams({view:'sosiska',operation,game});
  for(const [k,v]of Object.entries(params))if(v!==undefined)q.set(k,Array.isArray(v)?JSON.stringify(v):String(v));
  // Only the explicit partial-index response is retryable; every request
  // rechecks membership/publication. The outer viewer owns the deadline.
  for(let attempt=0;;attempt++){
   const r=await fetch(root+'?'+q,{headers:{Authorization:'Bearer '+token},cache:'no-store',signal}),data=await r.json();
   if(r.status!==503||data.error!=='SPY_HISTORY_PREPARING'||attempt>=15||signal?.aborted)return {r,data};
   await new Promise((resolve,reject)=>{
    const abort=()=>{clearTimeout(timer);reject(signal.reason||new DOMException('Aborted','AbortError'));};
    const timer=setTimeout(()=>{signal?.removeEventListener('abort',abort);resolve();},250);
    if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
   });
  }
 }};
 window.RoyalSpy={open:()=>window.RoyalSosiska.openPublic('rm')};
})();
