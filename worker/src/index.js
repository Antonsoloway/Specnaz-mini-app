import { loadPrivateSnapshotCached } from './private-snapshot-cache.js';

const SESSION_TTL_SEC = 6 * 60 * 60;
const TELEGRAM_ROLE_TIMEOUT_MS = 2500;
const INIT_DATA_MAX_AGE_SEC = 5 * 60;
const ALLOWED_CHAT_STATE = 'В чате';
const WORKER_VERSION = '1.6.0';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    try {
      if (url.pathname === '/health' && request.method === 'GET') {
        return json({ ok: true, service: 'royal-crm-miniapp-api', version: WORKER_VERSION }, 200, cors);
      }

      if (url.pathname === '/auth' && request.method === 'POST') {
        enforceOrigin(request, env);
        return await handleAuth(request, env, cors);
      }

      if (url.pathname === '/snapshot' && request.method === 'GET') {
        enforceOrigin(request, env);
        return await handleSnapshot(request, env, cors);
      }

      if (url.pathname === '/avatar' && request.method === 'GET') {
        enforceOrigin(request, env);
        return await handleAvatar(request, env, cors, url);
      }

      return json({ ok: false, error: 'NOT_FOUND' }, 404, cors);
    } catch (error) {
      console.error(error);
      const status = Number(error?.status || 500);
      return json({
        ok: false,
        error: error?.code || 'SERVER_ERROR',
        message: error?.publicMessage || 'Временная ошибка сервера.'
      }, status, cors);
    }
  }
};

async function handleAuth(request, env, cors) {
  requireSecret(env.BOT_TOKEN, 'BOT_TOKEN');
  requireSecret(env.SESSION_SECRET, 'SESSION_SECRET');
  requireSecret(env.GITHUB_TOKEN, 'GITHUB_TOKEN');
  requireSecret(env.DATA_REPO, 'DATA_REPO');

  let body;
  try {
    body = await request.json();
  } catch {
    throw appError(400, 'BAD_JSON', 'Неверный формат запроса.');
  }

  const initData = String(body?.initData || '');
  if (!initData) throw appError(401, 'INIT_DATA_MISSING', 'Откройте приложение из Telegram.');

  const validated = await validateTelegramInitData(initData, env.BOT_TOKEN);
  const snapshot = await loadSnapshot(env);
  const telegramId = String(validated.user.id);
  const profile = (snapshot.participants || []).find(p => String(p.telegramId || '') === telegramId);

  if (!profile || String(profile.chatState || '').trim() !== ALLOWED_CHAT_STATE) {
    return json({
      ok: true,
      access: false,
      reason: profile ? 'NOT_IN_CHAT' : 'NOT_IN_CRM',
      message: 'Извините, вы не состоите в спецназе.'
    }, 200, cors);
  }

  const adminInfo = await getTelegramAdminInfo(telegramId, env);
  const denied = membershipDenial(adminInfo, cors);
  if (denied) return denied;
  const role = resolveRole(adminInfo.isAdmin, profile.memberships || []);
  const session = await issueSession({
    tg: telegramId,
    role: role.code,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC
  }, env.SESSION_SECRET);
  const participantKey = await participantIdentityKey(telegramId, env.SESSION_SECRET);

  return json({
    ok: true,
    access: true,
    version: WORKER_VERSION,
    session,
    expiresIn: SESSION_TTL_SEC,
    snapshot: {
      dataHash: snapshot.dataHash || '',
      generatedAt: snapshot.generatedAt || '',
      stats: snapshot.stats || {}
    },
    user: {
      participantKey,
      telegramFirstName: validated.user.first_name || '',
      telegramLastName: validated.user.last_name || '',
      telegramUsername: validated.user.username || '',
      crmName: profile.name || '',
      crmTelegramName: profile.telegramName || '',
      crmUsername: profile.username || '',
      chatState: profile.chatState || ''
    },
    role: {
      code: role.code,
      title: role.title,
      isChatAdmin: adminInfo.isAdmin,
      telegramStatus: adminInfo.status,
      adminCheck: adminInfo.check
    },
    memberships: profile.memberships || [],
    permissions: permissions(role.code)
  }, 200, cors);
}

