'use strict';
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
// Scoped to the gift landing page. No fetch interception or offline caching.
self.addEventListener('push',event=>{
 let data={};try{data=event.data?.json()||{};}catch{}
 const title='Beyond the Dates';
 const text=typeof data.body==='string'?data.body.slice(0,180):'Sign in to review your memorial.';
 const kind=['memory','candle','birthday','remembrance','family','contribution','invitation','preservation'].includes(data.kind)?data.kind:'preservation';
 const tag='btd-'+kind;
 event.waitUntil(self.registration.showNotification(title,{body:text,tag,data:{url:'/activate-gift.html'}}));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil((async()=>{const url=new URL('/activate-gift.html',self.location.origin).href;const matches=await clients.matchAll({type:'window',includeUncontrolled:true});for(const c of matches){if(c.url.startsWith(url)){await c.focus();return;}}await clients.openWindow(url);})());
});
