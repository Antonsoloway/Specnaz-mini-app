import currentWorker from './entry-v1450.js';
export {SosiskaAnalysisJobs,SosiskaKingdomAnalysisJobs,SosiskaKingdomMonitor} from './entry-v1450.js';
export default {
  async fetch(request, env, ctx) {
    const response = await currentWorker.fetch(request, env, ctx);
    if (request.method === 'GET' && new URL(request.url).pathname === '/health') {
      const payload = await response.json();
      const headers = new Headers(response.headers);headers.delete('Content-Length');headers.delete('ETag');
      return Response.json({...payload, version:'1.46.0', battleBaseDelivery:'bounded-source+authorized-stale-v1', membershipChecks:'bounded-live-retry-v1', protectedReads:'request-scoped-auth+direct-team-binding-v1'}, {status:response.status,headers});
    }
    return response;
  }
};
