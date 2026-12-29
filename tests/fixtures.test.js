'use strict';
// Guards the fixtures themselves: other tests rely on these exact "last worked" dates.
const test = require('node:test');
const assert = require('node:assert/strict');
const { buildFixtures, day } = require('./lib/fixtures');

const IDLE_DAYS = {
  'SHK-P01': 37, 'SHK-P02': 6,
  'SHK-N01': 6, 'SHK-N02': 6, 'SHK-N03': 6, 'SHK-N04': 6, 'SHK-N05': 6, 'SHK-N06': 6,
  'SHK-B00': 0, 'SHK-B01': 1, 'SHK-B02': 2, 'SHK-B03': 3, 'SHK-B04': 4, 'SHK-B05': 5,
  'SHK-B07': 7, 'SHK-B08': 8, 'SHK-B09': 9, 'SHK-B14': 14, 'SHK-B15': 15, 'SHK-B30': 30,
  'SHK-C02': 5,
};

function lastWorked(d, taskNo) {
  const t = d.tasks.find((x) => x.taskNo === taskNo);
  assert.ok(t, 'missing fixture task ' + taskNo);
  return d.timeLogs.filter((l) => l.taskId === t.id && !l.deletedAt).map((l) => l.workDate).sort().pop() || null;
}

test('fixture tasks were last worked on exactly the specified day', () => {
  const d = buildFixtures();
  for (const [taskNo, idle] of Object.entries(IDLE_DAYS)) assert.equal(lastWorked(d, taskNo), day(-idle), taskNo + ' must be last worked ' + idle + ' days ago');
});

test('fixture tasks that must never have been worked have no time logs', () => {
  const d = buildFixtures();
  for (const taskNo of ['SHK-C01', 'SHK-C04']) assert.equal(lastWorked(d, taskNo), null, taskNo + ' must have no time logs');
});
