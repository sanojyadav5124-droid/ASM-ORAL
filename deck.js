'use strict';
const tabs = ['Overview','Oral','Study','Progress'];
let current, sessions = [];
function button(text, action) {
  const b = document.createElement('button');
  b.textContent = text;
  b.onclick = action;
  return b;
}
function paragraph(parent, text) {
  if (!text) return;
  const p=document.createElement('p'); p.textContent=text; parent.append(p);
}
function syncHeader(){ $('startBtn').textContent = S ? 'Resume oral' : 'Start oral'; }
function pauseVoice(){if(listening)stopMic();if(TTSok)speechSynthesis.cancel();}
function navigate(){
  const name=decodeURI(location.hash.slice(1));
  current=tabs.includes(name)?name:'Overview';
  if(current!=='Oral'){pauseVoice();stopCamera();}
  tabs.forEach(t=>$(t).hidden=t!==current);
  document.querySelectorAll('[data-tab]').forEach(b=>{
    if(b.dataset.tab===current)b.setAttribute('aria-current','page');
    else b.removeAttribute('aria-current');
  });
  document.querySelector('main').scrollTop=0;
}
function go(t){location.hash='#'+t;navigate();}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>go(b.dataset.tab));
window.addEventListener('hashchange',navigate);
$('startBtn').onclick=()=>go('Oral');
const guides={
 Overview:['Installation and offline use','On Windows extract the ZIP and open index.html directly in Edge. For installed mode or existing localhost history, run START_WINDOWS.bat with Python 3 installed. Keep the window open for setup. On iPhone, open the privately HTTPS-hosted app in Safari and use Share → Add to Home Screen. Wait for Offline ready on Overview before disconnecting. Use the same address and browser when returning.'],
 Oral:['Answering and marking','Choose practice for ten unscored questions, or a manual set for ten linked scenarios. Tap Speak answer, review the transcript and submit. Type or edit opens the keyboard. Manual scenarios ask their follow-up before revealing the rubric. Select each idea demonstrated and record the follow-up separately. Continue accepts the review. Finish session saves completed reviews. Switching tabs or opening this guide keeps the current answer in this open page. Resume oral restores your question, draft answer and pending manual marks after a refresh on the same browser and site address.'],
 Study:['Finding questions and traps','Search by ID, wording or topic. Choose Theory only, Regulatory citation or Practical or other source to narrow the bank. Common traps shows questions with a documented critical error in the pilot. Open a question to see its answer and reference. NOTE-046 carries an unresolved attribution.'],
 Progress:['Saved sessions and revision','Select a session to review the questions and your answers. Manual sessions show the points awarded and follow-up outcome. Use Review question to revisit an item in Study. History belongs to this browser and site address. The shell backup tools are accessible below after finishing your oral.'],
 Voice:['Microphone, speaker and camera','Read questions aloud is selected by default. Select Speak answer and grant microphone access if prompted. If recognition needs internet or permission is denied, type in the same box. During an oral, select Enable camera for a live candidate preview. The preview closes when you leave Oral, open Guide, switch away from the app or finish. Video stays on the device and is not recorded.'],
 Storage:['Backup and troubleshooting','Use Backup / transfer in shell tools before changing browser, device or site address. Keep your exported backup. If offline readiness fails, reopen online and allow the first installation to finish. If a save fails, keep the session open and retry Finish session.']
};
$('guideBtn').onclick=()=>{
  stopCamera();pauseVoice();$('chapters').replaceChildren();
  for(const [key,[title,body]] of Object.entries(guides)){
    const d=document.createElement('details'),h=document.createElement('summary');h.textContent=title;
    d.append(h);paragraph(d,body);d.open=key===current;$('chapters').append(d);
  }
  $('toolsLink').hidden=!!S;$('guide').showModal();
};
function openPanel(panel){
  panel.hidden=false;panel.parentElement.classList.add('selected');
  panel.replaceChildren(button('Back to list',()=>{panel.hidden=true;panel.parentElement.classList.remove('selected');}));
}
function showQuestion(q){
  const panel=$('detail');openPanel(panel);
  paragraph(panel,q.id+' · '+q.topic);const h=document.createElement('h2');h.textContent=q.q;panel.append(h);
  paragraph(panel,q.m);paragraph(panel,q.reg);if(q.id==='NOTE-046')paragraph(panel,q.review_reason);
  if(pilots.get(q.id)?.critical_error)paragraph(panel,'Common trap · '+pilots.get(q.id).critical_error);
  for(const url of q.evidence_urls||[]){if(!/^https?:\/\//.test(url))continue;const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.textContent=new URL(url).hostname;panel.append(a,document.createElement('br'));}
}
for(const v of ['All questions',...new Set(bank.map(q=>q.classification)),'Common traps'])$('filter').add(new Option(v,v));
function study(){
  const term=$('search').value.trim().toLowerCase(),group=$('filter').value;
  const rows=bank.filter(q=>(group==='All questions'||group===q.classification||(group==='Common traps'&&pilots.get(q.id)?.critical_error))&&[q.q,q.id,q.topic].join(' ').toLowerCase().includes(term));
  $('detail').hidden=true;$('detail').parentElement.classList.remove('selected');
  $('found').textContent=rows.length+' matching questions';$('results').replaceChildren(...rows.map(q=>button(q.id+' · '+q.q,()=>showQuestion(q))));
}
$('search').oninput=study;$('filter').onchange=study;
function report(h){
  const panel=$('report');openPanel(panel);
  paragraph(panel,h.name+' · '+h.mode+' · '+new Date(h.date).toLocaleString());
  h.records.forEach(x=>{
    const q=qs.get(x.id),p=pilots.get(x.id),d=document.createElement('details'),label=document.createElement('summary');
    label.textContent=x.id+' · '+(h.mode==='Practice'?q?.q:p?.prompt);d.append(label);
    paragraph(d,'Your answer · '+x.answer);
    if(x.followUpAnswer){paragraph(d,p?.follow_up);paragraph(d,x.followUpAnswer+' · '+x.followUpRating);}
    x.points?.forEach((v,n)=>paragraph(d,(v?'✓ ':'○ ')+(p?.essential_points[n]||'Point '+(n+1))));
    if(q)d.append(button('Review question',()=>{go('Study');showQuestion(q);}));panel.append(d);
  });
}
function caption(h){
  const pts=h.records.flatMap(x=>x.points||[]);
  return [h.name,h.mode,h.records.length+' reviewed',pts.length?pts.filter(Boolean).length+'/'+pts.length+' manually awarded':''].filter(Boolean).join(' · ');
}
async function historyList(){
  sessions=(await all('settings')).filter(x=>x.id.startsWith('reviewed-oral-')).sort((a,b)=>b.date.localeCompare(a.date));
  $('done').textContent=sessions.length;$('latest').textContent=sessions.length?caption(sessions[0]):'No saved sessions yet.';
  $('openLast').hidden=!sessions.length;$('openLast').onclick=()=>{go('Progress');report(sessions[0]);};
  $('history').replaceChildren(...sessions.map(h=>button(caption(h)+' · '+new Date(h.date).toLocaleDateString(),()=>report(h))));
  $('progressInfo').textContent=sessions.length?'Select a saved session.':'Your completed oral sessions will appear here.';
}
async function offline(){
  if(location.protocol==='file:'){$('offline').textContent='Portable mode · running from extracted files';return;}
  try{await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready;
  const cache=await caches.open('marine-examiner-release-rc2');
  $('offline').textContent=await cache.match('./index.html')?'Offline ready · app and reviewed bank saved':'Open online to complete the offline update.';}
  catch{$('offline').textContent='Offline installation requires HTTPS or localhost.';}
}
navigate();study();historyList().catch(()=>{$('progressInfo').textContent='Device storage unavailable.';});offline();

const draftKey='master-fg-active-oral-v1';
let restoring=false;
function saveDraft(){
  if(!S||!row||restoring||busy)return;
  const draft={session:S,ids:deck.map(q=>q.id),index:i,row,follow,manual,
    answer:$('answer').value,typing:!$('answer').readOnly,marks:Array.from($('marks').querySelectorAll('input'),c=>c.checked),
    rating:$('followMark')?.selectedIndex||0};
  try{localStorage.setItem(draftKey,JSON.stringify(draft));}
  catch{status('This browser could not save the draft. Keep this page open until you finish.');}
}
function clearDraft(id){
  try{if(JSON.parse(localStorage.getItem(draftKey))?.session.id===id)localStorage.removeItem(draftKey);}
  catch{status('Draft storage is unavailable.');}
}
function restoreDraft(){
  let d;
  try{
    d=JSON.parse(localStorage.getItem(draftKey));
    if(!d)return;
    const source=d.manual?pilots:qs,items=d.ids.map(id=>source.get(id));
    if(items.some(q=>!q)||!items[d.index]||items[d.index].id!==d.row.id)return;
    restoring=true;
    S=d.session;deck=items;i=d.index;manual=d.manual;row=d.row;follow=d.follow;
    const locked=S.locked,voice=S.vout;
    S.vout=false;$('setup').hidden=true;$('room').hidden=false;ask();
    $('answer').value=d.answer;answerMode(d.typing||!recognition());
    if(locked){
      $('answer').value=(follow?row.followUpAnswer:row.answer)||'[Skipped]';
      submitAnswer();
      $('marks').querySelectorAll('input').forEach((c,n)=>c.checked=!!d.marks[n]);
      if($('followMark'))$('followMark').selectedIndex=d.rating;
    }
    S.vout=voice;syncHeader();
  }catch{status('The saved draft could not be restored.');}
  finally{restoring=false;}
}
$('answer').addEventListener('input',saveDraft);
$('marks').addEventListener('change',saveDraft);
restoreDraft();
