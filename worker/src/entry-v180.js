import {getProtectedReadContext, protectedReadErrorResponse} from './index.js';
import currentWorker from './entry-v170.js';

const WRAPPER_VERSION = '1.8.0';
const ALLOWED_CHAT_STATE = 'В чате';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === '/health' && request.method === 'GET') {
      const base = await currentWorker.fetch(request, env, ctx);
      const headers = new Headers(base.headers);
      headers.set('Content-Type', 'application/json; charset=utf-8');
      return new Response(JSON.stringify({
        ok: true,
        service: 'royal-crm-miniapp-api',
        version: WRAPPER_VERSION,
        participantIdentity: 'telegramId-only',
        participantAdmin: 'telegram-getChatMember'
      }), { status: 200, headers });
    }

    if (url.pathname === '/participant-role' && request.method === 'GET') {
      return handleParticipantRole(request, env, ctx, url);
    }

    return currentWorker.fetch(request, env, ctx);
  }
};

async function handleParticipantRole(request, env, ctx, url) {
  let context;
  try { context = await getProtectedReadContext(request, env); }
  catch (error) { return protectedReadErrorResponse(request, env, error); }
  const auth = new Response(null, {headers:{'Access-Control-Allow-Origin':String(env.FRONTEND_ORIGIN || 'https://antonsoloway.github.io'),'Vary':'Origin'}});

  const telegramId = cleanTelegramId(url.searchParams.get('telegramId'));
  if (!telegramId) {
    return jsonFrom(auth, { ok: false, error: 'TELEGRAM_ID_MISSING' }, 400);
  }

  const participants = context.source.participants || [];
  const participant = participants.find(p =>
    cleanTelegramId(p?.telegramId) === telegramId &&
    String(p?.chatState || '').trim() === ALLOWED_CHAT_STATE
  );

  if (!participant) {
    return jsonFrom(auth, { ok: false, error: 'PARTICIPANT_NOT_FOUND' }, 404);
  }

  if (telegramId === String(context.session.tg)) return jsonFrom(auth, {
    ok:true, telegramId, isChatAdmin:context.info.isAdmin,
    telegramStatus:context.info.status, check:'OK'
  }, 200);

  const chatId = String(env.TELEGRAM_CHAT_ID || '').trim();
  const botToken = String(env.BOT_TOKEN || '').trim();
  if (!chatId || !botToken) {
    return jsonFrom(auth, {
      ok: true,
      telegramId,
      isChatAdmin: false,
      telegramStatus: '',
      check: 'CONFIG_MISSING'
    }, 200);
  }

  try {
    const tgUrl = new URL(`https://api.telegram.org/bot${botToken}/getChatMember`);
    tgUrl.searchParams.set('chat_id', chatId);
    tgUrl.searchParams.set('user_id', telegramId);

    const response = await fetch(tgUrl.toString(), { cache: 'no-store', signal:AbortSignal.timeout(2500) });
    const body = await response.json().catch(() => ({}));
    if (!response.ok || !body?.ok || !body?.result) {
      return jsonFrom(auth, {
        ok: true,
        telegramId,
        isChatAdmin: false,
        telegramStatus: '',
        check: 'BOT_API_ERROR'
      }, 200);
    }

    const status = String(body.result.status || '');
    return jsonFrom(auth, {
      ok: true,
      telegramId,
      isChatAdmin: status === 'creator' || status === 'administrator',
      telegramStatus: status,
      check: 'OK'
    }, 200);
  } catch (error) {
    console.warn('participant-role failed', error?.message || 'unknown');
    return jsonFrom(auth, {
      ok: true,
      telegramId,
      isChatAdmin: false,
      telegramStatus: '',
      check: 'BOT_API_EXCEPTION'
    }, 200);
  }
}


function cleanTelegramId(value) {
  const text = String(value == null ? '' : value).trim().replace(/\.0$/, '');
  return /^\d+$/.test(text) ? text : '';
}

function jsonFrom(response, payload, status) {
  const headers = new Headers(response.headers);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  headers.set('Cache-Control', 'no-store');
  headers.delete('Content-Length');
  headers.delete('ETag');
  return new Response(JSON.stringify(payload), { status, headers });
}
