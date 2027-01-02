(()=>{
'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
// Keep permanent reading-tool anchors useful when the front page folds the tools.
function revealReadingTarget(hash, scroll=false){
 let id;try{id=decodeURIComponent(hash.slice(1))}catch{return}
 const target=id&&document.getElementById(id);if(!target)return;
 for(let parent=target.parentElement;parent;parent=parent.parentElement){
  if(parent.tagName==='DETAILS')parent.open=true;
 }
 if(scroll)requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
}
document.addEventListener('click',event=>{
 const link=event.target.closest?.('a[href]');if(!link)return;
 const url=new URL(link.href,location.href);
 if(url.origin===location.origin&&url.pathname===location.pathname&&url.search===location.search&&url.hash){
  revealReadingTarget(url.hash);
 }
});
addEventListener('hashchange',()=>revealReadingTarget(location.hash,true));
revealReadingTarget(location.hash,true);
const read=k=>{try{const a=JSON.parse(localStorage.getItem('sma:'+k));if(Array.isArray(a))return a.filter(x=>typeof x==='string')}catch{}return []};
function put(k,v){try{localStorage.setItem('sma:'+k,JSON.stringify(v))}catch{}}
function opened(){
 if(/^\/us\/\d{4}-\d{2}-\d{2}\/$/.test(location.pathname)){put('opened',[...new Set([location.pathname,...read('opened')])].slice(0,120));return}
 if(location.pathname==='/us/'){put('opened',[...new Set(['/#us',...read('opened')])].slice(0,120));return}
 const key=document.querySelector('article[data-feature-key]')?.dataset.featureKey;
 if(key){put('opened',[...new Set([key,...read('opened')])].slice(0,120));return}
 if(location.pathname==='/'&&['#us','#freedoms-eve','#beneath-broadway'].includes(location.hash)||location.pathname==='/world/'&&/^#story-[a-f0-9]{10}$/.test(location.hash)&&document.querySelector(location.hash)){
  put('opened',[...new Set([location.pathname+location.hash,...read('opened')])].slice(0,120))
 }
}
opened();addEventListener('hashchange',opened);
const fmt=(timeZone,seconds=false)=>new Intl.DateTimeFormat('en-GB',{timeZone,hourCycle:'h23',hour:'2-digit',minute:'2-digit',...(seconds?{second:'2-digit'}:{})});
const cities=[['New York','America/New_York'],['London','Europe/London'],['Lagos','Africa/Lagos'],['Mumbai','Asia/Kolkata'],['Tokyo','Asia/Tokyo']];
if($('#cityTimes')){
 const clocks=cities.map(([name,zone])=>{const wrap=document.createElement('span'),b=document.createElement('b'),f=fmt(zone);wrap.append(name,b);$('#cityTimes').append(wrap);return()=>b.textContent=f.format(Date.now())});
 const update=()=>clocks.forEach(t=>t());update();setInterval(update,15000)
}
if($('#stops')){
 const stops=JSON.parse($('#stops').textContent), buttons=all('[data-stop]'), end=stops.length-1;
 const formats=stops.map(s=>[fmt(s.zone,true),new Intl.DateTimeFormat('en-US',{timeZone:s.zone,month:'short',day:'numeric',year:'numeric'})]);
 const next=()=>stops.findIndex(s=>s.ts>Date.now());
 let selected=-1,auto=true,previous=-2;
 function draw(){
  if(document.hidden)return;
  const at=Date.now(), current=next(),idx=auto?(current===-1?end:current):selected;
  if($('#upnext')){
   if(current===-1){$('#upnext').textContent='All 19 stops reached 2027';$('#remaining').textContent='Replay →';return}
   const d=Math.max(0,Math.ceil((stops[current].ts-at)/1000));
   $('#upnext').textContent='Next stop · '+stops[current].name;
   $('#remaining').textContent=[Math.floor(d/3600),Math.floor(d%3600/60),d%60].map(k=>String(k).padStart(2,'0')).join(':');
  }
  if(!buttons.length)return;
  const city=stops[idx], [clock,local]=formats[idx];
  $('#actual').textContent=clock.format(at);
  $('#thendate').textContent=local.format(at)+' · '+(city.ts<=at?'Reached 2027':'Midnight')+' at '+city.et.replace(' · ',' at ').split(' at ')[1]+' on '+city.et.split(' · ')[0];
  if(previous===idx+'-'+current)return;
  previous=idx+'-'+current;
  $('#where').textContent=city.name+' · local time';
  $('#count').textContent=(current===-1?stops.length:current)+' of '+stops.length+' in 2027';
  buttons.forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===idx));b.classList.toggle('past',stops[i].ts<=at)});
  $('#prev').disabled=idx===0;$('#fwd').disabled=idx===end;
  $('#now').textContent=current===-1?'Back to start':'Next midnight';
 }
 function select(i){auto=false;selected=Math.max(0,Math.min(end,i));draw()}
 if(buttons.length){
  $('#timebox').hidden=$('#stepper').hidden=false;
  buttons.forEach((b,i)=>{b.disabled=false;b.addEventListener('click',()=>{select(i);if($('#timebox').getBoundingClientRect().top<0)$('#timebox').scrollIntoView({block:'center'})})});
  const adjust=n=>select(buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true')+n);
  $('#prev').onclick=()=>adjust(-1);$('#fwd').onclick=()=>adjust(1);
  $('#now').onclick=()=>{if(next()===-1)return select(0);auto=true;draw()};
  if(next()===-1)select(0)
 }
 draw();setInterval(draw,1000);document.addEventListener('visibilitychange',draw)
}
for(const b of all('[data-share]')){
 b.hidden=false;b.onclick=async()=>{
  const url=b.dataset.share,title=b.dataset.shareTitle||b.closest('article,section')?.querySelector('h1,h3,h2')?.textContent;
  const text=b.dataset.shareText,payload={title,url};
  if(text)payload.text=text;
  const descriptive=!!(b.dataset.shareTitle||text),copy=descriptive?[title,text,url].filter(Boolean).join('\n\n'):url;
  try{if(navigator.share)return await navigator.share(payload)}
  catch(e){if(e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(copy);const t=b.innerHTML;b.textContent='Copied';setTimeout(()=>b.innerHTML=t,2000)}
  catch{const field=document.createElement(descriptive?'textarea':'input');field.value=copy;field.readOnly=true;
   field.setAttribute('aria-label',descriptive?'Copy story title, summary and link':'Share link');
   if(descriptive){field.className='share-copy';field.rows=6}b.replaceWith(field);field.focus();field.select()}
 }
}
const rows=all('[data-path]'),picks=all('[data-pick]'),mix=$('#mix');
let limit=12;
let chosen=new Set(read('topics').filter(t=>picks.some(b=>b.dataset.pick===t)));
if(!chosen.size)chosen=new Set(picks.map(b=>b.dataset.pick));
function show(){
 const seen=new Set(read('opened'));let total=0;
 for(const r of rows){
  const done=seen.has(r.dataset.path);r.querySelector('.read').hidden=!done;
  if(mix)r.hidden=!chosen.has(r.dataset.desk)||(done&&$('#fresh').checked)||(++total>limit)
 }
 if(!mix)return;
 for(const b of picks)b.setAttribute('aria-pressed',String(chosen.has(b.dataset.pick)));
 $('#howmany').textContent=total+' '+(total===1?'story':'stories');
 $('#more').hidden=total<=limit;$('#emptylist').hidden=total!==0;
 const recent=$('#recent');recent.replaceChildren();
 for(const path of seen){
  const r=rows.find(x=>x.dataset.path===path);if(r)recent.append(r.querySelector('h3 a').cloneNode(true));
  if(recent.childElementCount===3)break
 }
 if(!recent.children.length)recent.textContent='Stories you open will appear here.';
}
if(mix){
 $('#filters').hidden=$('#unseen').hidden=$('#resetprefs').hidden=false;
 function update(){put('topics',[...chosen]);limit=12;show()}
 picks.forEach(b=>b.onclick=()=>{const k=b.dataset.pick;
  if(chosen.size===1&&chosen.has(k))chosen=new Set(picks.map(b=>b.dataset.pick));
  else if(chosen.has(k))chosen.delete(k);
  else chosen.add(k);update()
 });
 $('#alltopics').onclick=()=>{chosen=new Set(picks.map(b=>b.dataset.pick));update()};
 $('#fresh').onchange=update;
 $('#more').onclick=()=>{const focus=all('#mix article:not([hidden])').length;limit+=12;show();all('#mix article:not([hidden]) h3 a')[focus]?.focus()};
 $('#resetprefs').onclick=()=>{
  if(!confirm('Clear your saved links, reading history, topic choices and quiz results on this device?'))return;
  try{
   for(const k of Object.keys(localStorage))if(['sma:order','sma:reading','sma:opened','sma:topics','sma:saved-world','sma:positions','sma:visit'].includes(k)||k.startsWith('sma:play:v1:'))localStorage.removeItem(k);
   try{sessionStorage.removeItem("sma:route")}catch{}
   location.reload()
  }catch{
   $('#howmany').textContent='Couldn’t clear reading data. Check site storage in your browser settings.'
  }
 }
}
show();addEventListener('pageshow',show);addEventListener('storage',show)
})();

