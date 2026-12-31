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
  const style = document.createElement('style');
  style.textContent = '.btd-cover{position:relative;display:flex;align-items:center;justify-content:center;gap:clamp(24px,5vw,54px);padding:clamp(26px,6vw,58px);margin:0 auto;max-width:960px;min-height:235px;text-align:left;border:1px solid #9c8353;border-radius:20px;box-shadow:0 18px 48px #0004;background:radial-gradient(ellipse at 85% 10%,#60462966,transparent 55%),linear-gradient(125deg,#181714,#33291c);overflow:hidden}.btd-cover.navy-red{background:radial-gradient(ellipse at 92% 8%,#92253866,transparent 58%),linear-gradient(125deg,#0e1b33 0%,#1c3450 50%,#371a29);border-color:#b9a477;border-bottom:5px solid #a02a40}.btd-cover-copy{min-width:0;color:#fdf6e8}.btd-cover-copy p{color:#fdf6e8;margin:.6rem 0}.btd-cover-copy h1{color:#fdf6e8;margin:.3rem 0;font-size:clamp(2.15rem,6vw,4.3rem);line-height:1.06;overflow-wrap:anywhere}.btd-cover-copy .btd-kicker{font-size:.78rem;letter-spacing:.16em;text-transform:uppercase;color:#ead5a6}.btd-portrait{position:relative;flex:0 0 auto;width:clamp(144px,23vw,218px);aspect-ratio:4/5;overflow:hidden;border-radius:48% 48% 9px 9px;border:3px solid #d4bf91;box-shadow:0 8px 22px #0006;background:#172338}.btd-portrait img{width:100%;height:100%;object-fit:cover;object-position:center;display:block}.btd-portrait.right img{position:absolute;max-width:none;width:270%;height:auto;left:-117%;top:-7%;object-fit:initial}.btd-cover.no-photo{text-align:center}.btd-memorial-content{max-width:760px;text-align:left;margin:30px auto 0}.btd-memorial-content h2{margin-top:0}.btd-memorial-content .btd-gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:14px}@media(max-width:600px){.btd-cover{flex-direction:column;text-align:center;gap:18px;padding:26px 16px;border-radius:14px}.btd-portrait{width:170px}.btd-cover-copy h1{font-size:2.25rem}.btd-memorial-content .btd-gallery{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}}';
  document.head.append(style);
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
      section.style.cssText='padding:clamp(20px,4vw,48px) 18px;text-align:center;max-width:1050px;margin:auto;';
      const cover=make('div',null,section);cover.className='btd-cover '+(d.theme==='navy_red'?'navy-red':'');
      const hasCover=uuid.test(d.cover_photo_id||'')&&d.photos.some(p=>p.id===d.cover_photo_id);
      if(hasCover){const portrait=make('div',null,cover);portrait.className='btd-portrait '+(d.cover_crop==='right'?'right':'');const img=make('img',null,portrait);img.src=endpoint+'&photo='+encodeURIComponent(d.cover_photo_id);img.alt='Selected memorial portrait';img.referrerPolicy='no-referrer';}
      else cover.classList.add('no-photo');
      const copy=make('div',null,cover);copy.className='btd-cover-copy';
      make('p','In loving memory',copy).className='btd-kicker';
      make('h1',d.name,copy);
      make('p',[formatDate(d.birth_date),formatDate(d.death_date)].filter(Boolean).join(' – '),copy);
      const content=make('div',null,section);content.className='btd-memorial-content';
      const block = title => {const s=make('section',null,content);s.style.cssText='margin:24px 0;padding:24px 0;border-top:1px solid #a78b56;';make('h2',title,s);return s;};
      if(d.biography.trim()){const bio = block('Life story'); for(const p of d.biography.split(/\n\s*\n/).filter(Boolean)){const text=make('p',p,bio);text.style.whiteSpace='pre-line';text.style.lineHeight='1.75';}}
      if(d.timeline.length){const timeline=block('A life remembered');for(const t of d.timeline){const item=make('article',null,timeline);item.style.cssText='padding:16px 0 16px 18px;border-left:2px solid #a78b56;'; if(t.event_date)make('small',formatDate(t.event_date),item); make('h3',t.title,item);if(t.details)make('p',t.details,item);}}
      if(d.photos.length){const gallery=block('Photographs & memories');const grid=make('div',null,gallery);grid.className='btd-gallery';for(const [i,p] of d.photos.entries()){if(!p||!uuid.test(p.id))continue;const a=make('a',null,grid);a.href=endpoint+'&photo='+encodeURIComponent(p.id);a.target='_blank';a.rel='noopener noreferrer';const img=make('img',null,a);img.src=a.href;img.alt='Memorial photograph '+(i+1);img.loading='lazy';img.referrerPolicy='no-referrer';img.style.cssText='width:100%;height:190px;border-radius:8px;object-fit:contain;background:#201e19;';}}
      const foot=make('p','Every life is more than the dates.',section);foot.style.cssText='margin:24px 0 0;font-style:italic;';
      for(const p of document.querySelectorAll('footer p'))if(p.textContent.includes('Sample family stories are fictional'))p.hidden=true;
    }).catch(()=>{section.replaceChildren();make('h1','Memorial unavailable',section);make('p','Please try again or contact Beyond the Dates.',section);});
  }
  observer.observe(main,{subtree:true,childList:true});check();
})();
