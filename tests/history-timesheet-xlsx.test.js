'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const app = fs.readFileSync(path.join(__dirname, '..', 'assets/js/app.js'), 'utf8');

test('History Extract TimeSheet exports a real XLSX workbook', () => {
  assert.ok(app.includes('async function extractTimesheetXlsx()'));
  assert.ok(app.includes('XLSX.utils.aoa_to_sheet(rows)'));
  assert.ok(app.includes('XLSX.utils.book_new()'));
  assert.ok(app.includes("XLSX.utils.book_append_sheet(wb,ws,'Extracted Timesheet')"));
  assert.ok(app.includes("XLSX.writeFile(wb,'shinka-extracted-timesheet-'"));
  assert.ok(app.includes("case'extract-timesheet':await extractTimesheetXlsx();break;"));
});

test('History timesheet workbook contains blank Status, Billable and NonBillable columns', () => {
  assert.ok(app.includes("const headers=['ProjectName','TaskID','Time Spent (Hours)','Task Description','Status','Billable','NonBillable']"));
  assert.ok(app.includes("r.taskDescription,'','',''"));
});

test('History timesheet workbook preserves active History filters and consolidates time per ticket', () => {
  assert.ok(app.includes("selectedFilterValues('statusFilter')"));
  assert.ok(app.includes("selectedFilterValues('priorityFilter')"));
  assert.ok(app.includes("selectedFilterValues('projectFilter')"));
  assert.ok(app.includes("selectedFilterValues('assigneeFilter')"));
  assert.ok(app.includes("const workDate=historyLogDate(log,task)"));
  assert.ok(app.includes("existing.seconds+=seconds"));
});
