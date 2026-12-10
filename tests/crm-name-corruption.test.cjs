const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = require('node:path').resolve(__dirname, '..');
const coreSource = fs.readFileSync(
  path.join(ROOT, 'apps-script-live', '01_CORE_MAIN.js'),
  'utf8'
);
const syncSource = fs.readFileSync(
  path.join(ROOT, 'apps-script-live', '02_PUBLIC_SYNC_V4.js'),
  'utf8'
);
const adminWriteSource = fs.readFileSync(
  path.join(ROOT, 'apps-script-live', '29_MINIAPP_ADMIN_WRITE.js'),
  'utf8'
);

function functionSource(source, name) {
  const marker = `function ${name}(`;
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, `${name} must exist`);
  const next = source.indexOf('\nfunction ', start + marker.length);
  return source.slice(start, next === -1 ? source.length : next);
}

function createWebhookParser() {
  const sandbox = {
    clean_: value => String(value == null ? '' : value).trim(),
    firstClean_: values => {
      for (const value of values || []) {
        const text = String(value == null ? '' : value).trim();
        if (text) return text;
      }
      return '';
    },
    firstNonPlaceholder_: values => {
      for (const value of values || []) {
        const text = String(value == null ? '' : value).trim();
        if (text && !/^%[^%]+%$/.test(text)) return text;
      }
      return '';
    },
    normalizeSlot_: () => null,
    extractSlotFromText_: () => '',
    removeSlotPhrase_: value => String(value || ''),
    normalizeSpecnazTriggerMessage_: value => String(value || '').trim(),
    normalizeSpecnazMessageLink_: () => '',
    extractAdminTarget_: () => ({ hasTarget: false }),
    resolvePlayerIdentity_: (_ss, data) => ({
      tgId: String(data.tg_id || '123456789'),
      tgName: String(data.tg_name || 'Telegram User'),
      tgUsername: '',
      status: 'ok',
      duplicateRows: []
    }),
    removeTargetFromText_: value => String(value || ''),
    isClearTeamToken_: () => false,
    extractGameHint_: () => '',
    resolveTeamName_: () => ({ status: 'empty', team: '', game: '', gameHint: '' }),
    normalizeRole_: () => '',
    getChatStateByEvent_: () => ''
  };

  vm.createContext(sandbox);
  vm.runInContext([
    functionSource(coreSource, 'parsePlayer_'),
    functionSource(coreSource, 'extractStatFields_'),
    functionSource(coreSource, 'extractLabeledFields_'),
    functionSource(coreSource, 'normalizeLabel_')
  ].join('\n'), sandbox, { filename: 'crm-webhook-name-parser.js' });
  return sandbox;
}

test('ordinary stat-event messages never overwrite a participant CRM name', () => {
  const runtime = createWebhookParser();
  const messages = [
    'Статистику не ведете?',
    'Статистика у игрока где спецнажу 😱',
    'статистика',
    'Стата не плохая, оставь пока. Есть те кто сидит с нулями до этого!!',
    'Имя будет позже',
    'Команда у нас сильная',
    'Ник пока не выбрал',
    'Роль не важна'
  ];

  for (const message of messages) {
    const player = runtime.parsePlayer_({}, {
      event: 'stat',
      message,
      tg_id: '123456789',
      tg_name: 'Telegram User'
    }, 'stat');

    assert.equal(player.manualName, '', message);
    assert.equal(player.teamProvided, false, message);
    assert.equal(player.nickProvided, false, message);
    assert.equal(player.roleProvided, false, message);
    assert.equal(player.tgName, 'Telegram User');
  }
});

test('explicit stat name formats remain supported', () => {
  const runtime = createWebhookParser();
  const cases = [
    [{ message: 'стат Татьяна' }, 'Татьяна'],
    [{ message: 'Имя: Татьяна' }, 'Татьяна'],
    [{ message: 'Имя Татьяна' }, ''],
    [{ message: 'Татьяна | Relax | MAMA | Игрок' }, 'Татьяна'],
    [{ manual_name: 'Татьяна' }, 'Татьяна'],
    [{ real_name: 'Татьяна' }, 'Татьяна']
  ];

  for (const [data, expected] of cases) {
    const player = runtime.parsePlayer_({}, {
      event: 'stat',
      tg_id: '123456789',
      tg_name: 'Telegram User',
      ...data
    }, 'stat');

    assert.equal(player.manualName, expected, JSON.stringify(data));
  }

  const labelled = runtime.parsePlayer_({}, {
    event: 'stat',
    message: 'Имя: Татьяна Команда: DREAM Ник: MAMA Роль: Игрок',
    tg_id: '123456789',
    tg_name: 'Telegram User'
  }, 'stat');
  assert.equal(labelled.manualName, 'Татьяна');
  assert.equal(labelled.teamInput, 'DREAM');
  assert.equal(labelled.nick, 'MAMA');
  assert.equal(labelled.roleRaw, 'Игрок');
});