(()=>{
 const $=s=>document.querySelector(s),flip=$('#flip');
 const local=k=>{try{const a=JSON.parse(localStorage.getItem('sma:'+k));if(Array.isArray(a))return a.filter(v=>typeof v==='string')}catch{}return []};
 const save=(k,v)=>{try{localStorage.setItem('sma:'+k,JSON.stringify([...v]));return true}catch{return false}};
 function el(tag,txt,cls,href){
  const a=document.createElement(tag);a.textContent=txt;if(cls)a.className=cls;if(href)a.href=href;return a
 }
 if(!flip||!flip.showModal)return;
 const defaults=JSON.parse($('#quick-data').textContent);let stories=defaults;
 if(!stories.length)return;
 $('#playbar').hidden=false;
 const go=$('[data-advance]'),back=$('[data-back]'),hold=$('[data-hold]'),here=$('#cardhere');
 let n=0;
 function draw(){
  const story=stories[n];
  $('#cardnum').textContent=story?String(n+1).padStart(2,'0')+' / '+String(stories.length).padStart(2,'0'):'End of set';
  $('#ticks').replaceChildren(...stories.map((s,i)=>el('span','',i<=n?'on':'')));
  back.disabled=n===0;go.textContent=story?(n===stories.length-1?'Finish →':'Next →'):'Done';
  hold.hidden=!story;
  here.replaceChildren();
  if(!story){
   delete hold.dataset.savePath;
   here.lang='en';
   const world=el('a','Browse World →','solid','/world/#briefings');
   world.addEventListener('click',()=>flip.close());
   here.append(el('h2','That’s the end of this quick read.'),
    el('p','This selection had '+stories.length+(stories.length===1?' story.':' stories.')+' Explore more from World or try three questions from the archive.'),
    world,el('a','Play the daily quiz','link','/play/'),el('a','View saved stories','link','/saved/'));return
  }
  here.lang=story.lang||'en';
  here.append(el('div',story.place+'   /   '+story.desk,'label'),el('h2',story.title),el('p',story.dek));
  const d=new Date(story.date+'T12:00:00').toLocaleDateString(story.lang||'en-US',{month:'short',day:'numeric',year:'numeric'});
  here.append(el('a',story.source+'  ·  '+d,'link',story.url));
  if(['GOV.UK','Met Office'].includes(story.source))here.append(el('a','Contains public sector information licensed under the Open Government Licence v3.0','lic','https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/'));
  save('opened',[...new Set([story.route,...local('opened')])].slice(0,120));
  hold.dataset.savePath=story.route;
  hold.dataset.title=story.title;
  window.smaBookmarks.sync(hold)
 }
 $('[data-start]').onclick=()=>{
  stories=defaults;
  if($('#briefings .wire')){
   const selected=Array.from(document.querySelectorAll('#briefings .wire article:not([hidden])')).slice(0,6);
   stories=selected.map(a=>({route:'/world/#'+a.id,
    title:a.querySelector('h2 a').textContent,dek:a.querySelector('p').textContent,
    lang:a.querySelector('h2 a').lang||'en',date:a.querySelector('time').dateTime,
    place:a.querySelector('.place').textContent.split('/')[0].trim(),
    desk:a.querySelector('.place').textContent.split('/').slice(1).join('/').trim(),
    source:a.querySelector('.trace').textContent.trim(),url:a.querySelector('.trace').href}));
   if(!stories.length)return;
  }
  n=0;draw();flip.showModal();go.focus()
 };
 $('[data-exit]').onclick=()=>flip.close();
 function step(d){
  if(n+d<0)return;
  if(n+d>stories.length)return flip.close();
  n+=d;draw();if(back.disabled||hold.hidden)go.focus({preventScroll:true});flip.scrollTop=0
 }
 go.onclick=()=>step(1);back.onclick=()=>step(-1);
 flip.addEventListener('keydown',e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}});
 let start;
 flip.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
 flip.addEventListener('touchend',e=>{if(!start)return;const f=e.changedTouches[0],dx=f.clientX-start.clientX,dy=f.clientY-start.clientY;start=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.6)step(dx<0?1:-1)},{passive:true});
 flip.addEventListener('click',e=>{if(e.target===flip)flip.close()});
})();

