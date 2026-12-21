'use strict';
// A topic such as "E-Invoicing" is ONE term. Ordinary "Invoice" tasks must not match it, and typos must still match.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadEngine } = require('./lib/sandbox');

const TODAY = '2026-12-09';
const projects = [{ id: 'p1', name: 'Alpha' }, { id: 'p2', name: 'Beta' }, { id: 'p3', name: 'Gamma' }];
const task = (no, title, o = {}) => ({ id: no, taskNo: no, title, projectId: 'p1', type: 'Development', priority: 'Medium', status: 'In Progress', description: '', notes: '', workProgress: '', nextAction: '', dueDate: '', createdAt: '2026-09-01T09:00:00Z', deletedAt: null, ...o });
const tasks = [
  task('T-001', 'Sales Invoice Report changes'),
  task('T-002', 'Purchase Invoice restriction', { projectId: 'p2' }),
  task('T-003', 'Rental Invoice and Credit Memo comments', { projectId: 'p3' }),
  task('T-004', 'Invoice Contact issue', { projectId: 'p2' }),
  task('T-010', 'E-Invoicing.', { projectId: 'p1' }),
  task('T-011', 'Call about E-Invocing.', { projectId: 'p2' }),
  task('T-012', 'E-Inoicing Code Development.', { projectId: 'p3' }),
  task('T-013', 'Shadow report issue', { projectId: 'p1' }),
  task('T-014', 'CE integration', { projectId: 'p2', nextAction: 'Billing frequency for einvoicing' }),
];
const timeLogs = [{ id: 'l1', taskId: 'T-013', workDate: '2026-12-01', durationSeconds: 7200, workType: 'Development', note: 'Fixed Manual E-Invoice & Sales Invoice Layout', deletedAt: null }];
const ask = (q) => loadEngine().ShinkaAIAnalytics.answer(q, { tasks, projects, timeLogs, activities: [], timesheets: [], today: TODAY }).text;
const found = (text) => tasks.filter((t) => text.includes(t.taskNo)).map((t) => t.taskNo).sort();
const EINVOICE = ['T-010', 'T-011', 'T-012', 'T-013', 'T-014'];

for (const q of ['status of E-Invoice', 'Status of E-Invoicing', 'status of einvoicing', 'status of e invoicing', 'progress report for E-Invoicing', 'how is einvoice going']) {
  test('"' + q + '" finds the E-Invoicing tasks, including typos, and no ordinary invoice task', () => {
    const text = ask(q);
    assert.deepEqual(found(text), EINVOICE, text);
    assert.match(text, /I found 5 matching task\(s\)/);
    assert.ok(!text.includes('~'), 'internal marker leaked into the answer');
  });
}

test('a plain "invoice" topic still finds ordinary invoice tasks (and E-Invoicing ones)', () => {
  const text = ask('status of invoice');
  for (const no of ['T-001', 'T-002', 'T-003', 'T-004', 'T-010']) assert.ok(text.includes(no), no + ' missing');
});

test('an unrelated topic is not matched by the fuzzy rule', () => {
  assert.ok(!/matching task/.test(ask('status of quantum widget')));
});

test('the answer shows the words the user typed', () => {
  assert.match(ask('status of E-Invoice'), /for “e invoice”/);
});
