'use strict';
const spellings=['E-Invoicing','einvoicing','e invoicing','E-Invoice'];
const analyticsQuestions=spellings.flatMap(topic=>[
  'status of '+topic,'progress report for '+topic,'how is '+topic+' going',
]);
analyticsQuestions.push(
  'status of SHK-C07','status of SHK-E01',
  'status of payment retry handling','progress report for payment retry handling',
  'status of nothing-matches-this-topic','progress report for nothing-matches-this-topic',
  'status of Payments API','progress report for Payments API',
  'status of Paymen API','status?','status?','give me a progress report',
  'how much time today','how much time yesterday','how much time this week',
  'how much time last week','how much time this month',
  'overdue tasks','overdue tasks','pending tasks','pending tasks',
  'list tasks','list my tasks','blocked tasks','completed tasks',
  'what did I work on yesterday','am I improving','status of activitysignal',
  'status of SHK-P01','status of SHK-P02','status of SHK-C01','status of SHK-C03',
  'time spent on SHK-C07','list E-Invoicing tasks','show tasks in General','what is blocked'
);
const commandInputs=[
  'add 2 hours to SHK-C02 with description testing','log 30 min on SHK-P02',
  'set priority to high for SHK-P02','mark SHK-P02 as completed',
  'create a task for Payments API called Fix retries','update the task about payment retries',
  'change priority for an unknown task','organise my day','plan my day',
  'move the remaining work to tomorrow','what should I work on today',
  'which tasks need my attention','hello','show overdue tasks','list my blocked tasks',
  'log 1 hour on SHK-E01','set SHK-C07 status to In Progress',
  'create a task called Review API logs','mark an ambiguous task completed',
  'show my tasks for Payments API','give me a progress report for E-Invoicing'
];
module.exports={analyticsQuestions,commandInputs};
