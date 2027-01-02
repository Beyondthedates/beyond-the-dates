'use strict';
const API='https://cdsheejmzxkegauaolib.supabase.co';
const KEY='sb_publishable_6IhwbOS6dgVi_TWIsfXmQw_08vU-vc_';
const RETURN='https://beyondthedates.life/qa-activate.html';
const client=window.supabase?.createClient(API,KEY,{auth:{storageKey:'btd-isolated-qa-session',flowType:'implicit',detectSessionInUrl:true,persistSession:true,autoRefreshToken:true}});
const root=document.getElementById('app'),status=document.getElementById('status'),account=document.getElementById('account');
const privateViews=new Set(),editorGalleries=new WeakMap();
const savedFileRows=new WeakMap();
let epoch=0, busy=false, policy=null, recovery=location.hash.includes('type=recovery'), urls=[];
function el(tag,text,attrs={}) {const e=document.createElement(tag);if(text!==null&&text!==undefined)e.textContent=text;for(const [k,v] of Object.entries(attrs)){if(k==='class')e.className=v;else if(k==='hidden')e.hidden=v;else e.setAttribute(k,String(v));}return e;}
function button(title,click,cls=''){const b=el('button',title,{type:'button',class:cls});b.addEventListener('click',click);return b;}
function say(message){status.textContent=message||'';}
function clear(){activityView=null;for(const dispose of privateViews)dispose();for(const u of urls)URL.revokeObjectURL(u);urls=[];root.replaceChildren();account.replaceChildren();}
function panel(title,description){const s=el('section',null,{class:'panel'});s.append(el('h2',title));if(description)s.append(el('p',description,{class:'muted'}));root.append(s);return s;}
// Direct date typing avoids month/year scrolling on phones; saved value stays ISO.
function typedDateISO(raw){
 const s=String(raw||'').trim();if(!s)return '';
 let y,m,d;const iso=s.match(/^(\d{4})-(\d{2})-(\d{2})$/),us=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/),digits=s.match(/^(\d{2})(\d{2})(\d{4})$/);
 if(iso)[y,m,d]=iso.slice(1).map(Number);else if(us||digits){const v=(us||digits).slice(1).map(Number);[m,d,y]=v;}else return null;
 if(y<1||y>9999||m<1||m>12||d<1)return null;
 const days=[31,(y%4===0&&(y%100!==0||y%400===0))?29:28,31,30,31,30,31,31,30,31,30,31];
 if(d>days[m-1])return null;
 return String(y).padStart(4,'0')+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
}
function displayTypedDate(raw){
 const v=typedDateISO(raw);return v?v.slice(5,7)+'/'+v.slice(8,10)+'/'+v.slice(0,4):String(raw||'');
}
// Format stored calendar dates directly. Only timestamps represent an instant in a time zone.
function lifeDates(record){
 return [record.birth_date,record.death_date].filter(Boolean).map(displayTypedDate).join(' – ');
}
function directDateInput(label,options={}){
 const input=el('input',null,{...options,type:'text',inputmode:'numeric',placeholder:'MM/DD/YYYY',maxlength:'10',autocomplete:'off',class:'btd-date-input'});
 const native=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');
 const raw=()=>native.get.call(input);
 const validDate=()=>{const v=raw();input.setCustomValidity(v&&typedDateISO(v)===null?'Enter a valid month, day and four-digit year (MM/DD/YYYY).':'');};
 Object.defineProperty(input,'value',{configurable:true,get(){const s=raw();return typedDateISO(s)??s;},set(v){native.set.call(input,displayTypedDate(v));validDate();}});
 input.addEventListener('input',()=>{
  const before=raw(),caret=input.selectionStart??before.length;
  if(typedDateISO(before)&&/[-/.]/.test(before)){native.set.call(input,displayTypedDate(before));}
  else if(!/[A-Za-z]/.test(before)){
   const count=before.slice(0,caret).replace(/\D/g,'').length,ds=before.replace(/\D/g,'').slice(0,8);
   const formatted=ds.slice(0,2)+(ds.length>2?'/'+ds.slice(2,4):'')+(ds.length>4?'/'+ds.slice(4):'');
   native.set.call(input,formatted);let pos=0,n=0;while(pos<formatted.length&&n<count){if(/\d/.test(formatted[pos]))n++;pos++;}try{input.setSelectionRange(pos,pos);}catch{}
  }
  validDate();
 });
 input.addEventListener('blur',()=>{const v=typedDateISO(raw());if(v)native.set.call(input,displayTypedDate(v));validDate();});
 const hint=el('small','Type month, day, and four-digit year — e.g. 01/15/1917.',{class:'btd-password-help'});label.append(input,hint);
 queueMicrotask(()=>input.form?.addEventListener('reset',()=>setTimeout(validDate,0)));
 return input;
}
function field(form,name,type,options={}){const l=el('label',name);if(type==='date'){const input=directDateInput(l,options);form.append(l);return input;}const input=el(type==='textarea'?'textarea':'input',null,type==='textarea'?options:{type,...options});l.append(input);form.append(l);return input;}

function passwordControl(input,isNew){
 const helper=el('small',isNew?'Password must be at least 12 characters.':'New passwords must be at least 12 characters. Enter your existing password to sign in.',{class:'btd-password-help'});
 const id='password-help';helper.id=id;input.setAttribute('aria-describedby',id);
 input.parentElement.append(helper);
 const toggle=button('Show password',()=>{const visible=input.type==='password';input.type=visible?'text':'password';toggle.textContent=visible?'Hide password':'Show password';toggle.setAttribute('aria-pressed',String(visible));},'secondary btd-password-toggle');
 toggle.setAttribute('aria-pressed','false');input.parentElement.after(toggle);
}
function normalizeActivationCode(value){return value.normalize('NFKC').replace(/[\s\p{Dash_Punctuation}\u2212]/gu,'').toUpperCase();}
function check(form,name){const l=el('label',null,{class:'check'});const input=el('input',null,{type:'checkbox',required:'required'});l.append(input,el('span',name));form.append(l);return input;}
function formFor(parent,title,fn){const form=el('form');const b=el('button',title,{type:'submit'});parent.append(form);form.addEventListener('submit',e=>{e.preventDefault();run(async mark=>{await fn(mark);});});return {form,submit:()=>form.append(b)};}
function valid(mark){return mark===epoch;}
async function run(fn){if(busy)return;busy=true;say('');const mark=epoch;const controls=[...root.querySelectorAll('button'),...account.querySelectorAll('button')];controls.forEach(b=>b.disabled=true);try{await fn(mark);}catch(e){if(valid(mark))say(e?.message||'Something went wrong. Please try again.');}finally{busy=false;controls.forEach(b=>b.disabled=false);run.whenIdle?.();}}
async function rpc(name,params={}){const {data,error}=await client.rpc('btd_private_'+name,params);if(error)throw Error('Unable to complete this request. Please try again or contact support.');return data;}
function policyList(parent,withChecks=false){
 const labels={terms:'Terms of service',privacy:'Privacy policy',preservation:'Preservation policy',liability:'Service limitations'};
 const checks={};for(const k of Object.keys(labels)){const details=el('details');details.append(el('summary',labels[k]+' · '+policy[k].version),el('p',policy[k].body,{class:'agreement'}));parent.append(details);if(withChecks) checks[k]=check(parent,'I have read and '+(k==='privacy'?'acknowledge':'accept')+' the '+labels[k].toLowerCase()+'.');}return checks;
}
function unavailable(){clear();const p=panel('Your gift activation is being prepared.','Your printed card has brought you to the right place. Please keep the card until Beyond the Dates confirms your gift is ready. No payment or personal information is needed here.');const list=el('ol');for(const s of ['Scan your card','Create your account','Verify your email','Enter your private activation code'])list.append(el('li',s));p.append(list);}
function renderAuth(mode='signin',initialEmail=''){clear(); const signup=mode==='signup',reset=mode==='reset';const p=panel(signup?'Create your account':reset?'Recover your password':'Sign in','Use your own email address. Your memorial starts private. After activation, Quick Start will guide you through saving your first memories.');
 const {form,submit}=formFor(p,signup?'Create account':reset?'Send recovery email':'Sign in',async mark=>{
  const emailValue=email.value.trim();let result;
  if(signup){if(pw.value.length<12)throw Error('Password must be at least 12 characters.');result=await client.auth.signUp({email:emailValue,password:pw.value,options:{emailRedirectTo:RETURN}});pw.value='';if(!valid(mark))return;if(result.error)throw Error('Account creation was not completed. Check your details or use sign in / password recovery.');renderAuth('signin',emailValue);say('Check your inbox or spam folder for the email from Beyond the Dates. Tap “VERIFY MY EMAIL” and continue on the page that opens. Sign in only if asked. Then set up your keepsake or accept your family invitation.');}
  else if(reset){result=await client.auth.resetPasswordForEmail(emailValue,{redirectTo:RETURN});if(!valid(mark))return;if(result.error)throw Error('Recovery request could not be sent. Try again later.');renderAuth('signin',emailValue);say('If an eligible account exists, check your email for recovery instructions.');}
  else{result=await client.auth.signInWithPassword({email:emailValue,password:pw.value});pw.value='';if(!valid(mark))return;if(result.error)throw Error('Sign-in failed. Confirm your email, check your password, or use password recovery.');await boot();}
 });
 const email=field(form,'Email address','email',{autocomplete:'email',required:true,maxlength:254});email.value=initialEmail;
 let pw;if(!reset){pw=field(form,'Password','password',{autocomplete:signup?'new-password':'current-password',required:true,minlength:signup?12:1,maxlength:128});passwordControl(pw,signup);}
 if(signup){const notice=el('details');notice.append(el('summary','Read privacy policy'),el('p',policy.privacy.body,{class:'agreement'}));form.append(notice);check(form,'I have read the privacy policy.');}
 submit();p.append(el('div',null,{class:'actions'}));const actions=p.lastChild;if(!signup)actions.append(button('Create an account',()=>renderAuth('signup',email.value),'secondary'));if(mode!=='signin')actions.append(button('Back to sign in',()=>renderAuth('signin',email.value),'secondary'));if(!reset)actions.append(button('Forgot password',()=>renderAuth('reset',email.value),'secondary'));
 if(!signup&&!reset){const btn=button('Resend verification email',()=>run(async mark=>{if(!email.reportValidity())return;const {error}=await client.auth.resend({type:'signup',email:email.value.trim(),options:{emailRedirectTo:RETURN}});if(valid(mark))say(error?'Verification email could not be sent. Please wait before trying again.':'If verification is needed, check your email.');}),'secondary');actions.append(btn);}
}
function signout(){notificationPending=false;alertGifts=null;epoch++;clear();say('Signing out…');client.auth.signOut({scope:'local'}).then(({error})=>{if(error){say('Sign out could not be confirmed; close this tab on a shared device.');return;}boot();});}
function addAccount(){account.append(button('Sign out',signout,'secondary'));}
function renderRecovery(){clear();const p=panel('Choose a new password','Use a new, unique password.');const {form,submit}=formFor(p,'Update password',async mark=>{if(pw.value.length<12)throw Error('Password must be at least 12 characters.');const {error}=await client.auth.updateUser({password:pw.value});pw.value='';if(error)throw Error('Password update unsuccessful. Restart recovery.');if(!valid(mark))return;recovery=false;await client.auth.signOut({scope:'local'});await boot();say('Password updated. Sign in with your new password.');});const pw=field(form,'New password','password',{required:true,minlength:12,maxlength:128,autocomplete:'new-password'});passwordControl(pw,true);submit();}
const QA_DRAFT_NAME='TEST — Keepsake setup in progress';
const keepsakeKinds=['remembrance','living'];
const kindNames={remembrance:'In memory of someone',living:'Living Legacy'};
const onboardingKinds=new Map();
const isLiving=id=>onboardingKinds.get(id)==='living';
async function getOnboardingKind(id){const {data,error}=await client.rpc('btd_onboarding_get_kind',{p_mid:id});if(error)throw Error('Could not load keepsake type. Please try again.');return keepsakeKinds.includes(data)?data:null;}
async function setOnboardingKind(id,kind){const {data,error}=await client.rpc('btd_onboarding_set_kind',{p_mid:id,p_kind:kind});if(error||data!==true)throw Error('Could not save this keepsake type. A Living Legacy cannot have a date of passing.');onboardingKinds.set(id,kind);return kind;}
function kindChoices(parent,selected,handler){
 const group=el('div',null,{class:'btd-kind-choices','aria-label':'Choose keepsake type'});
 for(const [kind,title,desc] of [['remembrance','In memory of someone','Honor a loved one who has passed away.'],['living','Living Legacy','Preserve your own life story, or the story of someone still living.']]){
 const b=button('',()=>handler(kind),'secondary btd-kind-choice');b.setAttribute('aria-pressed',String(selected===kind));b.append(el('strong',title),el('span',desc));group.append(b);
 }parent.append(group);
}
function renderClaim(kind=null){clear();addAccount();
 if(!keepsakeKinds.includes(kind)){document.querySelector('.hero h1').textContent='Your keepsake';const p=panel('Whose story will you tell?','Choose what your keepsake will open. You’ll enter the code from your card next, then add names and dates in Quick Start.');kindChoices(p,null,renderClaim);p.append(el('p','Both choices start private. Your memories are published only when you choose.',{class:'muted'}));return;}
 const p=panel('Activate your keepsake','Enter the one-time code on the activation card inside your box. Your Signature gift includes 500 MB and the first year of preservation from activation. After activation, Quick Start will ask for the person’s name and dates.');p.append(el('p',kindNames[kind],{class:'btd-kind-selected'}),button('Change keepsake type',()=>renderClaim(),'secondary'));

 const {form,submit}=formFor(p,'Activate keepsake',async mark=>{
  const a={backup_acknowledged:backup.checked,terms_accepted:checks.terms.checked,privacy_acknowledged:checks.privacy.checked,preservation_accepted:checks.preservation.checked,liability_accepted:checks.liability.checked};
  for(const k of ['terms','privacy','preservation','liability'])a[k+'_version']=policy[k].version;
  const cleaned=normalizeActivationCode(code.value);if(!/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{16}$/.test(cleaned))throw Error('Enter all 16 letters and numbers from your activation card. Dashes and spaces are optional.');const {data:result,error:claimError}=await client.rpc('btd_onboarding_claim',{p_code:cleaned,p_kind:kind,p_agreements:a});if(claimError)throw Error('Unable to activate your keepsake. Please try again.');code.value='';
  if(!valid(mark))return;if(!result?.success)throw Error('Gift activation is unavailable. Verify the code, confirm your purchase with Beyond the Dates and try again later.');say('Your private keepsake is ready.');onboardingKinds.set(result.memorial_id,kind);quickStartNew.add(result.memorial_id);await showMemorial(result.memorial_id);
 });
 const code=field(form,'Private activation code','text',{maxlength:48,autocomplete:'off',autocapitalize:'characters',spellcheck:'false',required:true});const codeHelp=el('small','Find the 16 letters and numbers on the activation card in your box. Your email link only verifies your account. Dashes and spaces are optional.',{class:'btd-password-help',id:'activation-code-help'});code.setAttribute('aria-describedby','activation-code-help');code.parentElement.append(codeHelp);
 const checks=policyList(form,true);const backup=check(form,'I understand that Beyond the Dates should not be the only copy of irreplaceable photos, videos, recordings and memories. I should keep independent copies of my originals. The same-provider recovery copy is not an independent disaster backup. This acknowledgment is not a waiver of my rights.');submit();
}
function formatBytes(bytes){return (Number(bytes||0)/1048576).toFixed(1)+' MB';}
const noticeLabels={30:'Renewal due in 30 days',7:'Renewal due in 7 days',0:'Preservation renewal is due','-30':'Renewal 30 days overdue','-60':'Renewal 60 days overdue','-83':'Suspension in 7 days','-90':'Memorial editing suspended','-335':'Retention review in 30 days','-358':'Retention review in 7 days'};
function preservationDate(v){
 if(!v)return '';
 if(/^\d{4}-\d{2}-\d{2}$/.test(v))return displayTypedDate(v);
 return new Date(v).toLocaleDateString('en-US',{month:'2-digit',day:'2-digit',year:'numeric'});
}
function showPreservation(life){if(life.state==='active')return;
 const p=panel(life.can_edit?'Preservation renewal overdue':'Preservation recovery access',life.can_edit?'You may still edit during the 90-day grace period.':'Editing and new uploads are suspended. You can sign in, view and download your existing memories without a renewal payment.');
 p.append(el('p','Editing suspension: '+preservationDate(life.suspend_at)),el('p','Earliest retention review: '+preservationDate(life.review_after)),el('p','No automatic deletion or charge. Renewal restores editing on this same memorial. Contact us to renew in person or request additional retention time.'),el('a','Contact support',{href:'mailto:support@beyondthedates.life'}));
}
function renderMediaFiles(media,d,mark){
 const files=d.media||[];if(!files.length&&!d.id)return;
 const gallery=privateGallery(media,mark,files,d.media_details||[]);
 editorGalleries.set(media,gallery);
 for(const item of files){
  const row=gallery.card(item);
  savedFileRows.set(row,item);
  media.append(row);
 }
}
function renderRecoveryMemorial(d,mark){const p=panel('Your saved memories','Download your written memories and each original media file. Keep these copies somewhere safe.');
 p.append(el('p',lifeDates(d)),el('p',d.biography||''));
 const entries=(d.entries||[]).map(({kind,title,details,event_date})=>({kind,title,details,event_date}));
 for(const e of entries){const r=el('div',null,{class:'row'});r.append(el('strong',e.title),el('p',[e.kind,displayTypedDate(e.event_date),e.details].filter(Boolean).join(' · ')));p.append(r);}
 const content={name:d.full_name,birth_date:d.birth_date,death_date:d.death_date,biography:d.biography,entries};
 const url=URL.createObjectURL(new Blob([JSON.stringify(content,null,2)],{type:'application/json'}));urls.push(url);p.append(el('a','Download written memories',{href:url,download:'memorial-written-memories.json'}));
 const m=panel('Photos, videos and voice recordings','Choose Save a copy beneath a memory to keep the original on your device.');renderMediaFiles(m,d,mark);p.append(button('Download complete memorial ZIP',()=>run(stamp=>downloadMemorialArchive(d.id,stamp))));
}
// A broader service worker can also match this URL. Only use the TEST dashboard registration.
function isTestPushRegistration(reg){
 return reg?.scope===new URL('/qa-activate.html',location.origin).href &&
  reg.active?.scriptURL===new URL('/qa-worker.js',location.origin).href;
}
async function testPushSubscription(reg){
 if(!reg)return null;
 if(!isTestPushRegistration(reg))throw Error('Could not verify this TEST dashboard. Refresh the page and try again.');
 return reg.pushManager.getSubscription();
}
function pushHelp(){
 return 'This browser does not currently support push notifications. On Android, open this dashboard in Chrome and check site permissions. On iPhone, add the site to your Home Screen and open it there.';
}
async function reminderPreferences(giftsPanel,mark){try{const data=await rpc('delivery_preferences_get');if(!valid(mark)||!root.contains?.(giftsPanel))return;const p=panel('Preservation reminders','In-app reminders are always retained. Optional email and device notices may be enabled or disabled by you.');
 const email=el('p',data.email_available?(data.email_enabled?'Email reminders enabled':'Email reminders disabled'):'Email delivery is not available yet.');p.append(email);
 if(data.email_available)p.append(button(data.email_enabled?'Turn off email reminders':'Turn on email reminders',()=>run(async m=>{await rpc('delivery_email_set',{p_enabled:!data.email_enabled});if(valid(m))await boot();}),'secondary'));
 if(!data.push_available){p.append(el('p','Device reminders are not available yet.'));return;}
 if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){p.append(el('p',pushHelp()));return;}
 const k=await rpc('customer_push_key');if(!valid(mark)||!root.contains?.(giftsPanel)||!k?.public_key)return;
 const push=button('Enable device reminders',()=>{const permission=Notification.requestPermission();run(async m=>{if(await permission!=='granted')throw Error('Notifications were not allowed on this device.');await navigator.serviceWorker.register('/qa-worker.js',{scope:'/qa-activate.html'});const registration=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Device reminder setup timed out. Please retry.')),10000))]);if(!isTestPushRegistration(registration))throw Error('Could not verify this TEST dashboard. Refresh the page and try again.');let sub=await registration.pushManager.getSubscription();
 if(!sub){const key=k.public_key.replace(/-/g,'+').replace(/_/g,'/');const bytes=Uint8Array.from(atob(key+'='.repeat((4-key.length%4)%4)),c=>c.charCodeAt(0));sub=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes});}
 // Preservation shares this registration with other memorials and visitor alerts.
 const j=sub.toJSON();await rpc('delivery_push_set',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_enabled:true});if(valid(m)){say('Device reminders enabled.');await boot();}});},'secondary');p.append(push);
 p.append(button('Turn off reminders on this device',()=>run(async m=>{const registration=await navigator.serviceWorker.getRegistration('/qa-activate.html');const sub=await testPushSubscription(registration);if(!sub){say('No current subscription on this device.');return;}const j=sub.toJSON();await rpc('delivery_push_set',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_enabled:false});if(valid(m)){say('Device reminders disabled.');await boot();}}),'secondary'));
 }catch{/* optional provider configuration must not prevent memorial recovery */}}
function renderChoices(gifts){clear();addAccount();const p=panel('Your memorials');p.setAttribute('data-owner-list','');for(const g of gifts){const row=el('div',null,{class:'row'});row.append(el('strong',g.name),el('p','Preservation through '+preservationDate(g.preservation_until),{class:'muted'}),button('Open memorial',()=>run(()=>showMemorial(g.memorial_id))));p.append(row);}p.append(button('Activate another gift',renderClaim,'secondary'));
 const mark=epoch;reminderPreferences(p,mark);client.rpc('btd_private_my_preservation_notices').then(({data,error})=>{if(!valid(mark)||!Array.isArray(data)||error||!data.length)return;const section=panel('Preservation reminders','Renewals are arranged in person; no automatic charges.');for(const n of data){const row=el('div',null,{class:'row'});const gift=gifts.find(g=>g.memorial_id===n.memorial_id);row.append(el('strong',gift?.name||'Your memorial'),el('p',noticeLabels[n.milestone_days]||'Preservation reminder'),el('p','Preservation through '+preservationDate(n.preservation_until)));if(!n.read_at)row.append(button('Mark as read',()=>run(async m=>{const result=await rpc('read_preservation_notice',{p_notice:n.id});if(result?.read&&valid(m)){await boot();say('Reminder marked as read.');}}),'secondary'));section.append(row);}}).catch(()=>{});
}
// Use the same order as the saved cards, even when only some files can be shared.
const selectorMedia=new WeakMap();
function selectorTitles(files,available,details=[]){
 const ids=new Set(files.map(m=>m.id));
 const order=[...files,...available.filter(m=>!ids.has(m.id))];
 const titles=new Map();
 for(const photo of order.filter(m=>m.kind==='photo')){
  const label=mediaName(photo,order,details);
  titles.set(label,(titles.get(label)||0)+1);
 }
 return item=>{
  const number=mediaName(item,order),name=mediaName(item,order,details);
  if(name===number||(item.kind==='photo'&&titles.get(name)===1))return name;
  return number+' · '+name;
 };
}
async function showMemorial(id){const mark=epoch;const life=await rpc('preservation_access',{p_memorial:id});const d=await rpc('editor',{p_memorial:id});if(!valid(mark))return;if(!d?.id||d.id!==id||typeof life?.can_edit!=='boolean'||!life.can_retrieve)throw Error('Memorial access unavailable.');
 if(life.can_edit&&!onboardingKinds.has(id)){
  try{const mode=await getOnboardingKind(id);if(mode)onboardingKinds.set(id,mode);}catch{}
  if(!valid(mark))return;
 }
 clear();addAccount();const nav=panel(d.full_name,life.can_edit?'Checking visitor access…':'Visitor access unconfirmed · Signature gift');nav.append((()=>{const info=el('p',null,{class:'muted'});info.append(el('span','Storage '+btdCapLabel(d.storage_used)+' of '+btdCapLabel(d.storage_limit),{'data-btd-cap-label':''}),' · Preservation through '+preservationDate(d.preservation_until));return info;})(),button('Your memorials',()=>run(boot),'secondary'));
 showPreservation(life);if(!life.can_edit){renderRecoveryMemorial(d,mark);return;}
 const story=panel('Life story');const sf=formFor(story,'Save life story',async mark=>{await rpc('save_story',{p_memorial:id,p_name:name.value.trim(),p_birth:birth.value||null,p_death:death.value||null,p_biography:bio.value});if(valid(mark)){await showMemorial(id);say('Life story saved.');}});
 const name=field(sf.form,'Full name','text',{required:true,maxlength:200});name.value=d.full_name;const birth=field(sf.form,'Birth date','date');birth.value=d.birth_date||'';const death=field(sf.form,'Date of passing','date');death.value=d.death_date||'';if(isLiving(id))death.parentElement.remove();const bio=field(sf.form,'Biography','textarea',{rows:7,maxlength:50000});bio.value=d.biography||'';sf.submit();
 const entries=d.entries||[];
 for(const [kind,title,labelText] of [['timeline','Timeline','Milestone'],['family','Family','Family member'],['memory','Written memories','Memory title']]){
  const p=panel(title);for(const e of entries.filter(e=>e.kind===kind)){const row=el('div',null,{class:'row'});row.append(el('strong',e.title),el('p',[displayTypedDate(e.event_date),e.details].filter(Boolean).join(' · ')));row.append(button('Edit',()=>{entryId=e.id;entryTitle.value=e.title;entryDetails.value=e.details||'';if(dt)dt.value=e.event_date||'';cancel.hidden=false;entryTitle.focus();},'secondary'),button('Remove',()=>{if(!confirm('Remove this entry?'))return;run(async mark=>{await rpc('remove_entry',{p_memorial:id,p_id:e.id});if(valid(mark)){await showMemorial(id);say(kind==='family'?'Family member removed from saved entries. Review and publish the updated public family tree.':'Entry removed.');}});},'secondary'));p.append(row);}
  let entryId=null;
  const ef=formFor(p,'Save '+labelText.toLowerCase(),async mark=>{
   const when=dt?.value||null;
   const result=await rpc('save_entry',{p_memorial:id,p_id:entryId,p_kind:kind,p_title:entryTitle.value,p_details:entryDetails.value,p_event_date:when});
   if(!valid(mark))return;
   if(kind==='timeline'&&result?.saved!==true)throw Error('We couldn’t confirm that save. Check your saved milestones before trying again.');
   await showMemorial(id);
   if(!valid(mark))return;
   if(kind==='timeline'){
    say('Milestone '+(entryId?'updated':'saved')+(when?' for '+displayTypedDate(when):'')+'. Add another or tap Review and publish timeline. Visitors won’t see this change until you publish.');
    return;
   }
   say(kind==='family'?'Family member saved. Review the public family tree to publish your changes.':'Entry saved.');
  });
  const entryTitle=field(ef.form,labelText,'text',{required:true,maxlength:200});let dt;if(kind==='timeline')dt=field(ef.form,'Date (optional)','date');const entryDetails=kind==='family'?familyRelationshipField(ef.form,d.full_name):field(ef.form,'Details','textarea',{rows:3,maxlength:10000});ef.submit();const cancel=button('Cancel editing',()=>{entryId=null;ef.form.reset();cancel.hidden=true;const heading=ef.form.querySelector('h3');if(heading)heading.textContent='Add '+labelText.toLowerCase();if(kind==='timeline')ef.form.querySelector('.btd-milestone-hint').textContent=milestoneHint;},'secondary');cancel.hidden=true;ef.form.append(cancel);
 }
 const media=panel('Photos, videos and voice recordings','Upload individual files up to 50 MB. Keep backup copies of your originals.');
 const mf=formFor(media,'Upload file',async mark=>{
  const selected=file.files?.[0];file.disabled=true;
  let result;
  try{result=await ownerUploadFile(id,selected,null,say,file,d.media,editorGalleries.get(media));}
  finally{file.disabled=false;}
  file.value='';
  if(result.duplicate===true)return showExistingMedia(id,result.id,mark,file);
  await refreshAfterContribution(mark,()=>showMemorial(id),result.anotherCopy?'Another copy was saved privately. Your earlier file is unchanged.':'File uploaded and saved privately.');
 });
 const file=field(mf.form,'Choose file','file',{required:true,accept:'image/jpeg,image/png,image/webp,image/heic,image/heif,image/gif,video/mp4,video/quicktime,video/webm,audio/mpeg,audio/mp4,audio/wav,audio/aac,audio/ogg,audio/webm,.heic,.heif,.mov,.m4a'});mf.submit();
 btdWatchFileSpace(file,id);
 renderMediaFiles(media,d,mark);
 selectorMedia.set(media,{files:d.media||[],details:[],name:d.full_name,hasDates:!!(d.birth_date||(!isLiving(id)&&d.death_date)),
  hasStory:!!d.biography?.trim(),milestones:entries.filter(e=>e.kind==='timeline').length});
 const privatePanel=panel('Privacy & backups','Checking visitor access…');const a=el('a','Contact support',{href:'mailto:support@beyondthedates.life'});privatePanel.append(a);
}
// A push contains no customer or memorial identifier. Only use verified owner
// choices, keep the request through sign-in, and never auto-open a shared gift.
let notificationPending=false, alertGifts=null, activityView=null;
function takeNotificationHash(){
 if(location.hash!=='#notifications')return;
 notificationPending=true;
 try{history.replaceState(history.state,'',location.pathname+location.search);}catch{}
}
function focusActivity(el){
 if(!el?.isConnected)return;
 el.setAttribute('tabindex','-1');
 el.focus({preventScroll:true});
 el.scrollIntoView({block:'start',behavior:'instant'});
}
let quickRefreshEpoch=null;
function routeNotification(){
 if(!notificationPending||busy||recovery||quickRefreshEpoch===epoch||!alertGifts||document.querySelector('dialog[open]'))return;
 notificationPending=false;
 const gifts=alertGifts;
 if(!gifts.length){say('No owned memorials are available for notifications on this account.');return;}
 const open=gift=>{
  if(activityView?.id===gift.memorial_id&&activityView.live()){activityView.open();return;}
  if(!root.querySelector('[data-owner-list]')&&!confirm('Opening notifications will close this screen and discard unsaved changes. Continue?'))return;
  run(async mark=>{
   await showMemorial(gift.memorial_id);
   if(!valid(mark))return;
   if(activityView?.id===gift.memorial_id&&activityView.live())activityView.open();
   else say('Notifications are unavailable for this memorial.');
  });
 };
 if(gifts.length===1){open(gifts[0]);return;}
 // The phone may have alerts enabled for several memorials. Ask instead of guessing.
 root.querySelector('[data-inbox-picker]')?.remove();
 const picker=el('section',null,{class:'panel','data-inbox-picker':'true'});
 const title=el('h2','Which memorial’s notifications would you like to see?');
 picker.append(title);
 for(const gift of gifts)picker.append(button('Open notifications for '+gift.name,()=>{picker.remove();open(gift);}));
 picker.append(button('Cancel',()=>picker.remove(),'secondary'));
 root.prepend(picker);focusActivity(title);
}
function resumeActivity(){
 if(!busy&&document.visibilityState!=='hidden'&&activityView?.live())activityView.resume();
}
run.whenIdle=routeNotification;
takeNotificationHash();
window.addEventListener('hashchange',()=>{takeNotificationHash();routeNotification();});
window.addEventListener('pageshow',resumeActivity);
document.addEventListener('visibilitychange',resumeActivity);
document.addEventListener('close',routeNotification,true);
if('serviceWorker' in navigator){
 const worker=new URL('/qa-worker.js',location.href);
 navigator.serviceWorker.addEventListener('message',e=>{
  if(e.source?.scriptURL!==worker.href||e.origin&&e.origin!==location.origin)return;
  if(e.data?.type==='btd-qa-open-notifications'){
   e.ports?.[0]?.postMessage(true);
   notificationPending=true;routeNotification();
  }else if(e.data?.type==='btd-qa-activity-changed')resumeActivity();
 });
 // Update only an existing TEST worker, without prompting for permission.
 navigator.serviceWorker.getRegistration('/qa-activate.html').then(reg=>{
  if(isTestPushRegistration(reg))return reg.update();
 }).catch(()=>{});
}

