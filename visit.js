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

/* Opt-in pilot memorial visitor: only an approved snapshot is returned. */
(() => {
  'use strict';
  const device = new URLSearchParams(location.search).get('device');
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!device || !uuid.test(device)) return;
  const main = document.querySelector('main');
  if (!main) return;
  const robots = document.createElement('meta');
  robots.name = 'robots'; robots.content = 'noindex,nofollow'; document.head.append(robots);
  const endpoint = 'https://fdzjsesufingwbvbvsxm.supabase.co/functions/v1/pilot-memorial-visitor?device=' + encodeURIComponent(device);
  const make = (tag, text, parent) => {const e = document.createElement(tag); if (text != null) e.textContent = text; if(parent) parent.append(e); return e;};
  const formatDate = date => date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}) : '';
  let started = false;
  const observer = new MutationObserver(check);
  function check() {
    if (started) return;
    const heading = main.querySelector('h1');
    if (!heading || heading.textContent !== 'In Loving Memory') return;
    started = true; observer.disconnect();
    const section = heading.parentElement;
    section.replaceChildren();
    make('h1','In Loving Memory',section);
    make('p','Opening the memorial…',section);
    fetch(endpoint,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'}).then(async r=>{if(!r.ok) throw Error('Unavailable');return r.json()}).then(d=>{
      if(typeof d.name !== 'string' || typeof d.biography !== 'string' || !Array.isArray(d.timeline) || !Array.isArray(d.photos)) throw Error('Unavailable');
      document.title = d.name + ' | Beyond the Dates';
      section.replaceChildren();
      section.style.cssText='padding:clamp(24px,5vw,58px) 18px;text-align:center;max-width:1000px;margin:auto;';
      make('p','In loving memory',section).style.cssText='letter-spacing:.11em;text-transform:uppercase;';
      make('h1',d.name,section);
      make('p',[formatDate(d.birth_date),formatDate(d.death_date)].filter(Boolean).join(' – '),section);
      const content=make('div',null,section); content.style.cssText='text-align:left;max-width:760px;margin:26px auto 0;';
      const block = title => {const s=make('section',null,content);s.style.cssText='margin:24px 0;padding:24px 0;border-top:1px solid #a78b56;';make('h2',title,s);return s;};
      const bio = block('His life story'); for(const p of d.biography.split(/\n\s*\n/).filter(Boolean)){const text=make('p',p,bio);text.style.whiteSpace='pre-line';text.style.lineHeight='1.75';}
      if(d.timeline.length){const timeline=block('A life remembered');for(const t of d.timeline){const item=make('article',null,timeline);item.style.cssText='padding:16px 0 16px 18px;border-left:2px solid #a78b56;'; if(t.event_date)make('small',formatDate(t.event_date),item); make('h3',t.title,item);if(t.details)make('p',t.details,item);}}
      if(d.photos.length){const gallery=block('Photographs & memories');const grid=make('div',null,gallery);grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:14px;';for(const [i,p] of d.photos.entries()){if(!p||!uuid.test(p.id))continue;const a=make('a',null,grid);a.href=endpoint+'&photo='+encodeURIComponent(p.id);a.target='_blank';a.rel='noopener noreferrer';const img=make('img',null,a);img.src=a.href;img.alt='Memorial photograph '+(i+1);img.loading=i<2?'eager':'lazy';img.referrerPolicy='no-referrer';img.style.cssText='width:100%;height:190px;border-radius:8px;object-fit:contain;background:#201e19;';}}
      const foot=make('p','Every life is more than the dates.',section);foot.style.cssText='margin:24px 0 0;font-style:italic;';
    }).catch(()=>{section.replaceChildren();make('h1','Memorial unavailable',section);make('p','Please try again or contact Beyond the Dates.',section);});
  }
  observer.observe(main,{subtree:true,childList:true});check();
})();
