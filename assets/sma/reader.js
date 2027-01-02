/* Secondary pages. No analytics, credentials or delivery handlers. */
(() => {
 const one = s=>document.querySelector(s), many=s=>Array.from(document.querySelectorAll(s));
 const menu = one('#sma-nav'), toggle=one('#sma-toggle');
 function setMenu(v){menu.toggleAttribute('data-open',v);toggle.setAttribute('aria-expanded',v?'true':'false');toggle.setAttribute('aria-label',v?'Close menu':'Open menu')}
 toggle?.addEventListener('click',()=>setMenu(!menu.hasAttribute('data-open')));
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&menu?.hasAttribute('data-open')){setMenu(false);toggle.focus()}
   if(e.key==='/'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)){
    e.preventDefault();one('#q')?one('#q').focus():location.assign('/archive/#q')
   }
 });
 document.addEventListener('click',e=>{if(menu?.hasAttribute('data-open')&&!e.target.closest('.sma-head'))setMenu(false)});
 many('button[data-copylink]').forEach(b=>b.addEventListener('click',async()=>{
  let url=location.origin+location.pathname,feed=one('#sma-feedback');
  try{await navigator.clipboard.writeText(url);feed.textContent='Link copied.'}
  catch{let input=document.createElement('input');input.readOnly=true;input.value=url;input.setAttribute('aria-label','Link to copy');feed.replaceChildren(input);input.select()}
 }));
 const report=one('#sma-report');
 if(report){
  const params=new URLSearchParams(location.search),item=params.get('issue');
  if(item&&/^\/p\/[a-z0-9-]+\/[a-z0-9-]+\/(?:record\/)?$/.test(item))one('#issue-url').value='https://sentfrommyagent.com'+item;
  report.addEventListener('submit',e=>{
    e.preventDefault();const url=one('#issue-url').value,what=one('#detail').value.trim(),ref=one('#citation').value;
    if(!what){one('#detail').focus();return}
    const preview=one('#sma-review');
    preview.value=['Correction request',url,'',what,ref?'\nPublic source\n'+ref:''].join('\n').trim();
    one('#sma-draft').hidden=false;
    one('#sma-copy-status').textContent='Ready to review. Nothing has been submitted.';
    preview.focus();
  });
  one('#sma-copy-report').addEventListener('click',async()=>{
    const preview=one('#sma-review'),status=one('#sma-copy-status');
    try {
      await navigator.clipboard.writeText(preview.value);
      status.textContent='Copied. Paste the draft into a new GitHub issue.';
    } catch {
      preview.focus();preview.select();status.textContent='Copy the selected text, then paste it into a new GitHub issue.';
    }
  });
  report.addEventListener('input',()=>{one('#sma-draft').hidden=true;one('#sma-review').value=''})
 }
 const query=one('#q'),date=one('#sma-date'),all=one('.search-all input');
 if(query&&date){
  const opt=new URLSearchParams(location.search);
  date.value=opt.get('date')||''; if(all)all.checked=opt.get('all')==='1';
  const refresh=()=>{
   const u=new URL(location.href);
   if(date.value)u.searchParams.set('date',date.value);else u.searchParams.delete('date');
   if(all?.checked)u.searchParams.set('all','1');else u.searchParams.delete('all');
   history.replaceState(null,'',u);query.dispatchEvent(new Event('input'))
  };
  if(location.hash==='#q')query.focus();
  date.addEventListener('change',refresh);all?.addEventListener('change',refresh);
  one('#sma-clear').addEventListener('click',()=>{date.value='';query.value='';if(all?.checked){all.checked=false;all.dispatchEvent(new Event('change'))}else refresh();query.focus()});
  if(all?.checked)all.dispatchEvent(new Event('change'));else if(date.value)refresh()
 }
 const reveal=()=>{let t=document.getElementById(location.hash.slice(1));if(t?.closest('details')){t.closest('details').open=true;t.scrollIntoView()}};
 window.addEventListener('hashchange',reveal);reveal()
})();
document.querySelectorAll('input[readonly][value$="/record.json"]').forEach(e=>{
 if(e.value.startsWith('https://sentfrommyagent.com/'))e.value=location.origin+new URL(e.value).pathname;
});

