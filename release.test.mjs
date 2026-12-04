import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
test('serves the reviewed bank and all offline assets',async t=>{
  const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'0'}});
  t.after(()=>child.kill());
  const [msg]=await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('Server exited during startup');})]);
  const base='http://127.0.0.1:'+msg.toString().trim().split(' ').pop();
  const sw=await (await fetch(base+'/sw.js')).text();
  const assets=Array.from(sw.split('const ASSETS=[')[1].split('];')[0].matchAll(/'([^']+)'/g),m=>m[1]);
  for(const asset of assets){
    const res=await fetch(new URL(asset,base));
    assert.equal(res.status,200,asset);
    assert.deepEqual(Buffer.from(await res.arrayBuffer()),await readFile('public/'+(asset==='./'?'index.html':asset)));
  }
  const html=await (await fetch(base)).text();
  const bank=JSON.parse(html.split('const bank=')[1].split(';const pilot=')[0]);
  const pilot=JSON.parse(html.split('const pilot=')[1].split(';\nconst $=')[0]);
  const ids=new Set(bank.map(q=>q.id));
  assert.equal(ids.size,531);assert.equal(bank.length,531);
  assert.ok(bank.every(q=>q.assessment_enabled===false));
  assert.equal(pilot.questions.length,50);
  assert.ok(pilot.sessions.flat().every(id=>ids.has(id)&&id!=='NOTE-046'));
  assert.equal((await fetch(base+'/package.json')).status,404);
});