async function handleSnapshot(request, env, cors) {
  requireSecret(env.SESSION_SECRET, 'SESSION_SECRET');
  const token = bearerToken(request);
  if (!token) throw appError(401, 'SESSION_MISSING', 'Требуется авторизация.');

  const session = await verifySession(token, env.SESSION_SECRET);
  const snapshot = await loadSnapshot(env);
  const profile = (snapshot.participants || []).find(p => String(p.telegramId || '') === String(session.tg));

  if (!profile || String(profile.chatState || '').trim() !== ALLOWED_CHAT_STATE) {
    throw appError(403, 'ACCESS_REVOKED', 'Доступ к приложению больше не активен.');
  }

  const safeSnapshot = await sanitizeSnapshot(snapshot, env);
  const headers = new Headers(cors);
  headers.set('Cache-Control', 'private, max-age=60');
  if (snapshot.dataHash) headers.set('ETag', `"${snapshot.dataHash}"`);

  return new Response(JSON.stringify({ ok: true, snapshot: safeSnapshot }), {
    status: 200,
    headers: withJson(headers)
  });
}

async function handleAvatar(request, env, cors, url) {
  requireSecret(env.BOT_TOKEN, 'BOT_TOKEN');
  requireSecret(env.SESSION_SECRET, 'SESSION_SECRET');
  const token = bearerToken(request);
  if (!token) throw appError(401, 'SESSION_MISSING', 'Требуется авторизация.');

  const session = await verifySession(token, env.SESSION_SECRET);
  const snapshot = await loadSnapshot(env);
  const viewer = (snapshot.participants || []).find(p => String(p.telegramId || '') === String(session.tg));
  if (!viewer || String(viewer.chatState || '').trim() !== ALLOWED_CHAT_STATE) {
    throw appError(403, 'ACCESS_REVOKED', 'Доступ к приложению больше не активен.');
  }

  const fileId = String(url.searchParams.get('fileId') || '').trim();
  if (!fileId) throw appError(400, 'AVATAR_FILE_MISSING', 'Аватар не найден.');

  const allowed = (snapshot.participants || []).some(p =>
    String(p.chatState || '').trim() === ALLOWED_CHAT_STATE &&
    String(p.avatarFileId || '') === fileId
  );
  if (!allowed) throw appError(404, 'AVATAR_NOT_FOUND', 'Аватар не найден.');

  const getFileUrl = new URL(`https://api.telegram.org/bot${env.BOT_TOKEN}/getFile`);
  getFileUrl.searchParams.set('file_id', fileId);
  const getFileResponse = await fetch(getFileUrl.toString(), { cache: 'no-store' });
  const fileInfo = await getFileResponse.json().catch(() => ({}));
  const filePath = String(fileInfo?.result?.file_path || '');
  if (!getFileResponse.ok || !fileInfo?.ok || !filePath) {
    throw appError(404, 'AVATAR_FILE_UNAVAILABLE', 'Аватар временно недоступен.');
  }

  const fileResponse = await fetch(`https://api.telegram.org/file/bot${env.BOT_TOKEN}/${filePath}`);
  if (!fileResponse.ok || !fileResponse.body) {
    throw appError(502, 'AVATAR_FETCH_FAILED', 'Аватар временно недоступен.');
  }

  const headers = new Headers(cors);
  headers.set('Content-Type', fileResponse.headers.get('Content-Type') || 'image/jpeg');
  headers.set('Cache-Control', 'private, max-age=86400');
  headers.set('X-Content-Type-Options', 'nosniff');
  return new Response(fileResponse.body, { status: 200, headers });
}

