'use strict';
const API='https://fdzjsesufingwbvbvsxm.supabase.co';
const KEY='sb_publishable_WeBM-jCuJYdVwo6QiFzcQw_de11qLfs';
const RETURN='https://beyondthedates.life/activate-gift.html';
const client=window.supabase?.createClient(API,KEY,{auth:{storageKey:'btd-private-customer-session',flowType:'implicit',detectSessionInUrl:true,persistSession:true,autoRefreshToken:true}});
const root=document.getElementById('app'),status=document.getElementById('status'),account=document.getElementById('account');
let epoch=0, busy=false, policy=null, recovery=location.hash.includes('type=recovery'), urls=[];
function el(tag,text,attrs={}) {const e=document.createElement(tag);if(text!==null&&text!==undefined)e.textContent=text;for(const [k,v] of Object.entries(attrs)){if(k==='class')e.className=v;else if(k==='hidden')e.hidden=v;else e.setAttribute(k,String(v));}return e;}
function button(title,click,cls=''){const b=el('button',title,{type:'button',class:cls});b.addEventListener('click',click);return b;}
function say(message){status.textContent=message||'';}
function clear(){for(const u of urls)URL.revokeObjectURL(u);urls=[];root.replaceChildren();account.replaceChildren();}
function panel(title,description){const s=el('section',null,{class:'panel'});s.append(el('h2',title));if(description)s.append(el('p',description,{class:'muted'}));root.append(s);return s;}
function field(form,name,type,options={}){const l=el('label',name);const input=el(type==='textarea'?'textarea':'input',null,type==='textarea'?options:{type,...options});l.append(input);form.append(l);return input;}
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
async function run(fn){if(busy)return;busy=true;say('');const mark=epoch;const controls=[...root.querySelectorAll('button'),...account.querySelectorAll('button')];controls.forEach(b=>b.disabled=true);try{await fn(mark);}catch(e){if(valid(mark))say(e?.message||'Something went wrong. Please try again.');}finally{busy=false;controls.forEach(b=>b.disabled=false);}}
async function rpc(name,params={}){const {data,error}=await client.rpc('btd_private_'+name,params);if(error)throw Error('Unable to complete this request. Please try again or contact support.');return data;}
function policyList(parent,withChecks=false){
 const labels={terms:'Terms of service',privacy:'Privacy policy',preservation:'Preservation policy',liability:'Service limitations'};
 const checks={};for(const k of Object.keys(labels)){const details=el('details');details.append(el('summary',labels[k]+' · '+policy[k].version),el('p',policy[k].body,{class:'agreement'}));parent.append(details);if(withChecks) checks[k]=check(parent,'I have read and '+(k==='privacy'?'acknowledge':'accept')+' the '+labels[k].toLowerCase()+'.');}return checks;
}
function unavailable(){clear();const p=panel('Your gift activation is being prepared.','Your printed card has brought you to the right place. Please keep the card until Beyond the Dates confirms your gift is ready. No payment or personal information is needed here.');const list=el('ol');for(const s of ['Scan your card','Create your account','Verify your email','Enter your private activation code'])list.append(el('li',s));p.append(list);}
function renderAuth(mode='signin',initialEmail=''){clear(); const signup=mode==='signup',reset=mode==='reset';const p=panel(signup?'Create your account':reset?'Recover your password':'Sign in','Use your own email address. Your memorial starts private. You control what is shared.');
 const {form,submit}=formFor(p,signup?'Create account':reset?'Send recovery email':'Sign in',async mark=>{
  const emailValue=email.value.trim();let result;
  if(signup){if(pw.value.length<12)throw Error('Password must be at least 12 characters.');result=await client.auth.signUp({email:emailValue,password:pw.value,options:{emailRedirectTo:RETURN}});pw.value='';if(!valid(mark))return;if(result.error)throw Error('Account creation was not completed. Check your details or use sign in / password recovery.');renderAuth('signin',emailValue);say('Check your inbox and spam folder for the verification email. Open the link, then sign in and enter your activation code or accept your family invitation.');}
  else if(reset){result=await client.auth.resetPasswordForEmail(emailValue,{redirectTo:RETURN});if(!valid(mark))return;if(result.error)throw Error('Recovery request could not be sent. Try again later.');renderAuth('signin',emailValue);say('If an eligible account exists, check your email for recovery instructions.');}
  else{result=await client.auth.signInWithPassword({email:emailValue,password:pw.value});pw.value='';if(!valid(mark))return;if(result.error)throw Error('Sign-in failed. Confirm your email, check your password, or use password recovery.');await boot();}
 });
 const email=field(form,'Email address','email',{autocomplete:'email',required:true,maxlength:254});email.value=initialEmail;
 let pw;if(!reset){pw=field(form,'Password','password',{autocomplete:signup?'new-password':'current-password',required:true,minlength:signup?12:1,maxlength:128});passwordControl(pw,signup);}
 if(signup){const notice=el('details');notice.append(el('summary','Read privacy policy'),el('p',policy.privacy.body,{class:'agreement'}));form.append(notice);check(form,'I have read the privacy policy.');}
 submit();p.append(el('div',null,{class:'actions'}));const actions=p.lastChild;if(!signup)actions.append(button('Create an account',()=>renderAuth('signup',email.value),'secondary'));if(mode!=='signin')actions.append(button('Back to sign in',()=>renderAuth('signin',email.value),'secondary'));if(!reset)actions.append(button('Forgot password',()=>renderAuth('reset',email.value),'secondary'));
 if(!signup&&!reset){const btn=button('Resend verification email',()=>run(async mark=>{if(!email.reportValidity())return;const {error}=await client.auth.resend({type:'signup',email:email.value.trim(),options:{emailRedirectTo:RETURN}});if(valid(mark))say(error?'Verification email could not be sent. Please wait before trying again.':'If verification is needed, check your email.');}),'secondary');actions.append(btn);}
}
function signout(){epoch++;clear();say('Signing out…');client.auth.signOut({scope:'local'}).then(({error})=>{if(error){say('Sign out could not be confirmed; close this tab on a shared device.');return;}boot();});}
function addAccount(){account.append(button('Sign out',signout,'secondary'));}
function renderRecovery(){clear();const p=panel('Choose a new password','Use a new, unique password.');const {form,submit}=formFor(p,'Update password',async mark=>{if(pw.value.length<12)throw Error('Password must be at least 12 characters.');const {error}=await client.auth.updateUser({password:pw.value});pw.value='';if(error)throw Error('Password update unsuccessful. Restart recovery.');if(!valid(mark))return;recovery=false;await client.auth.signOut({scope:'local'});await boot();say('Password updated. Sign in with your new password.');});const pw=field(form,'New password','password',{required:true,minlength:12,maxlength:128,autocomplete:'new-password'});passwordControl(pw,true);submit();}
function renderClaim(){clear();addAccount();const p=panel('Activate your gift','Enter the one-time code handwritten on your card and your loved one’s name. Your Signature gift includes 500 MB and the first year of preservation from activation. Your physical keepsake will be linked later.');
 const {form,submit}=formFor(p,'Activate memorial',async mark=>{
  const a={backup_acknowledged:backup.checked,terms_accepted:checks.terms.checked,privacy_acknowledged:checks.privacy.checked,preservation_accepted:checks.preservation.checked,liability_accepted:checks.liability.checked};
  for(const k of ['terms','privacy','preservation','liability'])a[k+'_version']=policy[k].version;
  const cleaned=normalizeActivationCode(code.value);if(!/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{16}$/.test(cleaned))throw Error('Enter all 16 letters and numbers from your activation card. Dashes and spaces are optional.');const result=await rpc('claim',{p_code:cleaned,p_name:name.value.trim(),p_agreements:a});code.value='';
  if(!valid(mark))return;if(!result?.success)throw Error('Gift activation is unavailable. Verify the code, confirm your purchase with Beyond the Dates and try again later.');say('Your private memorial is ready.');await showMemorial(result.memorial_id);
 });
 const code=field(form,'Private activation code','text',{maxlength:48,autocomplete:'off',autocapitalize:'characters',spellcheck:'false',required:true});const codeHelp=el('small','Enter the 16 letters and numbers on your card. Dashes and spaces are optional.',{class:'btd-password-help',id:'activation-code-help'});code.setAttribute('aria-describedby','activation-code-help');code.parentElement.append(codeHelp);
 const name=field(form,'Name of your loved one','text',{maxlength:200,required:true,autocomplete:'off'});
 const checks=policyList(form,true);const backup=check(form,'I understand that Beyond the Dates should not be the only copy of irreplaceable photos, videos, recordings and memories. I should keep independent copies of my originals. The same-provider recovery copy is not an independent disaster backup. This acknowledgment is not a waiver of my rights.');submit();
}
function formatBytes(bytes){return (Number(bytes||0)/1048576).toFixed(1)+' MB';}
const noticeLabels={30:'Renewal due in 30 days',7:'Renewal due in 7 days',0:'Preservation renewal is due','-30':'Renewal 30 days overdue','-60':'Renewal 60 days overdue','-83':'Suspension in 7 days','-90':'Memorial editing suspended','-335':'Retention review in 30 days','-358':'Retention review in 7 days'};
function preservationDate(v){return new Date(v).toLocaleDateString();}
function showPreservation(life){if(life.state==='active')return;
 const p=panel(life.can_edit?'Preservation renewal overdue':'Preservation recovery access',life.can_edit?'You may still edit during the 90-day grace period.':'Editing and new uploads are suspended. You can sign in, view and download your existing memories without a renewal payment.');
 p.append(el('p','Editing suspension: '+preservationDate(life.suspend_at)),el('p','Earliest retention review: '+preservationDate(life.review_after)),el('p','No automatic deletion or charge. Renewal restores editing on this same memorial. Contact us to renew in person or request additional retention time.'),el('a','Contact support',{href:'mailto:support@beyondthedates.life'}));
}
function renderMediaFiles(media,d,mark){for(const item of d.media||[]){const row=el('div',null,{class:'row'});row.append(el('strong',item.label),el('p',item.kind+' · '+formatBytes(item.bytes),{class:'muted'}));row.append(button('Open / download',()=>run(async m=>{const {data,error}=await client.storage.from('memorial-media').download(item.path);if(error||!data)throw Error('File unavailable. Contact support for recovery help.');if(!valid(m)||!valid(mark))return;const url=URL.createObjectURL(data);urls.push(url);const a=el('a','Download original',{href:url,download:item.label});let preview;if(item.kind==='photo')preview=el('img',null,{src:url,alt:item.label,loading:'lazy'});else preview=el(item.kind==='video'?'video':'audio',null,{src:url,controls:'controls',preload:'metadata'});row.append(preview,a);say('File opened.');}),'secondary'));media.append(row);}}
function renderRecoveryMemorial(d,mark){const p=panel('Your saved memories','Download your written memories and each original media file. Keep these copies somewhere safe.');
 p.append(el('p',[d.birth_date,d.death_date].filter(Boolean).join(' – ')),el('p',d.biography||''));
 const entries=(d.entries||[]).map(({kind,title,details,event_date})=>({kind,title,details,event_date}));
 for(const e of entries){const r=el('div',null,{class:'row'});r.append(el('strong',e.title),el('p',[e.kind,e.event_date,e.details].filter(Boolean).join(' · ')));p.append(r);}
 const content={name:d.full_name,birth_date:d.birth_date,death_date:d.death_date,biography:d.biography,entries};
 const url=URL.createObjectURL(new Blob([JSON.stringify(content,null,2)],{type:'application/json'}));urls.push(url);p.append(el('a','Download written memories',{href:url,download:'memorial-written-memories.json'}));
 const m=panel('Photos, videos and voice recordings','Open and download each original file.');renderMediaFiles(m,d,mark);
}
async function reminderPreferences(giftsPanel,mark){try{const data=await rpc('delivery_preferences_get');if(!valid(mark)||!root.contains?.(giftsPanel))return;const p=panel('Preservation reminders','In-app reminders are always retained. Optional email and device notices may be enabled or disabled by you.');
 const email=el('p',data.email_available?(data.email_enabled?'Email reminders enabled':'Email reminders disabled'):'Email delivery is not available yet.');p.append(email);
 if(data.email_available)p.append(button(data.email_enabled?'Turn off email reminders':'Turn on email reminders',()=>run(async m=>{await rpc('delivery_email_set',{p_enabled:!data.email_enabled});if(valid(m))await boot();}),'secondary'));
 if(!data.push_available){p.append(el('p','Device reminders are not available yet.'));return;}
 if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){p.append(el('p','On iPhone, add this page to your Home Screen and open it there to enable device reminders.'));return;}
 const k=await rpc('customer_push_key');if(!valid(mark)||!root.contains?.(giftsPanel)||!k?.public_key)return;
 const push=button('Enable device reminders',()=>{const permission=Notification.requestPermission();run(async m=>{if(await permission!=='granted')throw Error('Notifications were not allowed on this device.');await navigator.serviceWorker.register('/gift-preservation-sw.js',{scope:'/activate-gift.html'});const registration=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Device reminder setup timed out. Please retry.')),10000))]);if(!registration.scope.endsWith('/activate-gift.html'))throw Error('Unexpected reminder scope.');let sub=await registration.pushManager.getSubscription();
 if(!sub){const key=k.public_key.replace(/-/g,'+').replace(/_/g,'/');const bytes=Uint8Array.from(atob(key+'='.repeat((4-key.length%4)%4)),c=>c.charCodeAt(0));sub=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes});}
 const j=sub.toJSON();try{await rpc('delivery_push_set',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_enabled:true});}catch(e){await sub.unsubscribe().catch(()=>{});throw e;}if(valid(m)){say('Device reminders enabled.');await boot();}});},'secondary');p.append(push);
 p.append(button('Turn off reminders on this device',()=>run(async m=>{const registration=await navigator.serviceWorker.getRegistration('/activate-gift.html');const sub=await registration?.pushManager.getSubscription();if(!sub){say('No current subscription on this device.');return;}const j=sub.toJSON();await rpc('delivery_push_set',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_enabled:false});await sub.unsubscribe();if(valid(m)){say('Device reminders disabled.');await boot();}}),'secondary'));
 }catch{/* optional provider configuration must not prevent memorial recovery */}}
