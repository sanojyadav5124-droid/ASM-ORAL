/* V0.8 question schema and transparent adaptive selection. Offline and deterministic. */
const QuestionCurriculum=(()=>{
 const TYPES=['Direct knowledge','Practical application','Scenario','Troubleshooting','Decision-making'];
 const LEVELS=['Fundamental','Conceptual','Application','Situational','Advanced'];
 function normalise(raw){
  const q={...raw};
  q.id=q.id||'q-'+crypto.randomUUID();
  q.subject=String(q.subject||'General').trim();q.topic=String(q.topic||'General').trim();
  q.subtopic=String(q.subtopic||'').trim();q.coCLevel=String(q.coCLevel||'').trim();
  q.difficulty=LEVELS.includes(q.difficulty)?q.difficulty:'Fundamental';
  q.type=TYPES.includes(q.type)?q.type:(q.type==='Scenario'?'Scenario':'Direct knowledge');
  q.question=String(q.question||'').trim();
  q.essential=Array.isArray(q.essential)?q.essential.map(String).filter(x=>x.trim()):[];
  q.acceptable=Array.isArray(q.acceptable)?q.acceptable.map(String):[];
  q.incorrect=Array.isArray(q.incorrect)?q.incorrect.map(String):[];
  q.dangerous=Array.isArray(q.dangerous)?q.dangerous.map(String):[];
  q.followups=Array.isArray(q.followups)?q.followups.map(String):[];
  q.referenceIds=Array.isArray(q.referenceIds)?q.referenceIds:[];
  q.tags=Array.isArray(q.tags)?q.tags:[];
  q.createdAt=q.createdAt||new Date().toISOString();q.updatedAt=new Date().toISOString();
  return q;
 }
 function validate(q){const errors=[];if(!q.subject)errors.push('Subject is required.');if(!q.topic)errors.push('Topic is required.');if(!q.question)errors.push('Question text is required.');if(!q.essential.length)errors.push('Add at least one essential answer point.');return errors;}
 async function linkedReferences(q){const docs=await all('knowledge');return docs.filter(d=>q.referenceIds.includes(d.id));}
 async function render(){const [questions,docs]=await Promise.all([all('questions'),all('knowledge')]);
  const host=document.querySelector('#curriculumContent');if(!host)return;
  host.innerHTML=`<div class="curriculum-summary"><b>${questions.length}</b> questions · <b>${docs.length}</b> local reference documents</div>
  <form id="questionForm" class="question-form">
   <h2>Create a structured question</h2>
   <div class="form-grid"><label>CoC level<input name="coCLevel" placeholder="e.g. OOW / Chief Mate / Master"></label><label>Subject<input name="subject" required placeholder="Navigation"></label><label>Topic<input name="topic" required placeholder="COLREG"></label><label>Subtopic<input name="subtopic" placeholder="Rule 5 — Look-out"></label><label>Difficulty<select name="difficulty">${LEVELS.map(x=>`<option>${x}</option>`).join('')}</select></label><label>Question type<select name="type">${TYPES.map(x=>`<option>${x}</option>`).join('')}</select></label></div>
   <label>Question<textarea name="question" required rows="3" placeholder="Enter the examiner's question"></textarea></label>
   <label>Essential answer points <small>One point per line</small><textarea name="essential" required rows="4" placeholder="Maintain a proper lookout\nUse sight and hearing\nUse all appropriate available means"></textarea></label>
   <label>Acceptable additional points <small>One per line</small><textarea name="acceptable" rows="2"></textarea></label>
   <label>Incorrect statements <small>One per line</small><textarea name="incorrect" rows="2"></textarea></label>
   <label>Dangerous / safety-critical statements <small>One per line — use only when confidently established</small><textarea name="dangerous" rows="2"></textarea></label>
   <label>Follow-up questions <small>One per line, ordered from basic to advanced</small><textarea name="followups" rows="3"></textarea></label>
   <label>Link local references<select name="referenceIds" multiple size="4">${docs.map(d=>`<option value="${esc(d.id)}">${esc(d.title||d.source||d.id)}</option>`).join('')}</select></label>
   <label>Tags <small>Comma-separated</small><input name="tags" placeholder="tanker, bridge watch, safety"></label>
   <button class="primary" type="submit">Save question to local bank</button><p id="questionFormStatus" class="muted small"></p>
  </form>
  <h2>Question bank (${questions.length})</h2>
  <div class="question-list">${questions.map(q=>`<article class="question"><div class="meta">${esc(q.subject)} · ${esc(q.topic)} · ${esc(q.difficulty)} · ${esc(q.type||'')}</div><h3>${esc(q.question)}</h3><p>${(q.essential||[]).length} essential points · ${(q.referenceIds||[]).length} linked reference(s) · ${(q.dangerous||[]).length} safety-critical marker(s)</p><button data-delete-question="${esc(q.id)}" class="small-button">Delete question</button></article>`).join('')||'<p class="muted">No questions yet. Add one above or load sample questions from Home.</p>'}</div>`;
  const form=host.querySelector('#questionForm');form.onsubmit=async e=>{e.preventDefault();const f=new FormData(form);const lines=k=>String(f.get(k)||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);const q=normalise({coCLevel:f.get('coCLevel'),subject:f.get('subject'),topic:f.get('topic'),subtopic:f.get('subtopic'),difficulty:f.get('difficulty'),type:f.get('type'),question:f.get('question'),essential:lines('essential'),acceptable:lines('acceptable'),incorrect:lines('incorrect'),dangerous:lines('dangerous'),followups:lines('followups'),referenceIds:[...form.elements.referenceIds.selectedOptions].map(o=>o.value),tags:String(f.get('tags')||'').split(',').map(x=>x.trim()).filter(Boolean)});const errors=validate(q);if(errors.length){host.querySelector('#questionFormStatus').textContent=errors.join(' ');return;}await put('questions',q);await render();host.querySelector('#questionFormStatus').textContent='';};
  host.querySelectorAll('[data-delete-question]').forEach(b=>b.onclick=async()=>{if(confirm('Delete this question from this device?')){await del('questions',b.dataset.deleteQuestion);await render();}});
 }
 function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
 return{normalise,validate,linkedReferences,render,TYPES,LEVELS};
})();

