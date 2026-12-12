import currentWorker from './entry-v1470.js';
export {SosiskaAnalysisJobs,SosiskaKingdomAnalysisJobs,SosiskaKingdomMonitor} from './entry-v1470.js';
export default {async fetch(request,env,ctx){const r=await currentWorker.fetch(request,env,ctx);if(new URL(request.url).pathname==='/health'&&request.method==='GET'){const d=await r.json(),h=new Headers(r.headers);h.delete('content-length');return Response.json({...d,version:'1.48.0',publicSpyViewer:'shared-sosiska-read-only-v1'},{status:r.status,headers:h});}return r;}};
