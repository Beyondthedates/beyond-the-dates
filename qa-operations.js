(() => {
'use strict';
const $ = id => document.getElementById(id);
const app=$('app'), status=$('status'), account=$('account'), auth=$('auth');
const stages = ['open','paired','verified','ready','shipped'];
const names = {open:'To prepare',paired:'Awaiting checks',verified:'Ready to pack',ready:'Ready to ship',shipped:'Shipment simulated'};
const actions = {assign:'Tag paired and card issued',replace:'Card replaced',verify:'Tag and print checks passed',pack:'Packing confirmed',reopen:'Checks reset',ship:'Shipment simulated'};
const errors = {
 payment:'Payment hold. This practice order cannot be prepared.',
 paused:'TEST activation is paused. Leave the order on hold.',
 unavailable:'This reservation is no longer available for preparation. Hold the package.',
 stale:'The order changed on another screen. Reload the queue before continuing.',
 closed:'This simulation is complete. No further changes are allowed.',
 invalid:'Check the entered values and try again.', sequence:'That step is unavailable. Check the order number and preparation stage.',
 piece:'Match the piece ID and confirm an unused TEST tag.', serial:'Enter the tag serial from NFC Tools in hexadecimal, with 8, 14 or 20 digits.',
 duplicate:'That tag or assignment is already in use. Stop and check the other piece.',
 tag_mismatch:'The serial belongs to a different tag. Check the physical piece.',
 nfc_mismatch:'The NFC read-back does not match. Check for an extra HTTPS prefix or the wrong link.',
 setup_mismatch:'The setup QR does not match the TEST activation page. Check the card.',
 visitor_mismatch:'The visitor QR does not match this order. Check the printed label.',
 card_mismatch:'The printed code does not match the current card for this order. Check all 16 characters.',
 incomplete:'Match the piece ID and complete every packing check.',wait:'Too many incorrect cards. Wait 15 minutes before trying again.',
 retry:'Unable to issue the card. Try again.'
};
const messages={assign:'Pairing saved. Print the private card now. The code appears only this time.',
 replace:'Old card canceled. Print the new one and discard the old one privately.',
 verify:'Tag and printed materials match. The activation code is still unused.',
 pack:'All checks passed. The package is ready for a shipping simulation.',
 reopen:'Previous checks cleared. Verify the tag and printed materials again.',
 ship:'Simulation saved. No package or notification was sent.'};
let client,epoch=0,busy=false,idle=0,last=0;
// Never queue a second clipboard write, including while moving between orders.
let copyingAddress=false;
function el(type,t,cls){const v=document.createElement(type);if(t)v.textContent=t;if(cls)v.className=cls;return v;}
const note=t=>el('p',t,'muted');
function btn(t,name,fn,cls='secondary'){
 const b=el('button',t,cls);b.type='button';b.dataset.action=name;
 b.addEventListener('click',()=>{if(!busy&&b.isConnected)fn()});return b;
}
function say(t='',cls=''){status.className=cls;status.textContent=t;if(t&&cls!=='working')status.focus();}
function line(...items){const row=el('div',null,'row');row.append(...items);return row;}
function panel(t,d,cls=''){
 const p=el('section',null,'panel '+cls);p.append(el('h2',t));if(d)p.append(note(d));app.append(p);return p;
}
function erase(){app.replaceChildren();$('btd-print-sheet')?.remove();}
function clear(){epoch++;client=null;clearTimeout(idle);busy=false;account.replaceChildren();erase();say();}
function touch(){
 if(!client)return;
 if(last && Date.now()-last>900000){window.BTDAuth.logout();return;}
 last=Date.now();clearTimeout(idle);idle=setTimeout(()=>window.BTDAuth.logout(),900000);
}
for(const e of ['pointerdown','keydown','input'])document.addEventListener(e,touch,{passive:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&client&&Date.now()-last>=900000)window.BTDAuth.logout()});
function form(parent,title,action,o,fields,cls=''){
 const f=el('form');f.autocomplete='off';f.method='post';
 const controls={};
 function add(name,label,placeholder='',type='text'){
  const l=el('label',label,type==='checkbox'?'check':'');
  const i=el('input');i.type=type;i.name=name;i.required=true;i.placeholder=placeholder;i.spellcheck=false;
  i.autocomplete='off';i.autocapitalize='off';i.maxLength=['visitor','setup','nfc'].includes(name)?256:48;
  i.setAttribute('autocorrect','off');
  if(type==='checkbox')l.prepend(i);else l.append(i);f.append(l);controls[name]=i;
 }
 fields(add);
 const submit=el('button',title,cls);submit.type='submit';submit.dataset.action=action;f.append(submit);parent.append(f);
 f.addEventListener('submit',event=>{
  event.preventDefault();if(busy||!f.isConnected)return;
  const values={};
  for(const [k,input] of Object.entries(controls)){
   values[k]=input.type==='checkbox'?input.checked:input.value.trim();
   if(k==='piece'||k==='confirm')values[k]=values[k].toUpperCase();
  }
  if(controls.code)controls.code.value='';
  request(action,o,values);
 });
}
function check(add,key,title){add(key,title,'','checkbox');}
function queue(orders){
 app.append(line(el('h2','Practice orders'),btn('Refresh','refresh',()=>request('list'))));
 for(const o of orders){
  const item=el('section',null,'order'),meta=el('div'),right=el('div',null,'actions');
  meta.append(el('p',o.ref,'ref'),el('h3',o.product),note(o.piece+' · '+(o.visitor_qr?'NFC + visitor QR':'NFC only')));
  // A closed shipment stays in the history even when the kit is no longer available for preparation.
  const shipped=o.state==='shipped';
  const label=shipped?names.shipped:o.eligible?names[o.state]:o.blocked==='payment'?'Payment hold':'On hold';
  right.append(el('span',label,'badge '+(shipped?'done':o.eligible?'':'hold')));
  if(shipped&&o.payment!=='cleared')right.append(el('span','Payment hold','hold'));
  if(shipped&&o.blocked==='paused')right.append(el('span','TEST activation paused','hold'));
  right.append(btn(shipped?'View shipment':o.eligible?'Open order':'Review hold',o.ref,()=>request('list',o),shipped||!o.eligible?'secondary':''));
  item.append(meta,right);app.append(item);
 }
 app.append(note('Use only unused TEST tags. All destinations are practice benches. Customer activation is locked until a separate rehearsal.'));
}
function review(o){
 const p=panel(o.product,o.piece+' · '+o.destination+' · '+(o.visitor_qr?'NFC + visitor QR':'NFC only'));
 p.append(el('p',o.payment==='cleared'?'Payment check passed in simulation · No charge':'Payment hold',o.payment==='cleared'?'badge done':'badge hold'));
 if(o.state==='shipped'){
  if(o.blocked==='paused')p.append(el('p','TEST activation is paused.','error'));
 }else if(!o.eligible){p.append(el('p',errors[o.blocked]||'Order on hold.','error'));return;}
 const steps=el('ol',null,'steps'),at=stages.indexOf(o.state);
 ['Pair','Verify','Pack','Ship','Done'].forEach((t,i)=>{
  const li=el('li',t,at===i?'now':at>i?'done':'');if(i===at)li.setAttribute('aria-current','step');steps.append(li);
 });p.append(steps);
}
function assign(o){
 const p=panel('Pair the keepsake','Set aside a fresh practice piece and label it with the piece ID above. Keep all customer tags and the original dove away from the phone.');
 p.append(el('p','In NFC Tools, choose Read and scan the blank tag. Find its serial number. Stop if it already contains a link or any records.'));
 form(p,'Pair tag & issue TEST card','assign',o,add=>{
  add('piece','Piece ID on the label','TEST-DOVE-…');
  add('tag','Serial number from NFC Tools','Pairs of letters and numbers');
  check(add,'blank','This is the correct piece with a blank, unused TEST tag. I understand the pairing is permanent.');
 });
}
function confirmStep(parent,o,action,title,detail,button){
 const d=el('details');d.append(el('summary',title),note(detail));
 form(d,button,action,o,add=>add('confirm','Type '+o.ref+' to confirm'),'secondary');parent.append(d);
}
function printTools(o,code){
 const p=panel('Print the materials',code?'Print the setup card before leaving this screen. Keep its one-time code inside the box. A replacement invalidates this card.':'The private code is hidden. Use the card you printed, or issue a replacement below.',code?'highlight':'');
 const preview=el('div'),buttons=el('div',null,'actions');
 function print(kind){try{BTDPrint.print(preview,kind);}catch{say('Printing unavailable. Keep this screen open and check your printer.','error');}}
 if(code||o.visitor_qr){
  BTDPrint.render(preview,{...o,code});p.append(preview);
  if(code)buttons.append(btn('Print setup card','print-card',()=>print('card'),''));
  if(o.visitor_qr)buttons.append(btn('Print visitor QR','print-visitor',()=>print('visitor')));
  if(code)buttons.append(btn('Hide private card','hide',()=>request('list',o)));
  p.append(buttons);
 }
 if(o.expires)p.append(note('Card expires '+new Date(o.expires).toLocaleDateString('en-US')+'. Customer activation stays locked for this exercise.'));
 confirmStep(p,o,'replace','Replace a lost or misprinted card','This cancels the previous code. Keep the existing tag and visitor URL.','Issue replacement');
}
function program(o){
 const p=panel('Program the NFC tag','Match serial '+o.tag+'. Clear the old records from the Write list in NFC Tools. Add one URL / URI record.');
 const url=o.visitor_url;
 if(typeof url!=='string'||!/^https:\/\/beyondthedates\.life\/qa-visit\.html\?device=[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(url)){
  p.append(el('p','Stop. The TEST visitor address could not be confirmed. Refresh the order before writing.','error'));
  return;
 }
 // Only shorten clipboard text for the split URL field. QR codes and read-back always use the complete URL.
 const address=url.slice('https://'.length);
 const full=el('details');
 full.append(el('summary','Need the full link including https://?'),el('p',url,'url'));
 const copyButtons=[];
 let lastResult;
 function copyButton(parent,nfc){
  const value=nfc?address:url;
  const result=el('div');result.setAttribute('role','status');
  const b=btn(nfc?'Copy for NFC Tools':'Copy full visitor URL',nfc?'copy-nfc':'copy',async()=>{
   lastResult?.replaceChildren();lastResult=result;
   if(copyingAddress){
    result.append(el('p','Another copy is still in progress. Wait, then tap again for '+o.ref+'.','error'));
    return;
   }
   copyingAddress=true;
   copyButtons.forEach(button=>button.disabled=true);
   try{
    await navigator.clipboard.writeText(value);
    if(lastResult!==result||!b.isConnected)return;
    const message=nfc?'Copied without https://. Paste into the lower box.':'Full link copied. Use only in a field with no prefix.';
    result.append(el('p',message+' Check '+o.ref+' ends in '+url.slice(-8)+'.','done'));
   }catch{
    if(lastResult!==result||!b.isConnected)return;
    const field=el('input');field.type='text';field.readOnly=true;field.value=value;
    const label=el('label','Copy failed for '+o.ref+'. '+(nfc?'Copy this text without https:// for the lower box.':'Copy this full link including https://.'));
    label.append(field);result.append(label);
    field.focus();field.select();field.setSelectionRange(0,value.length);
   }finally{
    copyingAddress=false;
    copyButtons.forEach(button=>button.disabled=false);
   }
  },nfc?'':'secondary');
  copyButtons.push(b);
  parent.append(b,result);
 }
 p.append(el('p','If NFC Tools shows https:// beside EDIT, leave it there. Paste the address below it, starting with beyondthedates.life/.'));
 copyButton(p,true);
 p.append(note('Before writing, check for one https:// and a link ending in '+url.slice(-8)+'. Keep the private code off the tag and leave this TEST tag unlocked.'));
 copyButton(full,false);
 p.append(full);
}
function verify(o){
 const p=panel('Check the tag and prints','Use Read in NFC Tools. Copy the full URL from the tag, including https://. Scan each printed QR and copy its destination without signing in. Never enter the code on the activation page during this check.');
 form(p,'Verify matches','verify',o,add=>{
  add('tag','Read-back serial number');add('nfc','URL read from the tag','https://…','url');
  add('setup','Setup QR on the card','https://…','url');
  if(o.visitor_qr)add('visitor','Visitor QR on the piece','https://…','url');
  add('code','Private code from the printed card','16 characters, dashes optional','password');
 });
}
function finish(o){
 if(o.state==='shipped'){
  const p=panel('Shipment simulated',o.tracking+' · '+o.destination);
  p.append(el('p','This practice order is closed. No postage was bought and no shipping notice was sent.'));
  return;
 }
 const p=panel(o.state==='verified'?'Pack the order':'Ready to ship',o.ref+' · '+o.piece+' · Tag '+o.tag);
 if(o.state==='verified'){
  form(p,'Mark ready to ship','pack',o,add=>{
   add('piece','Recheck the piece ID');
   check(add,'card','The current setup card matches this piece and is inside the box.');
   check(add,'guide','The setup and installation instructions are enclosed.');
   check(add,'box','The keepsake'+(o.visitor_qr?' and visitor label are':' is')+' protected in the presentation box and outer package.');
   check(add,'destination','The practice package is marked for '+o.destination+'.');
  });
 }else{
  p.append(el('p','Record a simulated handoff to '+o.destination+'. This closes this order for testing. Nothing will be dispatched.'));
  form(p,'Simulate shipment','ship',o,add=>add('confirm','Type '+o.ref+' to finish the exercise'));
 }
 confirmStep(p,o,'reopen','Something changed after verification','Clear approval and repeat the tag, card and packing checks. The visitor link stays the same.','Reset checks');
}
function detail(o,code){
 app.append(line(btn('‹ All orders','back',()=>request('list'),'link'),el('strong',o.ref,'ref')));
 review(o);
 if(o.state==='shipped')finish(o);
 else if(o.eligible){
  if(o.state==='open')assign(o);
  else if(o.state==='paired'){printTools(o,code);program(o);verify(o);}
  else finish(o);
 }
 if(o.events?.length){
  const p=panel('Recent checks'),ul=el('ul',null,'history');
  for(const e of o.events){const item=el('li',actions[e.action]||errors[e.action]||'Order updated');item.append(note(new Date(e.at).toLocaleString('en-US')));ul.append(item);}
  p.append(ul);
 }
}
async function request(action,o=null,p_data={}){
 if(!client||busy)return;
 busy=true;const mark=epoch;
 app.inert=true;say('Checking TEST records…','working');
 if(action!=='list'||app.querySelector('.btp-card'))erase();
 try{
  const {data,error}=await client.rpc('btd_qa_ops',{p_action:action,p_ref:o?.ref??null,p_version:o?.version??null,p_data});
  if(mark!==epoch)return;
  if(error?.code==='42501'||error?.code==='PGRST301'){await BTDAuth.logout();return;}
  if(error||!data)throw Error();
  erase();
  if(!Array.isArray(data.orders)){
   say(errors[data.error]||'Unable to confirm this order. Refresh the queue.','error');
   app.append(btn('Refresh orders','back',()=>request('list')));return;
  }
  const selected=data.orders.find(x=>x.ref===o?.ref);
  if(selected)detail(selected,data.code);else queue(data.orders);
  say(data.error?errors[data.error]||'Order check failed.':messages[action],data.error?'error':'');
  window.scrollTo(0,0);
 }catch{
  if(mark!==epoch)return;
  erase();say('Could not confirm the result. Refresh orders before retrying. If a card was issued and lost, replace it.','error');
  app.append(btn('Refresh orders','back',()=>request('list')));
 }finally{
  if(mark===epoch){busy=false;app.inert=false;}
 }
}
if(window.BTDAuth&&window.BTDPrint&&window.BTDQR){
 BTDAuth.start({host:auth,onClear:clear,onReady(c){
  client=c;last=Date.now();touch();
  account.replaceChildren(btn('Sign out','signout',()=>BTDAuth.logout()));
  request('list');
 }});
}else auth.textContent='Operations did not finish loading. Reload the page to try again.';
})();
