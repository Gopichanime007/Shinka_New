'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadEngine } = require('./lib/sandbox');
const { runAll, diffResults } = require('./lib/compare');
const { buildFixtures } = require('./lib/fixtures');
const questions = require('./lib/questions');
const approved = require('./approved-changes.json');

// The engine as it stood when the safety net was created (development head before Phase 0).
const BASELINE = '81e340f4e1179e8a6a731a21a7c5ab1cccba124e';

test('engine behaviour equals the baseline commit, except approved changes', () => {
  const data = buildFixtures();
  const before = runAll(loadEngine({ baseline: BASELINE }), data, questions);
  const after = runAll(loadEngine(), data, questions);
  assert.ok(Object.keys(before).length >= 60, 'too few checks compared; the safety net would be vacuous');
  const changed = diffResults(before, after);
  const allowed = new Set(approved.map((a) => a.id));
  const unapproved = changed.filter((id) => !allowed.has(id)).map((id) => ({ id, before: before[id], after: after[id] }));
  const stale = [...allowed].filter((id) => !changed.includes(id));
  assert.deepEqual(unapproved, [], 'Unapproved behaviour changes (add to tests/approved-changes.json only with the architect\'s approval)');
  assert.deepEqual(stale, [], 'approved-changes.json lists ids that no longer differ; remove them');
});

test('results are deterministic across two loads', () => {
  const data = buildFixtures();
  const a = runAll(loadEngine({ baseline: BASELINE }), data, questions);
  const b = runAll(loadEngine({ baseline: BASELINE }), data, questions);
  assert.deepEqual(diffResults(a, b), []);
});