function renderChoices(gifts){clear();addAccount();const p=panel('Your memorials');for(const g of gifts){const row=el('div',null,{class:'row'});row.append(el('strong',g.name),el('p','Preservation through '+new Date(g.preservation_until).toLocaleDateString(),{class:'muted'}),button('Open memorial',()=>run(()=>showMemorial(g.memorial_id))));p.append(row);}p.append(button('Activate another gift',renderClaim,'secondary'));
 const mark=epoch;reminderPreferences(p,mark);client.rpc('btd_private_my_preservation_notices').then(({data,error})=>{if(!valid(mark)||!Array.isArray(data)||error||!data.length)return;const section=panel('Preservation reminders','Renewals are arranged in person; no automatic charges.');for(const n of data){const row=el('div',null,{class:'row'});const gift=gifts.find(g=>g.memorial_id===n.memorial_id);row.append(el('strong',gift?.name||'Your memorial'),el('p',noticeLabels[n.milestone_days]||'Preservation reminder'),el('p','Preservation through '+preservationDate(n.preservation_until)));if(!n.read_at)row.append(button('Mark as read',()=>run(async m=>{const result=await rpc('read_preservation_notice',{p_notice:n.id});if(result?.read&&valid(m)){await boot();say('Reminder marked as read.');}}),'secondary'));section.append(row);}}).catch(()=>{});
}
async function showMemorial(id){const mark=epoch;const life=await rpc('preservation_access',{p_memorial:id});const d=await rpc('editor',{p_memorial:id});if(!valid(mark))return;if(!d?.id||d.id!==id||typeof life?.can_edit!=='boolean'||!life.can_retrieve)throw Error('Memorial access unavailable.');
 clear();addAccount();const nav=panel(d.full_name,'Private memorial · Signature gift · Physical keepsake pending until delivered');nav.append(el('p','Storage '+formatBytes(d.storage_used)+' of '+formatBytes(d.storage_limit)+' · Preservation through '+new Date(d.preservation_until).toLocaleDateString(),{class:'muted'}),button('Your memorials',()=>run(boot),'secondary'));
 showPreservation(life);if(!life.can_edit){renderRecoveryMemorial(d,mark);return;}
 const story=panel('Life story');const sf=formFor(story,'Save life story',async mark=>{await rpc('save_story',{p_memorial:id,p_name:name.value.trim(),p_birth:birth.value||null,p_death:death.value||null,p_biography:bio.value});if(valid(mark)){await showMemorial(id);say('Life story saved.');}});
 const name=field(sf.form,'Full name','text',{required:true,maxlength:200});name.value=d.full_name;const birth=field(sf.form,'Birth date','date');birth.value=d.birth_date||'';const death=field(sf.form,'Date of passing','date');death.value=d.death_date||'';const bio=field(sf.form,'Biography','textarea',{rows:7,maxlength:50000});bio.value=d.biography||'';sf.submit();
 const entries=d.entries||[];
 for(const [kind,title,labelText] of [['timeline','Timeline','Milestone'],['family','Family','Family member'],['memory','Written memories','Memory title']]){
  const p=panel(title);for(const e of entries.filter(e=>e.kind===kind)){const row=el('div',null,{class:'row'});row.append(el('strong',e.title),el('p',[e.event_date,e.details].filter(Boolean).join(' · ')));row.append(button('Edit',()=>{entryId=e.id;entryTitle.value=e.title;entryDetails.value=e.details||'';if(dt)dt.value=e.event_date||'';cancel.hidden=false;entryTitle.focus();},'secondary'),button('Remove',()=>{if(!confirm('Remove this entry?'))return;run(async mark=>{await rpc('remove_entry',{p_memorial:id,p_id:e.id});if(valid(mark)){await showMemorial(id);say(kind==='family'?'Family member removed from saved entries. Review and publish the updated public family tree.':'Entry removed.');}});},'secondary'));p.append(row);}
  let entryId=null;const ef=formFor(p,'Save '+labelText.toLowerCase(),async mark=>{await rpc('save_entry',{p_memorial:id,p_id:entryId,p_kind:kind,p_title:entryTitle.value,p_details:entryDetails.value,p_event_date:dt?.value||null});if(valid(mark)){await showMemorial(id);say(kind==='family'?'Family member saved. Review the public family tree to publish your changes.':'Entry saved.');}});
  const entryTitle=field(ef.form,labelText,'text',{required:true,maxlength:200});let dt;if(kind==='timeline')dt=field(ef.form,'Date (optional)','date');const entryDetails=field(ef.form,kind==='family'?'Relationship / details':'Details','textarea',{rows:3,maxlength:10000});ef.submit();const cancel=button('Cancel editing',()=>{entryId=null;ef.form.reset();cancel.hidden=true;const heading=ef.form.querySelector('h3');if(heading)heading.textContent='Add '+labelText.toLowerCase();},'secondary');cancel.hidden=true;ef.form.append(cancel);
 }
 const media=panel('Photos, videos and voice recordings','Upload individual files up to 50 MB. Keep backup copies of your originals.');
 const mf=formFor(media,'Upload file',async mark=>{
  const f=file.files?.[0];if(!f||f.size<1||f.size>50*1048576)throw Error('Choose one file up to 50 MB.');let mime=(f.type||'').toLowerCase();const extensions={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif',webp:'image/webp',heic:'image/heic',heif:'image/heif',mov:'video/quicktime',mp4:'video/mp4',webm:'video/webm',m4a:'audio/mp4',wav:'audio/wav',mp3:'audio/mpeg',aac:'audio/aac',ogg:'audio/ogg'};if(mime==='audio/x-m4a')mime='audio/mp4';if(!mime||mime==='application/octet-stream')mime=extensions[f.name.split('.').pop().toLowerCase()]||'';const kind=mime.startsWith('image/')?'photo':mime.startsWith('video/')?'video':mime.startsWith('audio/')?'audio':null;if(!kind)throw Error('Choose a supported photo, video or audio file.');
  const {data,error}=await client.auth.getSession();if(error||!data.session)throw Error('Sign in again.');say('Uploading… keep this screen open.');
  const result=await fetch(API+'/functions/v1/private-gift-media',{method:'POST',headers:{authorization:'Bearer '+data.session.access_token,apikey:KEY,'content-type':mime,'x-memorial-id':id,'x-media-kind':kind,'x-file-label':encodeURIComponent(f.name.slice(0,150))},body:f});
  if(result.status===413)throw Error('This file is larger than the 50 MB individual-file limit. Choose a smaller file.');let body;try{body=await result.json();}catch{throw Error('Upload could not be confirmed. Check whether it appears in your memorial, and contact support before trying again.');}if(!result.ok||!body.saved)throw Error(body.error||'Upload could not be confirmed. Check your memorial and contact support before retrying.');if(valid(mark)){await showMemorial(id);say('File uploaded and saved.');}
 });
 const file=field(mf.form,'Choose file','file',{required:true,accept:'image/jpeg,image/png,image/webp,image/heic,image/heif,image/gif,video/mp4,video/quicktime,video/webm,audio/mpeg,audio/mp4,audio/wav,audio/aac,audio/ogg,audio/webm,.heic,.heif,.mov,.m4a'});mf.submit();
 renderMediaFiles(media,d,mark);
 const privatePanel=panel('Privacy & backups','Your memorial content is private unless selected for publication. New uploads require a private recovery copy before being marked saved. Recovery copies are in the same service, not independent disaster backups. Keep original media independently. Sharing, publication and full backup export are not available in this private pilot.');const a=el('a','Contact support',{href:'mailto:support@beyondthedates.life'});privatePanel.append(a);
}
async function boot(){
 const mark=++epoch;clear();say('Checking gift availability…');
 try{if(!client)throw Error('Unavailable');const gate=await rpc('gift_status');if(!valid(mark))return;if(!gate?.enabled){unavailable();say('');return;}policy=await rpc('policy_bundle');if(!valid(mark))return;if(!['terms','privacy','preservation','liability'].every(k=>typeof policy?.[k]?.body==='string'&&policy[k].body.length>=50&&typeof policy[k].version==='string'))throw Error('Policies unavailable');
 if(recovery){renderRecovery();say('');return;}const {data,error}=await client.auth.getUser();if(!valid(mark))return;if(error||!data?.user){renderAuth();say('');return;}if(!data.user.email_confirmed_at||data.user.is_anonymous){renderAuth();say('Verify your email before continuing.');return;}
 const gifts=await rpc('my_gifts');if(!valid(mark))return;if(!Array.isArray(gifts))throw Error('Account status unavailable');const sharesResult=await client.rpc('btd_collab_my_access');if(!valid(mark))return;const shares=Array.isArray(sharesResult.data)?sharesResult.data:[];if(gifts.length||shares.length)renderChoices(gifts,shares);else renderClaim();say('');
 }catch{if(valid(mark)){unavailable();say('');}}
}
client?.auth.onAuthStateChange((event)=>{if(event==='PASSWORD_RECOVERY'){recovery=true;setTimeout(boot,0);}else if(event==='SIGNED_OUT'){setTimeout(boot,0);}});
boot();

/* Keep gift editing private while giving the verified owner control of an approved visitor snapshot. */
const originalPilotShowMemorial=showMemorial;
showMemorial=async function(id){
 const current=epoch;await originalPilotShowMemorial(id);if(!valid(current))return;
 const privatePanel=Array.from(root.querySelectorAll('.panel')).find(p=>p.querySelector('h2')?.textContent==='Privacy & backups');
 if(!privatePanel)return;
 const publication=privatePanel.querySelector('p');if(!publication)return;
 publication.textContent='Checking visitor access…';
 try{
   const {data:pub,error:pubError}=await client.rpc('btd_pilot_my_publication',{p_memorial_id:id});
   if(!valid(current)||!privatePanel.isConnected)return;
   if(pubError)throw Error('Publication status unavailable');
   if(pub?.published&&pub.device){
     const header=root.querySelector('.panel p');if(header)header.textContent='Public visitor snapshot · Signature gift';
     publication.textContent='An approved copy of the life story, timeline and selected photos is visible to anyone who opens the keepsake link. Family tree publication is managed separately; other unselected files remain private. Edits and new uploads are not automatically published. New uploads require a private recovery copy; recovery copies are not independent backups. Keep original media independently.';
     const support=privatePanel.querySelector('a');
     const link=el('a','View memorial',{href:'https://beyondthedates.life/?device='+encodeURIComponent(pub.device),target:'_blank',rel:'noopener noreferrer'});privatePanel.insertBefore(link,support);
     privatePanel.insertBefore(button('Make memorial private',()=>run(async mark=>{if(!confirm('Make the visitor memorial private? Your original memorial and files will remain saved.'))return;const {error}=await client.rpc('btd_pilot_unpublish',{p_memorial_id:id});if(error)throw Error('Could not make the memorial private. Please contact support.');if(valid(mark)){await showMemorial(id);say('Memorial is now private.');}}),'secondary'),support);
   }else publication.textContent='Your memorial content is private unless selected for publication. New uploads require a private recovery copy before being marked saved. Recovery copies are in the same service, not independent disaster backups. Keep original media independently. Contact support to request publication of selected content. Full backup export is not available in this pilot.';
 }catch{if(valid(current)&&privatePanel.isConnected)publication.textContent='Unable to check visitor access. Contact support to confirm privacy status. Keep original media independently.';}
};

/* Individual, owner-controlled publication of explicitly selected saved content. */
const previousPilotShowMemorial=showMemorial;
showMemorial=async function(id){
 const current=epoch;await previousPilotShowMemorial(id);if(!valid(current))return;
 const privacy=Array.from(root.querySelectorAll('.panel')).find(p=>p.querySelector('h2')?.textContent==='Privacy & backups');if(!privacy)return;
 try{
  const {data:pub,error}=await client.rpc('btd_pilot_my_publication',{p_memorial_id:id});
  if(error||!valid(current)||!privacy.isConnected||!pub?.eligible)return;
  const choices=panel('Public memorial','Your saved edits stay private until you choose what to publish. Anyone who opens your keepsake link can see the published selection.');
  root.insertBefore(choices,root.children[1]||null);
  const statusLine=el('p',pub.published?'Currently public':'Currently private',{class:'muted'});choices.append(statusLine);
  if(pub.published&&pub.device)choices.append(el('a','View public memorial',{href:'https://beyondthedates.life/?device='+encodeURIComponent(pub.device),target:'_blank',rel:'noopener noreferrer'}));
  const privacyText=privacy.querySelector('p');if(privacyText)privacyText.textContent='Manage visitor access in the Public memorial section above. Your original media and private recovery copies remain private. Recovery copies are not independent backups; keep originals independently.';
  choices.append(el('p','Your loved one’s name and dates will be visible. Family tree entries are managed separately in Family Tree. Private written memories and all unselected files stay private. Choose which video and voice files to share in Photos & Media. Review everything before sharing.'));
  const box=(label,selected,parent)=>{const l=el('label',null,{class:'check'});const x=el('input',null,{type:'checkbox'});x.checked=!!selected;l.append(x,el('span',label));parent.append(l);return x;};
  const includeStory=box('Include saved life story',pub.include_story,choices);
  const includeTimeline=box('Include saved timeline',pub.include_timeline,choices);
  choices.append(el('h3','Photos to publish'));
  const selected=new Set(pub.selected_photo_ids||[]), available=Array.isArray(pub.available_photos)?pub.available_photos:[], checks=[];
  const coverLabel=el('label','Header photo');const cover=el('select');cover.style.cssText='display:block;width:100%;padding:10px;border-radius:6px;';coverLabel.append(cover);
  cover.append(el('option','No header photo',{value:''}));
  function syncCover(){const previous=cover.value;cover.replaceChildren(el('option','No header photo',{value:''}));for(const item of checks)if(item.input.checked)cover.append(el('option',item.title,{value:item.photo.id}));if([...cover.options].some(o=>o.value===previous))cover.value=previous;}
  if(!available.length)choices.append(el('p','Upload a JPEG photo in Photos, videos and voice recordings first.'));
  for(const [i,photo] of available.entries()){
    const row=el('div',null,{class:'row'});const title='Photo '+(i+1)+' · '+(photo.label||'JPEG');
    const input=box(title,selected.has(photo.id),row);
    checks.push({photo,input,title});input.addEventListener('change',syncCover);
    const preview=button('Preview photo',()=>run(async mark=>{if(row.querySelector('img'))return;const {data,error}=await client.storage.from('memorial-media').download(photo.path);if(error||!data)throw Error('Could not preview this photo.');if(!valid(mark)||!row.isConnected)return;const url=URL.createObjectURL(data);urls.push(url);const img=el('img',null,{src:url,alt:'Photo '+(i+1)});img.style.cssText='display:block;max-width:100%;max-height:260px;object-fit:contain;margin-top:10px;';row.append(img);say('Photo preview opened.');}),'secondary');row.append(preview);choices.append(row);
  }
  syncCover();cover.value=pub.cover_photo_id||'';choices.append(coverLabel);
  const selection=(label,options,value)=>{const l=el('label',label),s=el('select');s.style.cssText='display:block;width:100%;padding:10px;border-radius:6px;';for(const [v,t] of options)s.append(el('option',t,{value:v}));s.value=value;l.append(s);choices.append(l);return s;};
  const crop=selection('Header crop',[['center','Centered photo'],['right','Portrait from right side']],pub.cover_crop||'center');
  const theme=selection('Header colors',[['black_gold','Tree of Life · black and antique gold (standard)'],['navy_red','Navy and crimson']],pub.theme||'black_gold');
  choices.append(el('p','Save changes in the life story and timeline before publishing. New uploads are not selected automatically.'));
  const ack=box('I approve sharing the selected saved content with anyone who opens the keepsake link.',false,choices);
  choices.append(button('Publish selected content',()=>run(async mark=>{
   if(!ack.checked)throw Error('Please confirm that you approve the selected public content.');
   const photoIds=checks.filter(x=>x.input.checked).map(x=>x.photo.id);
   if(!confirm('Publish the saved name and dates, selected life story and timeline, and '+photoIds.length+' selected photo(s)? Your current family-tree publication choices are unchanged; unselected content stays private.'))return;
   const {error}=await client.rpc('btd_pilot_publish_selected',{p_memorial_id:id,p_include_story:includeStory.checked,p_include_timeline:includeTimeline.checked,p_photo_ids:photoIds,p_cover_photo_id:cover.value||null,p_theme:theme.value,p_cover_crop:crop.value,p_confirm:true});
   if(error)throw Error('Unable to publish. Check the selections or contact support.');
   if(valid(mark)){await showMemorial(id);say('Your selected memorial content is now public.');}
  })));
  if(pub.published)choices.append(button('Make memorial private',()=>run(async mark=>{if(!confirm('Make the visitor memorial private? Your saved memories remain in your account.'))return;const {error}=await client.rpc('btd_pilot_unpublish',{p_memorial_id:id});if(error)throw Error('Unable to make private. Contact support.');if(valid(mark)){await showMemorial(id);say('Memorial is now private.');}}),'secondary'));
 }catch{if(valid(current)&&privacy.isConnected)say('Could not load public memorial controls. Your saved memories are unchanged.');}
};


/* Owner controls for new visitor-generated tributes, separate from private written memories. */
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
  if(data.candles?.length){const detail=el('details');detail.append(el('summary','Recent named candles (private to you)'));for(const c of data.candles)detail.append(el('p',c.display_name+' · '+new Date(c.created_at).toLocaleDateString()));p.append(detail);}
  p.append(el('h3','Visitor memory review'));
  if(!data.memories?.length)p.append(el('p','No visitor memories have been submitted yet.'));
  for(const m of data.memories||[]){
    const row=el('div',null,{class:'row'});row.append(el('strong',m.display_name||'Anonymous'),el('p',m.body),el('p',m.status==='pending'?'Awaiting review':'Published',{class:'muted'}));
    function moderate(next){return run(async mark=>{
      if(!confirm(next==='approved'?'Publish this memory and the visitor’s chosen name on the public memorial?':'Hide this memory from the public memorial?'))return;
      const {error}=await client.rpc('btd_pilot_moderate_tribute',{p_memorial_id:id,p_id:m.id,p_status:next});
      if(error)throw Error('Unable to update this memory.');if(valid(mark)){await showMemorial(id);say(next==='approved'?'Memory approved and published.':'Memory hidden.');}
    });}
    if(data.editable){if(m.status==='pending')row.append(button('Approve and publish',()=>moderate('approved')));row.append(button(m.status==='approved'?'Hide memory':'Decline memory',()=>moderate('hidden'),'secondary'));}
    p.append(row);
  }
 }catch{/* Private editor must continue to work if tribute controls are unavailable. */}
};

