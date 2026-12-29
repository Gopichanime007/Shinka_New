'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const app = fs.readFileSync(path.join(__dirname, '..', 'assets/js/app.js'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, '..', 'assets/css/app.css'), 'utf8');

test('History cards expose the correct reversible completion action', () => {
  assert.match(app, /t\.status==='Completed'\?'<button class="task-card-action task-card-reopen" data-action="reopen-task" data-id="'\+esc\(t\.id\)/);
  assert.match(app, /data-action="complete-task" data-id="'\+esc\(t\.id\)/);
  assert.match(app, /case'reopen-task':currentTaskId=b\.dataset\.id\|\|currentTaskId;await markComplete\(true\);break;/);
  assert.match(css, /\.history-task-card \.task-card-action\.task-card-reopen/);
});

test('Completion remains manual and does not infer completion from deployment fields', () => {
  assert.match(app, /async function markComplete\(reopen=false\)/);
  assert.match(app, /if\(t\.status==='Completed'\)return;openCompleteModal\(t\)/);
  assert.match(app, /t\.status='Completed';t\.codeStatus='Pushed to Git';t\.releaseStage='Production Deployed'/);
});
