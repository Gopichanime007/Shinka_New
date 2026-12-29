(function(){
'use strict';
const root=document.getElementById('app-root');
async function loadScript(src){
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src=src;
  script.onload=resolve;
  script.onerror=()=>reject(new Error('Could not load '+src));
  document.body.appendChild(script);
 });
}
async function start(){
 try{
  const response=await fetch('assets/templates/app-shell.html');
  if(!response.ok)throw new Error('Could not load the application layout ('+response.status+').');
  root.innerHTML=await response.text();
  for(const src of [
   'assets/js/file-image-toolbox.js',
   'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',
   'assets/js/daily-planner.js',
   'assets/js/app.js?v=20261229-history-xlsx-status',
   'assets/js/shinka-panel.js'
  ])await loadScript(src);
 }catch(error){
  root.textContent='Shinka could not start. '+(error&&error.message?error.message:'Please refresh and try again.');
  root.setAttribute('role','alert');
 }
}
start();
})();