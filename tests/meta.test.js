'use strict';
// Proves the safety net is not vacuous: deliberate in-memory mutations MUST be detected.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadEngine } = require('./lib/sandbox');
const { runAll, diffResults } = require('./lib/compare');
const { buildFixtures } = require('./lib/fixtures');
const questions = require('./lib/questions');

test('a changed ranking score is detected', () => {
  const data = buildFixtures();
  const clean = runAll(loadEngine(), data, questions);
  const mutated = loadEngine();
  const original = mutated.ShinkaAIPriority.score;
  mutated.ShinkaAIPriority.score = (...args) => { const r = original(...args); return { ...r, score: r.score + 100 }; };
  const changed = diffResults(clean, runAll(mutated, data, questions));
  assert.ok(changed.includes('ranking'), 'ranking mutation was not detected');
});

test('a changed analytics answer is detected', () => {
  const data = buildFixtures();
  const clean = runAll(loadEngine(), data, questions);
  const mutated = loadEngine();
  const original = mutated.ShinkaAIAnalytics.answer;
  mutated.ShinkaAIAnalytics.answer = (...args) => { const r = original(...args); return { ...r, text: r.text + ' !' }; };
  const changed = diffResults(clean, runAll(mutated, data, questions));
  assert.ok(changed.some((id) => id.startsWith('analytics:')), 'analytics mutation was not detected');
});

test('a changed command result is detected', () => {
  const data = buildFixtures();
  const clean = runAll(loadEngine(), data, questions);
  const mutated = loadEngine();
  const original = mutated.ShinkaAICommand.interpret;
  mutated.ShinkaAICommand.interpret = (...args) => { const r = original(...args); return { ...r, status: 'mutated' }; };
  const changed = diffResults(clean, runAll(mutated, data, questions));
  assert.ok(changed.some((id) => id.startsWith('command:')), 'command mutation was not detected');
});

// Threshold mutations: these fail LOUDLY if the fixtures lack tasks idle for the boundary number of days.
function mutatedEngine(fileSuffix, target, replacement) {
  return loadEngine({
    transform: (file, src) => {
      if (!file.endsWith(fileSuffix)) return src;
      assert.ok(src.includes(target), 'mutation target not found in ' + fileSuffix + ' (' + target + '): update this test');
      return src.replace(target, replacement);
    },
  });
}

test('a changed planner idle threshold is detected', () => {
  const data = buildFixtures();
  const clean = runAll(loadEngine(), data, questions);
  const changed = diffResults(clean, runAll(mutatedEngine('daily-planner.js', 'age(lastDate)>1?8:0', 'age(lastDate)>3?8:0'), data, questions));
  assert.ok(changed.includes('planner'), 'not detected: add tasks last worked exactly 2 and 3 days ago to the fixtures');
});

test('a changed engine inactivity threshold is detected', () => {
  const data = buildFixtures();
  const clean = runAll(loadEngine(), data, questions);
  const changed = diffResults(clean, runAll(mutatedEngine('shinka-recommendations.js', 'x.age>7', 'x.age>3'), data, questions));
  assert.ok(changed.some((id) => id === 'ranking' || id === 'analyze'), 'not detected: add tasks last worked 4 to 7 days ago to the fixtures');
});