;(()=>{
'use strict';
function voiceControls(current,select,slides){
 const listen=document.querySelector('#listen'),pause=document.querySelector('#pauseAudio');
 const label=listen?.querySelector('span'),status=document.querySelector('#listenstatus');
 let synth;
 try{synth=window.speechSynthesis}catch{}
 if(!synth||!window.SpeechSynthesisUtterance||!label||!pause||!status||!slides.length)return ()=>{};
 let voice=null,active=false,paused=false,moving=false,utterance=null;
 let lines=[],line=0,index=0,timer;
 const hint=listen.title;
 function render(){
  listen.hidden=!voice;
  label.textContent=active?'Stop':'Listen';
  listen.title=active?'Stop listening':hint;
  pause.hidden=!active;
  pause.textContent=paused?'Resume':'Pause';
 }
 function cancel(){
  clearTimeout(timer);
  if(!utterance)return;
  // Ignore late end/error events, including synchronous callbacks during cancel().
  utterance=null;
  try{synth.cancel()}catch{}
 }
 function stop(message){
  if(!active||moving)return;
  active=false;paused=false;
  cancel();
  if(message==='End of the briefing.')select(0);
  if(document.activeElement===pause)listen.focus({preventScroll:true});
  render();
  status.textContent=typeof message==='string'?message:'Listening stopped.';
 }
 function voices(){
  let list=[];
  try{list=synth.getVoices().filter(v=>v.localService===true&&/^en(?:[-_]|$)/i.test(v.lang))}catch{}
  const previous=voice;
  voice=list.find(v=>v.voiceURI===previous?.voiceURI&&v.name===previous?.name)
   ||list.find(v=>v.default)||list.find(v=>/^en[-_]US$/i.test(v.lang))||list[0];
  if(!voice)stop('No local English voice is available.');
  render();
 }
 // Short utterances avoid long-passage cutoffs in mobile speech engines.
 function split(text){
  const out=[];
  let units=[text];
  if(window.Intl?.Segmenter)units=Array.from(new Intl.Segmenter('en',{granularity:'sentence'}).segment(text),s=>s.segment);
  for(let unit of units){
   unit=unit.trim();
   while(unit.length>150){
    const head=unit.slice(0,150);
    const comma=head.lastIndexOf(', '),space=head.lastIndexOf(' ');
    const cut=comma>65?comma+1:space>0?space:150;
    out.push(unit.slice(0,cut));unit=unit.slice(cut).trimStart()
   }
   if(unit)out.push(unit)
  }
  return out
 }
 function speak(){
  if(!active||paused)return;
  if(index!==current())return stop();
  if(!lines[line]){
   if(index+1>=slides.length)return stop('End of the briefing.');
   moving=true;
   try{select(++index)}finally{moving=false}
   return story()
  }
  const fail=()=>stop('Playback interrupted. Select Listen to try again.');
  try{
   const next=new window.SpeechSynthesisUtterance(lines[line]);
   next.voice=voice;next.lang=voice.lang;
   utterance=next;
   next.onerror=()=>{if(utterance===next)fail()};
   next.onend=()=>{
    if(utterance!==next)return;
    clearTimeout(timer);utterance=null;line++;
    timer=setTimeout(speak,60)
   };
   timer=setTimeout(fail,30000);
   synth.speak(next)
  }catch{fail()}
 }
 function story(){
  const slide=slides[index];
  if(!slide)return stop();
  const text=q=>slide.querySelector(q)?.textContent.replace(/\s+/g,' ').trim()||'';
  lines=[...split(text('.letter-copy h3, .slot h2')),...split(text('.letter-dek, .slot p'))];line=0;
  status.textContent='Listening to story '+(index+1)+' of '+slides.length+'.';
  speak()
 }
 listen.addEventListener('click',()=>{
  if(active)return stop();
  voices();if(!voice)return;
  index=current();active=true;render();story()
 });
 pause.addEventListener('click',()=>{
  if(!active)return;
  // Some engines treat pause as cancel. Replay just the interrupted sentence.
  paused=!paused;render();
  status.textContent=paused?'Playback paused.':'Listening resumed.';
  if(paused)cancel();else speak()
 });
 window.addEventListener('pagehide',stop);
 synth.addEventListener?.('voiceschanged',voices);
 voices();
 return stop
}

const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
function openClock(){
 const clock=$('details#midnight');
 if(clock&&location.hash==='#midnight')clock.open=true;
}
openClock();addEventListener('hashchange',openClock);
if(!$('#welcome'))return;
const get=k=>{try{return JSON.parse(localStorage.getItem('sma:'+k))}catch{return null}};
const list=k=>Array.isArray(get(k))?get(k):[];
const save=(k,v)=>{try{localStorage.setItem('sma:'+k,JSON.stringify(v));return true}catch{return false}};
const index=new Map(all('.paperrow[data-path]').map(r=>[r.dataset.path,r.querySelector('h3 a').textContent]));
let catalog=[];
if($('#read-data'))catalog=JSON.parse($('#read-data').textContent);
for(const x of catalog)index.set(new URL(x.url).pathname,x.headline);
const letters=all('[data-letter]');
const ids=letters.map(a=>a.dataset.id);
// Compare successive front pages on this device, never a guessed publication
// schedule. Earlier browsers only stored the six displayed newsletter IDs.
function changes(){
 if(!ids.length||!$('#plan-data'))return;
 const prior=get('visit'),last=Array.isArray(prior)?{letters:prior}:prior;
 const rows=JSON.parse($('#plan-data').textContent);
 const world=rows.filter(r=>r.desk==='World').map(r=>r.key);
 const lead=rows.find(r=>r.desk==='U.S. Brief');
 const us=lead?lead.issue_date+' '+lead.headline:'';
 const day=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',year:'numeric'}).format(Date.now());
 save('visit',{letters:ids,world,us,day});
 if(!Array.isArray(last?.letters)||!last.letters.length)return;
 const letters=ids.filter(id=>!last.letters.includes(id));
 const reports=Array.isArray(last.world)?world.filter(id=>!last.world.includes(id)):[];
 const changed=us&&last.us&&us!==last.us;
 if(!letters.length&&!reports.length&&!changed&&(!last.day||last.day===day))return;
 const strip=document.createElement('div');
 strip.className='visit-news';
 const label=document.createElement('b');
 label.textContent='Since your last visit';
 strip.append(label);
 const jump=(href,text)=>{
  const link=document.createElement('a');link.href=href;link.textContent=text;
  strip.append(link)
 };
 if(changed)jump('/us/','Updated U.S. lead');
 if(letters.length)jump('#latest',letters.length+(letters.length===1?' new issue':' new issues'));
 if(reports.length)jump(reports.length===1?reports[0]:'/world/#briefings',reports.length+(reports.length===1?' new World story':' new World stories'));
 if(!changed&&!letters.length&&!reports.length)strip.append('Same newsletter lineup and World stories.');
 return strip
}
const news=changes(),wrap=$('#welcome'),btn=$('#continue');
const stack=document.createElement('div');
stack.className='return-list';
wrap.prepend(stack);
if(news)stack.append(news);
stack.append(btn);
let dismissed=false;
$('#dismiss').onclick=()=>{dismissed=true;$('#welcome').hidden=true};
function updateWelcome(){
 const progress=get('positions')||{},paths=Object.keys(progress)
  .filter(k=>index.has(k)&&Number.isFinite(progress[k]?.fraction)&&progress[k].fraction>=.01&&progress[k].fraction<.999)
  .sort((a,b)=>progress[b].at-progress[a].at);
 const detail=k=>Math.min(99,Math.round(progress[k].fraction*100))+'%';
 const current=paths[0];
 for(const a of all('#recent a')){
  const k=a.getAttribute('href');if(!paths.includes(k))continue;
  a.href=k+'#resume';a.textContent=index.get(k)+' · '+detail(k)
 }
 wrap.hidden=dismissed||(!current&&!news);
 if(wrap.hidden)return;
 wrap.setAttribute('aria-label',current?'Continue reading':'Front page updates');
 const more=stack.querySelector('details');
 const expanded=more?.open;
 stack.querySelectorAll('.return-extra,details').forEach(node=>node.remove());
 btn.hidden=!current;
 if(!current)return;
 btn.href=current+'#resume';
 btn.querySelector('strong').textContent=index.get(current);
 $('#amount').textContent=detail(current)+' →';
 const row=path=>{
  const a=document.createElement('a'),title=document.createElement('strong'),amount=document.createElement('span');
  a.className='return-extra';a.href=path+'#resume';
  title.textContent=index.get(path);amount.textContent=detail(path)+' →';
  a.append(title,amount);return a
 };
 if(paths.length>1)stack.append(row(paths[1]));
 if(paths.length>2){
  const rest=document.createElement('details'),summary=document.createElement('summary');
  rest.open=!!expanded;
  summary.textContent=(paths.length-2)+' more in progress';
  rest.append(summary,...paths.slice(2).map(row));stack.append(rest)
 }
}
updateWelcome();addEventListener('pageshow',updateWelcome);
addEventListener('storage',event=>{if(!event.key||['sma:positions','sma:opened'].includes(event.key))updateWelcome()});
if(!letters.length||!$('#pass'))return;
let listeningAt=0;
voiceControls(()=>listeningAt,i=>{listeningAt=i},letters);

// A shared front page contains only stable, published IDs in a URL fragment.
const byId=new Map(catalog.map(r=>[r.id,r])),send=$('#sendpicks'),preview=$('#testpicks'),status=$('.sending');
let picks=[];
const el=(name,txt='')=>{const node=document.createElement(name);node.textContent=txt;return node};
const choices=letters.map(s=>{
 const b=el('button'),tag=el('span'),num=el('b'),label=el('span',s.querySelector('h3 a').textContent),pic=s.querySelector('img').cloneNode();
 b.type='button';b.setAttribute('aria-pressed','false');
 num.textContent='+';num.setAttribute('aria-hidden','true');tag.append(pic,label);b.append(tag,num);
 b.onclick=()=>{
  const k=s.dataset.id;
  if(picks.includes(k))picks=picks.filter(id=>id!==k);
  else if(picks.length<3)picks.push(k);
  else {status.textContent='Remove a pick to make room for another.';return}
  paint()
 };
 $('.picklist').append(b);return b
});
function paint(){
 choices.forEach((b,i)=>{
  const order=picks.indexOf(ids[i]);b.setAttribute('aria-pressed',String(order!==-1));
  b.querySelector('b').textContent=order===-1?'+':order+1
 });
 send.disabled=preview.disabled=!picks.length;
 status.textContent=picks.length?picks.length+' of 3 selected. Only these story links are shared.':''
}
const shareURL=()=>location.origin+'/#picked/'+picks.join(',');
send.onclick=async()=>{
 const url=shareURL(),title='My picks · Sent from my Agent';
 try{if(navigator.share){await navigator.share({title,url});return}}catch(e){if(e.name==='AbortError')return}
 try{await navigator.clipboard.writeText(url);status.textContent='Link copied. Anyone with it can read your picks.'}
 catch{
  const a=el('input');a.value=url;a.readOnly=true;a.setAttribute('aria-label','Copy these story links');
  status.replaceChildren(a);a.select()
 }
};
function receive(){
 const box=$('#picked'),target=$('.pickedlist');
 box.hidden=true;target.replaceChildren();
 if(!location.hash.startsWith('#picked/'))return;
 const keys=location.hash.slice(8).split(',');
 if(keys.length>3||new Set(keys).size!==keys.length||keys.some(k=>!byId.has(k))){
  const note=el('p','This selection is unavailable. Browse the latest issues below.');target.append(note)
 }else{
  keys.forEach((k,i)=>{
   const r=byId.get(k),link=el('a'),meta=el('span',r.newsletter+'   ·   '+r.minutes+' min');
   link.href=new URL(r.url).pathname;link.append(el('b','0'+(i+1)),el('strong',r.headline),meta);target.append(link)
  });
  const keep=el('button','Save this selection');
  keep.className='outline';keep.onclick=()=>{
   const urls=keys.map(k=>byId.get(k).url);
   window.smaBookmarks.addAll(urls)
  };
  target.append(keep)
 }
 box.hidden=false;box.focus({preventScroll:true});box.scrollIntoView({block:'start'})
}
preview.onclick=()=>{if(location.href===shareURL())receive();else location.href=shareURL()};
$('#pass').hidden=false;addEventListener('hashchange',receive);receive()
})();


