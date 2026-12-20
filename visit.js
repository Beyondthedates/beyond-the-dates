(() => {
  'use strict';
  const menu=document.querySelector('.nav-toggle');
  if(!menu) return;
  const nav=document.getElementById('site-nav');
  const toggle=state=>menu.setAttribute('aria-expanded',String(state));
  menu.hidden=false;
  toggle(false);
  menu.addEventListener('click',()=>toggle(menu.getAttribute('aria-expanded')!=='true'));
  nav.addEventListener('click',event=>{
    if(event.target.closest('a')) toggle(false);
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && menu.getAttribute('aria-expanded')==='true'){toggle(false);menu.focus()}
  });
  const search=document.getElementById('help-search');
  if(!search){
    // A device link replaces the visitor content with its own status screen.
    for(const link of document.querySelectorAll('header a[href^="#"],footer a[href^="#"]')) link.href='./'+link.hash;
    return;
  }
  const records=Array.from(document.querySelectorAll('#help details'));
  const clean=value=>value.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const questions=records.map(el=>({el,text:clean(el.textContent+' '+el.dataset.keywords+' '+el.dataset.topic)}));
  const groups=document.querySelectorAll('[data-group]');
  const count=document.getElementById('help-count');
  let group='All';
  function apply(){
    const words=clean(search.value).split(' ').filter(w=>w&&!['how','a','can','do','what','the','is','i','to','my','me','it','in','on','does','and','you','for'].includes(w));
    let n=0;
    for(const {el,text} of questions){
      el.hidden=(group!=='All'&&el.dataset.topic!==group)||!words.every(word=>text.includes(word));
      if(!el.hidden)n++;
      else el.open=false;
    }
    count.textContent=n ? n+(n===1?' answer':' answers') : 'No matches. Try “tap”, “QR” or “storage”, or contact support.';
    groups.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.group===group)));
  }
  groups.forEach(b=>b.addEventListener('click',()=>{
    group=b.dataset.group;
    search.value='';
    apply();
  }));
  search.addEventListener('input',()=>{group='All';apply()});
  document.getElementById('help-tools').hidden=false;
  apply();
  // Play only one story at a time, including the sample voice and film.
  document.addEventListener('play',e=>{
    document.querySelectorAll('audio,video').forEach(media=>{if(media!==e.target)media.pause()});
  },true);
})();
