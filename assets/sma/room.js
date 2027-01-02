/* Shared shell and local reading lists. Search mounts only in the evidence room. */
(() => {
 'use strict';
 const $ = s => document.querySelector(s), all = s => Array.from(document.querySelectorAll(s));
 const node = (name,text='',cls='') => {
   const n=document.createElement(name);
   n.textContent=text;
   if(cls)n.className=cls;
   return n
 };
 function link(href,text,cls){
   const u = new URL(href,location.origin);
   if(!['http:','https:'].includes(u.protocol))return node('span',text);
   const a=node('a',text,cls);
   a.href=u.href;
   return a
 }
 const date = s => new Date(s+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
 let timeout;
 function say(message){
   const box=$('#note');
   clearTimeout(timeout);
   box.textContent=message;
   box.classList.add('show');
   timeout=setTimeout(()=>box.classList.remove('show'),3000)
 }
 const nav=$('#nav'), menu=$('.menu');
 function toggle(open){
   menu.setAttribute('aria-expanded',String(open));
   menu.setAttribute('aria-label',open?'Close menu':'Open menu');
   nav.classList.toggle('open',open)
 }
 menu.addEventListener('click',()=>{
   const open=!nav.classList.contains('open');
   toggle(open);
   if(open)nav.querySelector('a').focus()
 });
 document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)});
 document.addEventListener('focusin',e=>{if(!e.target.closest('header'))toggle(false)});
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}
   if(e.key==='/'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.target.matches('input,textarea,select,[contenteditable]')){
     e.preventDefault();
     if($('#audit'))$('#audit input').focus();
     else location.assign('/archive/#q')
   }
 });
 const theme=$('#theme');
 theme.value=document.documentElement.dataset.theme||'system';
 theme.addEventListener('change',()=>{
   if(theme.value==='system')delete document.documentElement.dataset.theme;
   else document.documentElement.dataset.theme=theme.value;
   try{if(theme.value==='system')localStorage.removeItem('sfma-theme');else localStorage.setItem('sfma-theme',theme.value)}catch{say('Appearance changed for this page.')}
 });
 for(const b of all('[data-copy]')){
   b.hidden=false;
   b.addEventListener('click',async()=>{
     try{await navigator.clipboard.writeText(b.dataset.copy);say('URL copied.')}
     catch{const field=node('input');field.readOnly=true;field.value=b.dataset.copy;field.setAttribute('aria-label','URL to copy');b.replaceWith(field);field.select()}
   })
 }
 if($('#plan-data')){
   const budget=$('#budget'), desk=$('#desk');
   const catalog=JSON.parse($('#plan-data').textContent);
   for(const issue of JSON.parse($('#read-data').textContent)){
     if(!issue.choice)continue;
     const path=new URL(issue.url).pathname;
     catalog.push({...issue,path,key:path})
   }
   // Lead with short briefs on a quick visit and leave room for a longer
   // feature or newsletter when the reader has time. Use this order within a day.
   const routes={
     3:['World','U.S. Brief','New York Life','Sports','Culture','Features','AI'],
     5:['New York Life','Culture','World','U.S. Brief','Sports','Features','AI'],
     10:['Features','World','U.S. Brief','New York Life','Sports','Culture','AI'],
     15:['World','U.S. Brief','Sports','Culture','Features','New York Life','AI'],
     30:['World','U.S. Brief','Sports','Culture','New York Life','Features','AI']
   };
   function historyKeys(){
     try{
       const list=JSON.parse(localStorage.getItem('sma:opened'));
       if(Array.isArray(list))return new Set(list)
     }catch{}
     return new Set()
   }
   function prefer(pool,test){
     const matches=pool.filter(test);
     return matches.length?matches:pool
   }
   // A city stop and its companion feature share a slug, but their permanent
   // URLs and saved keys are different. Keep just one in a single sitting.
   const subject=i=>i.key.split('#').pop();
   const shown=new Map();
   let picks=[],round=0,plannedTime,plannedDesk;
   const destination=i=>i.path==='/#us'?'/us/#prices':i.path;
   // A tab-local route is created only when the reader enters their own list.
   function startRoute(){
     try{sessionStorage.setItem('sma:route',JSON.stringify({
       time:plannedTime,desk:plannedDesk,until:Date.now()+10800000,
       keys:picks.map(i=>i.key),pages:picks.map(destination)
     }))}catch{}
   }
   $('#startplan').addEventListener('click',startRoute);
   $('#plan-list').addEventListener('click',e=>{if(e.target.closest('a'))startRoute()});
   function markOpened(){
     const opened=historyKeys();
     if(picks.length){
       const first=picks.find(i=>!opened.has(i.key));
       const start=$('#startplan');
       start.href=destination(first||picks[0]);
       start.textContent=!first?'Read again →':first!==picks[0]?'Continue →':'Start reading →';
     }
     all('#plan-list small').forEach((meta,n)=>{
       const i=picks[n];
       meta.textContent=i.newsletter+' · '+date(i.issue_date)+' · '+i.minutes+' min'+
         (opened.has(i.key)?' · Opened':'')
     })
   }
   // Keep the list on this history entry, even if Back has to rebuild the page.
   function rememberPlan(){
     try{
       history.replaceState({...history.state,smaPlan:{
         time:plannedTime,desk:plannedDesk,keys:picks.map(i=>i.key)
       }},'')
     }catch{}
   }
   function restorePlan(){
     let last;try{
       last=window.history?.state?.smaPlan;
       if(!last&&location.hash==='#brief'){
         const route=JSON.parse(sessionStorage.getItem('sma:route'));
         if(route?.until>Date.now())last=route
       }
     }catch{return false}
     if(!last||!Array.isArray(last.keys)||!Array.from(budget.options).some(o=>o.value===last.time)||
        !Array.from(desk.options).some(o=>o.value===last.desk))return false;
     budget.value=last.time;
     desk.value=last.desk;
     plan(last.keys);
     return true
   }
   function plan(keys){
     const limit=Number(budget.value),route=routes[limit],mixed=desk.value==='mix';
     plannedTime=budget.value;
     plannedDesk=desk.value;
     const opened=historyKeys(), counts=new Map(), used=new Set(), docs=new Set();
     const options=catalog.filter(i=>mixed||i.desk===desk.value||i.choice===desk.value);
     const newest=options.reduce((day,row)=>row.issue_date>day?row.issue_date:day,'');
     // A small time budget must never revive a months-old news alert.
     // Older letters remain searchable in their original archive.
     const timely=options.filter(i=>!i.choice||Date.parse(newest)-Date.parse(i.issue_date)<=6*86400000);
     const eligible=timely.filter(i=>i.minutes<=limit).sort((a,b)=>
       (shown.get(a.key)||0)-(shown.get(b.key)||0)||
       b.issue_date.localeCompare(a.issue_date)||
       route.indexOf(a.desk)-route.indexOf(b.desk)||
       (a.desk==='Features'||limit===30?b.minutes-a.minutes:0));
     let left=limit;
     // Resolve keys against the current catalog. Never render stale titles or URLs.
     const prior=keys?.map(key=>eligible.find(i=>i.key===key))||[];
     const valid=prior.length&&prior.every(Boolean)&&new Set(keys).size===prior.length&&
       prior.reduce((n,i)=>n+i.minutes,0)<=limit;
     picks=valid?prior:[];
     if(valid)left-=picks.reduce((n,i)=>n+i.minutes,0);
     while(!valid&&left>0){
       let pool=eligible.filter(i=>i.minutes<=left&&!used.has(subject(i)));
       if(!pool.length)break;
       if(mixed&&counts.has('AI'))pool=prefer(pool,i=>i.desk!=='AI');
       pool=prefer(pool,i=>!shown.has(i.key));
       pool=prefer(pool,i=>!opened.has(i.key));
       pool=prefer(pool,i=>!counts.has(i.desk));
       const day=pool[0].issue_date;
       pool=pool.filter(i=>i.issue_date===day);
       const fewest=Math.min(...pool.map(i=>counts.get(i.desk)||0));
       pool=pool.filter(i=>(counts.get(i.desk)||0)===fewest);
       pool=prefer(pool,i=>!picks.some(p=>p.newsletter===i.newsletter));
       pool=prefer(pool,i=>!i.docs?.some(doc=>docs.has(doc)));
       if(mixed&&pool[0].desk==='AI')pool=prefer(pool,i=>i.choice==='morning-note-ai');
       const pick=pool[0];
       picks.push(pick);
       counts.set(pick.desk,fewest+1);
       used.add(subject(pick));
       for(const doc of pick.docs||[])docs.add(doc);
       left-=pick.minutes
     }
     const shortest=Math.min(...timely.map(i=>i.minutes));
     const newestItem=timely.filter(i=>i.issue_date===newest).sort((a,b)=>a.minutes-b.minutes)[0];
     const latestLink=$('#plan-latest');
     if(latestLink){
       latestLink.hidden=mixed||!newestItem||picks.some(i=>i.issue_date===newest);
       if(!latestLink.hidden){
          latestLink.textContent='Read the latest · '+newestItem.minutes+' min →';
          latestLink.href=destination(newestItem);
       }
     }
     $('#plan-summary').textContent=picks.length?
       picks.length+(picks.length===1?' story':' stories')+' · '+(limit-left)+' min':
       Number.isFinite(shortest)?'Allow at least '+shortest+' minutes for this selection.':'No stories available.';
     if(!mixed&&picks.length&&picks.every(i=>i.issue_date<newest))$('#plan-summary').textContent+=' · Earlier issue';
     $('#plan-list').replaceChildren(...picks.map(i=>{
       const li=node('li');
       li.append(link(destination(i),i.headline),node('small'));
       return li
     }));
     markOpened();
     $('#shuffle').hidden=eligible.length<=picks.length;
     $('#planactions').hidden=!picks.length;
     rememberPlan()
   }
   for(const select of [budget,desk])select.addEventListener('change',()=>{shown.clear();plan()});
   all('[data-minutes]').forEach(link=>link.addEventListener('click',()=>{
     budget.value=link.dataset.minutes;desk.value='mix';shown.clear();plan();
     requestAnimationFrame(()=>{const panel=$('#brief');panel.tabIndex=-1;panel.focus({preventScroll:true});panel.scrollIntoView({block:'start'})});
   }));
   $('#shuffle').addEventListener('click',()=>{
     round++;
     for(const item of picks)shown.set(item.key,round);
     plan()
   });
   $('#saveplan').addEventListener('click',()=>window.smaBookmarks.addAll(picks.map(i=>i.key)));
   // Browsers can restore form controls after script execution on Back.
   // Leave an intact list in order, otherwise match the restored choices.
   window.addEventListener('pageshow',()=>setTimeout(()=>{
     if(plannedTime!==budget.value||plannedDesk!==desk.value){shown.clear();plan()}
     else markOpened()
   },0));
   window.addEventListener('storage',e=>{if(e.key===null||e.key==='sma:opened')markOpened()});
   window.addEventListener('hashchange',()=>{rememberPlan();setTimeout(markOpened,0)});
   window.addEventListener('popstate',()=>{restorePlan()});
   if(!restorePlan())plan()
 }
 const form=$('#audit');
 if(!form)return;
 const summary=$('#summary'), hits=$('#hits'), note=$('#correction'), pager=$('#paging');
 const fields=['q','issue','verdict','host'],control=k=>form.elements.namedItem(k);
 const norm=s=>s.normalize('NFKD').toLowerCase().replace(/[‘’]/g,"'").replace(/[‐‑–—]/g,'-').replace(/\p{M}/gu,'');
 const pageSize=12;
 let page=1,rows,issues,debounce;
 function restore(){
   const p=new URLSearchParams(location.search);
   for(const k of fields){
     const v=control(k);
     v.value=(p.get(k)||'').slice(0,180);
     if(!v.value)v.value=''
   }
   page=Math.max(1,Number.parseInt(p.get('page'),10)||1)
 }
 function result({issue,n,verdict,claim,label,links,amended}){
   const article=node('article','','hit');
   const meta=node('div','','check-meta'),body=node('div'),source=node('div');
   meta.append(node('span','Draft · '+verdict,'verdict '+verdict),link(issue.record+'#check-'+n,issue.newsletter+' · Check '+n));
   if(amended){
     const c=issue.correction;
     const context=issue.related_checks?.includes(n);
     const message=context?(issue.desk==='Culture'?'Three checks cite one audience estimate.':'This check supports the plan-specific directions.'):c.change;
     body.append(link(c.url,(context?'Context · ':'Correction · ')+date(c.date)+' · '+message,'corrected'))
   }
   body.append(node('h2',claim),link(issue.url,issue.headline+' · '+date(issue.issue_date)));
   if(issue.inferred_checks?.includes(n))source.append(node('strong','Checker inference'));
   if(label)source.append(node('p',label));
   for(const u of links)source.append(link(u.href,u.hostname));
   if(!links.length)source.append(node('p','No URL recorded'));
   article.append(meta,body,source);
   return article
 }
 function render(mode='replace',move=false){
   clearTimeout(debounce);
   if(!rows)return;
   const p=new URLSearchParams();
   for(const k of fields)if(control(k).value.trim())p.set(k,control(k).value.trim());
   const host=p.get('host'),id=p.get('issue'),verdict=p.get('verdict');
   const terms=norm(p.get('q')||'').split(/\s+/).filter(Boolean);
   const filtered=rows.filter(r=>{
     if(id&&r.issue.id!==id)return false;
     if(verdict&&(verdict==='amended'?!r.amended:verdict!==r.verdict))return false;
     if(host&&!(host==='-wiki'?!r.hosts.includes('en.wikipedia.org'):host==='-internal'?!r.hosts.length:r.hosts.includes(host)))return false;
     return terms.every(q=>r.search.includes(q))
   });
   const count=filtered.length,max=Math.max(1,Math.ceil(count/pageSize));
   page=Math.min(max,page);
   const from=(page-1)*pageSize;
   if(page>1)p.set('page',page);
   const path=location.pathname+(p.size?'?'+p:'');
   if(path!==location.pathname+location.search)history[mode+'State'](null,'',path);
   for(const a of all('.counts a')){
     const active=new URL(a).searchParams.get('verdict')===verdict;
     a.classList.toggle('selected',active);
     if(active)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')
   }
   summary.textContent=count?(from+1)+'–'+Math.min(from+pageSize,count)+' of '+count.toLocaleString('en-US')+' draft '+(count===1?'check':'checks'):'No matching draft checks';
   note.replaceChildren();
   if(id){
     const i=issues.find(item=>item.id===id);
     const advisory=node('aside','','advisory');
     advisory.append(link(i.url,i.headline),node('p',i.newsletter+' · '+date(i.issue_date)+' · '+i.draft_counts.checked+' checks'));
     const stamp=v=>v.length===10?date(v):new Date(v).toLocaleString('en-US',{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',timeZone:'America/New_York'})+' ET';
     const timing=node('p','RSS · '+stamp(i.rss_published_at)+'   /   Review · '+stamp(i.checked_at)+' ');
     timing.append(link('/data/#timing',i.check_timing==='after_rss'?'Review timestamp follows RSS':i.check_timing==='day_only'?'Review time unknown':'Compare timestamps'));
     advisory.append(timing);
     if(i.correction)advisory.append(link(i.correction.url,'Correction · '+i.correction.change));
     const sourced=rows.filter(r=>r.issue===i&&r.hosts.length);
     const hosts=new Set(sourced.flatMap(r=>r.hosts));
     if(hosts.size===1)advisory.append(node('p','All '+sourced.length+' linked checks use one host, '+[...hosts][0]+'.'));
     note.append(advisory)
   }
   hits.replaceChildren(...filtered.slice(from,from+pageSize).map(result));
   if(!count){
     const box=node('div','','empty');
     box.append(node('p','Try a shorter phrase or remove a filter.'),link('/evidence/','Show all checks','link'));
     hits.append(box)
   }
   pager.hidden=max===1;
   $('#prev').disabled=page===1;
   $('#more').disabled=page===max;
   $('#paging span').textContent=page+' / '+max;
   if(move){summary.tabIndex=-1;summary.focus({preventScroll:true});summary.scrollIntoView({block:'start'})}
 }
 restore();
 form.addEventListener('submit',e=>{e.preventDefault();page=1;render('push',true)});
 control('q').addEventListener('input',()=>{page=1;clearTimeout(debounce);debounce=setTimeout(()=>render(),140)});
 fields.slice(1).forEach(k=>control(k).addEventListener('change',()=>{page=1;render('push')}));
 for(const a of all('.counts a, #clear'))a.addEventListener('click',e=>{
   if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   e.preventDefault();
   if(a.id==='clear')form.reset();
   else control('verdict').value=a.classList.contains('selected')?'':new URL(a).searchParams.get('verdict');
   page=1;render('push')
 });
 $('#prev').addEventListener('click',()=>{page--;render('push',true)});
 $('#more').addEventListener('click',()=>{page++;render('push',true)});
 addEventListener('popstate',()=>{restore();render()});
 async function read(path){
   const r=await fetch('/data/'+path+'.json');
   if(!r.ok)throw Error('Archive data unavailable');
   return r.json()
 }
 summary.textContent='Opening the draft records…';
 Promise.all([read('catalog'),read('checks')]).then(([catalog,checks])=>{
   issues=catalog.issues;
   const byPath=new Map(issues.map(i=>[new URL(i.url).pathname.slice(1,-1),i]));
   if(checks.length!==catalog.status.draft_checks)throw Error('Index mismatch');
   rows=checks.map(([path,n,verdict,claim,label,src])=>{
     const issue=byPath.get(path);
     const links=src?src.split(/\s+;\s+/).map(s=>new URL(s)):[];
     const hosts=links.map(u=>u.hostname);
     const amended=issue.correction?.checks.includes(n)||issue.additional_checks?.includes(n);
     const search=norm([claim,label,src,issue.id,issue.newsletter,issue.headline,issue.issue_date,issue.desk,amended?issue.correction.change:''].join(' '));
     return {issue,n,verdict,claim,label,links,hosts,amended,search}
   });
   render()
 }).catch(()=>{
   summary.replaceChildren(node('p','The search index could not be loaded.'),link('/record/','Browse the original draft records','link'))
 })
})();


