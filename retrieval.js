/* Small offline-first retrieval layer. No external service, embeddings, or API required. */
const KnowledgeRetrieval=(()=>{
  function normalize(s){return String(s||'').toLowerCase().replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();}
  function tokens(s){return [...new Set(normalize(s).split(' ').filter(x=>x.length>2))];}
  function score(query,text){const q=tokens(query),t=new Set(tokens(text));if(!q.length||!t.size)return 0;let hit=0;for(const x of q)if(t.has(x))hit++;const phrase=normalize(text).includes(normalize(query))?0.35:0;return Math.min(1,hit/q.length*0.65+hit/Math.max(1,t.size)*0.35+phrase);}
  function chunk(text,size=900,overlap=120){const clean=String(text||'').replace(/\r/g,'').trim();if(!clean)return [];const parts=[];let start=0;while(start<clean.length){let end=Math.min(clean.length,start+size);if(end<clean.length){const cut=clean.lastIndexOf('\n',end);if(cut>start+400)end=cut;}parts.push(clean.slice(start,end).trim());if(end>=clean.length)break;start=Math.max(start+1,end-overlap);}return parts.filter(Boolean);}
  async function indexRecord(rec){const chunks=chunk(rec.content||'');for(let i=0;i<chunks.length;i++)await put('chunks',{id:`${rec.id}-c${i}`,knowledgeId:rec.id,source:rec.source,title:rec.title,section:rec.section||'',text:chunks[i],createdAt:rec.createdAt});return chunks.length;}
  async function search(query,limit=5){const rows=await all('chunks');return rows.map(r=>({...r,relevance:score(query,`${r.title} ${r.section} ${r.text}`)})).filter(r=>r.relevance>0).sort((a,b)=>b.relevance-a.relevance).slice(0,limit);}
  async function context(query,limit=4){const hits=await search(query,limit);return{hits,text:hits.map((h,i)=>`[Reference ${i+1}] ${h.title||h.source}${h.section?` — ${h.section}`:''}\n${h.text}`).join('\n\n')};}
  async function reindexAll(){await clearStore('chunks');const rows=await all('knowledge');let count=0;for(const r of rows)count+=await indexRecord(r);return count;}
  return{chunk,indexRecord,search,context,reindexAll};
})();
