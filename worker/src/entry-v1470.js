import currentWorker from './entry-v1460.js';
import {getProtectedReadContext} from './index.js';
import {createAdminBattleBaseApi} from './battle-base-api-v1.js';
import {createPublicSpyApi} from './public-spy-api.js';
export {SosiskaAnalysisJobs,SosiskaKingdomAnalysisJobs,SosiskaKingdomMonitor} from './entry-v1460.js';
const member=async(request,env)=>{const c=await getProtectedReadContext(request,env);return {telegramId:c.session.tg};};
const battles=createAdminBattleBaseApi({authorizeAdmin:member}),spy=createPublicSpyApi();
export default {async fetch(request,env,ctx){
 const path=new URL(request.url).pathname;
 if(path==='/battle-base')return battles(request,env);
 if(path==='/spy'||path==='/admin-spy')return spy(request,env);
 if(path==='/verify-battle-session'){
  if(request.method!=='GET')return Response.json({ok:false,error:'METHOD_NOT_ALLOWED'},{status:405});
  try{await member(request,env);return Response.json({ok:true},{headers:{'Cache-Control':'no-store'}});}
  catch(e){return Response.json({ok:false,error:e.code||'ACCESS_DENIED'},{status:Number(e.status||502),headers:{'Cache-Control':'no-store'}});}
 }
 const r=await currentWorker.fetch(request,env,ctx);
 if(path==='/health'&&request.method==='GET'){const d=await r.json();const h=new Headers(r.headers);h.delete('content-length');return Response.json({...d,version:'1.47.0',battleBaseAccess:'verified-members',publicSpy:'isolated-read-only-public-watches-v1'},{status:r.status,headers:h});}
 return r;
}};
