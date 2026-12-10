import {loadAdminSnapshotForRead} from './entry-v1380.js';
import {getProtectedReadContext} from './index.js';
import {directoryTeamKey} from './team-directory-metrics.js';

// Select one canonical CRM binding without building public/admin directories,
// achievement projections or history just to authorize a game-server read.
export async function authorizeTeamRead(request, env, {name, game, admin}) {
  const {source, session, info} = await getProtectedReadContext(request, env);
  if (admin && !info.isAdmin) throw Object.assign(Error('ADMIN_REQUIRED'), {status:403, code:'ADMIN_REQUIRED'});
  const teams = admin ? (await loadAdminSnapshotForRead(env)).adminData?.teams : source.teams;
  const matches = (teams || []).filter(t => t.name === name && t.game === game);
  let record = matches.length === 1 ? matches[0] : null;
  if (record && !admin) {
    const key = directoryTeamKey(name, game);
    const displayed = String(record.status || '').trim().toLocaleLowerCase('ru-RU') !== 'неактивен' &&
      (source.participants || []).some(p => String(p.chatState || '').trim() === 'В чате' &&
        (p.memberships || []).some(m => directoryTeamKey(m.team, m.game) === key));
    if (!displayed) record = null;
  }
  return {record, principal: info.isAdmin ? {telegramId:String(session.tg)} : null};
}