;
;(() => {
  'use strict';
  const world = document.getElementById('briefings');
  if (!world || !world.querySelector('#atlas-tools')) return;
  const find = selector => world.querySelector(selector);
  const boxes = [...world.querySelectorAll('[data-area]')];
  const desk = find('#atlas-desk'), search = find('#atlas-search');
  const clear = find('#atlas-clear'), status = find('#atlas-count');
  const normalize = text => text.toLowerCase().normalize('NFD')
    .replace(/\p{M}/gu, '').replace(/[.‘’']/g, '').trim();
  const rows = [...world.querySelectorAll('article[data-region]')].map(node => ({
    node, region: node.dataset.region, desk: node.dataset.worldDesk,
    text: normalize([node.dataset.region, node.dataset.country, node.dataset.worldDesk,
      ...[...node.querySelectorAll('.place,h2,p,.trace,.atlas-lang,time')].map(n => n.textContent)].join(' '))
  }));
  let region = '';
  function apply() {
    const words = normalize(search.value).split(/\s+/);
    let count = 0, available = 0;
    const counts = new Map();
    for (const row of rows) {
      const match = (!desk.value || row.desk === desk.value) && words.every(word => row.text.includes(word));
      if (match) {
        available++;
        counts.set(row.region, (counts.get(row.region) || 0) + 1);
      }
      row.node.hidden = !match || (region !== '' && row.region !== region);
      if (!row.node.hidden) count++;
    }
    for (const button of boxes) {
      const area = button.dataset.area;
      button.setAttribute('aria-pressed', String(area === region));
      button.querySelector('span').textContent = area ? counts.get(area) || 0 : available;
    }
    const active = Boolean(region || desk.value || search.value.trim());
    clear.hidden = !active;
    status.textContent = active ? count + ' of ' + rows.length + ' stories' : count + (count === 1 ? ' story' : ' stories');
    find('#atlas-none').hidden = count !== 0;
    for(const button of world.querySelectorAll('[data-start],[data-atlas-start]'))button.disabled=!count;
    const blurb=find('.blitz p');
    if(blurb)blurb.textContent=count?'Read '+Math.min(6,count)+(count===1?' story':' stories')+' from this selection.':'Change the filters to see more stories.';
  }
  const translations = find('#story-languages');

  const original = find('#story-editions');
  const editions = original ? JSON.parse(original.textContent) : {};
  const langButtons = [...world.querySelectorAll('[data-language]')];
  const languages = {es:'es',pt:'pt-BR',en:'en'};
  const english = new Map(rows.map(({node}) => {
    const parts = node.querySelector('.place').textContent.trim().split(/\s+\/\s+/);
    return [node.id,{title:node.querySelector('h2 a').textContent,dek:node.querySelector('p').textContent,
      place:parts.shift(),desk:parts.join(' / ') || node.dataset.worldDesk}];
  }));
  function showLanguage(code,follow=false) {
    const key = String(code || '').toLowerCase();
    const lang = key==='pt-br' ? 'pt' : Object.hasOwn(languages,key) ? key : 'en';
    for(const button of langButtons) button.setAttribute('aria-pressed',String(lang===button.dataset.language));
    let missing=0;
    for (const row of rows) {
      const node = row.node;
      const entry = editions[node.id];
      const available = entry?.[lang];
      const complete = available && ['title','dek','place','desk'].every(k=>typeof available[k]==='string' && available[k].trim());
      const current = complete ? lang : 'en';
      if (current!==lang) missing++;
      const text = complete ? available : english.get(node.id);
      const headline=node.querySelector('h2 a'),story=node.querySelector('p'),place=node.querySelector('.place');
      const date=node.querySelector('time');
      headline.textContent=text.title; story.textContent=text.dek;
      place.replaceChildren(document.createElement('i'),text.place+'   /   '+text.desk);
      date.textContent=new Intl.DateTimeFormat(languages[current]==='en'?'en-GB':languages[current],{year:'numeric',month:'short',day:'numeric'}).format(new Date(date.dateTime+'T12:00:00'));
      for(const part of [headline,story,place,date])part.lang=languages[current];
      const share=node.querySelector('[data-share]');
      share.dataset.share='https://sentfrommyagent.com/world/'+(current==='en'?'':'?lang='+current)+'#'+node.id;
      share.setAttribute('aria-label','Share '+text.title);
      row.text=normalize(row.base+' '+[text.title,text.place,text.desk,text.dek].join(' '));
    }
    const notice=find('#translation-note');
    notice.lang=languages[lang];
    notice.textContent=lang==='es'?'Traducción por IA revisada por otra IA. Las fuentes conservan su idioma original.'+(missing?' Algunos textos siguen en inglés.':''):lang==='pt'?'Tradução por IA revisada por outra IA. As fontes permanecem no idioma original.'+(missing?' Alguns textos continuam em inglês.':''):'';
    notice.hidden=lang==='en';
    if(follow){
      try{
        const u=new URL(location.href);
        if(lang==='en')u.searchParams.delete('lang');else u.searchParams.set('lang',lang);
        history.replaceState(history.state,'',u);
      }catch{}
    }
    apply();
  }
  if(translations&&Object.keys(editions).length){
    for(const row of rows)row.base=row.text;
    translations.hidden=false;
    langButtons.forEach(b=>b.onclick=()=>showLanguage(b.dataset.language,true));
    showLanguage(new URL(location.href).searchParams.get('lang'));
  }

  function reset() {
    region = desk.value = search.value = '';
    apply();
  }
  boxes.forEach(button => button.addEventListener('click', () => {
    region = button.dataset.area;
    apply();
  }));
  desk.addEventListener('change', apply);
  search.addEventListener('input', apply);
  clear.addEventListener('click', () => { reset(); boxes[0].focus(); });
  const start = find('[data-start]');
  if (start && !find('#playbar').hidden) {
    const launch = find('[data-atlas-start]');
    launch.hidden = false;
    launch.addEventListener('click', () => start.click());
  }
  find('#atlas-tools').hidden = false;
  function followLink() {
    const hit = rows.find(row => '#' + row.node.id === location.hash);
    if (!hit || !hit.node.hidden) return;
    reset();
    hit.node.scrollIntoView({block: 'start'});
  }
  apply();
  followLink();
  window.addEventListener('hashchange', followLink);
  window.addEventListener('pageshow', () => { apply(); followLink(); });
})();

;
;(()=>{
 const day=document.getElementById('my-day');
 if(!day)return;
 const q=s=>document.querySelector(s);
 const articles=Array.from(document.querySelectorAll('.ny-item'));
 const stops=new Map(articles.map(x=>[x.id,x.dataset.title]));
 const buttons=Array.from(document.querySelectorAll('[data-stop-ny]'));
 const copy=q('#ny-copy'),clear=q('#ny-reset'),input=q('#ny-url'),list=q('#ny-list'),status=q('#ny-status');
 // Preserve the current itinerary on stop links without exposing it in their URLs.
 const valid=ids=>[...new Set(ids.filter(id=>stops.has(id)))];
 let chosen=Array.isArray(history.state?.smaDay)?valid(history.state.smaDay):[];
 function keep(){
  const hash=location.hash.startsWith('#day/')?(chosen.length?'#day/'+chosen.join(','):'#my-day'):location.href;
  try{history.replaceState({...history.state,smaDay:chosen},'',hash)}catch{}
 }
 function remember(slug){
  if(!stops.has(slug))return;
  try{
   const prev=JSON.parse(localStorage.getItem('sma:opened')||'[]');
   if(Array.isArray(prev))localStorage.setItem('sma:opened',JSON.stringify([...new Set([location.pathname+'#'+slug,...prev])].slice(0,120)));
  }catch{}
 }
 function render(){
  for(const button of buttons){
   const id=button.dataset.stopNy,present=chosen.includes(id);
   button.hidden=false;button.parentNode.querySelector('.ny-view').hidden=false;
   button.setAttribute('aria-pressed',String(present));
   button.setAttribute('aria-label',(present?'In my day · Remove ':'Add to my day · ')+stops.get(id));
   button.querySelector('span').textContent=present?'In my day · Remove':'Add to my day';
  }
  status.textContent=chosen.length?chosen.length+(chosen.length===1?' stop':' stops')+' in your plan. Select a stop to read it.':'Add a stop below. Share your list as a link.';
  list.replaceChildren();
  for(const id of chosen){
   const li=document.createElement('li'),a=document.createElement('a');
   a.textContent=stops.get(id);a.href='#'+id;
   li.append(a);list.append(li);
  }
  list.hidden=clear.hidden=copy.hidden=!chosen.length;
  input.hidden=true;input.value='';
 }
 function read(){
  const hash=location.hash.slice(1);
  if(hash.startsWith('day/')){
   chosen=valid(hash.slice(4).split(','));
   render();
   day.scrollIntoView({block:'start'});
  }else remember(hash);
  keep();
 }
 buttons.forEach(b=>{
   const id=b.dataset.stopNy;
   b.onclick=()=>{
    chosen=chosen.includes(id)?chosen.filter(x=>x!==id):[...chosen,id];
    render();remember(id);keep();
    b.focus({preventScroll:true});
   };
 });
 clear.onclick=()=>{
  chosen=[];render();day.focus({preventScroll:true});
  keep();
 };
 copy.onclick=async()=>{
  if(!chosen.length)return;
  const url=location.origin+location.pathname+'#day/'+chosen.join(',');
  try{await navigator.clipboard.writeText(url);status.textContent='Plan link copied. It includes only your chosen stops.'}
  catch{input.value=url;input.hidden=false;input.focus();input.select();status.textContent='Copy this link to share your stops.'}
 };
 day.hidden=false;render();read();window.addEventListener('hashchange',read);
})();