async function validateTelegramInitData(initData, botToken) {
  const params = new URLSearchParams(initData);
  const receivedHash = String(params.get('hash') || '').toLowerCase();
  if (!receivedHash) throw appError(401, 'HASH_MISSING', 'Не удалось подтвердить Telegram-пользователя.');

  const pairs = [];
  for (const [key, value] of params.entries()) {
    if (key !== 'hash') pairs.push([key, value]);
  }
  pairs.sort((a, b) => a[0].localeCompare(b[0]));
  const dataCheckString = pairs.map(([key, value]) => `${key}=${value}`).join('\n');

  const webAppKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode('WebAppData'),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const secretKey = await crypto.subtle.sign('HMAC', webAppKey, new TextEncoder().encode(botToken));
  const secretCryptoKey = await crypto.subtle.importKey(
    'raw',
    secretKey,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const calculated = await crypto.subtle.sign('HMAC', secretCryptoKey, new TextEncoder().encode(dataCheckString));
  const calculatedHash = bytesToHex(new Uint8Array(calculated));

  if (!constantTimeEqual(calculatedHash, receivedHash)) {
    throw appError(401, 'INVALID_HASH', 'Не удалось подтвердить Telegram-пользователя.');
  }

  const authDate = Number(params.get('auth_date') || 0);
  const now = Math.floor(Date.now() / 1000);
  if (!authDate || authDate > now + 60) throw appError(401, 'AUTH_DATE_INVALID', 'Данные Telegram недействительны.');
  if (now - authDate > INIT_DATA_MAX_AGE_SEC) throw appError(401, 'INIT_DATA_EXPIRED', 'Откройте приложение заново из Telegram.');

  let user;
  try {
    user = JSON.parse(params.get('user') || 'null');
  } catch {
    throw appError(401, 'USER_JSON_INVALID', 'Не удалось прочитать Telegram-пользователя.');
  }
  if (!user?.id) throw appError(401, 'USER_MISSING', 'Telegram не передал пользователя.');

  return { user, authDate };
}

const pendingMembershipReads = new Map();
async function getTelegramAdminInfo(telegramId, env) {
  const key = JSON.stringify([env.BOT_TOKEN, env.TELEGRAM_CHAT_ID, String(telegramId)]);
  if (pendingMembershipReads.has(key)) return pendingMembershipReads.get(key);
  const task = fetchTelegramAdminInfo(telegramId, env);
  pendingMembershipReads.set(key, task);
  try { return await task; }
  finally { if (pendingMembershipReads.get(key) === task) pendingMembershipReads.delete(key); }
}

async function fetchTelegramAdminInfo(telegramId, env) {
  const chatId = String(env.TELEGRAM_CHAT_ID || '').trim();
  if (!chatId) return { isAdmin:false, status:'', check:'CHAT_ID_MISSING', retryable:false };
  let info;
  for (let attempt=0; attempt<2; attempt++) {
    info = await probeTelegramMembership(telegramId, chatId, env);
    if (info.check === 'OK' || !info.retryable) return info;
    if (attempt === 0) await new Promise(resolve => setTimeout(resolve, info.retryDelayMs || 150));
  }
  return info;
}

async function probeTelegramMembership(telegramId, chatId, env) {
  const controller = new AbortController();
  let timer;
  const failed = (check, retryable=true, extra={}) => ({ isAdmin:false, status:'', check, retryable, ...extra });
  const deadline = new Promise(resolve => {
    timer = setTimeout(() => {
      controller.abort();
      resolve(failed('BOT_API_TIMEOUT'));
    }, TELEGRAM_ROLE_TIMEOUT_MS);
  });
  const probe = (async () => {
    const url = new URL(`https://api.telegram.org/bot${env.BOT_TOKEN}/getChatMember`);
    url.searchParams.set('chat_id', chatId);
    url.searchParams.set('user_id', telegramId);
    const response = await fetch(url.toString(), { signal:controller.signal });
    const body = await response.json().catch(() => ({}));
    if (!response.ok || !body.ok || !body.result) {
      const retryAfter = Number(body.parameters?.retry_after || 0);
      const rateLimited = response.status === 429 || body.error_code === 429;
      const malformed = response.ok && (!Object.prototype.hasOwnProperty.call(body, 'ok') || (body.ok && !body.result));
      const retryable = malformed || response.status >= 500 || body.error_code >= 500 || (rateLimited && retryAfter <= 1);
      return failed('BOT_API_ERROR', retryable, rateLimited ? { retryDelayMs:Math.max(150, retryAfter*1000) } : {});
    }
    const status = String(body.result.status || '');
    if (!['member','administrator','creator','restricted','left','kicked'].includes(status)) return failed('BOT_API_INVALID');
    return {
      isMember:['member','administrator','creator'].includes(status) || (status === 'restricted' && body.result.is_member === true),
      isAdmin:status === 'creator' || status === 'administrator', status, check:'OK'
    };
  })().catch(() => failed(controller.signal.aborted ? 'BOT_API_TIMEOUT' : 'BOT_API_EXCEPTION'));
  try { return await Promise.race([probe, deadline]); }
  finally { clearTimeout(timer); }
}

function membershipDenial(info, cors) {
  if (info.check !== 'OK') {
    return json({ok:false, error:'MEMBERSHIP_UNAVAILABLE', retryable:info.retryable === true, message:'Не удалось проверить участие в ЧП. Повторите вход.'}, 503, cors);
  }
  if (!info.isMember) {
    return json({ok:false, error:'NOT_IN_CHAT', message:'Приложение доступно только участникам Чата Победителей.'}, 403, cors);
  }
  return null;
}

const checkedReadRequests = new WeakMap();
function checkedRequest(request, env) {
  const value = checkedReadRequests.get(request);
  return value?.env === env && value.token === bearerToken(request) && value.secret === env.SESSION_SECRET &&
    value.bot === env.BOT_TOKEN && value.chat === env.TELEGRAM_CHAT_ID ? value : null;
}

export async function checkActiveSession(request, env) {
  checkedReadRequests.delete(request);
  const token = bearerToken(request);
  if (!token || request.method === 'OPTIONS') return null;
  const cors = corsHeaders(request, env);
  let session;
  try {
    session = await verifySession(token, env.SESSION_SECRET);
  } catch (error) {
    return json({ok:false,error:error.code || 'SESSION_INVALID'},401,cors);
  }
  const info = await getTelegramAdminInfo(session.tg, env);
  const denied = membershipDenial(info, cors);
  if (denied) return denied;
  const path = new URL(request.url).pathname;
  if (!info.isAdmin && session.role === 'admin') {
    return json({ok:false,error:'ROLE_CHANGED'},403,cors);
  }
  if (!info.isAdmin && (path.startsWith('/admin-') || path === '/verify-admin-session')) {
    return json({ok:false,error:'ADMIN_REQUIRED'},403,cors);
  }
  checkedReadRequests.set(request, {env, token, secret:env.SESSION_SECRET, bot:env.BOT_TOKEN, chat:env.TELEGRAM_CHAT_ID, session, info});
  return null;
}

// Reuse only a check made on this exact request. No cross-request access cache.
export async function getProtectedReadContext(request, env) {
  enforceOrigin(request, env);
  if (!bearerToken(request)) throw appError(401, 'SESSION_MISSING', 'Требуется авторизация.');
  const denied = checkedRequest(request, env) ? null : await checkActiveSession(request, env);
  if (denied) {
    const payload = await denied.json();
    throw appError(denied.status, payload.error, payload.message || 'Доступ не подтверждён.');
  }
  const checked = checkedRequest(request, env);
  const source = await loadSnapshot(env);
  const profile = (source.participants || []).find(p => String(p?.telegramId || '') === String(checked.session.tg));
  if (!profile || String(profile.chatState || '').trim() !== ALLOWED_CHAT_STATE) {
    throw appError(403, 'ACCESS_REVOKED', 'Доступ к приложению больше не активен.');
  }
  return {source, session:checked.session, info:checked.info};
}

// Media needs an access verdict, not a signed/serialized directory of everyone.
export async function authorizeProtectedRead(request, env) {
  const cors = corsHeaders(request, env);
  try {
    await getProtectedReadContext(request, env);
    return json({ok:true}, 200, {...cors, 'Cache-Control':'private, no-store'});
  } catch (error) {
    return protectedReadErrorResponse(request, env, error);
  }
}

export function protectedReadErrorResponse(request, env, error) {
  return json({ok:false,error:error.code || 'READ_AUTH_FAILED',message:error.publicMessage || 'Доступ не подтверждён.'}, Number(error.status || 502), {...corsHeaders(request, env), 'Cache-Control':'private, no-store'});
}

function resolveRole(isAdmin, memberships) {
  if (isAdmin) return { code: 'admin', title: 'Админ' };
  const roles = (memberships || []).map(m => String(m.role || '').trim());
  if (roles.includes('Лидер')) return { code: 'leader', title: 'Лидер' };
  if (roles.includes('Помощник')) return { code: 'assistant', title: 'Помощник' };
  if (roles.includes('Игрок')) return { code: 'player', title: 'Игрок' };
  return { code: 'participant', title: 'Участник' };
}

function permissions(roleCode) {
  return {
    canUseApp: true,
    canReadDirectory: true,
    canManageAll: roleCode === 'admin',
    canManageOwnTeam: ['admin', 'leader', 'assistant'].includes(roleCode),
    canCreateHelpRequest: ['admin', 'leader', 'assistant'].includes(roleCode)
  };
}

async function loadSnapshot(env) {
  try {
    return await loadPrivateSnapshotCached(env);
  } catch {
    throw appError(502, 'SNAPSHOT_FETCH_FAILED', 'Не удалось загрузить актуальные данные CRM.');
  }
}

async function sanitizeSnapshot(snapshot, env) {
  const sourceParticipants = (snapshot.participants || [])
    .filter(p => String(p.chatState || '').trim() === ALLOWED_CHAT_STATE);

  const safeParticipants = await Promise.all(sourceParticipants.map(async p => ({
    participantKey: await participantIdentityKey(p.telegramId, env.SESSION_SECRET),
    name: p.name || '',
    telegramName: p.telegramName || '',
    username: p.username || '',
    avatarFileId: p.avatarFileId || '',
    chatState: p.chatState || '',
    memberships: p.memberships || [],
    specnazTrips: Number(p.specnazTrips || 0),
    specnazRank: p.specnazRank || 'Новичок'
  })));

  const specnazHistory = await sanitizeSpecnazHistory(snapshot.specnazHistory, sourceParticipants, env.SESSION_SECRET);

  return {
    schemaVersion: snapshot.schemaVersion || '',
    generatedAt: snapshot.generatedAt || '',
    dataHash: snapshot.dataHash || '',
    stats: snapshot.stats || {},
    participants: safeParticipants,
    teams: (snapshot.teams || []).map(t => ({
      key: t.key || '',
      name: t.name || '',
      game: t.game || '',
      games: t.games || [],
      photoUrl: t.photoUrl || '',
      memberCount: Number(t.memberCount || 0),
      leaderCount: Number(t.leaderCount || 0),
      assistantCount: Number(t.assistantCount || 0),
      playerCount: Number(t.playerCount || 0)
    })),
    specnazHistory,
    specnazHistoryVersion: snapshot.specnazHistoryVersion || specnazHistory.version || ''
  };
}

async function sanitizeSpecnazHistory(history, participants, secret) {
  const sections = Array.isArray(history?.sections) ? history.sections : [];
  const safeSections = [];

  for (const section of sections) {
    const rows = [];
    for (const row of (Array.isArray(section?.rows) ? section.rows : [])) {
      const owner = resolveHistoryParticipant(row, participants);
      const participantKey = owner ? await participantIdentityKey(owner.telegramId, secret) : '';
      const safe = {
        participantKey,
        date: String(row?.date || ''),
        name: String(row?.name || ''),
        team: String(row?.team || ''),
        before: String(row?.before || ''),
        after: String(row?.after || ''),
        added: String(row?.added || ''),
        rank: String(row?.rank || ''),
        message: String(row?.message || '')
      };
      const rich = sanitizeHistoryRich(row?.messageRich);
      if (rich.length) safe.messageRich = rich;
      rows.push(safe);
    }
    safeSections.push({ title: String(section?.title || ''), rows });
  }

  return {
    version: String(history?.version || ''),
    updatedAt: String(history?.updatedAt || ''),
    sections: safeSections
  };
}

function resolveHistoryParticipant(row, participants) {
  const rawId = String(row?.telegramId || '').trim();
  if (rawId) {
    const exact = participants.filter(p => String(p?.telegramId || '').trim() === rawId);
    return exact.length === 1 ? exact[0] : null;
  }

  const rawName = String(row?.name || '');
  const usernames = [...rawName.matchAll(/@\s*([A-Za-z0-9_]{3,})/g)]
    .map(m => normalizeIdentityUsername(m[1]))
    .filter(Boolean);
  if (usernames.length) {
    const wanted = new Set(usernames);
    const matches = participants.filter(p => wanted.has(normalizeIdentityUsername(p?.username)));
    if (matches.length === 1) return matches[0];
    if (matches.length > 1) return null;
  }

  const tokens = rawName.split(',').map(normalizeIdentityText).filter(Boolean);
  if (!tokens.length) return null;
  let candidates = participants.filter(p => participantIdentityNames(p).some(name => tokens.includes(name)));
  if (candidates.length === 1) return candidates[0];

  if (candidates.length > 1) {
    const teamText = normalizeIdentityText(row?.team || '');
    if (teamText) {
      const narrowed = candidates.filter(p => (p?.memberships || []).some(m => {
        const team = normalizeIdentityText(m?.team || '');
        return team && teamText.includes(team);
      }));
      if (narrowed.length === 1) return narrowed[0];
    }
  }

  return null;
}

function participantIdentityNames(p) {
  return [...new Set([
    p?.name,
    p?.telegramName
  ].map(normalizeIdentityText).filter(Boolean))];
}

function normalizeIdentityUsername(value) {
  return String(value || '').trim().replace(/^@+\s*/, '').toLocaleLowerCase('ru-RU');
}

function normalizeIdentityText(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru-RU');
}

function sanitizeHistoryRich(value) {
  if (!Array.isArray(value)) return [];
  return value.map(segment => {
    const text = String(segment?.text || '');
    const url = safeHistoryUrl(segment?.url);
    return url ? { text, url } : { text };
  }).filter(segment => segment.text);
}

function safeHistoryUrl(value) {
  const url = String(value || '').trim();
  return /^(https?:\/\/|tg:\/\/)/i.test(url) ? url : '';
}

async function participantIdentityKey(telegramId, secret) {
  const id = String(telegramId || '').trim();
  if (!id) return '';
  const digest = await hmacSha256(secret, `participant:${id}`);
  return `p_${base64UrlEncode(digest).slice(0, 24)}`;
}

async function issueSession(payload, secret) {
  const encodedPayload = base64UrlEncode(new TextEncoder().encode(JSON.stringify(payload)));
  const signature = await hmacSha256(secret, encodedPayload);
  return `${encodedPayload}.${base64UrlEncode(signature)}`;
}

async function verifySession(token, secret) {
  const parts = String(token || '').split('.');
  if (parts.length !== 2) throw appError(401, 'SESSION_INVALID', 'Сессия недействительна.');
  const [payloadPart, sigPart] = parts;
  const expected = base64UrlEncode(await hmacSha256(secret, payloadPart));
  if (!constantTimeEqual(expected, sigPart)) throw appError(401, 'SESSION_INVALID', 'Сессия недействительна.');

  let payload;
  try {
    payload = JSON.parse(new TextDecoder().decode(base64UrlDecode(payloadPart)));
  } catch {
    throw appError(401, 'SESSION_INVALID', 'Сессия недействительна.');
  }
  const now = Math.floor(Date.now() / 1000);
  if (!payload?.tg || !payload?.exp || payload.exp < now) throw appError(401, 'SESSION_EXPIRED', 'Откройте приложение заново.');
  return payload;
}

async function hmacSha256(secret, value) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(String(secret)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const result = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(String(value)));
  return new Uint8Array(result);
}