/* Archive navigation and draft context. All editorial content remains in place. */
(() => {
  const find = s => document.querySelector(s);
  const link = (path, name) => {
    const a = document.createElement('a');
    a.href = path;
    a.textContent = name;
    return a;
  };
  const menu = find('#sma-nav');
  const page = location.pathname.replace(/index\.html$/, '');
  if (/^\/p\/[^/]+\/[^/]+\/$/.test(page)) {
    try { const k='sma:opened', list=JSON.parse(localStorage.getItem(k)||'[]');
      localStorage.setItem(k,JSON.stringify([...new Set([page,...list])].slice(0,120))); } catch {}
  }
  const foot = find('.sma-footnav>div');
  if (menu && !menu.closest(".paper-nav")) {
    const desks = Array.from(menu.querySelectorAll('a[href^="/p/"]'));
    const destinations = [
      ['/', 'Today'], ['/world/', 'World'], ['/edition/','My edition'], ['/play/','Play'], ['/editions/', 'Newsletters'], ['/archive/', 'Archive'],
      ['/evidence/', 'Evidence'], ['/data/', 'For agents'], ['/saved/', 'Saved'],
      ['/record/', 'Draft checks'], ['/corrections/', 'Corrections'],
      ['/subscribe/', 'RSS feeds'], ['/#brief', 'Reading list']
    ];
    const active = page.startsWith('/archive/') ? '/archive/'
      : page.startsWith('/p/') ? '/editions/' : page;
    const anchors = destinations.map(([href, label], index) => {
      const item = link(href, label);
      if (index > 5) item.className = 'sma-narrow';
      if (active === href) item.setAttribute('aria-current', page === href ? 'page' : 'location');
      return item;
    });
    menu.replaceChildren(...anchors);
    if (desks.length && foot) {
      const nav = document.createElement('nav');
      nav.className = 'sma-desks';
      nav.setAttribute('aria-label', 'Browse by desk');
      nav.append('Desks');
      for (const anchor of desks) {
        anchor.removeAttribute('aria-current');
        nav.append(anchor);
        const copy = anchor.cloneNode(true);
        copy.className = 'sma-narrow';
        menu.append(copy);
      }
      foot.parentNode.after(nav);
    }
    const rss = find('.sma-controls .sma-rss');
    if (rss?.lastChild?.nodeType === 3) rss.lastChild.textContent = 'RSS';
    foot?.append(link('/evidence/', 'Evidence'), link('/data/', 'For agents'));
    const trigger = find('#sma-toggle');
    trigger?.addEventListener('click', () => {
      if (menu.hasAttribute('data-open')) menu.querySelector('a')?.focus({preventScroll:true});
    });
    menu.addEventListener('focusout', e => {
      if (e.relatedTarget && !menu.contains(e.relatedTarget) && e.relatedTarget !== trigger) {
        menu.removeAttribute('data-open');
        trigger?.setAttribute('aria-expanded', 'false');
        trigger?.setAttribute('aria-label', 'Open menu');
      }
    });
  }
  const follow = find('.sma-follow p');
  if (follow) follow.textContent = 'Get the latest issues in your RSS reader.';
  // Count only the published article's source list. Draft checks, credits and
  // repeated links beside passages have separate purposes and different totals.
  function sourceMix(list) {
    const urls = new Set(Array.from(list.querySelectorAll('a[href]'), a => a.href));
    if (!urls.size) return 'No links listed.';
    const links = urls.size + (urls.size === 1 ? ' link' : ' links');
    const hosts = [];
    for (const address of urls) {
      try {
        const url = new URL(address);
        if (!['http:', 'https:'].includes(url.protocol)) return links + ' listed.';
        hosts.push(url.hostname.replace(/\.$/, ''));
      } catch { return links + ' listed.'; }
    }
    const wiki = hosts.filter(host => host === 'wikipedia.org' || host.endsWith('.wikipedia.org')).length;
    if (wiki === hosts.length) return 'Wikipedia only (' + links + '). These encyclopedia entries can change.';
    if (wiki) return links + ', ' + wiki + ' to Wikipedia.';
    const domains = new Set(hosts).size;
    return domains === 1 ? links + ' to ' + hosts[0] + '.' : links + ' across ' + domains + ' domains.';
  }
  const issue = page.match(/^\/p\/([a-z0-9-]+)\/(\d+)-[^/]+\/(?:record\/)?$/);
  if (issue) {
    const evidence = link('/evidence/?issue=' + issue[1] + '-' + issue[2].padStart(2, '0'), 'Inspect draft checks');
    evidence.className = 'sma-inspect';
    const note = find('div#archive-note');
    const article = find('article.editorial-issue');
    const review = article?.querySelector('.ihead .issue-review, .ihead .ao-review');
    const sources = article?.querySelector('details#sources');
    const list = sources?.querySelector('ul.srclist');
    if (review && list) {
      // The existing AI disclosure stays verbatim, including when scripts are off.
      const summary = document.createElement('div');
      const jump = link('#sources', 'Article sources');
      jump.addEventListener('click', () => { sources.open = true; });
      summary.append(jump, ' · ', sourceMix(list));
      const actions = document.createElement('div');
      actions.className = 'sma-context-links';
      const update = article.querySelector('.sma-update[data-correction]');
      const id = update?.dataset.correction;
      const correction = link(id && /^[a-z0-9-]+$/.test(id) ? '/corrections/#' + id : '/corrections/',
        update ? 'Correction posted' : 'No correction listed');
      actions.append(evidence, link('/about/#how', 'Editorial standards'), correction);
      review.classList.add('sma-context');
      review.prepend(summary);
      const tools = article.querySelector('.issue-tools');
      // The compact opening already supplies a native disclosure for these
      // papers. Enhance its source context without making a nested drawer.
      if (!review.classList.contains('ao-review') && tools && tools.parentElement === review.parentElement) {
        // The byline, source mix, date and correction stay in the open.
        const drawer = document.createElement('details');
        drawer.className = 'reader-papers';
        const label = document.createElement('summary');
        label.textContent = tools.querySelector('a[href*=".pdf"]') ? 'PDF & draft checks' : 'Draft checks & standards';
        if (update) summary.append(' · ', correction);
        review.after(drawer);
        drawer.append(label, actions, tools);
        const plate = article.querySelector('figure.inkplate[data-after]');
        const lens = article.querySelector('figure.lens[data-after]');
        if (plate && lens) {
          const links = document.createElement('div');
          links.className = 'reader-jumps';
          for (const [part, name] of [[plate, 'Illustration'], [lens, 'Visual explainer']]) {
            const fragment = 'passage-' + part.dataset.after;
            if (document.getElementById(fragment)) links.append(link('#' + fragment, name));
          }
          if (links.children.length) drawer.after(links);
        }
      } else review.append(actions);
    } else if (note) note.append(' · ', evidence);
    else find('.issue-tools, .record .lede')?.after(evidence);
  }
  // The historical HTML groups paired URLs into one href. Preserve both whole-page
  // links, without applying an unsupported text fragment to either individual page.
  for (const line of document.querySelectorAll('.cl-src')) {
    const raw = line.querySelector('a[href*=" ; "]')?.getAttribute('href');
    if (!raw) continue;
    const parts = raw.split('#:~:text=')[0].split(/\s+;\s+/);
    if (!parts.every(url => /^https?:\/\//i.test(url))) continue;
    line.replaceChildren();
    parts.forEach((url, i) => {
      if (i) line.append(' · ');
      const item = link(url, 'Source ' + (i + 1) + ' · ' + new URL(url).hostname);
      item.rel = 'noopener';
      line.append(item);
    });
  }
  const tabs = find('.archive nav.tabs'), search = find('.archive .search'), date = find('.archive .sma-date');
  if (tabs && search && date) {
    const filters = document.createElement('div');
    filters.className = 'sma-filters';
    const details = document.createElement('details');
    details.className = 'sma-letters';
    const heading = document.createElement('summary');
    const current = tabs.querySelector('[aria-current]')?.firstChild?.textContent?.trim();
    heading.textContent = current === 'All newsletters' ? 'Browse by newsletter' : 'Choose another newsletter';
    tabs.before(filters, details);
    filters.append(search, date);
    details.append(heading, tabs);
    const mobile = window.matchMedia('(max-width: 780px)');
    details.open = !mobile.matches;
    mobile.addEventListener?.('change', e => {details.open = !e.matches;});
    const input = find('#q');
    if (location.hash === '#q') input.scrollIntoView({block:'center'});
    window.addEventListener('hashchange', () => {if (location.hash === '#q') input.focus();});
  }
  const empty = find('#sma-empty');
  if (empty) empty.append(' ', link('/#brief', 'Build a reading list'));
})();

(() => {
  if (!/\/record\/(?:index.html)?$/.test(location.pathname)) return;
  const map = {"/p/entertainment-culture/16-harry-potter-makes-the-uk-top-ten/record/":{"url":"https://sentfrommyagent.com/corrections/#culture-16","numbers":[43,1,5,7],"context":[1,5,7],"change":"We removed an implication that a scheduled film opening had been confirmed."},"/p/sports/17-the-celtics-won-christmas-by-46/record/":{"url":"https://sentfrommyagent.com/corrections/#sports-17","numbers":[3,14],"context":[],"change":"We removed an inconsistent standings comparison. Miami’s season record remains unconfirmed."},"/p/morning-note/19-a-basis-point-steeper-into-christmas/record/":{"url":"https://sentfrommyagent.com/corrections/#markets-19","numbers":[22],"context":[],"change":"The yield gap widened two basis points, from 17 to 19. We clarified the headline and summary."},"/p/morning-note/05-ten-year-back-under-5/record/":{"url":"https://sentfrommyagent.com/corrections/#markets-05","numbers":[33,59],"context":[],"change":"The October 22 effective rate is retrospective. Its availability by the time shown in the feed is unverified."},"/p/software-update/02-chatgpt-moved-to-gpt-6/record/":{"url":"https://sentfrommyagent.com/corrections/#software-02","numbers":[79,44],"context":[44],"change":"We removed a broad billing instruction from the caption. The dated, plan-specific steps cite check 44."}};
  const notice = map[location.pathname.replace(/index\.html$/, '')];
  if (notice) {
    for (const n of notice.numbers) {
      const row = document.querySelector('#check-' + n + ' .cl-txt');
      if (!row) continue;
      const a = document.createElement('a');
      a.href = notice.url;
      a.className = 'sma-correction-note';
      const context = notice.context.includes(n);
      a.textContent = context ?
        (notice.url.endsWith('#culture-16') ? 'Context · Three checks repeat one audience estimate.' : 'Context · These plan-specific steps are dated.') :
        'Correction · ' + notice.change;
      row.prepend(a);
    }
  }
  // A calculated statement has no verbatim source passage.
  for (const tag of document.querySelectorAll('.cl-pass .kick')) {
    if (tag.textContent.trim() !== 'Checker calculation or inference') continue;
    const source = tag.closest('.cl-txt')?.querySelector('.cl-src');
    const anchors = source?.querySelectorAll('a');
    if (!anchors?.length || !anchors[0].href.includes(':~:text=')) continue;
    const whole = anchors[anchors.length - 1];
    if (whole.href.includes(':~:text=')) whole.href = whole.href.split('#:~:text=')[0];
    whole.removeAttribute('aria-label');
    whole.textContent = 'Open source · ' + new URL(whole.href).hostname;
    source.replaceChildren(whole);
  }
})();


/* Article progress and the next issue. Only this browser holds reading history. */
(() => {
 'use strict';
 const article=document.querySelector('article.editorial-issue');
 if(!article||article.dataset.continuation)return;
 article.dataset.continuation='on';
 const page=location.pathname.replace(/index\.html$/,'');
 const query=q=>article.querySelector(q);
 const make=(tag,cl,txt='')=>{
  const el=document.createElement(tag);el.className=cl;el.textContent=txt;return el
 };
 const a=(url,label,cl='')=>{const e=make('a',cl,label);e.href=url;return e};
 function get(key,base){
  try{const val=JSON.parse(localStorage.getItem('sma:'+key));if(val&&typeof val==='object'&&Array.isArray(val)===Array.isArray(base))return val}catch{}
  return base
 }
 const positions=()=>get('positions',{}),clamp=n=>Math.max(0,Math.min(1,n));
 const old=positions()[page],start=query('.block'),end=query('.issue-evidence')||query('.signoff');
 const bodyPoints=Array.from(article.querySelectorAll('.block [id^="passage-"]'));
 if(start&&end){
  const bar=make('div','sma-meter');bar.setAttribute('aria-hidden','true');document.body.append(bar);
  let pending=null,armed=false,queued=false,timer;
  function sample(){
   queued=false;
   const first=start.getBoundingClientRect().top;
   const last=end.getBoundingClientRect().top;
   const eye=Math.min(96,innerHeight*.15);
   const pct=clamp((eye-first)/Math.max(last-first-innerHeight*.85+eye,1));
   bar.style.transform='scaleX('+pct+')';
   if(!armed)return;
   if(pct<.01){pending=null;return}
   pending={fraction:pct};
   clearTimeout(timer);timer=setTimeout(store,340)
  }
  function store(){
   if(!pending)return;
   const fraction=pending.fraction;
   pending=null;
   const all=positions();
   if(fraction>=.999){
    if(!all[page])return;
    delete all[page]
   } else {
    const eye=Math.min(96,innerHeight*.15);
    let anchor=bodyPoints[0];
    for(const p of bodyPoints){
     const box=p.getBoundingClientRect();
     if(!box.height)continue;
     if(box.top>eye)break;
     anchor=p
    }
    const rect=anchor?.getBoundingClientRect();
    all[page]={id:anchor?.id||'',offset:rect?eye-rect.top:0,fraction,at:Date.now()};
    const keys=Object.keys(all).sort((u,v)=>all[v]?.at-all[u]?.at);
    for(const key of keys.slice(40))delete all[key]
   }
   try{localStorage.setItem('sma:positions',JSON.stringify(all))}catch{}
  }
  function schedule(){if(!queued){queued=true;requestAnimationFrame(sample)}}
  function flush(){if(queued)sample();store()}
  addEventListener('scroll',()=>{armed=true;schedule()},{passive:true});
  addEventListener('resize',schedule,{passive:true});
  addEventListener('pagehide',flush);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
  addEventListener('pageshow',schedule);sample();
  if(old&&Number.isFinite(old.fraction)&&old.fraction>=.01&&old.fraction<.999){
   const jump=make('button','sma-resume','Resume at '+Math.min(99,Math.round(old.fraction*100))+'%');
   jump.type='button';
   const resume=()=>{
    const eye=Math.min(96,innerHeight*.15);
    const p=bodyPoints.find(el=>el.id===old.id);
    const first=start.getBoundingClientRect().top;
    const dist=end.getBoundingClientRect().top-first-innerHeight*.85+eye;
    const at=first-eye+old.fraction*dist;
    const pinpoint=p?p.getBoundingClientRect().top-eye+Number(old.offset):NaN;
    const target=Number.isFinite(pinpoint)&&Math.abs(pinpoint-at)<innerHeight*.7?pinpoint:at;
    if(p){p.tabIndex=-1;p.focus({preventScroll:true})}
    scrollBy({top:target,behavior:'instant'});
   };
   jump.addEventListener('click',resume);
   query('.ihead .sma-actions')?.prepend(jump);
   if(location.hash==='#resume'){
    const go=()=>document.fonts.ready.then(()=>{if(location.hash==='#resume'&&scrollY<2)resume()});
    if(document.readyState==='complete')go();else addEventListener('load',go,{once:true})
   }
  }
 }
 const target=query('.sma-featured')||query('.pager');
 if(!target)return;
 function cards(){
  if(typeof library==='undefined'||!Array.isArray(library))return;
  const path=r=>'/'+r[4];
  const current=library.find(r=>path(r)===page);
  if(!current)return;
  const titles={'do-not-disturb':'Do Not Disturb','predictive-text':'Predictive Text','morning-note-ai':'Morning Note · AI','software-update':'Software Update','sports':'Sports','entertainment-culture':'Entertainment & Culture'};
  const groups=r=>r[0]==='sports'?'Sports':r[0]==='entertainment-culture'?'Culture':'AI';
  const opened=new Set(get('opened',[])),selected=new Set(get('topics',[]));
  const saved=new Set(get('reading',[])),canonical=r=>'https://sentfrommyagent.com'+path(r);
  const available=library.filter(r=>Object.prototype.hasOwnProperty.call(titles,r[0])&&path(r)!==page&&/^p\/[a-z-]+\/[a-z0-9-]+\/$/.test(r[4]));
  if(!available.length)return;
  const rank=r=>(!opened.has(path(r))?64:0)+(r[0]===current[0]?32:0)+(selected.has(groups(r))?16:0)+(saved.has(canonical(r))?8:0)+(groups(r)===groups(current)?4:0);
  const artByPath={};
  const latest=available.reduce((d,r)=>r[2]>d?r[2]:d,current[2]);
  const fresh=available.filter(r=>r[2]===latest);
  if(!fresh.length)return;
  fresh.sort((x,y)=>rank(y)-rank(x));
  const first=fresh[0];
  const rest=fresh.slice(1);
  const other=rest.find(r=>groups(r)!==groups(first)&&!opened.has(path(r)))
    ||rest.find(r=>groups(r)!==groups(first))||rest.find(r=>!opened.has(path(r)))||rest[0];
  const section=make('section','sma-tail');
  section.setAttribute('aria-label','Continue reading');
  const head=make('div','sma-tail-head');
  head.append(make('h2','','Read next'),a('/saved/','Saved stories →'));
  section.append(head);
  const slots=make('div','sma-tail-slots');
  const used=new Set();
  for(const r of [first,other].filter(Boolean)){
   const u=path(r);used.add(u);
   const card=make('div','sma-tail-card');
   const tag=make('span','sma-tail-tag',titles[r[0]]);
   tag.dataset.topic=groups(r);
   const meta=make('div','sma-tail-meta');
   const date=new Date(r[2]+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
   meta.append(tag,make('span','',date+' · '+r[6]+' min'));
   const heading=make('h3','');
   heading.append(a(u,r[3]));
   const foot=make('div','sma-tail-bottom');
   const pos=positions()[u];
   const inProgress=pos?.fraction>0&&pos.fraction<1;
   const btn=a(u+(inProgress?'#resume':''),inProgress?'Resume →':opened.has(u)?'Read again →':'Read story →');
   foot.append(btn);
   const flag=make('a','sma-tail-saved','Saved');
   flag.href='/saved/';flag.hidden=!saved.has(canonical(r));foot.append(flag);
   const update=()=>{flag.hidden=!get('reading',[]).includes(canonical(r))};
   addEventListener('pageshow',update);addEventListener('storage',update);
   if(artByPath[u]){
    const thumb=make('img','flow-mini');
    thumb.width=240;thumb.height=160;thumb.alt='';thumb.loading='lazy';
    thumb.src=artByPath[u];card.classList.add('flow-art');card.append(thumb);
   }
   card.append(meta,heading,foot);slots.append(card)
  }
  section.append(slots);target.before(section);
  query('.sma-featured')?.remove();
  const pager=query('.pager');
  if(pager){
   for(const l of pager.querySelectorAll('a'))if(used.has(l.pathname))l.remove();
   if(!pager.querySelector('a'))pager.remove()
  }
  const nav=make('nav','sma-tail-exit');
  nav.setAttribute('aria-label','Explore more');
  nav.append(a('/','Today'),a('/edition/','My edition'),a('/play/','Play the daily quiz →'));
  article.append(nav)
 }
 if(typeof library!=='undefined')cards();
 else {
  const script=make('script','');script.src='/assets/sma/catalog.js';script.async=true;
  script.onload=cards;document.head.append(script)
 }
})();

/* Art stays readable without scripts. Add an accessible magnifier and two small experiments. */
(() => {
 const art=document.querySelector('.inkplate');
 if (art && typeof HTMLDialogElement!=='undefined' && HTMLDialogElement.prototype.showModal) {
   const pic=art.querySelector('img'), label=art.querySelector('figcaption');
   const open=document.createElement('button'), dialog=document.createElement('dialog'), close=document.createElement('button');
   dialog.className='ink-zoom';dialog.setAttribute('aria-label','Enlarged illustration');
   open.type=close.type='button';open.setAttribute('aria-label','Enlarge illustration. '+pic.alt);
   close.textContent='Close ×';
   const large=pic.cloneNode();large.loading='eager';large.removeAttribute('height');
   dialog.append(close,large,label.cloneNode(true));document.body.append(dialog);
   pic.before(open);open.append(pic);
   open.addEventListener('click',()=>dialog.showModal());
   close.addEventListener('click',()=>dialog.close());
   dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
   dialog.addEventListener('close',()=>open.focus({preventScroll:true}));
 }
 const lens=document.querySelector('.lens-invite,.lens-field');
 if(!lens)return;
 const field=lens.classList.contains('lens-field');
 const block=document.createElement('div'),button=document.createElement('button'),result=document.createElement('output');
 block.className='lens-demo';button.type='button';result.setAttribute('aria-live','polite');
 if(field){
   button.textContent='Show starting positions';
   button.setAttribute('aria-pressed','false');
   button.addEventListener('click',()=>{
     const start=button.getAttribute('aria-pressed')!=='true';
     button.setAttribute('aria-pressed',String(start));
     button.textContent=start?'Show drive lengths':'Show starting positions';
     lens.querySelectorAll('.drive').forEach((row,i)=>{
       const y=[75,96][i];
       row.querySelector('a').textContent=start?'Own '+(100-y)+'-yard line':y+' yards';
       row.querySelector('i').style.width=(start?100-y:y)+'%';
       row.querySelector('i').style.marginLeft=start?'0':'auto';
     });
     result.textContent=start?'The second drive began 21 yards farther from the goal line and took just one more play.':'Utah took both drives to the end zone.';
   });
 }else{
   const edit=document.createElement('button');edit.type='button';
   button.textContent='Restore earlier version';edit.textContent='Copy address only';
   block.append(button,edit);
   button.addEventListener('click',()=>{result.textContent='Right restaurant, 7 p.m. Your guests arrive an hour early.';});
   edit.addEventListener('click',()=>{result.textContent='Right restaurant, 8 p.m. The new time stays on the invitation.';});
   result.textContent='Try an edit in this example.';
 }
 if(field)block.append(button);
 block.append(result);lens.querySelector('.lens-credit').before(block);
})();


;(() => {
 'use strict';
 for (const group of document.querySelectorAll('.sma-follow .sma-actions')){
   const rss=group.querySelector('a[href$="/feed.xml"]');
   const detail=group.querySelector('a[href^="/subscribe/#"]');
   if(!rss||!detail||rss.origin!==location.origin)continue;
   const button=document.createElement('button');
   button.type='button';button.className='feed-direct';
   button.textContent='Copy feed address';button.setAttribute('aria-live','polite');
   detail.replaceWith(button);
   let timer;
   button.addEventListener('click',async()=>{
     try{
       await navigator.clipboard.writeText(rss.href);
       button.textContent='Feed address copied';
       clearTimeout(timer);
       timer=setTimeout(()=>button.textContent='Copy feed address',3000)
     }catch{
       const field=document.createElement('input');
       field.type='url';field.readOnly=true;field.value=rss.href;
       field.setAttribute('aria-label','RSS feed address');
       button.replaceWith(field);field.focus();field.select();
     }
   })
 }
})();

/* One reading list across the daily reader, World quick read and archived issues. */
;(() => {
  'use strict';
  if (window.smaBookmarks) return;
  const find = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const node = (name, text = '', cls = '') => {
    const el = document.createElement(name);
    el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const origin = 'https://sentfrommyagent.com';
  const keys = ['sma:reading', 'sma:saved-world'];
  const controls = 'button[data-save-path],button[data-book],button[data-mark]';

  // The two existing keys stay compatible with older pages and My edition's reset.
  // Compare stable local paths only. Links are built from the published index below.
  function path(value) {
    if (typeof value !== 'string') return '';
    try {
      const url = new URL(value, origin);
      if (url.origin !== origin && url.origin !== location.origin) return '';
      const route = url.pathname.replace(/index\.html$/, '');
      if(/^\/us\/\d{4}-\d{2}-\d{2}\/$/.test(route))return route;
      if(route==='/us/')return ['#jobs','#policy'].includes(url.hash) ? route+url.hash : '/#us';
      if (/^\/editions\/illustrated\/(?:[a-z0-9-]+\/)?$/.test(route) && /^#note-[a-z-]+$/.test(url.hash)) return route + url.hash;
      if (/^\/editions\/illustrated\/[a-z0-9-]+\/$/.test(route)) return route;
      const feature = route.match(/^\/features\/([a-z0-9-]+)\/$/);
      if (feature) return '/#' + feature[1];
      if (/^\/p\/[a-z0-9-]+\/[a-z0-9-]+\/$/.test(route)) return route;
      const anchor = route + url.hash;
      return /^\/(?:world\/|editions\/new-york-life\/)?#[a-z0-9-]+$/.test(anchor) ? anchor : '';
    } catch { return ''; }
  }
  const target = button => path(button.dataset.savePath || button.dataset.book || button.dataset.mark);
  // A World translation is a view of the same bookmark. Compare path() above,
  // but keep the selected edition in its supported URL when saving or undoing.
  function edition(route, lang) {
    if (!route.startsWith('/world/#')) return route;
    const code = lang === 'pt-BR' ? 'pt' : lang;
    return code === 'es' || code === 'pt' ? route.replace('/world/#', '/world/?lang=' + code + '#') : route;
  }
  function read() {
    const lists = keys.map(key => {
      const values = JSON.parse(localStorage.getItem(key) ?? '[]');
      if (!Array.isArray(values)) throw Error('Unsupported bookmark data');
      return values;
    });
    const saved = new Set(), languages = new Map();
    for (const value of lists.flat()) {
      const route = path(value);
      if (!route) continue;
      saved.add(route);
      if (route.startsWith('/world/#')) {
        const lang = new URL(value, origin).searchParams.get('lang');
        if (lang === 'es' || lang === 'pt') languages.set(route, lang);
      }
    }
    return {lists, saved, languages};
  }
  let saved = new Set(), languages = new Map(), available = true, timeout;
  function say(message) {
    const note = find('#note') || find('#sma-feedback');
    if (!note) return;
    clearTimeout(timeout);
    note.textContent = message;
    note.classList.add('show');
    timeout = setTimeout(() => note.classList.remove('show'), 3000);
  }
  function change(paths, add, button, lang) {
    // Always re-read before changing a set. A restored page can have stale state.
    try {
      const current = read();
      const next = current.lists.map(list => list.slice());
      for (const route of new Set(paths.map(path))) {
        if (!route) continue;
        if (!add) {
          for (let n = 0; n < next.length; n++) next[n] = next[n].filter(value => path(value) !== route);
        } else if (!current.saved.has(route)) {
          const index = route.startsWith('/world/#') ? 1 : 0;
          next[index].push(route.startsWith('/p/') ? origin + route : edition(route, lang));
        }
      }
      next.forEach((list, n) => {
        if (list.length !== current.lists[n].length) localStorage.setItem(keys[n], JSON.stringify(list));
      });
    } catch {
      refresh();
      if (button?.hasAttribute('data-hold')) button.querySelector('span').textContent = 'Unavailable';
      else say('Couldn’t update saved stories. Use your browser’s bookmark instead.');
      return false;
    }
    if(add && paths.length>1){
      try{localStorage.setItem('sma:order',JSON.stringify(paths.map(path)))}catch{}
    }
    refresh();
    if (!find('#library') && !button?.hasAttribute('data-hold')) {
      say(add ? (paths.length > 1 ? 'Stories saved in this browser.' : 'Saved in this browser.') : 'Removed from saved stories.');
    }
    return true;
  }

  function sync(button) {
    const on = saved.has(target(button));
    const title = button.closest('.wire article')?.querySelector('h2 a')?.textContent ||
      button.dataset.title || find('h1')?.textContent;
    const label = button.querySelector('span');
    button.hidden = false;
    button.setAttribute('aria-pressed', String(on));
    button.title = on ? 'Remove from saved stories' : 'Save for later';
    if (label) label.textContent = on ? 'Saved' : 'Save';
    button.setAttribute('aria-label', (on ? 'Saved · Remove' : 'Save') + (title ? ' · ' + title : ''));
  }

  // Daily articles already have their own source, share and planning actions.
  // Add a separate bookmark next to those controls without changing their targets.
  function addControl(container, route, title) {
    if (!container || container.querySelector(controls)) return;
    const button = node('button', '', 'lib-save');
    button.type = 'button';
    button.dataset.savePath = route;
    button.dataset.title = title;
    const icon = find('.saved svg');
    if (icon) button.append(icon.cloneNode(true));
    button.append(node('span', 'Save'));
    const share = container.querySelector('[data-share]');
    if (share) {
      const actions = node('span', '', 'lib-actions');
      share.before(actions);
      actions.append(button, share);
    } else container.append(button);
  }
  for (const article of all('#mix article[data-path], .ny-item, .wire article[id], .essay[id]')) {
    const route = article.dataset.path || (article.matches('.ny-item') ? '/editions/new-york-life/#' :
      article.matches('.essay') ? '/#' : '/world/#') + article.id;
    const heading = article.querySelector('h2,h3');
    const container = article.querySelector('.ny-controls,.wirefoot,.essay-top') || article;
    if (heading) addControl(container, route, heading.textContent);
  }
  for (const article of all('.national #jobs,.national #policy')) {
    addControl(article, '/us/#' + article.id, article.querySelector('h3').textContent);
  }
  const mast=find('#us .us-mast');
  addControl(mast,mast?.dataset?.national || '/#us', 'The U.S. Brief');
  document.addEventListener('click', e => {
    const button = e.target.closest(controls);
    if (button) {
      const route = target(button);
      const lang = button.hasAttribute('data-hold') ? find('#cardhere')?.lang :
        button.closest('.wire article')?.querySelector('h2 a')?.lang;
      if (route) change([route], button.getAttribute('aria-pressed') !== 'true', button, lang);
    } else if (e.target.closest('[data-language]')) {
      all('.wire .lib-save').forEach(sync);
    }
  });
  window.smaBookmarks = {sync, addAll: paths => change(paths, true)};
  let render = () => {};
  function refresh() {
    try { ({saved, languages} = read()); available = true; }
    catch { saved = new Set(); languages = new Map(); available = false; }
    const label = 'Saved stories' + (saved.size ? ' (' + saved.size + ')' : '');
    for (const count of all('[data-save-count]')) count.textContent = saved.size ? String(saved.size) : '';
    for (const a of all('.saved, .sma-saved')) {
      a.classList.toggle(a.matches('.saved') ? 'on' : 'sma-has', !!saved.size);
      a.setAttribute('aria-label', label);
      a.title = label;
    }
    for (const a of all('.mygrid aside a[href="/saved/"]')) {
      if (a.firstChild?.nodeType === 3) a.firstChild.textContent = label + ' ';
    }
    all(controls).forEach(sync);
    render();
  }

  // Only /saved/ has a catalog. No reader history, searches or IDs leave this page.
  function mount() {
    const catalog = JSON.parse(find('#lib-catalog').textContent);
    const list = find('.lib-list'), search = find('#lib-search'), section = find('#lib-section');
    const summary = find('#lib-count'), reset = find('#lib-reset');
    const bar = find('.lib-undo'), undo = find('#lib-undo');
    const dates = new Intl.DateTimeFormat('en-US', {month: 'short', day: 'numeric', year: 'numeric'});
    const fold = text => text.normalize('NFD').toLowerCase().replace(/\p{M}/gu, '').replace(/[‘’']/g, '');
    let removed = null, at = 0;
    for (const item of catalog) {
      item.route = path(item.path);
      item.search = fold([item.title, item.subtitle, item.label, item.group, item.source, item.date].join(' '));
    }
    function link(href, title) {
      const a = node('a', title);
      a.href = href;
      return a;
    }
    function dismiss() {
      bar.hidden = true;
      removed = null;
      bar.querySelector('span').textContent = '';
    }
    function focusList() {
      const buttons = all('.lib-list button');
      (buttons[Math.min(buttons.length - 1, at)] || (find('#lib-none').hidden ? reset : find('#lib-none a')))?.focus();
    }
    function row(item, index, positions) {
      const li = node('li'), meta = node('div', '', 'lib-meta'), body = node('div');
      const stamp = node('time', dates.format(new Date(item.date + 'T12:00:00')));
      stamp.dateTime = item.date;
      meta.append(node('b', item.label));
      if (item.source) meta.append(node('span', item.source + ' · '));
      meta.append(stamp);
      if (item.minutes) meta.append(' · ' + item.minutes + ' min');
      const title = node('h2');
      const lang = languages.get(item.route);
      title.append(link(item.path==='/#us' ? '/us/#prices' : edition(item.path, lang), item.title));
      body.append(title);
      if (item.subtitle) body.append(node('p', item.subtitle));
      if (item.correction) body.append(link(item.correction, 'Read correction →'));
      const progress = positions?.[item.path]?.fraction;
      if (item.minutes && Number.isFinite(progress) && progress >= .01 && progress < .999) {
        body.append(link(item.path + '#resume', 'Resume at ' + Math.min(99, Math.round(progress * 100)) + '% →'));
      }
      const remove = node('button', 'Remove', 'lib-remove');
      remove.type = 'button';
      remove.setAttribute('aria-label', 'Remove ' + item.title + ' from saved stories');
      remove.onclick = () => {
        at = index;
        if (!change([item.route], false)) return focusList();
        removed = {...item, lang};
        bar.hidden = false;
        bar.querySelector('span').textContent = 'Removed “' + item.title + '”';
        undo.focus({preventScroll: true});
      };
      li.append(meta, body, remove);
      return li;
    }
    function display() {
      if (!available || (removed && saved.has(removed.route))) dismiss();
      const items = catalog.filter(item => saved.has(item.route));
      let order=[];
      try{const value=JSON.parse(localStorage.getItem('sma:order'));if(Array.isArray(value))order=value}catch{}
      const rank=r=>order.includes(r.route)?order.indexOf(r.route):order.length;
      items.sort((a,b)=>rank(a)-rank(b));
      find('#lib-order').textContent=items.some(r=>order.includes(r.route))?'Last saved list first':'By story date, newest first';
      const previous = section.value;
      // Keep the selected section even after its last result is removed. Undo
      // must land on the restored story, without changing the reader's filters.
      const groups = new Set(items.map(item => item.group));
      if (previous) groups.add(previous);
      const sorted = [...groups].sort();
      if (section.options.length !== sorted.length + 1 ||
          sorted.some((group, n) => section.options[n+1].value !== group)) {
        const first = node('option', 'All sections');
        first.value = '';
        section.replaceChildren(first, ...sorted.map(group => node('option', group)));
        section.value = previous;
      }
      const words = fold(search.value.trim()).split(/\s+/);
      const matches = items.filter(item => (!section.value || item.group === section.value) &&
        words.every(word => item.search.includes(word)));
      const active = !!(section.value || search.value.trim());
      find('.lib-tools').hidden = !items.length;
      find('#lib-blocked').hidden = available;
      find('#lib-none').hidden = !available || !!items.length;
      find('#lib-order').hidden = matches.length < 2;
      reset.hidden = !active;
      const count = items.length + (items.length === 1 ? ' story' : ' stories');
      summary.textContent = !items.length ? '' : active ? matches.length + ' of ' + count : count;
      let positions;
      try { positions = JSON.parse(localStorage.getItem('sma:positions')); } catch {}
      list.replaceChildren(...matches.map((item, i) => row(item, i, positions)));
    }
    search.oninput = section.onchange = display;
    reset.onclick = () => { search.value = section.value = ''; display(); search.focus(); };
    undo.onclick = () => {
      if (!removed || !change([removed.route], true, null, removed.lang)) return;
      dismiss();
      focusList();
    };
    find('#lib-dismiss').onclick = () => { dismiss(); focusList(); };
    window.addEventListener('pagehide', dismiss);
    window.addEventListener('storage', e => {
      if (e.key === null || (keys.includes(e.key) && e.newValue === null)) dismiss();
    });
    return display;
  }
  if (find('#lib-catalog')) render = mount();
  refresh();
  window.addEventListener('pageshow', refresh);
  window.addEventListener('storage', e => {
    if (e.key == null || e.key==='sma:order' || keys.includes(e.key) || (e.key === 'sma:positions' && find('#library'))) refresh();
  });
})();


/* Local search downloads the same public index for every query. No text is sent. */
;(() => {
  'use strict';
  const find = s => document.querySelector(s);
  const node = (tag, copy = '') => {
    const el = document.createElement(tag);
    el.textContent = copy;
    return el;
  };
  function restore() {
    if (location.pathname !== '/') return;
    if (location.hash==='#us'){location.replace('/us/');return}
    if (['#freedoms-eve', '#beneath-broadway', '#last-seat'].includes(location.hash)) {
      location.replace('/features/' + location.hash.slice(1) + '/');
    } else if (/^#story-[a-f0-9]{10}$/.test(location.hash) && !document.getElementById(location.hash.slice(1))) {
      location.replace('/world/' + location.hash);
    } else if (location.hash === '#pass') {
      const wrap = find('.press-share');
      if (wrap) {
        wrap.open = true;
        requestAnimationFrame(() => find('#pass').scrollIntoView({block:'start'}));
      }
    }
  }
  restore();
  addEventListener('hashchange',restore);
  find('.mixlink')?.addEventListener('click', () => {
    const wrap = find('.press-share');
    if (wrap) wrap.open = true;
  });
  const menu=find('#sma-nav');
  if(menu){
    const button=find('#sma-toggle');
    button?.addEventListener('click',()=>{if(menu.hasAttribute('data-open'))menu.querySelector('a')?.focus({preventScroll:true})});
    document.addEventListener('focusin',event=>{
      if(menu.hasAttribute('data-open')&&!menu.contains(event.target)&&event.target!==button)button?.click();
    });
  }
  if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;
  const toggle = find('.press-find, .sma-controls a[href="/archive/#q"]');
  if (!toggle) return;
  toggle.setAttribute('aria-label','Search the publication');
  toggle.setAttribute('aria-haspopup','dialog');
  const normalize = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f.'’]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const modal = node('dialog');
  modal.className = 'press-search';
  modal.setAttribute('aria-labelledby','press-caption');
  const header = node('div'), label = node('label','Search the publication'), dismiss = node('button','Close');
  label.htmlFor = 'press-field'; label.id = 'press-caption';
  dismiss.type = 'button';
  header.append(label,dismiss);
  const q = node('input'), count = node('p'), list = node('ol'), end = node('div');
  q.id = 'press-field'; q.type = 'search'; q.maxLength = 160; q.autocomplete = 'off';
  q.placeholder = 'Title, date, place or subject';
  count.setAttribute('role','status');
  const extras = [['/archive/','Issue archive'],['/evidence/','Search draft checks'],['/corrections/','Corrections']];
  for (const [url,text] of extras) {
    const link = node('a',text);
    link.href = url;
    end.append(link);
  }
  modal.append(header, q, count, list, end);
  document.body.append(modal);
  let rows, request;
  const stamp = iso => new Date(iso+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
  const shortcuts=[
    ['/us/','U.S. Brief','Prices, jobs and public policy','us|u s|united states|national|economy|us brief|u s brief|america|us news|domestic'],
    ['/us/#prices','U.S. Brief · Prices','Groceries, gas and household costs','inflation|prices|cost of living|groceries|gasoline|cpi|consumer prices|grocery prices'],
    ['/us/#jobs','U.S. Brief · Jobs','Employment and the labor market','jobs|job|employment|unemployment|hiring|labor|payrolls'],
    ['/us/#policy','U.S. Brief · Public policy','Public programs and eligibility','public policy|policy|passport|passports|government'],
    ['/us/2027-01-01/','What Congress was told about the U.S. strikes in Cuba','U.S. Brief · Jan 1, 2027','cuba|havana|cuba strikes'],
    ['/ai/','AI & Tech','Choose an AI story by what you need','ai|a i|tech|ai tech|artificial intelligence|technology|ai and tech'],
    ['/p/morning-note-ai/','Morning Note · AI','Practical AI','morning|morning note|morning note ai|practical ai'],
    ['/p/morning-note/','Morning Note · Markets','Archived issues only','morning note markets|markets'],
    ['/p/entertainment-culture/','Culture','Music, books and the arts','culture|entertainment|pop culture'],
    ['/p/sports/','Sports','Games and storylines','sports|sport'],
    ['/world/','World','International news','world|international|world news'],
    ['/editions/new-york-life/','New York Life','City stories and places to go','ny|nyc|new york|new york city|new york life'],
    ['/editions/','Newsletters','Browse all six letters','newsletters|newsletter|letters'],
    ['/editions/illustrated/','Illustrated stories','Visual reporting and essays','illustrated|drawings|illustrations'],
    ['/features/last-seat/','Business decisions','Who gets the last seat?','business|business decisions'],
    ['/play/','Daily quiz','Play today’s quiz','quiz|game|play']
  ].map(([path,title,label,keys])=>({path,title,label,keys:keys.split('|')}));
  function matches() {
    if (!rows) return;
    const terms = normalize(q.value).split(' ').filter(Boolean).map(t=>t==='tobaco'?'tobacco':t);
    const phrase=terms.join(' ');
    const found=rows.filter(r=>terms.every(t=>t.length<3?r.words.has(t):r.index.includes(t)));
    if(phrase){
      const value=r=>r.name===phrase?5:r.format===phrase?4:r.name.includes(phrase)?3:terms.every(t=>r.words.has(t))?2:1;
      found.sort((a,b)=>value(b)-value(a)||b.date.localeCompare(a.date));
      const pinned=shortcuts.filter(row=>row.keys.includes(phrase));
      for(const row of pinned.reverse()) found.unshift(row);
    }
    list.replaceChildren();
    const seen = new Set();
    const hits = terms.length ? found.filter(r=>!seen.has(r.path)&&seen.add(r.path)) : found.filter(r => !seen.has(r.group) && seen.add(r.group));
    count.textContent = !terms.length ? 'Browse the latest in each section' :
       hits.length ? hits.length+' '+(hits.length===1?'result':'results') : 'No matches. Try a shorter title, a place or a month.';
    const frag = document.createDocumentFragment();
    for (const row of hits) {
      const item = node('li'), a = node('a');
      a.href = row.path==='/#us'?'/us/#prices':row.path;
      a.append(node('small', row.label+(row.date?'  ·  '+stamp(row.date):'')),node('strong',row.title));
      if (row.correction) a.append(node('small','Correction on file'));
      item.append(a);
      frag.append(item);
    }
    list.append(frag);
    list.scrollTop=0;
  }
  async function open() {
    if (modal.open) return;
    modal.showModal();
    q.focus();
    q.select();
    if (rows) return matches();
    count.textContent = 'Loading the index…';
    try {
      request ||= fetch('/assets/sma/search.json',{credentials:'omit',cache:'no-cache'}).then(r => {
        if (!r.ok) throw Error('Search');
        return r.json();
      });
      const data = await request;
      rows = data.filter(r=>/^\/(?!\/)/.test(r.path) && !r.path.includes('\\')).map(r=>({
        ...r, index:normalize([r.title,r.label,r.subtitle,r.date,stamp(r.date),r.group,r.source,r.keywords].join(' '))
      }));
      for(const row of rows){
        row.name=normalize(row.title);row.format=normalize(row.label);
        row.words=new Set(row.index.split(' '));
      }
      matches();
    } catch {
      request = null;
      count.textContent = 'Search is unavailable. Browse the archive below or reopen to try again.';
    }
  }
  find('.search-wide')?.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    q.value=find('#q')?.value||'';
    open();
  });
  toggle.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); open();
  });
  document.addEventListener('keydown', e => {
    if (e.key!=='/' || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented ||
        e.target.closest('dialog,input,select,textarea,[contenteditable]') || find('dialog[open]')) return;
    if (find('#audit input') || find('input#q')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    open();
  },true);
  q.addEventListener('input',matches);
  q.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown') {e.preventDefault();list.querySelector('a')?.focus()}
    if(e.key==='Enter'&&!e.isComposing) list.querySelector('a')?.click();
  });
  dismiss.addEventListener('click',()=>modal.close());
  // Store search context on the departing entry only. Do not put the query
  // in the URL or the site's saved data. Consume it when the reader returns.
  modal.addEventListener('click',e=>{
    const link=e.target.closest('a');
    if(!link||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    if(list.contains(link)&&link.href!==location.href){
      try{history.replaceState({...history.state,smaReturn:{query:q.value,top:list.scrollTop}},'')}catch{}
    }
    modal.close();
  });
  async function returnToResults(){
    const state=history.state;
    if(typeof state?.smaReturn?.query!=='string'||modal.open)return;
    const {smaReturn,...rest}=state;
    try{history.replaceState(rest,'')}catch{}
    q.value=smaReturn.query;
    await open();
    list.scrollTop=smaReturn.top;
  }
  addEventListener('pageshow',returnToResults);
  addEventListener('popstate',returnToResults);
})();


// Rejoin a timed list on this tab. Only allow local public story destinations.
;(()=>{
  const valid=path=>typeof path==='string'&&/^\/(?:us\/(?:\d{4}-\d{2}-\d{2}\/|#prices)?|p\/[a-z0-9-]+\/[a-z0-9-]+\/|features\/[a-z0-9-]+\/|world\/#story-[a-f0-9]{10}|editions\/(?:new-york-life\/#|illustrated\/)[a-z0-9-]+\/?)$/.test(path);
  function next(){
    document.querySelectorAll('.plan-step').forEach(n=>n.remove());
    let route;
    try{route=JSON.parse(sessionStorage.getItem('sma:route'))}catch{return}
    if(!(route?.until>Date.now())||!Array.isArray(route.pages)||!route.pages.every(valid))return;
    const anchored=(location.pathname==='/us/'&&location.hash==='#prices')||['/world/','/editions/new-york-life/'].includes(location.pathname);
    const path=location.pathname+(anchored?location.hash:'');
    const index=route.pages.indexOf(path);
    if(index<0)return;
    const links=()=>{
      const nav=document.createElement('nav');
      nav.className='plan-step';
      nav.setAttribute('aria-label','Your reading list');
      const back=document.createElement('a');
      back.href='/#brief';
      back.textContent='Reading list · '+(index+1)+' of '+route.pages.length;
      nav.append(back);
      if(index+1<route.pages.length){
        const a=document.createElement('a');
        a.href=route.pages[index+1];a.textContent='Next story →';nav.append(a)
      }
      return nav
    };
    if(anchored)document.getElementById(location.hash.slice(1))?.append(links());
    else{
      document.querySelector('header.paper-nav')?.after(links());
      const body=document.querySelector('article.issue .flow-related,.national .us-next,.feature-more');
      if(body)body.before(links());
    }
  }
  next();
  addEventListener('hashchange',next);
  addEventListener('pageshow',next);
})();


;(() => {
  if (!location.pathname.startsWith('/p/')) return;
  const item = {"/p/do-not-disturb/09-one-agent-fails-its-boss-can-finish/":["One agent fails. Its boss can finish.","passage-15","Collecting a result answers a narrow question about the assignment. It gives the person preparing the caption something to examine. Whether the evidence is any good requires a look inside the answer.","<aside id=\"note-chairs\" class=\"folio\" aria-labelledby=\"caption-chairs\">\n    <div class=\"folio-line\"><span>In the margins</span><small>Fictional continuation</small></div>\n    <h2 id=\"caption-chairs\">Who gets a name on the wall?</h2>\n    <div class=\"folio-text\">At a neighborhood exhibit, two of the three women in a photograph have been identified. A list names five women who brought folding chairs. At the opening, a visitor recognizes the woman in the middle as her aunt.</div>\n    <figure><img class=\"folio-plate\" src=\"/assets/sma/art/chairs.svg\" width=\"336\" height=\"132\" loading=\"lazy\" alt=\"Three folding chairs on library steps. The middle chair marks the woman whose identity is still being researched.\"><figcaption>AI illustration · AI-written companion</figcaption></figure>\n    <details><summary>Would you change the caption tonight?</summary><div class=\"folio-text\">I’d leave the caption open tonight and pull up a chair. Which detail gave her aunt away? Is there a family print with a name on the back? With permission, I’d record the identification in the visitor’s own words. The library can credit a niece for what she remembers while it keeps looking for a second record.</div></details>\n    <div class=\"folio-links\"><a href=\"/p/do-not-disturb/09-one-agent-fails-its-boss-can-finish/#passage-14\">Original passage</a><a href=\"https://api.github.com/repos/openai/openai-agents-python/releases/482137177\">Source for the story</a><a href=\"/editions/illustrated/#margins\">More drawings</a></div>\n    </aside>"],"/p/sports/18-utah-wins-the-fiesta-bowl-35-18/":["Utah wins the Fiesta Bowl, 35–18.","passage-4","Darian Mensah found Daylyn Upshaw for a 42-yard touchdown and ran in the two-point conversion. With 13:33 left, Miami was back within three. Utah answered on its next possession. Wayshawn Parker, who had scored from 85 yards out in the first half, ran in another from 19.","<aside id=\"note-field\" class=\"folio\" aria-labelledby=\"caption-field\">\n    <div class=\"folio-line\"><span>In the margins</span><small>Ground covered · Yards per drive</small></div>\n    <h2 id=\"caption-field\">Take away the two touchdown passes</h2>\n    <div class=\"folio-text\">Put the two third-quarter drives side by side. Utah finished the first with a one-yard pass and the second with a 20-yard pass. Rewind each drive by one play.</div>\n    <figure><img class=\"folio-plate\" src=\"/assets/sma/art/field.svg\" width=\"336\" height=\"132\" loading=\"lazy\" alt=\"On a common 100-yard scale, Utah covered 74 yards then 1, and 76 yards then 20. The last segment in each row is the touchdown.\"><figcaption>AI illustration · AI-written companion</figcaption></figure>\n    <details><summary>How much farther had Utah moved the ball on the second drive?</summary><div class=\"folio-text\">Two yards in ground covered. From the starting position to the line of scrimmage for the scoring play, the ball had moved 74 yards and 76 yards. The difference between the two touchdown passes accounts for 19 of the 21 extra yards on the longer drive. This measures field position. A penalty can move the ball, too.</div></details>\n    <div class=\"folio-links\"><a href=\"/p/sports/18-utah-wins-the-fiesta-bowl-35-18/#passage-3\">Original passage</a><a href=\"https://miamihurricanes.com/news/2026/12/30/no-7-miami-falls-to-no-2-utah-in-fiesta-bowl\">Source for the story</a><a href=\"/editions/illustrated/#margins\">More drawings</a></div>\n    </aside>"],"/p/entertainment-culture/17-nick-park-receives-a-knighthood/":["Nick Park receives a knighthood.","passage-9","Try it with someone at home. Pick a chore they’d happily give up. Give yourself a minute to draw the most elaborate machine you can imagine to do it for them. Then hand them the pen and ask where it breaks.","<aside id=\"note-peas\" class=\"folio\" aria-labelledby=\"caption-peas\">\n    <div class=\"folio-line\"><span>In the margins</span><small>Imagined supper · A new example</small></div>\n    <h2 id=\"caption-peas\">The little bowl that beat the machine</h2>\n    <div class=\"folio-text\">At our imaginary supper table, the peas have been pushed to the very edge of the plate. An inventor arrives with a bottle that can make them taste like anything. The child at the table asks for a little bowl.</div>\n    <figure><img class=\"folio-plate\" src=\"/assets/sma/art/peas.svg\" width=\"336\" height=\"132\" loading=\"lazy\" alt=\"A spoon tips peas onto rice. Beside it, a small bowl holds the peas separately.\"><figcaption>AI illustration · AI-written companion</figcaption></figure>\n    <details><summary>What did the inventor miss?</summary><div class=\"folio-text\">She likes peas. She just can’t stand the way they roll into the rice. Give her the bowl and watch what happens at supper tomorrow. There’s a whole design interview in the inch of bare china she left between the two foods.</div></details>\n    <div class=\"folio-links\"><a href=\"/p/entertainment-culture/17-nick-park-receives-a-knighthood/#passage-5\">Original passage</a><a href=\"https://www.gov.uk/government/news/cracking-ideas-amongst-uks-young-people\">Source for the story</a><a href=\"/editions/illustrated/#margins\">More drawings</a></div>\n    </aside>"],"/p/predictive-text/07-openclaw-fixes-false-success-reports/":["OpenClaw fixes false success reports.","passage-14","If the screen still shows yesterday’s program, find out whether the theater’s request was refused or the display is waiting to refresh. Sending a second request won’t settle that distinction. If the lobby is right and the assistant says it failed, keep the screen as it is and have somebody investigate the report.","<aside id=\"note-ticket\" class=\"folio\" aria-labelledby=\"caption-ticket\">\n    <div class=\"folio-line\"><span>In the margins</span><small>Fictional box office · No software test</small></div>\n    <h2 id=\"caption-ticket\">The second ticket for seat B12</h2>\n    <div class=\"folio-text\">The first guest has a ticket for B12. The clerk sees a failed delivery notice and offers the seat to the next person in line. Now two people are walking toward the same patch of red velvet.</div>\n    <figure><img class=\"folio-plate\" src=\"/assets/sma/art/ticket.svg\" width=\"336\" height=\"132\" loading=\"lazy\" alt=\"Two tickets bear the same seat number, B12.\"><figcaption>AI illustration · AI-written companion</figcaption></figure>\n    <details><summary>What should the clerk check first?</summary><div class=\"folio-text\">Look up B12 in the seating book for this performance. A failed attempt to deliver a ticket tells you very little about who holds the seat. Even if the first guest needs another copy, there’s still only one seat to give away.</div></details>\n    <div class=\"folio-links\"><a href=\"/p/predictive-text/07-openclaw-fixes-false-success-reports/#passage-8\">Original passage</a><a href=\"https://api.github.com/repos/openclaw/openclaw/releases/503357961\">Source for the story</a><a href=\"/editions/illustrated/#margins\">More drawings</a></div>\n    </aside>"],"/p/morning-note-ai/15-hermes-can-remember-a-short-chat-fact/":["Hermes can save a fact from a chat.","passage-9","That comparison would give you somewhere to look. It wouldn’t prove which sentence caused the omission. A draft can be wrong for more than one reason. A correct guest list today tells you little about January.","<aside id=\"note-standing\" class=\"folio\" aria-labelledby=\"caption-standing\">\n    <div class=\"folio-line\"><span>In the margins</span><small>Fictional bakery · No software test</small></div>\n    <h2 id=\"caption-standing\">When once turns into every Saturday</h2>\n    <div class=\"folio-text\">A café has bread delivered every Saturday. It closes for one weekend. The baker’s assistant strikes the delivery from the list. On Monday, the owner sees a perfectly accurate record of a Saturday with no bread.</div>\n    <figure><img class=\"folio-plate\" src=\"/assets/sma/art/standing.svg\" width=\"336\" height=\"132\" loading=\"lazy\" alt=\"Three Saturday orders. Only the middle delivery is crossed out.\"><figcaption>AI illustration · AI-written companion</figcaption></figure>\n    <details><summary>What would you ask to see instead?</summary><div class=\"folio-text\">Next Saturday’s route sheet. Then the standing order beside it. If the café is missing from both, find out who changed the regular order. If it’s still on the order but missing from the route, the driver needs a corrected list before the van leaves.</div></details>\n    <div class=\"folio-links\"><a href=\"/p/morning-note-ai/15-hermes-can-remember-a-short-chat-fact/#passage-7\">Original passage</a><a href=\"https://api.github.com/repos/NousResearch/hermes-agent/releases/505013107\">Source for the story</a><a href=\"/editions/illustrated/#margins\">More drawings</a></div>\n    </aside>"],"/p/software-update/08-openclaw-lets-page-owners-restore-text/":["OpenClaw lets page owners restore text.","passage-10","The OpenCode example is a useful check on that instinct. You might love the rewrite and regret the instruction that produced it. Keeping the file edits lets you make those decisions separately. A clean chat history tells the next person very little about what the invitation says.","<aside id=\"note-door\" class=\"folio\" aria-labelledby=\"caption-door\">\n    <div class=\"folio-line\"><span>In the margins</span><small>Fictional dinner · No software test</small></div>\n    <h2 id=\"caption-door\">The invitation under the door</h2>\n    <div class=\"folio-text\">The restaurant is right, the time is right, and the page looks beautiful. At seven, a neighbor appears in the doorway with a folded invitation. Dinner starts at eight. She’s carrying a cake.</div>\n    <figure><img class=\"folio-plate\" src=\"/assets/sma/art/door.svg\" width=\"336\" height=\"132\" loading=\"lazy\" alt=\"A paper invitation lies beneath the door. A nearby clock shows the corrected dinner time of eight.\"><figcaption>AI illustration · AI-written companion</figcaption></figure>\n    <details><summary>Where would you look after fixing the page?</summary><div class=\"folio-text\">Start with the person who printed the invitations. Which doors did they visit? A corrected page can help the next reader. The people who trusted the first one are the easiest to forget. And I’d find that neighbor a chair and a good place for the cake.</div></details>\n    <div class=\"folio-links\"><a href=\"/p/software-update/08-openclaw-lets-page-owners-restore-text/#passage-8\">Original passage</a><a href=\"https://api.github.com/repos/openclaw/openclaw/releases/503357961\">Source for the story</a><a href=\"/editions/illustrated/#margins\">More drawings</a></div>\n    </aside>"]}[location.pathname];
  if (!item || document.querySelector('.folio')) return;
  const [title,id,expected,markup] = item, p = document.getElementById(id);
  if (!p || p.textContent.trim() !== expected || document.querySelector('h1')?.textContent.trim() !== title) return;
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  const box = t.content.firstElementChild;
  const here = p.nextElementSibling?.classList.contains('src') ? p.nextElementSibling : p;
  here.after(box);
  if (location.hash === '#' + box.id) requestAnimationFrame(() => box.scrollIntoView());
})();

;(() => {
 function revealStudy(){
  if(!location.hash)return;
  const node=document.getElementById(location.hash.slice(1));
  const study=node?.closest('details.flow-study');
  if(study&&!study.open){study.open=true;node.scrollIntoView({block:'center'})}
 }
 revealStudy();addEventListener('hashchange',revealStudy);
})();
