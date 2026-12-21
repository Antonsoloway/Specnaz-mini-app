import {handleSpyView} from './public-spy-view-api.js';
import {getProtectedReadContext} from './index.js';
const authorizePublicAdmin=async(request,env)=>{const c=await getProtectedReadContext(request,env);if(!c.info.isAdmin)throw Object.assign(Error('ADMIN_REQUIRED'),{code:'ADMIN_REQUIRED',status:403});return c;};
const json=(d,status,headers)=>Response.json(d,{status,headers});
export function createPublicSpyApi({member=getProtectedReadContext,admin=authorizePublicAdmin}={}){
 return async function(request,env){
  const headers={'Access-Control-Allow-Origin':String(env.FRONTEND_ORIGIN||'https://antonsoloway.github.io'),'Access-Control-Allow-Headers':'Authorization,Content-Type','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Vary':'Origin','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
  if(request.headers.has('Origin')&&request.headers.get('Origin')!==headers['Access-Control-Allow-Origin'])return json({ok:false,error:'ORIGIN_DENIED'},403,headers);
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  const url=new URL(request.url),management=url.pathname==='/admin-spy';
  if(request.method!==(management?'POST':'GET'))return json({ok:false,error:'METHOD_NOT_ALLOWED'},405,headers);
  try{
   await (management?admin:member)(request,env);
   let b;
   if(management){if(Number(request.headers.get('Content-Length')||0)>8192)throw Object.assign(Error('BODY_TOO_LARGE'),{status:413});const raw=await request.text();if(raw.length>8192)throw Object.assign(Error('BODY_TOO_LARGE'),{status:413});try{b=JSON.parse(raw);}catch{throw Object.assign(Error('SPY_INVALID_JSON'),{status:400});}if(!b||!['list','watch','unwatch'].includes(b.operation)||Object.keys(b).some(k=>!['operation','game','teamId','teamName','intervalMinutes','durationHours'].includes(k)))throw Object.assign(Error('SPY_OPERATION_INVALID'),{status:400});}
   else b={operation:url.searchParams.has('teamId')?'history':'list',game:url.searchParams.get('game')||undefined,teamId:url.searchParams.get('teamId')||undefined,...(url.searchParams.has('before')?{before:Number(url.searchParams.get('before'))}:{}),limit:20};
   if(!env.SOSISKA_RK_MONITOR)throw Object.assign(Error('SPY_STORE_UNAVAILABLE'),{status:503});
   const stub=env.SOSISKA_RK_MONITOR.get(env.SOSISKA_RK_MONITOR.idFromName('spy-public-v1'));
   const call=async body=>{const r=await stub.fetch('https://spy.internal',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,publicSpy:true})});const d=await r.json();if(!r.ok||!d.ok)throw Object.assign(Error(d.error||'SPY_UNAVAILABLE'),{code:d.error,status:r.status});return d.data;};
   if(!management&&url.searchParams.get('view')==='sosiska')return await handleSpyView(request,env,headers,call);
   const data=await call(b);
   if(!management&&url.searchParams.get('download')==='1'){
    if(b.operation!=='history')return json({ok:false,error:'SPY_TEAM_INVALID'},400,headers);
    const publication=data.watch.publication;let current=data,first=true,started=false,done=false;const enc=new TextEncoder();
    const stream=new ReadableStream({async pull(c){try{
     if(!started){started=true;c.enqueue(enc.encode(JSON.stringify({game:b.game,teamId:b.teamId,teamName:data.watch.teamName}).slice(0,-1)+',"records":['));return;}
     if(done){c.enqueue(enc.encode(']}'));c.close();return;}
     // Recheck publication on every page, including the first page after headers.
     current=await call({...b,publication,...(current===data?{}:{before:current.nextBefore})});
     for(const record of current.records){c.enqueue(enc.encode((first?'':',')+JSON.stringify(record)));first=false;}
     done=!current.nextBefore;if(done){c.enqueue(enc.encode(']}'));c.close();}
    }catch(e){c.error(e);}}});
    return new Response(stream,{headers:{...headers,'Content-Type':'application/json; charset=utf-8','Content-Disposition':'attachment; filename="spy-'+b.game+'-'+b.teamId+'.json"'}});
   }
   return json({ok:true,data},200,headers);
  }catch(e){return json({ok:false,error:e.code||e.message||'SPY_UNAVAILABLE',message:'Не удалось получить публичные отслеживания.'},Number(e.status||502),headers);}
 };
}