async function boot(){
 alertGifts=null;const mark=++epoch;clear();say('Checking gift availability…');
 try{if(!client)throw Error('Unavailable');const gate=await rpc('gift_status');if(!valid(mark))return;if(!gate?.enabled){unavailable();say('');return;}policy=await rpc('policy_bundle');if(!valid(mark))return;if(!['terms','privacy','preservation','liability'].every(k=>typeof policy?.[k]?.body==='string'&&policy[k].body.length>=50&&typeof policy[k].version==='string'))throw Error('Policies unavailable');
 if(recovery){renderRecovery();say('');return;}const {data,error}=await client.auth.getUser();if(!valid(mark))return;if(error||!data?.user){renderAuth();say('');return;}if(!data.user.email_confirmed_at||data.user.is_anonymous){renderAuth();say('Verify your email before continuing.');return;}
 const gifts=await rpc('my_gifts');if(!valid(mark))return;if(!Array.isArray(gifts))throw Error('Account status unavailable'); let shares=null;
 try{
  const {data:rows,error:shareError}=await client.rpc('btd_collab_my_access');
  if(!shareError&&Array.isArray(rows))shares=rows;
 }catch{/* Keep owned memorials available while shared access is unavailable. */}
 if(!valid(mark))return;
 alertGifts=gifts;
 if(gifts.length||shares===null||shares.length)renderChoices(gifts,shares||[]);
 else renderClaim();
 if(shares===null){
  const warning=panel('Shared memorials & invitations','We couldn’t load your invitations and shared memorials. Check your connection and try again.');
  warning.setAttribute('role','alert');
  warning.append(button('Retry invitations',()=>run(boot),'secondary'));
 }
 say('');routeNotification();
 }catch{if(valid(mark)){unavailable();say('');}}
}
client?.auth.onAuthStateChange((event)=>{if(event==='PASSWORD_RECOVERY'){recovery=true;setTimeout(boot,0);}else if(event==='SIGNED_OUT'){notificationPending=false;alertGifts=null;setTimeout(boot,0);}});
boot();

// Use one visitor status for the entire dashboard. A new dashboard always gets a fresh read.
const publicationViews=new WeakMap();
const accessUnknown='We couldn’t confirm visitor access. Your memorial may still be public. Refresh to check again or contact support.';
async function readPublication(id){
 try{
  const {data,error}=await client.rpc('btd_pilot_my_publication',{p_memorial_id:id});
  if(!error&&typeof data?.published==='boolean')return data;
 }catch{}
 return null;
}
function makePrivateButton(view){
 return button('Make memorial private',()=>run(async mark=>{
  if(!confirm('Make the visitor memorial private? Your saved memories remain in your account.'))return;
  await changePublication(view,mark);
 }),'secondary');
}
async function changePublication(view,mark,selection){
 const {id,privacy,pub,header,note,statusLine}=view;
 if(!valid(mark)||!privacy.isConnected)return;
 const publishing=!!selection;
 const labels=[header,note,statusLine].filter(Boolean).map(node=>[node,node.textContent]);
 const links=[...root.querySelectorAll('.btd-owner-head a[href*="?device="],[data-section="settings"] a[href*="?device="],[data-section="publish"] a[href*="?device="]')].map(a=>[a,a.href,a.style.display]);
 for(const [node] of labels)node.textContent='Checking visitor access…';
 for(const [a] of links){a.removeAttribute('href');a.style.display='none';}
 let confirmed=false;
 try{
  const result=await (publishing?client.rpc('btd_parity_publish_design',selection):client.rpc('btd_pilot_unpublish',{p_memorial_id:id}));
  confirmed=!result.error&&result.data===true;
 }catch{}
 if(!valid(mark)||!privacy.isConnected)return;
 const warning=publishing?'We couldn’t confirm publication. Review visitor access before sharing the link.':'We couldn’t confirm the change to private. Check visitor access before trying again.';
 if(!confirmed){
  // Keep unsaved choices when a failed request leaves visitor access unchanged.
  const latest=await readPublication(id);
  if(!valid(mark)||!privacy.isConnected)return;
  if(latest&&latest.published===pub.published&&latest.device===pub.device){
   for(const [node,text] of labels)node.textContent=text;
   for(const [a,href,display] of links){a.href=href;a.style.display=display;}
   say(warning);return;
  }
 }
 if(confirmed&&publishing)memorialSections.set(id,'home');
 let latest;
 try{latest=await showMemorial(id);}catch{}
 if(!valid(mark))return;
 if(!latest){
  // The editor itself may have failed to refresh, leaving the previous view mounted.
  if(privacy.isConnected)for(const [node] of labels)node.textContent=accessUnknown;
  say(accessUnknown);return;
 }
 if(!confirmed||latest.published!==publishing){say(warning);return;}
 if(!publishing){say('Memorial is now private.');return;}
 const shared=new Set(Array.isArray(latest.selected_photo_ids)?latest.selected_photo_ids:[]);
 if(!Array.isArray(latest.selected_photo_ids)||shared.size!==selection.p_photos.length||selection.p_photos.some(id=>!shared.has(id))||
    (latest.cover_photo_id||null)!==selection.p_cover||(!selection.p_story&&latest.include_story)||(!selection.p_timeline&&latest.include_timeline)){
  say('The memorial is public, but we couldn’t verify your selections. Review Publish & Design before sharing the link.');return;
 }
 say(isLiving(id)?'Your Living Legacy is now public.':'Your memorial is now public.');
 dashboardTop(mark);
}

/* Individual, owner-controlled publication of explicitly selected saved content. */
const originalPilotShowMemorial=showMemorial;
showMemorial=async function(id){
 const current=epoch;await originalPilotShowMemorial(id);if(!valid(current))return;
 const privacy=Array.from(root.querySelectorAll('.panel')).find(p=>p.querySelector('h2')?.textContent==='Privacy & backups');if(!privacy)return;
 const header=root.querySelector('.panel p'),note=privacy.querySelector('p');
 const pub=await readPublication(id);
 if(!valid(current)||!privacy.isConnected)return;
 const view={id,privacy,pub,header,note};publicationViews.set(privacy,view);
 if(!pub){
  header.textContent='Visitor access unconfirmed';
  note.textContent=accessUnknown;
  panel('Public memorial',accessUnknown);
 }else{
  header.textContent=pub.published?'Public visitor snapshot · Signature gift':(isLiving(id)?'Private Living Legacy':'Private memorial')+' · Signature gift · Physical keepsake pending until delivered';
  note.textContent=(pub.published?'Currently public. Anyone with the keepsake link can see your published selections.':'Currently private. Saved sharing choices are retained for your review.')+
   (pub.eligible?' Review visitor access in Publish & Design.':'')+' Keep original media independently. Recovery copies are not independent backups.';
  if(pub.published){
   const support=privacy.querySelector('a');
   if(pub.device)privacy.insertBefore(el('a','View memorial',{href:'https://beyondthedates.life/qa-visit.html?device='+encodeURIComponent(pub.device),target:'_blank',rel:'noopener noreferrer'}),support);
   privacy.insertBefore(makePrivateButton(view),support);
  }
 }
 try{
  const {data:extra,error:extraError}=await client.rpc('btd_parity_owner',{p_mid:id});
  if(!valid(current)||!privacy.isConnected)return;
  const media=Array.from(root.querySelectorAll('.panel')).find(p=>selectorMedia.has(p));
  const catalog=selectorMedia.get(media)||{files:[]};
  catalog.details=extra?.media_details||[];
  editorGalleries.get(media)?.describe(catalog.details);
  if(pub?.eligible!==true)return;
  const design=extra?.design||{};
  const choices=panel('Public memorial','Your saved edits stay private until you choose what to publish. Anyone who opens your keepsake link can see the published selection.');
  root.insertBefore(choices,root.children[1]||null);
  const statusLine=el('p',pub.published?'Currently public':'Currently private',{class:'muted'});choices.append(statusLine);view.statusLine=statusLine;
  if(pub.published&&pub.device)choices.append(el('a','View public memorial',{href:'https://beyondthedates.life/qa-visit.html?device='+encodeURIComponent(pub.device),target:'_blank',rel:'noopener noreferrer'}));
  choices.append(el('h3','Choose what visitors will see'));
  const box=(label,selected,parent)=>{const l=el('label',null,{class:'check'});const x=el('input',null,{type:'checkbox'});x.checked=!!selected;l.append(x,el('span',label));parent.append(l);return x;};
  const includeStory=box('Include saved life story',pub.include_story,choices);
  const includeTimeline=box('Include saved timeline',pub.include_timeline,choices);
  if(catalog.milestones)choices.append(el('p','Check this box to publish '+(catalog.milestones===1?'your saved milestone':'all '+catalog.milestones+' saved milestones')+'. Review dates and details in Timeline first.',{class:'muted'}));
  if(!catalog.milestones)choices.append(el('p','No milestones saved yet. Add your first one in Timeline.',{class:'muted'}));
  const datesVisible=box(isLiving(id)?'Show birth date':'Show birth and passing dates',design.show_dates!==false,choices);
  choices.append(el('h3','Choose photos to share'));
  const selected=new Set(pub.selected_photo_ids||[]), available=Array.isArray(pub.available_photos)?pub.available_photos:[], checks=[];
  if(!available.length)choices.append(el('p','To share a photo here, add a JPEG in Photos & Media. Other formats can still appear in your private preview.'));
  else choices.append(el('p','Check photos for the gallery or header. Tap a picture to look closer.'),
   el('p','For a portrait that belongs only in the family tree, leave its box unchecked here. Share it through Family Tree.',{class:'btd-help-note'}));
  const portraits=familyPortraitIds(extra?.entries,extra?.entry_details);
  const eligible=available.map(photo=>({...photo,kind:'photo'}));
  const chooser=eligible.length?privateGallery(choices,current,eligible,catalog.details):null;
  const photoTitle=selectorTitles(catalog.files,eligible,catalog.details);
  const grid=el('div',null,{class:'btd-photo-grid'});choices.append(grid);
  for(const photo of eligible){
    const row=el('div',null,{class:'row'}),title=photoTitle(photo);
    row.append(chooser.card(photo,true));
    const input=box(title==='Your photo'?'Share this photo':title,selected.has(photo.id),row);
    if(portraits.has(photo.id)){
     const badge=el('small',null,{class:'btd-help-note'});
     const explain=()=>badge.textContent=input.checked?'Family portrait · Also selected for the gallery or header.':'Family portrait · Share separately in Family Tree.';
     input.addEventListener('change',explain);explain();row.append(badge);
    }
    checks.push({photo,input,title});grid.append(row);
  }
  const galleryVisible=box('Show selected photos in the gallery',design.show_gallery!==false,choices);
  galleryVisible.parentElement.hidden=!available.length;
  choices.append(el('h3','Design your header'));
  const selection=(parent,label,options,value)=>{
   const l=el('label',label,{class:'btd-design-field'}),s=el('select');
   for(const [v,t] of options)s.append(el('option',t,{value:v}));
   s.value=value;l.append(s);parent.append(l);return s;
  };
  const cover=selection(choices,'Header photo · round portrait',[],'');
  const bg=selection(choices,'Cover background',[],'');
  const theme=selection(choices,'Header colors',[['black_gold','Black and antique gold'],['navy_red','Navy and crimson']],pub.theme||'black_gold');
  const tip=el('p',null,{class:'muted'});choices.append(tip);
  const previewBox=el('div',null,{class:'btd-design-preview'});
  const previewPortrait=el('div',null,{class:'btd-preview-portrait btd-draft-portrait',hidden:true});
  const previewImage=el('img',null,{alt:'Private portrait preview'});previewPortrait.append(previewImage);
  const previewText=el('div',null,{class:'btd-preview-copy'});
  const previewTribute=el('p');
  previewText.append(el('small',isLiving(id)?'Living Legacy':'In loving memory'),el('h3',catalog.name||'Your keepsake'),previewTribute);
  previewBox.append(previewPortrait,previewText);
  const live=el('div',null,{class:'btd-live-header'}),controls=el('div',null,{class:'btd-crop-controls'});
  const progress=el('p','',{role:'status',class:'muted'}),retry=button('Try loading again',()=>loadHeader(),'secondary');
  live.append(previewBox,progress,retry,controls);
  choices.append(el('p','Private header preview',{class:'btd-live-title'}),live);
  const crop=selection(controls,'Header crop',[['center','Centered photo'],['right','Portrait from right side']],pub.cover_crop||'center');
  const customCrop=box('Use precise position and zoom',design.portrait_custom===true,controls);
  const slider=(label,min,max,initial)=>{
   const l=el('label',null,{class:'btd-range'}),out=el('output',String(initial)),input=el('input',null,{type:'range',min,max,value:initial});
   input.addEventListener('input',()=>{out.textContent=input.value;customCrop.checked=true;adjust();});
   l.append(el('span',label),out,input);controls.append(l);return input;
  };
  const pz=slider('Portrait zoom (%)',100,300,design.portrait_zoom??100);
  const px=slider('Horizontal position',0,100,design.portrait_x??50),py=slider('Vertical position',0,100,design.portrait_y??50);
  controls.append(el('p','Zoom in first to move the portrait in both directions. The background stays centered.',{class:'muted'}));
  controls.append(button('Reset portrait',()=>{
   for(const input of [px,py,pz]){
    input.value=input===pz?'100':'50';input.parentElement.querySelector('output').textContent=input.value;
   }
   customCrop.checked=false;crop.value='center';adjust();changed();
  },'secondary'));
  const tributeText=field(choices,'Personal tribute under the name (optional)','textarea',{rows:2,maxlength:500});tributeText.value=design.tribute||'';
  function adjust(){
   const precise=customCrop.checked;
   previewPortrait.className='btd-preview-portrait btd-draft-portrait'+(!precise&&crop.value==='right'?' right':'');
   previewImage.style.objectPosition=previewImage.style.transformOrigin=precise?px.value+'% '+py.value+'%':'';
   previewImage.style.transform=precise?'scale('+Number(pz.value)/100+')':'';
  }
  function previewCopy(){
   previewBox.className='btd-design-preview'+(theme.value==='navy_red'?' navy-red':'');
   previewTribute.textContent=tributeText.value.trim();previewTribute.hidden=!previewTribute.textContent;
  }
  // Reuse the private thumbnail cache. Changes of selection invalidate slower downloads.
  let revision=0;
  async function loadHeader(){
   const request=++revision,portrait=cover.value,background=bg.value;
   const load=key=>{
    const item=eligible.find(p=>p.id===key);
    return item?chooser.fetchItem(item):Promise.resolve(null);
   };
   const currentView=()=>request===revision&&valid(current)&&choices.isConnected;
   retry.hidden=true;controls.hidden=!portrait;previewPortrait.hidden=true;
   previewImage.onerror=null;previewImage.removeAttribute('src');previewBox.style.backgroundImage='';previewBox.style.backgroundPosition='';
   progress.textContent=portrait||background?'Loading your header…':'';
   adjust();previewCopy();
   const [face,scene]=await Promise.all([load(portrait),load(background)]);
   if(!currentView())return;
   function failed(){
    if(!currentView())return;
    progress.textContent='A photo could not be previewed. Try again before publishing.';retry.hidden=false;
   }
   progress.textContent='';
   if(face){
    previewImage.onerror=()=>{if(currentView()){previewPortrait.hidden=true;failed();}};
    previewImage.src=face;previewPortrait.hidden=false;
   }
   if(scene)previewBox.style.backgroundPosition='center';
   if(scene)previewBox.style.backgroundImage='linear-gradient(0deg,#120f0cdd,#120f0c55),url("'+scene+'")';
   if((portrait&&!face)||(background&&!scene))failed();
  }
  function syncPhotos(portrait,background){
   const included=checks.filter(x=>x.input.checked);
   for(const [picker,empty,value] of [[cover,'No header photo',portrait],[bg,theme.value==='navy_red'?'Standard navy and crimson':'Tree of Life (standard)',background]]){
    picker.replaceChildren(el('option',empty,{value:''}));
    for(const x of included)picker.append(el('option',x.title,{value:x.photo.id}));
    picker.value=included.some(x=>x.photo.id===value)?value:'';
    picker.disabled=!included.length;
   }
   tip.textContent=!included.length?'Check a photo above to use it in your header.':!cover.value?'Choose a header photo to position the round portrait.':'';
   tip.hidden=!tip.textContent;
   loadHeader();
  }
  for(const x of checks)x.input.addEventListener('change',()=>syncPhotos(cover.value,bg.value));
  for(const picker of [cover,bg,theme])picker.addEventListener('change',()=>syncPhotos(cover.value,bg.value));
  crop.addEventListener('change',()=>{customCrop.checked=false;adjust();});
  customCrop.addEventListener('change',adjust);
  tributeText.addEventListener('input',previewCopy);
  syncPhotos(pub.cover_photo_id,design.background_id);
  const review=el('div',null,{class:'btd-public-review'});
  const summary=el('p','',{'aria-live':'polite'});review.append(el('h3','Review before sharing'),summary);
  review.append(el('small','Family Tree, Final Resting Place, videos and voice recordings have separate sharing controls. These settings will stay as they are.'));
  choices.append(review);
  const ack=box('I approve sharing the selected saved content with anyone who opens the keepsake link.',false,choices);
  function reviewSelection(){
   const count=checks.filter(x=>x.input.checked).length,events=catalog.milestones||0;
   const story=!includeStory.checked?'off':catalog.hasStory===false?'no story saved':'included';
   const timeline=!includeTimeline.checked?'off':events+' saved milestone'+(events===1?'':'s');
   const dates=!datesVisible.checked?'off':catalog.hasDates===false?'none saved':'included';
   return ['Life story — '+story,'Timeline — '+timeline,'Dates — '+dates,
    'Gallery — '+(galleryVisible.checked?count+' photo'+(count===1?'':'s'):'off'),
    'Portrait — '+(cover.value?'included':'none'),'Background — '+(bg.value?'selected photo':theme.value==='navy_red'?'navy and crimson':'Tree of Life'),
    'Personal tribute — '+(tributeText.value.trim()?'included':'none')].join('\n');
  }
  function changed(){
   ack.checked=false;
   const next=reviewSelection();if(summary.textContent!==next)summary.textContent=next;
  }
  for(const control of [includeStory,includeTimeline,datesVisible,galleryVisible,...checks.map(x=>x.input),cover,bg,theme,crop,customCrop,px,py,pz,tributeText]){
   control.addEventListener('change',changed);
   if([px,py,pz,tributeText].includes(control))control.addEventListener('input',changed);
  }
  changed();
  choices.append(button('Publish selected content',()=>run(async mark=>{
   if(!ack.checked)throw Error('Please confirm that you approve the selected public content.');
   const photoIds=checks.filter(x=>x.input.checked).map(x=>x.photo.id);
   if(extraError||!extra)throw Error('Design settings could not be loaded. Refresh before publishing.');
   if(!galleryVisible.checked&&photoIds.some(p=>p!==cover.value&&p!==bg.value))throw Error('Unselect gallery photographs or enable the gallery. Portrait and background photographs may still be shared.');
   if(!valid(mark)||!choices.isConnected)return;
   if(!confirm('Publish these choices for anyone who opens the keepsake link?\n\n'+reviewSelection()+'\n\nSelected milestone details may also appear. Other sharing settings stay the same.'))return;
   const freeze=[...choices.querySelectorAll('input,textarea,select')].filter(node=>!node.disabled);
   freeze.forEach(node=>node.disabled=true);
   try{
    await changePublication(view,mark,{p_mid:id,p_story:includeStory.checked,p_timeline:includeTimeline.checked,p_photos:photoIds,p_cover:cover.value||null,p_theme:theme.value,p_crop:crop.value,p_background:bg.value||null,p_dates:datesVisible.checked,p_gallery:galleryVisible.checked,p_custom:customCrop.checked,p_x:Number(px.value),p_y:Number(py.value),p_zoom:Number(pz.value),p_tribute:tributeText.value,p_confirm:true});
   }finally{freeze.forEach(node=>node.disabled=false);}
  })));
  if(pub.published)choices.append(makePrivateButton(view));
 }catch{if(valid(current)&&privacy.isConnected)say('Could not load public memorial controls. Your saved memories are unchanged.');}
};


/* Owner controls for new visitor-generated tributes, separate from private written memories. */
function drawTributeRows(id,p,data){
  if(data.candles?.length){const detail=el('details');detail.append(el('summary','Recent named candles (private to you)'));for(const c of data.candles)detail.append(el('p',c.display_name+' · '+new Date(c.created_at).toLocaleDateString()));p.append(detail);}
  p.append(el('h3','Visitor memory review'));
  if(!data.memories?.length)p.append(el('p','No visitor memories have been submitted yet.'));
  for(const m of data.memories||[]){
    const row=el('div',null,{class:'row'});row.append(el('strong',m.display_name||'Anonymous'),...(m.relationship?[el('p',m.relationship,{class:'muted'})]:[]),el('p',m.body),el('p',m.status==='pending'?'Awaiting review':'Published',{class:'muted'}));
    function moderate(next){return run(async mark=>{
      if(!confirm(next==='approved'?'Publish this memory, name and optional relationship on the public memorial?':'Hide this memory from the public memorial?'))return;
      const {error}=await client.rpc('btd_pilot_moderate_tribute',{p_memorial_id:id,p_id:m.id,p_status:next});
      if(error)throw Error('Unable to update this memory.');if(valid(mark)){await showMemorial(id);say(next==='approved'?'Memory approved and published.':'Memory hidden.');}
    });}
    if(data.editable){if(m.status==='pending')row.append(button('Approve and publish',()=>moderate('approved')));row.append(button(m.status==='approved'?'Hide memory':'Decline memory',()=>moderate('hidden'),'secondary'));}
    p.append(row);
  }
}
const ownerTributeActivity=new WeakMap();
const priorTributeShow=showMemorial;
showMemorial=async function(id){
 const current=epoch;await priorTributeShow(id);if(!valid(current))return;
 try{
  const {data,error}=await client.rpc('btd_pilot_owner_tributes',{p_memorial_id:id});
  if(error||!data||!valid(current))return;
  const p=panel('Visitor tributes','Manage candles and review memories submitted by visitors. Visitor submissions are separate from your saved family tree and private written memories.');
  ownerTributeActivity.set(p,data);
  root.insertBefore(p,root.children[1]||null);
  p.append(el('p',data.candle_count+' candles lit · '+data.pending_count+' memories awaiting approval'));
  const opt=(text,value)=>{const l=el('label',null,{class:'check'});const b=el('input',null,{type:'checkbox'});b.checked=value;b.disabled=!data.editable;l.append(b,el('span',text));p.append(l);return b;};
  const candles=opt('Allow visitors to light a candle',data.candles_enabled);
  const memories=opt('Allow visitors to submit memories for review',data.memories_enabled);
  if(data.editable)p.append(button('Save visitor settings',()=>run(async mark=>{
    const {error}=await client.rpc('btd_pilot_tribute_settings_set',{p_memorial_id:id,p_candles:candles.checked,p_memories:memories.checked});
    if(error)throw Error('Unable to save visitor settings.');if(valid(mark)){await showMemorial(id);say('Visitor settings saved.');}
  })));
  const rows=el('div',null,{'data-review-rows':''});
  p.append(rows);drawTributeRows(id,rows,data);
 }catch{/* Private editor must continue to work if tribute controls are unavailable. */}
};

/* Family entries are copied only after explicit owner selection; none are public by default. */
const priorFamilyShow=showMemorial;
showMemorial=async function(id){
 const current=epoch;await priorFamilyShow(id);if(!valid(current))return;
 try{
  const {data,error}=await client.rpc('btd_pilot_owner_family',{p_memorial_id:id});
  if(error||!data||!valid(current))return;
  const p=panel('Public family tree','Select the people to show with their saved relationships and approved details or portraits. Connections require both people and the connection to be shared. Publishing a portrait here leaves the gallery and header unchanged.');
  const publ=Array.from(root.querySelectorAll('.panel')).find(x=>x.querySelector('h2')?.textContent==='Public memorial');
  if(publ)root.insertBefore(p,publ.nextSibling);
  else root.insertBefore(p,root.children[2]||null);
  const selected=new Set(data.selected_ids||[]), checks=[];
  for(const entry of data.available||[]){const label=el('label',null,{class:'check'});const input=el('input',null,{type:'checkbox'});input.checked=selected.has(entry.id);input.disabled=!data.editable;label.append(input,el('span',[entry.title,entry.details].filter(Boolean).join(' — ')));p.append(label);checks.push({id:entry.id,input});}
  if(!checks.length)p.append(el('p','Add people in the Family section first.'));
  if(data.editable)p.append(button('Publish selected family entries',()=>run(async mark=>{
   const ids=checks.filter(c=>c.input.checked).map(c=>c.id);
   if(!confirm(ids.length?'Publish the '+ids.length+' selected family names, approved portraits, selected details and family connections to everyone with the memorial link?':'Remove the family tree from the public memorial? Private family entries will stay saved.'))return;
   const {error}=await client.rpc('btd_pilot_publish_family',{p_memorial_id:id,p_ids:ids,p_confirm:true});
   if(error)throw Error('Unable to update the public family tree.');if(valid(mark)){await showMemorial(id);say(ids.length?'Selected family entries published.':'Public family tree hidden.');}
  })));
 }catch{/* Private entries remain unchanged. */}
};

