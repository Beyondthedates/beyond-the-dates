(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const media = window.TryMedia;
  const interview = window.TryInterview;
  const welcome = $('welcome'), work = $('work'), dialog = $('confirm');
  const link = 'https://beyondthedates.life/try/';
  const fields = ['Name','Story','Photos','Videos','Voice','Review'];
  const headings = ['','Life Story','Photographs','Videos','Voice recordings','Make it your own'];
  const categories = ['photo','video','audio'];
  const TIME = 30 * 60 * 1000, WARNING = 2 * 60 * 1000;
  let state = null, deadline = 0, hardTimer, warnTimer, modal = '', view = '', step = 0;
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  function button(id,text,action,cls='secondary') {
    const n=el('button',cls,text);
    n.type='button';
    if(id)n.id=id;
    n.addEventListener('click',action);
    return n;
  }
  function title(text) {
    const t=el('h1','page-title',text);
    t.tabIndex=-1;
    return t;
  }
  function showPage(page) {
    welcome.hidden=true; work.hidden=false;
    $('share-link').hidden=true; $('clear').hidden=false;
    work.replaceChildren(page);
    page.querySelector('h1')?.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  function status(text=''){
    const p=$('notice'); p.textContent=text; p.hidden=!text;
  }
  if(/FBAN|FBAV|FB_IAB|MessengerForiOS|Instagram/i.test(navigator.userAgent)){
    status('For easier switching between photos and ChatGPT, open this link in Safari or Chrome before you start.');
  }
  async function share(native) {
    if(state)return;
    const output=$('shared'), manual=$('blank-url');
    output.textContent='';manual.hidden=true;
    if(native && navigator.share) {
      try {
        await navigator.share({title:'Beyond the Dates',text:'Try a free memorial or living legacy with your own photos, words and voice.',url:link});
        return;
      } catch(e){if(e.name==='AbortError'||state)return;}
    }
    try{
      await navigator.clipboard.writeText(link);
      if(!state){
        output.textContent='Link copied. Paste it in a text or Messenger.';
        output.scrollIntoView({block:'nearest'});
      }
    } catch {
      if(state)return;
      manual.hidden=false; manual.focus(); manual.select(); manual.setSelectionRange(0,link.length);
      output.textContent='Select and copy this link to share it.';
    }
  }
  $('share-link').onclick=()=>share(true);
  $('copy-link').onclick=()=>share(false);
  $('copy-link').disabled=$('share-link').disabled=false;

  // Only this document owns the draft. Never serialize names, files or story into history, URLs or storage.
  function disposeView() {
    media.cleanupView();
    for(const field of work.querySelectorAll('input,textarea'))field.value='';
    work.replaceChildren();
  }
  function reset(message='') {
    state=null; deadline=0; modal=''; step=0; view='';
    clearTimeout(warnTimer);clearTimeout(hardTimer);
    if(dialog.open)dialog.close();
    disposeView(); media.clear();
    work.hidden=true; welcome.hidden=false;
    $('clear').hidden=true; $('share-link').hidden=false;
    status(message);
    if(message){$('notice').focus({preventScroll:true});window.scrollTo(0,0);}
  }
  function expire() {
    if(state && Date.now()>=deadline) {
      reset('Your preview cleared after 30 minutes without activity. You can start a new one below.');
      return true;
    }
    return false;
  }
  function confirmClear(reason) {
    if(!state||expire())return;
    media.pause();
    modal=reason;
    const warning=reason==='idle';
    $('dialog-title').textContent=warning?'Still working?':reason==='finish'?'Finish this preview?':'Clear your preview?';
    $('dialog-text').textContent=warning?'Your preview will clear soon. Choose Keep going to reset the 30-minute timer.':'This clears the words, photos, videos and voice recordings in this preview. Files on your device and any separate ChatGPT chat stay as they are.';
    $('stay').textContent=warning?'Keep going':reason==='finish'?'Keep viewing':'Go back';
    $('confirm-clear').textContent=reason==='finish'?'Finish & clear':'Clear now';
    if(!dialog.open)dialog.showModal();
    $('stay').focus();
  }
  function setTimers(){
    clearTimeout(warnTimer);clearTimeout(hardTimer);
    const left=deadline-Date.now();
    if(left>WARNING)warnTimer=setTimeout(checkClock,left-WARNING);
    hardTimer=setTimeout(checkClock,Math.max(0,left));
  }
  function checkClock(){
    if(!state || expire())return;
    if(deadline-Date.now()<=WARNING && !document.hidden && !modal)confirmClear('idle');
    setTimers();
  }
  function activity(){
    if(!state || expire() || modal || document.hidden)return;
    deadline=Date.now()+TIME;
    setTimers();
  }
  // Listening or recording counts as activity even without taps on the screen.
  document.addEventListener('timeupdate', e=>{
    if(e.target instanceof HTMLMediaElement && !e.target.paused && work.contains(e.target))activity();
  },true);
  window.addEventListener('tryrecording',activity);
  function resume(){
    if(!state||expire())return;
    modal='';dialog.close();activity();
  }
  $('stay').onclick=resume;
  dialog.oncancel=e=>{e.preventDefault();resume();};
  $('clear').onclick=()=>confirmClear('clear');
  $('confirm-clear').onclick=()=>{
    if(state && !expire()) reset('Preview cleared. Your memories weren’t saved to Beyond the Dates. Share the blank link or start again.');
  };
  for(const name of ['pointerdown','keydown','input','change','wheel','touchstart','click']){
    document.addEventListener(name,e=>{
      if(!state)return;
      if(expire()){
        e.stopImmediatePropagation();
        if(e.cancelable)e.preventDefault();
        return;
      }
      activity();
    },{capture:true,passive:false});
  }
  document.addEventListener('visibilitychange',()=>{
    if(!state)return;
    if(document.hidden)media.pause();
    checkClock();
  });
  // A short app switch keeps the tab. Leaving the page, reloading or restoring a previous page does not.
  window.addEventListener('focus',checkClock);
  window.addEventListener('pagehide',()=>{if(state)reset();});
  window.addEventListener('pageshow',e=>{if(e.persisted)reset();else checkClock();});
  for(const name of ['dragover','drop']) document.addEventListener(name,e=>{
    if(Array.from(e.dataTransfer?.types||[]).includes('Files'))e.preventDefault();
  });
  function start(kind){
    if(state)return;
    $('shared').textContent=''; $('blank-url').hidden=true;status();
    state={kind,name:'',birth:'',death:'',story:'',tribute:'',memories:'',family:'',timeline:'',events:[],theme:'oak',event:{when:'',title:'',note:''}};
    step=0;deadline=Date.now()+TIME;setTimers();render();
  }
  if(!media||!interview){
    status('The preview didn’t finish loading. Refresh the page to try again.');
    return;
  }
  for(const id of ['remembrance','living']){
    $(id).disabled=false;$(id).onclick=()=>start(id);
  }
  function kindLabel(){return state.kind==='living'?'Living Legacy':'In Memory';}
  function field(obj,key,id,label,{multi=0,limit=120,hint='',placeholder='',required=false}={}){
    const wrap=el('div','field');
    const l=el('label','',label);l.htmlFor=id;
    const input=el(multi?'textarea':'input');
    if(multi)input.rows=multi;
    input.id=id;input.maxLength=limit;input.autocomplete='off';input.spellcheck=false;
    input.value=obj[key];input.required=required;input.placeholder=placeholder;
    input.addEventListener('input',()=>{
      obj[key]=input.value;
      input.removeAttribute('aria-invalid');
      if($('issue'))$('issue').textContent='';
    });
    wrap.append(l,input);
    if(hint){const note=el('small','hint',hint);note.id=id+'-hint';input.setAttribute('aria-describedby',note.id);wrap.append(note);}
    return wrap;
  }
  function issue(text,id) {
    const a=$('issue');
    a.textContent=text;
    if(id && $(id)){
      $(id).setAttribute('aria-invalid','true');$(id).setAttribute('aria-describedby','issue');$(id).focus();
    }
    a.scrollIntoView({block:'nearest'});
    return false;
  }
  function parseDate(raw){
    raw=raw.trim();
    if(!raw)return null;
    let y,m,d;
    if(/^\d{4}$/.test(raw))y=+raw;
    else{
      const us=raw.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
      const iso=raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
      if(us)[m,d,y]=us.slice(1).map(Number);
      else if(iso)[y,m,d]=iso.slice(1).map(Number);
      else return false;
    }
    if(y<1000||y>9999)return false;
    const date=new Date(y,(m??1)-1,d??1);
    if(m!==undefined&&(date.getMonth()!==m-1||date.getDate()!==d||date.getFullYear()!==y))return false;
    const end=m===undefined?new Date(y,11,31):date;
    return {first:date.getTime(),last:end.getTime(),text:m?date.toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}):String(y)};
  }
  function checkName(){
    if(!state.name.trim())return issue('Enter a name or nickname to get started.','person');
    let a=parseDate(state.birth),b=parseDate(state.death);
    if(a===false||a&&a.first>Date.now())return issue('Enter a valid birth year or date up to today. You can also leave it blank.','birth');
    if(b===false||b&&b.first>Date.now())return issue('Enter a valid year or date of passing up to today, or leave it blank.','death');
    if(a&&b&&a.first>b.last)return issue('Check the dates. The date of passing comes before the birth date.','death');
    return true;
  }
  function nameForm(panel){
    panel.append(el('p','lead','A first name or nickname is enough. Everything else is optional.'),
      field(state,'name','person','Name',{required:true,placeholder:'How should the name appear?'}));
    const row=el('div','dates');
    row.append(field(state,'birth','birth','Born (optional)',{limit:10,placeholder:'Year or MM/DD/YYYY'}));
    if(state.kind!=='living')row.append(field(state,'death','death','Passed away (optional)',{limit:10,placeholder:'Year or MM/DD/YYYY'}));
    panel.append(row,el('p','hint','Use a year like 1948 or a date like 04/15/1948.'));
  }
  function storyForm(panel){
    const guide=button('interview','',()=>render('interview'),'guide');
    const pen=el('span','pen');pen.setAttribute('aria-hidden','true');
    pen.innerHTML='<svg viewBox="0 0 40 40"><path d="M4 36C11 25 18 17 30 9M10 27C11 16 18 5 36 3C35 10 33 15 29 19L23 20L26 22Q20 27 10 27ZM12 35H33M16 20L17 14M21 16H26"/></svg>';
    const words=el('span');
    words.append(el('strong','','The Legacy Interview'),el('small','','Talk or type in ChatGPT to draft a story together.'));
    const arrow=el('span','arrow','›');arrow.setAttribute('aria-hidden','true');guide.append(pen,words,arrow);
    const example=state.kind==='living'?'What moment of your life would you love to revisit?':'What’s one small thing about them that still makes you smile?';
    panel.append(guide,field(state,'story','story','Write or paste a life story',{multi:6,limit:50000,placeholder:example}),
      el('p','hint','You can also use the microphone on your keyboard.'));
    const more=el('details','more');
    more.append(el('summary','','Add a tribute, memories or family notes'),
      field(state,'tribute','tribute','A short tribute',{limit:420,multi:2,placeholder:'A few words beneath the name'}),
      field(state,'memories','memories','Written memories',{multi:4,limit:25000}),
      field(state,'family','family','Family notes',{multi:4,limit:12000,placeholder:'Paste the family tree notes here.'}));
    panel.append(more);
  }
  function readyToMove(){
    if(!state||expire())return false;
    if(media.isRecording())return issue('Stop your recording or close the microphone request before continuing.');
    if(step===0&&!checkName())return false;
    return true;
  }
  function hasNewEvent(){return Object.values(state.event).some(x=>x.trim());}
  function addEvent(show){
    if(!state||expire())return false;
    if(!state.event.title.trim())return issue('Add a title for this moment or clear the unfinished entry.','milestone-title');
    const stamp=parseDate(state.event.when);
    if(stamp===false)return issue('Use a year or a date like 04/15/2012. You can leave it blank.','milestone-date');
    state.events.push({...state.event,stamp});state.event={title:'',when:'',note:''};
    if(show){render();$('event-list').lastElementChild?.scrollIntoView({block:'center'});}
    return true;
  }
  function review(panel){
    const looks=el('div','themes');
    looks.setAttribute('role','group');looks.setAttribute('aria-label','Cover design');
    for(const [key,label] of [['oak','Sunset oak'],['night','Midnight'],['linen','Ivory']]){
      const b=button('',label,()=>{state.theme=key;for(const o of looks.children)o.setAttribute('aria-pressed',String(o===b));},'swatch '+key);
      b.setAttribute('aria-pressed',String(state.theme===key));looks.append(b);
    }
    panel.append(el('h2','subhead','Choose a cover design'),looks);
    const summary=el('div','summary');
    for(let i=0;i<5;i++){
      let text=i===0?state.name.trim():i===1?(state.story.trim()?'Story added':'Add a story'):fields[i]+' · '+media.items(categories[i-2]).length;
      let b=button('',text,()=>move(i),'jump');b.setAttribute('aria-label','Edit '+fields[i]+', '+text);summary.append(b);
    }
    panel.append(el('h2','subhead','Review or edit'),summary);
    const more=el('details','more'); more.id='timeline-form';
    more.open=!!(hasNewEvent()||state.events.length||state.timeline);
    more.append(el('summary','','Add a life timeline (optional)'),
      field(state,'timeline','timeline','Paste or type a timeline',{multi:3,limit:20000,placeholder:'Add the Timeline section from your interview.'}),
      el('h2','subhead','Or add individual moments'));
    const events=el('div','events');events.id='event-list';
    state.events.forEach((ev,i)=>{
      const card=el('div','event');
      card.append(el('strong','',[ev.stamp?.text,ev.title].filter(Boolean).join(' · ')),el('p','lines',ev.note));
      const edit=button('','Edit',()=>{
        if(hasNewEvent())return issue('Add or clear the open moment first.');
        state.event={title:ev.title,when:ev.when,note:ev.note};state.events.splice(i,1);render();$('milestone-title').focus();
      },'inline');
      card.append(edit,button('','Remove',()=>{state.events.splice(i,1);render();},'inline'));events.append(card);
    });
    more.append(events,field(state.event,'title','milestone-title','Title',{placeholder:'A favorite summer'}),
      field(state.event,'when','milestone-date','Year or date (optional)',{limit:10,placeholder:'Year or MM/DD/YYYY'}),
      field(state.event,'note','milestone-note','Memory (optional)',{limit:5000,multi:2}));
    more.append(button('add-event','Add moment',()=>addEvent(true)),button('','Clear entry',()=>{state.event={title:'',when:'',note:''};render();},'inline'));
    panel.append(more);
  }
  function move(index){
    if(!readyToMove())return;
    if(index===6){
      if(hasNewEvent()){$('timeline-form').open=true;if(!addEvent(false))return;}
      render('preview');return;
    }
    step=index;render();
  }
  function render(mode='editor'){
    if(!state||expire())return;
    disposeView();view=mode;
    if(view==='preview'){displayMemorial();return;}
    const page=el('div','paper');
    const bar=el('div','stepbar');
    bar.append(el('span','kicker',kindLabel()),el('span','position','Step '+(step+1)+' of 6'));
    const nav=el('nav','steps');
    nav.setAttribute('aria-label','Quick Start steps');
    fields.forEach((name,i)=>{
      const link=button('',name,()=>{if(i!==step||mode==='interview')move(i);},'step');
      if(i===step)link.setAttribute('aria-current','step');
      nav.append(link);
    });
    page.append(bar,nav);
    if(mode==='interview'){
      page.append(button('back','← Back to story',()=>render(),'inline'),title('The Legacy Interview'));
      const target=el('div','interview');
      page.append(target);
      interview.mount(target,state.kind,()=>{render();$('story')?.focus();});
      showPage(page);return;
    }
    const h=step===0?(state.kind==='living'?'Whose life story are you telling?':'Who are you remembering?'):headings[step];
    page.append(title(h));
    if(step===0)nameForm(page);
    if(step===1)storyForm(page);
    if(step>=2&&step<=4){
      const group=el('div','media-area');page.append(group);
      media.mount(group,categories[step-2]);
      page.append(el('p','hint',step===4?'Keep the originals you care about. A recording made here disappears with this preview.':'Add more in batches. Large files need more memory on your device.'));
    }
    if(step===5)review(page);
    const error=el('p','issue'); error.id='issue'; error.setAttribute('role','alert');
    const controls=el('div','controls');
    controls.append(step===0?button('back','Start over',()=>confirmClear('clear'),'inline'):button('back','← Back',()=>move(step-1),'inline'));
    if(step>0 && step<5)controls.append(button('review','Review now',()=>move(5),'inline'));
    controls.append(button('next',step===5?'View preview':'Continue',()=>move(step+1),'gold'));
    page.append(error,controls);
    if(step<5)page.append(el('p','tiny',step===0?'Once you enter a name, you can jump to any step.':'Optional · Continue to skip this step.'));
    showPage(page);
    if(!state)return;
    work.append(el('p','session','Private preview · Keep this tab open. A refresh or 30 minutes without activity clears it.'));
  }
  function displayMemorial(){
    const page=el('article','memorial');page.id='preview';
    const top=el('div','tools');
    top.append(button('edit','← Edit preview',()=>render(),'inline'),el('span','','Private preview'),
      button('finish','Finish & clear',()=>confirmClear('finish'),'inline'));
    const cover=el('div','cover '+state.theme);
    const living=state.kind==='living';
    const label=el('div','dedication',living?'Living Legacy':'In loving memory');
    cover.append(label);
    const portrait=media.items('photo')[0];
    if(portrait){
      const pic=el('img','portrait');
      pic.alt='Cover portrait';pic.addEventListener('error',()=>pic.remove(),{once:true});pic.src=portrait.url;
      cover.append(pic);
    }else cover.append(el('span','emblem'));
    cover.append(title(state.name.trim()));
    const born=parseDate(state.birth)?.text, died=parseDate(state.death)?.text;
    if(born||died)cover.append(el('p','years',born&&died?born+' – '+died:born?'Born '+born:'Remembered · '+died));
    if(state.tribute.trim())cover.append(el('p','tribute lines',state.tribute.trim()));
    const body=el('div','pages');
    const nav=el('nav','chapters');
    nav.setAttribute('aria-label','Sections in this preview');
    function chapter(label,id){
      const sec=el('section','chapter');
      const h=el('h2','',label);h.tabIndex=-1;h.id=id;
      sec.setAttribute('aria-labelledby',id);sec.append(h);
      nav.append(button('',label,()=>{h.focus({preventScroll:true});sec.scrollIntoView({block:'start'});},'inline'));
      body.append(sec);return sec;
    }
    function textChapter(label,key){
      const text=state[key].trim();
      if(text)chapter(label,'read-'+key).append(el('div','prose lines',text));
    }
    textChapter('Life Story','story');
    if(state.events.length||state.timeline.trim()){
      const section=chapter('Life Timeline','read-timeline');
      if(state.timeline.trim())section.append(el('div','prose lines',state.timeline.trim()));
      const list=el('ol','milestones');
      for(const event of state.events.slice().sort((a,b)=>(a.stamp?.first??Infinity)-(b.stamp?.first??Infinity))){
        const item=el('li');
        if(event.stamp)item.append(el('span','kicker',event.stamp.text));
        item.append(el('h3','',event.title.trim()));
        if(event.note.trim())item.append(el('p','lines',event.note.trim()));
        list.append(item);
      }
      if(list.children.length)section.append(list);
    }
    for(let i=0;i<3;i++){
      const kind=categories[i];
      if(media.items(kind).length)media.preview(chapter(headings[i+2],'read-'+kind),kind);
    }
    textChapter('Written memories','memories');textChapter('Family notes','family');
    if(!body.children.length)body.append(el('p','empty','Your cover is ready. Choose Edit preview to add a story, photographs or a voice memory.'));
    const end=el('div','ending');
    const finish=button('finish-bottom','Finish & clear preview',()=>confirmClear('finish'),'gold');
    end.append(el('h2','',living?'Your story continues.':'A memory worth keeping.'),
      el('p','','This preview is temporary. Finishing clears everything here. Your original files stay on your device.'),
      finish,button('edit-bottom','Keep editing',()=>render(),'inline'));
    page.append(top,cover);
    if(nav.children.length>1)page.append(nav);
    page.append(body,end);showPage(page);
    $('clear').hidden=true;
  }
})();