/* Family entries are copied only after explicit owner selection; none are public by default. */
const priorFamilyShow=showMemorial;
showMemorial=async function(id){
 const current=epoch;await priorFamilyShow(id);if(!valid(current))return;
 try{
  const {data,error}=await client.rpc('btd_pilot_owner_family',{p_memorial_id:id});
  if(error||!data||!valid(current))return;
  const p=panel('Public family tree','Choose individual family entries to show to visitors. All unselected family names and relationships remain private. Only publish people and details you have permission to share.');
  const publ=Array.from(root.querySelectorAll('.panel')).find(x=>x.querySelector('h2')?.textContent==='Public memorial');
  if(publ)root.insertBefore(p,publ.nextSibling);
  else root.insertBefore(p,root.children[2]||null);
  const selected=new Set(data.selected_ids||[]), checks=[];
  for(const entry of data.available||[]){const label=el('label',null,{class:'check'});const input=el('input',null,{type:'checkbox'});input.checked=selected.has(entry.id);input.disabled=!data.editable;label.append(input,el('span',[entry.title,entry.details].filter(Boolean).join(' — ')));p.append(label);checks.push({id:entry.id,input});}
  if(!checks.length)p.append(el('p','Add people in the Family section first.'));
  if(data.editable)p.append(button('Publish selected family entries',()=>run(async mark=>{
   const ids=checks.filter(c=>c.input.checked).map(c=>c.id);
   if(!confirm(ids.length?'Publish the '+ids.length+' selected family names and relationship details to everyone with the memorial link?':'Remove the family tree from the public memorial? Private family entries will stay saved.'))return;
   const {error}=await client.rpc('btd_pilot_publish_family',{p_memorial_id:id,p_ids:ids,p_confirm:true});
   if(error)throw Error('Unable to update the public family tree.');if(valid(mark)){await showMemorial(id);say(ids.length?'Selected family entries published.':'Public family tree hidden.');}
  })));
 }catch{/* Private entries remain unchanged. */}
};

