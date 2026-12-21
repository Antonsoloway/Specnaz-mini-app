/* Royal CRM — 14-point Specnaz tag reminders. No writes to participant data.
 * Runs only on the existing recurring snapshot trigger. All Bot API calls
 * are bounded by the small candidate batch; no access-path changes.
 */
var CHP_SPECNAZ14_PREFIX = 'CHP_SPECNAZ14_PERSON_V1_';
var CHP_SPECNAZ14_NEXT = 'CHP_SPECNAZ14_NEXT_V1';
var CHP_SPECNAZ14_LEVEL = 14;

function CHP_specnaz14Candidates_(participants) {
  var identities = Object.create(null);
  participants.forEach(function(p) {
    var id = String(p.telegramId || '').trim();
    if (!/^\d{5,20}$/.test(id)) return;
    if (Object.prototype.hasOwnProperty.call(identities, id)) { identities[id] = null; return; }
    identities[id] = p;
  });
  return Object.keys(identities).sort().map(function(id) { return identities[id]; }).filter(function(p) {
    return p && p.chatState === 'В чате' && Number.isFinite(Number(p.specnaz)) &&
      Number(p.specnaz) >= CHP_SPECNAZ14_LEVEL;
  });
}
function CHP_specnaz14Read_(props, id) {
  try { var value = JSON.parse(props.getProperty(CHP_SPECNAZ14_PREFIX + id) || 'null'); return value && typeof value === 'object' && !Array.isArray(value) ? value : {}; }
  catch (_) { return {}; }
}
function CHP_specnaz14Member_(member, id) {
  if (!member || !member.user || String(member.user.id) !== String(id)) return '';
  // Administrators and the chat owner never need a Specnaz signature.
  if (['creator','administrator'].indexOf(member.status) >= 0) return 'exempt_admin';
  var state = CHP_membershipState_(member, id);
  if (state === 'Вышел') return 'inactive';
  if (state !== 'В чате') return '';
  var tag = String(member.tag || member.custom_title || '').trim();
  return /(^|[^а-яё])спецназ([^а-яё]|$)/i.test(tag) ? 'awarded' : 'pending';
}
function CHP_specnaz14Projection_(participants, props) {
  return CHP_specnaz14Candidates_(participants).filter(function(p) {
    return CHP_specnaz14Read_(props, String(p.telegramId)).state === 'pending';
  }).map(function(p) {
    return { telegramId: String(p.telegramId), name: String(p.name || p.telegramName || p.username || 'Участник'),
      username: String(p.username || ''), score: Number(p.specnaz) };
  });
}
// Record the attempt BEFORE sending: an ambiguous network failure must not
// create duplicates. A definite 429 is safe to retry on a later scheduler run.
// The admin reminder remains independent of Telegram DM delivery.
function CHP_specnaz14Notify_(props, token, adminId, items, send) {
  var pending = items.filter(function(item) {
    return !Object.prototype.hasOwnProperty.call(item.record.sent || {}, adminId);
  });
  if (!pending.length) return false;
  pending.forEach(function(item) {
    item.record.sent = item.record.sent || {};
    item.record.sent[adminId] = 'attempted';
    props.setProperty(CHP_SPECNAZ14_PREFIX + item.id, JSON.stringify(item.record));
  });
  var text = '🕊️ Спецназ: пора выдать подпись!\n' + pending.map(function(item) {
    var name = String(item.name || 'Участник').replace(/[\r\n]+/g, ' ').slice(0, 120);
    return '• ' + name + ' — ' + item.score + ' очков';
  }).join('\n') + '\n\nПорог: 14. Выдайте подпись «Спецназ» в ЧП. Напоминание останется в приложении, пока Telegram не подтвердит подпись.';
  var result = send(token, 'sendMessage', { chat_id: adminId, text: text });
  pending.forEach(function(item) {
    if (!result.ok && result.code === 429) delete item.record.sent[adminId];
    else item.record.sent[adminId] = result.ok ? 'delivered' : 'not_confirmed';
    props.setProperty(CHP_SPECNAZ14_PREFIX + item.id, JSON.stringify(item.record));
  });
  if (!result.ok && result.code === 429) {
    props.setProperty(CHP_SPECNAZ14_NEXT, String(Date.now() + Math.max(300000, (result.retry || 0) * 1000)));
    return 'deferred';
  }
  return result.ok;
}
function CHP_specnaz14Sweep_() {
  var props = PropertiesService.getScriptProperties();
  var now = Date.now();
  if (Number(props.getProperty(CHP_SPECNAZ14_NEXT) || 0) > now) return { status: 'NOT_DUE' };
  var lease = acquireRoyalCrmLease_('CHP_SPECNAZ14_REMINDERS', 4 * 60 * 1000);
  if (!lease) return { status: 'BUSY' };
  var report = { status: 'OK', checked: 0, pending: 0, delivered: 0 };
  try {
    if (Number(props.getProperty(CHP_SPECNAZ14_NEXT) || 0) > now) return { status: 'NOT_DUE' };
    props.setProperty(CHP_SPECNAZ14_NEXT, String(now + 5 * 60 * 1000));
    var token = String(props.getProperty(MINIAPP_TOKEN_PROPERTY) || '').trim();
    var chatId = String(props.getProperty(MINIAPP_CHAT_ID_PROPERTY) || MINIAPP_DEFAULT_CHAT_ID).trim();
    if (!token || !chatId) return { status: 'CONFIG_MISSING' };
    var me = CHP_membershipTelegram_(token, 'getMe', {});
    if (!me.ok || !me.result.id) return { status: 'BOT_UNAVAILABLE' };
    var list = CHP_membershipTelegram_(token, 'getChatAdministrators', { chat_id: chatId });
    if (!list.ok || !Array.isArray(list.result)) return { status: 'ADMINS_UNAVAILABLE' };
    var bot = CHP_membershipTelegram_(token, 'getChatMember', {chat_id: chatId, user_id: String(me.result.id)});
    if (!bot.ok || !bot.result.user || String(bot.result.user.id) !== String(me.result.id) ||
      ['creator','administrator'].indexOf(bot.result.status) < 0) return { status: 'BOT_NOT_ADMIN' };
    var sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(SHEET_BASE);
    if (!sheet) return { status: 'NO_BASE' };
    var participants = MINIAPP_adminReadParticipants_(sheet);
    // Reconcile ALL eligible administrators from the fresh Telegram list before
    // the bounded member scan, including old pending records outside this batch.
    var adminIds = Object.create(null);
    list.result.forEach(function(m) {
      if (m && m.user && /^\d{5,20}$/.test(String(m.user.id)) &&
          ['creator','administrator'].indexOf(m.status) >= 0) adminIds[String(m.user.id)] = true;
    });
    var candidates = CHP_specnaz14Candidates_(participants).filter(function(p) {
      var id = String(p.telegramId);
      if (!adminIds[id]) return true;
      var record = CHP_specnaz14Read_(props, id);
      if (record.state !== 'exempt_admin') {
        record.state = 'exempt_admin';
        record.checkedAt = Date.now();
        props.setProperty(CHP_SPECNAZ14_PREFIX + id, JSON.stringify(record));
      }
      return false;
    }).map(function(p) {
      var id = String(p.telegramId);
      return { id: id, name: p.name || p.telegramName || p.username, score: Number(p.specnaz),
        record: CHP_specnaz14Read_(props, id) };
    }).sort(function(a,b) {
      // A former administrator is eligible again, so verify their current tag
      // promptly rather than waiting for their old exemption to age out.
      return Number(b.record.state === 'exempt_admin') - Number(a.record.state === 'exempt_admin') ||
        Number(a.record.checkedAt || 0) - Number(b.record.checkedAt || 0);
    });
    var checked = [], deadline = Date.now() + 22000;
    for (var i = 0; i < Math.min(12, candidates.length) && Date.now() < deadline; i++) {
      var item = candidates[i];
      var info = CHP_membershipTelegram_(token, 'getChatMember', {chat_id:chatId, user_id:item.id});
      if (!info.ok) {
        if ([0,401,403,429].indexOf(info.code) >= 0 || info.code >= 500) {
          props.setProperty(CHP_SPECNAZ14_NEXT,String(Date.now()+Math.max(300000,(info.retry || 0)*1000)));
          report.status = 'DEFERRED'; break;
        }
        continue;
      }
      var state = CHP_specnaz14Member_(info.result, item.id);
      if (!state) continue;
      item.record.state = state;
      item.record.checkedAt = Date.now();
      props.setProperty(CHP_SPECNAZ14_PREFIX + item.id, JSON.stringify(item.record));
      report.checked++;
      if (state === 'pending') checked.push(item);
    }
    report.pending = checked.length;
    var admins = list.result.filter(function(m) {
      return m && m.user && m.user.is_bot === false && /^\d{5,20}$/.test(String(m.user.id)) &&
        ['creator','administrator'].indexOf(m.status) >= 0;
    });
    for (var n=0; n<admins.length && Date.now()<deadline; n++) {
      var adminId = String(admins[n].user.id);
      // Confirm the role again immediately before delivery.
      if (!checked.some(function(item) { return !Object.prototype.hasOwnProperty.call(item.record.sent || {}, adminId); })) continue;
      var role = CHP_membershipTelegram_(token, 'getChatMember', {chat_id:chatId,user_id:adminId});
      if (!role.ok || !role.result.user || String(role.result.user.id) !== adminId ||
          ['creator','administrator'].indexOf(role.result.status) < 0) continue;
      var outcome = CHP_specnaz14Notify_(props,token,adminId,checked,CHP_membershipTelegram_);
      if (outcome === 'deferred') break;
      if (outcome === true) report.delivered++;
    }
    return report;
  } catch (_) { return { status:'DEFERRED_ERROR' }; }
  finally { releaseRoyalCrmLease_('CHP_SPECNAZ14_REMINDERS', lease); }
}
