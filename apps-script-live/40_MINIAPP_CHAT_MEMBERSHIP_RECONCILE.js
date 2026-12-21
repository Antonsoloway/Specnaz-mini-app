/* Royal CRM — periodic reconciliation of Telegram membership.
 * Read-only Telegram checks, AF-only writes. No privilege or activity changes.
 * The existing five-minute snapshot trigger invokes this, at most every 10 min.
 */
var CHP_MEMBERSHIP_INTERVAL_MS = 10 * 60 * 1000;
var CHP_MEMBERSHIP_BATCH = 24;
var CHP_MEMBERSHIP_CURSOR = 'CHP_MEMBERSHIP_CURSOR_V1';
var CHP_MEMBERSHIP_NEXT = 'CHP_MEMBERSHIP_NEXT_V1';
var CHP_MEMBERSHIP_REPORT = 'CHP_MEMBERSHIP_REPORT_V1';

function CHP_membershipState_(member, id) {
  if (!member || !member.user || String(member.user.id) !== String(id)) return '';
  var status = String(member.status || '');
  if (['creator', 'administrator', 'member'].indexOf(status) !== -1) return 'В чате';
  if (status === 'left' || status === 'kicked') return 'Вышел';
  if (status === 'restricted' && typeof member.is_member === 'boolean') {
    return member.is_member ? 'В чате' : 'Вышел';
  }
  return '';
}

function CHP_membershipBatch_(rows, cursor, limit) {
  var map = Object.create(null);
  rows.forEach(function(row, i) {
    var id = String(row[0] || '').trim();
    if (!/^[0-9]{5,20}$/.test(id)) return;
    if (Object.prototype.hasOwnProperty.call(map, id)) { map[id] = null; return; }
    map[id] = { id: id, state: String(row[COL_CHAT_STATE - COL_TG_ID] || '').trim(), row: BASE_FIRST_ROW + i };
  });
  var ids = Object.keys(map).filter(function(id) { return map[id] !== null; }).sort();
  var k = ids.findIndex(function(id) { return id > cursor; });
  if (k < 0) k = 0;
  return ids.slice(k).concat(ids.slice(0, k)).slice(0, limit).map(function(id) { return map[id]; });
}

function CHP_membershipTelegram_(token, method, data) {
  try {
    var response = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/' + method, {
      method: 'post', payload: data || {}, muteHttpExceptions: true, followRedirects: false
    });
    var body = JSON.parse(response.getContentText() || '{}');
    var code = response.getResponseCode();
    if (code === 200 && body.ok === true && body.result) return { ok: true, result: body.result };
    return { ok: false, code: code, retry: Math.min(86400, Math.max(0, Number(body.parameters && body.parameters.retry_after) || 0)) };
  } catch (_) {
    return { ok: false, code: 0, retry: 0 };
  }
}

function CHP_membershipReadRows_(sheet) {
  return sheet.getRange(BASE_FIRST_ROW, COL_TG_ID, BASE_LAST_ROW - BASE_FIRST_ROW + 1,
    COL_CHAT_STATE - COL_TG_ID + 1).getDisplayValues();
}

