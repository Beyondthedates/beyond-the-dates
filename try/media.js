// The preview owns only object URLs. No uploads, persistence, or remote players.
(() => {
  'use strict';
  const lists = {photo: [], video: [], audio: []};
  const labels = {photo:'Photograph', video:'Video', audio:'Voice recording'};
  const formats = {
    photo: ['image/*,.heic,.heif', /\.(jpe?g|jfif|png|apng|gif|avif|webp|bmp|heic|heif)$/i, 'Try a JPEG or PNG copy.'],
    video: ['video/*,.mp4,.mov,.m4v,.webm', /\.(mp4|mov|m4v|webm|ogv|3gp|3g2|mkv)$/i, 'Try an MP4 video.'],
    audio: ['audio/*,.m4a,.mp3,.wav,.ogg,.aac,.caf,.flac', /\.(mp3|m4a|wav|aac|ogg|opus|weba|caf|flac|amr)$/i, 'Try an M4A, MP3 or WAV recording.']
  };
  const views = new Set();
  let mic = null;
  let serial = 0;
  const make = (tag, cls, text) => {
    const node = document.createElement(tag);
    if(cls) node.className = cls;
    if(text !== undefined) node.textContent = text;
    return node;
  };
  const button = (text, cls, action, label) => {
    const b = make('button', cls, text);
    b.type = 'button';
    if (label) b.setAttribute('aria-label', label);
    b.addEventListener('click', action);
    return b;
  };
  function icon(kind) {
    const paths = {
      photo: 'M4 6h4l2-3h4l2 3h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
      video: 'M4 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm12 5 6-4v12l-6-4',
      audio: 'M9 5a3 3 0 1 1 6 0v6a3 3 0 0 1-6 0ZM5 11a7 7 0 1 0 14 0M12 18v4m-4 0h8'
    };
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns,'svg');
    for(const [key,value] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.5','stroke-linejoin':'round','stroke-linecap':'round','aria-hidden':'true',width:32,height:32})) svg.setAttribute(key,value);
    const path = document.createElementNS(ns,'path');
    path.setAttribute('d',paths[kind]);
    svg.append(path);
    return svg;
  }
  function notify(kind) {
    window.dispatchEvent(new CustomEvent('trymediachange',{detail:{kind,count:lists[kind].length}}));
  }
  function playable(item,kind,n,where,editing) {
    const el = make(kind==='photo'?'img':kind,'tm-medium');
    const alt = labels[kind]+' '+(n+1);
    if(kind==='photo') {
      el.alt = alt;
      el.draggable = false;
      if(editing && n>0) el.loading = 'lazy';
      el.decoding = 'async';
    } else {
      el.controls = true;
      el.playsInline = true;
      el.preload = editing ? 'none' : 'metadata';
      el.setAttribute('aria-label',alt);
      el.addEventListener('play', () => pausePlayers(el));
    }
    el.addEventListener('error', () => {
      if (!where.contains(el) || !where.isConnected || !el.hasAttribute('src')) return;
      const msg = /\.hei[cf]$/i.test(item.name) || /image\/hei[cf]/i.test(item.type)
        ? 'This browser can’t display HEIC. Choose a JPEG or PNG copy.'
        : 'Can’t open this file here. ' + formats[kind][2];
      const error = make('span','tm-problem',msg);
      error.setAttribute('role','status');
      el.replaceWith(error);
      if (kind==='photo' && editing && lists.photo.includes(item)) {
        const holder=where.closest('.tm-editor');
        const notice=holder && holder.querySelector('.tm-note');
        if (!notice) return;
        lists.photo.splice(lists.photo.indexOf(item),1);
        URL.revokeObjectURL(item.url);
        notice.textContent=msg;
        // Drop unreadable photographs instead of leaving a broken cover.
        const view=Array.from(views).find(v=>v.root===holder);
        if(view) view.draw();
        notify('photo');
      }
    }, {once:true});
    where.append(el);
    el.src = item.url;
  }
  function pausePlayers(except) {
    for(const view of views) for(const player of view.root.querySelectorAll('audio,video')) {
      if(player!==except) player.pause();
    }
  }
  function release(root) {
    for (const el of root.querySelectorAll('audio,video')) {
      el.pause();
      el.removeAttribute('src');
      el.load();
    }
    for(const img of root.querySelectorAll('img')) img.removeAttribute('src');
    for(const input of root.querySelectorAll('input[type=file]')) input.value='';
    root.replaceChildren();
  }
  function add(file, kind, name) {
    if(!file || !file.size) return false;
    const mime=(file.type||'').split(';')[0].toLowerCase();
    const category=kind==='photo'?'image':kind;
    const fileName=name||file.name||labels[kind];
    if(!name && (!mime.startsWith(category+'/') && !formats[kind][1].test(fileName) ||
      /svg|html|script|xml/i.test(mime) || /\.(svgz?|html?|xml|js)$/i.test(fileName))) return false;
    try {
      lists[kind].push(Object.freeze({name:fileName,type:file.type,bytes:file.size,url:URL.createObjectURL(file)}));
      return true;
    } catch { return false; }
  }
  function mount(container,kind) {
    const list=lists[kind];
    const root=make('div','tm-editor tm-'+kind);
    const view={root,draw};
    views.add(view);
    const picker=make('div','tm-picker');
    const emblem=make('span','tm-emblem');
    emblem.append(icon(kind));
    const hint=make('p','tm-hint',kind==='photo'?'The first photo becomes the cover. You can change it below.':
      kind==='video'?'Choose one or several videos from your device.':'Choose recordings from Files or record a memory here.');
    const controls=make('div','tm-controls');
    const note=make('p','tm-note');
    note.setAttribute('role','status');
    const count=make('p','tm-count');
    count.setAttribute('aria-live','polite');
    const cards=make('div','tm-list');
    picker.append(emblem,hint,controls);
    root.append(picker,note,count,cards);
    container.append(root);
    const choose={photo:'Choose photos',video:'Choose videos',audio:'Choose recordings'}[kind];
    const main=addPicker(choose,false);
    if(kind!=='audio') addPicker(kind==='photo'?'Take a photo':'Record video',true);
    else if(window.isSecureContext && navigator.mediaDevices?.getUserMedia && window.MediaRecorder) {
      microphone(view,controls,note);
    } else hint.textContent='Choose recordings from Files. To make a new one, use your phone’s voice recorder first.';
    function addPicker(text,camera) {
      const input=make('input','tm-input');
      input.type='file';
      input.multiple=!camera;
      input.hidden=true;
      input.accept=camera?(kind==='photo'?'image/*':'video/*'):formats[kind][0];
      if(camera) input.setAttribute('capture','environment');
      input.setAttribute('aria-label',text);
      const b=button(text,camera?'secondary tm-camera':'gold tm-choose',()=>{
        if(!views.has(view) || mic) return;
        pausePlayers();
        input.click();
      });
      controls.append(input,b);
      input.addEventListener('change',()=>{
        if(!views.has(view) || !root.isConnected) { input.value=''; return; }
        const total=input.files.length;
        let added=0;
        for(const f of input.files) if(add(f,kind)) added++;
        input.value='';
        if(!total) return;
        note.textContent=added<total?'Some files couldn’t be added. '+formats[kind][2]:'';
        if(added){draw();notify(kind);}
      });
      return b;
    }
    function draw() {
      release(cards);
      main.textContent=list.length?'Add more '+choose.slice(7):choose;
      count.textContent=list.length?list.length+' '+labels[kind].toLowerCase()+(list.length===1?'':'s')+' in this preview':'';
      list.forEach((item,i)=>{
        const card=make('div','tm-card');
        const frame=make('div','tm-frame');
        const title=make('span','tm-title',item.name);
        title.dir='auto';
        playable(item,kind,i,frame,true);
        const row=make('div','tm-row');
        if(kind==='photo'){
          if(i===0) row.append(make('span','tm-cover','✓ Cover'));
          else row.append(button('Make cover','tm-action',()=>{
            if(!views.has(view) || !list.includes(item))return;
            list.splice(list.indexOf(item),1);
            list.unshift(item);
            draw();
            note.textContent='Cover updated.';
            main.focus({preventScroll:true});
            notify(kind);
          },'Make cover · Photograph '+(i+1)));
        } else row.append(title);
        row.append(button('Remove','tm-remove',()=>{
          if(!views.has(view)|| !list.includes(item)) return;
          list.splice(list.indexOf(item),1);
          draw();
          URL.revokeObjectURL(item.url);
          note.textContent=labels[kind]+' removed from preview.';
          const focus=cards.children[Math.min(i,list.length-1)]?.querySelector('.tm-remove')||main;
          focus.focus({preventScroll:true});
          notify(kind);
        },'Remove '+labels[kind].toLowerCase()+' '+(i+1)));
        card.append(frame,row);
        cards.append(card);
      });
    }
    draw();
  }
  function releaseMic(session) {
    clearInterval(session.timer);
    if(session.stream) for(const t of session.stream.getTracks()) t.stop();
  }
  function resetMic(session,message) {
    if(mic!==session) return;
    mic=null;
    releaseMic(session);
    session.update('idle',message);
    if(session.rec?.state==='recording') {
      try {session.rec.stop();} catch {}
    }
    session.parts.length=0;
  }
  function stopMic() {
    const s=mic;
    if(!s || s.stopping) return;
    if(!s.rec){resetMic(s,'Microphone request canceled.');return;}
    s.stopping=true;
    s.update('saving','Preparing the recording…');
    try{if(s.rec.state!=='inactive')s.rec.stop();}
    catch{resetMic(s,'The recording stopped. Please try again.');}
    finally{releaseMic(s);}
  }
  function microphone(view,controls,note) {
    const record=button('Record a voice memory','secondary tm-record',async()=>{
      if(mic){stopMic();return;}
      if(!views.has(view))return;
      pausePlayers();
      const s={update,parts:[]};
      mic=s;
      update('waiting','Allow microphone access to begin.');
      try {
        const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
        if(mic!==s || !views.has(view) || document.hidden) {
          stream.getTracks().forEach(t=>t.stop());
          resetMic(s,'Recording canceled.');
          return;
        }
        s.stream=stream;
        const rec=s.rec=new MediaRecorder(stream);
        rec.ondataavailable=e=>{if(mic===s && e.data.size)s.parts.push(e.data);};
        rec.onerror=()=>resetMic(s,'Couldn’t record here. Choose a recording from Files instead.');
        rec.onstop=()=>{
          if(mic!==s)return;
          const type=rec.mimeType||s.parts[0]?.type||'audio/webm';
          const clip=new Blob(s.parts,{type});
          const ok=views.has(view) && add(clip,'audio','Voice memory '+(++serial));
          resetMic(s,ok?'Recording added. Listen below.':'No sound was captured. Try again.');
          if(ok){view.draw();notify('audio');}
        };
        rec.start(1000);
        const started=Date.now();
        const tick=()=>{
          if(mic===s && !s.stopping && rec.state==='recording')window.dispatchEvent(new Event('tryrecording'));
          const sec=Math.floor((Date.now()-started)/1000);
          time.textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
        };
        update('live','Recording. Tap Stop when you’re done.');
        tick();
        s.timer=setInterval(tick,500);
      } catch {resetMic(s,'The microphone isn’t available. Check permission or choose a recording from Files.');}
    });
    const time=make('span','tm-time');
    time.hidden=true;
    controls.append(record,time);
    function update(mode,message){
      record.textContent={idle:'Record a voice memory',waiting:'Cancel request',live:'Stop recording',saving:'Preparing…'}[mode];
      record.classList.toggle('tm-live',mode==='live');
      record.disabled=mode==='saving';
      controls.querySelector('.tm-choose').disabled=mode!=='idle';
      time.hidden=mode!=='live';
      note.textContent=message;
    }
  }
  function preview(container,kind) {
    const list=lists[kind];
    if(!list.length)return;
    const root=make('div','tm-gallery tm-'+kind);
    const frame=make('div','tm-stage');
    root.setAttribute('role','group');
    root.setAttribute('aria-label',labels[kind]+' gallery');
    const view={root};
    views.add(view);
    let index=0;
    const arrows=make('div','tm-arrows');
    const counter=make('span','tm-counter');
    counter.setAttribute('aria-live','polite');
    const prev=button('‹ Previous','tm-prev',()=>show(index-1),'Previous '+labels[kind].toLowerCase());
    const next=button('Next ›','tm-next',()=>show(index+1),'Next '+labels[kind].toLowerCase());
    arrows.append(prev,counter,next);
    root.append(frame);
    if(list.length>1) root.append(arrows);
    container.append(root);
    function show(n) {
      if(!views.has(view) || !list.length) return;
      release(frame);
      index=(n+list.length)%list.length;
      counter.textContent=(index+1)+' of '+list.length;
      if(kind==='audio'){
        const label=make('div','tm-voice-label','Voice memory '+(index+1));
        label.prepend(icon(kind));
        frame.append(label);
      }
      playable(list[index],kind,index,frame,false);
    }
    if(list.length>1) {
      root.addEventListener('keydown',e=>{
        if(e.target.closest('audio,video'))return;
        if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
          e.preventDefault();
          show(index+(e.key==='ArrowLeft'?-1:1));
        }
      });
      let start;
      root.addEventListener('touchstart',e=>{
        const t=e.touches[0];
        start=null;
        if(e.touches.length!==1 || e.target.closest('audio,button') ||
          (e.target.closest('video') && t.clientY>e.target.getBoundingClientRect().bottom-58))return;
        start={x:t.clientX,y:t.clientY};
      },{passive:true});
      root.addEventListener('touchcancel',()=>{start=null;},{passive:true});
      root.addEventListener('touchend',e=>{
        if(!start)return;
        const t=e.changedTouches[0],dx=t.clientX-start.x,dy=t.clientY-start.y;
        start=null;
        if(Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy)*1.55) show(index+(dx<0?1:-1));
      },{passive:true});
    }
    show(0);
  }
  function cleanupView(){
    if(mic) resetMic(mic,'');
    for(const v of views){release(v.root);v.root.remove();}
    views.clear();
  }
  function clear(){
    cleanupView();
    for(const list of Object.values(lists)) {
      for(const file of list) URL.revokeObjectURL(file.url);
      list.length=0;
    }
    serial=0;
  }
  window.TryMedia=Object.freeze({
    mount,preview,items:kind=>lists[kind].slice(),cleanupView,clear,
    pause:()=>{pausePlayers();stopMic();},
    isRecording:()=>!!mic
  });
})();