/* Section-based memorial owner workspace. Existing authenticated actions and publication permissions are preserved. */
const memorialSections=new Map();
// Focus the dashboard title before scrolling. On iOS, dialog focus restoration can otherwise leave the viewport at the launcher.
function dashboardTop(mark){
 const title=document.querySelector('.hero h1'),head=root.querySelector('.btd-owner-head');
 if(!valid(mark)||!title||!head)return;
 title.setAttribute('tabindex','-1');
 title.focus({preventScroll:true});
 const reset=()=>window.scrollTo({top:0,left:0,behavior:'instant'});
 reset();
 requestAnimationFrame(()=>{if(valid(mark)&&head.isConnected&&document.activeElement===title)reset();});
}
const OWNER_SECTION_ICONS={"story": "<svg viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 7v14M3 4h5q4 0 4 3 0-3 4-3h5v15h-5q-4 0-4 2-1-2-4-2H3z\"/></svg>", "timeline": "<svg viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M7 3v4m10-4v4M3 10h18m-13 4h3m3 0h3m-9 3h3\"/></svg>", "family": "<svg viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"9\" y=\"2\" width=\"6\" height=\"5\" rx=\"1\"/><rect x=\"2\" y=\"17\" width=\"6\" height=\"5\" rx=\"1\"/><rect x=\"16\" y=\"17\" width=\"6\" height=\"5\" rx=\"1\"/><path d=\"M12 7v5H5v5m7-5h7v5\"/></svg>", "media": "<svg viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/><circle cx=\"8\" cy=\"8\" r=\"2\"/><path d=\"m3 17 5-5 4 4 4-6 5 7\"/></svg>", "resting": "<svg viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z\"/><circle cx=\"12\" cy=\"10\" r=\"2.5\"/></svg>", "tributes": "<svg viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 2c0 3-4 5-3 8 1 3 6 3 6-1 0-3-2-4-3-7ZM12 12v2m-4 0h8v8H8zM5 22h14\"/></svg>", "publish": "<svg viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"18\" cy=\"5\" r=\"3\"/><circle cx=\"6\" cy=\"12\" r=\"3\"/><circle cx=\"18\" cy=\"19\" r=\"3\"/><path d=\"m9 11 6-4m-6 7 6 4\"/></svg>", "access": "<svg viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"9\" y=\"2\" width=\"6\" height=\"5\" rx=\"1\"/><rect x=\"2\" y=\"17\" width=\"6\" height=\"5\" rx=\"1\"/><rect x=\"16\" y=\"17\" width=\"6\" height=\"5\" rx=\"1\"/><path d=\"M12 7v5H5v5m7-5h7v5\"/></svg>", "notifications": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\"><path d=\"M18 8a6 6 0 0 0-12 0c0 7-3 8-3 9h18c0-1-3-2-3-9M10 21h4\"/></svg>", "home": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linejoin=\"round\"><path d=\"m3 11 9-8 9 8v10h-6v-7H9v7H3z\"/></svg>", "settings": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><circle cx=\"12\" cy=\"12\" r=\"3\"/><circle cx=\"12\" cy=\"12\" r=\"9\" stroke-dasharray=\"4 2\"/></svg>"};
const baseOwnerShow=showMemorial;
showMemorial=async function(id,options){
 const current=epoch;await baseOwnerShow(id);
 if(!valid(current))return;
 const panels=[...root.querySelectorAll(':scope > .panel')], header=panels[0];
 if(!header)return;
 const find=(title)=>panels.find(p=>p.querySelector('h2')?.textContent===title);
 const story=find('Life story'),timeline=find('Timeline'),family=find('Family'),media=find('Photos, videos and voice recordings'),written=find('Written memories'),publication=find('Public memorial'),familyPub=find('Public family tree'),tributes=find('Visitor tributes'),privacy=find('Privacy & backups');
 if(!story||!timeline||!family||!media||!privacy)return; // recovery or inactive access retains original read-only view
 const h1=document.querySelector('.hero h1');if(h1)h1.textContent='Memorial dashboard';
 header.classList.add('btd-owner-head');
 const publicLink=publication?.querySelector('a[href*="?device="]');
 const name=header.querySelector('h2')?.textContent||'Your memorial';
 const living=isLiving(id);
 if(living){
  if(h1)h1.textContent='Living Legacy dashboard';
  if(publication)publication.querySelector('h2').textContent='Public Living Legacy';
 }
 if(alertGifts&&!alertGifts.some(g=>g.memorial_id===id))alertGifts.push({memorial_id:id,name});
 if(name===QA_DRAFT_NAME){header.querySelector('h2').textContent='Your keepsake setup';quickStartNew.add(id);}

 const actions=el('div',null,{class:'actions'});const returnBtn=[...header.querySelectorAll('button')].find(b=>b.textContent==='Your memorials');
 if(publicLink){actions.append(el('a',living?'View Public Living Legacy':'View Public Memorial',{href:publicLink.href,target:'_blank',rel:'noopener noreferrer'}));}
 if(returnBtn)actions.append(returnBtn);header.append(actions);
 const nav=el('nav',null,{class:'btd-owner-nav','aria-label':living?'Living Legacy dashboard sections':'Memorial dashboard sections'});header.after(nav);
 const workspace=el('div',null,{class:'btd-owner-workspace',id:'btd-owner-workspace'});
 nav.after(workspace);
 const makeGroup=(key,parts)=>{const g=el('div',null,{'data-section':key});for(const p of parts)if(p)g.append(p);workspace.append(g);return g;};
 const overview=el('section',null,{class:'panel'});
 overview.append(el('h2',living?'Your Living Legacy at a glance':'Your memorial at a glance'),el('p','Choose a section above to edit saved content, review tributes or manage what visitors see.'));
 const stats=el('div',null,{class:'btd-owner-stats'});
 for(const [n,t] of [[timeline.querySelectorAll('.row').length,'Milestones'],[family.querySelectorAll('.row').length,'Family members'],[media.querySelectorAll('.row').length,'Files']]){
   const card=el('div',null,{class:'btd-owner-stat'});card.append(el('strong',String(n)),el('span',t));stats.append(card);
 }
 overview.append(stats);
 const pending=tributes?.querySelector('p:nth-of-type(2)');
 const overviewNote=pending?el('p',pending.textContent,{class:'muted'}):null;
 if(overviewNote)overview.append(overviewNote);
 overview.append(el('p','Saved edits are private until you publish the selected content. Visitors see only the version you approve.',{class:'btd-help-note'}));
 const notifications=el('section',null,{class:'panel'});
 notifications.append(el('h2','Notifications'),el('p','Review visitor activity and manage alerts on this device.'));
 const activity=ownerTributeActivity.get(tributes);
 const summary=el('div');
 notifications.append(summary);
 renderActivitySummary(summary,activity);
 const pushPanel=el('section',null,{class:'panel'});
 pushPanel.append(el('h2','Phone notifications'),el('p','Checking optional phone notification availability…'),el('p','Preservation reminders can be reviewed from Your memorials.',{class:'muted'}));
 const mediaPublication=el('section',null,{class:'panel'});
 mediaPublication.append(el('h2','Publish Videos & Voice Recordings'),el('p','Choose which videos and voice recordings visitors may play on the public memorial.'));
 const resting=living?null:el('section',null,{class:'panel'});
 resting?.append(el('h2','Final Resting Place'),el('p','Save a resting place privately or choose what visitors can see.'));
 const access=el('section',null,{class:'panel'});
 access.append(el('h2','Family & Access'),el('p','Invite trusted relatives to contribute or help manage your memorial. Family tree names alone do not give account access.'));
 const defs=[
 ['home','⌂','Overview',[overview]],
 ['story','▤','Life Story',[story]],
 ['timeline','◷','Timeline',[timeline]],
 ['family','♧','Family Tree',[family,familyPub]],
 ['access','♙','Family & Access',[access]],
 ['media','▧','Photos & Media',[media,mediaPublication]],
 ['resting','⌖','Final Resting Place',[resting]],
 ['tributes','✦','Visitor Tributes',[tributes,written]],
 ['notifications','🔔','Notifications',[notifications,pushPanel]],
 ['publish','◈','Publish & Design',[publication]],
 ['settings','⚙','Settings & Privacy',[privacy]]
 ];
 const sections=new Map();const btns=[];let selected=memorialSections.get(id)||'home';
 const select=(key,scroll=true)=>{
  if(!sections.has(key))key='home';selected=key;memorialSections.set(id,key);
  sections.forEach((g,k)=>{g.hidden=k!==key;if(g.hidden)for(const player of g.querySelectorAll('video,audio'))player.pause();});
  for(const [k,b] of btns)b.setAttribute('aria-pressed',String(k===key));
  if(scroll&&(key==='notifications'||key==='tributes'))view.refresh();
  if(key==='media'&&media)btdMediaAlerts.get(media.querySelector('input[type=file]'))?.();
  if(scroll)workspace.scrollIntoView({block:'start',behavior:'smooth'});
 };
 for(const [key,icon,label,parts] of defs){
   if(!parts.some(Boolean))continue;
   const group=makeGroup(key,parts);sections.set(key,group);
   const b=button('',()=>select(key),'secondary');b.type='button';b.setAttribute('aria-pressed','false');const iconBox=el('span',null,{class:'btd-nav-icon','aria-hidden':'true'});iconBox.innerHTML=OWNER_SECTION_ICONS[key]||'';b.append(iconBox,el('span',label));if(key==='notifications'&&Number(activity?.pending_count)>0){b.append(el('span',String(activity.pending_count)+' awaiting review',{class:'btd-notification-badge'}));}nav.append(b);btns.push([key,b]);
   const back=button('Back to dashboard sections',()=>{select('home',false);dashboardTop(current);},'secondary btd-nav-back');group.append(back);
 }
 // Preserve important renewal/recovery notices as visible above the tab workspace.
 for(const p of panels){if(p!==header&&!workspace.contains(p))nav.before(p);}
 const jump=(p,text,key)=>{if(!p||!sections.has(key))return;const b=button(text,()=>select(key),'secondary');p.append(b);};
 if(publication){jump(story,'Review and publish life story','publish');jump(timeline,'Review and publish timeline','publish');jump(media,'Choose photos and header for public memorial','publish');}
 const entryPanel=(p,title,filterLabel)=>{
  const form=p?.querySelector('form');if(!form)return;
  const heading=el('h3','Add '+title);form.prepend(heading);
  if(p===timeline){
   const hint=el('p',milestoneHint,{class:'btd-milestone-hint',id:'btd-milestone-hint'});
   heading.after(hint,timelineGuide());
   form.querySelector('input')?.setAttribute('aria-describedby',hint.id);
  }
  form.classList.add('btd-entry-form');p.querySelector('h2').after(form);
  const savedRows=[...p.querySelectorAll(':scope > .row')];
  if(p===timeline&&savedRows.length)p.append(el('h3','Saved milestones ('+savedRows.length+')',{class:'btd-saved-milestones'}));
  if(savedRows.length){
   const label=el('label',filterLabel);const input=el('input',null,{type:'search',placeholder:'Search saved entries'});label.append(input);p.append(label);
   const list=el('div',null,{class:'btd-entry-list'});p.append(list);
   for(const row of savedRows){list.append(row);const edit=[...row.querySelectorAll('button')].find(b=>b.textContent==='Edit');if(edit)edit.addEventListener('click',()=>{heading.textContent='Edit '+title;if(p===timeline)form.querySelector('.btd-milestone-hint').textContent='Tap Save milestone to update this event. Cancel editing to add a different event.';form.scrollIntoView({block:'start',behavior:'smooth'});});}
   input.addEventListener('input',()=>{for(const row of savedRows)row.hidden=!row.textContent.toLowerCase().includes(input.value.trim().toLowerCase());});
  }
 };
 entryPanel(timeline,'milestone','Find a milestone');entryPanel(family,'family member','Find a family member');entryPanel(written,'written memory','Find a written memory');
 family.querySelector('h2').textContent='Edit Family Tree';
 if(familyPub){
  const top=button('Manage who appears publicly',()=>{familyPub.scrollIntoView({block:'start',behavior:'smooth'});},'secondary');family.querySelector('h2').after(top);
  const note=el('p','Add or edit names here. Then choose “Manage who appears publicly” to review and publish the updated family tree.',{class:'btd-help-note'});top.after(note);
  const checkRows=[...familyPub.querySelectorAll(':scope > label.check')];
  const details=el('details',null,{class:'btd-compact-list btd-family-selection'});
  const sum=el('summary');details.append(sum);
  const update=()=>sum.textContent=checkRows.filter(l=>l.querySelector('input').checked).length+' of '+checkRows.length+' family members selected';
  update();for(const l of checkRows){l.querySelector('input').addEventListener('change',update);details.append(l);}
  const pubButton=[...familyPub.querySelectorAll('button')].find(b=>b.textContent==='Publish selected family entries');
  if(pubButton)familyPub.insertBefore(details,pubButton);
  if(!checkRows.length)details.open=true;
 }
 if(media){
  const rows=[...media.querySelectorAll(':scope > .row')];
  if(rows.length){
   const wrapper=el('div',null,{class:'btd-saved-gallery'});
   media.append(el('h3','Your saved memories'),el('p','Tap a photograph to enlarge it. Use the play button to watch or listen.'),wrapper);
   for(const row of rows)wrapper.append(row);
  }
  installOwnerTrash(media,id,current,workspace);
 }
 jump(notifications,'Review visitor tributes','tributes');
 const view=bindActivity({id,current,sections,select,notifications,summary,tributes,overviewNote,
  navButton:btns.find(([key])=>key==='notifications')[1],initial:activity});
 jump(privacy,'Manage notifications','notifications');
 loadPilotPushControls(id,pushPanel,current);
 const pub=publicationViews.get(privacy)?.pub,extras=readOwnerExtras(id);
 loadPilotExtraControls(id,mediaPublication,resting,current,selectorMedia.get(media),extras);
 loadFamilyAccess(id,access,current);
 loadParityEnhancements(id,sections,overview,current,activity,select,pub,extras);
 jump(family,'Invite family to help manage the memorial','access');
 select(selected,false);
 quickStartLaunch(overview,id,current,select,editorGalleries.get(media));
 if(options?.verifyRecordings){
  const refreshed=await extras;
  return valid(current)&&mediaPublication.isConnected?refreshed:null;
 }
 return pub;
};

// Use the same heading on the signed-in list without changing the account or activation workflow.
const baseChoiceRender=renderChoices;
renderChoices=function(gifts,shares=[]){baseChoiceRender(gifts);const h=document.querySelector('.hero h1');if(h)h.textContent='Your memorials';renderSharedChoices(shares);}
const baseAuthRender=renderAuth;
renderAuth=function(mode,initialEmail){const h=document.querySelector('.hero h1');if(h)h.textContent='Your Gift of Remembrance';return baseAuthRender(mode,initialEmail);}

/* Per-memorial, per-device visitor notifications. No permission request occurs until the owner taps Enable. */
// Only the server-confirmed preferences for this active panel can enable reminder-only delivery.
const savedPhonePreferences=new WeakMap();
async function loadPilotPushControls(id,p,current){
 const active=()=>valid(current)&&p.isConnected;
 const intro=p.querySelector('p');
 function disable(endpoint){
  return button('Turn off visitor notifications on this device',()=>run(async mark=>{
   if(!active())return;
   const sub=await testPushSubscription(await navigator.serviceWorker.getRegistration('/qa-activate.html'));
   if(!active())return;
   if(!sub||sub.endpoint!==endpoint)throw Error('This phone’s registration has changed. Refresh before turning alerts off.');
   const r=await client.rpc('btd_pilot_push_device_set',{p_memorial_id:id,p_endpoint:endpoint,p_p256dh:null,p_auth:null,p_candles:false,p_memories:false,p_enabled:false});
   if(r.error||r.data!==true)throw Error('Unable to turn off notifications.');
   if(valid(mark)){await showMemorial(id);say('Visitor notifications turned off for this device.');}
  }),'secondary');
 }
 let knownEndpoint;
 function unknown(){
  if(!active())return;
  intro.textContent='We could not check your saved settings. Alerts may still be on.';
  const retry=button('Retry',()=>{
   if(!active())return;
   retry.remove();stop?.remove();intro.textContent='Checking phone notification settings…';
   loadPilotPushControls(id,p,current);
  },'secondary');
  const stop=knownEndpoint?disable(knownEndpoint):null;
  p.append(retry);if(stop)p.append(stop);
 }

 try{
  const {data,error}=await client.rpc('btd_pilot_push_owner_status',{p_memorial_id:id});
  if(!valid(current)||!p.isConnected)return;
  if(error||typeof data?.available!=='boolean')return unknown();
  if(!data.available){p.querySelector('p').textContent='Phone alerts are not available for this memorial yet. You can still review visitor activity above.';return;}
  const info=p.querySelector('p');if(info)info.textContent=isLiving(id)?'Enable this phone for visitor alerts and optional birthday and family notifications.':'Enable this phone for visitor alerts and optional birthday, remembrance and family notifications.';
  if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){p.append(el('p',pushHelp()));return;}
  let registration=await navigator.serviceWorker.getRegistration('/qa-activate.html');
  let sub=await testPushSubscription(registration);
  let state={enabled:false,candles:true,memories:true};
  if(sub){
   knownEndpoint=sub.endpoint;
   const result=await client.rpc('btd_pilot_push_device_status',{p_memorial_id:id,p_endpoint:knownEndpoint});
   if(result.error||['enabled','candles','memories'].some(k=>typeof result.data?.[k]!=='boolean'))return unknown();
   state=result.data;
  }
  if(!valid(current)||!p.isConnected)return;
  p.append(el('p',state.enabled&&Notification.permission==='granted'?
   (state.candles||state.memories?'Visitor notifications enabled on this device.':'Candle and memory alerts are off. This phone is enabled for selected reminders only.'):
   'Visitor notifications are not enabled on this device.',{class:'btd-help-note'}));
  const preference=(label,value)=>{const row=el('label',null,{class:'check'});const input=el('input',null,{type:'checkbox'});input.checked=value;row.append(input,el('span',label));p.append(row);return input;};
  const candles=preference('New candles',state.candles!==false),memories=preference('New memories awaiting approval',state.memories!==false);
  p.append(button(state.enabled?'Save notification preferences':'Enable phone notifications',()=>{
   if(busy||!active())return;
   const wantsCandles=candles.checked,wantsMemories=memories.checked;
   if(!wantsCandles&&!wantsMemories){
    const preferences=savedPhonePreferences.get(p.closest('[data-section=notifications]'));
    if(!preferences){say('Use Refresh activity to check your saved reminder settings before enabling reminders only.');return;}
    if(preferences.send_push!==true||![preferences.birthday,preferences.remembrance,preferences.family].includes(true)){
     say('Select a visitor alert, or save a reminder and phone delivery under Notification preferences first.'+(state.enabled?' To stop phone alerts here, use Turn off visitor notifications on this device.':''));return;
    }
   }
   const permission=Notification.permission==='granted'?Promise.resolve('granted'):Notification.requestPermission();
   run(async mark=>{
    if(await permission!=='granted')throw Error('Notifications were not allowed. Check the browser and phone notification settings.');
    await navigator.serviceWorker.register('/qa-worker.js',{scope:'/qa-activate.html'});
    registration=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Notification setup timed out. Please retry.')),12000))]);
    if(!isTestPushRegistration(registration))throw Error('Could not verify this TEST dashboard. Refresh the page and try again.');
    sub=await registration.pushManager.getSubscription();
    if(!active())return;
    if(sub?.endpoint!==knownEndpoint)throw Error('This phone’s registration has changed. Refresh to review your settings.');
    if(!sub){const key=data.public_key.replace(/-/g,'+').replace(/_/g,'/');const bytes=Uint8Array.from(atob(key+'='.repeat((4-key.length%4)%4)),c=>c.charCodeAt(0));sub=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes});}
    if(!active())return;
    if(!isTestPushRegistration(registration))throw Error('Could not verify this TEST dashboard. Refresh the page and try again.');
    knownEndpoint=sub.endpoint;
    const j=sub.toJSON();if(!j.keys?.p256dh||!j.keys?.auth)throw Error('Could not read this phone’s notification subscription.');
    const r=await client.rpc('btd_pilot_push_device_set',{p_memorial_id:id,p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_candles:wantsCandles,p_memories:wantsMemories,p_enabled:true});
    if(r.error||r.data!==true)throw Error('Unable to save notification settings. Please retry.');
    if(valid(mark)){await showMemorial(id);say('Visitor notification preferences saved on this device.');}
   });
  }));
  if(state.enabled)p.append(disable(knownEndpoint));
  p.append(el('p','Several tributes arriving close together may be grouped into fewer alerts. All candles and memories remain in Visitor Tributes. No visitor content or names are included in phone alerts.',{class:'muted'}));
 }catch{unknown();}
}

/* Explicitly opt-in video/voice public selections and resting place visibility. */
async function readOwnerExtras(id){
 try{
  const {data,error}=await client.rpc('btd_pilot_owner_extras',{p_memorial_id:id});
  if(!error&&Array.isArray(data?.available)&&Array.isArray(data.media_ids))return data;
 }catch{}
 return null;
}
// Only a complete recording list can be used to replace a memorial's sharing choices.
function validRecordingList(data){
 if(!Array.isArray(data?.available)||!Array.isArray(data.media_ids)||typeof data.editable!=='boolean')return false;
 const ids=new Set();
 for(const m of data.available){
  if(!m||!['video','audio'].includes(m.kind)||typeof m.id!=='string'||!m.id.trim()||ids.has(m.id))return false;
  ids.add(m.id);
 }
 return new Set(data.media_ids).size===data.media_ids.length&&data.media_ids.every(id=>ids.has(id));
}
function sameRecordingIds(a,b){
 const ids=new Set(a);
 return ids.size===a.length&&a.length===b.length&&b.every(id=>ids.has(id))&&new Set(b).size===b.length;
}
function recordingChoices(id,mediaPanel,current,catalog,data){
 if(!validRecordingList(data)){
  mediaPanel.append(el('p','We couldn’t check which recordings are shared. Previously shared videos and voice recordings may still be public. Refresh to check again.',{role:'alert'}));
  return;
 }
 const selected=new Set(data.media_ids),inputs=[];
 const recordingTitle=selectorTitles(catalog.files,data.available,catalog.details);
 for(const [kind,title] of [['video','Videos'],['audio','Voice Recordings']]){
  mediaPanel.append(el('h3',title));
  const items=data.available.filter(m=>m.kind===kind);
  if(!items.length){mediaPanel.append(el('p','No saved '+title.toLowerCase()+' yet. Use the upload form above.',{class:'muted'}));continue;}
  for(const item of items){
   const row=el('label',null,{class:'check'}),check=el('input',null,{type:'checkbox',autocomplete:'off'});
   check.checked=selected.has(item.id);check.disabled=!data.editable;
   row.append(check,el('span',recordingTitle(item)));mediaPanel.append(row);
   inputs.push({id:item.id,kind,check});
  }
 }
 if(!data.editable||!inputs.length)return;
 mediaPanel.append(el('p','These are original audio and video files, which may contain voices, images, or embedded information. Only share recordings you have permission to publish.',{class:'btd-help-note'}));
 const consent=el('label',null,{class:'check'}),agree=el('input',null,{type:'checkbox',autocomplete:'off'}),label=el('span');
 const note=el('p','',{class:'muted',role:'status','aria-live':'polite'});
 consent.append(agree,label);mediaPanel.append(note,consent);
 const chosen=()=>inputs.filter(item=>item.check.checked).map(item=>item.id);
 const alive=()=>valid(current)&&mediaPanel.isConnected;
 const success='Recording selections saved.';
 const approvalNeeded='Please confirm the selected recordings before saving.';
 let approved=null;
 function resetApproval(){
  approved=null;agree.checked=false;
 }
 function selectionChanged(){
  const wasApproved=agree.checked;
  resetApproval();
  const count=chosen().length;
  label.textContent=count?'I approve the selected recordings for anyone who can open the public memorial.':'I want to keep all videos and voice recordings private.';
  note.textContent=count+' of '+inputs.length+' selected.'+(wasApproved?' Selection changed. Please approve it again.':'');
  if(status.textContent===success)say('');
 }
 for(const {check} of inputs)check.addEventListener('change',selectionChanged);
 selectionChanged();
 agree.addEventListener('change',()=>{
  approved=agree.checked?chosen():null;
  if(agree.checked&&status.textContent===approvalNeeded)say('');
  note.textContent=chosen().length+' of '+inputs.length+' selected.';
 });
 mediaPanel.append(button('Save recording publication',()=>run(async mark=>{
  if(!alive())return;
  const ids=chosen();
  if(!agree.checked||!approved||!sameRecordingIds(approved,ids)){
   resetApproval();agree.focus();
   throw Error(approvalNeeded);
  }
  const videos=inputs.filter(x=>x.kind==='video'&&x.check.checked).length;
  const voices=ids.length-videos;
  const question=ids.length
   ?'Allow visitors to play '+videos+' video'+(videos===1?'':'s')+' and '+voices+' voice recording'+(voices===1?'':'s')+' when this memorial is public? Unchecked recordings will be private.'
   :'Stop sharing all videos and voice recordings? The originals will stay in your account.';
  if(!confirm(question)){resetApproval();return;}
  const controls=[agree,...inputs.map(x=>x.check)];
  for(const node of controls)node.disabled=true;
  try{
   // Check that another tab has not replaced the saved list since this panel opened.
   const prior=await readOwnerExtras(id);
   if(!alive())return;
   if(!validRecordingList(prior)||!prior.editable){
    say('We couldn’t verify recording access. No changes were sent. Refresh and try again.');return;
   }
   const available=new Map(prior.available.map(m=>[m.id,m.kind]));
   if(!sameRecordingIds(data.media_ids,prior.media_ids)||available.size!==inputs.length||inputs.some(x=>available.get(x.id)!==x.kind)){
    say('Recording choices changed elsewhere. Refresh to review the latest selections before saving.');return;
   }
   if(!agree.checked||!approved||!sameRecordingIds(approved,ids)||!sameRecordingIds(ids,chosen())){
    say('Your selection changed. Please review and approve it again.');return;
   }
   resetApproval();
   let result;
   try{result=await client.rpc('btd_pilot_save_extra_media',{p_memorial_id:id,p_media_ids:ids,p_confirm:true});}catch{}
   if(!alive())return;
   if(result?.error||result?.data!==true){
    say('Could not save or confirm the recording choices. Check the current sharing settings before retrying.');return;
   }
   // Use the same fresh response that populates the replacement panel.
   let saved;
   try{saved=await showMemorial(id,{verifyRecordings:true});}catch{}
   if(!valid(mark))return;
   if(!validRecordingList(saved)||!sameRecordingIds(ids,saved.media_ids)){
    say('We couldn’t confirm the saved recording choices. Refresh to check which recordings are shared.');return;
   }
   say(success);
  }finally{
   resetApproval();
   for(const node of controls)node.disabled=false;
  }
 })));
}
async function loadPilotExtraControls(id,mediaPanel,restingPanel,current,catalog={files:[]},extras){
 try{
  const data=await extras;
  if(!valid(current)||!mediaPanel.isConnected||(restingPanel&&!restingPanel.isConnected))return;
  if(!data)throw Error('Recording settings unavailable');
  recordingChoices(id,mediaPanel,current,catalog,data);
  if(!restingPanel)return;
  const locationForm=el('div',null,{class:'btd-entry-form'});
  const savedName=(data.cemetery||'').trim();
  const cemetery=field(locationForm,'Cemetery or resting place','text',{maxlength:'200',placeholder:'Cemetery name','data-resting-name':''});cemetery.value=savedName;
  const details=field(locationForm,'Location details (optional)','textarea',{maxlength:'500',rows:'3',placeholder:'City and state','aria-describedby':'btd-location-help'});details.value=data.location_details||'';
  locationForm.append(el('p','Visitors see everything in Location details when you share the cemetery name. For separate control, enter the street address and plot under Cemetery address and map below.',{id:'btd-location-help',class:'muted'}));
  const visibleLabel=el('label',null,{class:'check'}),visible=el('input',null,{type:'checkbox'});visible.checked=data.resting_public===true;visibleLabel.append(visible,el('span','Show this resting place on the public memorial'));locationForm.append(visibleLabel);
  visible.setAttribute('data-resting-public','');
  locationForm.append(el('p','Hiding or renaming the cemetery keeps the saved address, plot and map private until you approve sharing them again.',{class:'btd-help-note'}));
  for(const e of [cemetery,details,visible])e.disabled=!data.editable;
  restingPanel.append(locationForm);
  if(data.editable)restingPanel.append(button('Save resting place',()=>run(async mark=>{
   if(!valid(current)||!restingPanel.isConnected)return;
   const name=cemetery.value.trim(),general=details.value.trim(),share=visible.checked;
   if(share&&!name)throw Error('Enter a cemetery or resting place name before publishing.');
   const resetMap=!share||name!==savedName||data.resting_public!==true;
   const notice='The separate address, plot and map stay private until you approve sharing them again.';
   if(share&&!confirm('Share “'+name+'” and everything in Location details with anyone who opens this memorial?'+(general?'\n\n'+general:'')+(resetMap?'\n\n'+notice:'')))return;
   const r=await client.rpc('btd_pilot_save_resting',{p_memorial_id:id,p_cemetery:name,p_location:general,p_public:share,p_confirm:share});
   if(r.error||r.data!==true)throw Error('Could not save the resting place. Please retry.');
   if(valid(mark)){await showMemorial(id);say((share?'Resting place saved for public display.':'Resting place saved privately.')+(resetMap?' '+notice:''));}
  })));
 }catch{if(valid(current)){mediaPanel.append(el('p','We couldn’t check which recordings are shared. Previously shared videos and voice recordings may still be public. Refresh to check again.'));restingPanel?.append(el('p','Could not load resting place settings. Please refresh.'));}}
}

