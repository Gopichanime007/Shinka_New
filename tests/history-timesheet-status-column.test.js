'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const app = fs.readFileSync(path.join(__dirname, '..', 'assets/js/app.js'), 'utf8');

test('History Extract TimeSheet includes a blank Status column', () => {
  assert.ok(app.includes("const headers=['ProjectName','TaskID','Time Spent (Hours)','Task Description','Status','Billable','NonBillable']"));
  assert.ok(app.includes("r.taskDescription,'','',''"));
  assert.ok(app.includes("ws['!cols']=[{wch:24},{wch:18},{wch:20},{wch:58},{wch:18},{wch:16},{wch:16}]"));
});
