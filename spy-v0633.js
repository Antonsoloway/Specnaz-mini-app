/* Same Sosiska components, authenticated public reads, no tracking mutations. */
(() => {
 const root='https://royal-crm-miniapp-api.tropical-spoon.workers.dev/spy';
 const sources=new Map();let owner='';
 const allowed=new Set(['list','search','team','history','profile','prepareExport','analysis','analysisStatus','analysisTimeline']);
 window.RoyalSpyTransport={async request(operation,params,{game,token,signal}){
  if(!allowed.has(operation))throw Error('Публичное отслеживание доступно только для просмотра.');
  if(owner!==token){sources.clear();owner=token;}const key=game+':'+params.teamId,source=operation==='history'&&params.before!==undefined?sources.get(key):null;
  const q=new URLSearchParams({view:'sosiska',operation,game});
  for(const [k,v]of Object.entries(params))if(v!==undefined)q.set(k,Array.isArray(v)?JSON.stringify(v):String(v));
  if(source)q.set('archiveSource',source);
  const r=await fetch(root+'?'+q,{headers:{Authorization:'Bearer '+token},cache:'no-store',signal});const data=await r.json();if(operation==='history'&&data.ok){if(source&&source!==data.data.watch.archiveSource)throw Error('Источник истории обновился. Обновите весь период.');if(params.before===undefined)sources.set(key,data.data.watch.archiveSource);}return {r,data};
 }};
 window.RoyalSpy={open:()=>window.RoyalSosiska.openPublic('rm')};
})();