/* Verified-email invitations and a separate, least-privilege collaborator workspace. */
const roleTitle=r=>r==='co_manager'?'Co-manager':'Contributor';
const roleDescription=r=>r==='co_manager'?'Can read and edit saved private stories, family and timeline, view files, and review family submissions. Cannot publish, invite others, change billing or transfer ownership.':'Can submit new photos, videos, voice recordings, written memories, timeline entries and family information for review. Cannot edit existing saved content or see private owner files.';
async function collabCall(name,args={}){const {data,error}=await client.rpc('btd_collab_'+name,args);if(error)throw Error('Could not complete this family access request. Check the details, permissions, or whether the invitation already exists.');return data;}
function renderSharedChoices(shares){
 if(!shares.length)return;
 const p=panel('Shared memorials & invitations','Only accepted invitations to your verified email give you access.');
 for(const item of shares){
  const row=el('div',null,{class:'row'});row.append(el('strong',item.name),el('p',roleTitle(item.role)+(item.state==='pending'?' · Invitation awaiting your response':' · Accepted'),{class:'muted'}),el('p',roleDescription(item.role)));
  if(item.state==='pending'){
   row.append(button('Accept invitation',()=>run(async mark=>{if(await collabCall('answer',{p_invite:item.id,p_accept:true})!==true)throw Error('Invitation unavailable.');if(valid(mark))await boot();})));
   row.append(button('Decline invitation',()=>run(async mark=>{if(!confirm('Decline this memorial invitation?'))return;await collabCall('answer',{p_invite:item.id,p_accept:false});if(valid(mark))await boot();}),'secondary'));
  }else row.append(button('Open shared memorial',()=>run(()=>showCollaborator(item.memorial_id))));
  p.append(row);
 }
}
function inviteLinkPanel(p){
 const url='https://beyondthedates.life/qa-activate.html';
 const instructions=el('p','Send this sign-in link to the relative you invited. They must create or sign into an account with the exact invited email, verify it, then accept. Invitations expire in 14 days.');
 const link=el('a','Open invitation sign-in page',{href:url,target:'_blank',rel:'noopener noreferrer'});
 const copy=button('Copy invitation link',async()=>{try{await navigator.clipboard.writeText(url);say('Link copied. Send it to the invited relative.');}catch{say('Copy the sign-in link: '+url);}},'secondary');
 p.append(instructions,link,copy);
}
async function loadFamilyAccess(id,p,current){
 try{
  const d=await collabCall('owner',{p_mid:id});if(!valid(current)||!p.isConnected)return;
  p.append(el('h3','Invite a family member'));
  if(d.editable){
   const {form,submit}=formFor(p,'Create invitation',async mark=>{
    const r=roles.value;
    if(!confirm('Invite '+email.value.trim()+' as '+roleTitle(r)+'? '+roleDescription(r)+' They must accept using their verified email.'))return;
    await collabCall('invite',{p_mid:id,p_email:email.value.trim(),p_role:r});
    if(valid(mark)){await showMemorial(id);say('Invitation created. Copy the sign-in link and send it to the invited relative.');}
   });
   const email=field(form,'Relative’s email address','email',{required:true,maxlength:'254',autocomplete:'off'});
   const label=el('label','Access role');const roles=el('select');roles.append(el('option','Contributor',{value:'contributor'}),el('option','Co-manager',{value:'co_manager'}));label.append(roles);form.append(label);
   const help=el('p',roleDescription(roles.value),{class:'btd-help-note'});roles.addEventListener('change',()=>help.textContent=roleDescription(roles.value));form.append(help);submit();
  }
  inviteLinkPanel(p);
  p.append(el('h3','Invitations and access'));
  if(!d.invites?.length)p.append(el('p','No family invitations yet.',{class:'muted'}));
  for(const i of d.invites||[]){
   const row=el('div',null,{class:'row'});row.append(el('strong',i.email),el('p',roleTitle(i.role)+' · '+(i.state==='accepted'?'Active':i.state==='expired'?'Expired':'Awaiting acceptance'),{class:'muted'}));
   if(d.editable&&i.state!=='expired')row.append(button(i.state==='accepted'?'Remove access':'Cancel invitation',()=>run(async mark=>{if(!confirm('Revoke this invitation or access? They will not be able to open the shared workspace anymore.'))return;await collabCall('revoke',{p_mid:id,p_invite:i.id});if(valid(mark)){await showMemorial(id);say('Access revoked.');}}),'secondary'));
   p.append(row);
  }
  p.append(el('h3','Family submissions awaiting review'));
  renderCollabSubmissions(p,d.submissions||[],id,d.editable,()=>showMemorial(id),current);
 }catch{if(valid(current)&&p.isConnected)p.append(el('p','Family access settings could not be loaded. Existing memorial content is unchanged. Please refresh.'));}
}
// The write already succeeded. A failed follow-up read must never invite a second submission.
async function refreshAfterContribution(mark,refresh,notice){
 if(!valid(mark))return;
 try{await refresh();}
 catch{
  if(!valid(mark))return;
  clear();addAccount();
  const card=panel('Saved','The list could not be updated. Refresh to see your changes.');
  card.append(button('Refresh list',()=>run(refresh)),button('Your memorials',()=>run(boot),'secondary'));
 }
 if(valid(mark))say(notice);
}
function renderCollabSubmissions(p,items,id,reviewer,refresh,current){
 const pending=items.filter(x=>x.state==='pending');const older=items.filter(x=>x.state!=='pending');
 if(!pending.length)p.append(el('p','No family submissions awaiting review.',{class:'muted'}));
 function rowFor(item){
  const row=el('div',null,{class:'row'});row.append(el('strong',item.title),el('p',(item.kind==='media'?'Photo or recording':item.kind)+' · '+item.state+(item.author?' · '+item.author:''),{class:'muted'}));
  if(item.date||item.details)row.append(el('p',[displayTypedDate(item.date),item.details].filter(Boolean).join(' · ')));
  if(item.media&&reviewer){const viewer=el('div');renderMediaFiles(viewer,{media:[item.media]},current);row.append(viewer);}
  if(reviewer&&item.state==='pending'){
   const decide=approve=>run(async mark=>{
    if(!confirm(approve?'Approve this contribution into private saved content? The owner must still publish selected changes.':'Decline this contribution? The file or text is retained privately in review history.'))return;
    await collabCall('review',{p_mid:id,p_id:item.id,p_approve:approve});
    await refreshAfterContribution(mark,refresh,approve?'Contribution approved into private saved content.':'Contribution declined.');
   });
   row.append(button('Approve into saved content',()=>decide(true)),button('Decline',()=>decide(false),'secondary'));
  }return row;
 }
 for(const item of pending)p.append(rowFor(item));
 if(older.length){const details=el('details');details.append(el('summary','Submission history ('+older.length+')'));for(const item of older)details.append(rowFor(item));p.append(details);}
}
// A new selection matched existing content. Keep the current form and all edits.
// The server returns only an ID. Look it up again before displaying private media.
function showExistingMedia(id,mediaId,mark,picker,{submission=false,notify=say,possible=false,kind,visual=null}={}){
 if(!valid(mark)||!picker.isConnected)return;
 const title=visual?(submission?'You may have submitted this photo':'This photo may already be saved'):possible?(submission?'You may have submitted this file':'This may already be in your memories'):(submission?'Already submitted':'Already in your memories');
 const itemName=kind==='video'?'video':'photo';
 const message=visual?(submission
  ?'This looks like your earlier photo. Cancel to keep just the first submission, or submit another copy for review.'
  :'Cancel to keep just the saved photo. Saving another copy keeps both and uses more storage.'):possible
  ?(submission
    ?'You submitted a '+itemName+' with the same name and size, but the files aren’t identical. Submitting another copy sends this '+itemName+' for review and uses more storage.'
    :'A saved '+itemName+' has the same name and size, but the files aren’t identical. Saving another copy keeps both '+itemName+'s and uses more storage.')
  :(submission?'You already submitted this file.':'This file has already been saved.')+' No additional storage was used.';
 notify(title+'. '+message);
 const box=el('dialog',null,{class:'btd-duplicate','aria-labelledby':'btd-duplicate-title','aria-describedby':'btd-duplicate-note'});
 if(typeof box.showModal!=='function')return;
 const heading=el('h2',title,{id:'btd-duplicate-title',tabindex:'-1',autofocus:''});
 const actions=el('div',null,{class:'btd-duplicate-actions'}),content=el('div',null,{role:'status'});
 const close=button(possible?'Cancel':'Close',()=>box.close(),possible||submission?'':'secondary');
 const active=()=>valid(mark)&&box.isConnected&&box.open&&picker.isConnected;
 let gallery;
 if(!submission){
  const view=button('View saved copy',async()=>{
   if(!active()||view.disabled)return;
   view.disabled=true;content.textContent='Opening your saved copy…';
   try{
    const saved=await rpc('editor',{p_memorial:id});
    if(!active())return;
    const item=saved?.id===id&&saved.media?.find(m=>m.id===mediaId&&m.path&&(m.kind==='photo'||m.kind==='video'));
    if(!item)throw Error();
    gallery=privateGallery(box,mark,saved.media,saved.media_details||[],true,[item]);
    content.replaceChildren(gallery.card(item));
    view.remove();close.focus({preventScroll:true});
   }catch{
    if(!active())return;
    content.textContent='Unable to open this copy. Try again or check Photos & Media.';
    view.disabled=false;
   }
  });
  actions.append(view);
 }
 actions.append(close);
 if(possible){
  box.classList.add('btd-possible');
  heading.removeAttribute('autofocus');close.setAttribute('autofocus','');
  actions.append(button(submission?'Submit another copy':'Save another copy',()=>{
   if(active())box.close('different');
  },'secondary'));
 }
 box.append(heading,el('p',message,{id:'btd-duplicate-note'}));
 let previewUrl;
 if(visual){
  previewUrl=URL.createObjectURL(visual.file);
  const pair=el('div',null,{class:'btd-photo-comparison'});
  for(const [label,src] of [[submission?'Your earlier photo':'Already saved',visual.saved],['Your selection',previewUrl]]){
   const fig=el('figure');
   fig.append(el('img',null,{src,alt:label}),el('figcaption',label));pair.append(fig);
  }
  box.append(pair);
 }
 box.append(actions,content);
 root.append(box);box.showModal();
 // Exact matches are informational. A possible match pauses this upload until
 // an explicit choice. Revoking access or leaving the form always cancels it.
 let decide;
 const decision=possible?new Promise(resolve=>{decide=resolve;}):undefined;
 function dispose(){
  privateViews.delete(dispose);
  if(previewUrl)URL.revokeObjectURL(previewUrl);
  gallery?.dispose();box.remove();
  decide?.(false);
 }
 privateViews.add(dispose);
 box.addEventListener('close',()=>{
  const current=valid(mark)&&picker.isConnected&&box.isConnected;
  decide?.(current&&box.returnValue==='different');
  dispose();
  if(!current)return;
  if(!possible)picker.focus({preventScroll:true});
  else if(box.returnValue!=='different')requestAnimationFrame(()=>{
   if(valid(mark)&&picker.isConnected)(picker.closest('.btd-quick-dialog')?.querySelector('.btd-quick-preview button')||picker).focus({preventScroll:true});
  });
 },{once:true});
 return decision;
}
// A POST may have committed even if its response never reached this screen.
// Keep the selection for recovery. Only retry an uncertain POST after review.
const unconfirmedMedia=new WeakSet();
// One ID per selected File, including a retry when the original response was lost.
const uploadAttempts=new WeakMap();
// Reading available space never reserves space. The service still enforces the
// allowance while holding the memorial lock, even for uploads from another tab.
async function btdUploadSpace(id){
 let data,error;
 try{({data,error}=await client.rpc('btd_qa_storage_status',{p_mid:id}));}catch{error=true;}
 if(error||!Number.isSafeInteger(data?.available_bytes)||data.available_bytes<0)
  throw Error('Couldn’t verify storage. Check your connection and access, then try again.');
 return data;
}
function btdAvailableSize(n){
 // Round down to avoid promising an extra byte, especially near the limit.
 if(n<1024)return n+' byte'+(n===1?'':'s');
 const unit=n<1048576?1024:1048576;
 return (Math.floor(n*100/unit)/100).toLocaleString('en-US',{maximumFractionDigits:2})+(unit===1024?' KB':' MB');
}
function btdCapacityNotice(space,shared,size=0){
 const free=space.available_bytes;
 if(shared){
  if(!free)return 'Memorial storage is full. Please ask the owner about adding space.';
  return free<size?'This file needs more space than is available. Choose a smaller file or ask the owner about adding space.':'';
 }
 const guide=space.can_upgrade===true?' Open Settings & Privacy → Storage & memorial backup → Upgrade storage.':' Check Settings & Privacy → Storage & memorial backup.';
 if(!free)return 'Memorial storage is full.'+guide+' Items in Trash use storage for 30 days.';
 if(free<size)return 'There isn’t enough space for this file. '+btdAvailableSize(free)+' available. Choose a smaller file.'+guide;
 return btdAvailableSize(free)+' available for new uploads.';
}
// Advisory only. Recheck when the owner or contributor actually submits.
const btdUploadNotes=new WeakMap(),btdMediaAlerts=new WeakMap();
function btdAttachSpaceNote(picker,id,after,shared=false){
 const mark=epoch,note=el('p','',{class:'btd-upload-space',role:'status','aria-live':'polite',hidden:true});
 after.after(note);
 let revision=0;
 const display=(space,file,submitting=false)=>{
  ++revision;
  const text=!space?'':submitting&&file?.size>space.available_bytes
   ?shared?'':btdAvailableSize(space.available_bytes)+' available for new uploads.'
   :btdCapacityNotice(space,shared,file?.size);
  note.textContent=text;note.hidden=!text;
  note.style.fontWeight=space&&(!space.available_bytes||file?.size>space.available_bytes)?'bold':'normal';
 };
 const check=async file=>{
  const current=++revision;
  note.hidden=true;note.textContent='';
  if(file&&(!file.size||file.size>52428800))return;
  try{
   const info=await btdUploadSpace(id);
   if(current===revision&&valid(mark)&&note.isConnected)display(info,file);
  }catch{/* A failed advisory never authorizes a transfer. */}
 };
 btdUploadNotes.set(picker,display);
 return check;
}
function btdWatchFileSpace(picker,id,shared=false){
 const refresh=btdAttachSpaceNote(picker,id,picker.parentElement,shared);
 const update=()=>refresh(picker.files?.[0]);
 picker.addEventListener('change',update);
 if(shared)update();
 else btdMediaAlerts.set(picker,update);
}
// Only the signed-in user's own saved files and reservations may be matched.
// A full memorial can still reuse a photo or finish a reserved request.
async function btdCheckTransfer(options,shared,notify,ensure,picker,uncertain){
 const file=options.body,headers=options.headers,id=headers['x-memorial-id'],kind=headers['x-media-kind'];
 notify('Checking available storage…');
 const info=await btdUploadSpace(id);
 await ensure();
 btdUploadNotes.get(picker)?.(info,file,true);
 if(file.size<=info.available_bytes)return null;
 const warning=btdCapacityNotice(info,shared,file.size);
 if(kind==='audio'&&!uncertain)throw Error(warning);
 let result;
 try{
  const bytes=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
  const hash=Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
  await ensure();
  const {data,error}=await client.rpc('btd_qa_storage_match',{p_mid:id,p_request:headers['x-upload-request'],p_channel:shared?'family':'owner',p_kind:kind,p_bytes:file.size,p_digest:hash});
  if(!error)result=data;
 }catch{/* No verified match means no transfer. */}
 await ensure();
 if(result?.saved===true&&typeof result.id==='string'&&result.id.trim()&&(result.duplicate===true||uncertain))return result;
 if(result?.resume===true&&uncertain)return null;
 if(result?.in_progress===true)throw Error('This file is already uploading. Check your saved files before trying again.');
 if(uncertain&&!result)throw Error('We couldn’t verify the earlier upload. Check '+(shared?'Your submissions':'Photos & Media')+' before trying again.');
 throw Error(warning);
}
async function sendSelectedFile(endpoint,options,where,picker,notify,expectedUser){
 const mark=epoch;
 const file=options.body;
 options.headers['x-file-bytes']=String(file.size);
 if(!uploadAttempts.has(file)){
  if(!globalThis.crypto?.getRandomValues)throw Error('Please open this page in an up-to-date browser before uploading.');
  const bytes=crypto.getRandomValues(new Uint8Array(16));
  bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
  const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  uploadAttempts.set(file,[hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-'));
 }
 options.headers['x-upload-request']=uploadAttempts.get(file);
 const warning='We couldn’t confirm the upload. Check '+where+' before trying again to avoid a duplicate. If you’re unsure, contact support.';
 if(unconfirmedMedia.has(file)&&!confirm('This file may already be saved. Have you checked '+where+' and confirmed it is missing? Choose OK to send it again.'))throw Error(warning);
 const uncertain=()=>{unconfirmedMedia.add(file);return Error(warning);};
 const shared=endpoint==='pilot-collab-media',id=options.headers['x-memorial-id'];
 async function ensure(){
  const {data,error}=await client.auth.getSession();
  if(!valid(mark)||!picker?.isConnected||error||!expectedUser||data?.session?.user?.id!==expectedUser||!data.session.access_token)throw Error('Your account or memorial changed. Sign in again.');
  options.headers.authorization='Bearer '+data.session.access_token;
 }
 let response,result;
 async function send(){
  const matched=await btdCheckTransfer(options,shared,notify,ensure,picker,unconfirmedMedia.has(file));
  if(matched){result=matched;response={ok:true,status:200};return;}
  notify(shared?'Submitting file… keep this screen open.':'Uploading… keep this screen open.');
  try{response=await fetch(API+'/functions/v1/'+endpoint,options);}
  catch{throw uncertain();}
  if(response.status===413)throw Error('Choose a smaller file. The individual-file limit is 50 MB.');
  try{result=await response.json();}catch{throw uncertain();}
 }
 await send();
 if(response.status===409&&result?.possible_duplicate===true&&typeof result.id==='string'&&result.id.trim()&&
    ['photo','video'].includes(options.headers['x-media-kind'])&&valid(mark)&&picker?.isConnected){
  unconfirmedMedia.delete(file);
  const submission=endpoint==='pilot-collab-media';
  const confirmed=await showExistingMedia(options.headers['x-memorial-id'],result.id,mark,picker,{submission,notify,possible:true,kind:options.headers['x-media-kind']});
  if(!confirmed||!valid(mark)||!picker.isConnected)throw Error(submission?'No new copy was submitted.':'No new copy was added.');
  // Keep the same file and request ID. This consent applies only to this send.
  options.headers['x-confirm-different']='yes';
  await send();
 }
 if(!response.ok){
  if(response.status>=500||response.status===408)throw uncertain();
  if(response.status===403||result?.code==='storage_full'){
   // A different device may have used the remaining space during the upload.
   let latest;
   try{latest=await btdUploadSpace(id);}catch{}
   await ensure();
   if(latest&&latest.available_bytes<file.size){
    btdUploadNotes.get(picker)?.(latest,file,true);
    throw Error(btdCapacityNotice(latest,shared,file.size));
   }
   if(result?.code==='storage_full')throw Error('Storage changed during the upload. Check available space before trying again.');
   if(result?.error==='Upload not allowed or storage allowance reached')throw Error('Upload unavailable. Check your access and any unfinished uploads before trying again.');
  }
  if(result?.error==='Upload interrupted')throw Error('Upload interrupted. Reconnect, then try the selected file again.');
  throw Error(result?.error||'Could not upload this file. Check the file and your connection.');
 }
 if(result?.saved!==true||typeof result.id!=='string'||!result.id.trim())throw uncertain();
 unconfirmedMedia.delete(file);
 if(options.headers['x-confirm-different']==='yes'&&result.duplicate!==true)return {...result,anotherCopy:true};
 return result;
}
async function uploadFamilyFile(id,file,picker){
 if(!file||file.size<1||file.size>50*1048576)throw Error('Choose one file up to 50 MB.');
 let mime=(file.type||'').toLowerCase();const extensions={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif',webp:'image/webp',heic:'image/heic',heif:'image/heif',mov:'video/quicktime',mp4:'video/mp4',webm:'video/webm',m4a:'audio/mp4',wav:'audio/wav',mp3:'audio/mpeg',aac:'audio/aac',ogg:'audio/ogg'};
 if(mime==='audio/x-m4a')mime='audio/mp4';if(!mime||mime==='application/octet-stream')mime=extensions[file.name.split('.').pop().toLowerCase()]||'';
 const kind=mime.startsWith('image/')?'photo':mime.startsWith('video/')?'video':mime.startsWith('audio/')?'audio':null;if(!kind)throw Error('Choose a supported photo, video or audio file.');
 const mark=epoch;
 const active=()=>valid(mark)&&picker.isConnected;
 const session=async()=>{
  const {data,error}=await client.auth.getSession();
  if(error||!data?.session?.user?.id||!active())throw Error('Sign in again.');
  return data.session;
 };
 let auth=await session(),approved=false;
 if(kind==='photo'&&!unconfirmedMedia.has(file)){
  // The caller's own active submissions are a separate list. Never substitute
  // the private gallery, another contributor's files or the moderation queue.
  const current=await collabCall('dashboard',{p_mid:id});
  if(!active()||current?.id!==id)throw Error('Memorial access changed. Please reopen the shared memorial.');
  const files=Array.isArray(current.photo_checks)?current.photo_checks.filter(m=>m?.kind==='photo'&&['approved','pending'].includes(m.state)&&m.id&&m.path===id+'/'+m.id):[];
  if(files.length){
   const gallery=privateGallery(picker.parentElement,mark,files);
   try{
    const match=await similarSavedPhoto(id,file,files,gallery,active,say);
    if(!active()||!gallery.alive())throw Error('Memorial access changed. Please reopen the shared memorial.');
    if(match){
     // The role, account or review state can change while the photo loads.
     const recheck=async()=>{
      const updated=await collabCall('dashboard',{p_mid:id});
      const currentAuth=await session();
      if(auth.user.id!==currentAuth.user.id||updated?.id!==id||!updated.photo_checks?.some(m=>m.id===match.id&&m.kind==='photo'&&m.path===id+'/'+m.id&&['pending','approved'].includes(m.state)))throw Error('Access or submission changed. Refresh before trying again.');
     };
     await recheck();
     approved=await showExistingMedia(id,match.id,mark,picker,{submission:true,possible:true,kind,visual:{saved:match.url,file}});
     if(!approved||!active())throw Error('No new copy was submitted.');
     await recheck();
    }
   }finally{gallery.dispose();}
  }
  const refreshed=await session();
  if(auth.user.id!==refreshed.user.id)throw Error('Your account changed. Sign in again.');
  auth=refreshed;
 }

 const result=await sendSelectedFile('pilot-collab-media',{method:'POST',headers:{authorization:'Bearer '+auth.access_token,apikey:KEY,'content-type':mime,'x-memorial-id':id,'x-media-kind':kind,'x-file-label':encodeURIComponent(file.name.slice(0,150))},body:file},'Your submissions on the refreshed shared memorial',picker,say,auth.user.id);
 return approved&&!result.duplicate?{...result,anotherCopy:true}:result;
}
async function showCollaborator(id){
 const mark=epoch,d=await collabCall('dashboard',{p_mid:id});if(!valid(mark)||!d||d.id!==id)return;
 clear();addAccount();const h=document.querySelector('.hero h1');if(h)h.textContent='Shared memorial';
 const header=panel(d.name,roleTitle(d.role));header.append(el('p',roleDescription(d.role)),button('Your memorials',()=>run(boot),'secondary'));
 const manager=d.role==='co_manager';
 const add=panel('Submit a contribution','New content remains private until approved and published by the owner.');
 const sf=formFor(add,'Submit for approval',async m=>{await collabCall('submit',{p_mid:id,p_kind:kind.value,p_title:title.value,p_details:details.value,p_date:kind.value==='timeline'?(date.value||null):null});await refreshAfterContribution(m,()=>showCollaborator(id),'Contribution submitted for review.');});
 const kindLabel=el('label','Contribution type');const kind=el('select');for(const [v,t] of [['memory','Written memory'],['timeline','Timeline milestone'],['family','Family tree information']])kind.append(el('option',t,{value:v}));kindLabel.append(kind);sf.form.append(kindLabel);
 const title=field(sf.form,'Title or name','text',{required:true,maxlength:200});
 const date=field(sf.form,'Milestone date (optional)','date');const showDate=()=>{date.disabled=date.parentElement.hidden=kind.value!=='timeline';};kind.addEventListener('change',showDate);showDate();
 const details=field(sf.form,'Details','textarea',{maxlength:10000,rows:4});sf.submit();
 const mf=formFor(add,'Submit photo, video or recording',async m=>{
  const selected=file.files?.[0];file.disabled=true;
  let result;
  try{result=await uploadFamilyFile(id,selected,file);}finally{file.disabled=false;}
  file.value='';
  if(result.duplicate===true)return showExistingMedia(id,result.id,m,file,{submission:true});
  await refreshAfterContribution(m,()=>showCollaborator(id),result.anotherCopy?'Another copy was submitted for private review.':'File submitted for private review.');});
 const file=field(mf.form,'Choose file (up to 50 MB)','file',{required:true,accept:'image/*,video/*,audio/*,.m4a,.heic,.heif,.mov'});
 mf.form.append(el('small','Choose a JPG or JPEG if you want the owner to be able to publish a photo. Other supported photo formats remain private.',{class:'muted'}));
 mf.submit();btdWatchFileSpace(file,id,true);
 const review=panel(manager?'Family submissions':'Your submissions');renderCollabSubmissions(review,d.submissions||[],id,manager,()=>showCollaborator(id),mark);
 if(manager&&d.story){
  const story=panel('Edit saved life story','Changes are private until the owner publishes them.');
  const f=formFor(story,'Save life story',async m=>{await collabCall('save_story',{p_mid:id,p_name:n.value.trim(),p_birth:b.value||null,p_death:death?.value||null,p_bio:bio.value});if(valid(m)){await showCollaborator(id);say('Private life story saved.');}});
  const n=field(f.form,'Full name','text',{required:true,maxlength:200});n.value=d.story.name;
  const b=field(f.form,'Birth date','date');b.value=d.story.birth||'';const death=d.kind==='living'?null:field(f.form,'Date of passing','date');if(death)death.value=d.story.death||'';const bio=field(f.form,'Biography','textarea',{rows:7,maxlength:50000});bio.value=d.story.bio||'';f.submit();
  for(const [k,heading] of [['timeline','Life timeline'],['family','Family tree'],['memory','Written memories']]){
   const section=panel(heading,'Add or edit private saved entries. Only the owner can remove entries and publish changes.');
   let selected=null;
   const edit=formFor(section,'Save entry',async m=>{await collabCall('save_entry',{p_mid:id,p_id:selected,p_kind:k,p_title:entryTitle.value,p_details:entryDetails.value,p_date:k==='timeline'?(dt.value||null):null});if(valid(m)){await showCollaborator(id);say('Private entry saved.');}});
   const entryTitle=field(edit.form,'Title or name','text',{required:true,maxlength:200});let dt;if(k==='timeline')dt=field(edit.form,'Date','date');const entryDetails=field(edit.form,'Details','textarea',{rows:3,maxlength:10000});edit.submit();
   edit.form.append(button('Cancel editing',()=>{selected=null;edit.form.reset();},'secondary'));
   for(const e of (d.entries||[]).filter(e=>e.kind===k)){const row=el('div',null,{class:'row'});row.append(el('strong',e.title),el('p',[displayTypedDate(e.event_date),e.details].filter(Boolean).join(' · ')),button('Edit',()=>{selected=e.id;entryTitle.value=e.title;entryDetails.value=e.details||'';if(dt)dt.value=e.event_date||'';edit.form.scrollIntoView({block:'start',behavior:'smooth'});},'secondary'));section.append(row);}
  }
  const media=panel('Saved photos, videos and recordings');renderMediaFiles(media,{media:d.media||[]},mark);const guardian=panel('Legacy Guardian');loadGuardianPanel(id,guardian,mark,()=>showCollaborator(id));
 }
}

/* Full owner enhancements, scoped to the verified owner and the current saved memorial. */
async function parityCall(name,args){const {data,error}=await client.rpc('btd_parity_'+name,args);if(error)throw Error(error.message?.includes('Only already selected')?'Publish the corresponding photo or recording first.':error.message?.includes('First approve')?'First save the cemetery as public in the resting place section.':'Unable to save this option. Check the values, access and connection, then try again.');return data;}
function parityPanel(group,title,description){const p=el('section',null,{class:'panel'});p.append(el('h2',title));if(description)p.append(el('p',description,{class:'muted'}));const back=group.querySelector(':scope > .btd-nav-back');group.insertBefore(p,back||null);return p;}
function paritySelect(parent,label,options,value=''){const l=el('label',label),s=el('select');for(const [v,t] of options)s.append(el('option',t,{value:v}));if([...s.options].some(o=>o.value===String(value)))s.value=String(value);l.append(s);parent.append(l);return s;}
function parityCheck(parent,label,checked=false){const l=el('label',null,{class:'check'}),o=el('input',null,{type:'checkbox'});o.checked=!!checked;l.append(o,el('span',label));parent.append(l);return o;}
function parityField(parent,label,type,value='',attrs={}){const input=field(parent,label,type,attrs);input.value=value??'';return input;}
function mediaChoice(d){
 const files=d.media||[],title=selectorTitles(d.selectorOrder||files,files,d.media_details);
 return [['','No photo'],...files.filter(m=>m.kind==='photo'&&m.type==='image/jpeg').map(m=>[m.id,title(m)])];
}
function savedEntryDetails(p,d,id,kind,publication){
 const family=kind==='family',entries=(d.entries||[]).filter(e=>e.kind===kind);
 if(!entries.length){p.append(el('p',family?'Save a family member above to add a portrait.':'Add and save an entry above first.'));return;}
 const mark=epoch;
 const select=paritySelect(p,family?'Family member':'Milestone',entries.map(e=>[e.id,e.title]));
 const {form,submit}=formFor(p,family?'Save family details':'Save advanced milestone details',async stamp=>{
  if(!valid(mark)||!valid(stamp)||!p.isConnected)return;
  if(missing)throw Error('Choose a replacement or remove the unavailable portrait before saving.');
  const args={p_mid:id,p_entry:select.value,p_birth:birth?.value||null,p_death:death?.value||null,p_status:life?.value||'',p_bio:bio?.value||'',p_year:year?.value?Number(year.value):null,p_precision:precision?.value||'unknown',p_photo:photo.value||null,p_include:include.checked};
  const choice=pending;
  const current=()=>valid(mark)&&valid(stamp)&&p.isConnected&&select.value===args.p_entry&&choice===pending;
  if(family)args.p_include_portrait=!!(choice||photo.value)&&portraitConsent.checked;
  // Save only after the owner has reviewed the portrait. Keep the exact upload ID
  // for a retry if the second, family-specific save has a connection problem.
  if(choice&&(!choice.file||choice.person!==args.p_entry))throw Error('Wait for the portrait preview or choose a different photo.');
  const fields=choice?[select,...form.querySelectorAll('input,select,textarea')].map(n=>[n,n.disabled]):[];
  for(const [n] of fields)n.disabled=true;
  try{
   if(choice){
    if(!choice.uploaded){
     const upload=await ownerUploadFile(id,choice.file,'photo',message=>{if(current())portraitNote.textContent=message;},select,d.selectorOrder,portraitGallery);
     if(!current())return;
     if(upload?.saved!==true||typeof upload.id!=='string'||!upload.id.trim())throw Error('Upload could not be confirmed. Check Photos & Media before trying again.');
     choice.uploaded=upload.id;choice.reused=upload.duplicate===true;choice.anotherCopy=upload.anotherCopy===true;
    }
    args.p_photo=choice.uploaded;
    portraitNote.textContent=choice.reused?'Using your saved photograph. Attaching portrait…':'Photo saved privately. Attaching portrait…';
   }
   const result=await parityCall(family?'save_family_details':'save_entry_details',args);
   if(!current())return;
   if(family&&result!==true)throw Error('Could not confirm this save. Check your family member details before trying again.');
  }catch(err){
   if(!current())return;
   if(choice)portraitNote.textContent=choice.uploaded?'The photo is in Photos & Media. Tap Save family details again to attach it.':err.message;
   throw err;
  }finally{
   for(const [n,disabled] of fields)n.disabled=disabled;
  }
  await showMemorial(id);
  if(valid(stamp))say((choice?.reused?'Used your saved photograph. No additional storage was used. ':choice?.anotherCopy?'Another copy was saved privately. Your earlier photo is unchanged. ':'')+(family?'Family details saved privately. Review and publish the family tree when you’re ready.':'Advanced details saved privately. Republish selected content when ready.'));
 });
 let birth,death,life,bio,year,precision,photo,portraitConsent,loadPortrait;
 let missing=false,portraitGallery,pending=null,portraitNote;
 const saved=()=>(d.entry_details||[]).find(x=>x.entry_id===select.value)||{};
 if(family){
  const choices=mediaChoice(d);
  const files=(d.media||[]).filter(f=>f.kind==='photo'&&f.type==='image/jpeg');
  const existing=[...root.querySelectorAll('.panel')].map(node=>editorGalleries.get(node)).find(g=>g?.alive());
  const gallery=existing||privateGallery(p,mark,files,d.media_details||[]);
  portraitGallery=gallery;
  const editor=el('div',null,{class:'btd-family-portrait-editor'});
  form.append(editor);
  const pick=el('input',null,{type:'file',accept:'image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif',hidden:true,'aria-label':'New portrait photo'});
  let pickerFor=null;
  const choose=button('Choose photo from phone',()=>{
   if(!valid(mark)||!editor.isConnected||busy)return;
   pickerFor=select.value;pick.value='';pick.click();
  },'btd-pick-portrait');
  editor.append(el('h3','Family member portrait'),choose,pick,
   el('p','Preview a photo before you save. Up to 50 MB. Your original stays on your phone.',{class:'muted'}));
  photo=paritySelect(editor,'Or use a saved JPEG ('+files.length+')',choices);
  photo.disabled=!files.length;photo.parentElement.hidden=!files.length;
  const frame=el('div',null,{class:'btd-family-portrait-preview'});
  const note=el('p','',{role:'status',class:'btd-family-portrait-note'});
  const actions=el('div',null,{class:'btd-family-portrait-actions'});
  editor.append(frame,note,actions);portraitNote=note;
  const portraitSpace=btdAttachSpaceNote(select,id,note);
  portraitConsent=parityCheck(editor,'Include this portrait when I next publish this family member.');
  const steps=el('details',null,{class:'btd-family-photo-steps'});
  const list=el('ol');
  for(const line of [
   'Choose a portrait, check the portrait box and tap Save family details.',
   'In Family Tree, tap Manage who appears publicly and check the people you want visitors to see.',
   'Tap Publish selected family entries and confirm. This shares the portrait beside the person in the family tree.'
  ])list.append(el('li',line));
  steps.append(el('summary','How to share a portrait'),list,el('p','For a family portrait only, leave this picture unchecked in Publish & Design.'));
  const visibility=el('p','',{class:'muted'});
  editor.append(steps,visibility);
  const remove=button('Remove portrait',()=>{photo.value='';changePhoto();},'secondary');
  const reset=button('Undo photo changes',()=>loadPortrait(saved()),'secondary');
  const retry=button('Retry preview',()=>preview(),'secondary');
  actions.append(remove,reset,retry);
  const sharedElsewhere=id=>publication?.published===true&&publication.selected_photo_ids?.includes(id)===true;
  const approved=e=>!!e.photo_id&&(e.include_portrait??(e.include_details===true&&sharedElsewhere(e.photo_id)));
  function resetState(){
   const e=saved();
   reset.hidden=!pending&&(missing||((e.photo_id||'')===photo.value&&approved(e)===portraitConsent.checked));
  }
  let generation=0;
  const saveControl=()=>[...form.querySelectorAll('button')].find(b=>b.type==='submit');
  function discard(){
   generation++;
   if(pending)URL.revokeObjectURL(pending.url);
   pending=null;pick.value='';
   btdUploadNotes.get(select)?.(null);
   photo.options[0].textContent='No photo';
   const save=saveControl();if(save)save.disabled=false;
  }
  function dispose(){discard();privateViews.delete(dispose);}
  privateViews.add(dispose);
  // The family tree accepts JPEG portraits. Convert supported phone images
  // locally before sending a copy, without changing the source on the device.
  async function asJPEG(image,file,mime){
   if(mime==='image/jpeg')return file;
   const w=image.naturalWidth,h=image.naturalHeight;
   if(!(w>0&&h>0))throw Error();
   const ratio=Math.min(1,2048/Math.max(w,h));
   const canvas=el('canvas');
   canvas.width=Math.max(1,Math.round(w*ratio));canvas.height=Math.max(1,Math.round(h*ratio));
   try{
    const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.92));
    if(!blob?.size||blob.type!=='image/jpeg')throw Error();
    return new File([blob],'Family portrait.jpg',{type:'image/jpeg'});
   }finally{canvas.width=canvas.height=0;}
  }
  pick.addEventListener('change',()=>{
   const file=pick.files?.[0],person=select.value;
   const wrongPerson=pickerFor!==null&&pickerFor!==person;
   pick.value='';pickerFor=null;
   if(!file||wrongPerson||busy||!valid(mark)||!editor.isConnected)return;
   const mime=(file.type||'').toLowerCase().split(';')[0];
   const jpeg=mime==='image/jpeg'||((!mime||mime==='application/octet-stream')&&/\.jpe?g$/i.test(file.name));
   if(!jpeg&&!['image/png','image/webp','image/heic','image/heif'].includes(mime)){
    note.textContent='Choose a JPG, PNG, WebP or HEIC photo. Your current choice stays the same.';return;
   }
   if(!(file.size>0&&file.size<=50*1048576)){
    note.textContent='Choose a photo up to 50 MB. Your current choice stays the same.';return;
   }
   let url;
   try{url=URL.createObjectURL(file);}catch{note.textContent='Could not open that photo. Try another JPG.';return;}
   discard();
   const choice=pending={url,person,file:null,uploaded:null};
   const active=()=>valid(mark)&&editor.isConnected&&choice===pending&&person===select.value;
   const name=entries.find(e=>e.id===person)?.title||'this family member';
   photo.value='';photo.options[0].textContent='New photo from phone';
   missing=false;portraitConsent.checked=false;portraitConsent.disabled=true;portraitConsent.parentElement.hidden=true;
   resetState();remove.hidden=false;retry.hidden=true;visibility.hidden=true;frame.hidden=true;
   const save=saveControl();if(save)save.disabled=true;
   note.textContent='Preparing a private preview for '+name+'…';
   const image=el('img',null,{alt:'New portrait preview for '+name});
   function failed(){
    if(!active())return;
    frame.replaceChildren();frame.hidden=true;choice.file=null;
    note.textContent='Could not open this photo. Choose a JPG or tap Undo photo changes.';
   }
   image.onerror=failed;
   image.onload=async()=>{
    if(!active())return;
    try{
     const ready=await asJPEG(image,file,jpeg?'image/jpeg':mime);
     if(!active())return;
     choice.file=ready;portraitSpace(ready);frame.hidden=false;if(save)save.disabled=false;
     portraitConsent.disabled=false;portraitConsent.parentElement.hidden=false;
     note.textContent='Preview for '+name+'. Tap Save family details below to save this '+(jpeg?'photo':'JPEG copy')+' privately.';
     visibility.hidden=false;visibility.textContent='A copy stays in your private Photos & Media. Sharing a portrait in Family Tree leaves the gallery and header unchanged.';
    }catch{failed();}
   };
   frame.replaceChildren(image);image.src=url;
  });
  async function preview(){
   const token=++generation;
   const item=files.find(f=>f.id===photo.value);
   const active=()=>token===generation&&valid(mark)&&editor.isConnected&&gallery.alive();
   frame.replaceChildren();frame.hidden=true;retry.hidden=true;resetState();
   remove.hidden=!item&&!missing;
   portraitConsent.parentElement.hidden=!item;
   portraitConsent.disabled=!item;
   visibility.hidden=!item;
   const entry=saved();
   const legacy=entry.photo_id===photo.value&&entry.include_portrait==null&&entry.include_details===true;
   visibility.textContent=(legacy?'For this older portrait, check the portrait box and tap Save family details again to allow family-only sharing. ':'')+(sharedElsewhere(photo.value)?
    'This photo is also shared through Publish & Design. To keep it in the family tree only, uncheck it there and publish those changes. Check your header before confirming.':
    'Publish this portrait in Family Tree. Keep it unchecked in Publish & Design to leave it out of the gallery and header.');
   if(missing){note.textContent='The saved portrait is unavailable. Replace it or remove it before saving.';return;}
   if(!item){note.textContent=saved().photo_id?'Save family details to remove this portrait. Your original photo stays in Photos & Media.':'No portrait selected.';return;}
   note.textContent='Loading private preview…';
   const url=await gallery.fetchItem(item);
   if(!active())return;
   function failed(){
    if(!active())return;
    frame.replaceChildren();frame.hidden=true;retry.hidden=false;
    note.textContent='Could not preview this photo. Try again or choose a different photo.';
   }
   if(!url){failed();return;}
   const name=entries.find(e=>e.id===select.value)?.title||'this family member';
   const image=el('img',null,{alt:'Portrait preview for '+name});
   image.onerror=failed;
   image.onload=()=>{if(active()){note.textContent='Private preview for '+name;frame.hidden=false;}};
   frame.append(image);image.src=url;
  }
  function changePhoto(){
   discard();missing=false;portraitConsent.checked=false;preview();
  }
  loadPortrait=e=>{
   discard();
   missing=!!e.photo_id&&!files.some(f=>f.id===e.photo_id);
   photo.value=missing?'':e.photo_id||'';
   portraitConsent.checked=!missing&&approved(e);
   preview();
  };
  photo.addEventListener('change',changePhoto);
  portraitConsent.addEventListener('change',resetState);
  birth=parityField(form,'Date of birth (optional)','date');death=parityField(form,'Date of passing (optional)','date');
  life=paritySelect(form,'Life status',[['','Not provided'],['living','Living'],['deceased','Deceased'],['unknown','Unknown']]);
  bio=parityField(form,'Biography / special memories (optional)','textarea','',{rows:4,maxlength:5000});
 }else{
  precision=paritySelect(form,'Date precision',[['exact','Exact date from milestone'],['year','Year only'],['unknown','Date unknown']]);
  year=parityField(form,'Year (for a year-only milestone)','number','',{min:1,max:9999,step:1});
  photo=paritySelect(form,'Milestone photo (JPEG from saved photos)',mediaChoice(d));
 }
 const include=parityCheck(form,family?'Include dates, life status and biography when I next publish this family member.':'Include these extra details when I next publish this timeline. A linked milestone photo must also be selected for public sharing.');
 function sync(){
  const e=saved();
  include.checked=!!e.include_details;
  if(family){birth.value=e.birth_date||'';death.value=e.death_date||'';life.value=e.life_status||'';bio.value=e.biography||'';loadPortrait(e);}
  else{year.value=e.event_year||'';precision.value=e.date_precision||'exact';photo.value=e.photo_id||'';}
 }
 select.addEventListener('change',sync);sync();submit();return portraitGallery;
}
// Private owner suggestions only. The caller must ask before saving any label.
function familySuggestions(entries,links){
 const result=new Map(),people=new Map();
 const up=['','Parent','Grandparent','Great-grandparent','Great-great-grandparent'];
 const down=['','Child','Grandchild','Great-grandchild','Great-great-grandchild'];
 const normalize=value=>String(value??'').trim().toLowerCase().replace(/[ _-]+/g,'');
 const relation=new Map();
 for(let n=1;n<=4;n++){
  relation.set(normalize(up[n]),-n);relation.set(normalize(down[n]),n);
 }
 const anchors=new Map(relation);
 for(const [name,n] of relation){
  const variants=n<0?['mother','father','mom','dad']:['son','daughter'];
  for(const word of variants)anchors.set(name.replace(/(parent|child)$/,word),n);
 }
 for(const e of entries||[]){
  if(e?.kind!=='family'||!e.id)continue;
  if(people.has(e.id))return result;
  const detail=String(e.details??'').trim();
  people.set(e.id,{id:e.id,name:String(e.title||'').trim(),blank:!detail,anchor:anchors.get(normalize(detail)),edges:[],lateral:new Set()});
 }
 for(const link of links||[]){
  const a=people.get(link?.member_id),b=people.get(link?.related_id);
  const step=relation.get(normalize(link?.relationship));
  if(!a||!b)continue;
  if(!step){
   if(['spouse','partner','sibling'].includes(link.relationship)){
    a.lateral.add(b);b.lateral.add(a);
   }
   continue;
  }
  // When A is a parent of B, B is one generation further down.
  a.edges.push([b,-step]);b.edges.push([a,step]);
 }
 // Check each line of descent for inconsistent generations, cycles
 // or conflicting saved labels. Two linear passes avoid enumerating paths.
 for(const start of people.values()){
  if(start.offset!==undefined)continue;
  const component=[start],queue=[];
  let origin,conflict=false;
  start.offset=0;
  for(const person of component){
   if(person.anchor){
    const expected=person.anchor-person.offset;
    if(origin!==undefined&&origin!==expected)conflict=true;
    origin=expected;queue.push(person);person.reached=true;
   }
   for(const [other,step] of person.edges){
    if(person.lateral.has(other))conflict=true;
    const offset=person.offset+step;
    if(other.offset===undefined){other.offset=offset;component.push(other);}
    else if(other.offset!==offset)conflict=true;
   }
  }
  if(conflict||!queue.length)continue;
  // Only walk *away* from the subject. A parent's other children and a
  // child's other parents cannot be classified by generation alone.
  for(const person of queue){
   const depth=origin+person.offset;
   for(const [other,step] of person.edges){
    if(depth*step<=0||other.reached||!other.blank)continue;
    const label=(depth>0?down:up)[Math.abs(depth+step)];
    if(!label||!person.name)continue;
    other.reached=true;queue.push(other);
    result.set(other.id,{label,via:person.name});
   }
  }
 }
 return result;
}

function displayFamilySuggestions(p,d,id,mark,subject){
 const hints=familySuggestions(d.entries,d.family_links);
 if(!hints.size)return;
 const area=el('section',null,{class:'btd-family-suggestions'});
 area.append(el('h3','Suggested relationships to '+(subject||'the person this keepsake honors')),
  el('p','Review each suggestion. Saving adds it to your private tree. Publish separately when you’re ready.'));
 for(const person of d.entries){
  const hint=hints.get(person.id);if(!hint)continue;
  const row=el('div',null,{class:'btd-family-suggestion'});
  row.append(el('strong',person.title),el('p','Based on the connection to '+hint.via+'.'));
  row.append(button('Save as '+hint.label,()=>run(async stamp=>{
   const current=()=>valid(mark)&&valid(stamp)&&p.isConnected;
   if(!current())return;
   const latest=await parityCall('owner',{p_mid:id});
   if(!current())return;
   const entry=latest?.entries?.find(e=>e.id===person.id&&e.kind==='family');
   const check=familySuggestions(latest?.entries,latest?.family_links).get(person.id);
   if(!latest?.editable||!entry||entry.title!==person.title||check?.label!==hint.label||check.via!==hint.via)
    throw Error('The family tree changed. Reopen it to check the current relationships.');
   const result=await rpc('save_entry',{p_memorial:id,p_kind:'family',p_id:entry.id,p_title:entry.title,p_details:hint.label,p_event_date:null});
   if(!current())return;
   if(result?.saved!==true)throw Error('Could not confirm this suggestion. Review the saved family member before trying again.');
   await showMemorial(id);
   if(valid(stamp))say('Relationship saved privately. Use Manage who appears publicly to share the change.');
  }),'secondary'));
  area.append(row);
 }
 p.append(area);
}
function advancedFamilyLinks(p,d,id,mark,subject,gallery,saved={full_name:subject}){
 const people=(d.entries||[]).filter(e=>e.kind==='family'),names=new Map(people.map(e=>[e.id,e.title]));
 if(people.length<2){p.append(el('p','Add at least two family members to connect them.'));return;}
 const options=people.map(e=>[e.id,e.title]);const relations=[['parent','Parent of'],['child','Child of'],['spouse','Spouse of'],['partner','Partner of'],['sibling','Sibling of'],['grandparent','Grandparent of'],['grandchild','Grandchild of'],
  ['great-grandparent','Great-grandparent of'],['great-grandchild','Great-grandchild of'],
  ['great-great-grandparent','Great-great-grandparent of'],['great-great-grandchild','Great-great-grandchild of'],['other','Related to']];
 p.append(el('p','Choose the parent first, then “Parent of”, then their child. To share the connection, check “Include connection” before saving. Under “Manage who appears publicly”, select both people and everyone else you want visible. Choose “Publish selected family entries”.',{class:'btd-help-note'}));
 displayFamilySuggestions(p,d,id,mark,subject);
 let linkId=null;
 const {form,submit}=formFor(p,'Save family connection',async stamp=>{
  if(person.value===related.value)throw Error('Choose two different people.');
  await parityCall('save_link',{p_mid:id,p_id:linkId,p_member:person.value,p_related:related.value,p_relation:relation.value,p_note:note.value,p_share:share.checked});
  if(valid(stamp)){await showMemorial(id);say('Family connection saved. Check Connected Family Tree for suggestions. Publish separately when ready.');}
 });
 const person=paritySelect(form,'First family member',options);const relation=paritySelect(form,'Relationship',relations);const related=paritySelect(form,'Second family member',options,people[1].id);
 const note=parityField(form,'Relationship note (optional)','text','',{maxlength:300});const share=parityCheck(form,'Include connection next time both people are selected and published.');
 submit();form.append(button('Cancel editing',()=>{linkId=null;form.reset();person.value=people[0].id;related.value=people[1].id;},'secondary'));
 const list=el('div',null,{class:'btd-connected-tree'});p.append(list);
 const labelFor=r=>relations.find(x=>x[0]===r)?.[1]||r;
 for(const l of d.family_links||[]){const row=el('div',null,{class:'btd-family-connection row'});row.append(el('strong',names.get(l.member_id)||'Family member'),el('span',labelFor(l.relationship),{class:'btd-family-edge'}),el('strong',names.get(l.related_id)||'Family member'));if(l.note)row.append(el('p',l.note));row.append(button('Edit connection',()=>{linkId=l.id;person.value=l.member_id;related.value=l.related_id;relation.value=l.relationship;note.value=l.note||'';share.checked=l.share_link;form.scrollIntoView({block:'start',behavior:'smooth'});},'secondary'),button('Remove connection',()=>run(async stamp=>{if(!confirm('Remove this relationship? Family member records remain saved.'))return;await parityCall('remove_link',{p_mid:id,p_id:l.id});if(valid(stamp)){await showMemorial(id);say('Connection removed privately. Republish to update the public tree.');}}),'secondary'));list.append(row);}
 if(!(d.family_links||[]).length)list.append(el('p','No connections yet. Your saved family members are still here.'));
 const dialog=el('dialog',null,{class:'btd-tree-dialog','aria-label':'Family relationship viewer'});p.append(dialog);
 dialog.append(el('h2','Family tree connections'),button('Close',()=>dialog.close(),'secondary'));
 const tree=draftFamilyTree(dialog,d,saved,people);
 for(const person of people){
  const row=el('div',null,{class:'row'});
  row.append(el('strong',person.title),el('p',person.details||''));tree.panel.append(row);
 }
 const display=el('div',null,{class:'btd-connected-tree'});tree.panel.append(display);
 const faces=new Map(),media=new Map((d.media||[]).filter(f=>f.kind==='photo'&&f.type==='image/jpeg').map(f=>[f.id,f]));
 const portraits=new Map((d.entry_details||[]).map(e=>[e.entry_id,media.get(e.photo_id)]));
 function node(key){
  const item=el('strong',names.get(key)||'Family member'),photo=portraits.get(key);
  if(photo){if(!faces.has(photo))faces.set(photo,[]);faces.get(photo).push(item);}
  return item;
 }
 for(const l of d.family_links||[]){
  const r=el('div',null,{class:'btd-family-connection'});
  r.append(node(l.member_id),el('span',labelFor(l.relationship),{class:'btd-family-edge'}),node(l.related_id));
  display.append(r);
 }
 if(!display.children.length)display.append(el('p','Save a family connection to see it here.'));
 dialog.append(button('Close family tree',()=>dialog.close(),'secondary'));
 p.append(button('View family connections full screen',async()=>{
  if(!valid(mark)||!dialog.isConnected||dialog.open)return;
  if(typeof dialog.showModal==='function')dialog.showModal();else dialog.open=true;
  tree.mount();dialog.scrollTop=0;
  if(!gallery)return;
  for(const [photo,nodes] of faces){
   const active=()=>valid(mark)&&dialog.isConnected&&dialog.open&&gallery.alive();
   if(!active())return;
   const url=await gallery.fetchItem(photo);
   if(!active())return;
   if(!url)continue;
   for(const label of nodes){
    if(label.querySelector('img'))continue;
    const image=el('img',null,{alt:'',class:'btd-family-face'});image.onerror=()=>image.remove();image.src=url;label.prepend(image);
   }
  }
 },'secondary'));
}
function advancedMedia(p,d,id,pub,extras){
 const files=d.media||[];if(!files.length){p.append(el('p','Upload a photo, video or recording first.'));return;}
 const fileTitle=selectorTitles(d.selectorOrder||files,files,d.media_details);
 const pick=paritySelect(p,'Choose a photo, video or recording',files.map(m=>[m.id,fileTitle(m)]));
 const {form,submit}=formFor(p,'Save title, caption and date',async mark=>{await parityCall('save_media',{p_mid:id,p_media:pick.value,p_title:title.value,p_caption:caption.value,p_date:date.value||null});if(valid(mark)){await showMemorial(id);say('Media details saved privately. Select captions to publish them.');}});
 const title=parityField(form,'Display title','text','',{maxlength:200}),caption=parityField(form,'Caption / memory description','textarea','',{rows:4,maxlength:2000}),date=parityField(form,'Memory date','date');
 function sync(){const m=(d.media_details||[]).find(m=>m.media_id===pick.value)||{};title.value=m.title||'';caption.value=m.caption||'';date.value=m.memory_date||'';}pick.addEventListener('change',sync);sync();submit();
 if(!pub||!extras){p.append(el('p','Refresh to check sharing choices before publishing captions.'));return;}
 p.append(el('h3','Publish selected captions'),el('p','Only files already selected for public sharing are eligible. Review each caption for private information before publishing.'));
 const authorized=new Set([...(pub?.selected_photo_ids||[]),...(extras?.media_ids||[])]), selected=new Set((d.public_meta?.media||[]).map(m=>m.id)),checks=[];
 for(const m of d.media_details||[]){if(!authorized.has(m.media_id))continue;const file=files.find(x=>x.id===m.media_id);checks.push({id:m.media_id,box:parityCheck(p,(file?fileTitle(file):m.title||'Saved memory')+(m.caption?' — '+m.caption.slice(0,100):''),selected.has(m.media_id))});}
 if(!checks.length)p.append(el('p','No captions are saved for media currently selected for public sharing.'));
 p.append(button('Publish selected captions',()=>run(async mark=>{const ids=checks.filter(x=>x.box.checked).map(x=>x.id);if(!confirm('Publish the selected media titles, dates and captions? Unselected captions remain private.'))return;await parityCall('publish_media_metadata',{p_mid:id,p_ids:ids,p_confirm:true});if(valid(mark)){await showMemorial(id);say('Selected media captions updated.');}})));
}
function advancedResting(p,d,id,extras){
 const r=d.resting||{};
 const savedName=(extras?.cemetery||'').trim();
 const publicPlace=extras?.resting_public===true&&!!savedName;
 const {form,submit}=formFor(p,'Save address and map details',async mark=>{
  if(!form.isConnected)return;
  if((lat.value==='')!==(lon.value===''))throw Error('Provide both latitude and longitude, or leave both blank.');
  feedback.textContent='';
  const share=visible.checked;
  const submitted={address:address.value.trim(),plot:plot.value.trim(),latitude:lat.value===''?null:Number(lat.value),longitude:lon.value===''?null:Number(lon.value)};
  if(share){
   if(!submitted.address&&!submitted.plot&&submitted.latitude===null){
    feedback.textContent='There are no details to share. Enter the burial plot, an address or coordinates. To hide all three, uncheck sharing and save.';
    plot.focus();say(feedback.textContent);return;
   }
   if(!publicPlace)throw Error('First save the main cemetery as public above.');
   // The two panels load independently. Confirm only the saved name still shown on this screen.
   const section=p.closest('[data-section="resting"]');
   const name=section?.querySelector('[data-resting-name]'),shown=section?.querySelector('[data-resting-public]');
   if(!name||!shown||name.disabled||shown.disabled)throw Error('The resting place is unavailable. Refresh and try again.');
   if(name.value.trim()!==savedName||!shown.checked)throw Error('Save the resting place above first. Then review the address, plot and map for the saved cemetery.');
   const summary=['Burial plot: '+(submitted.plot||'Not included'),'Street address: '+(submitted.address||'Not included'),'GPS: '+(submitted.latitude===null?'Not included':submitted.latitude+', '+submitted.longitude),'Directions: '+(submitted.latitude!==null?'Use GPS':submitted.address?'Use street address':'No map button')].join('\n');
   if(!confirm('Share these details for “'+savedName+'” with anyone who opens this memorial?\n\n'+summary))return;
  }
  const saved=await parityCall('save_resting',{p_mid:id,p_address:submitted.address,p_plot:submitted.plot,p_lat:submitted.latitude,p_lon:submitted.longitude,p_visible:share,p_confirm:share});
  if(saved!==true)throw Error('Could not save the address and map details. Please retry.');
  if(!valid(mark))return;
  let stored;
  try{stored=(await parityCall('owner',{p_mid:id}))?.resting;}catch{}
  if(!valid(mark))return;
  const coordMatches=(v,w)=>w===null?v==null||v==='':v!=null&&v!==''&&Math.abs(Number(v)-w)<0.0000001;
  if(!stored||stored.visible!==share||String(stored.address??'').trim()!==submitted.address||String(stored.plot??'').trim()!==submitted.plot||
     !coordMatches(stored.latitude,submitted.latitude)||!coordMatches(stored.longitude,submitted.longitude)){
   feedback.textContent='We could not verify the saved details. Check the public page before sharing the link. Your entries are still here to review and save again.';
   say(feedback.textContent);feedback.focus();return;
  }
  await showMemorial(id);
  if(valid(mark))say(share?'Sharing details for “'+savedName+'”. Burial plot: '+(submitted.plot||'Not included')+'. '+(submitted.latitude!==null?'Directions use GPS.':submitted.address?'Directions use the street address.':'No address or map button.'):'Address and map details saved privately.');
 });
 const address=parityField(form,'Cemetery street address','text',r.address,{maxlength:300}),plot=parityField(form,'Section / lot / burial plot','text',r.plot,{maxlength:200}),lat=parityField(form,'Latitude (optional)','number',r.latitude,{min:-90,max:90,step:'any'}),lon=parityField(form,'Longitude (optional)','number',r.longitude,{min:-180,max:180,step:'any'});
 plot.placeholder='Example: Section A, Row 3, Space 12';
 plot.autocomplete='off';
 const help=el('p','To share just a burial plot, enter it in Section / lot / burial plot. Leave the street address and both GPS fields blank.',{class:'btd-help-note'});
 plot.closest('label').after(help);
 const feedback=el('p','',{role:'alert',tabindex:'-1',class:'btd-help-note'});
 form.append(feedback);
 const visible=parityCheck(form,'Share the address, plot and map coordinates on the public memorial',publicPlace&&r.visible===true);submit();const preview=el('a','Preview map location',{target:'_blank',rel:'noopener noreferrer'});function link(){const q=lat.value&&lon.value?lat.value+','+lon.value:address.value.trim();preview.hidden=!q;if(q)preview.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q);}for(const x of [address,lat,lon])x.addEventListener('input',link);link();form.append(preview);
}
function renderActivitySummary(notifications,activity){
 const activitySummary=el('div',null,{class:'btd-owner-stats'});
 if(activity){
  const count=Number(activity.pending_count)||0;
  for(const [n,t] of [[Number(activity.candle_count)||0,'Candles lit'],[count,'Memories awaiting review']]){
   const card=el('div',null,{class:'btd-owner-stat'});card.append(el('strong',String(n)),el('span',t));activitySummary.append(card);
  }
  notifications.append(activitySummary);
  if(!count)notifications.append(el('p','No visitor memories awaiting approval.',{class:'muted'}));
  if(activity.candles?.length){
   notifications.append(el('h3','Recent named candles'));
   for(const c of activity.candles.slice(0,8)){
    const row=el('div',null,{class:'row'});row.append(el('strong',c.display_name+' lit a candle'),el('p',new Date(c.created_at).toLocaleString(),{class:'muted'}));notifications.append(row);
   }
  }
  if(count){
   notifications.append(el('h3','Memories awaiting approval'));
   for(const m of (activity.memories||[]).filter(m=>m.status==='pending').slice(0,8)){
    const row=el('div',null,{class:'row'});row.append(el('strong',(m.display_name||'Anonymous')+' shared a memory'));notifications.append(row);
   }
  }
 }else notifications.append(el('p','Visitor activity is not available for this memorial yet.',{class:'muted'}));
}
// Update just the read-only rows. Never rebuild a user's unsaved editor,
// visitor settings, phone preferences or other memorial sections on a push.
function bindActivity({id,current,sections,select,notifications,summary,tributes,overviewNote,navButton,initial}){
 const group=sections.get('notifications');
 const inbox=el('section',null,{class:'panel','aria-labelledby':'qa-inbox-heading'});
 const heading=el('h2','Activity inbox',{id:'qa-inbox-heading'});
 const message=el('p','Loading activity…',{role:'status',class:'muted'});
 const entries=el('div');
 inbox.append(heading,message,entries);
 notifications.after(inbox);
 const prefs=parityPanel(group,'Notification preferences');
 const live=()=>valid(current)&&group.isConnected;
 let version=0;
 function renderSummary(data){
  summary.replaceChildren();
  renderActivitySummary(summary,data);
  const count=Number(data.pending_count)||0;
  navButton.querySelector('.btd-notification-badge')?.remove();
  if(count)navButton.append(el('span',String(count)+' awaiting review',{class:'btd-notification-badge'}));
  if(overviewNote)overviewNote.textContent=data.candle_count+' candles lit · '+count+' memories awaiting approval';
  if(tributes){
   const note=tributes.querySelector('p:nth-of-type(2)');
   if(note)note.textContent=overviewNote?.textContent||data.candle_count+' candles lit · '+count+' memories awaiting approval';
   const rows=tributes.querySelector('[data-review-rows]');
   if(rows){rows.replaceChildren();drawTributeRows(id,rows,data);}
  }
  if(initial)Object.assign(initial,data);
 }
 function read(item){
  return run(async mark=>{
   await parityCall('read_notice',{p_mid:id,p_id:item?.id??null});
   if(valid(mark)&&live())await refresh({focus:true});
  });
 }
 function renderInbox(d){
  entries.replaceChildren();
  if(!prefs.querySelector('form'))renderNoticePreferences(id,prefs,d.prefs||{});
  entries.append(el('p',String(d.unread||0)+' unread notifications',{class:'btd-help-note'}));
  if(!d.items?.length)entries.append(el('p','No activity yet.'));
  if(d.unread)entries.append(button('Mark all as read',()=>read(null),'secondary'));
  for(const item of d.items||[]){
   const row=el('div',null,{class:'row'});
   row.append(el('strong',item.title),el('p',new Date(item.created_at).toLocaleString()+(item.read_at?' · Read':' · Unread'),{class:'muted'}));
   if(!item.read_at)row.append(button('Mark as read',()=>read(item),'secondary'));
   entries.append(row);
  }
 }
 async function refresh({focus=false,initialLoad=false}={}){
  if(!live())return;
  const request=++version;
  const [activity,notices]=await Promise.allSettled([
   initialLoad&&initial?initial:client.rpc('btd_pilot_owner_tributes',{p_memorial_id:id}).then(r=>{
    if(r.error||!r.data)throw Error();return r.data;
   }),
   parityCall('notifications',{p_mid:id})
  ]);
  if(!live()||request!==version)return;
  if(activity.status==='fulfilled'&&activity.value!==initial)renderSummary(activity.value);
  if(notices.status==='fulfilled'&&notices.value){
   savedPhonePreferences.set(group,notices.value.prefs||null);renderInbox(notices.value);
  }else savedPhonePreferences.delete(group);
  const ok=activity.status==='fulfilled'&&notices.status==='fulfilled'&&!!notices.value;
  message.hidden=ok;
  message.textContent=ok?'':'Some activity could not be refreshed. Tap Refresh activity to try again.';
  if(focus&&!group.hidden){
   focusActivity(heading);
   requestAnimationFrame(()=>{if(live()&&!group.hidden&&document.activeElement===heading)heading.scrollIntoView({block:'start',behavior:'instant'});});
  }
 }
 const view={id,live,refresh,
  open(){select('notifications',false);focusActivity(heading);refresh({focus:true});},
  resume(){if(!group.hidden||sections.get('tributes')?.hidden===false)refresh();}
 };
 activityView=view;
 notifications.append(button('Refresh activity',()=>refresh({focus:true}),'secondary'));
 refresh({initialLoad:true});
 return view;
}
function renderNoticePreferences(id,p,pref){
 const {form,submit}=formFor(p,'Save notification preferences',async mark=>{
 await parityCall('notification_prefs',{p_mid:id,p_birthday:birthday.checked,p_remembrance:anniversary.checked,p_family:family.checked,p_push:push.checked,p_timezone:tz.value.trim()});if(valid(mark)){await showMemorial(id);say('Notification preferences saved. Phone delivery requires enabling this device in Phone notifications.');}
 });
 const birthday=parityCheck(form,isLiving(id)?'Annual birthday reminder':'Birthday remembrance each year',pref.birthday),anniversary=parityCheck(form,'Remembrance anniversary each year',pref.remembrance),family=parityCheck(form,'Family invitation and contribution activity',pref.family),push=parityCheck(form,'Also deliver these reminders to my enabled phone(s)',pref.send_push);
 if(isLiving(id))anniversary.parentElement.remove();
 const tz=parityField(form,'Time zone (IANA name)','text',pref.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone||'America/Chicago',{required:true,maxlength:100});form.append(el('p','February 29 anniversaries are observed on February 28 in non-leap years. You can turn reminders off at any time.',{class:'muted'}));submit();
}
async function loadGuardianPanel(id,p,current,refresh){
 try{
 const d=await parityCall('guardian_state',{p_mid:id});if(!valid(current)||!p.isConnected)return;
 p.append(el('p','Choose a trusted, verified co-manager to be your legacy guardian. A guardian nomination does not transfer ownership or billing. Any succession request requires separate identity and ownership review.'));
 const active=(d.nominations||[]).some(g=>['pending','accepted','review_requested'].includes(g.state));
 if(d.owner&&!active&&d.eligible?.length){const choice=paritySelect(p,'Choose an accepted co-manager',d.eligible.map(x=>[x.id,x.email]));p.append(button('Nominate guardian',()=>run(async mark=>{if(!confirm('Nominate this verified co-manager as legacy guardian? They must accept.'))return;await parityCall('guardian_nominate',{p_mid:id,p_invite:choice.value,p_confirm:true});if(valid(mark)){await refresh();say('Guardian nomination created.');}})));}
 else if(d.owner&&!active)p.append(el('p','Invite a co-manager above and have them accept before nominating a guardian.'));
 for(const g of d.nominations||[]){const row=el('div',null,{class:'row'});row.append(el('strong',g.email||'Legacy guardian'),el('p',g.state.replaceAll('_',' '),{class:'muted'}));
 const action=(label,key,msg)=>button(label,()=>run(async mark=>{if(!confirm(msg))return;await parityCall('guardian_action',{p_mid:id,p_id:g.id,p_action:key,p_confirm:true});if(valid(mark)){await refresh();say('Guardian status updated.');}}),'secondary');
 if(d.owner&&['pending','accepted','review_requested'].includes(g.state))row.append(action('Revoke guardian','revoke','Revoke the guardian nomination? Existing co-manager access is managed separately.'));
 if(d.owner&&g.state==='review_requested')row.append(action('Object to succession request','object','Object to this succession request? Ownership remains with you.'));
 if(!d.owner&&g.state==='pending')row.append(action('Accept nomination','accept','Accept this legacy guardian nomination? It does not transfer ownership.'),action('Decline nomination','decline','Decline nomination?'));
 if(!d.owner&&g.state==='accepted')row.append(action('Request succession review','request','Request a formal succession review? This will not transfer ownership. Contact support for identity and legal documentation.'));
 if(!d.owner&&g.state==='review_requested')row.append(action('Withdraw succession request','withdraw','Withdraw your request?'));
 if(g.state==='review_requested')row.append(el('a','Contact support for verified succession review',{href:'mailto:support@beyondthedates.life'}));p.append(row);}
 }catch{if(valid(current)&&p.isConnected)p.append(el('p','Guardian settings could not be loaded.'));}
}
const ZIP_CRC_TABLE=(()=>{const a=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;a[n]=c>>>0;}return a;})();
function zipCRC(bytes){let c=0xffffffff;for(const b of bytes)c=ZIP_CRC_TABLE[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
function zipRecord(size){const a=new Uint8Array(size),v=new DataView(a.buffer);return {a,u16:(i,n)=>v.setUint16(i,n,true),u32:(i,n)=>v.setUint32(i,n,true)};}
// The dashboard may have been open for hours. Load all export sections from
// one owner-only snapshot and validate identities before requesting any bytes.
function verifyArchiveSnapshot(id,snapshot){
 const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(x);
 if(!uuid(id)||snapshot?.version!==1)return false;
 const {saved,enhancements,publication,family,extras,tributes,digests}=snapshot;
 if(![saved,enhancements,publication,family,extras,tributes,digests].every(object)
   ||saved.id!==id||typeof saved.full_name!=='string'||!Array.isArray(saved.entries)
   ||!Array.isArray(saved.media)||!Array.isArray(enhancements.media)||!Array.isArray(enhancements.media_details)
   ||saved.media.length!==enhancements.media.length||saved.media.length!==Object.keys(digests).length)return false;
 const files=new Map();
 for(const file of saved.media){
  if(!uuid(file?.id)||files.has(file.id)||file.path!==id+'/'+file.id
    ||!Number.isSafeInteger(file.bytes)||file.bytes<=0||file.bytes>50*1048576
    ||!['photo','video','audio'].includes(file.kind)||typeof file.content_type!=='string'
    ||typeof file.label!=='string'||typeof digests[file.id]!=='string'||!/^[a-f0-9]{64}$/.test(digests[file.id]))return false;
  files.set(file.id,file);
 }
 const seen=new Set();
 for(const row of enhancements.media){
  const file=files.get(row?.id);
  if(!file||seen.has(file.id)||row.path!==file.path||row.bytes!==file.bytes||row.kind!==file.kind
    ||row.type!==file.content_type||row.label!==file.label)return false;
  seen.add(file.id);
 }
 if(!enhancements.media_details.every(t=>files.has(t?.media_id)))return false;
 // An unpublished snapshot can retain its previous selection IDs. Those IDs
 // cannot authorize storage reads. Only the verified saved files above can.
 return true;
}
// JSON property order is not meaningful. Array order is part of the export.
function sameArchiveSnapshot(a,b){
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const keys=Object.keys(a);
 return keys.length===Object.keys(b).length&&keys.every(k=>Object.prototype.hasOwnProperty.call(b,k)&&sameArchiveSnapshot(a[k],b[k]));
}
function archiveZip64(record,index,value){
 record.u32(index,value%4294967296);record.u32(index+4,Math.floor(value/4294967296));
}
// Files are individually capped at 50 MB, but a larger plan can take their
// combined offsets beyond classic ZIP limits. Only use ZIP64 when needed.
function archiveHeaders(name,length,crc,offset){
 if(length>=0xffffffff||name.length>=0xffff||!Number.isSafeInteger(offset))throw Error('This backup is too large to prepare here. Save individual copies or contact support.');
 const use64=offset>=0xffffffff,extra=use64?12:0;
 const h=zipRecord(30+name.length),c=zipRecord(46+name.length+extra);
 h.u32(0,0x04034b50);h.u16(4,use64?45:20);h.u16(6,0x800);h.u16(12,0x0021);h.u32(14,crc);
 h.u32(18,length);h.u32(22,length);h.u16(26,name.length);h.a.set(name,30);
 c.u32(0,0x02014b50);c.u16(4,use64?45:20);c.u16(6,use64?45:20);c.u16(8,0x800);c.u16(14,0x0021);c.u32(16,crc);
 c.u32(20,length);c.u32(24,length);c.u16(28,name.length);c.u16(30,extra);c.u32(42,use64?0xffffffff:offset);c.a.set(name,46);
 if(use64){const p=46+name.length;c.u16(p,1);c.u16(p+2,8);archiveZip64(c,p+4,offset);}
 return [h.a,c.a];
}
function archiveEnd(count,length,offset){
 const use64=count>=0xffff||offset+length>=0xffffffff;
 const end=zipRecord(22);
 end.u32(0,0x06054b50);end.u16(8,Math.min(count,0xffff));end.u16(10,Math.min(count,0xffff));
 end.u32(12,Math.min(length,0xffffffff));end.u32(16,Math.min(offset,0xffffffff));
 if(!use64)return end.a;
 const extra=zipRecord(56+20+22);
 extra.u32(0,0x06064b50);extra.u32(4,44);extra.u16(12,45);extra.u16(14,45);
 archiveZip64(extra,24,count);archiveZip64(extra,32,count);archiveZip64(extra,40,length);archiveZip64(extra,48,offset);
 extra.u32(56,0x07064b50);archiveZip64(extra,64,offset+length);extra.u32(72,1);extra.a.set(end.a,76);
 return extra.a;
}
async function downloadMemorialArchive(id,mark){
 const canceled='Backup canceled. Reopen the memorial and try again.';
 const unavailable='Could not verify all backup details. Refresh and try again. If this continues, contact support.';
 const unverified='Could not verify a saved file. No archive was downloaded. Try again or contact support.';
 const changed='Your memorial changed while the backup was being prepared. Please start a new backup.';
 const tooLarge='This device could not prepare the ZIP. Try a computer with more space or save individual copies.';
 const current=async()=>{
  let auth;
  try{auth=await client.auth.getSession();}catch{throw Error(canceled);}
  const user=auth?.data?.session?.user?.id;
  if(!valid(mark)||auth?.error||!user)throw Error(canceled);
  return user;
 };
 const owner=await current();
 const checkOwner=async()=>{if(await current()!==owner)throw Error(canceled);};
 async function snapshot(){
  let r;
  try{r=await client.rpc('btd_qa_backup_manifest',{p_mid:id});}catch{throw Error(unavailable);}
  await checkOwner();
  if(r?.error||!verifyArchiveSnapshot(id,r?.data))throw Error(unavailable);
  return r.data;
 }
 const start=await snapshot();
 const {saved,enhancements,publication,family,extras,tributes,digests}=start;
 if(saved.media.length&&!globalThis.crypto?.subtle?.digest)throw Error('Open this dashboard in an updated browser to verify your backup.');
 const encoder=new TextEncoder(),parts=[],central=[];let pos=0,centralLen=0;
 async function add(name,blob,expected){
  let bytes;
  try{bytes=new Uint8Array(await blob.arrayBuffer());}catch{throw Error(tooLarge);}
  if(bytes.length!==blob.size)throw Error(unverified);
  if(expected!==undefined){
   let sha;
   try{sha=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));}catch{throw Error(unverified);}
   if(Array.from(sha,x=>x.toString(16).padStart(2,'0')).join('')!==expected)throw Error(unverified);
  }
  const [header,entry]=archiveHeaders(encoder.encode(name),bytes.length,zipCRC(bytes),pos);
  parts.push(header,blob);central.push(entry);
  pos+=header.length+bytes.length;centralLen+=entry.length;
 }
 const manifest={format:'Beyond the Dates memorial backup',exported_at:new Date().toISOString(),
  memorial:{name:saved.full_name,birth_date:saved.birth_date,death_date:saved.death_date,biography:saved.biography,entries:saved.entries,media:saved.media},
  enhancements,publication:{...publication,available_photos:undefined},publicFamily:family,publicRecordingSettings:extras,visitorTributes:tributes};
 const scrub=(key,value)=>['path','object_path','user_id','owner_id'].includes(key)?undefined:value;
 await add('memorial.json',new Blob([JSON.stringify(manifest,scrub,2)],{type:'application/json'}));
 await add('READ-ME.txt',new Blob(['Beyond the Dates private memorial archive\nKeep this file in a safe place. The JSON document contains your saved memorial metadata and the media folder contains your original saved files. This archive may contain private family information. It is not an automatic restore or independent ongoing backup.']));
 for(const [i,m] of saved.media.entries()){
  await checkOwner();
  say('Verifying file '+(i+1)+' of '+saved.media.length+'…');
  let result;
  try{result=await client.storage.from('memorial-media').download(m.path);}catch{throw Error(unverified);}
  if(!valid(mark))throw Error(canceled);
  if(result?.error||!(result?.data instanceof Blob)||result.data.size!==m.bytes)throw Error(unverified);
  const name=(m.label||'file').normalize('NFKC').replace(/[^\p{L}\p{N}._ -]/gu,'_').replace(/^\.+/,'').slice(0,120)||'file';
  await add('media/'+String(i+1).padStart(4,'0')+'-'+m.id+'-'+name,result.data,digests[m.id]);
 }
 const end=archiveEnd(central.length,centralLen,pos);
 let zip;
 try{
  zip=new Blob([...parts,...central,end],{type:'application/zip'});
  if(zip.size!==pos+centralLen+end.length)throw Error();
  const tail=new Uint8Array(await zip.slice(-end.length).arrayBuffer());
  if(tail.length!==end.length||!end.every((v,i)=>tail[i]===v))throw Error();
 }catch{throw Error(tooLarge);}
 // A second authorized snapshot catches deletions, restores, access changes
 // and edits made during downloads. Never offer a stale archive as current.
 await checkOwner();
 if(!sameArchiveSnapshot(start,await snapshot()))throw Error(changed);
 if(!valid(mark))throw Error(canceled);
 const url=URL.createObjectURL(zip);
 const a=el('a',null,{href:url,download:'Beyond-the-Dates-'+saved.full_name.replace(/[^a-z0-9 -]/gi,'').replace(/ +/g,'-').slice(0,80)+'-memorial.zip'});
 try{document.body.append(a);a.click();}
 finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
 say('Memorial archive prepared. Keep the downloaded ZIP somewhere safe.');
}
function previewPrivateMemorial(overview,d,saved,current,pub={},extras={},activity={}){
 const living=isLiving(saved.id),label=living?'Preview My Living Legacy':'Preview My Memorial';
 const launch=()=>button(label,open,'btd-preview-launch');
 overview.prepend(launch());
 root.querySelector('.btd-owner-head')?.querySelector('.actions')?.prepend(launch());
 function open(){
  if(!valid(current)||!overview.isConnected||root.querySelector('.btd-private-preview'))return;
  const dlg=el('dialog',null,{class:'btd-private-preview','aria-label':living?'Private Living Legacy preview':'Private memorial preview'});
  if(!dlg.showModal){say('Please open this dashboard in Safari or Chrome to preview your keepsake.');return;}
  const design=d.design||{},files=saved.media||[],entries=saved.entries||[];
  // Preview ordinary drafts, but keep a family portrait on its own card
  // unless the owner has selected it separately for the gallery.
  const portraits=familyPortraitIds(entries,d.entry_details);
  const selected=new Set(design.show_gallery===false?[]:pub.selected_photo_ids||[]);
  const galleryPhotos=files.filter(m=>m.kind==='photo'&&(!portraits.has(m.id)||selected.has(m.id)));
  const gallery=privateGallery(dlg,current,files,d.media_details||[],true,galleryPhotos);
  const bar=el('div',null,{class:'btd-preview-bar'}),barCopy=el('div');
  barCopy.append(el('strong','Private preview'),el('small','Includes unpublished memories'));
  bar.append(barCopy,button('Close preview',()=>dlg.close(),'secondary'));
  const page=el('div',null,{class:'btd-preview-page'});
  const cover=el('section',null,{class:'btd-draft-cover'+(pub.theme==='navy_red'?' navy-red':'')});
  const title=el('h2',saved.full_name,{tabindex:'-1',autofocus:''});
  const portrait=files.find(m=>m.kind==='photo'&&m.id&&m.id===pub.cover_photo_id);
  const background=files.find(m=>m.kind==='photo'&&m.id&&m.id===design.background_id);
  const frame=el('div',null,{class:'btd-draft-portrait'});
  if(portrait)cover.append(frame);
  cover.append(el('p',living?'Living Legacy':'In loving memory',{class:'btd-kicker'}),title);
  const dates=[saved.birth_date,living?null:saved.death_date].filter(Boolean).map(keepsakeDate).join(' – ');
  if(dates)cover.append(el('p',dates,{class:'btd-draft-dates'}));
  if(design.tribute)cover.append(el('p',design.tribute,{class:'btd-draft-tribute'}));
  const nav=el('nav',null,{class:'btd-draft-nav','aria-label':'Keepsake sections'});
  const content=el('div',null,{class:'btd-draft-content'});
  page.append(cover,nav,content);dlg.append(bar,page);
  function go(section){
   const head=section.querySelector('h3');head.focus({preventScroll:true});
   dlg.scrollTop+=section.getBoundingClientRect().top-bar.getBoundingClientRect().bottom-12;
  }
  function panelFor(text,icon){
   const section=el('section',null,{class:'btd-draft-panel'}),jump=button('',()=>go(section),'secondary');
   const symbol=el('span',null,{'aria-hidden':'true'});symbol.innerHTML=draftIcons[text]||OWNER_SECTION_ICONS[icon]||'';
   jump.append(symbol,el('span',text));nav.append(jump);
   section.append(el('h3',text,{tabindex:'-1'}));content.append(section);return section;
  }
  const story=saved.biography?.trim();
  if(story){
   const section=panelFor('Life Story','story'),body=el('p',story,{class:'btd-draft-story'});section.append(body);
   const first=story.split(/\n\s*\n/).slice(0,2).join('\n\n');
   if(story.length>650||first.length<story.length&&story.split(/\n\s*\n/).length>2){
    const sample=first.length>650?first.slice(0,first.lastIndexOf(' ',500)>0?first.lastIndexOf(' ',500):500)+'…':first;
    let expanded=false;body.textContent=sample;
    const more=button('Read More',()=>{expanded=!expanded;body.textContent=expanded?story:sample;more.textContent=expanded?'Read Less':'Read More';more.setAttribute('aria-expanded',String(expanded));if(!expanded)go(section);});
    more.setAttribute('aria-expanded','false');section.append(more);
   }
  }
  let familyTree;
  function entrySection(kind,text){
   const list=entries.filter(e=>e.kind===kind);if(!list.length)return;
   const section=panelFor(text,kind);
   if(kind==='family')familyTree=draftFamilyTree(section,d,saved,list);
   const target=kind==='family'?familyTree.panel:section;
   for(const e of list){
    const extra=(d.entry_details||[]).find(x=>x.entry_id===e.id)||{};
    const row=el('article',null,{class:'btd-draft-entry'});
    const date=extra.date_precision==='year'?extra.event_year:keepsakeDate(e.event_date);
    if(date)row.append(el('small',date));row.append(el('h4',e.title));
    if(e.details)row.append(el('p',e.details));
    if(kind==='family'&&extra.biography)row.append(el('p',extra.biography));
    const photo=files.find(m=>m.kind==='photo'&&m.id&&m.id===extra.photo_id);if(photo)row.append(gallery.card(photo));
    target.append(row);
   }
  }
  entrySection('timeline','Life Timeline');
  for(const [kind,text] of [['photo','Photographs'],['video','Videos'],['audio','Voice Recordings']]){
   const group=kind==='photo'?galleryPhotos:files.filter(m=>m.kind===kind);if(!group.length)continue;
   const section=panelFor(text,'media'),grid=el('div',null,{class:kind==='photo'?'btd-draft-photos':'btd-draft-recordings'});
   for(const m of group)grid.append(gallery.card(m));
   if(kind==='photo')section.append(el('p','Tap a photograph to enlarge it.',{class:'btd-photo-hint'}));
   section.append(grid);
  }
  entrySection('family','Family Tree');
  if(!living&&extras.cemetery){
   const resting=panelFor('Final Resting Place','resting');resting.append(el('h4',extras.cemetery));
   for(const line of [extras.location_details,d.resting?.address,d.resting?.plot])if(line)resting.append(el('p',line));
  }
  entrySection('memory','Written Memories');
  const actions=el('div',null,{class:'btd-draft-actions'});
  if(activity.candles_enabled){
   const section=panelFor('Light a Candle','tributes');
   section.append(el('p','Visitors can light a candle here when you share your keepsake. No candles are sent from this preview.'));
   actions.append(button('Light a Candle',()=>go(section)));
  }
  if(activity.memories_enabled){
   const section=panelFor('Leave a Memory','tributes');
   for(const m of activity.memories||[])if(m.status==='approved')section.append(el('h4',m.display_name||'Anonymous'),el('p',m.body));
   section.append(el('p','Visitors can send you a memory to review. Only memories you approve appear to others.'));
   actions.append(button('Share a Memory',()=>go(section)));
  }
  if(actions.children.length)cover.append(actions);
  if(!nav.children.length)content.append(el('p','Your story and photographs will appear here as you save them.'));
  page.append(el('p','Every life is more than the dates.',{class:'btd-draft-signature'}),button('Back to dashboard',()=>{dlg.close();dashboardTop(current);},'secondary'));
  const observer=new MutationObserver(()=>{if(!overview.isConnected||!dlg.isConnected)dispose();});
  function dispose(){
   observer.disconnect();window.removeEventListener('pagehide',dispose);gallery.dispose();
   if(dlg.open)dlg.close();dlg.remove();
  }
  dlg.addEventListener('close',dispose,{once:true});window.addEventListener('pagehide',dispose);
  root.append(dlg);observer.observe(root,{childList:true,subtree:true});
  dlg.showModal();title.focus({preventScroll:true});dlg.scrollTop=0;
  familyTree?.mount();
  requestAnimationFrame(()=>{if(gallery.alive()&&document.activeElement===title)dlg.scrollTop=0;});
  if(background)gallery.fetchItem(background).then(url=>{
   if(url&&gallery.alive())cover.style.backgroundImage='linear-gradient(0deg,#120f0ced,#120f0c44),url("'+url+'")';
  });
  if(portrait)gallery.fetchItem(portrait).then(url=>{
   if(!gallery.alive())return;
   if(!url){frame.remove();return;}
   const photo=el('img',null,{alt:'Selected portrait'});photo.onerror=()=>frame.remove();
   if(design.portrait_custom){
    const x=Math.max(0,Math.min(100,Number(design.portrait_x??50))),y=Math.max(0,Math.min(100,Number(design.portrait_y??50)));
    photo.style.objectPosition=photo.style.transformOrigin=x+'% '+y+'%';
    photo.style.transform='scale('+Math.max(1,Math.min(3,Number(design.portrait_zoom)/100||1))+')';
   }else if(pub.cover_crop==='right')frame.classList.add('right');
   frame.append(photo);photo.src=url;
  });
 }
}
// Use the owner's authorized text entries only. Photos stay in their existing private cards.
function draftFamilyTree(section,d,saved,entries){
 const panel=el('div');
 section.append(el('p','Private draft · All saved family members and connections appear here, including unpublished ones.',{class:'btd-help-note'}),panel);
 let mounted=false;
 return {panel,mount(){
  if(mounted||!window.BTDLivingOak?.mount)return;
  const people=entries.map(e=>({id:e.id,name:e.title,relationship:e.details||''}));
  const ids=new Set(people.map(person=>person.id));
  const links=(d.family_links||[]).filter(l=>l&&ids.has(l.member_id)&&ids.has(l.related_id)&&l.member_id!==l.related_id)
   .map(({member_id,related_id,relationship,note})=>({member_id,related_id,relationship,note}));
  const subject={name:saved.full_name,birth_date:saved.birth_date,death_date:isLiving(saved.id)?null:saved.death_date};
  const fallback=Array.from(panel.children);
  try{mounted=!!window.BTDLivingOak.mount({panel,subject,people,links,privateDraft:true});}
  catch{/* Keep the original names, portraits and saved connections available. */}
  if(!mounted){panel.replaceChildren(...fallback);for(const row of fallback)row.hidden=false;}
 }};
}
function keepsakeDate(raw){
 const date=typedDateISO(raw);
 return date?new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}):'';
}
const draftIcons={"Photographs": "<svg viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/><circle cx=\"8\" cy=\"8\" r=\"2\"/><path d=\"m3 17 5-5 4 4 4-6 5 7\"/></svg>", "Videos": "<svg viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3\" y=\"5\" width=\"13\" height=\"14\" rx=\"2\"/><path d=\"m16 10 5-4v12l-5-4\"/></svg>", "Voice Recordings": "<svg viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"9\" y=\"2\" width=\"6\" height=\"13\" rx=\"3\"/><path d=\"M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8\"/></svg>", "Light a Candle": "<svg viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 2c0 3-4 5-3 8 1 3 6 3 6-1 0-3-2-4-3-7ZM12 12v2m-4 0h8v8H8zM5 22h14\"/></svg>", "Leave a Memory": "<svg viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 20 4 12C-1 6 7 1 12 7c5-6 13-1 8 5Z\"/></svg>"};
// Saved media only. File labels are used solely when saving an original to the device.
function mediaName(item,files,details=[]){
 const saved=details.find(m=>m.media_id===item.id)?.title?.trim();
 if(saved)return saved;
 const kind=item.kind,word=kind==='photo'?'Photo':kind==='video'?'Video':'Voice recording';
 if(kind==='photo'&&files.filter(f=>f.kind===kind).length===1)return 'Your photo';
 const position=files.filter(x=>x.kind===kind).findIndex(x=>x===item||item.id&&x.id===item.id);
 return position<0?word:word+' '+(position+1);
}
function familyPortraitIds(entries=[],details=[]){
 const familyIds=new Set((entries||[]).filter(e=>e.kind==='family'&&e.id).map(e=>e.id));
 return new Set((details||[]).filter(e=>e.photo_id&&familyIds.has(e.entry_id)).map(e=>e.photo_id));
}
function privateGallery(container,mark,files,details=[],inPreview=false,galleryPhotos=files.filter(m=>m.kind==='photo')){
 const cache=new Map(),tasks=[],watched=new Map(),labels=new Map();
 let active=0,disposed=false,viewer=null;
 const alive=()=>!disposed&&valid(mark)&&container.isConnected&&(!inPreview||container.open);
 const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting&&alive()){
   const load=watched.get(entry.target);observer.unobserve(entry.target);watched.delete(entry.target);load?.();
  }
 },{root:inPreview?container:null,rootMargin:'160px 0px'}):null;
 function dispose(){
  if(disposed)return;
  disposed=true;observer?.disconnect();watched.clear();viewer?.remove();
  for(const player of container.querySelectorAll('audio,video')){player.pause();player.removeAttribute('src');player.load?.();}
  for(const entry of cache.values())if(entry.url)URL.revokeObjectURL(entry.url);
  for(const job of tasks.splice(0))job.finish(null);
  cache.clear();privateViews.delete(dispose);
 }
 privateViews.add(dispose);
 function pump(){
  while(!disposed&&active<2&&tasks.length){
   const {item,entry,finish}=tasks.shift();active++;
   (async()=>{
    try{
     if(!alive())return finish(null);
     const {data,error}=await client.storage.from('memorial-media').download(item.path);
     if(!alive())return finish(null);
     // Never offer a partial file as the original, even on a successful response.
     if(error||!data?.size||(item.bytes!=null&&data.size!==Number(item.bytes)))throw Error();
     entry.url=URL.createObjectURL(data);if(item.kind==='photo')entry.photo=data;finish(entry.url);
    }catch{cache.delete(item.path);finish(null);}
    finally{active--;pump();}
   })();
  }
 }
 function fetchItem(item){
  if(!alive()||!item.path)return Promise.resolve(null);
  const existing=cache.get(item.path);if(existing)return existing.promise;
  const entry={};entry.promise=new Promise(finish=>tasks.push({item,entry,finish}));
  cache.set(item.path,entry);pump();return entry.promise;
 }
 function title(item){return mediaName(item,files,details);}
 function viewPhoto(item){
  if(!alive()||viewer)return;
  // A portrait outside the gallery can still be enlarged from its own card.
  const photos=galleryPhotos.includes(item)?galleryPhotos:[item];
  const box=el('dialog',null,{class:'btd-photo-viewer','aria-label':'Photographs'});
  viewer=box;
  const count=el('p',null,{'aria-live':'polite'}),photo=el('img',null,{draggable:'false'}),note=el('p',null,{role:'status'}),controls=el('div',null,{class:'btd-photo-buttons'});
  let index=photos.indexOf(item),serial=0,touch=null;
  async function show(i){
   index=(i+photos.length)%photos.length;
   const stamp=++serial,current=photos[index];
   count.textContent=title(current)+(photos.length>1?' · '+(index+1)+' of '+photos.length:'');
   note.textContent='Opening photograph…';photo.hidden=true;retry.hidden=true;
   const url=await fetchItem(current);
   const same=()=>alive()&&box.open&&serial===stamp;
   if(!same())return;
   const failed=()=>{if(same()){photo.hidden=true;note.textContent='Could not display this photograph.';retry.hidden=false;}};
   if(!url)return failed();
   photo.alt=title(current);photo.onerror=failed;
   photo.onload=()=>{if(same()){photo.hidden=false;note.textContent=details.find(m=>m.media_id===current.id)?.caption||'';}};
   photo.src=url;
  }
  const retry=button('Try again',()=>show(index),'secondary');retry.hidden=true;
  if(photos.length>1){
   controls.append(button('Previous',()=>show(index-1),'secondary'),button('Next',()=>show(index+1),'secondary'));
   photo.addEventListener('pointerdown',e=>{touch=e.isPrimary&&e.pointerType!=='mouse'?e:null;});
   photo.addEventListener('touchmove',e=>{
    if(!touch||e.touches.length!==1||!e.cancelable)return;
    const dx=e.touches[0].clientX-touch.clientX,dy=e.touches[0].clientY-touch.clientY;
    if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.35)e.preventDefault();
   },{passive:false});
   photo.addEventListener('pointercancel',()=>{touch=null;});
   photo.addEventListener('pointerup',e=>{const t=touch;touch=null;if(!t||t.pointerId!==e.pointerId)return;const dx=e.clientX-t.clientX,dy=e.clientY-t.clientY;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.35)show(index+(dx<0?1:-1));});
   box.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(index+(e.key==='ArrowRight'?1:-1));}});
  }
  const close=button('Close photo',()=>box.close());close.setAttribute('autofocus','');
  controls.append(close);box.append(controls,count,photo,note,retry);container.append(box);
  box.addEventListener('close',()=>{box.remove();viewer=null;});
  box.showModal();show(index);
 }
 function card(item,choice=false){
  const isPhoto=item.kind==='photo',isFilm=item.kind==='video';
  const row=el('article',null,{class:(choice?'btd-choice-card ':'row ')+'btd-file-card '+(isPhoto?'btd-still':'btd-playback')});
  const name=el('strong'),caption=el('p'),when=el('small'),body=el('div',null,{class:'btd-file-frame'});
  const state=el('span','Loading…',{role:'status'}),retry=button('Try again',load,'secondary');
  const link=el('a','Save a copy',{download:item.label||title(item),class:'btd-original'});
  link.hidden=true;retry.hidden=true;row.append(name,body,state,retry,when,caption,link);
  let player=null;
  function describe(){
   const info=details.find(m=>m.media_id===item.id);
   name.textContent=title(item);name.hidden=choice||isPhoto&&!info?.title;
   caption.textContent=info?.caption||'';caption.hidden=!caption.textContent;
   when.textContent=keepsakeDate(info?.memory_date);when.hidden=!when.textContent;
   if(player)player.setAttribute(isPhoto?'alt':'aria-label',title(item));
  }
  labels.set(item,describe);describe();
  async function load(){
   if(!alive())return;
   retry.hidden=true;state.textContent=isPhoto?'Loading photograph…':isFilm?'Loading video…':'Loading recording…';
   const url=await fetchItem(item);
   if(!alive()||!row.isConnected)return;
   if(!url){state.textContent='Unable to load right now.';retry.hidden=false;return;}
   const node=player=el(isPhoto?'img':isFilm?'video':'audio');
   const failed=()=>{
    if(!alive()||node!==player)return;
    body.replaceChildren();state.textContent=isPhoto?'This photo can’t be displayed here.':'This device can’t play this recording.';
    link.hidden=false;
   };
   node.onerror=failed;link.href=url;link.hidden=inPreview||choice;
   if(isPhoto){
    const open=button('',()=>viewPhoto(item),'btd-photo-open');
    open.setAttribute('aria-label','Enlarge '+title(item));open.append(node);body.replaceChildren(open);
   }else{
    node.controls=true;node.preload='metadata';node.setAttribute('playsinline','');
    node.addEventListener('play',()=>{for(const other of root.querySelectorAll('video,audio'))if(other!==node)other.pause();});
    body.replaceChildren(node);
   }
   describe();state.textContent='';node.src=url;
  }
  if(observer){watched.set(row,load);observer.observe(row);}
  else Promise.resolve().then(load);
  return row;
 }
 return {dispose,card,fetchItem,alive,cached:item=>alive()?cache.get(item.path)?.photo:null,describe:info=>{details=info||[];for(const f of labels.values())f();}};
}