function CHP_reconcileChatMembershipBatch_() {
  var props = PropertiesService.getScriptProperties();
  var now = Date.now();
  if (Number(props.getProperty(CHP_MEMBERSHIP_NEXT) || 0) > now) return { status: 'NOT_DUE' };
  var owner = acquireRoyalCrmLease_('CHP_CHAT_MEMBERSHIP', 5 * 60 * 1000);
  if (!owner) return { status: 'BUSY' };
  var report = { status: 'OK', checked: 0, changed: 0, unknown: 0, conflicts: 0, at: new Date(now).toISOString() };
  try {
    if (Number(props.getProperty(CHP_MEMBERSHIP_NEXT) || 0) > now) return { status: 'NOT_DUE' };
    props.setProperty(CHP_MEMBERSHIP_NEXT, String(now + CHP_MEMBERSHIP_INTERVAL_MS));
    var token = String(props.getProperty(MINIAPP_TOKEN_PROPERTY) || '').trim();
    var chatId = String(props.getProperty(MINIAPP_CHAT_ID_PROPERTY) || MINIAPP_DEFAULT_CHAT_ID).trim();
    if (!token || !chatId) { report.status = 'CONFIG_MISSING'; return report; }
    // getChatMember is guaranteed for other users only when the bot is an admin.
    var me = CHP_membershipTelegram_(token, 'getMe', {});
    if (!me.ok || !me.result.id) { report.status = 'BOT_UNAVAILABLE'; return report; }
    var bot = CHP_membershipTelegram_(token, 'getChatMember', { chat_id: chatId, user_id: String(me.result.id) });
    if (!bot.ok || !bot.result.user || String(bot.result.user.id) !== String(me.result.id) ||
        ['creator', 'administrator'].indexOf(bot.result.status) === -1) {
      report.status = 'BOT_NOT_VERIFIED_ADMIN'; return report;
    }
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet = ss.getSheetByName(SHEET_BASE);
    if (!sheet) { report.status = 'NO_BASE'; return report; }
    var batch = CHP_membershipBatch_(CHP_membershipReadRows_(sheet), props.getProperty(CHP_MEMBERSHIP_CURSOR) || '', CHP_MEMBERSHIP_BATCH);
    var last = '', changes = [], deadline = Date.now() + 20000;
    for (var i = 0; i < batch.length && Date.now() < deadline; i++) {
      var item = batch[i];
      var checked = CHP_membershipTelegram_(token, 'getChatMember', { chat_id: chatId, user_id: item.id });
      if (!checked.ok && (checked.code === 429 || checked.code === 401 || checked.code === 403 || checked.code >= 500 || checked.code === 0)) {
        report.status = 'TELEGRAM_DEFERRED';
        props.setProperty(CHP_MEMBERSHIP_NEXT, String(now + Math.max(CHP_MEMBERSHIP_INTERVAL_MS, checked.retry * 1000)));
        break;
      }
      last = item.id;
      var state = checked.ok ? CHP_membershipState_(checked.result, item.id) : '';
      if (!state) { report.unknown++; continue; }
      report.checked++;
      if (item.state !== state) changes.push({ id: item.id, old: item.state, state: state });
    }
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(1000)) { report.status = 'WRITE_LOCK_BUSY'; return report; }
    try {
      if (changes.length) {
        // Locate by identity again after network I/O: concurrent webhook edits
        // and row sorting must not result in a write to the wrong participant.
        var fresh = CHP_membershipBatch_(CHP_membershipReadRows_(sheet), '', BASE_LAST_ROW);
        var current = Object.create(null);
        fresh.forEach(function(item) { current[item.id] = item; });
        changes.forEach(function(change) {
          var item = current[change.id];
          if (!item || item.state !== change.old) { report.conflicts++; return; }
          // Exact row identity/state check immediately before the AF-only write.
          var row = sheet.getRange(item.row, COL_TG_ID, 1, COL_CHAT_STATE - COL_TG_ID + 1).getDisplayValues()[0];
          if (String(row[0] || '').trim() !== change.id ||
              String(row[COL_CHAT_STATE - COL_TG_ID] || '').trim() !== change.old) { report.conflicts++; return; }
          sheet.getRange(item.row, COL_CHAT_STATE).setValue(change.state);
          report.changed++;
        });
        if (report.changed) SpreadsheetApp.flush();
      }
      if (report.changed || !props.getProperty('CHP_MEMBERSHIP_INITIAL_SYNC_V1')) {
        markPublicSyncPending_('telegram_chat_membership_reconcile');
        props.setProperty('CHP_MEMBERSHIP_INITIAL_SYNC_V1', '1');
      }
      if (last) props.setProperty(CHP_MEMBERSHIP_CURSOR, last);
    } finally { lock.releaseLock(); }
    return report;
  } catch (_) {
    report.status = 'DEFERRED_ERROR'; return report;
  } finally {
    try {
      props.setProperty(CHP_MEMBERSHIP_REPORT, JSON.stringify(report));
      // A private aggregate receipt is published only on first run, a status
      // transition or real source changes. No Telegram IDs or credentials.
      var previous = JSON.parse(props.getProperty('CHP_MEMBERSHIP_RECEIPT_V1') || 'null');
      if (!previous || previous.status !== report.status || report.changed > 0) {
        props.setProperty('CHP_MEMBERSHIP_RECEIPT_V1', JSON.stringify(report));
      }
    } finally { releaseRoyalCrmLease_('CHP_CHAT_MEMBERSHIP', owner); }
  }
}
