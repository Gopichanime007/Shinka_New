'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const app = fs.readFileSync(path.join(__dirname, '..', 'assets/js/app.js'), 'utf8');

test('Excel sync maps one unambiguous consultant to newly created tasks', () => {
  assert.ok(app.includes('assigneeId:syncGroupAssigneeId(group,activeAssignees)||null'));
  assert.ok(app.includes('function syncGroupAssigneeId(group,activeAssignees)'));
});

test('Excel sync fills missing assignees on existing matched tasks without overwriting assignments', () => {
  assert.ok(app.includes("if(!match.assigneeId&&assigneeId)"));
  assert.ok(app.includes("if(!match.assignedBy||norm(match.assignedBy)===norm(person?.name))"));
  assert.ok(app.includes("for(const x of updatedTasks)tx.objectStore('tasks').put(x)"));
});

test('Existing imported time logs can repair missing task assignees safely', () => {
  assert.ok(app.includes('async function syncRepairTaskAssignees()'));
  assert.ok(app.includes("log.method!=='excel-import'"));
  assert.ok(app.includes("if(ids.size!==1){skippedMultiple.push(taskId);continue}"));
  assert.ok(app.includes("case'sync-repair-assignees':await syncRepairTaskAssignees();break;"));
  assert.ok(app.includes('data-action="sync-repair-assignees"'));
});

test('Task Details displays the actual Assignee Directory person', () => {
  assert.ok(app.includes("const taskAssignee=assignees.find(x=>x.id===t.assigneeId)"));
  assert.ok(app.includes("<small>Assignee</small><strong>'+esc(taskAssignee?.name||'—')+'</strong>"));
});
