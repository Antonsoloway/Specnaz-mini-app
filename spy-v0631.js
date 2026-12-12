/* Same Sosiska components, authenticated public reads, no tracking mutations. */
(() => {
 const root='https://royal-crm-miniapp-api.tropical-spoon.workers.dev/spy';
 const allowed=new Set(['list','search','team','history','profile','prepareExport','analysis','analysisStatus','analysisTimeline']);
 window.RoyalSpyTransport={async request(operation,params,{game,token,signal}){
  if(!allowed.has(operation))throw Error('Публичное отслеживание доступно только для просмотра.');
  const q=new URLSearchParams({view:'sosiska',operation,game});
  for(const [k,v]of Object.entries(params))if(v!==undefined)q.set(k,Array.isArray(v)?JSON.stringify(v):String(v));
  const r=await fetch(root+'?'+q,{headers:{Authorization:'Bearer '+token},cache:'no-store',signal});return {r,data:await r.json()};
 }};
 window.RoyalSpy={open:()=>window.RoyalSosiska.openPublic('rm')};
})();
