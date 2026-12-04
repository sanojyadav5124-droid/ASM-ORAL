const DB_NAME='MarineExaminerDB',DB_VERSION=5;
const STORES=['questions','knowledge','chunks','sessions','settings'];
function openDB(){return new Promise((res,rej)=>{const r=indexedDB.open(DB_NAME,DB_VERSION);
 r.onupgradeneeded=()=>{const d=r.result;for(const s of STORES)if(!d.objectStoreNames.contains(s))d.createObjectStore(s,{keyPath:'id'});};
 r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();res(r.result);};r.onerror=()=>rej(r.error);r.onblocked=()=>rej(Error("Database upgrade blocked; close other app tabs."));});}
async function put(store,obj){const d=await openDB();return new Promise((res,rej)=>{const t=d.transaction(store,'readwrite');t.objectStore(store).put(obj);t.oncomplete=()=>{d.close();res(obj);};t.onabort=()=>{d.close();rej(t.error||Error('Write aborted'));};});}
async function all(store){const d=await openDB();return new Promise((res,rej)=>{const t=d.transaction(store,'readonly');const r=t.objectStore(store).getAll();t.oncomplete=()=>{d.close();res(r.result);};t.onabort=()=>{d.close();rej(t.error||Error('Read aborted'));};});}
async function get(store,id){const d=await openDB();return new Promise((res,rej)=>{const t=d.transaction(store,'readonly');const r=t.objectStore(store).get(id);t.oncomplete=()=>{d.close();res(r.result);};t.onabort=()=>{d.close();rej(t.error||Error('Read aborted'));};});}
async function clearStore(store){const d=await openDB();return new Promise((res,rej)=>{const t=d.transaction(store,'readwrite');t.objectStore(store).clear();t.oncomplete=()=>{d.close();res();};t.onabort=()=>{d.close();rej(t.error||Error('Clear aborted'));};});}

async function del(store,id){const d=await openDB();return new Promise((res,rej)=>{const t=d.transaction(store,'readwrite');t.objectStore(store).delete(id);t.oncomplete=()=>{d.close();res(true);};t.onabort=()=>{d.close();rej(t.error||Error('Delete aborted'));};});}

async function restoreAtomic(stores){const d=await openDB();try{await new Promise((resolve,reject)=>{const tx=d.transaction(STORES,'readwrite');tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('Restore aborted'));try{for(const n of STORES){const store=tx.objectStore(n);store.clear();for(const item of stores[n])store.put(item);}}catch(e){tx.abort();reject(e);}});}finally{d.close();}}

async function mergePacksAtomic(packs){const d=await openDB();try{return await new Promise((resolve,reject)=>{const tx=d.transaction('settings','readwrite'),store=tx.objectStore('settings'),results=[];let i=0,error;tx.oncomplete=()=>resolve(results);tx.onabort=()=>reject(error||tx.error||Error('Import aborted'));function next(){if(i===packs.length)return;try{const p=packs[i++],type=centreValidate(p),key=centreTypes[type].key,r=store.get(key);r.onsuccess=()=>{try{const m=centreMerge(r.result?.pack,p,type);store.put({id:key,pack:m.pack});results.push(type+': '+m.added+' added, '+m.skipped+' existing IDs');next();}catch(e){error=e;tx.abort();}};}catch(e){error=e;tx.abort();}}next();});}finally{d.close();}}