// A stalled network must not trap the owner inside a disabled confirmation.
async function trashRequest(request){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),30000);
 try{
  const {data,error}=await (request.abortSignal?request.abortSignal(controller.signal):request);
  if(error)throw Error();
  return data;
 }finally{clearTimeout(timer);}
}
async function readOwnerTrash(id){
 const rows=await trashRequest(client.rpc('btd_media_trash_list',{p_mid:id}));
 if(!Array.isArray(rows)||!rows.every(item=>item?.id&&item.trash_id))throw Error();
 return rows;
}
// Only the editable owner dashboard calls this. Never attach actions to the shared,
// review, publication, preview or recovery-only galleries. The server checks ownership,
// active references, storage integrity and the deadline again on each operation.
function installOwnerTrash(media,id,current,workspace){
 const catalog=selectorMedia.get(media);
 if(!catalog)return;
 const live=()=>valid(current)&&media.isConnected;
 const names={photo:'Photo',video:'Video',audio:'Voice recording'};
 const date=value=>{
  if(!value)return '';
  const at=new Date(value);
  return Number.isFinite(at.getTime())?at.toLocaleString(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit',timeZoneName:'short'}):'';
 };
 const size=item=>Number(item.bytes)>0?(item.bytes<1048576?Math.ceil(item.bytes/1024)+' KB':formatBytes(item.bytes)):'';
 const folder=el('details',null,{class:'btd-trash-list'});
 const summary=el('summary','Trash');
 const help=el('p','Only you can restore files from Trash. They count toward storage for 30 days and are left out of new ZIP backups. Restore files here instead of uploading them again.',{class:'muted'});
 const note=el('p','Opening Trash…',{class:'btd-trash-note',role:'status'});
 const retry=button('Retry Trash',load,'secondary');
 retry.hidden=true;
 const list=el('div');
 folder.append(summary,help,note,retry,list);
 media.insertBefore(folder,media.querySelector(':scope > h3'));
 const actions=[];
 let loading=false,dirty=false;
 // The owner dashboard normally rebuilds after a save. Flag an unfinished draft
 // before a refresh can discard edits in another section or an upload selection.
 workspace.addEventListener('input',event=>{
  if(event.target.matches('textarea,select,input:not([type=search])'))dirty=true;
 });
 function identify(target,item,heading){
  target.append(el('strong',heading));
  const detail=[names[item.kind],item.label,size(item)].filter(x=>x&&x!==heading).join(' · ');
  if(detail)target.append(el('span',detail,{class:'btd-trash-description'}));
 }
 for(const row of media.querySelectorAll('.btd-saved-gallery > article')){
  const item=savedFileRows.get(row);
  if(!item?.id||!Object.hasOwn(names,item.kind))continue;
  const move=button('Move to Trash',()=>ask(item,row,move,false),'secondary btd-trash-move');
  move.setAttribute('aria-label','Move to Trash · '+mediaName(item,catalog.files,catalog.details));
  move.hidden=true;row.append(move);actions.push(move);
 }
 function showEntry(item){
  const row=el('div',null,{class:'btd-trash-entry'});
  const label=item.title?.trim()||item.label||names[item.kind];
  const info=el('div');
  identify(info,item,label);
  info.append(el('span','Moved '+date(item.trashed_at),{class:'btd-trash-description'}));
  info.append(el('span','Restore by '+date(item.expires_at),{class:'btd-trash-date'}));
  const restore=button('Restore',()=>ask(item,row,restore,true),'secondary btd-trash-restore');
  restore.setAttribute('aria-label','Restore · '+label);
  row.append(info,restore);list.append(row);
 }
 async function load(){
  if(loading||!live())return;
  loading=true;retry.hidden=true;note.textContent='Opening Trash…';
  try{
   const data=await readOwnerTrash(id);
   if(!live())return;
   if(!data.every(m=>Object.hasOwn(names,m.kind)&&date(m.trashed_at)&&date(m.expires_at)))throw Error();
   list.replaceChildren();data.forEach(showEntry);
   summary.textContent='Trash ('+data.length+')';
   note.textContent=data.length?'':'Trash is empty.';
   for(const b of actions)b.hidden=false;
  }catch{
   if(!live())return;
   summary.textContent='Trash · unavailable';
   note.textContent='Couldn’t open Trash. Check your connection and try again.';
   retry.hidden=false;
  }finally{loading=false;}
 }
 function ask(item,row,trigger,restoring){
  if(busy||!live()||!row.isConnected||media.querySelector('.btd-trash-dialog'))return;
  const dialog=el('dialog',null,{class:'btd-trash-dialog','aria-labelledby':'btd-trash-title','aria-describedby':'btd-trash-file btd-trash-warning'});
  if(!dialog.showModal){say('Use a browser that supports confirmation dialogs. Nothing changed.');return;}
  const title=el('h2',restoring?'Restore this file?':'Move to Trash?',{id:'btd-trash-title'});
  const info=el('div',null,{class:'btd-trash-file',id:'btd-trash-file'});
  const label=restoring?(item.title?.trim()||item.label||names[item.kind]):mediaName(item,catalog.files,catalog.details);
  identify(info,item,label);
  if(!restoring){
   const picture=row.querySelector('img');
   if(picture?.src.startsWith('blob:')&&picture.naturalWidth)info.prepend(el('img',null,{src:picture.src,alt:''}));
  }
  const warning=el('p',restoring?
   'This file will return to Your saved memories privately. You can restore it until '+date(item.expires_at)+'.':
   'You’ll have 30 days to restore it. After that it can’t be restored. It will still use storage in Trash. Your original device file is untouched.',{id:'btd-trash-warning'});
  const status=el('p',null,{role:'status',class:'btd-trash-result'});
  const buttons=el('div',null,{class:'btd-trash-actions'});
  let pending=false;
  const cancel=button('Cancel',()=>{if(!pending)dialog.close();},'secondary');
  cancel.autofocus=true;
  const confirmButton=button(restoring?'Restore':'Move to Trash',commit,restoring?'btd-trash-confirm':'btd-trash-confirm btd-trash-danger');
  buttons.append(cancel,confirmButton);
  dialog.append(title,info,warning);
  if(dirty||[...workspace.querySelectorAll('input[type=file]')].some(field=>field.files?.length)){
   dialog.append(el('p','This will refresh your dashboard and clear unsaved changes. Cancel to save them first.',{class:'btd-trash-unsaved'}));
  }
  dialog.append(status,buttons);
  dialog.addEventListener('cancel',e=>{if(pending)e.preventDefault();});
  dialog.addEventListener('close',()=>{dialog.remove();if(live()&&trigger.isConnected)trigger.focus({preventScroll:true});});
  for(const player of media.querySelectorAll('video,audio'))player.pause();
  media.append(dialog);dialog.showModal();cancel.focus();
  function stop(message){
   pending=false;status.textContent=message;confirmButton.hidden=true;
   cancel.textContent='Close';cancel.disabled=false;cancel.focus();
   status.scrollIntoView({block:'nearest'});
  }
  async function commit(){
   if(pending||busy||!live()||!dialog.open||confirmButton.hidden)return;
   pending=true;status.textContent=restoring?'Restoring…':'Checking where this file is used…';
   await run(async mark=>{
    let result;
    try{
     result=await trashRequest(restoring
      ? client.rpc('btd_media_trash_restore',{p_mid:id,p_trash:item.trash_id})
      : client.rpc('btd_media_trash_move',{p_mid:id,p_media:item.id}));
     if(!live()||!dialog.open)return;
     if(typeof result?.ok!=='boolean')throw Error();
    }catch{
     if(live()&&dialog.open)stop('Couldn’t confirm the change. Refresh the dashboard and check Trash and Your saved memories before trying again.');
     return;
    }
    if(!result.ok){
     const usage=Array.isArray(result.usage)?result.usage.filter(x=>typeof x==='string').join(', '):'';
     const messages={
      in_use:'This file is still in use'+(usage?' ('+usage+')':'')+'. Remove it from those selections or replace it first. Save or republish your changes, then try again.',
      expired:'The 30-day restore period has ended. Refresh your dashboard to update Trash.',
      not_found:'This item has changed. Refresh your dashboard to check where it is now.',
      conflict:'This file has changed. Refresh your dashboard and review it again.',
      forbidden:'Only the owner with editing access can manage Trash. Check the signed-in account.',
      missing:'The original file or recovery copy is unavailable. Contact support for help.'
     };
     stop(Object.hasOwn(messages,result.reason)?messages[result.reason]:'This change was blocked. Check the file and try again or contact support.');
     return;
    }
    status.textContent='Updating your saved memories…';
    const done=restoring?'Restored privately to Your saved memories.':'Moved to Trash. You have 30 days to restore this file.';
    await refreshAfterContribution(mark,()=>showMemorial(id),done);
    if(valid(mark)){
     const next=root.querySelector('[data-section=media]:not([hidden]) .btd-trash-list');
     if(next){
      next.open=true;
      next.querySelector('summary').focus({preventScroll:true});
      next.scrollIntoView({block:'start'});
     }
    }
   });
  }
 }
 load();
}

// Owner-only links between keepsakes. Keep these controls independent of edits to the tree.
function linkedFamilyMemorials(id,section,overview,entries,mark,selectSection){
 const title='Linked Family Memorials';
 const panel=parityPanel(section,title,'Connect a memorial or Living Legacy. Each owner keeps their own editing rights, billing and renewals.');
 panel.classList.add('btd-linked-pages');section.prepend(panel);
 const summary=el('section',null,{class:'btd-linked-overview'});
 overview.append(summary);
 const feedback=el('p','Checking connections…',{role:'status','aria-live':'polite',tabindex:'-1',class:'btd-links-feedback'});
 const cards=el('div'),codes=el('div');
 const refresh=button('Refresh connections',()=>request('list',{},'Connections refreshed.'),'secondary');
 panel.append(feedback,cards,refresh);
 const exchange=el('details',null,{class:'btd-link-invites'});
 exchange.append(el('summary','Invite another owner or enter a code'),
  el('p','Only use a code with someone you know. Once used, both owners see the other keepsake’s name and type, even if private. Both must still approve the connection.'),
  button('Create invitation code',()=>request('invite',{},'Invitation created. Share this code privately with the other owner.'),'secondary'),
  codes);
 const input=field(exchange,'Code from another owner','text',{autocomplete:'off',autocorrect:'off',autocapitalize:'characters',spellcheck:'false',maxlength:64});
 exchange.append(el('p','Enter 20 letters and numbers. Dashes and spaces are optional.',{class:'muted'}));
 const normalize=s=>String(s||'').toUpperCase().replace(/[\s\p{Dash_Punctuation}\u2212]/gu,'');
 exchange.append(button('Use invitation code',()=>{
  const code=normalize(input.value);
  if(!/^[A-F0-9]{20}$/.test(code)){report('Enter all 20 characters of the family invitation code.');return;}
  if(confirm('Exchange keepsake names and types with the owner of this code? You can review the connection before approving.'))
   request('redeem',{p_code:code},'Invitation accepted. Review the other keepsake before approving the connection.');
 }));
 panel.append(exchange);
 const alive=()=>valid(mark)&&panel.isConnected&&overview.isConnected;
 const people=entries.filter(e=>e.kind==='family'&&e.id);
 const personOptions=people.map(e=>[e.id,[e.title,e.details].filter(Boolean).join(' · ')]);
 const drafts=new Map();
 let working=false;
 function report(text){
  if(!alive())return;
  feedback.textContent=text;
  if(!section.hidden){feedback.focus({preventScroll:true});feedback.scrollIntoView({block:'nearest'});}
 }
 function expiration(raw){
  const date=raw&&new Date(raw);
  return date&&Number.isFinite(date.getTime())?'Expires '+date.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'';
 }
 function complete(c){return c.approved===true&&c.other_approved===true;}
 function kind(c){return c.kind==='living'?'Living Legacy':'Memorial';}
 function visitorLink(c,parent,full=false){
  if(!complete(c)||c.other_published!==true||typeof c.device!=='string'||!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(c.device))return;
  const label='View '+kind(c)+(full?' · '+c.name:'');
  parent.append(el('a',label,{href:'./qa-visit.html?device='+encodeURIComponent(c.device),target:'_blank',rel:'noopener noreferrer',class:'btd-linked-visit'}));
 }
 function status(c){
  if(!complete(c))return c.approved?'Waiting for the other owner':c.other_approved?'Your approval needed':'Both approvals needed';
  if(c.visible)return 'Linked on both public pages';
  if(!c.share||!c.other_share)return !c.share?'Linked privately · visitor sharing is off':'Linked privately · waiting for the other owner to allow visitors';
  if(!c.my_published||!c.other_published)return !c.my_published?'Linked privately · your page is private':'Linked privately · the other page is private';
  if(!c.entry_visible||!c.other_entry_visible)return !c.entry_visible?'Linked privately · publish the selected person in Family Tree to show the link':'Linked privately · the other family entry is hidden';
  return 'Linked privately';
 }
 function renderCard(c){
  const card=el('article',null,{class:'btd-linked-card'});
  cards.append(card);
  const connected=complete(c);
  card.append(el('small',kind(c)),el('h3',c.name),el('strong',status(c),{class:'btd-link-status'}));
  if(!connected&&expiration(c.expires_at))card.append(el('p',expiration(c.expires_at),{class:'muted'}));
  visitorLink(c,card);
  const options=[['','Separate linked card'],...personOptions];
  const missing=!!c.entry_id&&!people.some(e=>e.id===c.entry_id);
  if(missing)options.push([c.entry_id,'Saved entry unavailable · choose again']);
  const draft=drafts.get(c.id);
  const reuse=draft&&draft.baseEntry===c.entry_id&&draft.baseShare===c.share&&draft.approved===c.approved;
  const select=paritySelect(card,'Where should this link appear?',options,reuse?draft.entry:c.entry_id||'');
  if(people.length)card.append(el('p','Choose an existing relative to keep their name, photo and relationship on one card.',{class:'muted'}));
  const share=parityCheck(card,'Allow visitors to follow this connection',reuse?draft.share:c.approved===true&&c.share===true);
  card.append(el('p','The link appears both ways once both owners approve, allow visitors and publish their pages. Any selected relatives must also be public. This step never publishes a page or relative.',{class:'muted'}));
  const remember=()=>drafts.set(c.id,{entry:select.value,share:share.checked,baseEntry:c.entry_id,baseShare:c.share,approved:c.approved});
  select.addEventListener('change',remember);share.addEventListener('change',remember);
  const saveLabel=c.approved?'Save connection settings':'Approve connection';
  card.append(button(saveLabel,()=>{
   if(!alive()||!card.isConnected||working)return;
   if(select.value&&!people.some(e=>e.id===select.value)){report('Choose an available person or Separate linked card.');return;}
   const where=select.value?'the card for '+people.find(e=>e.id===select.value).title:'a separate linked card';
   const visibility=share.checked?'Visitors can follow both links when both pages and chosen relatives are public and both owners allow sharing.':'Both visitor links will stay hidden.';
   if(!confirm(saveLabel+' for '+c.name+' using '+where+'?\n\n'+visibility))return;
   request(c.approved?'settings':'approve',{p_id:c.id,p_entry:select.value||null,p_share:share.checked},c.approved?'Connection settings saved.':'Your approval is saved.');
  }));
  const remove=connected?'Disconnect':c.approved?'Withdraw request':'Decline request';
  card.append(button(remove,()=>{
   if(!card.isConnected||!confirm(remove+' for '+c.name+'? This removes the connection on both sides. Both keepsakes and family entries stay intact.'))return;
   request('remove',{p_id:c.id},'Connection removed. The family entries are unchanged.');
  },'secondary'));
 }
 function renderInvite(invite){
  const row=el('div',null,{class:'btd-invite-code'});
  const code=normalize(invite.code).match(/.{1,4}/g)?.join('-')||'';
  const copyNote=el('span','',{role:'status'});
  row.append(el('p','One use · '+expiration(invite.expires_at),{class:'muted'}),el('code',code),
   button('Copy code',async()=>{
    if(!alive()||!row.isConnected)return;
    try{await navigator.clipboard.writeText(code);copyNote.textContent='Copied. Send the code to the other owner privately.';}
    catch{copyNote.textContent='Press and hold the code to copy it.';}
   } ,'secondary'),copyNote,
   button('Cancel invitation',()=>{
    if(row.isConnected&&confirm('Cancel this unused code?'))request('cancel_invite',{p_id:invite.id},'Invitation canceled.');
   },'secondary'));
  codes.append(row);
 }
 function draw(data){
  const pending=data.connections.filter(c=>!complete(c));
  const accepted=data.connections.filter(complete);
  summary.replaceChildren(el('h3',title));
  if(pending.length){
   const reviews=pending.filter(c=>!c.approved).length;
   summary.append(el('p',pending.length+' pending · '+(reviews?reviews+' awaiting your approval':'Waiting for the other owner')));
  }
  for(const c of accepted){
   if(c.other_published&&c.device)visitorLink(c,summary,true);
   else summary.append(el('p',c.name+' · Linked privately'));
  }
  summary.append(button('Manage linked memorials',()=>{if(alive())selectSection('family');},'secondary'));
  cards.replaceChildren();codes.replaceChildren();
  for(const item of [...pending,...accepted])renderCard(item);
  for(const invite of data.invites)renderInvite(invite);
 }
 async function request(action,params={},message=''){
  if(working||!alive())return;
  working=true;
  const controls=[...panel.querySelectorAll('button,input,select')].filter(n=>!n.disabled);
  controls.forEach(n=>n.disabled=true);panel.setAttribute('aria-busy','true');
  feedback.textContent=action==='list'?'Checking connections…':'Saving…';
  try{
   const {data,error}=await client.rpc('btd_pilot_connections',{p_mid:id,p_action:action,...params});
   if(!alive())return;
   if(error||!Array.isArray(data?.connections)||!Array.isArray(data?.invites))throw Error();
   if(params.p_id&&action!=='cancel_invite')drafts.delete(params.p_id);
   if(action==='redeem'){input.value='';exchange.open=false;}
   if(action==='invite')exchange.open=true;
   draw(data);
   if(message)report(message);else feedback.textContent='';
   if(action==='invite'&&!section.hidden)codes.scrollIntoView({block:'nearest'});
  }catch{
   if(!alive())return;
   const text=action==='redeem'?'Could not use this invitation. Check for an expired or used code, or an existing connection.':action==='list'?'Unable to check connections. Tap Refresh connections to try again.':'Could not confirm that change. Refresh connections before trying again.';
   if(message)report(text);else feedback.textContent=text;
  }finally{
   working=false;
   controls.forEach(n=>n.disabled=false);panel.setAttribute('aria-busy','false');
  }
 }
 request('list');
}

// The TEST trial only changes the temporary allowance of this one memorial.
function btdCapLabel(n){
 if(n<1024)return n+' byte'+(n===1?'':'s');
 const scale=n>=1073741824?1073741824:n>=1048576?1048576:1024;
 return (Math.floor(n*100/scale)/100).toLocaleString('en-US',{maximumFractionDigits:2})+({1024:' KB',1048576:' MB',1073741824:' GB'})[scale];
}
function btdPlanPanel(panel,saved,current){
 const id=saved.id,host=el('div',null,{class:'btd-storage-plans'});
 const dataBox=el('div'),alert=el('p','',{role:'status','aria-live':'polite',class:'btd-storage-msg'});
 const refresh=button('Refresh usage',()=>load(),'secondary');
 const alive=()=>valid(current)&&host.isConnected;
 let working=false,timer;
 host.append(alert,dataBox,refresh);panel.append(host);
 const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:2}).format(n/100);
 const whole=n=>Number.isSafeInteger(n)&&n>=0;
 function draw(d){
  const {used_bytes:used,limit_bytes:cap,reserved_bytes:reserved,available_bytes:free,plans}=d;
  if(![used,cap,reserved,free,d.trash_bytes,d.photo_bytes,d.video_bytes,d.audio_bytes].every(whole)||!cap||
    free!==Math.max(0,cap-used-reserved)||!Array.isArray(plans)||!plans.length||
    !plans.every(p=>typeof p.id==='string'&&whole(p.storage_limit_bytes)&&p.storage_limit_bytes>0&&whole(p.one_time_price_cents)&&whole(p.annual_price_cents)))throw Error();
  const isTrial=d.trial_until&&Date.parse(d.trial_until)>Date.now();
  const card=el('div',null,{class:'btd-space-meter'});
  const percent=Math.floor(10000*used/cap)/100;
  card.append(el('h3',saved.full_name),el('strong',btdCapLabel(used)+' used of '+btdCapLabel(cap)+' ('+percent+'%)'),
    el('progress',null,{max:cap,value:Math.min(cap,used),'aria-label':'Storage used'}));
  const other=Math.max(0,used-d.trash_bytes-d.photo_bytes-d.video_bytes-d.audio_bytes);
  const row=(name,value)=>{const r=el('div',null,{class:'btd-space-row'});r.append(el('span',name),el('strong',btdCapLabel(value)));card.append(r);};
  row('Photos and portraits',d.photo_bytes);row('Videos',d.video_bytes);row('Voice recordings',d.audio_bytes);
  row('Trash',d.trash_bytes);if(other)row('Other stored files',other);
  row('Reserved for uploads',reserved);row('Available for uploads',free);
  dataBox.replaceChildren(card);
  const summary=root.querySelector('[data-btd-cap-label]');
  if(summary)summary.textContent='Storage '+btdCapLabel(used)+' of '+btdCapLabel(cap);
  if(!free||used>cap)dataBox.append(el('p',(used>cap?'You’re over the storage limit. ':reserved&&used<cap?'Pending uploads reserve the space left. ':'Memorial storage is full. ')+'New files need more room. You can still view or download saved memories.'+(d.can_upgrade?' Choose a larger package below.':''),{class:'btd-space-notice'}));
  dataBox.append(el('p','All keepsakes for this memorial share one allowance. Trash counts for 30 days. Private recovery copies don’t use extra space.',{class:'muted'}));
  if(isTrial){
    const trial=el('div',null,{class:'btd-space-notice'});
    trial.append(el('p','Your TEST allowance ends '+new Date(d.trial_until).toLocaleString()+'. Saved files stay available. No charge.'));
    if(d.editable)trial.append(button('End TEST upgrade',()=>{if(alive()&&!working&&confirm('Return to the original allowance? Existing files will stay saved.'))load('reset',cap);},'secondary'));
    dataBox.append(trial);
    timer=setTimeout(()=>{if(alive()&&!working)load();},Math.min(3601000,Math.max(2000,Date.parse(d.trial_until)-Date.now()+1200)));
  }
  const details=el('details',null,{class:'btd-upgrade-options'});
  details.append(el('summary','Upgrade storage'),el('p','The first 12 months of preservation are included with the original purchase. These are staging prices for review. TEST does not collect payment or change renewals.'));
  const list=el('div',null,{class:'btd-plan-grid'});details.append(list);
  for(const p of plans){
   const n=p.storage_limit_bytes,active=n===cap;
   const item=el('div',null,{class:'btd-plan-card'+(active?' btd-plan-current':''),'data-btd-plan':p.id});
   item.append(el('h3',btdCapLabel(n)+(p.id==='500MB'?' Standard':'')),
     el('p',p.one_time_price_cents===0?'Included with purchase':money(p.one_time_price_cents)+' one-time upgrade'),
     el('p',money(p.annual_price_cents)+' per year for preservation',{class:'muted'}));
   if(active||n<=cap||!d.can_upgrade||!d.editable){
    item.append(el('strong',active?'Current package':n<=cap?'Smaller package':'Unavailable'));
   }else{
    const review=el('div',null,{class:'btd-price-review',hidden:true});
    const select=button('Select upgrade',()=>{
      if(!alive()||working)return;
      for(const other of list.querySelectorAll('.btd-price-review'))other.hidden=true;
      for(const other of list.querySelectorAll('button[aria-expanded]'))other.setAttribute('aria-expanded','false');
      review.hidden=false;select.setAttribute('aria-expanded','true');
      review.scrollIntoView({block:'nearest'});
    },'secondary');select.setAttribute('aria-expanded','false');
    review.append(el('p',saved.full_name+' · '+btdCapLabel(n)+' selected. '+money(p.one_time_price_cents)+' once and '+money(p.annual_price_cents)+' per year. No payment or storage change from this selection.'));
    if(d.can_try===true){
     review.append(el('p','Try the larger allowance for one hour on TEST. Your files stay saved when it ends. No billing.',{class:'muted'}),
       button('Try on TEST',()=>{if(alive()&&!working&&confirm('Try '+btdCapLabel(n)+' on '+saved.full_name+' for one hour? This changes only the TEST allowance. No payment will be taken.'))load(p.id,cap);}));
    }
    item.append(select,review);
   }
   list.append(item);
  }
  dataBox.append(details);
 }
 async function load(plan,expected){
  if(!alive()||working)return;
  working=true;clearTimeout(timer);refresh.disabled=true;dataBox.replaceChildren();
  alert.textContent=plan?'Checking TEST allowance…':'Checking storage…';
  try{
   const {data,error}=plan?await client.rpc('btd_qa_try_storage_plan',{p_mid:id,p_plan:plan,p_expected_bytes:expected}):await client.rpc('btd_qa_storage_status',{p_mid:id});
   if(!alive())return;
   if(error||!data)throw Error();
   draw(data);
   alert.textContent=plan?(plan==='reset'?'TEST upgrade ended.':'TEST upgrade active. No payment taken.'):'';
  }catch{
   if(!alive())return;
   dataBox.replaceChildren();
   alert.textContent=plan?'Couldn’t confirm the TEST change. Refresh usage before trying again.':'Storage unavailable. Refresh usage to try again.';
  }finally{working=false;refresh.disabled=false;}
 }
 privateViews.add(()=>clearTimeout(timer));load();
}

