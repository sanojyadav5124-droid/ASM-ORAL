function parseMarkdown(md,source='import.md'){
 const lines=md.replace(/\r/g,'').split('\n');let title='',section='',body=[];
 for(const line of lines){if(/^#\s+/.test(line)){title=line.replace(/^#\s+/,'').trim();continue}if(/^##\s+/.test(line)){section=line.replace(/^##\s+/,'').trim();continue}body.push(line);}
 return{id:'md-'+crypto.randomUUID(),source,title,section,content:body.join('\n').trim(),createdAt:new Date().toISOString()};
}
async function importMarkdown(text,source){const rec=parseMarkdown(text,source);await put('knowledge',rec);const chunks=await KnowledgeRetrieval.indexRecord(rec);return{...rec,chunks};}