/* Section-based memorial owner workspace. Existing authenticated actions and publication permissions are preserved. */
const memorialSections=new Map();
const baseOwnerShow=showMemorial;
showMemorial=async function(id){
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
 const actions=el('div',null,{class:'actions'});const returnBtn=[...header.querySelectorAll('button')].find(b=>b.textContent==='Your memorials');
 if(publicLink){actions.append(el('a','View Public Memorial',{href:publicLink.href,target:'_blank',rel:'noopener noreferrer'}));}
 if(returnBtn)actions.append(returnBtn);header.append(actions);
 const nav=el('nav',null,{class:'btd-owner-nav','aria-label':'Memorial dashboard sections'});header.after(nav);
 const workspace=el('div',null,{class:'btd-owner-workspace',id:'btd-owner-workspace'});
 nav.after(workspace);
 const makeGroup=(key,parts)=>{const g=el('div',null,{'data-section':key});for(const p of parts)if(p)g.append(p);workspace.append(g);return g;};
 const overview=el('section',null,{class:'panel'});
 overview.append(el('h2','Your memorial at a glance'),el('p','Choose a section above to edit saved content, review tributes or manage what visitors see.'));
 const stats=el('div',null,{class:'btd-owner-stats'});
 for(const [n,t] of [[timeline.querySelectorAll('.row').length,'Milestones'],[family.querySelectorAll('.row').length,'Family members'],[media.querySelectorAll('.row').length,'Files']]){
   const card=el('div',null,{class:'btd-owner-stat'});card.append(el('strong',String(n)),el('span',t));stats.append(card);
 }
 overview.append(stats);
 const pending=tributes?.querySelector('p:nth-of-type(2)');
 if(pending)overview.append(el('p',pending.textContent,{class:'muted'}));
 overview.append(el('p','Saved edits are private until you publish the selected content. Visitors see only the version you approve.',{class:'btd-help-note'}));
 const notifications=el('section',null,{class:'panel'});
 notifications.append(el('h2','Notifications'),el('p','Review visitor activity and manage alerts on this device.'));
 const activity=ownerTributeActivity.get(tributes);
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
 const pushPanel=el('section',null,{class:'panel'});
 pushPanel.append(el('h2','Phone notifications'),el('p','Checking optional phone notification availability…'),el('p','Preservation reminders can be reviewed from Your memorials.',{class:'muted'}));
 const mediaPublication=el('section',null,{class:'panel'});
 mediaPublication.append(el('h2','Publish Videos & Voice Recordings'),el('p','Choose exactly which recordings visitors may play. Your other files remain private.'));
 const resting=el('section',null,{class:'panel'});
 resting.append(el('h2','Final Resting Place'),el('p','Add the cemetery and optional location details. You choose whether to share them publicly.'));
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
  sections.forEach((g,k)=>g.hidden=k!==key);
  for(const [k,b] of btns)b.setAttribute('aria-pressed',String(k===key));
  if(scroll)workspace.scrollIntoView({block:'start',behavior:'smooth'});
 };
 for(const [key,icon,label,parts] of defs){
   if(!parts.some(Boolean))continue;
   const group=makeGroup(key,parts);sections.set(key,group);
   const b=button('',()=>select(key),'secondary');b.type='button';b.setAttribute('aria-pressed','false');b.append(el('span',icon,{class:'btd-nav-icon','aria-hidden':'true'}),el('span',label));if(key==='notifications'&&Number(activity?.pending_count)>0){b.append(el('span',String(activity.pending_count)+' awaiting review',{class:'btd-notification-badge'}));}nav.append(b);btns.push([key,b]);
   const back=button('Back to dashboard sections',()=>{select('home',false);nav.scrollIntoView({block:'start',behavior:'smooth'});},'secondary btd-nav-back');group.append(back);
 }
 // Preserve important renewal/recovery notices as visible above the tab workspace.
 for(const p of panels){if(p!==header&&!workspace.contains(p))nav.before(p);}
 const jump=(p,text,key)=>{if(!p||!sections.has(key))return;const b=button(text,()=>select(key),'secondary');p.append(b);};
 if(publication){jump(story,'Review and publish life story','publish');jump(timeline,'Review and publish timeline','publish');jump(media,'Choose photos and header for public memorial','publish');}
 const entryPanel=(p,title,filterLabel)=>{
  const form=p?.querySelector('form');if(!form)return;
  const heading=el('h3','Add '+title);form.prepend(heading);
  form.classList.add('btd-entry-form');p.querySelector('h2').after(form);
  const savedRows=[...p.querySelectorAll(':scope > .row')];
  if(savedRows.length){
   const label=el('label',filterLabel);const input=el('input',null,{type:'search',placeholder:'Search saved entries'});label.append(input);p.append(label);
   const list=el('div',null,{class:'btd-entry-list'});p.append(list);
   for(const row of savedRows){list.append(row);const edit=[...row.querySelectorAll('button')].find(b=>b.textContent==='Edit');if(edit)edit.addEventListener('click',()=>{heading.textContent='Edit '+title;form.scrollIntoView({block:'start',behavior:'smooth'});});}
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
 if(publication){
  const photoRows=[...publication.querySelectorAll(':scope > .row')];
  if(photoRows.length){
   const details=el('details',null,{class:'btd-compact-list'});const summary=el('summary');const grid=el('div',null,{class:'btd-photo-grid'});
   details.append(summary,grid);publication.insertBefore(details,photoRows[0]);
   const update=()=>summary.textContent=photoRows.filter(row=>row.querySelector('input')?.checked).length+' of '+photoRows.length+' photos selected';
   for(const row of photoRows){row.querySelector('input')?.addEventListener('change',update);grid.append(row);}update();
  }
 }
 if(media){const rows=[...media.querySelectorAll(':scope > .row')];if(rows.length){const wrapper=el('div',null,{class:'btd-photo-grid'});media.append(el('h3','Saved photos, videos and recordings'),wrapper);for(const row of rows)wrapper.append(row);}}
 jump(notifications,'Review visitor tributes','tributes');
 notifications.append(button('Refresh activity',()=>run(async mark=>{if(valid(mark))await showMemorial(id);}), 'secondary'));
 jump(privacy,'Manage notifications','notifications');
 loadPilotPushControls(id,pushPanel,current);
 loadPilotExtraControls(id,mediaPublication,resting,current);
 loadFamilyAccess(id,access,current);
 jump(family,'Invite family to help manage the memorial','access');
 select(selected,false);
};

// Use the same heading on the signed-in list without changing the account or activation workflow.
const baseChoiceRender=renderChoices;
renderChoices=function(gifts,shares=[]){baseChoiceRender(gifts);const h=document.querySelector('.hero h1');if(h)h.textContent='Your memorials';renderSharedChoices(shares);}
const baseAuthRender=renderAuth;
renderAuth=function(mode,initialEmail){const h=document.querySelector('.hero h1');if(h)h.textContent='Your Gift of Remembrance';return baseAuthRender(mode,initialEmail);}

/* Per-memorial, per-device visitor notifications. No permission request occurs until the owner taps Enable. */
async function loadPilotPushControls(id,p,current){
 try{
  const {data,error}=await client.rpc('btd_pilot_push_owner_status',{p_memorial_id:id});
  if(!valid(current)||!p.isConnected)return;
  if(error||!data?.available){p.querySelector('p').textContent='Phone alerts are not available for this memorial yet. You can still review visitor activity above.';return;}
  const info=p.querySelector('p');if(info)info.textContent='Get optional phone alerts when a visitor lights a candle or sends a memory for approval.';
  if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){p.append(el('p','This browser does not currently support push notifications. On iPhone, add the site to your Home Screen and open it there.'));return;}
  let registration=await navigator.serviceWorker.getRegistration('/activate-gift.html');
  let sub=await registration?.pushManager.getSubscription();
  let state={enabled:false,candles:true,memories:true};
  if(sub){
   const result=await client.rpc('btd_pilot_push_device_status',{p_memorial_id:id,p_endpoint:sub.endpoint});if(!result.error&&result.data)state=result.data;
  }
  if(!valid(current)||!p.isConnected)return;
  p.append(el('p',state.enabled&&Notification.permission==='granted'?'Visitor notifications enabled on this device.':'Visitor notifications are not enabled on this device.',{class:'btd-help-note'}));
  const preference=(label,value)=>{const row=el('label',null,{class:'check'});const input=el('input',null,{type:'checkbox'});input.checked=value;row.append(input,el('span',label));p.append(row);return input;};
  const candles=preference('New candles',state.candles!==false),memories=preference('New memories awaiting approval',state.memories!==false);
  p.append(button(state.enabled?'Save notification preferences':'Enable visitor notifications',()=>{
   if(!candles.checked&&!memories.checked){say('Select at least one kind of notification, or turn off visitor notifications.');return;}
   const permission=Notification.permission==='granted'?Promise.resolve('granted'):Notification.requestPermission();
   run(async mark=>{
    if(await permission!=='granted')throw Error('Notifications were not allowed. Check the browser and phone notification settings.');
    await navigator.serviceWorker.register('/gift-preservation-sw.js',{scope:'/activate-gift.html'});
    registration=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Notification setup timed out. Please retry.')),12000))]);
    if(!registration.scope.endsWith('/activate-gift.html'))throw Error('Unexpected service worker scope.');
    sub=await registration.pushManager.getSubscription();
    if(!sub){const key=data.public_key.replace(/-/g,'+').replace(/_/g,'/');const bytes=Uint8Array.from(atob(key+'='.repeat((4-key.length%4)%4)),c=>c.charCodeAt(0));sub=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes});}
    const j=sub.toJSON();if(!j.keys?.p256dh||!j.keys?.auth)throw Error('Could not read this phone’s notification subscription.');
    const r=await client.rpc('btd_pilot_push_device_set',{p_memorial_id:id,p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_candles:candles.checked,p_memories:memories.checked,p_enabled:true});
    if(r.error||r.data!==true)throw Error('Unable to save notification settings. Please retry.');
    if(valid(mark)){await showMemorial(id);say('Visitor notification preferences saved on this device.');}
   });
  }));
  if(state.enabled)p.append(button('Turn off visitor notifications on this device',()=>run(async mark=>{
    if(!sub)return;const r=await client.rpc('btd_pilot_push_device_set',{p_memorial_id:id,p_endpoint:sub.endpoint,p_p256dh:null,p_auth:null,p_candles:false,p_memories:false,p_enabled:false});
    if(r.error||r.data!==true)throw Error('Unable to turn off notifications.');if(valid(mark)){await showMemorial(id);say('Visitor notifications turned off for this device.');}
  }),'secondary'));
  p.append(el('p','Several tributes arriving close together may be grouped into fewer alerts. All candles and memories remain in Visitor Tributes. No visitor content or names are included in phone alerts.',{class:'muted'}));
 }catch{if(valid(current)&&p.isConnected)p.append(el('p','Notification settings could not be loaded. You can still review all visitor tributes here.'));}
}