async function loadParityEnhancements(id,sections,overview,current,activity,selectSection,pub,extrasPromise){
 try{
 const [d,saved,extras]=await Promise.all([parityCall('owner',{p_mid:id}),rpc('editor',{p_memorial:id}),extrasPromise]);
 if(!valid(current)||!overview.isConnected||!d||!saved||saved.id!==id)return;
 previewPrivateMemorial(overview,d,saved,current,pub||{},extras||{},activity||{});
 if(d.editable){
 const selectors={...d,selectorOrder:saved.media};
 const familySection=sections.get('family');
 if(saved.full_name!==QA_DRAFT_NAME)linkedFamilyMemorials(id,familySection,overview,d.entries||[],current,selectSection);
 const detailsPanel=parityPanel(familySection,'Family member details','Choose a person to add a portrait or edit their details.');
 const gallery=savedEntryDetails(detailsPanel,selectors,id,'family',pub);
 const connections=parityPanel(familySection,'Connected Family Tree','Start with one known relationship to '+(saved.full_name||'the person this keepsake honors')+'. Connect each generation using Parent of or Child of. Choose later for people whose relationship you want help with.');
 advancedFamilyLinks(connections,d,id,current,saved.full_name,gallery,saved);
 const help=familySection.querySelector('.btd-help-note');
 if(help&&gallery){
  const shortcuts=el('div',null,{class:'btd-family-portrait-actions'});
  for(const [name,section] of [['Add or change a portrait',detailsPanel],['Connect family members',connections]]){
   shortcuts.append(button(name,()=>section.scrollIntoView({block:'start',behavior:'smooth'}),'secondary'));
  }
  help.after(shortcuts);
 }
 savedEntryDetails(parityPanel(sections.get('timeline'),'Advanced timeline details','Add a year-only or approximate milestone and link a photograph.'),selectors,id,'timeline');
 advancedMedia(parityPanel(sections.get('media'),'Photo and recording details','Give your photos, videos and voice recordings meaningful titles and dates.'),selectors,id,pub,extras);
 if(extras&&sections.has('resting'))advancedResting(parityPanel(sections.get('resting'),'Cemetery address and map','These details have their own sharing setting. After you hide or rename the cemetery, review them before sharing again.'),d,id,extras);
 }
 if(!btdAppInstalled&&!window.matchMedia?.('(display-mode: standalone)').matches&&!navigator.standalone){
  const install=parityPanel(sections.get('settings'),'Add to Home Screen');
  install.dataset.testInstall='true';
  const identity=el('div',null,{style:'display:flex;align-items:center;gap:12px;margin:12px 0'});
  identity.append(el('img',null,{alt:'',width:52,height:52,src:'./btd-memorial-icon-192.png'}),el('strong','TEST Memorials'));
  const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const iosHelp='On iPhone or iPad, open this dashboard in Safari, tap Share, then Add to Home Screen.';
  const fallback=apple?iosHelp:'Choose Install in the Chrome browser menu. If you only see Create shortcut, the icon may have a Chrome badge.';
  install.append(identity);
  if(!apple)install.append(el('p',androidInstallHelp));
  if(apple||!/Android/.test(navigator.userAgent))install.append(el('p',iosHelp));
  install.append(button('Install dashboard',async()=>{
   const prompt=btdInstallPrompt;
   if(!prompt){say(fallback);return;}
   btdInstallPrompt=null;
   try{await prompt.prompt();}catch{if(install.isConnected)say(fallback);}
  },'secondary'));
 }
 const storage=parityPanel(sections.get('settings'),'Storage & memorial backup','Keep a private copy of saved memories. New ZIP backups exclude Trash and pending submissions.');
 btdPlanPanel(storage,saved,current);
 storage.append(button('Download complete memorial ZIP',()=>run(async mark=>{if(!confirm('Download a private archive of saved memorial information and original media? Large backups may take time and use mobile data.'))return;await downloadMemorialArchive(id,mark);})));

 loadGuardianPanel(id,parityPanel(sections.get('access'),'Legacy Guardian'),current,()=>showMemorial(id));
 }catch{if(valid(current)&&overview.isConnected)overview.append(el('p','Some advanced settings could not be loaded. Refresh to try again. Your existing memorial content remains saved.',{class:'btd-help-note'}));}
}

