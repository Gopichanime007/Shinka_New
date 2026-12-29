'use strict';
// "What should I work on today?" must come from the ranking, not from a time summary.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadEngine } = require('./lib/sandbox');

const TODAY = '2026-12-09';
const projects = [{ id: 'p1', name: 'Alpha' }];
const task = (no, title, o = {}) => ({ id: no, taskNo: no, title, projectId: 'p1', type: 'Development', priority: 'Medium', status: 'In Progress', description: '', notes: '', workProgress: '', nextAction: '', dueDate: '', createdAt: '2026-09-01T09:00:00Z', deletedAt: null, ...o });
const tasks = [
  task('T-1', 'Overdue critical fix', { priority: 'Critical', status: 'Open', dueDate: '2026-12-05' }),
  task('T-2', 'Recent work', {}),
  task('T-3', 'Idle for a month', { priority: 'High', status: 'Testing' }),
  task('T-4', 'Finished thing', { status: 'Completed' }),
];
const timeLogs = [
  { id: 'a', taskId: 'T-2', workDate: '2026-12-08', durationSeconds: 1800, workType: 'Development', deletedAt: null },
  { id: 'b', taskId: 'T-3', workDate: '2026-11-02', durationSeconds: 1800, workType: 'Development', deletedAt: null },
];
const ask = (q, t = tasks) => loadEngine().ShinkaAIAnalytics.answer(q, { tasks: t, projects, timeLogs, activities: [], timesheets: [], today: TODAY }).text;

for (const q of ['What should I work on today?', 'what do I do first', "what's most important", 'where should I start', 'show my priorities', 'what I need to work on today', 'what do I need to work on today', 'what should I be working on today', 'what should I prioritize today', 'what needs my attention today']) {
  test('"' + q + '" gives the ranked focus list', () => {
    const text = ask(q);
    assert.match(text, /^Here is what I would focus on today:/);
    assert.ok(text.indexOf('T-1') < text.indexOf('T-2') && text.indexOf('T-2') < text.indexOf('T-3'), text);
    assert.ok(!text.includes('T-4'), 'completed task must not be listed');
    assert.ok(!/recorded 0h/.test(text), 'must not be a time summary');
  });
}

test('with nothing to rank it says so', () => {
  assert.equal(ask('what should I work on today?', []), 'You have no active tasks to rank right now.');
});

test('other questions are untouched', () => {
  assert.match(ask('what did I work on today'), /No time entries|recorded|worked on/i);
  assert.ok(!ask('how much time today').startsWith('Here is what I would focus'));
});
