'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const app = fs.readFileSync(path.join(__dirname, '..', 'assets/js/app.js'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, '..', 'assets/css/app.css'), 'utf8');
test('History cards expose reversible completion actions', () => {
  assert.ok(app.includes("isCompleted=String(t.status||'').trim().toLowerCase()==='completed'"));
  assert.ok(app.includes(`data-action="reopen-task" data-id="'+esc(t.id)`));
  assert.ok(app.includes(`data-action="complete-task" data-id="'+esc(t.id)`));
  assert.ok(app.includes(`case'reopen-task':currentTaskId=b.dataset.id||currentTaskId;await markComplete(true);break;`));
  assert.ok(css.includes('.history-task-card .task-card-action.task-card-reopen'));
});
test('Completion can only be changed through the completion and reopen workflows', () => {
  assert.ok(app.includes(`if(data.status==='Completed'&&(!previous||previous.status!=='Completed'))throw new Error('Use Mark as Completed`));
  assert.ok(app.includes(`if(previous?.status==='Completed'&&data.status!=='Completed')throw new Error('Use Reopen`));
  assert.ok(app.includes(`if(t.status==='Completed')return;openCompleteModal(t)`));
});
test('Completion requires final progress and a positive time entry', () => {
  assert.ok(app.includes(`if(!progress)throw new Error('Add a final Work Progress update`));
  assert.ok(app.includes(`if(seconds<=0)throw new Error('Enter a positive time duration`));
  assert.ok(app.includes(`if(!d.workDate)throw new Error('Choose a work date`));
  assert.ok(app.includes(`t.status='Completed';t.codeStatus='Pushed to Git';t.releaseStage='Production Deployed'`));
});

test('History filters support multiple values and assignees', () => {
  assert.ok(app.includes("historyMultiFilter('assigneeFilter','All assignees'"));
  assert.ok(app.includes('data-history-filter="'+id+'"'));
  assert.ok(app.includes('statuses.includes(t.status)'));
  assert.ok(app.includes('priorities.includes(t.priority)'));
  assert.ok(app.includes('projectIds.includes(t.projectId)'));
  assert.ok(app.includes('assigneeIds.includes(t.assigneeId)'));
  assert.ok(app.includes("selectedFilterValues('assigneeFilter')"));
});