const androidInstallHelp='On Android, open this dashboard in Chrome. Choose Install in Chrome’s menu. You may see “Add to Home screen” first. “Create shortcut” can show a Chrome badge.';
let btdInstallPrompt=null,btdAppInstalled=false;
window.addEventListener('appinstalled',()=>{
 btdAppInstalled=true;btdInstallPrompt=null;
 const panel=root.querySelector('[data-test-install]');
 if(panel){panel.remove();say('TEST Memorials installed. Look for the gold tree on your Home Screen.');}
});
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();btdInstallPrompt=event;});
if('serviceWorker' in navigator)navigator.serviceWorker.register('/qa-worker.js',{scope:'/qa-activate.html'}).catch(()=>{});

/* Beyond the Dates: guided owner setup. The only local state is the setup step;
   content is saved through the same authenticated production owner endpoints. */
const quickStartNew=new Set();
const milestoneHint='Add one milestone at a time. Tap Save milestone after each event, then use the blank form for the next one.';
const quickStartSteps=['Name','Life Story','Photographs','Video','Voice Recording','Review'];
function quickStartKey(id){return 'btd-quick-start-v1:'+id;}
function quickStartPosition(id){try{const n=localStorage.getItem(quickStartKey(id));if(n==='complete')return 6;return /^[0-5]$/.test(n||'')?Number(n):0;}catch{return 0;}}
function quickStartRemember(id,n){try{localStorage.setItem(quickStartKey(id),String(n));}catch{}}
function quickStartLaunch(overview,id,current,select,ownerGallery){
 if(!overview||!overview.isConnected)return;
 const box=el('section',null,{class:'btd-quick-welcome','aria-label':'Quick Start'});
 box.append(el('h2','Quick Start'),el('p','Start with one memory. We’ll guide you through the name, life story, photographs, video and voice recording. Save as you go, and return whenever you’re ready.'));
 const pos=quickStartPosition(id);
 const launch=button(pos>0&&pos<6?'Continue Quick Start':'Open Quick Start',()=>openOwnerQuickStart(id,current,select,overview,ownerGallery),'btd-quick-launch');
 box.append(launch,timelineGuide(()=>{if(valid(current)&&overview.isConnected)select('timeline');}));overview.prepend(box);
 if(quickStartNew.delete(id)){const go=()=>{if(valid(current)&&overview.isConnected)openOwnerQuickStart(id,current,select,overview,ownerGallery);};setTimeout(go,0);}
}
// Advisory only. Compare short-lived previews in the current browser.
// The server still handles exact matches, permission checks, and interrupted uploads.
async function photoSample(url){
 const image=new Image();
 try{
  image.src=url;await image.decode();
  const w=image.naturalWidth,h=image.naturalHeight;
  if(Math.min(w,h)<48)return null;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=96;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  if(!ctx)return null;
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(image,0,0,96,96);
  const pixels=ctx.getImageData(0,0,96,96).data;
  const rgb=new Float32Array(24*24*3);
  for(let y=0;y<96;y++)for(let x=0;x<96;x++){
   const src=4*(y*96+x),dest=3*((y>>2)*24+(x>>2));
   if(pixels[src+3]<245)return null;
   for(let c=0;c<3;c++)rgb[dest+c]+=pixels[src+c]/16;
  }
  return {ratio:w/h,rgb};
 }catch{return null;}
 finally{image.removeAttribute('src');}
}
function samePhotoScene(a,b){
 if(!a||!b||Math.abs(Math.log(a.ratio/b.ratio))>.012)return false;
 let sum=0,squares=0,total=0,error=0,other=0,otherSquares=0,products=0;
 const n=a.rgb.length/3;
 for(let i=0;i<a.rgb.length;i+=3){
  const x=(a.rgb[i]+2*a.rgb[i+1]+a.rgb[i+2])/4;
  const y=(b.rgb[i]+2*b.rgb[i+1]+b.rgb[i+2])/4;
  sum+=x;squares+=x*x;other+=y;otherSquares+=y*y;products+=x*y;
  for(let c=0;c<3;c++){
   const diff=a.rgb[i+c]-b.rgb[i+c];
   total+=Math.abs(diff);error+=diff*diff;
  }
 }
 // Require detail, nearly identical patterns and very little color difference.
 const v1=squares-sum*sum/n,v2=otherSquares-other*other/n;
 return Math.min(v1,v2)>64*n && (products-sum*other/n)>.99*Math.sqrt(v1*v2)
  && total<4*n*3 && error<49*n*3;
}
async function similarSavedPhoto(id,file,files,gallery,active,notify){
 if(!gallery?.alive()||!Array.isArray(files)||!file.size||!active())return null;
 const photos=files.filter(m=>m.kind==='photo'&&m.id&&m.path===id+'/'+m.id&&Number(m.bytes)>0);
 if(!photos.length)return null;
 const rank=m=>Number(m.bytes)===file.size?0:gallery.cached(m)?1:2;
 photos.sort((a,b)=>rank(a)-rank(b)||Math.abs(a.bytes-file.size)-Math.abs(b.bytes-file.size));
 // Avoid scanning an entire large library or waiting on slow downloads.
 const deadline=performance.now()+6000;
 let allowance=12*1048576,remaining=48;
 const local=URL.createObjectURL(file);
 const timely=async work=>{
  let timer;
  try{return await Promise.race([work,new Promise(resolve=>{timer=setTimeout(()=>resolve(null),Math.max(0,deadline-performance.now()));})]);}
  finally{clearTimeout(timer);}
 };
 try{
  notify('Checking for a similar photo…');
  const sample=await timely(photoSample(local));if(!sample)return null;
  for(const m of photos){
   if(!active()||!gallery.alive()||performance.now()>=deadline||remaining<=0)break;
   const bytes=Number(m.bytes);
   if(!gallery.cached(m)){
    if(bytes>allowance)continue;
    allowance-=bytes;
   }
   remaining--;
   const url=await timely(gallery.fetchItem(m));
   if(!url||!active()||!gallery.alive())continue;
   const prior=await timely(photoSample(url));
   if(!samePhotoScene(sample,prior))continue;
   if(file.size===bytes){
    // Same name/size already has a dedicated server prompt. Prioritize exact matches.
    if((file.name||'').trim().toLowerCase()===(m.label||'').trim().toLowerCase())return null;
    const saved=gallery.cached(m);
    if(!saved||bytes>12*1048576)return null;
    const pair=await timely(Promise.all([file.arrayBuffer(),saved.arrayBuffer()]));
    if(!pair)return null;
    const [a,b]=pair.map(data=>new Uint8Array(data));
    if(a.length===b.length&&a.every((v,i)=>v===b[i]))return null;
   }
   return {id:m.id,url};
  }
 }catch{/* The server can still check file contents if this browser cannot compare images. */}
 finally{URL.revokeObjectURL(local);}
 return null;
}
async function ownerUploadFile(id,f,expectedKind=null,onProgress=say,picker,files,ownerGallery){
 if(!f||f.size<1||f.size>50*1048576)throw Error('Choose one file up to 50 MB.');
 let mime=(f.type||'').toLowerCase().split(';')[0].trim();
 const extensions={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif',webp:'image/webp',heic:'image/heic',heif:'image/heif',mov:'video/quicktime',mp4:'video/mp4',webm:'video/webm',m4a:'audio/mp4',wav:'audio/wav',mp3:'audio/mpeg',aac:'audio/aac',ogg:'audio/ogg'};
 if(mime==='audio/x-m4a'||mime==='audio/m4a')mime='audio/mp4';
 if(!mime||mime==='application/octet-stream')mime=extensions[(f.name||'').split('.').pop().toLowerCase()]||'';
 const kind=mime.startsWith('image/')?'photo':mime.startsWith('video/')?'video':mime.startsWith('audio/')?'audio':null;
 if(!kind||expectedKind&&kind!==expectedKind)throw Error('Choose a supported '+(expectedKind==='photo'?'photo':expectedKind==='audio'?'audio recording':expectedKind==='video'?'video':'photo, video or audio file')+'.');
 const mark=epoch;
 const active=()=>valid(mark)&&picker?.isConnected&&(!ownerGallery||ownerGallery.alive());
 let checkedUser,approved=false;
 if(kind==='photo'&&ownerGallery&&files?.length&&!unconfirmedMedia.has(f)){
  const auth=await client.auth.getSession();
  if(auth.error||!auth.data?.session||!active())throw Error('Sign in again.');
  checkedUser=auth.data.session.user?.id;
  const match=await similarSavedPhoto(id,f,files,ownerGallery,active,onProgress);
  if(!active())throw Error('The memorial changed. Choose the photo again.');
  if(match){
   approved=await showExistingMedia(id,match.id,mark,picker,{possible:true,notify:onProgress,kind,visual:{saved:match.url,file:f}});
   if(!approved||!active())throw Error('No new copy was added.');
  }
 }
 const {data,error}=await client.auth.getSession();
 if(error||!data.session||!active()||(checkedUser&&data.session.user?.id!==checkedUser))throw Error('Sign in again.');
 const result=await sendSelectedFile('private-gift-media',{method:'POST',headers:{authorization:'Bearer '+data.session.access_token,apikey:KEY,'content-type':mime,'x-memorial-id':id,'x-media-kind':kind,'x-file-label':encodeURIComponent((f.name||'Memory').slice(0,150))},body:f},'Photos & Media on the refreshed dashboard',picker,onProgress,data.session.user?.id);
 // Exact duplicates can refer to a file in Trash. Do not attach it to a
 // family member or count it as a saved Quick Start photo in that case.
 if(result.duplicate===true&&!files?.some(m=>m.id===result.id)){
  if(!active())throw Error('The memorial changed. Check Photos & Media.');
  let trash;
  try{trash=await readOwnerTrash(id);}
  catch{throw Error('This file is already saved. Check Your saved memories and Trash in Photos & Media.');}
  if(!active())throw Error('The memorial changed. Check Photos & Media.');
  if(trash.some(m=>m.id===result.id))throw Error('This file is in Trash. Restore it in Photos & Media instead of uploading it again.');
 }
 return approved&&!result.duplicate?{...result,anotherCopy:true}:result;
}
// The clipboard is built only from these two choices. No memorial or account data.
function legacyInterviewPrompt(kind,complete){
 const living=kind==='living';
 const opening=living?
  'I am creating a Living Legacy for Beyond the Dates. Interview me about my own life or someone living who wants their story told. Your entire first reply must be “Are you telling your own story or someone else’s?” Wait for my answer. If I have not already given a name, ask separately what to call the person. A nickname is fine. Count each question toward the interview limit. Use first person when I tell my own story and third person when I tell someone else’s. Keep the story open to the future.':
  'I am creating an In Memory tribute for Beyond the Dates. Gently interview me about a loved one who has passed away. First ask what I called them. Write about them in the third person, using the name I prefer. Honor their life without assuming how I feel, what I believe or how they died.';
 const themes=living?
  ['a vivid everyday moment, a turning point, a person who shaped this life and a hope for the future',
   'childhood, the places that feel like home, friendships, family or chosen family, work, traditions, turning points, small joys, lessons learned, dreams and a message for the next generation']:
  ['an everyday habit, a favorite memory, a meaningful milestone and what I want people to remember',
   'early years, home, relationships, work, interests, familiar sayings, acts of kindness, traditions, milestones, a moment that still makes me smile and what I want future generations to remember'];
 return [opening,
  (complete?'Give me a complete interview of up to 12 questions, including any follow-ups.':'Give me a short interview of up to 5 questions, including any follow-ups.')+' Ask one question at a time and wait for my answer. I may speak or type, skip a question, pause, correct an answer or say “finish” at any point. Start with the question above. Let my answers guide you. You could explore '+themes[complete?1:0]+'.'+(complete?' A date can be its own question when useful.':' Invite a year or date when it fits a memory.'),
  ...(complete?['Count the opening as question 1. From the second question onward, label each turn “Question N of 12”. Ask exactly one short, single-topic question per turn with exactly one question mark. Never combine two requests, add a second question, or restate a question in different words. Each follow-up uses the next number. A skipped question still counts. After my answer to question 12, go straight to the five sections without asking for confirmation or another question.']:[]),
  'Use only what I share in this conversation. Preserve my wording and specific details. Never invent dates, family connections, quotes, beliefs or events. Do not request passwords, account details, codes, addresses or private information about children. Leave out anything I say is private.',
  'When I say “finish” or we reach the limit, stop interviewing. Write five clearly labeled sections in plain text that I can copy separately. Do not use tables. Omit unsupported details. Leave a section empty if needed.',
  '1. Life Story — '+(complete?'Write up to 5 short paragraphs':'Write one or two short paragraphs')+' in a warm, natural voice. Use everyday details instead of clichés.\n2. Timeline — Put events in order. For each, give a short title, date or year only if known, and brief details on separate lines. Keep undated memories separate.\n3. Family Tree — List only the relationships I confirmed.\n4. Written Memories — Give each memory a short title and its own paragraph.\n5. Tribute — Write one sentence that sounds like me.',
  'After the five sections, flag uncertain spellings, dates and relationships for me to check before sharing. Offer to revise any section. Begin with just the first question.'].join('\n\n');
}

function legacyInterviewOffer(open){
 const offer=button('',open,'btd-interview-offer');
 const pen=el('span',null,{'aria-hidden':'true'});
 pen.innerHTML='<svg width="36" height="36" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 36C11 25 18 17 30 9M10 27C11 16 18 5 36 3C35 10 33 15 29 19L23 20L26 22Q20 27 10 27ZM12 35H33M16 20L17 14M21 16H26"/></svg>';
 const label=el('span');
 label.append(el('small','Optional'),el('strong','The Legacy Interview'),el('span','Talk or type in ChatGPT to draft a life story and timeline.'));
 offer.append(pen,label,el('span','›',{'aria-hidden':'true'}));
 return offer;
}

function legacyInterviewGuide(kind,back,wasSaved){
 const living=kind==='living';
 const guide=el('section',null,{class:'btd-interview','aria-label':'Interview instructions'});
 const intro=el('p',living?'Tell your own story or help someone living tell theirs.':'Remember a loved one through the moments you shared.');
 const lengths=el('div',null,{class:'btd-interview-choices',role:'group','aria-label':'Interview length'});
 const preview=el('details',null,{class:'btd-interview-preview'});
 const area=el('textarea',null,{readonly:'',rows:'6','aria-label':'Interview prompt',spellcheck:'false',autocomplete:'off'});
 preview.append(el('summary','Read or copy the prompt by hand'),area);
 const note=el('p',null,{role:'status','aria-live':'polite',class:'btd-interview-result'});
 function selectPrompt(){area.focus();area.select();area.setSelectionRange(0,area.value.length);area.scrollTop=0;}
 const selectAll=button('Select all text',selectPrompt,'secondary');
 preview.append(selectAll);
 let complete=false,copying=false;
 function choose(long){
  if(copying)return;
  complete=long;
  short.setAttribute('aria-pressed',String(!long));full.setAttribute('aria-pressed',String(long));
  area.value=legacyInterviewPrompt(kind,long);
  preview.open=false;note.textContent='';
 }
 function option(label,count,long){
  const b=button('',()=>choose(long));b.setAttribute('aria-label',label+' interview, up to '+count+' questions');
  b.append(el('strong',label),el('span','Up to '+count+' questions'));return b;
 }
 const short=option('Short',5,false),full=option('Complete',12,true);
 lengths.append(short,full);choose(false);
 const copy=button('Copy interview prompt',async()=>{
  if(copying)return;
  copying=short.disabled=full.disabled=copy.disabled=true;
  try{
   await navigator.clipboard.writeText(area.value);
   note.textContent=(complete?'Complete':'Short')+' prompt copied. Paste it into a new ChatGPT chat and send it.';
  }catch{
   if(!guide.isConnected)return;
   preview.open=true;note.textContent='Copy by hand instead. Select all the text below, then choose Copy on your device.';
   selectPrompt();
  }finally{copying=short.disabled=full.disabled=copy.disabled=false;}
 },'btd-interview-copy');
 const external=(label,href,cls)=>el('a',label+' ↗',{href,target:'_blank',rel:'noopener noreferrer',referrerpolicy:'no-referrer',class:cls,'aria-label':label+' (opens separately)'});
 const steps=el('ol');
 const item=(title,info)=>{const li=el('li');li.append(el('strong',title),el('p',info));steps.append(li);return li;};
 const first=item('Choose your interview','Answer one question at a time. Say “skip” or “finish” at any point.');
 first.append(lengths,copy,note,preview);
 const second=item('Paste and send the prompt','Open a new chat and paste the prompt. Send it, then tap Voice to talk, use the microphone to dictate or type your answers. The free plan has voice limits.');
 second.append(external('Open ChatGPT','https://chatgpt.com/','btd-interview-open'),external('Get the app for iPhone or Android','https://chatgpt.com/download/','btd-interview-download'));
 const third=item('Bring your story back','Review names, dates and relationships. Copy just the Life Story section and paste it in the box here. Add milestones in Timeline. You can use the family notes, memories and tribute separately. Record audio in the Voice Recording step if you want to keep it.');
 third.append(button('Return to Life Story',back,'secondary'));
 guide.append(el('span',living?'Living Legacy':'In Memory',{class:'btd-interview-kind'}),intro);
 if(wasSaved)guide.append(el('p','Your story was saved privately.',{role:'status',class:'btd-interview-result'}));
 guide.append(steps);
 second.querySelector('p').after(el('p','ChatGPT is separate. Only the prompt is copied. Use made-up details on TEST. Keep codes and private information out of chat.',{class:'btd-interview-privacy'}));
 return guide;
}

async function openOwnerQuickStart(id,current,select,overview,ownerGallery){
 if(!valid(current)||!overview.isConnected||overview.querySelector('.btd-quick-dialog'))return;
 if(busy)return;
 const dialog=el('dialog',null,{class:'btd-quick-dialog','aria-labelledby':'btd-quick-title'});
 overview.append(dialog);const heading=el('h2','Quick Start',{id:'btd-quick-title',tabindex:'-1'});
 dialog.append(heading,el('p','Loading saved memorial…'));
 if(!dialog.showModal){dialog.remove();say('Your browser cannot open the guide. Use the dashboard sections below.');return;}
 dialog.showModal();
 let saved,kind=null,step=quickStartPosition(id),working=false,disposed=false,dirty=()=>false,cleanup=()=>{},persisted=false;
 if(step===6)step=0;
 let returnFromInterview=null;
 let feedback=null;
 const active=()=>!disposed&&valid(current)&&dialog.isConnected;
 const status=(message,error=false)=>{if(active()&&feedback){feedback.textContent=message;feedback.classList.toggle('btd-quick-error',error);}};
 const ensure=()=>{if(!active())throw Error('The memorial session changed. Sign in again.');};
 const read=async()=>{const data=await rpc('editor',{p_memorial:id});if(!data||data.id!==id)throw Error('This memorial could not be loaded.');ensure();return data;};
 const close=async(done=false,force=false,returnToTop=done)=>{
  if(working||!active())return;
  if(!force&&dirty()&&!confirm('Leave this step without saving? Your earlier saves will stay.'))return;
  if(done)quickStartRemember(id,'complete');else quickStartRemember(id,step);
  disposed=true;cleanup();observer.disconnect();window.removeEventListener('pagehide',dispose);dialog.close();dialog.remove();
  if(persisted&&valid(current)){
   memorialSections.set(id,'home');
   quickRefreshEpoch=current;
   try{await refreshAfterContribution(current,()=>showMemorial(id),done?'Quick Start complete. Your saved changes are private until you publish.':'Progress saved. Continue Quick Start whenever you’re ready.');}
   finally{if(quickRefreshEpoch===current)quickRefreshEpoch=null;}
  }
  else if(valid(current)){const launch=overview.querySelector('.btd-quick-launch');if(launch)launch.textContent=done?'Open Quick Start':step>0?'Continue Quick Start':'Open Quick Start';if(done)say('Quick Start complete.');}
  if(returnToTop&&valid(current))dashboardTop(current);
  // The removed dialog cannot bubble its close event. Wait for the dashboard and any explicit navigation.
  if(notificationPending)setTimeout(()=>{
   if(valid(current)&&activityView?.id===id&&activityView.live())routeNotification();
  },0);
 };
 function dispose(event){if(disposed||(event?.persisted&&step===1))return;disposed=true;cleanup();observer.disconnect();window.removeEventListener('pagehide',dispose);}
 const observer=new MutationObserver(()=>{if(!dialog.isConnected)dispose();});observer.observe(root,{childList:true,subtree:true});
 window.addEventListener('pagehide',dispose);
 const closeOrReturn=()=>returnFromInterview?returnFromInterview():close();
 dialog.addEventListener('cancel',e=>{e.preventDefault();closeOrReturn();});
 async function task(fn){if(working||!active())return;working=true;const buttons=[...dialog.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);try{await fn();}catch(e){status(e.message||'Could not finish this step. Try again.',true);}finally{working=false;buttons.forEach(b=>{if(b.isConnected)b.disabled=false;});}}
 function advance(n){if(!active())return;step=n;quickStartRemember(id,n);draw();}
 function back(){if(working||step<=0)return;if(dirty()&&!confirm('Discard the unsaved change on this step?'))return;advance(step-1);}
 function stepButton(label,fn,cls=''){return button(label,fn,cls);}
 function moveTo(key){
  if(working||!active())return;
  // A section the owner just picked takes priority over an earlier tap. The notice stays unread.
  notificationPending=false;
  close(true,true,false).then(()=>{if(!valid(current))return;const section=[...root.querySelectorAll('.btd-owner-nav button')].find(b=>b.textContent.trim()===key);section?.click();});}
 async function saveStory(fields){
  const latest=await read();
  for(const k of Object.keys(fields)){if((latest[k]||'')!==(saved[k]||'')&&(latest[k]||'')!==(fields[k]||''))throw Error('This memorial was edited elsewhere. Close and reopen Quick Start before saving.');}
  const v={...latest,...fields};if(!v.full_name?.trim())throw Error('Please enter a name.');
  if(v.birth_date&&v.death_date&&v.birth_date>v.death_date)throw Error('Date of passing cannot be earlier than date of birth.');
  const result=await rpc('save_story',{p_memorial:id,p_name:v.full_name.trim(),p_birth:v.birth_date||null,p_death:v.death_date||null,p_biography:v.biography||''});
  if(result===false)throw Error('Could not confirm the save. Please reopen the guide.');
  persisted=true;saved=await read();
 }
 function draw(){
  if(!active())return;cleanup();cleanup=()=>{};dirty=()=>false;dialog.replaceChildren();
  const top=el('div',null,{class:'btd-quick-top'});top.append(el('span','Step '+(step+1)+' of 6 · '+quickStartSteps[step]),stepButton('Close',closeOrReturn,'secondary btd-quick-close'));dialog.append(top);
  const progress=el('progress',null,{max:'6',value:String(step+1),'aria-label':'Quick Start progress'});dialog.append(progress);
  const titles=[kind==='living'?'Whose life story are you preserving?':'Whose life are you remembering?',kind==='living'?'Share a life story':'Tell a little of their story','Add a favorite photograph','Save a special video','Preserve a voice memory','Review your memories'];
  const h=el('h2',titles[step],{id:'btd-quick-title',tabindex:'-1'});dialog.append(h);
  const body=el('div',null,{class:'btd-quick-body'}),actions=el('div',null,{class:'btd-quick-actions'}),foot=el('div',null,{class:'btd-quick-foot'});
  dialog.append(body,actions,foot);feedback=el('p','',{class:'btd-quick-status',role:'status','aria-live':'polite'});body.append(feedback);
  const add=(...nodes)=>feedback.before(...nodes);
  if(!kind){h.textContent='Whose story will you tell?';add(el('p','Choose the experience that fits your story.'));const choices=el('div');add(choices);kindChoices(choices,null,k=>task(async()=>{kind=await setOnboardingKind(id,k);persisted=true;advance(0);}));foot.append(stepButton('Save & exit',()=>close(false,true),'secondary'));return;}
  if(step===0||step===1){
   const form=el('div',null,{class:'btd-quick-fields'});let fields={};
   if(step===0){add(el('p',kind==='living'?'Enter your name or the name of the person whose story you’re preserving.':'Use the name you want displayed on this keepsake. Dates are optional.'));const n=field(form,'Full name','text',{maxlength:200,required:true,autocomplete:'off'});n.value=saved.full_name===QA_DRAFT_NAME?'':(saved.full_name||'');const birth=field(form,'Birth date (optional)','date');birth.value=saved.birth_date||'';fields={full_name:n,birth_date:birth};if(kind!=='living'){const death=field(form,'Date of passing (optional)','date');death.value=saved.death_date||'';fields.death_date=death;}}
   else{
    if(kind==='living'){
     add(el('p','What brings you joy? If you’re writing about someone else, tell us what they love or share a favorite moment together.'),
      el('p','“I always save a seat on the porch for my granddaughter.” Or you might write, “Granddaddy always saves me a seat beside him.”',{class:'btd-quick-example'}));
    }else{
     add(el('p','What made them special? Write a few sentences about their life, their family, what they loved, or a favorite memory. You can always add more later.'),el('p','Example: “Granddaddy always saved me a seat on the front porch. I can still hear him laughing before he got to the end of a story.”',{class:'btd-quick-example'}));
    }
    const b=field(form,'Life story','textarea',{rows:7,maxlength:50000});b.value=saved.biography||'';fields={biography:b};add(el('p','You can also tap your keyboard’s microphone to dictate, then review the words before saving.',{class:'muted'}));}
   add(form);dirty=()=>Object.entries(fields).some(([k,v])=>v.value!==(saved[k]||''));
   const commit=async(exit=false)=>{if(Object.values(fields).some(v=>!v.checkValidity())){Object.values(fields).find(v=>!v.checkValidity())?.reportValidity();status('Check the highlighted field before continuing.',true);return;}const values=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value.trim()||null]));if(step===0&&(!values.full_name||values.full_name===QA_DRAFT_NAME)){status('Please enter a name.',true);return;}if(step===1&&!values.biography&&saved.biography){status('To keep the existing story, choose Keep current story. To deliberately clear it, use Life Story in the dashboard.',true);return;}if(dirty())await saveStory(values);if(exit){const next=Math.min(step+1,5);quickStartRemember(id,next);step=next;working=false;await close(false,true);}else advance(step+1);};
   actions.append(stepButton('Save and continue',()=>task(()=>commit())));
   if(step===1)actions.append(stepButton(saved.biography?'Keep current story':'Skip for now',()=>{if(dirty()&&!confirm('Continue without saving these edits?'))return;advance(step+1);},'secondary'));
   foot.append(stepButton('Save & exit',()=>task(()=>commit(true)),'secondary'));
   if(step===1){
    // Preserve the original textarea, including its selection, when switching views.
    const story=fields.biography;
    const storyTitle=h.textContent,topButton=top.querySelector('button');
    let panel=null;
    const leave=()=>{
     if(working||!active()||!panel)return;
     panel.remove();panel=null;returnFromInterview=null;
     for(const x of [body,actions,foot])x.hidden=false;
     topButton.textContent='Close';h.textContent=storyTitle;
     story.focus({preventScroll:true});story.scrollIntoView({block:'center'});
    };
    function display(content){
     panel?.remove();panel=content;
     for(const x of [body,actions,foot])x.hidden=true;
     h.textContent='The Legacy Interview';topButton.textContent='Back to story';
     returnFromInterview=leave;dialog.append(panel);
     h.focus({preventScroll:true});dialog.scrollTop=0;
    }
    function start(){
     if(working||!active())return;
     quickStartRemember(id,1);
     if(!dirty()){display(legacyInterviewGuide(kind,leave,false));return;}
     const guard=el('section',null,{class:'btd-interview'});
     const error=el('p',null,{role:'alert',class:'btd-quick-status btd-quick-error'});
     const save=button('Save story privately',()=>task(async()=>{
      error.textContent='';
      const value=story.value.trim();
      if(!value){error.textContent='Your saved story is still there. Go back to restore it or enter some words before continuing.';return;}
      try{
       if(!story.checkValidity())throw Error('Please check your story before saving.');
       await saveStory({biography:value});
       ensure();
       if(saved.biography!==value)throw Error('The saved text did not match your draft. Check Life Story before continuing.');
       story.value=value;
       actions.lastElementChild.textContent='Keep current story';
       display(legacyInterviewGuide(kind,leave,true));
      }catch(e){error.textContent=e.message||'We could not confirm your save. Your draft is still in the story box.';}
     }));
     guard.append(el('strong','You have unsaved edits.'),el('p','Save your changes before opening ChatGPT so you can come back to this story. This updates your private draft and leaves the published version unchanged.'),error);
     if(story.value.trim())guard.append(save);
     else guard.append(el('p','An empty draft cannot replace a saved story.'),button('Restore saved text',()=>{story.value=saved.biography||'';leave();},'secondary'));
     guard.append(button('Back to editing',leave,'secondary'));display(guard);
    }
    body.prepend(legacyInterviewOffer(start));
   }
  }else if(step>=2&&step<=4){
   const kind=['photo','video','audio'][step-2],label=['photograph','video','recording'][step-2],accept={photo:'image/jpeg,image/png,image/webp,image/heic,image/heif,image/gif,.heic,.heif',video:'video/mp4,video/quicktime,video/webm,.mov',audio:'audio/mpeg,audio/mp4,audio/wav,audio/aac,audio/ogg,audio/webm,.m4a,.mp3,.wav,.ogg,.webm'}[kind];
   add(el('p',kind==='photo'?'Choose a photo to preview. You can change or remove it before saving. JPEG photos work best for public portraits and galleries.':kind==='video'?'Choose a short video from your phone. Watch the preview before saving.':'Record a few words now, or select a voice memo you already have.'),el('p','Each file can be up to 50 MB. Your uploads are saved privately, and you can choose what to publish later.',{class:'muted'}));
   const tally=el('p',(saved.media||[]).filter(x=>x.kind===kind).length+' saved '+(kind==='photo'?'photograph(s)':kind==='audio'?'recording(s)':'video(s)'),{class:'btd-quick-tally'});add(tally);
   const pick=field(body,'Choose '+(kind==='audio'?'an audio file':'a '+label),'file',{accept});body.insertBefore(pick.parentElement,feedback);
   const preview=el('div',null,{class:'btd-quick-preview'});add(preview);
   const quickSpace=btdAttachSpaceNote(pick,id,tally);quickSpace();
   let pending=null,url=null,recorder=null,stream=null,recording=false,acquiring=false,timer=null,clock=null,generation=0;
   const resetPreview=()=>{btdUploadNotes.get(pick)?.(null);preview.querySelector('video,audio')?.pause();if(url)URL.revokeObjectURL(url);url=null;preview.replaceChildren();pending=null;pick.value='';pick.parentElement.hidden=false;};
   const stopTracks=()=>{if(clock)clearInterval(clock);if(timer)clearTimeout(timer);clock=timer=null;stream?.getTracks().forEach(t=>t.stop());stream=null;recording=false;};
   cleanup=()=>{generation++;acquiring=false;if(recorder){recorder.ondataavailable=recorder.onstop=recorder.onerror=null;if(recorder.state!=='inactive')try{recorder.stop();}catch{}}recorder=null;stopTracks();resetPreview();};
   dirty=()=>!!pending||recording||acquiring;
   function choose(file){
    if(!file||working||!active()||!preview.isConnected)return;
    const kept=pending?' Your previous choice is still selected.':'';
    if(file.size<1||file.size>50*1048576){status('Choose a file between 1 byte and 50 MB.'+kept,true);return;}
    const mime=(file.type||'').split(';')[0];
    if(mime&&mime!=='application/octet-stream'&&!mime.startsWith(kind==='photo'?'image/':kind==='audio'?'audio/':'video/')){status('Choose a '+label+' file.'+kept,true);return;}
    resetPreview();pending=file;quickSpace(file);url=URL.createObjectURL(file);
    const player=el(kind==='photo'?'img':kind==='video'?'video':'audio',null,{src:url});
    if(kind!=='photo'){player.controls=true;player.preload='metadata';}else player.alt='Selected photograph preview';
    player.addEventListener('error',()=>{if(player.isConnected&&pending===file&&!working)status('This browser can’t preview the file. You can still save it if the format is supported.');});
    preview.append(player);status('');
    if(kind==='audio'){preview.append(el('p','Your selected voice recording'));return;}
    pick.parentElement.hidden=true;
    const controls=el('div',null,{class:'btd-quick-actions'});
    const change=stepButton('Choose a different '+kind,()=>{if(!working&&controls.isConnected)pick.click();},'secondary');
    controls.append(change,stepButton('Remove this '+kind,()=>{
     if(working||!controls.isConnected)return;
     resetPreview();status('Selection cleared. Your saved '+kind+'s are unchanged.');pick.focus();
    },'secondary'));
    preview.append(el('p','This '+kind+' hasn’t been saved yet.',{role:'status'}),controls);
    change.focus({preventScroll:true});
   }
   // Keep the preview in memory so cancelling the picker preserves it and the same file can be chosen again.
   pick.addEventListener('change',()=>{const f=pick.files?.[0];pick.value='';if(!recording&&!acquiring)choose(f);});
   if(kind==='audio'&&window.MediaRecorder&&navigator.mediaDevices?.getUserMedia){
    const recordingTime=el('p','',{class:'btd-quick-tally',role:'status'});add(recordingTime);
    const stop=stepButton('Stop recording',()=>{if(recorder?.state==='recording')recorder.stop();},'secondary');stop.hidden=true;
    const start=stepButton('Start recording',async()=>{
     if(working||recording||acquiring||!active())return;if(pending&&!confirm('Discard the selected recording and record a new one?'))return;
     resetPreview();const stamp=++generation;acquiring=true;start.disabled=true;pick.disabled=true;status('Allow microphone access if your phone asks.');
     try{const acquired=await navigator.mediaDevices.getUserMedia({audio:true});if(!active()||stamp!==generation){acquired.getTracks().forEach(t=>t.stop());return;}stream=acquired;const options=['audio/mp4','audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/webm'].find(v=>MediaRecorder.isTypeSupported(v));if(!options)throw Error('Recording is not supported in this browser. Choose an existing voice memo instead.');
      recorder=new MediaRecorder(stream,{mimeType:options});const chunks=[];let bytes=0;recording=true;acquiring=false;
      recorder.ondataavailable=e=>{if(e.data.size){bytes+=e.data.size;chunks.push(e.data);if(bytes>50*1048576&&recorder?.state==='recording')recorder.stop();}};
      recorder.onerror=()=>{stopTracks();start.disabled=false;pick.disabled=false;stop.hidden=true;status('Recording stopped unexpectedly. Choose another recording.',true);};
      recorder.onstop=()=>{const mime=(recorder.mimeType||options).split(';')[0];stopTracks();start.disabled=false;pick.disabled=false;stop.hidden=true;recordingTime.textContent='';if(!active()||stamp!==generation)return;if(bytes>50*1048576||!bytes){status('Recording was empty or too large. Try again.',true);return;}const ext=mime==='audio/mp4'?'m4a':mime==='audio/ogg'?'ogg':'webm';choose(new File(chunks,'Voice memory.'+ext,{type:mime}));};
      recorder.start(500);stop.hidden=false;const begun=Date.now();clock=setInterval(()=>{recordingTime.textContent='Recording '+Math.floor((Date.now()-begun)/1000)+' seconds';},500);recordingTime.textContent='Recording 0 seconds';timer=setTimeout(()=>{if(recorder?.state==='recording')recorder.stop();},600000);status('Recording now. Tap Stop recording when finished.');
     }catch(e){stopTracks();acquiring=false;if(active()&&stamp===generation){start.disabled=false;pick.disabled=false;stop.hidden=true;status('Could not use the microphone. Allow access in browser settings or choose an existing voice memo.',true);}}
    },'secondary');add(start,stop);
   }else if(kind==='audio')add(el('p','If recording is unavailable, use your phone’s Voice Memos app and choose the saved file above.',{class:'muted'}));
   const saveFile=async(next=false)=>{
    if(recording||acquiring){status('Stop the recording first.',true);return;}
    if(!pending){status('Choose a file or skip this step.',true);return;}
    pick.disabled=true;
    let result;
    try{result=await ownerUploadFile(id,pending,kind,status,pick,saved.media,ownerGallery);}
    finally{pick.disabled=false;}
    if(result.duplicate===true){
     resetPreview();showExistingMedia(id,result.id,current,pick,{notify:status});
     return false;
    }
    persisted=true;resetPreview();
    const notice=result.anotherCopy?'Another copy was saved privately. Your earlier file is unchanged.':'Saved privately.';
    try{saved=await read();}
    catch{
     if(active()){
      tally.textContent=notice+' Reopen the dashboard for an updated count.';
      status(notice+' The list could not refresh. You don’t need to upload this file again.');
     }
     return;
    }
    quickSpace();tally.textContent=(saved.media||[]).filter(x=>x.kind===kind).length+' saved '+label+'(s)';
    status(notice+' You can add another or continue.');if(next)advance(step+1);
   };
   actions.append(stepButton('Save '+label,()=>task(()=>saveFile(false))),stepButton('Continue',()=>{if(recording||acquiring){status('Stop the recording first.',true);return;}if(pending){if(!confirm('Save this file and continue?'))return;task(()=>saveFile(true));}else advance(step+1);},'secondary'),stepButton('Skip for now',()=>{if(dirty()&&!confirm('Discard the unsaved file and continue?'))return;advance(step+1);},'secondary'));
   foot.append(stepButton('Save & exit',()=>{if(recording||acquiring){status('Stop the recording first.',true);return;}if(!pending){close(false,true);return;}task(async()=>{if(await saveFile(false)===false)return;working=false;await close(false,true);});},'secondary'));
  }else{
   add(el('p','Your memories are saved. You can edit or add to them at any time. Finishing Quick Start does not publish anything.'));
   const values=[saved.full_name,lifeDates(saved),saved.biography?(saved.biography.length>200?saved.biography.slice(0,200)+'…':saved.biography):'Not added yet'];
   for(const [label,value,n] of [[kind==='living'?'Name and birth date':'Name and dates',values.slice(0,2).filter(Boolean).join(' · '),0],['Life story',values[2],1],['Photographs',(saved.media||[]).filter(x=>x.kind==='photo').length+' saved',2],['Video',(saved.media||[]).filter(x=>x.kind==='video').length+' saved',3],['Voice recordings',(saved.media||[]).filter(x=>x.kind==='audio').length+' saved',4]]){const row=el('div',null,{class:'btd-quick-review-row'});row.append(el('strong',label),el('p',value),stepButton('Edit',()=>advance(n),'secondary'));add(row);}
   add(el('h3','Continue personalizing'),el('p',kind==='living'?'Add a timeline, family tree and header design. Review privacy and phone notifications in the dashboard.':'Add a timeline, family tree, resting place and header design. Review privacy and phone notifications in the dashboard.'));
   add(timelineGuide(()=>moveTo('Timeline')));
   actions.append(stepButton('Finish Quick Start',()=>close(true,true)),stepButton('Review publication settings',()=>moveTo('Publish & Design'),'secondary'));
   foot.append(stepButton('Save & exit',()=>close(false,true),'secondary'));
  }
  if(step>0)foot.prepend(stepButton('Back',back,'secondary'));
  h.focus({preventScroll:true});dialog.scrollTop=0;
 }
 try{saved=await read();kind=onboardingKinds.get(id)||await getOnboardingKind(id);if(kind)onboardingKinds.set(id,kind);if(!kind||saved.full_name===QA_DRAFT_NAME)step=0;draw();}catch(e){dialog.replaceChildren(el('h2','Quick Start unavailable'),el('p','Could not load your saved memorial. Close and try again.'),button('Close',()=>close(false,true),'secondary'));}
}

