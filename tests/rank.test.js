'use strict';
// Ranking rules: urgent work first, then momentum; long-idle, non-urgent work must not outrank work that is moving.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadEngine } = require('./lib/sandbox');
const { plain } = require('./lib/compare');
const { buildFixtures } = require('./lib/fixtures');

const TODAY = '2026-12-09';
const act = (age) => ({ age, hasLog: age < 999, totalSeconds: 0 });
const task = (o) => ({ id: o.no, taskNo: o.no, title: o.no, projectId: 'p', type: 'Development', priority: 'Medium', status: 'Open', dueDate: '', nextAction: '', estimatedMinutes: 0, createdAt: '2026-09-01T09:00:00Z', updatedAt: '2026-09-01T09:00:00Z', deletedAt: null, completedAt: null, ...o });
const log = (taskId, workDate) => ({ id: 'log-' + taskId, taskId, workDate, startedAt: workDate + 'T10:00:00Z', createdAt: workDate + 'T10:00:00Z', durationSeconds: 1800, workType: 'Development', deletedAt: null });

test('priority.score: idle penalty applies only to long-idle, non-urgent, previously worked tasks', () => {
  const e = loadEngine();
  const idle = (t, age) => e.ShinkaAIPriority.score(task(t), act(age), TODAY).idlePenalty;
  assert.equal(idle({ no: 'A', status: 'In Progress' }, 6), 0);
  assert.equal(idle({ no: 'B', status: 'In Progress' }, 13), 0);
  assert.equal(idle({ no: 'C', status: 'In Progress' }, 14), -1);
  assert.equal(idle({ no: 'D', status: 'In Progress' }, 37), -20);
  assert.equal(idle({ no: 'E', status: 'In Progress', dueDate: '2026-12-10' }, 37), 0);   // due soon: urgent
  assert.equal(idle({ no: 'F', status: 'In Progress', dueDate: '2026-12-05' }, 37), 0);   // overdue: urgent
  assert.equal(idle({ no: 'G', status: 'Open' }, 999), 0);                                // never worked
});

test('priority.score: momentum is a gradient, not a cliff', () => {
  const e = loadEngine();
  const s = (age) => e.ShinkaAIPriority.score(task({ no: 'M', status: 'In Progress' }), act(age), TODAY).score;
  assert.ok(s(0) > s(1) && s(1) > s(2) && s(3) === s(2) && s(3) > s(4) && s(5) === s(4) && s(5) > s(6));   // tiers: 0, 1, up to 3, up to 5 working days
});

test('ranking: urgent work first, then recent work, long-idle work last', () => {
  const tasks = [
    task({ no: 'SHK-006', priority: 'High', status: 'Testing' }),
    task({ no: 'SHK-077', status: 'In Progress' }),
    task({ no: 'SHK-086', status: 'In Progress' }),
    task({ no: 'SHK-100', priority: 'Critical', status: 'In Progress' }),
    task({ no: 'SHK-101', priority: 'Critical', dueDate: '2026-12-05' }),
    task({ no: 'SHK-102', priority: 'High', status: 'In Progress', dueDate: '2026-12-10' }),
    task({ no: 'SHK-103', status: 'In Progress' }),
  ];
  const timeLogs = [log('SHK-006', '2026-11-02'), log('SHK-077', '2026-12-03'), log('SHK-086', '2026-12-03'), log('SHK-100', '2026-11-02'), log('SHK-102', '2026-11-02'), log('SHK-103', '2026-12-08')];
  const ai = loadEngine().ShinkaAI.analyze({ tasks, projects: [], timeLogs, today: TODAY, profile: null, feedback: [] });
  assert.deepEqual(ai.recommendations.map((r) => r.taskId), ['SHK-101', 'SHK-102', 'SHK-103', 'SHK-100', 'SHK-077', 'SHK-086', 'SHK-006']);
});

test('fixtures: a Medium task worked 6 days ago scores above a High/Testing task idle 37 days', () => {
  const d = plain(buildFixtures());
  const ai = loadEngine().ShinkaAI.analyze({ tasks: d.tasks, projects: d.projects, timeLogs: d.timeLogs, today: d.today, profile: null, feedback: [] });
  const score = (taskNo) => ai.byId.get(d.tasks.find((t) => t.taskNo === taskNo).id).score;
  assert.ok(score('SHK-P02') > score('SHK-P01'));
});
