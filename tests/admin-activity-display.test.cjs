const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('Admin cards and create controls omit the two activity counters; journal and source accounting keep them', () => {
  for (const file of ['admin-participant-detail-v0600.js','admin-team-detail-v0614.js','admin-v0600.js','admin-write-v0600-v3.js']) {
    assert.doesNotMatch(fs.readFileSync(file,'utf8'), /Активность в базе|Активность вне базы|Сумма в базе|Сумма вне базы/);
  }
  const write = fs.readFileSync('admin-write-v0600-v3.js','utf8');
  assert.match(write, /if \(creating\) Object\.assign\(changes,[\s\S]*?activityBase:0,[\s\S]*?activityOutside:0/);
  assert.match(fs.readFileSync('admin-journal-v0600.js','utf8'), /activityBase/);
  assert.match(fs.readFileSync('apps-script-live/01_CORE_MAIN.js','utf8'), /ACTIVITY_BASE_INCREMENTED/);
});
