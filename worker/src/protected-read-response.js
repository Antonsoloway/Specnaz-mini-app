import {getProtectedReadContext, protectedReadErrorResponse} from './index.js';
import {applyDirectoryMetrics} from './team-directory-metrics.js';

// Compatibility for internal avatar/team-photo/admin-badge allowlist readers.
// Never invoke the public snapshot enrichment/crypto/history pipeline for them.
export async function internalReadSnapshotResponse(request, env) {
  try {
    const {source} = await getProtectedReadContext(request, env);
    const participants = (source.participants || []).filter(p => String(p?.chatState || '').trim() === 'В чате')
      .map(p => ({telegramId:String(p.telegramId || ''),chatState:'В чате',avatarFileId:String(p.avatarFileId || ''),memberships:p.memberships || []}));
    const teams = (source.teams || []).map(t => ({name:String(t.name || ''),game:String(t.game || ''),games:t.games || [],status:String(t.status || ''),photoUrl:String(t.photoUrl || '')}));
    const visible = applyDirectoryMetrics({participants, teams}, new Map());
    return Response.json({ok:true,snapshot:{participants:participants.map(({memberships,...p}) => p),teams:visible.teams}}, {
      headers:{'Access-Control-Allow-Origin':String(env.FRONTEND_ORIGIN || 'https://antonsoloway.github.io'),'Vary':'Origin','Cache-Control':'private, no-store'}
    });
  } catch (error) { return protectedReadErrorResponse(request, env, error); }
}
