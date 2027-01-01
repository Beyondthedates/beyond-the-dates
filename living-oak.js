(()=>{'use strict';
function planOak(people,links){
  // Entries from older public snapshots lack IDs. Keep them in their own
  // generation, but never guess which person a connection refers to.
  const id=v=>typeof v==='string'&&/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(v)&&!/^0{8}-(?:0{4}-){3}0{12}$/.test(v)?v.toLowerCase():null;
  const ids=new Map();
  const levels=people.map((person,i)=>{
    const key=id(person?.id);
    if(key)ids.set(key,ids.has(key)||typeof person.name!=='string'||!person.name.trim()?null:i);
    const rel=String(person?.relationship||'').toLowerCase().replace(/[\s_\u2010-\u2015-]+/g,'');
    if(/^(brothers?|sisters?|siblings?|wife|husband|spouse|partner)$/.test(rel))return 0;
    const m=rel.match(/^((?:great){0,2}grand)?(mothers?|fathers?|parents?|mom|dad|child|children|sons?|daughters?)$/);
    if(!m)return null;
    const depth=['','grand','greatgrand','greatgreatgrand'].indexOf(m[1]||'')+1;
    return /^(child|son|daughter)/.test(m[2])?depth:-depth;
  });
  const parents=people.map(()=>[]),children=people.map(()=>[]),pairs=[];
  const labels=new Map([
    ['parent','Parent of'],['child','Child of'],['spouse','Spouse of'],['partner','Partner of'],
    ['sibling','Sibling of'],['grandparent','Grandparent of'],['grandchild','Grandchild of'],
    ['great-grandparent','Great-grandparent of'],['great-grandchild','Great-grandchild of'],
    ['great-great-grandparent','Great-great-grandparent of'],['great-great-grandchild','Great-great-grandchild of'],
    ['other','Related to']
  ]);
  const seen=new Set(),blocked=new Set(),edges=[];
  for(const link of Array.isArray(links)?links:[]){
    if(!link||(link.share_link!==undefined&&link.share_link!==true))continue;
    const from=ids.get(id(link.member_id)),to=ids.get(id(link.related_id));
    const relationship=link.relationship,label=labels.get(relationship);
    if(from==null||to==null||from===to||!label)continue;
    // Both directions may be explicitly recorded. Preserve the first
    // published wording while deduplicating the underlying connection.
    const reverse=relationship.endsWith('child'),kind=relationship.replace(/child$/,'parent');
    const a=reverse?to:from,b=reverse?from:to,unordered=Math.min(a,b)+'/'+Math.max(a,b);
    const key=kind+':'+(kind.endsWith('parent')?a+'/'+b:unordered);
    if(seen.has(key))continue;
    seen.add(key);
    pairs.push({from,to,relationship,label,note:typeof link.note==='string'?link.note.trim():''});
    if(kind==='parent')edges.push([a,b,unordered]);
    else if(kind!=='other')blocked.add(unordered);
  }
  // Treat incompatible links as text only. All diagram edges must advance
  // exactly one generation and both endpoints must have a safe placement.
  const adjacent=people.map(()=>[]);
  for(const [a,b,key] of edges){
    if(blocked.has(key)||seen.has('parent:'+b+'/'+a))continue;
    adjacent[a].push([b,1]);adjacent[b].push([a,-1]);
  }
  // Non-adjacent kinship can contradict a tentative generation. Use it
  // only to check consistency, never as a substitute for a missing parent.
  const constraints=adjacent.map(row=>row.slice());
  for(const {from,to,relationship} of pairs){
    const depth=['sibling','parent','grandparent','great-grandparent','great-great-grandparent'].indexOf(relationship.replace(/child$/,'parent'));
    if(depth<0||depth===1)continue;
    const step=relationship.endsWith('child')?-depth:depth;
    constraints[from].push([to,step]);constraints[to].push([from,-step]);
  }
  const offsets=people.map(()=>null);
  for(let start=0;start<people.length;start++){
    if(offsets[start]!==null||!constraints[start].length)continue;
    const component=[start],anchors=[];
    let origin=null,conflict=false;
    offsets[start]=0;
    for(const i of component){
      if(levels[i]!==null){
        const expected=levels[i]-offsets[i];
        if(origin!==null&&origin!==expected)conflict=true;
        origin=expected;anchors.push(i);
      }
      for(const [j,step] of constraints[i]){
        const proposed=offsets[i]+step;
        if(offsets[j]===null){offsets[j]=proposed;component.push(j)}
        else if(offsets[j]!==proposed)conflict=true;
      }
    }
    if(conflict)continue;
    // Only infer away from the subject. A grandchild's other parent is
    // not necessarily the subject's child. Do not invent a missing tier.
    for(const i of anchors){
      for(const [j,step] of adjacent[i]){
        if(levels[j]!==null||levels[i]*step<=0||Math.abs(levels[i])>=4)continue;
        levels[j]=levels[i]+step;anchors.push(j);
      }
    }
  }
  for(let i=0;i<adjacent.length;i++){
    if(levels[i]===null)continue;
    for(const [j,step] of adjacent[i]){
      if(step===1&&levels[j]===levels[i]+1){children[i].push(j);parents[j].push(i)}
    }
  }
  return {levels,parents,children,pairs};
}

const make=(parent,tag,cls,text)=>{
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(text!=null)node.textContent=text;
  if(parent)parent.append(node);
  return node;
};
const control=(parent,cls,label,fn)=>{
  const btn=make(parent,'button',cls,label);
  btn.type='button';btn.addEventListener('click',fn);return btn;
};
const div=(parent,cls,text)=>make(parent,'div',cls,text);
const svgNS='http://www.w3.org/2000/svg';
const ageLine=p=>[p.birth_date,p.death_date].map(d=>String(d||'').match(/^\d{4}/)?.[0]).filter(Boolean).join(' – ');
const listTitles={[-4]:'Great-great-grandparents',[-3]:'Great-grandparents',[-2]:'Grandparents',[-1]:'Parents',0:'Family',1:'Children',2:'Grandchildren',3:'Great-grandchildren',4:'Great-great-grandchildren'};
function mount({panel,subject,people,links,portrait,cards=[],privateDraft=false}){
  if(!panel||!people?.length||!subject?.name||!window.ResizeObserver)return null;
  const existing=[...panel.children], root=div(null,'btd-oak'),body=div(root,'oak-body');
  const {levels,parents,children,pairs}=planOak(people,links);
  const all=people.map((_,i)=>i),at=n=>all.filter(i=>levels[i]===n);
  const name=i=>String((i===-1?subject:people[i]).name||'Family').trim();
  const role=i=>i===-1?ageLine(subject):String(people[i].relationship||'').trim();
  const short=i=>{
    const words=name(i).split(/\s+/);
    if(i===-1)return name(i);
    if(words.length>2&&words[0].length+words[1].length<=10&&!/^[A-Za-z]\.?$/.test(words[1]))return words.slice(0,2).join(' ');
    return words[0];
  };
  // Keep one visible medallion per person. Multi-parent links are enumerated on tap.
  const down=i=>children[i].filter(j=>parents[j][0]===i);
  const up=i=>parents[i].filter(j=>children[j][0]===i);
  const direction=i=>levels[i]<0?up(i):levels[i]>0?down(i):[];
  const roots=i=>levels[i]===1||levels[i]===-1||levels[i]===0||levels[i]===null||
    (levels[i]>1?!parents[i].length:!children[i].length);
  const header=div(body,'oak-header');
  div(header,'oak-mark','BEYOND THE DATES');
  const title=div(header,'oak-title','Family Tree');
  title.setAttribute('role','heading');title.setAttribute('aria-level','2');
  const actions=div(header,'oak-actions');
  const treeButton=control(actions,'oak-tree-toggle','Living Oak',()=>toggle(false));
  const listButton=control(actions,'oak-list-toggle','Family List',()=>toggle(true));
  div(header,'oak-hint','Tap a name to see more.');
  const scene=div(body,'oak-scene');
  for(const layer of ['crown','bark','roots'])div(scene,'oak-'+layer);
  const edges=document.createElementNS(svgNS,'svg');
  edges.setAttribute('class','oak-edges');edges.setAttribute('aria-hidden','true');scene.append(edges);
  const upper=div(scene,'oak-upper'),lower=div(scene,'oak-lower');
  const foot=div(body,'oak-foot'),status=div(foot,'oak-status');
  const collapse=control(foot,'oak-return','Collapse branches',()=>{
    const hide=bands.some(b=>!b.grid.hidden);
    close();for(const band of bands)expand(band,!hide);queue();
    if(hide)treeButton.scrollIntoView({block:'nearest'});
  });
  let members=new Map(),bands=[],connections=[],popup,selected,focused=null,frame,observer;
  const originalHidden=existing.map(el=>el.hidden);
  function toggle(list){
    close();treeButton.setAttribute('aria-pressed',String(!list));listButton.setAttribute('aria-pressed',String(list));
    scene.hidden=foot.hidden=list;
    existing.forEach((el,i)=>{el.hidden=!list||el.tagName==='H2'||originalHidden[i]});
    panel.classList.toggle('oak-browse-list',list);
    if(!list){if(focused!==null){focused=null;render()}queue()}
  }
  function close(restore=false){
    if(!popup)return;
    const ref=members.get(selected)?.button;
    ref?.classList.remove('oak-person-active');ref?.setAttribute('aria-expanded','false');
    popup.remove();popup=null;selected=null;if(restore)ref?.focus({preventScroll:true});
  }
  function positionPopup(){
    if(!popup)return;
    const target=members.get(selected).slot.getBoundingClientRect(),base=scene.getBoundingClientRect();
    const h=popup.offsetHeight,below=target.bottom-base.top+6,above=target.top-base.top-h-6;
    popup.style.top=Math.max(0,below+h>base.height&&above>=0?above:Math.min(below,base.height-h))+'px';
  }
  function detail(i){
    if(popup&&selected===i){close(true);return}
    close();selected=i;
    const current=members.get(i).button;
    current.classList.add('oak-person-active');current.setAttribute('aria-expanded','true');
    popup=div(scene,'oak-details');popup.setAttribute('role','group');popup.setAttribute('aria-label',name(i));
    const row=div(popup,'oak-detail'),copy=div(row,'');
    div(copy,'oak-full',name(i));if(role(i))div(copy,'oak-role',role(i));
    const quit=control(row,'oak-details-close','Close',()=>close(true));
    if(i!==-1){
      const extra=[...(cards[i]?.querySelectorAll('p')||[])].map(p=>p.textContent.trim()).filter(s=>s&&s!==role(i));
      for(const line of extra)div(popup,'oak-chain',line);
      for(const pair of pairs)if(pair.from===i||pair.to===i){
        const text=name(pair.from)+' · '+pair.label.toLowerCase()+' · '+name(pair.to);
        div(popup,'oak-chain',text+(pair.note?' — '+pair.note:''));
      }
      let top=i;
      if(levels[top]>0)while(levels[top]>1&&parents[top].length)top=parents[top][0];
      if(levels[top]<0)while(levels[top]<-1&&children[top].length)top=children[top][0];
      if(focused===null&&levels[top]&&direction(top).length){
        control(popup,'oak-focus','View '+short(top)+'’s branch',()=>focusBranch(top));
      }
    }
    positionPopup();quit.focus({preventScroll:true});popup.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function focusBranch(i){
    focused=i;close();render();queue();
    const btn=header.querySelector('.oak-reset')||treeButton;
    btn.focus({preventScroll:true});btn.scrollIntoView({block:'nearest'});
  }
  function addVisit(i){
    const holder=members.get(i)?.slot,link=cards[i]?.querySelector('a.btd-family-visit');
    if(!holder||!link||holder.querySelector('.oak-visit'))return;
    const tap=make(holder,'a','oak-visit',link.textContent);
    tap.href=link.href;tap.referrerPolicy='no-referrer';
    tap.setAttribute('aria-label',link.getAttribute('aria-label')||link.textContent);
    tap.addEventListener('click',e=>{
      if(e.defaultPrevented||e.button>0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();link.click();
    });
  }
  function member(parent,i,kind,showRole=true){
    const slot=div(parent,'oak-slot');
    const button=control(slot,'oak-member oak-'+kind,null,()=>detail(i));
    members.set(i,{button,slot});
    button.setAttribute('aria-label',[name(i),role(i)].filter(Boolean).join(', '));button.setAttribute('aria-expanded','false');
    const disc=make(button,'span','oak-disc');
    const initial=name(i).split(/\s+/).map(s=>Array.from(s)[0]||'');
    disc.textContent=(initial[0]+(i===-1&&initial.length>1?initial[initial.length-1]:'')).toUpperCase();
    const image=i===-1?portrait:cards[i]?.querySelector('img.btd-family-portrait');
    if(image){
      const clone=image.cloneNode(true),img=clone.tagName==='IMG'?clone:clone.querySelector('img');
      if(img){
        clone.removeAttribute('id');img.alt='';img.addEventListener('error',()=>clone.remove());
        clone.classList.add('oak-photo');disc.appendChild(clone);
        if(img.complete&&!img.naturalWidth)clone.remove();
      }
    }
    const tag=make(button,'span','oak-tag');
    make(tag,'span','oak-label',short(i));
    if(showRole&&role(i))make(tag,'span','oak-kind',role(i));
    addVisit(i);
    return slot;
  }
  const peerIds=at(0),nearPeers=peerIds.slice(0,4);
  function branch(host,i,sub=false){
    const node=div(host,'oak-branch'),lev=levels[i],rev=lev<0;
    const relatives=direction(i).sort((a,b)=>Number(!!direction(a).length)-Number(!!direction(b).length));
    if(rev)node.classList.add('oak-up');
    node.dataset.tier=String(lev);
    member(node,i,lev===-1?'parent':lev===1?'daughter':lev===2?'grandchild':lev>2?'greatgrand':'peer',lev==null||lev<=0||sub||relatives.length>0);
    if(relatives.length){
      const group=div(node,'oak-twigs');
      group.classList.toggle('oak-fan',focused!==null&&!sub);
      group.style.setProperty('--cols',Math.min(4,relatives.length));
      for(const j of relatives){
        branch(group,j,true);
        connections.push({i,j,rev,side:relatives.length>1&&!group.classList.contains('oak-fan')});
      }
    }
  }
  function expand(band,open){
    band.grid.hidden=!open;band.btn.setAttribute('aria-expanded',String(open));
    band.btn.textContent=band.label;
    collapse.textContent=bands.some(b=>!b.grid.hidden)?'Collapse branches':'Expand branches';
  }
  function group(host,ids,lev,plain=false){
    if(!ids.length)return;
    let label=listTitles[lev]||'Other family';
    if(lev===1&&ids.every(i=>/^daughter$/i.test(role(i))))label='Daughters';
    if(lev===1&&ids.every(i=>/^son$/i.test(role(i))))label='Sons';
    if(ids.length<at(lev).length&&lev>1&&focused===null)label='Other '+label.toLowerCase();
    const wrap=div(host,'oak-band');
    let band;
    if(!plain){
      const line=div(wrap,'oak-rule');
      const btn=control(line,'oak-expander',null,()=>{close();expand(band,grid.hidden);queue()});
      band={btn,label:label+' · '+ids.length,lev};bands.push(band);
    }
    const grid=div(wrap,'oak-grid');
    if(!plain){band.grid=grid;expand(band,true)}
    grid.style.setProperty('--cols',Math.min(ids.length,plain?3:4));
    if(plain)grid.classList.add('oak-parents');
    if(lev===1)grid.classList.add('oak-first');
    if(label==='Daughters')grid.classList.add('oak-daughters');
    for(const i of ids)branch(grid,i);
    if(lev===1&&ids.length<=4){
      const second=ids.flatMap(down);
      const third=second.flatMap(down);
      // A shared tier heading only fits when it describes every lane in that tier.
      if(second.length&&second.length===at(2).length&&focused===null){
        div(grid,'oak-tier oak-second','Grandchildren');
        if(third.length&&third.length===at(3).length&&
           ids.every(i=>down(i).filter(j=>down(j).length).length<=1)&&second.every(i=>down(i).length<=1)){
          div(grid,'oak-tier oak-third','Great-grandchildren');
        }
      }
    }
  }
  function render(){
    members.clear();bands=[];connections=[];upper.replaceChildren();lower.replaceChildren();
    header.querySelector('.oak-reset')?.remove();
    if(focused!==null)control(header,'oak-reset','Show full tree',()=>focusBranch(null));
    if(focused===null)for(const lev of [-4,-3,-2])group(upper,at(lev).filter(roots),lev);
    if(focused!==null&&levels[focused]<-1)group(upper,[focused],levels[focused]);
    const parentsHere=focused===null?at(-1):levels[focused]===-1?[focused]:[];
    group(upper,parentsHere,-1,parentsHere.length<=3);
    const center=div(upper,'oak-center');
    const left=div(center,'oak-side'),middle=div(center,'oak-middle'),right=div(center,'oak-side');
    member(middle,-1,'subject');
    if(focused===null){
      nearPeers.forEach((i,k)=>member(k<Math.ceil(nearPeers.length/2)?left:right,i,'peer'));
      group(lower,peerIds.slice(4),0);
      for(const lev of [1,2,3,4,null])group(lower,at(lev).filter(roots),lev);
    }else if(levels[focused]>0)group(lower,[focused],levels[focused]);
    status.textContent=focused!==null?short(focused)+'’s branch':name(-1).split(/\s+/)[0]+' and '+people.length+(people.length===1?' relative':' relatives');
    collapse.hidden=!bands.length;
    treeButton.textContent='Living Oak';
  }
  function draw(){
    frame=0;
    if(!root.isConnected||scene.hidden||!body.clientWidth)return;
    const w=body.clientWidth;
    body.classList.toggle('compact',w<=428);
    body.classList.toggle('tight',w<348);
    // The last grandchild with children sits at the end of each lane. Where
    // possible, line up the next generation beneath a common heading.
    for(const marker of scene.querySelectorAll('.oak-tier')){
      const grid=marker.parentElement;
      if(!grid.offsetWidth)continue;
      const tier=marker.classList.contains('oak-second')?2:3;
      const groups=[...grid.querySelectorAll('.oak-branch[data-tier="'+(tier-1)+'"] > .oak-twigs')];
      const base=grid.getBoundingClientRect().top;
      const bottoms=groups.map(g=>g.previousElementSibling.getBoundingClientRect().bottom-base);
      const last=Math.max(...bottoms);
      marker.style.top=(last+11)+'px';
      groups.forEach((g,k)=>{
        g.style.marginTop=(last-bottoms[k]+52)+'px';
        g.classList.add('oak-headed');
      });
    }
    const box=scene.getBoundingClientRect(),mid=w/2,frag=document.createDocumentFragment();
    const bounds=el=>{
      const rect=el.getBoundingClientRect();
      return {x:rect.left-box.left+rect.width/2,y:rect.top-box.top+rect.height/2,t:rect.top-box.top,b:rect.bottom-box.top,
        l:rect.left-box.left,r:rect.right-box.left};
    };
    const coords=new Map();
    for(const [i,{slot,button}] of members)if(button.offsetWidth)coords.set(i,{disc:bounds(button.querySelector('.oak-disc')),slot:bounds(slot)});
    const center=coords.get(-1);
    if(!center)return;
    const start=bounds(lower).t;
    scene.style.setProperty('--canopy',Math.min(start+24,box.height-parseFloat(getComputedStyle(scene).getPropertyValue('--roots')))+'px');
    function line(d,sw=2){
      for(const [color,width] of [['#351b07',sw+2],['#eab65b',sw],['#ffedb2',sw*.43]]){
        const path=document.createElementNS(svgNS,'path');
        path.setAttribute('d',d);path.setAttribute('stroke',color);
        path.setAttribute('stroke-width',width);frag.append(path);
      }
    }
    const arc=(x,y,a,b,sw)=>line('M'+x+' '+y+' C'+x+' '+(y+(b-y)*.5)+' '+a+' '+(y+(b-y)*.4)+' '+a+' '+b,sw);
    for(const [i,c] of coords){
      if(levels[i]===-1)arc(c.slot.x,c.slot.b-3,mid,center.disc.y,2.6);
      if(nearPeers.includes(i)){
        const x=c.disc.x,y=c.disc.y,d=center.disc;
        line('M'+mid+' '+d.y+' C'+(mid*.45+x*.55)+' '+d.y+' '+(mid*.38+x*.62)+' '+y+' '+x+' '+y);
      }
    }
    for(const band of bands){
      if(band.grid.hidden||band.lev!==1||band.grid.querySelectorAll(':scope > .oak-branch').length>4)continue;
      const head=bounds(band.btn);
      if(peerIds.length<=4)arc(mid,center.slot.b+2,head.x,head.t+6);
      for(const [i,c] of coords)if(levels[i]===1)arc(head.x,head.b-5,c.disc.x,c.disc.y,2.3);
    }
    for(const {i,j,rev,side} of connections){
      const a=coords.get(i),b=coords.get(j);if(!a||!b)continue;
      const from=rev?a.disc.t:a.slot.b-3,to=rev?b.slot.b:b.disc.y;
      if(!side){arc(a.disc.x,from,b.disc.x,to);continue}
      const sign=(a.disc.x>mid?1:-1)*(Math.abs(levels[i])%2?1:-1),edge=(sign>0?a.slot.r-3:a.slot.l+3),k=rev?-1:1;
      const end=rev?b.slot.x:b.disc.x;
      line('M'+a.disc.x+' '+from+' C'+a.disc.x+' '+(from+k*14)+' '+edge+' '+(from+k*10)+' '+edge+' '+(from+k*26)+
        ' V'+(to-k*10)+' Q'+edge+' '+to+' '+(edge-sign*10)+' '+to+' H'+end,1.8);
    }
    edges.replaceChildren(frag);positionPopup();
  }
  function queue(){if(!frame)frame=requestAnimationFrame(draw)}
  try{
    render();
    if(members.size!==people.length+1)throw Error('Incomplete tree');
    panel.prepend(root);
    if(!getComputedStyle(body).getPropertyValue('--oak-metal')){root.remove();return null}
    panel.classList.add('oak-mounted');toggle(false);
    observer=new ResizeObserver(queue);observer.observe(body);
    root.addEventListener('keydown',event=>{if(event.key==='Escape'&&popup){event.preventDefault();event.stopPropagation();close(true)}});
    root.addEventListener('click',event=>{if(popup&&!event.target.closest('.oak-details,.oak-member'))close()});
    draw();
    return {refreshLinks(){for(const i of members.keys())addVisit(i);queue()}};
  }catch{
    observer?.disconnect();if(frame)cancelAnimationFrame(frame);
    root.remove();panel.classList.remove('oak-mounted','oak-browse-list');
    existing.forEach((el,i)=>{el.hidden=originalHidden[i]});return null;
  }
}
window.BTDLivingOak=Object.freeze({mount});
})();
