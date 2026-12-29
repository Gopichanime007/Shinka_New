'use strict';
// "Yesterday" means the previous WORKING day: Friday's work seen on Monday is one working day old, not three.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadEngine } = require('./lib/sandbox');

// 2026-12-11 is a Friday, 2026-12-14 a Monday.
const task = (id) => ({ id, taskNo: id, title: id, projectId: 'p', type: 'Development', priority: 'Medium', status: 'In Progress', dueDate: '', nextAction: '', estimatedMinutes: 0, createdAt: '2026-09-01T09:00:00Z', deletedAt: null });
const log = (taskId, workDate) => ({ id: 'l-' + taskId, taskId, workDate, startedAt: workDate + 'T10:00:00Z', createdAt: workDate + 'T10:00:00Z', durationSeconds: 1800, workType: 'Development', deletedAt: null });
const activity = (today, workDate) => loadEngine().ShinkaAIActivity.analyze([task('A')], workDate ? [log('A', workDate)] : [], today).activityByTask.get('A');

test('Friday work seen on Monday is 1 working day old (3 calendar days)', () => {
  const a = activity('2026-12-14', '2026-12-11');
  assert.equal(a.workAge, 1);
  assert.equal(a.age, 3);
});

test('working-day age for other gaps', () => {
  assert.equal(activity('2026-12-14', '2026-12-14').workAge, 0);   // today
  assert.equal(activity('2026-12-15', '2026-12-14').workAge, 1);   // Monday -> Tuesday
  assert.equal(activity('2026-12-14', '2026-12-10').workAge, 2);   // Thursday -> Monday
  assert.equal(activity('2026-12-21', '2026-12-11').workAge, 6);   // Friday -> Monday of the week after next
});

test('never worked stays at 999', () => {
  assert.equal(activity('2026-12-14', null).workAge, 999);
});

test('momentum: Friday work on Monday scores like Monday work on Tuesday, and above a Thursday log', () => {
  const e = loadEngine();
  const score = (today, workDate) => e.ShinkaAIPriority.score(task('A'), e.ShinkaAIActivity.analyze([task('A')], [log('A', workDate)], today).activityByTask.get('A'), today).score;
  assert.equal(score('2026-12-14', '2026-12-11'), score('2026-12-15', '2026-12-14'));
  assert.ok(score('2026-12-14', '2026-12-11') > score('2026-12-14', '2026-12-10'));
});

test('calendar age is still used for the long-idle rules', () => {
  assert.equal(activity('2026-12-14', '2026-12-11').age, 3);
});