/* Selects the next unseen question using past deterministic outcomes. This is a transparent
   heuristic, not an official examination algorithm or a substitute for examiner judgement. */
const AdaptiveExaminer=(()=>{
 const rank={Fundamental:0,Conceptual:1,Application:2,Situational:3,Advanced:4};
 function selectNext(questions,answers,usedIds){const pool=questions.filter(q=>!usedIds.has(q.id));if(!pool.length)return null;if(!answers.length)return pool[0];
  const recent=answers.slice(-3),avg=recent.reduce((s,a)=>s+(a.score||0),0)/recent.length;
  const weakTopics=new Map();for(const a of answers){if(a.topic)weakTopics.set(a.topic,(weakTopics.get(a.topic)||0)+(100-(a.score||0)));}
  const target=avg<55?Math.max(0,Math.min(2,(rank[recent[recent.length-1].difficulty]||0)-1)):avg>=85?Math.min(4,(rank[recent[recent.length-1].difficulty]||0)+1):(rank[recent[recent.length-1].difficulty]||0);
  return pool.map((q,index)=>{const d=rank[q.difficulty]??0;const weakness=weakTopics.get(q.topic)||0;const difficultyFit=Math.abs(d-target);const repeatTopic=recent.some(a=>a.topic===q.topic)?-0.35:0;return{q,score:weakness*0.01-difficultyFit+repeatTopic-index*0.0001};}).sort((a,b)=>b.score-a.score)[0].q;
 }
 function rationale(question,answers){if(!answers.length)return 'Starting at the foundation level.';const avg=answers.slice(-3).reduce((s,a)=>s+a.score,0)/Math.min(3,answers.length);return avg<55?'Difficulty held or reduced to reinforce fundamentals.':avg>=85?'Difficulty increased where a suitable unseen question is available.':'Difficulty maintained while revisiting weaker topics.';}
 return{selectNext,rationale};
})();
