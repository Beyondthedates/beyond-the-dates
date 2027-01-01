'use strict';
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
// This worker never intercepts fetches or caches private pages.
const ownerPath='/qa-activate.html';
const ownerURL=new URL(ownerPath,self.location.origin).href;
const activityKinds=new Set(['memory','candle','birthday','remembrance','family','contribution','invitation','guardian']);
async function ownerWindows(){
 const list=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 return list.filter(c=>{
  const url=new URL(c.url);
  return url.origin===self.location.origin&&url.pathname===ownerPath;
 });
}
self.addEventListener('push',event=>{
 let data={};try{data=event.data?.json()||{};}catch{}
 const body=typeof data.body==='string'?data.body.slice(0,180):'Sign in to review your memorial.';
 const kind=activityKinds.has(data.kind)?data.kind:'preservation';
 const shown=self.registration.showNotification('Beyond the Dates',{body,tag:'btd-'+kind,data:{kind}});
 event.waitUntil(shown.then(async()=>{
  if(kind==='preservation')return;
  for(const c of await ownerWindows().catch(()=>[])){
   if(c.visibilityState==='visible')c.postMessage({type:'btd-qa-activity-changed'});
  }
 }));
});
// An older open window may lack the inbox handler. Require an acknowledgement
// before reusing it, and never reload a page that could contain unsaved edits.
function requestInbox(c){
 return new Promise(resolve=>{
  const {port1,port2}=new MessageChannel();
  const done=value=>{clearTimeout(timer);port1.close();resolve(value);};
  const timer=setTimeout(()=>done(false),1500);
  port1.onmessage=e=>done(e.data===true);
  try{c.postMessage({type:'btd-qa-open-notifications'},[port2]);}catch{done(false);}
 });
}
self.addEventListener('notificationclick',event=>{
 const note=event.notification;
 note.close();
 // Old notifications stored only the tag. Never navigate to a supplied URL.
 const kind=note.data?.kind||String(note.tag||'').replace(/^btd-/,'');
 const inbox=activityKinds.has(kind);
 event.waitUntil((async()=>{
  const windows=await ownerWindows().catch(()=>[]);
  for(const c of windows){
   try{
    await c.focus();
    if(!inbox||await requestInbox(c))return;
   }catch{}
  }
  await self.clients.openWindow(ownerURL+(inbox?'#notifications':''));
 })());
});
