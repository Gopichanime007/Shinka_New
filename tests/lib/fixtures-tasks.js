'use strict';
function buildTaskData(day) {
  const definitions = [
    ['SHK-P01','Review payment test coverage','High','Testing','PRJ-PAY',-37,null],
    ['SHK-P02','Improve payment retry handling','Medium','In Progress','PRJ-PAY',-6,null],
    ...Array.from({length:6},(_,i)=>['SHK-N0'+(i+1),'Routine implementation task '+(i+1),'Medium','In Progress',i%2?'PRJ-OPS':'PRJ-GEN',-6,null]),
    ...[[0,'B00'],[1,'B01'],[2,'B02'],[3,'B03'],[4,'B04'],[5,'B05'],[7,'B07'],[8,'B08'],[9,'B09'],[14,'B14'],[15,'B15'],[30,'B30']].map(([age,no])=>['SHK-'+no,'Boundary activity task '+age,'Medium','In Progress','PRJ-OPS',-age,null]),
    ['SHK-C01','Critical overdue incident','Critical','Open','PRJ-PAY',null,-3],
    ['SHK-C02','Validate payment retry tests','High','In Progress','PRJ-PAY',-5,0],
    ['SHK-C03','Resolve blocked settlement issue','High','Blocked','PRJ-OPS',-2,-1],
    ['SHK-C04','Old low-priority backlog item','Low','Open','PRJ-GEN',null,null],
    ['SHK-C05','Completed synthetic task','Medium','Completed','PRJ-GEN',0,null],
    ['SHK-C06','Deleted synthetic task','Low','Open','PRJ-OLD',null,null],
    ['SHK-C07','Reconcile ticket TKT-1001','Medium','In Progress','PRJ-PAY',-2,null],
    ['SHK-E01','E-Invoicing validation rules','High','In Progress','PRJ-EINV',-1,null],
    ['SHK-E02','Review einvoicing payload mapping','Medium','Testing','PRJ-PAY',-3,null],
    ['SHK-E03','Implement e invoicing status sync','Medium','In Progress','PRJ-OPS',-4,null],
    ['SHK-E04','E-Invoice response handling','High','Open','PRJ-EINV',null,null],
    ['SHK-E05','E-Invoicing and einvoicing reconciliation','Medium','In Progress','PRJ-EINV',-5,null],
    ...Array.from({length:6},(_,i)=>['SHK-X0'+(i+1),'Additional synthetic task '+(i+1),i%2?'Low':'Medium',i%3?'Open':'In Progress',['PRJ-GEN','PRJ-OPS','PRJ-PAY'][i%3],-((i%5)+1),null]),
  ];
  const tasks=definitions.map(([taskNo,title,priority,status,projectId,lastAge,dueAge],i)=>{
    const created=taskNo==='SHK-C04'?-60:-60+i;
    return {
      id:'task-'+taskNo.toLowerCase(),taskNo,title,
      description:taskNo==='SHK-E02'?'Review einvoicing message fields':taskNo==='SHK-E03'?'Check integration response mapping':'Synthetic test fixture for Shinka AI.',
      workProgress:taskNo==='SHK-E03'?'e invoicing API mapping is under review':'',
      notes:taskNo==='SHK-E04'?'E-Invoice acknowledgement validation':'',
      nextAction:taskNo==='SHK-E05'?'Compare E-Invoicing and einvoicing status values':'',
      status,priority,dueDate:dueAge===null?'':day(dueAge),taskDate:day(created),
      createdAt:day(created)+'T09:00:00.000Z',
      deletedAt:taskNo==='SHK-C06'?day(-1)+'T10:00:00.000Z':null,
      projectId,type:'Development',estimatedMinutes:90,codeStatus:'',releaseStage:'',instanceStatus:'',
      completedAt:taskNo==='SHK-C05'?day(0)+'T11:00:00.000Z':null,
      ticketId:taskNo==='SHK-C07'?'TKT-1001':'',
      externalTicketId:taskNo==='SHK-C07'?'EXT-1001':'',
    };
  });
  const timeLogs=[];
  for(const [taskNo,,,,,lastAge] of definitions){
    if(lastAge===null)continue;
    const task=tasks.find(t=>t.taskNo===taskNo);
    timeLogs.push({id:'log-last-'+taskNo,taskId:task.id,workType:taskNo.startsWith('SHK-E')?'Testing':'Development',note:'Synthetic last-worked entry for '+taskNo,method:'manual',workDate:day(lastAge),startedAt:day(lastAge)+'T09:00:00.000Z',endedAt:day(lastAge)+'T09:25:00.000Z',durationSeconds:1500,createdAt:day(lastAge)+'T09:25:00.000Z',deletedAt:null});
  }
  const free=tasks.filter(t=>!/^SHK-(P|N|B)\d/.test(t.taskNo)&&!['SHK-C01','SHK-C02','SHK-C04'].includes(t.taskNo));
  for(let i=0;i<18;i++){
    const task=free[(i*3+1)%free.length],age=(i*7)%61;
    timeLogs.push({id:'log-extra-'+String(i+1).padStart(2,'0'),taskId:task.id,workType:['Development','Testing','Support','Meeting'][i%4],note:i%3===0?'Synthetic follow-up note '+(i+1):'',method:'manual',workDate:day(-age),startedAt:day(-age)+'T13:00:00.000Z',endedAt:day(-age)+'T13:30:00.000Z',durationSeconds:1800,createdAt:day(-age)+'T13:30:00.000Z',deletedAt:null});
  }
  return {tasks,timeLogs};
}
module.exports={buildTaskData};
