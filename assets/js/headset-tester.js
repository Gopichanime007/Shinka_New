(function(){
'use strict';
const $=id=>document.getElementById(id);
const log=$('log'),capabilities=$('capabilities');
let audioContext=null;
const state={listening:false,device:null,deviceInfo:null,events:[],reports:new Map(),controls:new Map(),activeControls:new Map(),descriptor:[],mediaHandlers:[],audioContext:null,keyboardCount:0,reportCount:0,changeCount:0,unknownCount:0,startedAt:null};
const consumerNames={0x00b5:'Scan Next Track',0x00b6:'Scan Previous Track',0x00b7:'Stop',0x00cd:'Play / Pause',0x00e2:'Mute',0x00e9:'Volume Up',0x00ea:'Volume Down',0x0183:'AL Consumer Control Configuration',0x018a:'AL Email Reader',0x0192:'AL Calculator'};
const telephonyNames={0x0020:'Hook Switch',0x002f:'Phone Mute',0x0021:'Flash',0x0024:'Redial',0x0025:'Transfer',0x0026:'Drop'};
const keyNames={AudioVolumeUp:'Volume Up',AudioVolumeDown:'Volume Down',AudioVolumeMute:'Mute',MediaPlayPause:'Play / Pause',MediaPlay:'Play',MediaPause:'Pause',MediaStop:'Stop',MediaTrackNext:'Next Track',MediaTrackPrevious:'Previous Track'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hex=n=>'0x'+Number(n).toString(16).toUpperCase().padStart(2,'0');
const bytesHex=a=>Array.from(a,b=>Number(b).toString(16).padStart(2,'0').toUpperCase()).join(' ');
function stamp(d=new Date()){return d.toLocaleTimeString([], {hour12:false})+'.'+String(d.getMilliseconds()).padStart(3,'0')}
function addLog(type,title,detail,extra={}){
 const entry={time:new Date().toISOString(),stamp:stamp(),type,title,detail,...extra};state.events.push(entry);
 const row=document.createElement('div');row.className='event';
 const time=document.createElement('time');time.textContent=entry.stamp;
 const body=document.createElement('div');const strong=document.createElement('strong');strong.textContent=title;body.append(strong);
 const desc=document.createElement('span');desc.className='detail';desc.textContent=detail||'';body.append(desc);
 const tag=document.createElement('span');tag.className='tag';tag.textContent=type;
 row.append(time,body,tag);log.prepend(row);
 const empty=$('empty');if(empty)empty.remove();
 if(state.events.length>1500){state.events.shift();if(log.lastElementChild)log.lastElementChild.remove()}
}
function updateStats(){
 $('stat-reports').textContent=state.reportCount;$('stat-ids').textContent=state.reports.size;
 $('stat-changes').textContent=state.changeCount;$('stat-unknown').textContent=state.unknownCount;
 $('control-count').textContent=state.controls.size+' controls identified';
}
function setStatus(text){$('hid-status').textContent=text}
function usageLabel(page,usage){
 if(page===0x0c)return consumerNames[usage]||'Consumer usage '+hex(usage);
 if(page===0x0b)return telephonyNames[usage]||'Telephony usage '+hex(usage);
 if(page===0x07)return 'Keyboard usage '+hex(usage);
 return 'Usage page '+hex(page)+' / usage '+hex(usage);
}
function collectDescriptor(device){
 const rows=[],found=new Map();
 function walk(collection,depth){
  const page=collection.usagePage??0,usage=collection.usage??0;
  rows.push({kind:'collection',depth,text:'Collection · '+usageLabel(page,usage)+' · page '+hex(page)+' · usage '+hex(usage)});
  for(const report of (collection.inputReports||[])){
   const items=report.items||[];
   rows.push({kind:'report',depth:depth+1,text:'Input report ID '+report.reportId+' · '+items.length+' descriptor item(s)'});
   for(const item of items){
    const usages=item.usages||[];
    const list=usages.length?usages:((item.usage!==undefined)?[item.usage]:[]);
    list.forEach(u=>{
     const name=usageLabel(item.usagePage??page,u);found.set(name,{name,page:item.usagePage??page,usage:u,reportId:report.reportId});
    });
    rows.push({kind:'item',depth:depth+2,text:'Page '+hex(item.usagePage??page)+' · usages '+(list.length?list.map(hex).join(', '):'not enumerated')+' · size '+(item.reportSize??'?')+' bits · count '+(item.reportCount??'?')+(item.isArray?' · array':'')+(item.isAbsolute===false?' · relative':'')});
   }
  }
  for(const report of (collection.outputReports||[]))rows.push({kind:'report',depth:depth+1,text:'Output report ID '+report.reportId+' · '+(report.items||[]).length+' item(s)'});
  for(const report of (collection.featureReports||[]))rows.push({kind:'report',depth:depth+1,text:'Feature report ID '+report.reportId+' · '+(report.items||[]).length+' item(s)'});
  for(const child of (collection.children||[]))walk(child,depth+1);
 }
 (device.collections||[]).forEach(c=>walk(c,0));
 state.descriptor=rows;state.descriptorUsages=[...found.values()];
 const host=$('descriptor');host.replaceChildren();
 if(!rows.length){host.innerHTML='<div class="empty">The browser did not expose descriptor collection details for this device.</div>'}
 else rows.forEach(r=>{const el=document.createElement('div');el.className='descriptor-row';el.style.paddingLeft=(12+r.depth*13)+'px';el.textContent=r.text;host.append(el)});
 $('descriptor-state').textContent=rows.length+' descriptor entries';
 state.descriptorUsages.forEach(u=>upsertControl(u.name,'Descriptor usage · '+hex(u.page)+'/'+hex(u.usage),u.reportId,'descriptor'));
 updateStats();
}
function upsertControl(key,label,reportId,source,detail){
 const old=state.controls.get(key)||{key,label,reportId,source,count:0,last:'Not activated in captured reports'};
 old.count++;old.last=detail||old.last;old.reportId=reportId??old.reportId;old.source=source||old.source;
 state.controls.set(key,old);renderControls();
}
function renderControls(){
 const host=$('controls-grid');host.replaceChildren();
 if(!state.controls.size){const e=document.createElement('div');e.className='empty';e.textContent='No controls identified yet. Unknown HID reports will still be shown in the report inspector.';host.append(e);updateStats();return}
 [...state.controls.values()].forEach(c=>{
  const el=document.createElement('div');el.className='keycard'+(c.count>0?' detected':'');
  const name=document.createElement('strong');name.textContent=c.label;
  const meta=document.createElement('small');meta.textContent='Source: '+c.source+(c.reportId!==undefined?' · Report ID '+c.reportId:'');
  const last=document.createElement('div');last.className='last';last.textContent=c.last;
  el.append(name,meta,last);host.append(el);
 });updateStats();
}
function renderReport(id,r){
 const host=$('reports-grid');let el=document.getElementById('report-card-'+id);
 if(!el){const empty=host.querySelector('.empty');if(empty)empty.remove();el=document.createElement('div');el.className='keycard';el.id='report-card-'+id;host.prepend(el)}
 el.replaceChildren();
 const name=document.createElement('strong');name.textContent='Input report ID '+id;
 const meta=document.createElement('small');meta.textContent=r.count+' report(s) · '+r.length+' byte(s) · '+r.changes+' change(s)';
 const last=document.createElement('div');last.className='last';last.textContent='Latest: '+(r.hex||'(empty)');
 const prior=document.createElement('small');prior.textContent='Previous: '+(r.previousHex||'None yet');
 const status=document.createElement('small');status.textContent='State: '+(r.changed?'payload changed':'same payload as previous report');
 el.append(name,meta,last,prior,status);
}
function readBits(bytes,offset,size){
 let value=0;
 for(let bit=0;bit<size&&bit<32;bit++){
  const absolute=offset+bit,byteIndex=Math.floor(absolute/8),bitIndex=absolute%8;
  if(byteIndex<bytes.length&&((bytes[byteIndex]>>bitIndex)&1))value+=(2**bit);
 }
 return value;
}
function decodeHidControls(id,bytes){
 const active=[];let bitOffset=0;
 function walk(collection){
  for(const report of (collection.inputReports||[])){
   if(report.reportId!==id)continue;
   for(const item of (report.items||[])){
    const size=Number(item.reportSize)||0,count=Number(item.reportCount)||0;
    const page=Number(item.usagePage??collection.usagePage??0),usages=item.usages||[];
    if(size>0&&count>0){
     for(let index=0;index<count;index++){
      const value=readBits(bytes,bitOffset+index*size,size);if(value===0)continue;
      let usage;
      if(item.isArray)usage=value;
      else usage=usages[index]??(item.usageMinimum!==undefined?Number(item.usageMinimum)+index:usages[0]);
      if(usage===undefined)continue;
      if(page===0x0c||page===0x0b)active.push({name:usageLabel(page,Number(usage)),usage:Number(usage),page,reportId:id,value});
     }
     bitOffset+=size*count;
    }
   }
  }
  for(const child of (collection.children||[]))walk(child);
 }
 (state.device?.collections||[]).forEach(walk);
 return [...new Map(active.map(x=>[x.name,x])).values()];
}
function identifyReport(id,bytes,changed){
 const decoded=decodeHidControls(id,bytes),current=new Set(decoded.map(x=>x.name));
 const previous=state.activeControls.get(id)||new Set(),transitions=[];
 for(const name of current)if(!previous.has(name))transitions.push({name,state:'PRESSED'});
 for(const name of previous)if(!current.has(name))transitions.push({name,state:'RELEASED'});
 state.activeControls.set(id,current);
 transitions.forEach(t=>{
  upsertControl('HID: '+t.name,t.name,id,'Decoded HID usage',t.state);
  addLog('Button',t.name+' · '+t.state,'Identified from HID descriptor usage. Report ID: '+id+' | Raw payload: '+bytesHex(bytes));
 });
 if(decoded.length)return decoded.map(x=>x.name+(transitions.some(t=>t.name===x.name&&t.state==='PRESSED')?' (PRESSED)':'')).join(', ');
 const key='Unknown HID report #'+id;
 if(!state.controls.has(key)){state.unknownCount++;upsertControl(key,'Unknown button / HID report #'+id,id,'Unmapped HID report','Received payload: '+bytesHex(bytes))}
 else upsertControl(key,'Unknown button / HID report #'+id,id,'Unmapped HID report','Received payload: '+bytesHex(bytes));
 return 'Unknown button / report. Raw payload retained for mapping.';
}
function onHidReport(event){
 if(!state.listening||!state.device||event.device!==state.device)return;
 const data=event.data;const bytes=new Uint8Array(data.buffer,data.byteOffset,data.byteLength);
 const id=event.reportId,hexData=bytesHex(bytes),previous=state.reports.get(id);
 const changed=!previous||previous.hex!==hexData;
 const report={count:(previous?.count||0)+1,length:bytes.length,hex:hexData,previousHex:previous?.hex||'',changes:(previous?.changes||0)+(changed&&previous?1:0),changed};
 state.reports.set(id,report);state.reportCount++;if(changed&&previous)state.changeCount++;
 const interpretation=identifyReport(id,bytes,changed);
 renderReport(id,report);updateStats();
 const readableDetail=[
  'Device: '+(state.device.productName||'Selected device'),
  'Report ID: '+id,
  'Payload length: '+bytes.length+' byte(s)',
  $('show-hid-bytes').checked?'HEX: '+(hexData||'(empty)'):'payload hidden (enable Show raw HID report bytes to include payload in the visible log)',
  $('show-hid-bytes').checked?'DECIMAL: '+Array.from(bytes).join('  '):'',
  $('show-hid-bytes').checked?'BINARY: '+Array.from(bytes,b=>b.toString(2).padStart(8,'0')).join('  '):'',
  'Payload changed: '+(changed?'Yes':'No'),
  'Button meaning: '+interpretation
 ].filter(Boolean).join('\\n');
 addLog('WebHID','HID input report · report '+id,readableDetail,
  {reportId:id,bytes:Array.from(bytes),hex:hexData,changed});
}
function keyboardHandler(event){
 const key=event.key||event.code||'';const name=keyNames[key];if(!name)return;
 state.keyboardCount++;upsertControl('Keyboard: '+name,name,undefined,'Keyboard event','Key: '+key);
 addLog('Keyboard','Keyboard media key · '+name,'key: '+key+' | code: '+(event.code||'')+' | repeat: '+event.repeat);
}
function mediaSessionStart(){
 if(!('mediaSession'in navigator)){addPill('Media Session: unsupported');return}
 const actions=['play','pause','stop','nexttrack','previoustrack','seekbackward','seekforward','seekto'];let count=0;
 actions.forEach(action=>{try{navigator.mediaSession.setActionHandler(action,()=>{upsertControl('Media Session: '+action,'Media Session · '+action,undefined,'Media Session','Browser invoked action');addLog('Media Session','Media Session action · '+action,'The browser invoked this registered action handler. This does not prove a physical headset button generated it.');});state.mediaHandlers.push(action);count++}catch(_){}});
 addPill('Media Session: '+count+' actions registered');
 try{navigator.mediaSession.playbackState='playing'}catch(_){}
}
function addPill(text){const span=document.createElement('span');span.textContent=text;capabilities.append(span)}
function renderInitialReportState(){state.reports.clear();$('reports-grid').innerHTML='<div class="empty">No HID input reports received yet.</div>';state.controls.clear();$('controls-grid').innerHTML='<div class="empty">Connect the headset and press its buttons. Observed controls will appear here.</div>';updateStats()}
async function connectHid(){
 if(!state.listening){setStatus('Start listening before connecting a HID device.');return}
 if(!window.isSecureContext||!navigator.hid?.requestDevice){setStatus('WebHID is unavailable. Use a supported browser on HTTPS or localhost.');return}
 if(state.device){setStatus('A HID device is already connected. Disconnect it before selecting another.');return}
 setStatus('Choose the Yealink headset in the browser device chooser.');
 try{
  const devices=await navigator.hid.requestDevice({filters:[]});
  if(!devices.length){setStatus('No device selected.');return}
  const device=devices[0];await device.open();state.device=device;state.deviceInfo={productName:device.productName||'Unknown device',vendorId:device.vendorId,productId:device.productId};
  device.addEventListener('inputreport',onHidReport);
  state.disconnectHandler=e=>{if(e.device!==device)return;device.removeEventListener('inputreport',onHidReport);state.device=null;$('hid-disconnect').disabled=true;$('hid-connect').disabled=false;$('descriptor-state').textContent='Disconnected';setStatus('The HID device disconnected.');addLog('System','HID device disconnected',device.productName||'Selected device')};
  navigator.hid.addEventListener('disconnect',state.disconnectHandler);
  $('hid-connect').disabled=true;$('hid-disconnect').disabled=false;
  setStatus('Connected to '+(device.productName||'selected HID device')+'. Listening for all input reports.');
  $('descriptor-state').textContent='Reading descriptor…';collectDescriptor(device);
  addLog('System','HID device connected',device.productName+' | Vendor ID: '+hex(device.vendorId)+' | Product ID: '+hex(device.productId)+' | Collections: '+device.collections.length);
 }catch(error){setStatus('Could not connect: '+(error?.name||'browser error')+'. Check browser permission and device compatibility.');addLog('Error','HID connection failed',error?.name+': '+error?.message)}
}
async function disconnectHid(){
 const device=state.device;if(!device)return;
 device.removeEventListener('inputreport',onHidReport);
 if(state.disconnectHandler)navigator.hid.removeEventListener('disconnect',state.disconnectHandler);
 state.device=null;state.disconnectHandler=null;
 try{if(device.opened)await device.close()}catch(error){addLog('Error','HID close warning',error?.message||String(error))}
 $('hid-disconnect').disabled=true;$('hid-connect').disabled=!state.listening||!navigator.hid;
 $('descriptor-state').textContent='Disconnected';setStatus('HID disconnected.');addLog('System','HID device disconnected',device.productName||'Selected device');
}
async function start(){
 if(state.listening)return;
 state.listening=true;state.startedAt=new Date();$('start').disabled=true;$('stop').disabled=false;$('dot').classList.add('live');$('status').textContent='Listening for browser-visible commands';
 capabilities.replaceChildren($('hid-capability'));mediaSessionStart();
 $('hid-connect').disabled=!window.isSecureContext||!navigator.hid;
 window.addEventListener('keydown',keyboardHandler,true);
 addLog('System','Listening started','Keyboard media-key listener active. WebHID connection is optional. No browser event received yet.');
}
async function stop(){
 if(!state.listening)return;
 state.listening=false;window.removeEventListener('keydown',keyboardHandler,true);
 await disconnectHid();
 if('mediaSession'in navigator){state.mediaHandlers.forEach(action=>{try{navigator.mediaSession.setActionHandler(action,null)}catch(_){}});try{navigator.mediaSession.playbackState='none'}catch(_){}}
 state.mediaHandlers=[];if(audioContext){try{await audioContext.close()}catch(_){}audioContext=null}$('start').disabled=false;$('stop').disabled=true;$('dot').classList.remove('live');$('status').textContent='Not listening';$('hid-connect').disabled=!window.isSecureContext||!navigator.hid;
 addLog('System','Listening stopped','Captured events remain available to copy until the log is cleared.');
}
function buildExport(){
 const device=state.device;
 const descriptor=state.descriptor.map(x=>'  '.repeat(x.depth)+x.text).join('\n')||'(not available)';
 const reportSummary=[...state.reports.entries()].map(([id,r])=>'Report ID '+id+': count='+r.count+', bytes='+r.length+', changes='+r.changes+', latest='+r.hex).join('\n')||'(no HID reports)';
 const events=state.events.map((e,i)=>[
  String(i+1).padStart(4,'0')+' | '+e.time+' | '+e.type+' | '+e.title,
  e.detail,
  e.reportId!==undefined?'reportId='+e.reportId+' bytes='+e.bytes.join(' ')+' hex='+e.hex+' changed='+e.changed:''
 ].filter(Boolean).join('\n')).join('\n');
 return [
  'SHINKA HEADSET DIAGNOSTIC LOG',
  'Exported: '+new Date().toISOString(),
  'Session started: '+(state.startedAt?.toISOString()||'not started'),
  'Listening now: '+state.listening,
  'Device connected now: '+!!device,
  'Device: '+(state.deviceInfo?.productName||$('hid-status').textContent),
  'Vendor ID: '+(state.deviceInfo?hex(state.deviceInfo.vendorId):'unknown')+' | Product ID: '+(state.deviceInfo?hex(state.deviceInfo.productId):'unknown'),
  '',
  'STATISTICS',
  'HID reports received: '+state.reportCount,
  'Report IDs seen: '+state.reports.size,
  'Report changes: '+state.changeCount,
  'Unmapped report IDs: '+state.unknownCount,
  '',
  'REPORT SUMMARY',
  reportSummary,
  '',
  'DEVICE DESCRIPTOR',
  descriptor,
  '',
  'EVENTS ('+state.events.length+')',
  events||'(no events captured)',
  '',
  'NOTE: Button names are decoded from HID descriptor usages. Vendor-specific reports remain Unknown until their format is identified.'
 ].join('\n');
}
async function copyLogs(){
 const text=buildExport();try{
  if(navigator.clipboard?.writeText&&window.isSecureContext)await navigator.clipboard.writeText(text);
  else{const area=document.createElement('textarea');area.value=text;area.style.position='fixed';area.style.opacity='0';document.body.append(area);area.select();const ok=document.execCommand('copy');area.remove();if(!ok)throw new Error('Clipboard permission unavailable')}
  $('copy-status').textContent='Copied '+state.events.length+' events and '+state.reportCount+' HID reports. Paste the diagnostic text here.';
  addLog('System','Diagnostic log copied','Copied '+state.events.length+' events and '+state.reportCount+' HID reports.');
 }catch(error){$('copy-status').textContent='Copy failed: '+(error?.message||'clipboard access blocked')+'. Allow clipboard access or use a supported browser.'}
}
$('start').addEventListener('click',start);$('stop').addEventListener('click',stop);
$('hid-connect').addEventListener('click',connectHid);$('hid-disconnect').addEventListener('click',disconnectHid);
$('copy').addEventListener('click',copyLogs);
$('clear').addEventListener('click',()=>{state.events=[];log.replaceChildren();const e=document.createElement('div');e.className='empty';e.id='empty';e.textContent='Log cleared. New events will appear here.';log.append(e);$('copy-status').textContent='Log cleared. Device/report counters remain active.';});
if(!window.isSecureContext)$('hid-capability').textContent='WebHID: HTTPS/localhost required';
else if(!navigator.hid)$('hid-capability').textContent='WebHID: unavailable in this browser';
else $('hid-capability').textContent='WebHID: available (permission required)';
window.addEventListener('pagehide',()=>{if(state.listening)stop()});
})();
