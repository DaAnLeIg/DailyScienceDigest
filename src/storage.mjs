import {validateSaved,doiNorm, normalizedTitle} from './digest-core.mjs';
const NAME='daily-science-digest-v3',VERSION=1;
let openPromise;
export function openDatabase(){
  if(!openPromise)openPromise=new Promise((res,rej)=>{
    if(!globalThis.indexedDB)return rej(Error('IndexedDB unavailable'));
    const r=indexedDB.open(NAME,VERSION);r.onupgradeneeded=()=>{for(const name of ['bookmarks','translations','cache'])if(!r.result.objectStoreNames.contains(name))r.result.createObjectStore(name)};
    r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);r.onblocked=()=>rej(Error('Database blocked'));
  }).catch(e=>{openPromise=null;throw e});
  return openPromise;
}
export async function get(store,key){let db=await openDatabase();return new Promise((res,rej)=>{const r=db.transaction(store,'readonly').objectStore(store).get(key);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
export async function getAll(store){let db=await openDatabase();return new Promise((res,rej)=>{const r=db.transaction(store,'readonly').objectStore(store).getAll();r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
export async function put(store,key,x){let db=await openDatabase();return new Promise((res,rej)=>{let tx=db.transaction(store,'readwrite');tx.objectStore(store).put(x,key);tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error||Error('Storage aborted'))})}
export async function remove(store,key){let db=await openDatabase();return new Promise((res,rej)=>{let tx=db.transaction(store,'readwrite');tx.objectStore(store).delete(key);tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error||Error('Storage aborted'))})}
export function bookmarkMatches(a,b){
  if(a.doi&&b.doi)return doiNorm(a.doi)===doiNorm(b.doi);
  return a.id===b.id||a.pmid&&a.pmid===b.pmid||a.pmcid&&a.pmcid===b.pmcid||(normalizedTitle(a.title).length>=24&&normalizedTitle(a.title)===normalizedTitle(b.title)&&a.date.slice(0,10)===b.date.slice(0,10));
}
export async function saveBookmark(a){
  const all=await getAll('bookmarks'),existing=all.find(b=>bookmarkMatches(a,b));
  const record=validateSaved({...a,savedAt:existing?.savedAt||new Date().toISOString()});
  if(!record)throw Error('Invalid article');
  if(existing)record.id=existing.id;
  await put('bookmarks',record.id,record);return record;
}
export async function importBookmarks(value){
  if(value?.schema!==1||!Array.isArray(value.bookmarks)||value.bookmarks.length>50000)throw Error('Invalid bookmark file');
  const clean=value.bookmarks.map(validateSaved);if(clean.some(x=>!x))throw Error('Invalid bookmark entry');
  // Single transaction: corrupt JSON or storage failure cannot replace existing bookmarks.
  const db=await openDatabase();
  return new Promise((res,rej)=>{
    const tx=db.transaction('bookmarks','readwrite'),store=tx.objectStore('bookmarks'),r=store.getAll();
    r.onsuccess=()=>{const items=r.result;for(const a of clean){if(items.some(b=>bookmarkMatches(a,b)))continue;store.put(a,a.id);items.push(a)}};
    tx.oncomplete=()=>res(clean.length);tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error||Error('Import aborted'));
  });
}

const jerusalemDate=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit'});
// A successful HTTP request after midnight may still return yesterday's publication.
export function currentSnapshot(snapshot,now=Date.now()){
  const generated=Date.parse(snapshot?.generatedAt);
  return snapshot?.schema===3 && snapshot.success===true && Array.isArray(snapshot.articles) &&
    Number.isFinite(generated) && generated<=now && jerusalemDate.format(generated)===jerusalemDate.format(now);
}
