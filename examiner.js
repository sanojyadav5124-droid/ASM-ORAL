/* V0.3 local examiner engine.
   This is deliberately deterministic and offline. It evaluates the candidate
   against the question's stored rubric instead of pretending to be a full
   generative AI model. The architecture is ready for a local model adapter in
   the next version without changing the session data format.
*/
const ExaminerEngine={
 normalize(s){return (s||'').toLowerCase().replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim()},
 tokens(s){return new Set(this.normalize(s).split(' ').filter(x=>x.length>2))},
 overlap(a,b){const A=this.tokens(a),B=this.tokens(b);if(!A.size||!B.size)return 0;let hit=0;for(const x of A)if(B.has(x))hit++;return hit/Math.max(1,B.size)},
 evaluate(question,answer){
   const text=this.normalize(answer);const points=question.essential||[];const results=points.map(p=>{const score=this.overlap(text,p);return{point:p,score,covered:score>=0.34};});
   const covered=results.filter(x=>x.covered).length;const completeness=points.length?covered/points.length:0;
   const dangerWords=['ignore','no need','do not test','enter immediately','no permit','no gas test','full speed','continue regardless','no lookout','switch off alarm','bypass'];
   const safetyFlags=[...new Set([...dangerWords,...(question.dangerous||[])].filter(w=>this.normalize(w)&&(' '+text+' ').includes(' '+this.normalize(w)+' ')))];
   const uncertainty=/\b(i don t know|not sure|maybe|i think|probably)\b/.test(text);
   const relevance=text.length>8?Math.min(1,this.overlap(text,question.question)+.15):0;
   const technical=Math.min(1,completeness*.8+relevance*.2);
   const safety=safetyFlags.length?0:1;
   const practical=question.type==='Scenario'?Math.min(1,completeness+(text.length>100?.1:0)):Math.min(1,completeness*.9+.1);
   const communication=text.length>25?1:text.length>8?.6:0;
   let score=Math.round((technical*.30+completeness*.20+practical*.20+safety*.15+relevance*.10+communication*.05)*100);
   if(safetyFlags.length)score=Math.min(score,49);
   const verdict=safetyFlags.length?'DANGEROUS':score>=80?'STRONG':score>=60?'PASS / IMPROVE':score>=40?'PARTIAL':'WEAK';
   return{score,verdict,covered,missing:results.filter(x=>!x.covered).map(x=>x.point),safetyFlags,uncertainty,details:results};
 },
 nextFollowUp(question,evaluation){
   if(evaluation.safetyFlags.length)return 'Your answer contains a potentially unsafe statement. What would you do instead, and what control or regulation requires it?';
   if(evaluation.missing.length)return `You mentioned the main idea. Explain specifically: ${evaluation.missing[0]}`;
   if(question.followups?.length)return question.followups[0];
   if(question.type==='Scenario')return 'What would you monitor continuously, and what would make you change your decision?';
   return 'Give me one practical example from shipboard operations.';
 }
};
