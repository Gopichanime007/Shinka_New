'use strict';
// Runs a fixed set of checks through an engine and returns plain, comparable results.
const plain = (x) => JSON.parse(JSON.stringify(x));   // strips VM-realm prototypes so results compare cleanly

function runAll(engine, data, questions) {
  const { tasks, projects, timeLogs, timesheets, activities, dailyPlans, today } = plain(data);
  const out = {};
  const readData = { tasks, projects, timeLogs, timesheets, activities, today };
  questions.analyticsQuestions.forEach((q, i) => {
    out['analytics:' + i + ':' + q] = plain(engine.ShinkaAIAnalytics.answer(q, readData));
  });
  questions.commandInputs.forEach((q, i) => {
    const r = engine.ShinkaAICommand.interpret(q, { tasks, projects, timeLogs, timesheets, activities, dailyPlans, today });
    out['command:' + i + ':' + q] = plain({ status: r.status, kind: r.intent && r.intent.kind, actionType: r.action && r.action.type, message: r.message });
  });
  const ai = engine.ShinkaAI.analyze({ tasks, projects, timeLogs, today, profile: null, feedback: [] });
  const taskNo = (id) => (tasks.find((t) => t.id === id) || {}).taskNo || id;
  out['ranking'] = plain({
    focus: (ai.focusTaskIds || []).map(taskNo),
    recommendations: (ai.recommendations || []).map((r) => ({ task: taskNo(r.taskId), score: r.score, reasons: r.reasons || null })),
    attention: (ai.attentionTaskIds || []).map(taskNo),
    metrics: ai.metrics || null,
    insight: ai.insight || null,
  });
  out['analyze'] = plain(ai);
  out['planner'] = engine.ShinkaDailyPlanner.render({ tasks, projects, timeLogs, dailyPlans, today, ai });
  out['planning'] = plain(engine.ShinkaAIPlanning.build({ tasks, projects, timeLogs, dailyPlans, today, profile: {} }));
  return out;
}

function diffResults(a, b) {
  const ids = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...ids].filter((id) => JSON.stringify(a[id]) !== JSON.stringify(b[id]));
}

module.exports = { plain, runAll, diffResults };
