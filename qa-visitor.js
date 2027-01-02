(() => {
  'use strict';
  // Install before the navigation and Help guards. The keepsake page has neither.
  document.addEventListener('play',e=>{
    const current=e.target;
    if(current.paused||!['AUDIO','VIDEO'].includes(current.tagName))return;
    document.querySelectorAll('audio,video').forEach(media=>{if(media!==current&&!media.paused)media.pause()});
  },true);
  const menu=document.querySelector('.nav-toggle');
  if(!menu) return;
  const nav=document.getElementById('site-nav');
  const ownerLink=document.createElement('a');ownerLink.href='./qa-activate.html';ownerLink.textContent='Memorial Owner Sign In';nav.append(ownerLink);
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
})();

/* Opt-in pilot memorial visitor: only an approved snapshot is returned. */
(() => {
  'use strict';
  const device = new URLSearchParams(location.search).get('device');
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!device || !uuid.test(device)) return;
  const main = document.querySelector('main');
  if (!main) return;
  // A one-hop hint for this history entry. Never accept a URL or name from the hint.
  const treeHash='#btd-family-tree';
  const returningToTree=location.hash===treeHash;
  const fromPrefix='#family-from=';
  let familyFrom='';
  if(location.hash?.startsWith(fromPrefix)){
    const hint=location.hash.slice(fromPrefix.length);
    if(uuid.test(hint))familyFrom=hint.toLowerCase();
    try{history.replaceState({btdSource:familyFrom},'',location.pathname+location.search);}catch{}
  }else if(typeof history!=='undefined'&&typeof history.state?.btdSource==='string'){
    familyFrom=history.state.btdSource;
  }
  const robots = document.createElement('meta');
  robots.name = 'robots'; robots.content = 'noindex,nofollow'; document.head.append(robots);
  const TRIBUTE_KEY='sb_publishable_6IhwbOS6dgVi_TWIsfXmQw_08vU-vc_';
  const endpoint = 'https://cdsheejmzxkegauaolib.supabase.co/functions/v1/pilot-memorial-visitor?device=' + encodeURIComponent(device);
  const make = (tag, text, parent) => {const e = document.createElement(tag); if (text != null) e.textContent = text; if(parent) parent.append(e); return e;};
  const formatDate = date => date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}) : '';
  const style = document.createElement('style');
  style.textContent = ".btd-cover{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:clamp(28px,6vw,54px) 18px;margin:0 auto;max-width:960px;min-height:380px;text-align:center;border:4px double #d4ad62;border-radius:13px;box-shadow:0 0 0 1px #72562d,0 18px 48px #0005;background:linear-gradient(0deg,#100d0be6 0%,#100d0b66 55%,#100d0b55 100%),url(./memorial-landscape.jpg) center 47%/cover no-repeat;overflow:hidden}.btd-cover:before{content:\"\";position:absolute;inset:8px;border:1px solid #e2b96b88;border-radius:7px;pointer-events:none}.btd-cover.navy-red{background:radial-gradient(ellipse at 92% 8%,#92253866,transparent 58%),linear-gradient(125deg,#0e1b33 0%,#1c3450 50%,#371a29);border-color:#b9a477;border-bottom:5px solid #a02a40}.btd-cover-copy{min-width:0;color:#fff4dc;text-shadow:0 2px 10px #000}.btd-cover-copy p{color:#fff4dc;margin:.6rem 0}.btd-cover-copy h1{color:#fff0cd;margin:.4rem 0;font-size:clamp(2.1rem,6vw,4.1rem);line-height:1.1;overflow-wrap:anywhere}.btd-cover-copy .btd-kicker{font-size:.81rem;letter-spacing:.19em;text-transform:uppercase;color:#f7dfab}.btd-portrait{position:relative;flex:0 0 auto;width:clamp(152px,26vw,204px);aspect-ratio:1;overflow:hidden;border-radius:50%;border:4px double #e7c67e;box-shadow:0 6px 25px #0009;background:#1a1916}.btd-portrait img{width:100%;height:100%;object-fit:cover;object-position:center;display:block}.btd-portrait.right img{position:absolute;max-width:none;width:270%;height:auto;left:-117%;top:-17%;object-fit:initial}.btd-cover.no-photo{text-align:center}.btd-memory-nav{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin:20px auto 0;max-width:960px}.btd-memory-nav a{display:inline-flex;align-items:center;justify-content:center;min-height:48px;flex:1 1 135px;text-decoration:none;color:#f2d69e;background:linear-gradient(#27221b,#12100d);border:1px solid #c5a66c;border-radius:8px;font:600 14px/1.3 Arial;padding:10px}.btd-memory-nav a:hover{background:#3c301e}.btd-memorial-content{max-width:850px;text-align:left;margin:26px auto 0}.btd-memorial-content .btd-memorial-panel{scroll-margin-top:16px;border:1px solid #b5985f;border-radius:12px;background:linear-gradient(135deg,#201c16,#11100e);padding:clamp(18px,4vw,32px);margin:22px 0}.btd-memorial-content h2{margin:0 0 22px;text-align:center;color:#f1ce86}.btd-memorial-content h2:after{content:\"\";display:block;width:min(180px,70%);height:1px;margin:13px auto;background:linear-gradient(90deg,transparent,#d4ad62,transparent)}.btd-memorial-content .btd-gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:14px}@media(max-width:600px){.btd-cover{min-height:355px;gap:12px;padding:30px 14px;background-position:33% center}.btd-portrait{width:166px}.btd-cover-copy h1{font-size:2.2rem}.btd-memory-nav a{flex:1 1 92px;font-size:13px;padding:8px}.btd-memorial-content .btd-gallery{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}}";
  style.textContent += ".btd-action{font:600 15px/1.3 Arial;display:inline-block;padding:12px 18px;min-height:46px;border:1px solid #c5a66c;border-radius:8px;background:#e0bd78;color:#17130d;cursor:pointer;text-align:center}.btd-action:disabled{opacity:.6;cursor:wait}.btd-tribute-form{display:grid;gap:12px}.btd-tribute-form label{display:grid;gap:6px;color:#f3e3c3}.btd-tribute-form input,.btd-tribute-form textarea{font:16px/1.4 Arial;width:100%;box-sizing:border-box;border:1px solid #b5985f;border-radius:7px;background:#17140f;color:#fff7e8;padding:11px}.btd-tribute-entry{border-bottom:1px solid #b5985f66;padding:14px 0}.btd-owner-link{display:block;margin:18px auto;text-align:center;color:#e0bd78!important;text-decoration:underline}.btd-life-extra[hidden]{display:none!important}";
  style.textContent += '.btd-memory-nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:9px}\n.btd-memory-nav a{flex-direction:column;gap:7px;min-height:72px;text-align:center;border:1px solid #c5a66c;background:linear-gradient(#242017,#100e0c);padding:10px 7px}\n.btd-memory-nav .btd-tab-icon{font-size:24px;line-height:1;color:#e5c585}\n.btd-memorial-content .btd-memorial-panel{box-shadow:inset 0 0 0 2px #100e0a,inset 0 0 0 3px #70552e;background:linear-gradient(135deg,#1c1913,#0e0d0b)}\n.btd-cover .btd-cover-copy h1{font-family:Georgia,serif}\n.btd-hero-actions{display:flex;justify-content:center;gap:9px;flex-wrap:wrap;margin:17px 0 0}\n.btd-hero-actions .btd-action{background:linear-gradient(#88652d,#3e290c 55%,#79501c);color:#fff0cc;border:1px solid #edc77c;text-shadow:0 1px 2px #000;text-decoration:none;font-size:14px;min-height:44px}\n.btd-gallery-view{background:#11100e;color:#f8f2e7;border:1px solid #d7b77b;border-radius:12px;width:min(93vw,760px);max-height:90dvh;overflow:auto;padding:15px;text-align:center}\n.btd-gallery-view::backdrop{background:#000d}\n.btd-gallery-view img{max-width:100%;max-height:65dvh;object-fit:contain;margin:10px auto;display:block}\n.btd-gallery-controls{display:flex;justify-content:center;gap:8px;flex-wrap:wrap}\n.btd-gallery-controls button{min-height:44px}\n.btd-real-candle{position:relative;height:158px;width:100px;margin:12px auto}\n.btd-real-candle .wax{position:absolute;bottom:0;left:24px;width:52px;height:100px;border-radius:9px;background:linear-gradient(90deg,#9b8053,#f7e4b7,#c5a66b);box-shadow:0 8px 16px #0007}\n.btd-real-candle .flame{position:absolute;bottom:100px;left:48px;width:4px;height:13px;background:#413322}\n.btd-real-candle.lit .flame{width:25px;height:43px;left:38px;border-radius:65% 35% 60% 40%;background:radial-gradient(ellipse at bottom,#fff9c7,#ffc04a 55%,#e77c24);box-shadow:0 0 35px 14px #ffb74477;animation:btd-flicker 1.5s infinite alternate}\n@keyframes btd-flicker{to{transform:scale(.9,1.08) rotate(4deg)}}@media(prefers-reduced-motion:reduce){.btd-real-candle.lit .flame{animation:none}}\n.btd-family-group{margin:18px 0;text-align:center}\n.btd-family-group h3{color:#f1ce86;font-size:17px}\n.btd-family-group .btd-family-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:8px}\n.btd-family-person{border:1px solid #9b8050;border-radius:8px;padding:14px 8px;background:linear-gradient(#292219,#1b1813);overflow-wrap:anywhere;text-align:center}\n.btd-family-person p{font-size:14px;margin:5px 0 0;color:#e3d5bc}\n.btd-family-person strong{color:#f1ce86}\n@media(max-width:520px){.btd-memory-nav{grid-template-columns:repeat(2,minmax(0,1fr))}.btd-memory-nav a{min-height:64px;flex-direction:row;font-size:13px;gap:7px;padding:8px 5px}.btd-memory-nav .btd-tab-icon{font-size:21px}.btd-memorial-content .btd-gallery{gap:8px}.btd-hero-actions .btd-action{flex:1 1 128px;font-size:13px}}\n';
  style.textContent += '\n.btd-memory-nav{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:22px 0}.btd-memory-nav a{display:flex;flex-direction:row;align-items:center;justify-content:center;gap:10px;min-height:78px;padding:12px 9px;color:#f2d69e;font-weight:700;font-size:clamp(13px,2.9vw,19px);line-height:1.25;background:linear-gradient(#242019,#0b0a09);border:1px solid #c5a66c;border-radius:10px}.btd-memory-nav .btd-tab-icon{display:flex;color:#f2d69e;flex-shrink:0;line-height:1}.btd-memory-nav .btd-tab-icon svg{width:28px;height:28px}.btd-cover .btd-hero-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:min(100%,440px);gap:10px}.btd-cover .btd-hero-actions .btd-action{display:flex;align-items:center;justify-content:center;min-height:54px;font-weight:700;font-size:clamp(13px,3vw,17px)}.btd-media-entry{margin:14px 0}.btd-media-entry video,.btd-media-entry audio{width:100%;max-width:100%;border-radius:8px}.btd-media-entry video{max-height:420px;background:#000}.btd-memorial-panel{scroll-margin-top:18px}@media(max-width:360px){.btd-memory-nav a{gap:6px;padding:8px 5px}.btd-memory-nav .btd-tab-icon svg{width:23px;height:23px}}';
  style.textContent+='\n.btd-gallery-view img{touch-action:pan-y pinch-zoom;max-height:55dvh;min-height:100px;user-select:none;-webkit-user-drag:none}.btd-gallery-view .btd-gallery-controls{position:sticky;bottom:0;background:#11100e;padding:9px 0;z-index:1}.btd-gallery-view .btd-gallery-controls button{flex:1 1 85px;min-height:48px}.btd-gallery-state,.btd-gallery-hint{font-size:.9rem;color:#f0d7a1;margin:6px 0}.btd-gallery-state:empty,.btd-gallery-hint:empty,.btd-gallery-view [hidden]{display:none!important}';
  style.textContent+='\n.btd-personal-tribute{white-space:pre-wrap;font-style:italic}.btd-timeline-photo{display:block;width:100%;max-height:330px;object-fit:contain;border:1px solid #9b8050;border-radius:8px;margin-top:12px}.btd-gallery-caption{display:block;padding:6px;color:#f0d7a1;font-size:.9rem}.btd-family-portrait{display:block;width:68px;height:68px;object-fit:cover;border-radius:50%;border:2px solid #bf9f62;margin:0 auto 8px}';
  style.textContent+=`
    .btd-awaiting{max-width:36rem;margin:clamp(24px,9vh,84px) auto;text-align:center;padding:clamp(26px,6vw,54px) clamp(18px,5vw,46px);background:#191611;border:1px solid #a98b54;border-radius:16px;overflow-wrap:anywhere}
    .btd-awaiting h1{margin:0;font:normal clamp(1.9rem,7vw,2.65rem)/1.16 Georgia,serif;text-wrap:balance}
    .btd-awaiting h1::after{content:"";display:block;width:3rem;height:1px;background:#ab8b54;margin:20px auto}
    .btd-awaiting p{margin:0;color:#f8efdd;font-size:1.125rem;line-height:1.6;text-wrap:pretty}
    .btd-family-subject{border:1px solid #c5a66c;border-radius:8px;text-align:center;font:bold 1.35rem Georgia,serif;color:#f1ce86;padding:16px;overflow-wrap:anywhere}
    #btd-family-tree [hidden]{display:none!important}
    #btd-family-tree .btd-family-person{position:relative}
    #btd-family-tree .btd-family-person:has(.btd-family-visit){border-color:#ecc176;background:linear-gradient(150deg,#35291c,#1a160f)}
    #btd-family-tree .btd-family-person:has(.btd-family-visit):is(:hover,:focus-within){outline:2px solid #fce5aa;outline-offset:2px}
    #btd-family-tree .btd-family-visit::before{content:"";position:absolute;top:0;right:0;bottom:0;left:0;z-index:1;border-radius:inherit}
    .btd-tree-picker{display:flex;align-items:stretch;width:min(100%,380px);padding:3px;border:1px solid #997b48;border-radius:12px;background:#0f0d0b;margin:0 auto 20px}
    .btd-tree-picker button{flex:1;min-width:0;cursor:pointer;overflow-wrap:anywhere;background:none;color:#eed4a4;border:1px solid transparent;border-radius:9px;font:600 15px/1.25 Arial,sans-serif;min-height:46px;padding:7px}
    .btd-tree-picker button[aria-pressed=true]{color:#23190b;background:linear-gradient(155deg,#f6daa2,#cba362);border-color:#ffe8b6}
    .btd-tree-picker button:focus-visible,.btd-tree-frame:focus-visible{outline:2px solid #ffedc1;outline-offset:2px}
    .btd-tree-view{margin:0 -10px;text-align:center}
    .btd-tree-frame{overflow:auto;container-type:inline-size;scrollbar-color:#bc995b #1b1813;scrollbar-width:thin;overscroll-behavior-x:contain}
    .btd-tree-stage{display:flex;flex-direction:column;align-items:center;position:relative;width:max-content;min-width:100%;padding:19px 13px 9px;isolation:isolate}
    .btd-tree-stage>svg{position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;fill:none;stroke:#ddba76;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;z-index:-1}
    .btd-tree-row{display:flex;justify-content:center}
    .btd-tree-row+.btd-tree-row{margin-top:44px}
    .btd-tree-row>*+*{margin-left:14px}
    .btd-tree-row .btd-family-person,.btd-tree-focus{width:clamp(98px,50vw - 62px,178px);width:clamp(98px,50cqi - 20px,178px);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:13px 6px;min-height:98px;border-radius:13px;box-shadow:0 5px 12px #0003;color:#f8deaa;overflow-wrap:anywhere}
    .btd-tree-row>:only-child{width:180px;width:min(100cqi - 32px,208px)}
    .btd-tree-row .btd-family-person strong,.btd-tree-focus strong{font:600 17px/1.24 Georgia,serif;font-size:clamp(16px,4.7cqi,20px);color:#ffe6b9;max-width:100%}
    .btd-tree-row .btd-family-person p{display:none}
    .btd-tree-row .btd-family-person p.btd-role{display:block;color:#ecd7b6;font:15px/1.32 Arial,sans-serif;margin:5px 0 0;max-width:100%}
    .btd-tree-focus{border:3px double #dfbc7b;background:radial-gradient(ellipse at top,#493823,#21180f);text-align:center}
    .btd-tree-focus strong{font-size:1.35rem}
    .btd-tree-row .btd-family-portrait,.btd-tree-focus .btd-portrait,.btd-tree-row .btd-initial{width:62px;height:62px;margin:0 0 9px;flex:none;border:2px solid #cdaa6d;border-radius:50%}
    .btd-initial{display:none}
    .btd-tree-row .btd-initial{display:grid;place-items:center;color:#f4d294;background:radial-gradient(circle at 35% 15%,#51412b,#19150f);font:26px/1 Georgia,serif}
    .btd-tree-row .btd-family-person .btd-family-visit{margin:11px 0 0;padding:9px 6px;gap:0;min-height:44px;font-size:14px}
    .btd-tree-row .btd-family-visit::after{margin-left:5px}
    .btd-tree-key,.btd-tree-hint{color:#dcc6a3;font:14px/1.45 Arial,sans-serif;text-align:center}
    .btd-tree-hint{margin:0}
    .btd-tree-dotted{display:inline-block;margin:10px 2px 0}
    .btd-tree-dotted::before{content:"";display:inline-block;width:25px;border-top:2px dotted #ddba76;margin-right:8px;vertical-align:middle}
    .btd-tree-notes{margin:14px 10px 0;text-align:left;color:#f1d7a4}
    .btd-tree-notes summary{padding:12px 0;cursor:pointer}
    .btd-tree-notes p{margin:0 0 8px;font:15px/1.4 Arial,sans-serif;overflow-wrap:anywhere}
    @media(max-width:400px){.btd-tree-picker button{font-size:14px;padding:5px 3px}}
    .btd-family-person p{white-space:pre-line}
    .btd-family-person .btd-family-visit{display:flex;align-items:center;justify-content:center;gap:6px;width:fit-content;max-width:100%;min-height:46px;margin:12px auto 0;padding:10px 12px;border:1px solid #d1ac67;border-radius:8px;background:linear-gradient(#f2d595,#c69e59);color:#271b0c;font:700 15px/1.35 Arial,sans-serif;text-decoration:none}
    .btd-family-visit::after{content:"›";font:600 20px/1 Georgia,serif}
    .btd-family-visit:focus-visible,.btd-family-back:focus-visible{outline:3px solid #fff2d4;outline-offset:3px}
    .btd-family-back{display:flex;align-items:center;gap:12px;width:fit-content;max-width:100%;min-height:48px;padding:10px 16px;margin:0 0 16px;border:1px solid #c5a66c;border-radius:10px;background:linear-gradient(#292217,#100e0c);color:#f6d998;text-align:left;font:700 16px/1.3 Arial,sans-serif;text-decoration:none;overflow-wrap:anywhere}
    .btd-family-back::before{content:"";display:block;flex:none;width:10px;height:10px;border-left:2px solid;border-bottom:2px solid;transform:rotate(45deg)}
    .btd-family-back:hover{background:#3c301e}
    .btd-linked-memorials .btd-family-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr))}
    .btd-family-portrait[hidden]{display:none}
    .btd-public-connections{display:grid;gap:20px;text-align:center}
    .btd-public-connections h3{margin:12px 0 0;color:#f1ce86}
    .btd-public-connection{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr) minmax(0,1fr);align-items:center;overflow-wrap:anywhere}
    .btd-public-connection .btd-family-person{padding:12px 8px}
    .btd-public-connection .btd-family-portrait{width:50px;height:50px}
    .btd-family-relation{display:grid;grid-template-columns:minmax(12px,1fr) minmax(0,auto) minmax(12px,1fr);align-items:center;gap:6px;color:#efce8d;font:1rem/1.3 Georgia,serif}
    .btd-family-relation::before,.btd-family-relation::after{content:"";height:1px;background:#c5a66c}
    .btd-public-connection small{grid-column:1/-1;margin-top:8px;color:#e3d5bc;white-space:pre-line;font-size:.95rem}
    @media(max-width:560px){
      .btd-public-connection{grid-template-columns:minmax(0,1fr)}
      .btd-public-connection .btd-family-person{display:flex;align-items:center;justify-content:center;gap:10px}
      .btd-public-connection .btd-family-portrait{margin:0;flex:none}
      .btd-family-relation{grid-template-columns:minmax(0,1fr);justify-items:center;gap:3px}
      .btd-family-relation::before,.btd-family-relation::after{width:1px;height:12px}
    }
  `;
  style.textContent+='.btd-memorial-panel[hidden]{display:none!important}.btd-shortcut-notice{scroll-margin-block:16px;color:#f2d69e;line-height:1.5}.btd-shortcut-notice a{color:inherit;text-decoration:underline}.btd-shortcut-notice:empty{margin:0;padding:0}.btd-shortcut-notice:not(:empty){border:1px solid #a78b56;border-radius:9px;padding:12px;background:#19150f}';
  document.head.append(style);
  let started = false;
  const observer = new MutationObserver(check);
  function check() {
    if (started) return;
    const heading = main.querySelector('h1');
    if (!heading || !['In Loving Memory','Beyond the Dates test memorial'].includes(heading.textContent)) return;
    started = true; observer.disconnect();
    // Never put a visitor's name or story into a cached return screen. Park the
    // current section off-page while rechecking so an unchanged page can keep
    // its scroll position, expanded tree and unsent tribute.
    const baseTitle=document.title;
    const rpcRoot='https://cdsheejmzxkegauaolib.supabase.co/rest/v1/rpc/';
    const extraEndpoint='https://cdsheejmzxkegauaolib.supabase.co/functions/v1/pilot-memorial-extras?device='+encodeURIComponent(device);
    const opts={cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'};
    const refreshMs=15000,timeoutMs=10000;
    let view=null,checking=null,timer=0,suspended=false;
    function stop(clear){
      if(!view)return;
      const section=view.section;
      for(const dlg of section.querySelectorAll('dialog[open]'))dlg.close();
      for(const player of section.querySelectorAll('video,audio')){
        player.pause();
        if(clear){player.removeAttribute('src');player.load();}
      }
      if(clear){section.replaceChildren();view=null;}
    }
    function screen(unavailable){
      document.title=baseTitle;
      const box=make('section');
      box.setAttribute('role','status');
      make('h1',unavailable?'Memorial unavailable':'Beyond the Dates',box);
      make('p',unavailable?'Please try again or contact Beyond the Dates.':'Checking visitor access…',box);
      if(unavailable){
        const retry=make('button','Try again',box);retry.type='button';retry.className='btd-action';
        retry.addEventListener('click',()=>verify(true));
      }
      main.replaceChildren(box);
    }
    function awaitingActivation(){
      const box=make('section');
      box.className='btd-awaiting';
      box.setAttribute('role','status');
      const title='Your Keepsake Awaits';
      make('h1',title,box);
      make('p','This keepsake has not yet been activated. Please scan the QR code on the activation card included in your package to begin creating your memorial.',box);
      document.title=title+' | Beyond the Dates';
      main.replaceChildren(box);
    }
    function cancel(){
      clearTimeout(timer);
      const old=checking;checking=null;old?.abort();
    }
    function unavailable(){
      cancel();stop(true);screen(true);
    }
    function park(){
      suspended=true;cancel();
      if(view?.section.isConnected){
        view.scroll=window.scrollY;
        stop(false);
      }
      screen(false);
    }
    async function json(url,signal,body){
      const request={...opts,signal};
      if(body)Object.assign(request,{method:'POST',headers:{apikey:TRIBUTE_KEY,'Content-Type':'application/json'},body:JSON.stringify(body)});
      const response=await fetch(url,request);
      if(!response.ok)throw Object.assign(Error('Unavailable'),{status:response.status});
      return response.json();
    }
    // A recording or a family connection may have been withdrawn while
    // the story and design stayed unchanged. Compare those responses too
    // before reattaching a parked section. Never reuse a failed lookup.
    function part(name,signal){
      return name==='extras'?json(extraEndpoint,signal):
        json(rpcRoot+'btd_pilot_visitor_'+name,signal,{p_device:device});
    }
    const parts=['extras','family','connections','tributes'];
    function stamp(name,value){
      if(name==='tributes'&&value)return JSON.stringify({...value,candle_count:undefined});
      return JSON.stringify(value);
    }
    async function verify(full){
      if(suspended||document.hidden||checking)return;
      clearTimeout(timer);
      const request=new AbortController(),signal=request.signal;
      checking=request;
      const timeout=setTimeout(()=>{if(checking===request)unavailable();},timeoutMs);
      try{
        if(!view)screen(false);
        let d,visitorKind,changed=false;
        if(full||!view){
          try{
            d=await json(endpoint,signal);
          }catch(error){
            // A missing public profile can also mean a private or revoked keepsake.
            if(error.status!==404||checking!==request||signal.aborted)throw error;
            stop(true);screen(false);
            const rows=await json(rpcRoot+'lookup_device',signal,{p_public_id:device});
            if(checking!==request||signal.aborted)return;
            if(!Array.isArray(rows)||rows.length!==1||rows[0]?.portal_status!=='activation_required'||
               rows[0].memorial_public_id!==null||Object.keys(rows[0]).length!==2)throw error;
            awaitingActivation();
            return;
          }
          if(!d||typeof d.name!=='string'||typeof d.biography!=='string'||!Array.isArray(d.timeline)||!Array.isArray(d.photos))throw Error('Unavailable');
          if(checking!==request)return;
          const parked=view&&!view.section.isConnected?view:null;
          const kind=json(rpcRoot+'btd_onboarding_visitor_kind',signal,{p_device:device}).catch(()=>undefined);
          if(parked){
            const checks=await Promise.all(parts.map(async name=>{
              try{return stamp(name,await part(name,signal))===parked.parts.get(name);}
              catch{return false;}
            }));
            changed=checks.includes(false);
          }
          visitorKind=await kind;
        }
        if(checking!==request)return;
        // This existing small response is gated by publication and revocation
        // on the server. A missing design must never enable a gallery.
        const advanced=await json(rpcRoot+'btd_parity_visitor',signal,{p_device:device});
        if(checking!==request)return;
        const design=advanced?.design;
        if(!design||typeof design!=='object'||Array.isArray(design)||
          ('show_gallery' in design&&typeof design.show_gallery!=='boolean'))throw Error('Unavailable');
        const settings=JSON.stringify(advanced);
        if(!d&&view.settings!==settings){
          // The owner changed the selection. Verify the full page before showing it again.
          checking=null;stop(true);return verify(true);
        }
        if(d){
          const signature=JSON.stringify([d,visitorKind]);
          if(!view||changed||view.signature!==signature||view.settings!==settings){
            stop(true);
            view={section:make('section'),signature,settings,parts:new Map()};
            main.replaceChildren(view.section);
            render(view.section,d,advanced,visitorKind);
          }else if(!view.section.isConnected){
            document.title=d.name+' | Beyond the Dates';
            main.replaceChildren(view.section);
            if(view.scroll)window.scrollTo(0,view.scroll);
          }
        }
        timer=setTimeout(()=>verify(false),refreshMs);
      }catch{
        if(checking===request)unavailable();
      }finally{
        clearTimeout(timeout);
        if(checking===request)checking=null;
      }
    }
    function resume(){
      if(document.hidden)return;
      suspended=false;verify(true);
    }
    document.addEventListener('visibilitychange',()=>document.hidden?park():resume());
    window.addEventListener('pagehide',park);
    window.addEventListener('pageshow',event=>{if(event.persisted){park();resume();}});
    document.addEventListener('freeze',park);
    document.addEventListener('resume',resume);
    window.addEventListener('focus',()=>{if(!suspended&&view)verify(true);});
    window.addEventListener('offline',unavailable);
    window.addEventListener('online',resume);
    if(document.hidden)park();else verify(true);

    function render(section,d,advanced,visitorKind){
      const current=view;
      async function readPart(name){
        const value=await part(name);
        if(current!==view)throw Error('Expired view');
        current.parts.set(name,stamp(name,value));
        return value;
      }
      // A failed type lookup must not imply that a living person has died.
      const living=visitorKind==='living',remembrance=visitorKind==='remembrance'||visitorKind===null;
      const design=advanced.design, metadata=new Map((advanced.media||[]).map(x=>[x.id,x]));
      const validPhoto=id=>uuid.test(id||'')&&d.photos.some(p=>p&&p.id===id);
      document.title = d.name + ' | Beyond the Dates';
      section.replaceChildren();
      section.style.cssText='padding:clamp(20px,4vw,48px) 18px;text-align:center;max-width:1050px;margin:auto;';
      const returnSlot=familyFrom?make('div',null,section):null;
      const cover=make('div',null,section);cover.className='btd-cover '+(d.theme==='navy_red'?'navy-red':'');
      if(validPhoto(design.background_id)){cover.style.backgroundImage='linear-gradient(0deg,#120f0cdd,#120f0c55),url("'+endpoint+'&photo='+encodeURIComponent(design.background_id)+'")';cover.style.backgroundSize='cover';cover.style.backgroundPosition='center';}
      const hasCover=validPhoto(d.cover_photo_id);
      if(hasCover){const portrait=make('div',null,cover);portrait.className='btd-portrait '+(d.cover_crop==='right'?'right':'');const img=make('img',null,portrait);img.src=endpoint+'&photo='+encodeURIComponent(d.cover_photo_id);img.alt='Selected memorial portrait';img.referrerPolicy='no-referrer';if(design.portrait_custom){portrait.classList.remove('right');const x=Math.max(0,Math.min(100,Number(design.portrait_x)||0)),y=Math.max(0,Math.min(100,Number(design.portrait_y)||0)),z=Math.max(1,Math.min(3,Number(design.portrait_zoom)/100||1));img.style.objectPosition=x+'% '+y+'%';img.style.transform='scale('+z+')';img.style.transformOrigin=x+'% '+y+'%';}}
      else cover.classList.add('no-photo');
      const copy=make('div',null,cover);copy.className='btd-cover-copy';
      make('p',living?'Living Legacy':remembrance?'In loving memory':'Beyond the Dates',copy).className='btd-kicker';
      make('h1',d.name,copy);
      const dates=[formatDate(d.birth_date),formatDate(d.death_date)].filter(Boolean).join(' – ');if(dates)make('p',dates,copy);if(typeof design.tribute==='string'&&design.tribute.trim())make('p',design.tribute,copy).className='btd-personal-tribute';
      const notice=make('p',null,section);notice.className='btd-shortcut-notice';
      notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');notice.setAttribute('aria-atomic','true');
      const memoryNav=make('nav',null,section);memoryNav.className='btd-memory-nav';memoryNav.setAttribute('aria-label','Memorial sections');
      const content=make('div',null,section);content.className='btd-memorial-content';
      const icons={"Life Story":"<svg viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 7v14M3 4h5q4 0 4 3 0-3 4-3h5v15h-5q-4 0-4 2-1-2-4-2H3z\"/></svg>","Life Timeline":"<svg viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M7 3v4m10-4v4M3 10h18m-13 4h3m3 0h3m-9 3h3\"/></svg>","Photographs":"<svg viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/><circle cx=\"8\" cy=\"8\" r=\"2\"/><path d=\"m3 17 5-5 4 4 4-6 5 7\"/></svg>","Videos":"<svg viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3\" y=\"5\" width=\"13\" height=\"14\" rx=\"2\"/><path d=\"m16 10 5-4v12l-5-4\"/></svg>","Voice Recordings":"<svg viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"9\" y=\"2\" width=\"6\" height=\"13\" rx=\"3\"/><path d=\"M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8\"/></svg>","Family Tree":"<svg viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"9\" y=\"2\" width=\"6\" height=\"5\" rx=\"1\"/><rect x=\"2\" y=\"17\" width=\"6\" height=\"5\" rx=\"1\"/><rect x=\"16\" y=\"17\" width=\"6\" height=\"5\" rx=\"1\"/><path d=\"M12 7v5H5v5m7-5h7v5\"/></svg>","Final Resting Place":"<svg viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z\"/><circle cx=\"12\" cy=\"10\" r=\"2.5\"/></svg>","Light a Candle":"<svg viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 2c0 3-4 5-3 8 1 3 6 3 6-1 0-3-2-4-3-7ZM12 12v2m-4 0h8v8H8zM5 22h14\"/></svg>","Leave a Memory":"<svg viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 20 4 12C-1 6 7 1 12 7c5-6 13-1 8 5Z\"/></svg>","Share":"<svg viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"18\" cy=\"5\" r=\"3\"/><circle cx=\"6\" cy=\"12\" r=\"3\"/><circle cx=\"18\" cy=\"19\" r=\"3\"/><path d=\"m9 11 6-4m-6 7 6 4\"/></svg>"};
      const sections=[
        ['Life Story','btd-life-story','No life story has been shared yet.'],
        ['Life Timeline','btd-life-timeline','No timeline entries have been shared yet.'],
        ['Photographs','btd-photographs','No photographs have been shared yet.'],
        ['Videos','btd-videos','No videos have been shared yet.'],
        ['Voice Recordings','btd-voice','No voice recordings have been shared yet.'],
        ['Family Tree','btd-family-tree','No family tree entries have been shared yet.'],
        ...(remembrance?[['Final Resting Place','btd-resting','No resting place has been shared yet.']]:[]),
        ['Light a Candle','btd-light-candle','Candle tributes are currently unavailable.'],
        ['Leave a Memory','btd-share-memory','Visitor memories are currently unavailable.'],
        ['Share','btd-share','']
      ];
      const panels=new Map(),pending=new Set(),failed=new Set();
      let activeNotice=null;
      function showNotice(id){
        const [label,,empty]=sections.find(x=>x[1]===id);
        if(!panels.get(id).hidden){
          notice.textContent='Ready to open. ';
          const link=make('a',label,notice);link.href='#'+id;
        }else if(pending.has(id))notice.textContent='Loading '+label+'…';
        else if(failed.has(id))notice.textContent='Unable to load '+label+'. Refresh the page to try again.';
        else notice.textContent=empty;
      }
      function shortcut(link,id){
        link.href='#'+id;
        link.addEventListener('click',event=>{
          if(!panels.get(id).hidden){activeNotice=null;notice.textContent='';return;}
          event.preventDefault();activeNotice=id;showNotice(id);
          notice.scrollIntoView?.({block:'nearest'});
        });
      }
      // Only update the most recently requested shortcut. Late replies must not move the visitor.
      function track(request,...ids){
        ids.forEach(id=>pending.add(id));
        function settle(error){
          for(const id of ids){
            pending.delete(id);
            if(error)failed.add(id);
            if(activeNotice===id)showNotice(id);
          }
        }
        request.then(()=>settle(false),()=>settle(true));
      }
      for(const [label,id] of sections){
        const a=make('a',null,memoryNav);shortcut(a,id);
        const icon=make('span',null,a);icon.innerHTML=icons[label];icon.className='btd-tab-icon';icon.setAttribute('aria-hidden','true');make('span',label,a);
        const panel=make('section',null,content);panel.className='btd-memorial-panel';panel.id=id;panel.hidden=true;panels.set(id,panel);
      }
      const block=(title,id)=>{const panel=panels.get(id);panel.replaceChildren();make('h2',sections.find(x=>x[1]===id)[0],panel);panel.hidden=false;return panel;};
      const actions=make('div',null,cover);actions.className='btd-hero-actions';
      for(const [label,target] of [['Light a Candle','btd-light-candle'],['Share a Memory','btd-share-memory']]){const link=make('a',label,actions);shortcut(link,target);link.className='btd-action';}
      const sharePanel=block('Share','btd-share');const share=make('button',living?'Share Living Legacy':'Share Memorial',sharePanel);share.type='button';share.className='btd-action';
      const shareStatus=make('p','',sharePanel);shareStatus.setAttribute('role','status');
      const exactLink=location.origin+'/qa-visit.html?device='+encodeURIComponent(device);
      share.addEventListener('click',async()=>{try{if(navigator.share){await navigator.share({title:d.name+' | Beyond the Dates',url:exactLink});}else if(navigator.clipboard){await navigator.clipboard.writeText(exactLink);shareStatus.textContent=living?'Living Legacy link copied.':'Memorial link copied.';}else{shareStatus.textContent=exactLink;}}catch(e){if(e.name!=='AbortError')shareStatus.textContent=exactLink;}});
      if(d.biography.trim()){
        const bio=block('Life story','btd-life-story','Life Story');
        const paragraphs=d.biography.split(/\n\s*\n/).filter(Boolean);
        const appendParagraph=(p,parent)=>{const text=make('p',p,parent);text.style.whiteSpace='pre-line';text.style.lineHeight='1.75';};
        if(paragraphs.length>2){paragraphs.slice(0,2).forEach(p=>appendParagraph(p,bio));const extra=make('div',null,bio);extra.id='btd-life-extra';extra.className='btd-life-extra';extra.hidden=true;paragraphs.slice(2).forEach(p=>appendParagraph(p,extra));const more=make('button','Read More',bio);more.type='button';more.className='btd-action';more.setAttribute('aria-controls',extra.id);more.setAttribute('aria-expanded','false');more.addEventListener('click',()=>{extra.hidden=!extra.hidden;more.textContent=extra.hidden?'Read More':'Read Less';more.setAttribute('aria-expanded',String(!extra.hidden));if(extra.hidden)bio.scrollIntoView({block:'start',behavior:'smooth'});});}
        else if(d.biography.length>650){const split=d.biography.lastIndexOf(' ',500);const cutoff=split>0?split:500;appendParagraph(d.biography.slice(0,cutoff)+'…',bio);const full=bio.querySelector('p');const more=make('button','Read More',bio);more.type='button';more.className='btd-action';more.setAttribute('aria-expanded','false');more.addEventListener('click',()=>{const expanded=more.getAttribute('aria-expanded')==='true';full.textContent=expanded?d.biography.slice(0,cutoff)+'…':d.biography;more.textContent=expanded?'Read More':'Read Less';more.setAttribute('aria-expanded',String(!expanded));});}
        else paragraphs.forEach(p=>appendParagraph(p,bio));
      }
      if(d.timeline.length){const timeline=block('A life remembered','btd-life-timeline','Timeline');for(const t of d.timeline){const item=make('article',null,timeline);item.style.cssText='padding:16px 0 16px 18px;border-left:2px solid #a78b56;'; if(t.date_precision==='year'&&t.event_year)make('small',String(t.event_year),item);else if(t.event_date)make('small',formatDate(t.event_date),item); make('h3',t.title,item);if(t.details)make('p',t.details,item);if(validPhoto(t.photo_id)){const img=make('img',null,item);img.src=endpoint+'&photo='+encodeURIComponent(t.photo_id);img.alt='Selected milestone photograph';img.loading='lazy';img.className='btd-timeline-photo';}}}
      const photos=d.photos.filter(p=>p&&uuid.test(p.id));
      if(photos.length&&design.show_gallery!==false){
        const gallery=block('Photographs & memories','btd-photographs','Photographs');const grid=make('div',null,gallery);grid.className='btd-gallery';
        const dlg=make('dialog',null,gallery);dlg.className='btd-gallery-view';dlg.setAttribute('aria-label','Memorial photo viewer');
        const counter=make('p','',dlg), full=make('img',null,dlg);full.referrerPolicy='no-referrer';counter.setAttribute('aria-live','polite');full.draggable=false;
        const photoState=make('p','',dlg);photoState.className='btd-gallery-state';photoState.setAttribute('role','status');const retry=make('button','Retry photograph',dlg);retry.type='button';retry.className='btd-action';retry.hidden=true;
        const controls=make('div',null,dlg);controls.className='btd-gallery-controls';
        const previous=make('button','Previous',controls),next=make('button','Next',controls),close=make('button','Close',controls);
        for(const b of [previous,next,close]){b.type='button';b.className='btd-action';}
        let active=0;let loadGeneration=0;
        previous.setAttribute('aria-label','Previous photograph');next.setAttribute('aria-label','Next photograph');close.setAttribute('aria-label','Close photo viewer');
        previous.disabled=next.disabled=photos.length<2;
        const hint=make('p',photos.length>1?'Swipe left or right, or use Previous and Next.':'',dlg);hint.className='btd-gallery-hint';
        function showPhoto(i){if(!photos.length)return;active=(i+photos.length)%photos.length;const stamp=++loadGeneration;const url=endpoint+'&photo='+encodeURIComponent(photos[active].id);const info=metadata.get(photos[active].id);full.alt=info?.title||'Memorial photograph '+(active+1);counter.textContent=[(active+1)+' of '+photos.length,info?.title,formatDate(info?.memory_date),info?.caption].filter(Boolean).join(' · ');photoState.textContent='Loading photograph…';retry.hidden=true;
          full.onload=()=>{if(stamp===loadGeneration)photoState.textContent='';};full.onerror=()=>{if(stamp===loadGeneration){photoState.textContent='Photograph could not load. You can retry or choose another.';retry.hidden=false;}};full.src=url;if(full.complete&&full.naturalWidth)photoState.textContent='';if(!dlg.open)dlg.showModal();
        }
        retry.addEventListener('click',()=>showPhoto(active));
        let gesture=null;
        full.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.pointerType==='mouse')return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY};});
        full.addEventListener('touchmove',e=>{
          if(!gesture||e.touches.length!==1||!e.cancelable)return;
          const dx=e.touches[0].clientX-gesture.x,dy=e.touches[0].clientY-gesture.y;
          if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.35)e.preventDefault();
        },{passive:false});
        full.addEventListener('pointercancel',()=>{gesture=null;});
        full.addEventListener('pointerup',e=>{if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture=null;if(photos.length>1&&Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.35)showPhoto(active+(dx<0?1:-1));});
        dlg.addEventListener('close',()=>{gesture=null;});

        previous.addEventListener('click',()=>showPhoto(active-1));next.addEventListener('click',()=>showPhoto(active+1));close.addEventListener('click',()=>dlg.close());
        dlg.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();showPhoto(active+1);}if(e.key==='ArrowLeft'){e.preventDefault();showPhoto(active-1);}});
        for(const [i,p] of photos.entries()){
          const a=make('a',null,grid);a.href=endpoint+'&photo='+encodeURIComponent(p.id);a.target='_blank';a.rel='noopener noreferrer';
          const img=make('img',null,a);img.src=a.href;img.alt=metadata.get(p.id)?.title||'Memorial photograph '+(i+1);img.loading='lazy';img.referrerPolicy='no-referrer';img.style.cssText='width:100%;aspect-ratio:1.15;border:1px solid #9b8050;border-radius:8px;object-fit:cover;background:#201e19;';
          const info=metadata.get(p.id);if(info?.title||info?.caption){const cap=make('span',info.title||info.caption,a);cap.className='btd-gallery-caption';}
          if(typeof dlg.showModal==='function')a.addEventListener('click',e=>{e.preventDefault();showPhoto(i);});
        }
      }
      async function tributeRpc(name,params){
        const r=await fetch('https://cdsheejmzxkegauaolib.supabase.co/rest/v1/rpc/btd_pilot_'+name,{method:'POST',headers:{apikey:TRIBUTE_KEY,'Content-Type':'application/json'},body:JSON.stringify(params),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
        if(!r.ok)throw Error('Unable to complete this request right now. Please try again later.');return r.json();
      }
      async function visitorTributes(){
        const data=await readPart('tributes');if(!data)return;
        function inputField(form,label,tag,max,required=false){
          const l=make('label',label,form);const x=make(tag,null,l);x.maxLength=max;x.required=required;if(tag==='textarea')x.rows=5;else x.type='text';return x;
        }
        function submitForm(panel,kind,title,description,hasMemory){
          const form=make('form',null,panel);form.className='btd-tribute-form';
          make('p',description,form);
          const name=inputField(form,hasMemory?'Your name (optional; public if approved)':'Your name (optional; shared only with the owner)','input',80);
          const relationship=hasMemory?inputField(form,living?'How do you know '+d.name+'? (optional; public if approved)':'Relationship to your loved one (optional; public if approved)','input',100):null;
          const body=hasMemory?inputField(form,'Your memory','textarea',1200,true):null;
          if(hasMemory)make('p','Please share only memories and information you are comfortable making public. The owner will review your submission before it appears.',form);
          const btn=make('button',title,form);btn.type='submit';btn.className='btd-action';
          const message=make('p','',form);message.setAttribute('role','status');
          let request=crypto.randomUUID(),saving=false;
          form.addEventListener('submit',async e=>{
            e.preventDefault();if(saving)return;if(body&&!body.value.trim()){message.textContent='Please write a memory first.';return;}
            saving=true;btn.disabled=true;message.textContent='Saving…';
            try{
              const saved=await tributeRpc(hasMemory?'submit_tribute_v2':'submit_tribute',{p_device:device,p_kind:kind,p_name:name.value.trim(),p_body:body?body.value.trim():'',p_request_id:request,...(hasMemory?{p_relationship:relationship.value.trim()}:{})});
              if(saved!==true)throw Error('Could not confirm the tribute.');
              message.textContent=hasMemory?'Thank you. Your memory has been sent to the owner for approval.':remembrance?'Your candle has been lit in remembrance.':'Your candle has been lit.';if(!hasMemory)document.getElementById('btd-candle-art')?.classList.add('lit');
              form.reset();request=crypto.randomUUID();
              if(!hasMemory){try{const updated=await tributeRpc('visitor_tributes',{p_device:device});if(updated)count.textContent=updated.candle_count+' '+(updated.candle_count===1?'candle lit':'candles lit');}catch{}}
            }catch{message.textContent='Unable to confirm your tribute. Please try again later.';}
            finally{saving=false;btn.disabled=false;}
          });
        }
        let count;
        if(data.candles_enabled){
          const candle=block('Light a candle','btd-light-candle','Light a Candle');
          const flame=make('div',null,candle);flame.id='btd-candle-art';flame.className='btd-real-candle'+(data.candle_count>0?' lit':'');flame.setAttribute('aria-hidden','true');make('div',null,flame).className='wax';make('div',null,flame).className='flame';
          count=make('p',data.candle_count+' '+(data.candle_count===1?'candle lit':'candles lit'),candle);count.style.textAlign='center';
          submitForm(candle,'candle','Light a Candle',remembrance?'Honor '+d.name+' by lighting a candle in remembrance.':'Light a candle in honor of '+d.name+'.',false);
        }
        if(data.memories_enabled){
          const memories=block('Share a memory','btd-share-memory','Share a Memory');
          for(const memory of data.memories||[]){
            const article=make('article',null,memories);article.className='btd-tribute-entry';
            make('strong',memory.name||'Anonymous',article);if(memory.relationship)make('p',memory.relationship,article);const p=make('p',memory.body,article);p.style.whiteSpace='pre-wrap';
          }
          submitForm(memories,'memory','Send Memory for Approval','A favorite story, a kind word, or a moment you will always remember.',true);
        }
      }
      // Position public cards only. An offset is layout information, never a new kinship claim.
      function planFamilyTree(people,links){
        const levels=people.map(p=>Number.isInteger(p.level)?p.level:null),ids=new Map();
        people.forEach(({id},i)=>{if(id)ids.set(id,ids.has(id)?null:i);});
        const steps=new Map([['parent',1],['grandparent',2],['great-grandparent',3],['great-great-grandparent',4],
          ['child',-1],['grandchild',-2],['great-grandchild',-3],['great-great-grandchild',-4],
          ['sibling',0],['partner',0],['spouse',0]]);
        const adjacent=people.map(()=>[]),ordered=[];
        for(const link of links){
          const i=ids.get(link?.member_id),j=ids.get(link?.related_id),step=steps.get(link?.relationship);
          if(i==null||j==null||i===j||step==null||link.share_link===false)continue;
          adjacent[i].push([j,step]);adjacent[j].push([i,-step]);
          ordered.push(step<0?[j,i,-step]:[i,j,step]);
        }
        // Retain every published label, even when another saved pair conflicts.
        const queue=[];
        levels.forEach((v,i)=>{if(v!==null)queue.push(i);});
        function place(start){
          for(let k=start;k<queue.length;k++){
            const i=queue[k];
            for(const [j,step] of adjacent[i]){
              if(levels[j]!==null)continue;
              levels[j]=levels[i]+step;queue.push(j);
            }
          }
        }
        place(0);
        levels.forEach((v,i)=>{
          if(v!==null||!adjacent[i].length)return;
          levels[i]=0;queue.push(i);place(queue.length-1);
        });
        const edges=[],seen=new Set(),bridged=new Set();
        function connect(from,to,gap){
          const key=Math.min(from,to)+'/'+Math.max(from,to);
          if(!seen.has(key)){seen.add(key);edges.push({from,to,gap});}
        }
        for(const [from,to,gap] of ordered){
          if(levels[to]-levels[from]!==gap)continue;
          connect(from,to,gap);
        }
        // Replace a long line to the subject only when a continuous path of
        // published parent-child steps reaches the same person.
        const branch=[];
        people.forEach((p,i)=>{if(Math.abs(p.level)===1)branch.push(i);});
        for(const i of branch){
          for(const [j,step] of adjacent[i]){
            if(step!==Math.sign(levels[i])||levels[j]!==levels[i]+step||bridged.has(j))continue;
            bridged.add(j);branch.push(j);
          }
        }
        people.forEach(({level},i)=>{
          if(!Number.isInteger(level)||bridged.has(i))return;
          if(level<0)connect(i,-1,-level);else connect(-1,i,level);
        });
        return {edges,levels};
      }
      function mountFamilyTree(panel,people,pairs){
        // Keep the family list usable when graphical layout isn't available.
        if(!people.length||!document.createElementNS||typeof ResizeObserver!=='function')return;
        const {levels,edges}=planFamilyTree(people,pairs);
        const subject=panel.querySelector('.btd-family-subject');
        const list=[...panel.children].filter(el=>el===subject||el.matches('.btd-family-group,.btd-public-connections'));
        const picker=make('div');picker.className='btd-tree-picker';
        picker.setAttribute('role','group');picker.setAttribute('aria-label','Choose family view');
        const treeButton=make('button','Connected Tree',picker),listButton=make('button','Family List',picker);
        treeButton.type=listButton.type='button';
        const drawing=make('div');drawing.className='btd-tree-view';
        const frame=make('div',null,drawing);frame.className='btd-tree-frame';
        frame.setAttribute('role','region');frame.setAttribute('aria-label',d.name+' family tree');
        const stage=make('div',null,frame);stage.className='btd-tree-stage';
        const ns='http://www.w3.org/2000/svg';
        const lines=document.createElementNS(ns,'svg');lines.setAttribute('aria-hidden','true');stage.append(lines);
        const root=make('div');root.className='btd-tree-focus';
        const portrait=cover.querySelector('.btd-portrait')?.cloneNode(true);
        if(portrait){
          const image=portrait.querySelector('img');image.alt='';image.addEventListener('error',()=>portrait.remove());
          root.append(portrait);
        }
        make('strong',d.name,root);
        const rows=new Map([[0,[-1]]]),loose=[],tiers=new Map();
        const node=i=>i===-1?root:people[i].card;
        people.forEach(({card,person},i)=>{
          if(!card.querySelector('img')){
            const initial=make('span',Array.from(person.name.trim())[0].toLocaleUpperCase());
            initial.className='btd-initial';initial.setAttribute('aria-hidden','true');card.prepend(initial);
          }
          if(levels[i]===null){loose.push(i);return;}
          if(!rows.has(levels[i]))rows.set(levels[i],[]);
          rows.get(levels[i]).push(i);
        });
        // Keep each generation together and order children under their known parent.
        const sequence=[...rows.keys()].sort((a,b)=>a-b),rank=new Map();
        const incoming=new Map();
        for(const {from,to,gap} of edges){
          if(gap!==1)continue;
          if(!incoming.has(to))incoming.set(to,[]);
          incoming.get(to).push(from);
        }
        sequence.forEach((level,ri)=>{
          const row=make('div',null,stage);row.className='btd-tree-row';
          if(level===0)row.classList.add('btd-tree-center');
          const members=rows.get(level);
          function order(i){
            const parents=incoming.get(i);
            return parents?parents.reduce((sum,j)=>sum+(rank.get(j)||0),0)/parents.length:0;
          }
          members.sort((a,b)=>order(a)-order(b));
          members.forEach((i,j)=>{tiers.set(i,{row,ri});rank.set(i,j-(members.length-1)/2);});
          if(level===0)row.append(root);
        });
        if(loose.length){
          make('h3','Other family',drawing);
          const grid=make('div',null,drawing);grid.className='btd-family-grid';
          for(const i of loose)tiers.set(i,{row:grid});
        }
        const hasLong=edges.some(e=>e.gap>1);
        const note=make('div',null,drawing);note.className='btd-tree-key';
        if(hasLong)make('span','Dotted lines span two or more generations.',note).className='btd-tree-dotted';
        let details;
        if(pairs.length){
          details=make('details');details.className='btd-tree-notes';
          make('summary','Family connections',details);
          for(const pair of pairs){
            const text=pair.from+' · '+pair.label+' · '+pair.to;
            make('p',text+(pair.note?' — '+pair.note:''),details);
          }
        }
        const hint=make('p','Scroll sideways to see the whole tree.',drawing);hint.className='btd-tree-hint';hint.hidden=true;
        frame.before(hint);
        let centered=false;
        function layout(){
          if(drawing.hidden||!stage.clientWidth)return;
          const origin=stage.getBoundingClientRect(),points=new Map();
          for(const [i,{ri}] of tiers){
            if(ri==null)continue;
            const box=node(i).getBoundingClientRect();
            points.set(i,{x:(box.left+box.right)/2-origin.left,top:box.top-origin.top,bottom:box.bottom-origin.top,ri});
          }
          const width=origin.width,height=origin.height;
          lines.setAttribute('viewBox','0 0 '+width+' '+height);
          const strokes=document.createDocumentFragment();
          function draw(path,dashed){
            const p=document.createElementNS(ns,'path');p.setAttribute('d',path);
            if(dashed)p.setAttribute('stroke-dasharray','2 5');
            strokes.append(p);
          }
          for(const edge of edges){
            const a=points.get(edge.from),b=points.get(edge.to);
            if(!a||!b)continue;
            if(a.ri===b.ri){
              const y=Math.min(a.top,b.top)-13;
              draw('M'+a.x+' '+a.top+' V'+y+' H'+b.x+' V'+b.top,false);
            }else if(b.ri===a.ri+1){
              const y=(a.bottom+b.top)/2;
              draw('M'+a.x+' '+a.bottom+' V'+y+' H'+b.x+' V'+b.top,edge.gap>1);
            }else{
              // Longer routes run through the gutter, never through another tile.
              const side=b.x<width/2?5:width-5;
              draw('M'+a.x+' '+a.bottom+' v13 H'+side+' V'+(b.top-14)+' H'+b.x+' V'+b.top,true);
            }
          }
          lines.replaceChildren(strokes);
          const overflow=frame.scrollWidth>frame.clientWidth+2;
          if(overflow&&!centered){frame.scrollLeft=Math.max(0,points.get(-1).x-frame.clientWidth/2);centered=true;}
          hint.hidden=!overflow;
          if(overflow)frame.tabIndex=0;else frame.removeAttribute('tabindex');
        }
        // Move the original validated cards between views. Each public link, portrait
        // and return action remains bound to exactly one person.
        function show(tree){
          treeButton.setAttribute('aria-pressed',String(tree));listButton.setAttribute('aria-pressed',String(!tree));
          drawing.hidden=!tree;for(const part of list)part.hidden=tree;
          if(tree){
            for(const members of rows.values())for(const i of members)tiers.get(i).row.append(node(i));
            for(const i of loose)tiers.get(i).row.append(node(i));
            layout();
          }else for(const {card,grid} of people)grid.append(card);
        }
        const observer=new ResizeObserver(layout);
        panel.insertBefore(picker,subject);picker.after(drawing);
        treeButton.addEventListener('click',()=>show(true));listButton.addEventListener('click',()=>show(false));
        try{
          show(true);observer.observe(stage);observer.observe(frame);
          for(const {card} of people)observer.observe(card);
          observer.observe(root);
          if(details){
            // Both modes use the same relationship notes instead of duplicating
            // the members' portraits in a second set of unlinked cards.
            const legacyPairs=panel.querySelector('.btd-public-connections');
            legacyPairs.replaceWith(details);
          }
        }catch{
          observer.disconnect();show(false);picker.remove();drawing.remove();
        }
      }
      async function visitorFamily(){
        // A slow or unavailable connections service must not delay existing family cards.
        const connections=readPart('connections').catch(()=>[]);
        const shared=await readPart('family');
        if(!Array.isArray(shared))return;
        const family=shared.filter(person=>typeof person?.name==='string'&&person.name.trim());
        function openTree(){
          const tree=block('Family tree','btd-family-tree','Family Tree');
          make('p',d.name,tree).className='btd-family-subject';
          // The browser can try to jump to the fragment before the tree exists.
          if(returningToTree)Promise.resolve().then(()=>{
            if(location.hash!==treeHash || (typeof window!=='undefined' && window.scrollY>0))return;
            tree.tabIndex=-1;
            tree.focus?.({preventScroll:true});
            tree.scrollIntoView?.({block:'start'});
          });
          return tree;
        }
        let panel=family.length?openTree():null;
        const cards=new Map();

        // A family link describes two relatives. It never supplies another person's
        // name, portrait or relationship to the subject of this page.
        const byId=new Map(),keys=new Map();
        for(const person of family){
          if(typeof person.id!=='string'||!uuid.test(person.id))continue;
          const key=person.id.toLowerCase();
          if(keys.has(key)){
            byId.delete(keys.get(key));
            continue;
          }
          keys.set(key,person.id);byId.set(person.id,person);
        }
        function personCard(parent,person,compact=false){
          const card=make(compact?'div':'article',null,parent);card.className='btd-family-person';
          // Family-only portraits must match a published person and photo on
          // the server. Older portraits still require a shared gallery photo.
          const scoped=person.portrait_scope==='family';
          if(byId.get(person.id)===person&&typeof person.photo_id==='string'&&
             (scoped?uuid.test(person.photo_id):validPhoto(person.photo_id))){
            const img=make('img',null,card);
            img.alt='Portrait of '+person.name;img.className='btd-family-portrait';
            img.loading='lazy';img.referrerPolicy='no-referrer';
            img.addEventListener('error',()=>{img.hidden=true;});
            img.src=endpoint+'&photo='+encodeURIComponent(person.photo_id)+(scoped?'&member='+encodeURIComponent(person.id):'');
          }
          make('strong',person.name,card);
          if(compact)return;
          if(byId.get(person.id)===person)cards.set(person.id,card);
          if(person.relationship)make('p',person.relationship,card).className='btd-role';
          const dates=[formatDate(person.birth_date),formatDate(person.death_date)].filter(Boolean).join(' – ');
          if(dates)make('p',dates,card);
          if(person.life_status==='living'||person.life_status==='deceased')make('p',person.life_status==='living'?'Living':'Deceased',card);
          if(person.biography)make('p',person.biography,card);
          return card;
        }
        const ancestors=['Parents','Grandparents','Great-grandparents','Great-great-grandparents'];
        const descendants=['Children','Grandchildren','Great-grandchildren','Great-great-grandchildren'];
        function groupFor(value){
          const rel=String(value||'').toLowerCase().trim().replace(/[\s\u2010-\u2015-]+/g,'');
          if(/^(brother|sister|sibling)s?$/.test(rel))return 'Siblings';
          if(/^(wife|husband|spouse|partner)$/.test(rel))return 'Spouse / partner';
          const match=rel.match(/^((?:great){0,2}grand)?(mothers?|fathers?|parents?|mom|dad|child|children|sons?|daughters?)$/);
          if(!match)return 'Other family';
          const level=['','grand','greatgrand','greatgreatgrand'].indexOf(match[1]||'');
          return /^(child|son|daughter)/.test(match[2])?descendants[level]:ancestors[level];
        }
        const labels=[...ancestors,'Siblings','Spouse / partner',...descendants,'Other family'];
        const groups=new Map(labels.map(label=>[label,[]])),peopleForTree=[],pairs=[];
        for(const person of family)groups.get(groupFor(person.relationship)).push(person);
        for(const [label,people] of groups){
          if(!people.length)continue;
          const group=make('section',null,panel);group.className='btd-family-group';make('h3',label,group);
          const grid=make('div',null,group);grid.className='btd-family-grid';
          const level=ancestors.includes(label)?-1-ancestors.indexOf(label):descendants.includes(label)?1+descendants.indexOf(label):label==='Other family'?null:0;
          for(const person of people){
            const card=personCard(grid,person);
            peopleForTree.push({person,level,card,grid,id:byId.get(person.id)===person?person.id:null});
          }
        }

        const relations=new Map([
          ['parent','Parent of'],['child','Child of'],['spouse','Spouse of'],['partner','Partner of'],
          ['sibling','Sibling of'],['grandparent','Grandparent of'],['grandchild','Grandchild of'],
          ['great-grandparent','Great-grandparent of'],['great-grandchild','Great-grandchild of'],
          ['great-great-grandparent','Great-great-grandparent of'],['great-great-grandchild','Great-great-grandchild of'],
          ['other','Related to']
        ]);
        let graph;
        for(const link of Array.isArray(advanced.family_links)?advanced.family_links:[]){
          if(!link||(link.share_link!==undefined&&link.share_link!==true))continue;
          const from=byId.get(link.member_id),to=byId.get(link.related_id),relation=relations.get(link.relationship);
          if(!from||!to||from===to||!relation)continue;
          pairs.push({member_id:from.id,related_id:to.id,relationship:link.relationship,from:from.name,to:to.name,label:relation,note:typeof link.note==='string'?link.note.trim():''});
          if(!graph){
            graph=make('section',null,panel);graph.className='btd-public-connections';
            make('h3','Family connections',graph);
          }
          const item=make('article',null,graph);item.className='btd-public-connection';
          personCard(item,from,true);
          make('span',relation,item).className='btd-family-relation';
          personCard(item,to,true);
          if(typeof link.note==='string'&&link.note.trim())make('small',link.note,item);
        }

        const oak=panel&&typeof window!=='undefined'&&window.BTDLivingOak&&window.BTDLivingOak.mount({
          panel,subject:d,portrait:cover.querySelector('.btd-portrait'),people:peopleForTree.map(p=>p.person),
          cards:peopleForTree.map(p=>p.card),links:pairs
        });
        if(panel&&!oak)mountFamilyTree(panel,peopleForTree,pairs);
        // Only the public response can authorize a link. Never infer from a name or
        // turn an absent family entry into a standalone link.
        const published=await connections;
        if(!Array.isArray(published))return;
        const destinations=new Map(),boundCards=new Map();
        for(const item of published){
          if(!item||typeof item.device!=='string'||!uuid.test(item.device)||
             typeof item.name!=='string'||!item.name.trim()||!['living','remembrance'].includes(item.kind))continue;
          const key=item.device.toLowerCase(),entry=item.entry_id;
          if(key===device.toLowerCase()||key==='00000000-0000-0000-0000-000000000000')continue;
          if(entry!==null){
            if(typeof entry!=='string'||!uuid.test(entry)||!cards.has(entry))continue;
            if(boundCards.has(entry)&&boundCards.get(entry)!==key)boundCards.set(entry,null);
            else boundCards.set(entry,key);
          }
          const previous=destinations.get(key);
          if(!destinations.has(key))destinations.set(key,item);
          else if(previous&&(previous.entry_id!==entry||previous.name!==item.name||previous.kind!==item.kind))destinations.set(key,null);
        }
        let linkedGrid;
        for(const [key,item] of destinations){
          if(!item)continue;
          let card;
          if(item.entry_id===null){
            if(!linkedGrid){
              if(!panel)panel=openTree();
              const group=make('section',null,panel);group.className='btd-family-group btd-linked-memorials';
              make('h3','Linked Family Memorials',group);
              linkedGrid=make('div',null,group);linkedGrid.className='btd-family-grid';
            }
            card=make('article',null,linkedGrid);card.className='btd-family-person';
            make('strong',item.name.trim(),card);
          }else{
            if(boundCards.get(item.entry_id)!==key)continue;
            card=cards.get(item.entry_id);
          }
          const label=item.kind==='living'?'View Living Legacy':'View Memorial';
          const visit=make('a',label,card);visit.className='btd-family-visit';
          visit.href='./qa-visit.html?device='+encodeURIComponent(key);
          visit.setAttribute('aria-label',label+' for '+item.name.trim());
          visit.referrerPolicy='no-referrer';
          // Keep copy-link and new-tab actions clean. Only a same-tab visit needs a return path.
          visit.addEventListener('click',event=>{
            if(event.defaultPrevented||event.button>0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
            event.preventDefault();
            location.assign(visit.href+fromPrefix+device.toLowerCase());
          });
          // The return destination must itself be an eligible public card on this page.
          if(key===familyFrom && returnSlot){
            const back=make('a','Back to Family Tree',returnSlot);
            back.className='btd-family-back';
            back.href=visit.href+treeHash;
            back.setAttribute('aria-label','Back to Family Tree for '+item.name.trim());
            back.referrerPolicy='no-referrer';
          }
        }
        if(oak)oak.refreshLinks();
      }
      track(readPart('extras').then(extra=>{
        for(const [kind,id,tag] of [['video','btd-videos','video'],['audio','btd-voice','audio']]){
          const items=(Array.isArray(extra.media)?extra.media:[]).filter(m=>m&&m.kind===kind&&uuid.test(m.id));
          if(!items.length)continue;
          const section=block('',id);
          items.forEach((m,i)=>{const row=make('article',null,section);row.className='btd-media-entry';const info=metadata.get(m.id);make('h3',info?.title||(kind==='video'?'Video ':'Voice recording ')+(i+1),row);if(info?.memory_date)make('small',formatDate(info.memory_date),row);if(info?.caption)make('p',info.caption,row);const player=make(tag,null,row);player.controls=true;player.preload='none';player.setAttribute('playsinline','');player.setAttribute('aria-label',(kind==='video'?'Video ':'Voice recording ')+(i+1));
            const label=kind==='video'?'video':'voice recording';
            let message,retry;
            player.addEventListener('error',()=>{
              row.querySelector('.btd-play-ready')?.remove();
              if(!message){
                message=make('p','',row);message.className='btd-play-error';message.setAttribute('role','status');
                retry=make('button','Retry '+label,row);retry.type='button';retry.className='btd-action';
                retry.addEventListener('click',()=>{
                  if(retry.disabled)return;
                  retry.disabled=true;message.textContent='Reloading '+label+'…';
                  // Refresh the same approved source. Leave playback to the visitor.
                  player.preload='metadata';player.load();
                });
              }
              message.textContent='This '+label+' could not play. Check your connection and retry. If it still fails, try another browser.';
              retry.disabled=false;
            });
            player.addEventListener('loadedmetadata',()=>{
              if(!message||player.error)return;
              message.className='btd-play-ready';
              message.textContent='Ready. Tap Play to start the '+label+'.';
              retry.remove();retry=null;message=null;
            });
            player.addEventListener('playing',()=>{row.querySelector('.btd-play-ready')?.remove();});
            player.src=extraEndpoint+'&media='+encodeURIComponent(m.id);
          });
        }
        if(remembrance&&extra.resting&&typeof extra.resting.cemetery==='string'&&extra.resting.cemetery.trim()){const panel=block('Final Resting Place','btd-resting');make('h3',extra.resting.cemetery,panel);if(typeof extra.resting.details==='string'&&extra.resting.details)make('p',extra.resting.details,panel).style.whiteSpace='pre-line';const map=advanced.resting;if(map){if(map.address)make('p',map.address,panel);if(map.plot)make('p','Plot: '+map.plot,panel);const query=map.latitude!==null&&map.longitude!==null?map.latitude+','+map.longitude:map.address;if(query){const a=make('a','Open cemetery in maps',panel);a.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query);a.target='_blank';a.rel='noopener noreferrer';a.className='btd-action';}}}
      }),'btd-videos','btd-voice','btd-resting');
      track(visitorFamily(),'btd-family-tree');
      track(visitorTributes(),'btd-light-candle','btd-share-memory');

      const owner=make('a',living?'Living Legacy Owner Sign In':'Memorial Owner Sign In / Manage Memorial',section);owner.href='./qa-activate.html';owner.className='btd-owner-link';
      
      const foot=make('p','Every life is more than the dates.',section);foot.style.cssText='margin:24px 0 0;font-style:italic;';
      for(const p of document.querySelectorAll('footer p'))if(p.textContent.includes('Sample family stories are fictional'))p.hidden=true;
    }
  }
  observer.observe(main,{subtree:true,childList:true});check();
})();
