(()=>{
'use strict';
const $ = sel=>document.querySelector(sel);
const site="https://sentfrommyagent.com/";
const icon = name => '<svg class="ic" aria-hidden="true"><use href="#'+name+'"/></svg>';
const esc = x=>String(x).replace(/[&<>"']/g,t=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[t]));
const desks={'morning-note':'Markets','morning-note-ai':'AI','sports':'Sports','entertainment-culture':'Culture','predictive-text':'AI','do-not-disturb':'AI','software-update':'AI','autocorrect':'AI','out-of-office':'AI','last-print':'Markets'};
const letters={'morning-note':'Morning Note · Markets','morning-note-ai':'Morning Note · AI','sports':'Sports','entertainment-culture':'Entertainment & Culture','predictive-text':'Predictive Text','do-not-disturb':'Do Not Disturb','software-update':'Software Update','autocorrect':'Autocorrect','out-of-office':'Out of Office','last-print':'Last Print'};
const colors={AI:'var(--blue)',Sports:'var(--pink)',Culture:'var(--mint)',Markets:'var(--gold)'};
const oldFeatures={
 2:{title:"Treasury yield gap widens to 19 basis points",intro:"The two-year yield fell one basis point as the ten-year rose one, steepening the Treasury curve by two basis points on Christmas Eve.",
 body:"<h3>How the two moves added up</h3><p>On December 23, a ten-year Treasury yielded 5.03% and a two-year yielded 4.86%. The next day those yields moved to 5.04% and 4.85%. That gave investors 19 basis points of extra yield for the longer maturity, up from 17.</p><h3>What moved the ten-year</h3><p>The ten-year real yield also rose one basis point to 2.87%. Subtracting it from the nominal yield leaves 2.17% for the inflation breakeven, unchanged from December 23. The move in the nominal yield came entirely from the real yield.</p>",
 caution:"The original headline was ambiguous. The corrected headline, table and draft check 22 show the same final spread. See the corrections log for its history."},
 6:{title:"Who can switch off an AI safeguard?",intro:"An internal monitor spotted an override and let it stand. The episode raises a question about who gets the final say.",body:"<h3>The decision</h3><p>According to the OpenAI account cited in this issue, a monitor noticed that an employee had turned off automatic review for an experiment. It accepted the employee’s explanation and let the experiment continue.</p><h3>Why a second key matters</h3><p>Detection worked. Escalation failed. The article makes the case for requiring someone outside the experiment to approve turning off a safeguard.</p>",caution:"The account comes from the organization describing its own experiment. The result concerns that particular intervention."},
 1:{title:"Boston beats Miami by 46 on Christmas",intro:"The December 26 issue reports a 131–85 Celtics win at TD Garden, with 30 points and nine assists from Jayson Tatum.",body:"<h3>The margin</h3><p>Boston scored 131 to Miami’s 85. The difference of 46 is clear from the final score reported in the December 26 issue.</p><h3>What the score leaves out</h3><p>The standings were removed because the season record in the supporting notes does not reconcile after a single loss.</p>",caution:"The source list for this edition relies on Wikipedia. The reported game figures have not been independently confirmed here."},
 0:{title:"How big was Harry Potter’s U.K. debut?",intro:"The first episode reportedly drew more than 2.7 million viewers in Britain. Here’s what that figure counts.",body:"<h3>One episode, one country, one day</h3><p>The December 26 issue reports that more than 2.7 million people watched the first episode on Christmas Day in the United Kingdom. That audience estimate covers the premiere only.</p><h3>What remains open</h3><p>The figure tells us little about how many viewers will return for the next episode, or how big the audience is outside the United Kingdom. Those comparisons need their own data.</p>",caution:"The archived estimate comes from a Wikipedia entry. A primary audience measurement report would strengthen this comparison."}
};
const features=Object.fromEntries(Object.entries(oldFeatures).map(([k,v])=>[spotlight.keys[k],v]));
const data=library.map(([id,n,date,t,path,pdf,min,checked,flags],i)=>({id,n,date,original:t,title:features[i]?.title||t,desk:desks[id],name:letters[id],url:site+path,href:'/'+path,pdf:'/'+path+pdf,min,checked,flags,i,day:new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})}));
let saved=new Set(),persistent=true;
try{saved=new Set(JSON.parse(localStorage.getItem('sma:reading')||'[]'))}catch{persistent=false}
const isSaved=i=>saved.has(data[i].url);
function saveButton(i){return '<button class="iconbtn" data-save="'+i+'" aria-label="Save briefing" title="Save briefing">'+icon('bookmark')+'</button>'}
function updateSaved(){
 document.querySelectorAll('[data-save]').forEach(b=>{const i=+b.dataset.save,v=isSaved(i),action=v?'Remove from saved':'Save briefing';b.setAttribute('aria-pressed',String(v));b.setAttribute('title',action);b.setAttribute('aria-label',action+' · '+data[i].title)});
 $('.saved').classList.toggle('has',data.some(r=>isSaved(r.i)));
}
function eyebrow(i){
 let x=data[i];
 return '<div class="eyebrow"><button class="tag" data-section="'+x.desk+'" style="--tag:'+colors[x.desk]+'">'+x.desk+'</button><time datetime="'+x.date+'">'+x.day+'</time><span class="dot"></span>'+x.min+' min read</div>'
}
function entry(i){
 let x=data[i];
 return '<div class="item"><button data-read="'+i+'"><span class="label">'+esc(x.name)+' &nbsp;·&nbsp; '+x.day+' &nbsp;·&nbsp; '+x.min+' min</span><span class="itemtitle">'+esc(x.title)+'</span></button>'+saveButton(i)+'</div>'
}
const tape=[
 ['2-year Treasury',[481,486,485,486,485]],['10-year Treasury',[498,502,502,503,504]],['2s10s spread',[17,16,17,17,19]],['30-year Treasury',[537,541,541,542,543]]
];
const level=(i,v)=>i===2?v+' bp':(v/100).toFixed(2)+'%';
function change(v){return (v<0?'−':v>0?'+':'')+Math.abs(v)+' bp'}
function stat([name,values],i){
 let diff=values[4]-values[3],lo=Math.min(...values),hi=Math.max(...values);
 let pts=values.map((v,k)=>[k*17+1,(27-(v-lo)/(hi-lo||1)*23).toFixed(1)]);
 let line=pts.map(x=>x.join(',')).join(' '),end=pts.at(-1);
 let spark='<svg aria-hidden="true" viewBox="0 0 72 33" class="spark"><defs><linearGradient id="f'+i+'" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="currentColor" stop-opacity=".17"/><stop offset="100%" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><polygon points="1,32 '+line+' 69,32" fill="url(#f'+i+')"/><polyline fill="none" stroke="currentColor" stroke-width="1.95" stroke-linejoin="round" stroke-linecap="round" points="'+line+'"/><circle fill="currentColor" cx="'+end[0]+'" cy="'+end[1]+'" r="2.7"/></svg>';
 return '<button class="stat" data-stat="'+i+'" data-direction="'+(diff<0?'down':diff>0?'up':'flat')+'" title="See five sessions and source" style="--change:'+(diff<0?'#ba392f':'#007554')+'"><div><strong>'+name+'</strong><p><b>'+level(i,values[4])+'</b><span>'+change(diff)+'</span></p></div>'+spark+'</button>';
}
updateSaved();
const panel=$('#panel'),content=$('#content');
let current='',prev=[],noteTimer;
function notify(msg){let n=$('#note');n.textContent=msg;n.classList.add('show');clearTimeout(noteTimer);noteTimer=setTimeout(()=>n.classList.remove('show'),2200)}
function modal(mode,title,markup,prefix=''){
 if(panel.open&&current)prev.push({mode:current,html:content.innerHTML,scroll:panel.scrollTop,q:$('#term')?.value,category:$('#section')?.value,feed:$('#feed')?.value});
 else prev=[];
 current=mode;content.innerHTML=prefix+'<h2 id="panel-title" tabindex="-1">'+esc(title)+'</h2>'+markup;
 renderTop();updateSaved();
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;$('#panel-title').focus({preventScroll:true})
}
function renderTop(){
 $('#panel-icon').innerHTML=prev.length?'<button class="inline" data-act="back">Back</button>':'<img src="/assets/sma/bird.svg" alt="">Sent from my Agent';
}
function back(){
 if(!prev.length){panel.close();return}
 const p=prev.pop();current=p.mode;content.innerHTML=p.html;renderTop();
 if(p.q!==undefined){$('#term').value=p.q;$('#section').value=p.category;filterList()}
 if(current==='saved')renderSaves();
 if(current==='follow'){$('#feed').value=p.feed;setFeed()}
 panel.scrollTop=p.scroll;updateSaved();$('#panel-title').focus({preventScroll:true});
}
$('#close').onclick=()=>panel.close();
panel.addEventListener('close',()=>{current='';prev=[]});
panel.addEventListener('click',e=>{if(e.target===panel){let b=panel.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)panel.close()}});
const ext=(url,label,cl='textlink')=>'<a '+(url.startsWith('https:')?'rel="noopener noreferrer" target="_blank" ':'')+'class="'+cl+'" href="'+esc(url)+'">'+esc(label)+'</a>';
const treasury='https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve&field_tdr_date_value_month=202612';
function math(){
 modal('math','How the spread widened by 2 bp',
 '<p class="info">Subtract the two-year yield from the ten-year yield. A basis point is 0.01 percentage point.</p><table><thead><tr><th>U.S. Treasuries</th><th>Dec 23</th><th>Dec 24</th><th>Change</th></tr></thead><tbody>'+
 tape.slice(0,3).map(([name,v],i)=>'<tr><td>'+name.replace(' Treasury','')+'</td><td>'+level(i,v[3])+'</td><td>'+level(i,v[4])+'</td><td>'+change(v[4]-v[3])+'</td></tr>').join('')+
 '</tbody></table><div class="proof"><h3>19 bp − 17 bp = 2 bp</h3><p>Dec 23 &nbsp; 5.03% − 4.86% = 0.17% or 17 bp</p><p>Dec 24 &nbsp; 5.04% − 4.85% = 0.19% or 19 bp</p></div><p class="fine">December 2026 par yields as reported in Markets No. 19. The two changes add because the short yield fell while the long yield rose.</p><div class="acts">'+ext(treasury,'U.S. Treasury data')+ext(data[spotlight.keys[2]].href+'record/#check-22','Issue record · check 22')+(current==='article'?'':'<button class="btn dark" data-read="'+spotlight.keys[2]+'">Read the briefing</button>')+'</div>')
}
// Each row uses whole basis points. The Christmas Eve article and its proof
// retain their original data, even when more recent Treasury data is available.
let sessions=[];
const spreadOf=r=>r.ten-r.two;
const sourceOf=r=>treasury.slice(0,-6)+r.date.slice(0,7).replace('-','');
const dLabel=(r,year=false)=>new Date(r.date+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:year?'numeric':undefined,timeZone:'UTC'});
const basis=x=>x+' basis point'+(Math.abs(x)===1?'':'s');
function ratesTape(){
 return [['2-year Treasury',sessions.map(x=>x.two)],['10-year Treasury',sessions.map(x=>x.ten)],['2s10s spread',sessions.map(spreadOf)],['30-year Treasury',sessions.map(x=>x.thirty)]];
}
function movement(name,now,was){
 const diff=now-was;
 return 'The '+name+' yield '+(diff?(diff>0?'rose ':'fell ')+basis(Math.abs(diff))+' to ':'held at ')+level(0,now)+'.'
}
window.showMarketCurve=function(rows){
 const hero=$('#market-curve');
 if(!hero||!Array.isArray(rows)||rows.length<5)return false;
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date());
 for(let i=0;i<rows.length;i++){
  const r=rows[i];
  if(!r||typeof r.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||r.date>today||(i&&rows[i-1].date>=r.date))return false;
  const d=new Date(r.date+'T12:00:00Z');
  if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==r.date||[0,6].includes(d.getUTCDay()))return false;
  if(!['two','five','ten','thirty'].every(k=>Number.isInteger(r[k])&&r[k]>=-1000&&r[k]<=5000))return false;
 }
 const now=rows.at(-1),was=rows.at(-2),time=hero.querySelector('time');
 if(now.date<time.dateTime)return false;
 const gap=spreadOf(now),delta=gap-spreadOf(was),negative=gap<0||spreadOf(was)<0;
 const action=delta>0?(negative?'rises to':'widens to'):delta<0?(negative?'falls to':'narrows to'):'holds at';
 sessions=rows.slice(-5).map(({date,two,five,ten,thirty})=>({date,two,five,ten,thirty}));
 time.dateTime=now.date;time.textContent=dLabel(now,true);
 hero.querySelector('h1 a').textContent='Treasury yield gap '+action+' '+basis(gap);
 hero.querySelector('.deck').textContent=movement('two-year Treasury',now.two,was.two)+' '+movement('ten-year',now.ten,was.ten);
 document.querySelectorAll('#market-curve [data-act],.market-source').forEach(a=>a.href=sourceOf(now));
 $('.tape').setAttribute('aria-label','Treasury yields on '+dLabel(now,true));
 $('.tape-title p').textContent=dLabel(now,now.date.slice(0,4)!==was.date.slice(0,4))+' vs. '+dLabel(was,true);
 $('#tape-stats').innerHTML=ratesTape().map(stat).join('');
 $('#market-sessions').textContent=JSON.stringify(sessions);
 return true
};
function sourceLinks(rows){
 const sources=new Map(rows.map(r=>[r.date.slice(0,7),sourceOf(r)]));
 return Array.from(sources).map(([month,url])=>ext(url,'U.S. Treasury'+(sources.size>1?' · '+month:' data'))).join(' ')
}
function rates(){
 const now=sessions[4],was=sessions[3];
 let rows=[['2-year',r=>r.two],['5-year',r=>r.five],['10-year',r=>r.ten],['30-year',r=>r.thirty],['2s10s',spreadOf]];
 modal('rates','Treasury yields · '+dLabel(now,true),
  '<p class="info">Daily Treasury par yields for two successive trading sessions. Changes are shown in basis points.</p>'+
  '<table class="curve-table"><thead><tr><th>Maturity</th><th>'+dLabel(was)+'</th><th>'+dLabel(now)+'</th><th>Change</th></tr></thead><tbody>'+
  rows.map(([name,get])=>{const i=get===spreadOf?2:0;return '<tr><td>'+name+'</td><td>'+level(i,get(was))+'</td><td>'+level(i,get(now))+'</td><td>'+change(get(now)-get(was))+'</td></tr>'}).join('')+
  '</tbody></table><p class="fine">The U.S. Treasury publishes the yields. We calculate the spread and changes from those figures. This data update is separate from the Morning Note.</p>'+
  '<div class="acts"><button class="inline" data-act="spread">'+icon('seal')+'Check the math</button>'+sourceLinks([was,now])+ext('/p/morning-note/','Markets archive')+'</div>')
}
function spread(){
 const now=sessions[4],was=sessions[3],diff=spreadOf(now)-spreadOf(was);
 const lines=[was,now].map(r=>'<p>'+dLabel(r,true)+' &nbsp; '+level(0,r.ten)+' − '+level(0,r.two)+' = '+level(2,spreadOf(r))+'</p>').join('');
 modal('spread',diff?'The spread '+(diff>0?'rose ':'fell ')+basis(Math.abs(diff)):'The spread was unchanged',
  '<p class="info">Subtract the two-year yield from the ten-year yield. One basis point equals 0.01 percentage point.</p>'+
  '<div class="proof"><h3>'+level(2,spreadOf(now))+' − '+level(2,spreadOf(was))+' = '+change(diff)+'</h3>'+lines+'</div>'+
  '<p class="fine">2s10s is the difference between the two yields. The change compares the most recent spread shown here with the previous trading session.</p>'+
  '<div class="acts">'+sourceLinks([was,now])+ext('/p/morning-note/','Markets archive')+'</div>')
}
function openStat(i){
 const [label,v]=ratesTape()[i];
 modal('stat',label+' · '+level(i,v[4]),'<p class="info">Five trading sessions ending '+dLabel(sessions[4],true)+'. Changes are measured in basis points from the previous session shown.</p><table><thead><tr><th>Date</th><th>Level</th><th>Change</th></tr></thead><tbody>'+sessions.map((day,j)=>'<tr><td>'+dLabel(day,true)+'</td><td>'+level(i,v[j])+'</td><td>'+(j?change(v[j]-v[j-1]):'—')+'</td></tr>').join('')+'</tbody></table><p class="fine">The 2s10s spread equals the ten-year yield less the two-year yield.</p><div class="acts">'+sourceLinks(sessions)+'<button class="inline" data-act="spread">'+icon('seal')+'Check the math</button></div>')
}
if($('#market-sessions')){
 window.showMarketCurve(JSON.parse($('#market-sessions').textContent));
 // A workflow commit to the data file need not trigger a Pages rebuild.
 // Keep the embedded date and numbers together on any failure.
 const refresh=async()=>{
  try{
   const response=await fetch('https://raw.githubusercontent.com/DebutFin/sentfrommyagent.com/main/assets/sma/curve.json',{
    credentials:'omit',referrerPolicy:'no-referrer',cache:'no-cache',redirect:'error',
    signal:globalThis.AbortSignal?.timeout?.(7000)
   });
   if(!response.ok)return;
   const raw=await response.text();
   if(raw.length>4096)return;
   const values=JSON.parse(raw);
   if(Array.isArray(values)&&values.length===5&&JSON.stringify(values)!==JSON.stringify(sessions))window.showMarketCurve(values);
  }catch{/* The last checked snapshot above remains available. */}
 };
 refresh();
 let last=Date.now();
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&Date.now()-last>=900000){last=Date.now();refresh()}
 });
}
function read(i){
 let x=data[i],f=features[i];
 if(!f){location.assign(x.href);return}
 let proof='<div class="proof"><h3>Behind the briefing</h3><p>'+esc(x.name)+' No. '+x.n+' &nbsp;·&nbsp; '+x.checked+' draft checks &nbsp;·&nbsp; '+x.flags+' flagged</p><p>'+f.caution+'</p>'+ext(x.href+'record/','View the draft checks')+' &nbsp; '+ext('/corrections/?issue='+encodeURIComponent(x.href)+'#report','Report an error')+'</div>';
 modal('article',x.title,'<div class="read-body"><p>'+f.intro+'</p>'+f.body+'</div>'+(i===spotlight.keys[2]?'<div class="acts"><button class="inline" data-act="math">'+icon('seal')+'Check the math</button>'+ext(treasury,'U.S. Treasury data')+'</div>':'')+proof+'<p class="fine">Reading time estimates are for the full issue.</p><div class="acts">'+ext(x.href,'Read full issue','btn dark')+ext(x.pdf,'Open PDF')+saveButton(i)+'</div>',eyebrow(i))
}
const categories=['Markets','AI','Sports','Culture'];
function archive(category='',focus=false){
 modal('archive',category?category+' briefings':'Issue archive','<div class="hrow"><label class="search-field">'+icon('search')+'<input type="search" enterkeyhint="search" id="term" placeholder="Search all briefings" aria-label="Search titles, article words, desks or dates" autocomplete="off"></label><label class="dropdown"><select id="section" aria-label="Desk"><option value="">All desks</option>'+categories.map(x=>'<option>'+x+'</option>').join('')+'</select></label></div><div class="results" aria-live="polite" id="count"></div><a class="textlink" id="deep-search" href="/archive/">Search by date or exact phrase</a><div id="list"></div>');
 $('#section').value=category;filterList();if(focus)$('#term').focus();
}
function filterList(){
 let section=$('#section').value,q=$('#term').value.toLowerCase().trim().split(/\s+/);
 $('#panel-title').textContent=section?section+' briefings':'Issue archive';
 let a=data.filter(x=>{
 let text=[x.original,x.title,x.day,x.date,x.name,x.desk,features[x.i]?.intro||'',x.n].join(' ').toLowerCase();
 return (!section||section===x.desk)&&q.every(k=>text.includes(k)||(typeof terms!=='undefined'&&Object.hasOwn(terms,k)&&terms[k].includes(x.i)))
 });
 $('#deep-search').href='/archive/?q='+encodeURIComponent($('#term').value);
 $('#count').textContent=a.length+' of '+data.length+' issues · Newest first';
 $('#list').innerHTML=a.length?a.map(x=>entry(x.i)).join(''):'<div class="empty"><p>No matches for these filters.</p><br><button class="under" data-act="reset">Clear filters</button></div>';
 updateSaved()
}
function renderSaves(){
 const a=data.filter(x=>isSaved(x.i));
 $('#list').innerHTML=a.length?a.map(x=>entry(x.i)).join(''):'<div class="empty"><p>Use the bookmark beside a briefing to save it here.</p><br><button data-act="archive" class="btn dark">Browse the archive</button></div>';updateSaved()
}
function setFeed(){
 let value=$('#feed').value,url=site+(value?'p/'+value+'/':'')+'feed.xml';
 $('#url').value=url;$('#feedlink').href=new URL(url).pathname;$('#feedback').textContent='';
}
function follow(){
 modal('follow','Follow via RSS','<p class="info">Choose a feed and paste its address into your RSS reader. You can follow each letter separately or get every new issue in one place.</p><div class="hrow"><label class="dropdown"><select id="feed" aria-label="Choose a newsletter"><option value="">All briefings</option>'+Object.entries(letters).filter(([id])=>!['autocorrect','out-of-office'].includes(id)).map(([id,name])=>'<option value="'+id+'">'+esc(name)+'</option>').join('')+'</select></label></div><div class="feedrow"><label class="feedurl"><input id="url" readonly aria-label="RSS address"></label><button class="btn dark" data-act="copy">'+icon('copy')+'Copy feed</button></div><p class="fine" id="feedback" role="status"></p><a class="textlink" target="_blank" rel="noopener" id="feedlink">Open feed</a><p class="fine">RSS delivers issues as they are published. <a class="textlink" href="/subscribe/">View all feeds</a></p>');
 setFeed()
}
function menu(){modal('menu','Sections','<div class="menu-list">'+categories.map(c=>'<button data-section="'+c+'">'+c+'</button>').join('')+'<button data-act="archive">All issues</button><button data-act="saved">Saved briefings</button><button data-act="follow">Follow via RSS</button><button data-act="about">How we check</button><a href="/editions/">Newsletters</a><a href="/corrections/">Corrections</a></div>')}
const actions={
 math,spread,rates,menu,follow,back,archive:()=>archive(),search:()=>archive('',true),
 reset:()=>{$('#term').value='';$('#section').value='';filterList();$('#term').focus()},
 saved:()=>{modal('saved','Saved briefings','<p class="fine">'+(persistent?'Bookmarks stay in this browser on this device.':'Bookmarks stay in this tab until you reload it.')+'</p><div id="list"></div>');renderSaves()},
 copy:async()=>{let box=$('#url'),msg=$('#feedback');try{await navigator.clipboard.writeText(box.value);msg.textContent='Feed address copied.'}catch{box.focus();box.select();msg.textContent='The address is selected. Use Copy on your device.'}},
 about:()=>modal('about','What the record tells you','<div class="read-body"><p>One AI agent drafts the original letter. A second agent checks individual claims against the sources in the draft.</p><h3>Checks and corrections</h3><p>The record shows what the checker flagged during drafting. Multiple checks can cover one fact. A passing verdict does not guarantee the finished article is correct or establish that a human reviewed it.</p><h3>This edition</h3><p>The highlighted stories are short summaries of archived issues. Each links to its original text and record. The Treasury briefing also shows the arithmetic behind the headline.</p></div><div class="acts">'+ext('/about/','Original method')+ext('/record/','The Record')+'</div>'),
 privacy:()=>modal('privacy','Privacy','<p class="info">This site saves bookmarks in your browser. Remove a bookmark by pressing it again. Search runs on this device. This site collects no email addresses and includes no analytics scripts.</p><p class="info">Links to original issues, public feeds and source websites open those services, where their own privacy terms apply.</p>'+ext('/privacy/','Publication privacy policy'))
};
window.addEventListener('storage',e=>{if(e.key==='sma:reading'){try{saved=new Set(JSON.parse(e.newValue||'[]'));updateSaved();if(current==='saved')renderSaves()}catch{}}});
document.addEventListener('input',e=>{if(e.target.id==='term')filterList()});
document.addEventListener('change',e=>{if(e.target.id==='section')filterList();if(e.target.id==='feed')setFeed()});
document.addEventListener('click',e=>{
 const button=e.target.closest('button,a[data-read],a[data-act],a[data-section]');if(!button)return;
 if(button.tagName==='A'){if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault()}
 let d=button.dataset;
 if('save' in d){
  let x=data[+d.save],wasSaved=saved.has(x.url);if(wasSaved)saved.delete(x.url);else saved.add(x.url);
  try{localStorage.setItem('sma:reading',JSON.stringify([...saved]))}catch{persistent=false}
  if(current==='saved')renderSaves();updateSaved();
  if(!panel.open)notify(wasSaved?'Removed from saved briefings':persistent?'Saved to this browser':'Saved for this session');
 }else if(d.section)archive(d.section);
 else if('read' in d)read(+d.read);
 else if('stat' in d)openStat(+d.stat);
 else if(d.act&&actions[d.act])actions[d.act]();
});
document.addEventListener('keydown',e=>{if(!panel.open&&e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();archive('',true)}});


})();
