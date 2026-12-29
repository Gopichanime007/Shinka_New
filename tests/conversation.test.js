'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadEngine } = require('./lib/sandbox');

const data = { tasks: [], projects: [], timeLogs: [], activities: [], timesheets: [], today: '2026-12-29' };

for (const greeting of ['Hello', 'Hi', 'Hey Shinka', 'Good morning', 'Hello there!']) {
  test('chat responds naturally to greeting: ' + greeting, () => {
    const result = loadEngine().ShinkaAIAnalytics.answer(greeting, data).text;
    assert.match(result, /Hello!/);
    assert.match(result, /ShinkaAI/);
    assert.doesNotMatch(result, /missing the context|particular project|specific task/i);
  });
}

test('chat handles thanks without asking for project context', () => {
  const result = loadEngine().ShinkaAIAnalytics.answer('Thank you', data).text;
  assert.match(result, /welcome/i);
});

test('chat explains its role when asked what it can do', () => {
  const result = loadEngine().ShinkaAIAnalytics.answer('What can you do?', data).text;
  assert.match(result, /workspace assistant/i);
  assert.match(result, /projects, tasks, progress/i);
});

test('intent parser classifies greetings as conversation, not unknown', () => {
  const engine = loadEngine();
  assert.equal(engine.ShinkaAIIntent.parse('Hello').kind, 'greeting');
  assert.equal(engine.ShinkaAIIntent.parse('Thanks!').kind, 'conversation');
});

test('command interpreter has a conversational response for greetings', () => {
  const result = loadEngine().ShinkaAICommand.interpret('Hello', data);
  assert.equal(result.status, 'conversation');
  assert.match(result.message, /ShinkaAI/);
});