;(() => {
  const fig = document.querySelector('.screening');
  if (!fig) return;
  const choices = fig.querySelector('.door-choice');
  const inputs = [...choices.querySelectorAll('input')];
  const panels = [...fig.querySelectorAll('.door-policy')];
  function compare() {
    const [late, walk] = inputs.map(el => Number(el.value));
    const onTime = 10 - late;
    inputs.forEach(el => { el.parentNode.querySelector('output').value = el.value; });
    panels.forEach((panel, release) => {
      const admitted = Math.min(walk, 4 + (release ? late : 0));
      const total = onTime + admitted;
      const empty = 14 - total;
      const values = [total, empty, walk - admitted, Math.max(0, late - empty)];
      panel.querySelectorAll('dd').forEach((n, i) => { n.textContent = values[i]; });
      panel.querySelectorAll('.seat-map i').forEach((seat, i) => {
        seat.className = i < onTime ? 'booked' : i < total ? 'door' : 'vacant';
      });
    });
    fig.querySelector('.default-case').hidden = late !== 2 || walk !== 6;
  }
  choices.addEventListener('input', compare);
  choices.querySelector('button').addEventListener('click', () => {
    inputs.forEach(el => { el.value = el.defaultValue; });
    compare();
  });
  compare();
  choices.hidden = false;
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