// One read-only example for Timeline, Quick Start and its final review.
function timelineGuide(openTimeline){
 const guide=el('details',null,{class:'btd-timeline-guide'});
 guide.append(el('summary',openTimeline?'How to build your timeline':'See a milestone example'));
 const body=el('div');
 body.append(el('p','A milestone is one moment in a life. Add one milestone at a time, in any order. The timeline puts dated events in order for you.'));
 const example=el('dl',null,{class:'btd-milestone-example'});
 for(const [label,value] of [
  ['Milestone','First fishing trip'],
  ['Date (optional)','06/12/1998'],
  ['Details','Grandpa helped me reel in my first bluegill. We talked about that little fish all the way home.']
 ])example.append(el('dt',label),el('dd',value));
 body.append(el('strong','Example'),example,
  el('p','Tap Save milestone. Your event appears under Saved milestones. Use the blank form to add the next one.'),
  el('p','Saving keeps changes private. To share all saved milestones, open Publish & Design, check Include saved timeline, review your choices and publish.'));
 if(openTimeline)body.append(button('Open Timeline',openTimeline,'secondary'));
 guide.append(body);return guide;
}

function familyRelationshipField(form,subject){
 const label=el('label','Relationship to '+(subject||'the person this keepsake honors'));
 const select=el('select'), choices=['Parent','Mother','Father','Child','Daughter','Son','Spouse','Partner','Sibling','Sister','Brother','Grandparent','Grandchild','Granddaughter','Grandson','Great-grandparent','Great-grandchild','Great-great-grandparent','Great-great-grandchild'];
 select.append(el('option','Choose later',{value:''}));
 for(const name of choices)select.append(el('option',name,{value:name}));
 select.append(el('option','Other / write your own',{value:'custom'}));
 label.append(select);form.append(label);
 const custom=field(form,'Relationship / details','textarea',{rows:3,maxlength:10000});
 const sync=()=>custom.parentElement.hidden=select.value!=='custom';
 select.addEventListener('change',sync);sync();
 form.addEventListener('reset',()=>{custom.parentElement.hidden=true;});
 form.append(el('p','You can choose later. Connect relatives below to see suggested relationships.',{class:'muted'}));
 return {
  get value(){return select.value==='custom'?custom.value:select.value;},
  set value(raw){
   const value=String(raw??'');
   const other=value!==''&&!choices.includes(value);
   select.value=other?'custom':value;custom.value=other?value:'';sync();
  }
 };
}
