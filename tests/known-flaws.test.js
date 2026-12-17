'use strict';
// Documents CURRENT behaviour that is known to be wrong. Each test asserts the flaw EXISTS today.
// A later phase fixes the flaw and must INVERT the matching test in the same commit.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadEngine } = require('./lib/sandbox');
const { plain } = require('./lib/compare');
const { buildFixtures } = require('./lib/fixtures');

function analyze() {
  const d = plain(buildFixtures());
  const e = loadEngine();
  const ai = e.ShinkaAI.analyze({ tasks: d.tasks, projects: d.projects, timeLogs: d.timeLogs, today: d.today, profile: null, feedback: [] });
  const no = (id) => d.tasks.find((t) => t.id === id).taskNo;
  return { ai, no, d };
}

test('KNOWN FLAW 1 (Phase 1 inverts): a High/Testing task idle 37 days scores above a Medium task worked 6 days ago', () => {
  const { ai, d } = analyze();
  const score = (taskNo) => {
    const item = ai.byId.get(d.tasks.find((x) => x.taskNo === taskNo).id);
    assert.ok(item, taskNo + ' is missing from the ranking');
    return item.score;
  };
  assert.ok(score('SHK-P01') > score('SHK-P02'), 'flaw no longer present: update this test together with the fix');
});

test('KNOWN FLAW 2 (Phase 1 inverts): the planner flags tasks idle only 6 days as needing attention', () => {
  const { ai, d } = analyze();
  const e = loadEngine();
  const html = e.ShinkaDailyPlanner.render({ tasks: d.tasks, projects: d.projects, timeLogs: d.timeLogs, dailyPlans: d.dailyPlans, today: d.today, ai });
  const start = html.indexOf('02 · Needs attention');
  const end = html.indexOf('03 · Currently in progress');
  assert.ok(start !== -1 && end > start, 'planner section markup changed: update this test');
  const section = html.slice(start, end);
  for (let i = 1; i <= 6; i++) assert.ok(section.includes('SHK-N0' + i), 'SHK-N0' + i + ' is no longer flagged: update this test together with the fix');
});
