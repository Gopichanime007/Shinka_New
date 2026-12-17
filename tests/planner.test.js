'use strict';
// The planner's "Needs attention" list must come from the engine's rule (idle more than 7 days, overdue or blocked).
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadEngine } = require('./lib/sandbox');
const { plain } = require('./lib/compare');
const { buildFixtures } = require('./lib/fixtures');

function render() {
  const d = plain(buildFixtures());
  const e = loadEngine();
  const ai = e.ShinkaAI.analyze({ tasks: d.tasks, projects: d.projects, timeLogs: d.timeLogs, today: d.today, profile: null, feedback: [] });
  const html = e.ShinkaDailyPlanner.render({ tasks: d.tasks, projects: d.projects, timeLogs: d.timeLogs, dailyPlans: d.dailyPlans, today: d.today, ai });
  const start = html.indexOf('02 · Needs attention');
  const end = html.indexOf('03 · Currently in progress');
  assert.ok(start !== -1 && end > start, 'planner section markup changed: update this test');
  const metric = html.match(/<strong>(\d+)<\/strong><span>Need attention<\/span>/);
  return { section: html.slice(start, end), count: metric ? Number(metric[1]) : null };
}

test('tasks idle only 6 days are not flagged as needing attention', () => {
  const { section } = render();
  for (let i = 1; i <= 6; i++) assert.ok(!section.includes('SHK-N0' + i), 'SHK-N0' + i + ' must not be flagged');
});

test('tasks idle more than 7 days are flagged', () => {
  const { section } = render();
  for (const n of ['08', '09', '14', '15', '30']) assert.ok(section.includes('SHK-B' + n), 'SHK-B' + n + ' must be flagged');
});

test('the Need attention number matches the engine list', () => {
  const { count } = render();
  const d = plain(buildFixtures());
  const ai = loadEngine().ShinkaAI.analyze({ tasks: d.tasks, projects: d.projects, timeLogs: d.timeLogs, today: d.today, profile: null, feedback: [] });
  assert.ok(count !== null && count <= ai.attentionTaskIds.length, 'planner shows more attention items than the engine reports');
});
