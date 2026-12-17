'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadEngine, engineFiles, ENGINE_DIR, ROOT } = require('./lib/sandbox');
const { plain } = require('./lib/compare');
const { buildFixtures } = require('./lib/fixtures');

test('every engine file is loaded by index.html exactly once, and every loaded file exists', () => {
  const listed = engineFiles(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'));
  assert.equal(new Set(listed).size, listed.length, 'a script is listed twice in index.html');
  for (const f of listed) assert.ok(fs.existsSync(path.join(ROOT, f)), 'index.html lists a missing file: ' + f);
  const onDisk = fs.readdirSync(path.join(ROOT, ENGINE_DIR)).filter((f) => f.endsWith('.js')).map((f) => ENGINE_DIR + f).sort();
  assert.deepEqual([...listed].sort(), onDisk, 'engine files on disk and in index.html differ');
});

test('the engine exposes the globals the app depends on', () => {
  const e = loadEngine();
  const required = ['Activity', 'Priority', 'Learning', 'Prediction', 'Recommendations', 'Intent', 'Context', 'Command', 'Analytics', 'Planning', 'Automation'].map((n) => 'ShinkaAI' + n).concat('ShinkaAI');
  for (const name of required) assert.ok(e[name], 'missing global ' + name);
});

test('the engine runs on realistic data and on empty data without throwing', () => {
  const e = loadEngine();
  const d = plain(buildFixtures());
  const ai = e.ShinkaAI.analyze({ tasks: d.tasks, projects: d.projects, timeLogs: d.timeLogs, today: d.today, profile: null, feedback: [] });
  assert.ok(Array.isArray(ai.recommendations) && ai.recommendations.length > 0, 'no recommendations on realistic data');
  assert.doesNotThrow(() => e.ShinkaAI.analyze({ tasks: [], projects: [], timeLogs: [], today: d.today }));
  assert.doesNotThrow(() => e.ShinkaAIAnalytics.answer('status?', { tasks: [], projects: [], timeLogs: [], activities: [], timesheets: [], today: d.today }));
  assert.doesNotThrow(() => e.ShinkaAICommand.interpret('plan my day', { tasks: [], projects: [], today: d.today }));
});