function bearerToken(request) {
  const header = String(request.headers.get('Authorization') || '');
  return header.startsWith('Bearer ') ? header.slice(7).trim() : '';
}

function enforceOrigin(request, env) {
  const allowed = String(env.FRONTEND_ORIGIN || '').replace(/\/$/, '');
  if (!allowed) return;
  const origin = String(request.headers.get('Origin') || '').replace(/\/$/, '');
  if (origin && origin !== allowed) throw appError(403, 'ORIGIN_DENIED', 'Запрос с этого сайта запрещён.');
}

function corsHeaders(request, env) {
  const allowed = String(env.FRONTEND_ORIGIN || '*').replace(/\/$/, '');
  const origin = String(request.headers.get('Origin') || '').replace(/\/$/, '');
  const allowOrigin = allowed === '*' ? '*' : (origin === allowed ? origin : allowed);
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: withJson(new Headers(headers)) });
}

function withJson(headers) {
  headers.set('Content-Type', 'application/json; charset=utf-8');
  headers.set('X-Content-Type-Options', 'nosniff');
  return headers;
}

function requireSecret(value, name) {
  if (!String(value || '').trim()) throw appError(500, `${name}_MISSING`);
}

function appError(status, code, publicMessage = '') {
  const error = new Error(code);
  error.status = status;
  error.code = code;
  error.publicMessage = publicMessage;
  return error;
}

function bytesToHex(bytes) {
  return [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
}

function constantTimeEqual(a, b) {
  a = String(a || '');
  b = String(b || '');
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function base64UrlEncode(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlDecode(value) {
  let text = String(value || '').replace(/-/g, '+').replace(/_/g, '/');
  while (text.length % 4) text += '=';
  const binary = atob(text);
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}

function decodeBase64Utf8(value) {
  const binary = atob(value);
  const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
