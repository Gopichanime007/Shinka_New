(function(){
'use strict';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const minsLabel=s=>{const m=Math.max(0,Math.round((s||0)/60));return Math.floor(m/60)+'h '+String(m%60).padStart(2,'0')+'m'};
const dateOnly=v=>{if(!v)return '—';const d=new Date(String(v).length===10?v+'T12:00:00':v);return Number.isNaN(d.getTime())?'—':d.toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'})};
const dateKey=v=>{if(!v)return '';if(/^\d{4}-\d{2}-\d{2}$/.test(String(v)))return String(v);const d=new Date(v);return Number.isNaN(d.getTime())?'':d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function render({tasks=[],projects=[],timeLogs=[],dailyPlans=[],today,ai=null}){
 const active=tasks.filter(t=>!t.deletedAt&&t.status!=='Completed');
 const done=tasks.filter(t=>!t.deletedAt&&t.status==='Completed');
 const plans=dailyPlans.filter(p=>p.planDate===today).sort((a,b)=>(a.position||0)-(b.position||0));
 const projectsById=new Map(projects.map(p=>[p.id,p]));
 const activeById=new Map(active.map(t=>[t.id,t]));
 const last=new Map();
 const validLogs=timeLogs.filter(l=>!l.deletedAt);
 const logDate=l=>dateKey(l.workDate)||dateKey(l.startedAt)||dateKey(l.createdAt);
 for(const log of validLogs){
  const key=logDate(log);const previous=last.get(log.taskId);
  if(!previous||key>logDate(previous)||(key===logDate(previous)&&String(log.createdAt||log.startedAt||'')>String(previous.createdAt||previous.startedAt||'')))last.set(log.taskId,log);
 }
 const age=d=>{const key=dateKey(d);if(!key)return 999;return Math.floor((new Date(today+'T12:00:00')-new Date(key+'T12:00:00'))/86400000)};
 const rank={Critical:4,High:3,Medium:2,Low:1};
 const score=t=>{
  const dueAge=t.dueDate?age(t.dueDate):null;
  const dueScore=dueAge===null?0:dueAge>=0?50+Math.min(dueAge,30):Math.max(0,20+dueAge);
  const lastDate=last.get(t.id)?logDate(last.get(t.id)):(t.updatedAt||t.createdAt||'');
  const stale=age(lastDate)>=4?8:0;
  return (rank[t.priority]||0)*20+dueScore+(t.status==='In Progress'?12:0)+stale;
 };
 const manual=plans.map(p=>activeById.get(p.taskId)).filter(Boolean);
 const manualIds=new Set(manual.map(t=>t.id));
 const suggestionSlots=Math.max(0,3-manual.length);
 const aiFocusIds=new Set(ai?.focusTaskIds||[]);
 const suggestions=(ai?.recommendations||[]).filter(r=>aiFocusIds.has(r.taskId)).map(r=>activeById.get(r.taskId)).filter(t=>t&&!manualIds.has(t.id)).slice(0,suggestionSlots);
 const focus=[...manual,...suggestions];
 const focusIds=new Set(focus.map(t=>t.id));
 const overdue=active.filter(t=>t.dueDate&&t.dueDate<today);
 const blocked=active.filter(t=>t.status==='Blocked');
 const stale=active.filter(t=>{const activityDate=last.get(t.id)?logDate(last.get(t.id)):(t.taskDate||t.createdAt||'');return age(activityDate)>1;});
 const attentionCandidates=[...new Map([...overdue,...blocked,...stale].map(t=>[t.id,t])).values()].filter(t=>!focusIds.has(t.id)).sort((a,b)=>score(b)-score(a));
 const attentionIds=new Set(attentionCandidates.map(t=>t.id));
 const progress=active.filter(t=>['In Progress','Testing'].includes(t.status)&&!focusIds.has(t.id)&&!attentionIds.has(t.id)).sort((a,b)=>score(b)-score(a));
 const progressIds=new Set(progress.map(t=>t.id));
 const upNext=active.filter(t=>t.status==='Open'&&!focusIds.has(t.id)&&!attentionIds.has(t.id)&&!progressIds.has(t.id)).sort((a,b)=>score(b)-score(a));
 const completed=done.filter(t=>dateKey(t.completedAt)===today);
 const overdueCount=overdue.length;
 const carryMap=new Map();
 for(const p of dailyPlans)if(p.planDate<today){const t=activeById.get(p.taskId);if(t&&!carryMap.has(t.id))carryMap.set(t.id,p)}
 const oldPlans=[...carryMap.values()];
 const card=(t,{pinned=false}={})=>{
  const project=projectsById.get(t.projectId),log=last.get(t.id),late=t.dueDate&&t.dueDate<today;
  const lastDate=log?logDate(log):'';
  const days=age(lastDate||(t.taskDate||t.createdAt||''));
  const aiItem=ai?.byId?.get(t.id),reason=late?'Overdue':t.status==='Blocked'?'Blocked':days>1?'Inactive · '+days+'d':t.dueDate===today?'Due today':t.priority==='Critical'||t.priority==='High'?t.priority+' priority':'';
  return '<article class="planner-task '+(pinned?'planner-task-focus':'')+'"><div class="planner-task-main"><div class="planner-task-kicker"><span>'+esc(t.taskNo||'Task')+'</span><span>·</span><span>'+esc(project?.name||'No project')+'</span><span>·</span><span>'+esc(t.type||'Work')+'</span></div><button class="planner-task-title" data-action="open-task" data-id="'+esc(t.id)+'">'+esc(t.title)+'</button><div class="planner-task-next">'+(t.nextAction?'<strong>Next:</strong> '+esc(t.nextAction):'<span class="muted">Next action not set</span>')+'</div><div class="planner-task-foot"><span>'+esc(t.status)+'</span><span>·</span><span>'+esc(t.priority)+'</span>'+(t.dueDate?'<span>·</span><span>Due '+esc(dateOnly(t.dueDate))+'</span>':'')+(lastDate?'<span>·</span><span>Last worked '+esc(dateOnly(lastDate))+'</span>':'')+'</div></div><div class="planner-task-side">'+(reason?'<span class="planner-reason '+(late||t.status==='Blocked'?'is-alert':'')+'">'+esc(reason)+'</span>':'')+(aiItem?.prediction?.minutes!==null&&aiItem?.prediction?.minutes!==undefined?'<span class="planner-estimate" title="'+esc(aiItem.prediction.basis)+'">'+esc(minsLabel(aiItem.prediction.minutes*60))+' AI · '+esc(aiItem.prediction.confidence)+'</span>':(t.estimatedMinutes?'<span class="planner-estimate">'+esc(minsLabel(t.estimatedMinutes*60))+' est.</span>':''))+'<div class="planner-task-actions">'+(pinned?'<button data-action="plan-move" data-id="'+esc(t.id)+'" data-direction="up" title="Move up">↑</button><button data-action="plan-move" data-id="'+esc(t.id)+'" data-direction="down" title="Move down">↓</button><button data-action="plan-toggle" data-id="'+esc(t.id)+'" title="Remove from focus">×</button>':'<button data-action="plan-toggle" data-id="'+esc(t.id)+'">＋ Focus</button>')+'<button data-action="card-log-time" data-id="'+esc(t.id)+'" title="Log time">◷</button></div></div></article>';
 };
 const section=(title,sub,items,empty)=>'<section class="planner-section"><div class="planner-section-head"><div><h3>'+title+'</h3><p>'+sub+'</p></div><span class="planner-count">'+items.length+'</span></div>'+(items.length?'<div class="planner-task-list">'+items.map(t=>card(t)).join('')+'</div>':'<div class="planner-empty">'+empty+'</div>')+'</section>';
 const aiPanel=ai?'<section class="shinka-ai-panel"><div class="shinka-ai-top"><div class="shinka-ai-brand"><span class="shinka-ai-mark">✦</span><div><strong>Shinka AI</strong><small>Local intelligence · No external API</small></div></div><span class="shinka-ai-live">Learning locally</span></div><p class="shinka-ai-insight">'+esc(ai.insight)+'</p><div class="shinka-ai-stats"><span><strong>'+ai.learning.entryCount+'</strong> time entries learned</span><span><strong>'+ai.learning.completedTaskSamples+'</strong> completed-task samples</span><span><strong>'+ai.metrics.inactive+'</strong> older inactive tasks</span><span><strong>'+ai.metrics.predictedMinutes+'</strong> min estimated focus effort</span></div><div class="shinka-ai-foot">Recommendations use recent work dates, deadlines, priority and your historical completion patterns. Task records are read-only.</div></section>':'';
 const metrics='<div class="planner-metrics"><div><strong>'+active.length+'</strong><span>Active</span></div><div class="'+(overdueCount?'has-alert':'')+'"><strong>'+overdueCount+'</strong><span>Overdue</span></div><div class="'+(attentionCandidates.length?'has-warning':'')+'"><strong>'+attentionCandidates.length+'</strong><span>Need attention</span></div><div><strong>'+completed.length+'</strong><span>Completed today</span></div></div>';
 const carry=oldPlans.length?'<div class="planner-carry"><div><strong>'+oldPlans.length+' unfinished planned task(s) from earlier days</strong><span>Review before moving them into today.</span></div><button data-action="plan-carry-over">Review &amp; reschedule</button></div>':'';
 const focusHtml='<section class="planner-section planner-focus"><div class="planner-section-head"><div><h3>01 · Focus first</h3><p>'+(manual.length?'Your pinned tasks first, with suggestions filling the remaining focus slots':'Shinka AI prioritises tasks with activity today or yesterday')+'</p></div><span class="planner-count">'+focus.length+'</span></div>'+(focus.length?'<div class="planner-task-list">'+focus.map(t=>card(t,{pinned:manualIds.has(t.id)})).join('')+'</div>':'<div class="planner-empty">No active tasks to recommend. Create a task or select one from Up Next.</div>')+(suggestions.length?'<div class="planner-suggestions-note">Shinka AI selected these from today\'s and yesterday\'s activity. Suggestions are not pinned until you add them to focus.</div>':'')+'</section>';
 const doneHtml='<section class="planner-section"><div class="planner-section-head"><div><h3>05 · Completed today</h3><p>Finished work today</p></div><span class="planner-count">'+completed.length+'</span></div>'+(completed.length?'<div class="planner-done-list">'+completed.map(t=>'<div><span>✓</span><strong>'+esc(t.taskNo||'Task')+' · '+esc(t.title)+'</strong></div>').join('')+'</div>':'<div class="planner-empty">No tasks completed today yet.</div>')+'</section>';
 return aiPanel+metrics+carry+'<div class="planner-grid"><div class="planner-primary">'+focusHtml+section('02 · Needs attention','Overdue, blocked or inactive work',attentionCandidates,'Nothing needs attention right now.')+section('03 · Currently in progress','Tasks already underway',progress,'No tasks are currently in progress.')+'</div><div class="planner-secondary">'+section('04 · Up next','Open tasks ready to be picked up',upNext.slice(0,8),'No open tasks waiting in the queue.')+doneHtml+'</div></div>';
}
window.ShinkaDailyPlanner={render};
})();