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
 const rows=typeof library==='undefined'?[]:library, key='sma:reading';
 const getSaved=()=>{try{const list=JSON.parse(localStorage.getItem(key)||'[]');return new Set(Array.isArray(list)?list:[])}catch{return new Set()}};
 let saved=getSaved(),local=true;
 function update(){
  one('.sma-saved')?.classList.toggle('sma-has',saved.size>0);
  for(let b of many('[data-mark]')){
   const marked=saved.has(b.dataset.mark);b.setAttribute('aria-pressed',String(marked));
   b.querySelector('span').textContent=marked?'Saved':'Save briefing';
  }
  const list=one('#sma-list');if(!list)return;list.replaceChildren();
  for(let row of rows){
   const url='https://sentfrommyagent.com/'+row[4];if(!saved.has(url))continue;
   const li=document.createElement('li'),box=document.createElement('div'),a=document.createElement('a'),s=document.createElement('small'),b=document.createElement('button');
   s.textContent=row[2]+' · '+row[6]+' min read';a.href='/'+row[4];a.textContent=row[3];b.textContent='Remove';b.setAttribute('aria-label','Remove '+row[3]);
   b.addEventListener('click',()=>{flip(url);(one('#sma-list button')||one('#sma-empty a'))?.focus()});
   box.append(s,a);li.append(box,b);list.append(li)
  }
  one('#sma-empty').hidden=!!list.children.length;
 }
 function flip(url){
  if(saved.has(url))saved.delete(url);else saved.add(url);
  try{localStorage.setItem(key,JSON.stringify([...saved]))}catch{local=false}
  update();let s=one('#sma-feedback');if(s)s.textContent=local?(saved.has(url)?'Saved in this browser.':'Removed from your reading list.'):'Storage is unavailable. Your changes will last only on this page.'
 }
 many('[data-mark]').forEach(b=>b.addEventListener('click',()=>flip(b.dataset.mark)));
 window.addEventListener('storage',e=>{if(e.key===key){saved=getSaved();update()}});
 update();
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
    const u=new URL('https://github.com/DebutFin/sentfrommyagent.com/issues/new');u.searchParams.set('title','Correction request · '+what.slice(0,76));u.searchParams.set('body',['Issue',url,'','Requested correction',what,'','Public source',ref].join('\n'));
    const review=one('#sma-review');review.href=u.href;review.hidden=false;review.focus()
  });
  report.addEventListener('input',()=>{one('#sma-review').hidden=true})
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
