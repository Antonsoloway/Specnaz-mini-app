import {createSosiskaApi} from './sosiska-api.js';
const profileApi=createSosiskaApi({authorizeAdmin:async()=>({telegramId:''})});
const fail=(code,status=400)=>{throw Object.assign(Error(code),{code,status});};
export async function handleSpyView(request,env,headers,call){
 const url=new URL(request.url),p=url.searchParams,game=p.get('game')||'rm',operation=p.get('operation')||'list',teamId=p.get('teamId');
 if(!['rm','rk'].includes(game))fail('SPY_GAME_INVALID');
 const read=body=>call({...body,game});
 const json=d=>Response.json({ok:true,data:d,capabilities:{ownerTeamMetrics:false}},{headers});
 if(operation==='search'){const d=await read({operation:'list'}),q=String(p.get('query')||'').trim().toLocaleLowerCase();return json({candidates:d.watches.filter(w=>w.teamName.toLocaleLowerCase().includes(q)).map(w=>({teamId:w.teamId,name:w.teamName,sources:['Публичное отслеживание']})),warnings:[]});}
 if(operation==='list')return json(await read({operation:'list'}));
 if(!['team','history','profile','prepareExport','analysis','analysisStatus','analysisTimeline'].includes(operation))fail('SPY_READ_ONLY',405);
 const teamIds=p.has('teamIds')?JSON.parse(p.get('teamIds')):null;
 if(teamIds&&(!Array.isArray(teamIds)||teamIds.length<2||teamIds.length>5||new Set(teamIds).size!==teamIds.length))fail('SPY_TEAM_INVALID');
 const ids=teamIds||(teamId?[teamId]:[]);if(!ids.length&&!(operation==='analysisStatus'&&/^[a-f0-9-]{36}$/.test(p.get('jobId')||'')))fail('SPY_TEAM_INVALID');
 for(const id of ids)await read({operation:'history',teamId:id,limit:1});
 if(operation==='team'){const h=await read({operation:'viewHistory',teamId,limit:1});if(!h.records.length)fail('SPY_SNAPSHOT_UNAVAILABLE',503);return json(h.records[0].snapshot.raw);}
 if(operation==='history')return json(await read({operation:'viewHistory',teamId,limit:Math.min(20,Number(p.get('limit')||20)),...(p.has('archiveSource')?{archiveSource:p.get('archiveSource')}:{ }),...(p.has('before')?{before:Number(p.get('before'))}:{})}));
 if(operation==='profile'){
  const userId=p.get('userId');await read({operation:'member',teamId,userId});
  const profileHeaders=new Headers(request.headers);profileHeaders.set('Content-Type','application/json');profileHeaders.delete('Content-Length');
  const r=await profileApi(new Request(request.url,{method:'POST',headers:profileHeaders,body:JSON.stringify({operation:'profile',game,userId})}),env);return new Response(r.body,{status:r.status,headers:{...headers,'Content-Type':'application/json; charset=utf-8'}});
 }
 if(operation==='prepareExport'){
  const from=p.get('from'),to=p.get('to');if(![from,to].every(x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(x)&&Number.isFinite(Date.parse(x)))||from>=to)fail('SPY_DATE_INVALID');
  if(p.get('download')!=='1'){const u=new URL(request.url);u.searchParams.set('download','1');return json({url:u.href,fileName:'spy-'+game+'-'+teamId+'-'+from.slice(0,10)+'-'+to.slice(0,10)+'.json',requiresOwnerSession:true,expiresAt:new Date(Date.now()+600000).toISOString()});}
  const first=await read({operation:'viewHistory',teamId,limit:20}),archiveSource=first.watch.archiveSource,publication=first.watch.publication;let before,started=false,done=false,comma=false;const enc=new TextEncoder();
  return new Response(new ReadableStream({async pull(c){try{
   if(!started){started=true;c.enqueue(enc.encode('{"game":'+JSON.stringify(game)+',"teamId":'+JSON.stringify(teamId)+',"records":['));return;}
   if(done){c.enqueue(enc.encode(']}'));c.close();return;}
   const page=await read({operation:'viewHistory',teamId,limit:20,publication,archiveSource,...(before?{before}:{})});
   for(const r of page.records){const at=r.snapshot.capturedAt;if(at>=from&&at<to){c.enqueue(enc.encode((comma?',':'')+JSON.stringify(r)));comma=true;}if(at<from)done=true;}
   before=page.nextBefore;done=done||!before;
  }catch(e){c.error(e);}}}),{headers:{...headers,'Content-Type':'application/json','Content-Disposition':'attachment; filename="spy-'+game+'-'+teamId+'.json"'}});
 }
 const binding=env.SOSISKA_ANALYSIS;if(!binding)fail('ANALYSIS_NOT_CONFIGURED',503);
 const stub=binding.get(binding.idFromName('spy-analysis-'+game+'-v2'));
 const payload={operation:{analysis:'start',analysisStatus:'status',analysisTimeline:'timeline'}[operation],...(teamIds?{teamIds}:{teamId}),...(p.has('jobId')?{jobId:p.get('jobId')}:{})};
 if(operation==='analysisTimeline'){payload.limit=10;if(p.has('before'))payload.before=Number(p.get('before'));}
 if(payload.jobId&&!/^[a-f0-9-]{36}$/.test(payload.jobId))fail('ANALYSIS_INVALID');
 const r=await stub.fetch('https://spy-analysis.internal',{method:'POST',headers:{'Content-Type':'application/json','X-Sosiska-Public-Game':game},body:JSON.stringify(payload)}),d=await r.json();
 // A saved report can mention several teams. All must still be published.
 for(const t of d.data?.teams||[])await read({operation:'history',teamId:t.teamId,limit:1});
 return new Response(JSON.stringify(d),{status:r.status,headers});
}
