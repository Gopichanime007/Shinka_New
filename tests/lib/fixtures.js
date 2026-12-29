'use strict';
const TODAY = '2026-12-09';
const day = (n) => { const d = new Date(TODAY + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const { buildTaskData } = require('./fixtures-tasks');

function buildFixtures() {
  const projects=[
    {id:'PRJ-EINV',name:'E Invoicing Rollout',description:'Synthetic e-invoicing programme',archived:false},
    {id:'PRJ-PAY',name:'Payments API',description:'Synthetic payment integration',archived:false},
    {id:'PRJ-GEN',name:'General',description:'Synthetic internal work',archived:false},
    {id:'PRJ-OPS',name:'Operations Modernization',description:'Synthetic operations work',archived:false},
    {id:'PRJ-OLD',name:'Legacy Archive',description:'Synthetic archived project',archived:true},
  ];
  const {tasks,timeLogs}=buildTaskData(day);
  const timesheets=[
    {id:'sheet-1',date:day(-2),consultantId:'consultant-synthetic',projectId:'PRJ-PAY',ticketId:'TKT-1001',description:'Synthetic payment reconciliation',billableHours:2,nonBillableHours:0,totalHours:2,weekOfMonth:2,note:'Synthetic linked timesheet',externalEntryStatus:'Imported',assigneeId:'assignee-synthetic',createdAt:day(-2)+'T17:00:00.000Z',updatedAt:day(-2)+'T17:00:00.000Z',deletedAt:null},
    {id:'sheet-2',date:day(-1),consultantId:'consultant-synthetic',projectId:'PRJ-EINV',ticketId:'EINV-2001',description:'Synthetic E-Invoicing testing',billableHours:1.5,nonBillableHours:0,totalHours:1.5,weekOfMonth:2,note:'Synthetic test row',externalEntryStatus:'Imported',assigneeId:'assignee-synthetic',createdAt:day(-1)+'T17:00:00.000Z',updatedAt:day(-1)+'T17:00:00.000Z',deletedAt:null},
    {id:'sheet-3',date:day(0),consultantId:'consultant-synthetic',projectId:'PRJ-OPS',ticketId:'OPS-3001',description:'Synthetic operations review',billableHours:1,nonBillableHours:0.5,totalHours:1.5,weekOfMonth:2,note:'Synthetic activity',externalEntryStatus:'Imported',assigneeId:'assignee-synthetic',createdAt:day(0)+'T17:00:00.000Z',updatedAt:day(0)+'T17:00:00.000Z',deletedAt:null},
  ];
  const activities=[
    {id:'activity-1',taskId:'task-shk-p02',type:'progress',title:'Payment retry review',details:'Synthetic work update',meta:{source:'fixture'},occurredAt:day(-1)+'T10:00:00.000Z'},
    {id:'activity-2',taskId:'task-shk-c07',type:'timesheet',title:'Ticket reconciliation',details:'Synthetic TKT-1001 update',meta:{source:'fixture'},occurredAt:day(-2)+'T11:00:00.000Z'},
    {id:'activity-3',taskId:'task-shk-e01',type:'note',title:'E-Invoicing check',details:'Synthetic E-Invoicing validation',meta:{source:'fixture'},occurredAt:day(-3)+'T12:00:00.000Z'},
    {id:'activity-4',taskId:'task-shk-n01',type:'note',title:'Activity signal',details:'Synthetic activitysignal keyword for matching',meta:{source:'fixture'},occurredAt:day(-1)+'T14:00:00.000Z'},
  ];
  const dailyPlans=[
    {id:'plan-today-1',planDate:day(0),taskId:'task-shk-p02',position:0,plannedMinutes:45,planNote:'manual pin',createdAt:day(0)+'T08:00:00.000Z'},
    {id:'plan-today-2',planDate:day(0),taskId:'task-shk-c02',position:1,plannedMinutes:60,planNote:'Synthetic second plan',createdAt:day(0)+'T08:05:00.000Z'},
    {id:'plan-yesterday',planDate:day(-1),taskId:'task-shk-e01',position:0,plannedMinutes:30,planNote:'unfinished synthetic plan',createdAt:day(-1)+'T08:00:00.000Z'},
  ];
  return {projects,tasks,timeLogs,timesheets,activities,dailyPlans,today:TODAY};
}
module.exports={TODAY,day,buildFixtures};