/* Explicitly opt-in video/voice public selections and resting place visibility. */
async function loadPilotExtraControls(id,mediaPanel,restingPanel,current){
 try{
  const {data,error}=await client.rpc('btd_pilot_owner_extras',{p_memorial_id:id});
  if(!valid(current)||!mediaPanel.isConnected||!restingPanel.isConnected)return;
  if(error||!data){mediaPanel.append(el('p','Public recording selections are not yet available for this memorial. Your uploads are private.'));restingPanel.append(el('p','Resting place settings are not yet available for this memorial.'));return;}
  const selected=new Set(data.media_ids||[]),inputs=[];
  for(const [kind,title] of [['video','Videos'],['audio','Voice Recordings']]){
   mediaPanel.append(el('h3',title));
   const items=(data.available||[]).filter(m=>m.kind===kind);
   if(!items.length){mediaPanel.append(el('p','No saved '+title.toLowerCase()+' yet. Use the upload form above.',{class:'muted'}));continue;}
   items.forEach((m,i)=>{const row=el('label',null,{class:'check'}),check=el('input',null,{type:'checkbox'});check.checked=selected.has(m.id);check.disabled=!data.editable;row.append(check,el('span',m.label||title+' '+(i+1)));mediaPanel.append(row);inputs.push({id:m.id,check});});
  }
  if(data.editable){
   mediaPanel.append(el('p','These are original audio and video files, which may contain voices, images, or embedded information. Only share recordings you have permission to publish.',{class:'btd-help-note'}));
   const consent=el('label',null,{class:'check'}),agree=el('input',null,{type:'checkbox'});consent.append(agree,el('span','I approve the selected recordings for anyone who can open the public memorial.'));mediaPanel.append(consent);
   mediaPanel.append(button('Save recording publication',()=>run(async mark=>{
    const ids=inputs.filter(e=>e.check.checked).map(e=>e.id);
    if(!agree.checked)throw Error('Please confirm the selected recordings before saving.');
    if(!confirm('Save '+ids.length+' recording(s) for public playback? Unselected recordings will remain private.'))return;
    const r=await client.rpc('btd_pilot_save_extra_media',{p_memorial_id:id,p_media_ids:ids,p_confirm:true});
    if(r.error||r.data!==true)throw Error('Could not save recording publication. Please retry.');
    if(valid(mark)){await showMemorial(id);say('Recording selections saved.');}
   })));
  }
  const locationForm=el('div',null,{class:'btd-entry-form'});
  const cemetery=field(locationForm,'Cemetery or resting place','text',{maxlength:'200',placeholder:'Cemetery name'});cemetery.value=data.cemetery||'';
  const details=field(locationForm,'Location details (optional)','textarea',{maxlength:'500',rows:'4',placeholder:'City, state, section, plot or directions'});details.value=data.location_details||'';
  const visibleLabel=el('label',null,{class:'check'}),visible=el('input',null,{type:'checkbox'});visible.checked=data.resting_public===true;visibleLabel.append(visible,el('span','Show this resting place on the public memorial'));locationForm.append(visibleLabel);
  for(const e of [cemetery,details,visible])e.disabled=!data.editable;
  restingPanel.append(locationForm);
  if(data.editable)restingPanel.append(button('Save resting place',()=>run(async mark=>{
   if(visible.checked&&!cemetery.value.trim())throw Error('Enter a cemetery or resting place name before publishing.');
   if(visible.checked&&!confirm('Make these resting place details visible to anyone who opens the public memorial?'))return;
   const r=await client.rpc('btd_pilot_save_resting',{p_memorial_id:id,p_cemetery:cemetery.value.trim(),p_location:details.value.trim(),p_public:visible.checked,p_confirm:visible.checked});
   if(r.error||r.data!==true)throw Error('Could not save the resting place. Please retry.');
   if(valid(mark)){await showMemorial(id);say(visible.checked?'Resting place saved for public display.':'Resting place saved privately.');}
  })));
 }catch{if(valid(current)){mediaPanel.append(el('p','Could not load recording publication settings. Your recordings remain unchanged.'));restingPanel.append(el('p','Could not load resting place settings. Please refresh.'));}}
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
 const url='https://beyondthedates.life/activate-gift.html';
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
function renderCollabSubmissions(p,items,id,reviewer,refresh,current){
 const pending=items.filter(x=>x.state==='pending');const older=items.filter(x=>x.state!=='pending');
 if(!pending.length)p.append(el('p','No family submissions awaiting review.',{class:'muted'}));
 function rowFor(item){
  const row=el('div',null,{class:'row'});row.append(el('strong',item.title),el('p',(item.kind==='media'?'Photo or recording':item.kind)+' · '+item.state+(item.author?' · '+item.author:''),{class:'muted'}));
  if(item.date||item.details)row.append(el('p',[item.date,item.details].filter(Boolean).join(' · ')));
  if(item.media&&reviewer){const viewer=el('div');renderMediaFiles(viewer,{media:[item.media]},current);row.append(viewer);}
  if(reviewer&&item.state==='pending'){
   const decide=approve=>run(async mark=>{
    if(!confirm(approve?'Approve this contribution into private saved content? The owner must still publish selected changes.':'Decline this contribution? The file or text is retained privately in review history.'))return;
    await collabCall('review',{p_mid:id,p_id:item.id,p_approve:approve});
    if(valid(mark)){await refresh();say(approve?'Contribution approved into private saved content.':'Contribution declined.');}
   });
   row.append(button('Approve into saved content',()=>decide(true)),button('Decline',()=>decide(false),'secondary'));
  }return row;
 }
 for(const item of pending)p.append(rowFor(item));
 if(older.length){const details=el('details');details.append(el('summary','Submission history ('+older.length+')'));for(const item of older)details.append(rowFor(item));p.append(details);}
}
async function uploadFamilyFile(id,file){
 if(!file||file.size<1||file.size>50*1048576)throw Error('Choose one file up to 50 MB.');
 let mime=(file.type||'').toLowerCase();const extensions={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif',webp:'image/webp',heic:'image/heic',heif:'image/heif',mov:'video/quicktime',mp4:'video/mp4',webm:'video/webm',m4a:'audio/mp4',wav:'audio/wav',mp3:'audio/mpeg',aac:'audio/aac',ogg:'audio/ogg'};
 if(mime==='audio/x-m4a')mime='audio/mp4';if(!mime||mime==='application/octet-stream')mime=extensions[file.name.split('.').pop().toLowerCase()]||'';
 const kind=mime.startsWith('image/')?'photo':mime.startsWith('video/')?'video':mime.startsWith('audio/')?'audio':null;if(!kind)throw Error('Choose a supported photo, video or audio file.');
 const {data,error}=await client.auth.getSession();if(error||!data.session)throw Error('Sign in again.');
 say('Submitting file… keep this screen open.');
 const r=await fetch(API+'/functions/v1/pilot-collab-media',{method:'POST',headers:{authorization:'Bearer '+data.session.access_token,apikey:KEY,'content-type':mime,'x-memorial-id':id,'x-media-kind':kind,'x-file-label':encodeURIComponent(file.name.slice(0,150))},body:file});
 let json;try{json=await r.json();}catch{throw Error('File submission could not be confirmed. Contact support before retrying.');}
 if(!r.ok||!json.saved)throw Error(json.error||'File submission could not be confirmed.');
}
async function showCollaborator(id){
 const mark=epoch,d=await collabCall('dashboard',{p_mid:id});if(!valid(mark)||!d)return;
 clear();addAccount();const h=document.querySelector('.hero h1');if(h)h.textContent='Shared memorial';
 const header=panel(d.name,roleTitle(d.role));header.append(el('p',roleDescription(d.role)),button('Your memorials',()=>run(boot),'secondary'));
 const manager=d.role==='co_manager';
 const add=panel('Submit a contribution','New content remains private until approved and published by the owner.');
 const sf=formFor(add,'Submit for approval',async m=>{await collabCall('submit',{p_mid:id,p_kind:kind.value,p_title:title.value,p_details:details.value,p_date:kind.value==='timeline'?(date.value||null):null});if(valid(m)){await showCollaborator(id);say('Contribution submitted for review.');}});
 const kindLabel=el('label','Contribution type');const kind=el('select');for(const [v,t] of [['memory','Written memory'],['timeline','Timeline milestone'],['family','Family tree information']])kind.append(el('option',t,{value:v}));kindLabel.append(kind);sf.form.append(kindLabel);
 const title=field(sf.form,'Title or name','text',{required:true,maxlength:200});
 const date=field(sf.form,'Milestone date (optional)','date');date.parentElement.hidden=true;kind.addEventListener('change',()=>date.parentElement.hidden=kind.value!=='timeline');
 const details=field(sf.form,'Details','textarea',{maxlength:10000,rows:4});sf.submit();
 const mf=formFor(add,'Submit photo, video or recording',async m=>{await uploadFamilyFile(id,file.files?.[0]);if(valid(m)){await showCollaborator(id);say('File submitted for private review.');}});
 const file=field(mf.form,'Choose file (up to 50 MB)','file',{required:true,accept:'image/*,video/*,audio/*,.m4a,.heic,.heif,.mov'});mf.submit();
 const review=panel(manager?'Family submissions':'Your submissions');renderCollabSubmissions(review,d.submissions||[],id,manager,()=>showCollaborator(id),mark);
 if(manager&&d.story){
  const story=panel('Edit saved life story','Changes are private until the owner publishes them.');
  const f=formFor(story,'Save life story',async m=>{await collabCall('save_story',{p_mid:id,p_name:n.value.trim(),p_birth:b.value||null,p_death:death.value||null,p_bio:bio.value});if(valid(m)){await showCollaborator(id);say('Private life story saved.');}});
  const n=field(f.form,'Full name','text',{required:true,maxlength:200});n.value=d.story.name;
  const b=field(f.form,'Birth date','date');b.value=d.story.birth||'';const death=field(f.form,'Date of passing','date');death.value=d.story.death||'';const bio=field(f.form,'Biography','textarea',{rows:7,maxlength:50000});bio.value=d.story.bio||'';f.submit();
  for(const [k,heading] of [['timeline','Life timeline'],['family','Family tree'],['memory','Written memories']]){
   const section=panel(heading,'Add or edit private saved entries. Only the owner can remove entries and publish changes.');
   let selected=null;
   const edit=formFor(section,'Save entry',async m=>{await collabCall('save_entry',{p_mid:id,p_id:selected,p_kind:k,p_title:entryTitle.value,p_details:entryDetails.value,p_date:k==='timeline'?(dt.value||null):null});if(valid(m)){await showCollaborator(id);say('Private entry saved.');}});
   const entryTitle=field(edit.form,'Title or name','text',{required:true,maxlength:200});let dt;if(k==='timeline')dt=field(edit.form,'Date','date');const entryDetails=field(edit.form,'Details','textarea',{rows:3,maxlength:10000});edit.submit();
   edit.form.append(button('Cancel editing',()=>{selected=null;edit.form.reset();},'secondary'));
   for(const e of (d.entries||[]).filter(e=>e.kind===k)){const row=el('div',null,{class:'row'});row.append(el('strong',e.title),el('p',[e.event_date,e.details].filter(Boolean).join(' · ')),button('Edit',()=>{selected=e.id;entryTitle.value=e.title;entryDetails.value=e.details||'';if(dt)dt.value=e.event_date||'';edit.form.scrollIntoView({block:'start',behavior:'smooth'});},'secondary'));section.append(row);}
  }
  const media=panel('Saved photos, videos and recordings');renderMediaFiles(media,{media:d.media||[]},mark);
 }
}
