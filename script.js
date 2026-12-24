import {CATEGORY_IDS,SECTIONS,SECTION_IDS,sanitizeSection,sanitizeSubcategories,sectionMatches,LANGUAGES,inWindow,urlSafe,doiURL,normalizedTitle} from './src/digest-core.mjs';
import {translateUI} from './src/i18n.mjs';
import {get,put,getAll,saveBookmark,remove,importBookmarks,bookmarkMatches} from './src/storage.mjs';
import {translateArticle,sourceLanguage,activateTranslation} from './src/translation.mjs';

const $=id=>document.getElementById(id), cfg=window.APP_CONFIG||{}, page=document.body.dataset.page||'digest';
let language='en',section='medicine',filters={},categories=['all'],allSaved=false,articles=[],bookmarks=[],digest=null,displayCount=60,search='',renderId=0,controller=null,loading=false,bookmarkStorage=true,loadError=false;
let translated=new Map(), translationObserver, activeTranslations=0, wakeTranslation=()=>{};
const t=key=>translateUI(language,key);
function getSetting(k){try{return localStorage.getItem('dailyScienceDigest_'+k)}catch{return null}}
function setSetting(k,v){try{localStorage.setItem('dailyScienceDigest_'+k,v)}catch{}}
function readSettings(){
  const l=getSetting('language');if(LANGUAGES.includes(l))language=l;
  let saved={};try{const parsed=JSON.parse(getSetting('sectionFilters'));if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed))saved=parsed}catch{}
  if(!Object.hasOwn(saved,'medicine'))try{saved.medicine=JSON.parse(getSetting('categories'))}catch{}
  filters=Object.fromEntries(SECTION_IDS.map(k=>[k,sanitizeSubcategories(k,saved[k])]));
  const requested=new URLSearchParams(location.search).get('section');
  section=sanitizeSection(SECTION_IDS.includes(requested)?requested:getSetting('section'));
  allSaved=page==='bookmarks'&&!SECTION_IDS.includes(requested);
  categories=filters[section];
  setSetting('section',section);
}
const sectionKey=k=>'section'+k[0].toUpperCase()+k.slice(1);
function buildSections(){
  document.body.dataset.section=section;
  const nav=$('sectionNav');nav.replaceChildren();nav.setAttribute('aria-label',t('categories'));
  const activate=(key)=>{allSaved=key==='allSaved';if(!allSaved){section=key;categories=filters[section];setSetting('section',section)}displayCount=60;buildSections();buildCategories();render()};
  for(const key of [...(page==='bookmarks'?['allSaved']:[]),...SECTION_IDS]){
    const a=el('a','section-link',t(key==='allSaved'?'allBookmarks':sectionKey(key)));
    a.dataset.section=key;a.href=key==='allSaved'?'bookmarks.html':'?section='+key;
    if((allSaved&&key==='allSaved')||(!allSaved&&section===key))a.setAttribute('aria-current','page');
    a.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();const u=new URL(location.href);if(key==='allSaved')u.searchParams.delete('section');else u.searchParams.set('section',key);history.replaceState(null,'',u);activate(key);nav.querySelector('[data-section="'+key+'"]')?.focus({preventScroll:true})});
    nav.append(a);
  }
}
function sectionList(list){return allSaved?list:list.filter(a=>sectionMatches(a,section,categories))}

const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
function link(label,url){const a=el('a','',label);a.href=urlSafe(url)||'#';a.target='_blank';a.rel='noopener noreferrer';return a}
function notice(text){const n=$('actionStatus');if(n)n.textContent=text}
function updateUI(){
  document.documentElement.lang=language;document.documentElement.dir=['he','ar'].includes(language)?'rtl':'ltr';
  $('languageSelect').value=language;
  for(const [id,k] of Object.entries({siteTitle:'siteTitle',siteSubtitle:'siteSubtitle',categoriesText:'subcategories',loadingText:'loadingArticles',navDigest:'digest',navBookmarks:'bookmarks',exportBookmarks:'exportBookmarks',importBookmarks:'importBookmarks',refreshBtn:'refresh',enableTranslation:'enableTranslation',loadMore:'loadMore',researchNotice:'researchOnly'}))if($(id))$(id).textContent=t(k);
  $('searchInput').placeholder=t('searchArticles');
  document.querySelector('#error button').textContent=t('tryAgain');
  $('noArticles').querySelector('p').textContent=page==='bookmarks'?t('emptyBookmarks'):t('noCurrent');
  for(const a of document.querySelectorAll('.footer-links a')){let key={'terms.html':'terms','policy.html':'privacyPolicy','about.html':'about'}[a.getAttribute('href')];if(key)a.textContent=t(key)}
  if(page==='bookmarks')$('siteSubtitle').textContent=t('bookmarks');
  buildSections();buildCategories();
}
function buildCategories(){
  const c=$('categoryDropdown').querySelector('.category-content');c.replaceChildren();
  $('categoryBtn').disabled=allSaved;
  for(const key of ['all',...SECTIONS[section]]){
    const row=el('div','category-item'),label=el('label'),cb=el('input');cb.type='checkbox';cb.value=key;cb.checked=categories.includes(key);label.append(cb,el('span','',t(key)));row.append(label);c.append(row);
    cb.addEventListener('change',()=>{if(key==='all'){categories=['all']}else{let set=new Set(categories.filter(x=>x!=='all'));if(cb.checked)set.add(key);else set.delete(key);categories=set.size?[...set]:['all']}filters[section]=categories;setSetting('sectionFilters',JSON.stringify(filters));displayCount=60;buildCategories();render()});
  }
  $('categoryCount').textContent=categories.includes('all')?t('all'):String(categories.length);
}
function savedFor(a){return bookmarks.find(b=>bookmarkMatches(a,b))}
function icon(name){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('width','18');svg.setAttribute('height','18');svg.setAttribute('fill',name==='saved'?'currentColor':'none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.8');svg.setAttribute('aria-hidden','true');
  const paths=name==='trash'?['M3 6h18M8 6V4h8v2M5 6l1 15h12l1-15M10 10v7M14 10v7']:['M6 4h12v17l-6-4-6 4z'];for(const d of paths){const p=document.createElementNS(ns,'path');p.setAttribute('d',d);svg.append(p)}return svg
}
function bookmarkButton(a){
  const b=el('button','btn bookmark-btn');b.type='button';const saved=!!savedFor(a);
  b.append(icon(page==='bookmarks'?'trash':saved?'saved':'bookmark'));b.setAttribute('aria-label',t(saved?'removeBookmark':'saveBookmark'));b.title=t(saved?'removeBookmark':'saveBookmark');b.setAttribute('aria-pressed',String(saved));b.disabled=!bookmarkStorage;
  b.onclick=async()=>{b.disabled=true;try{const current=savedFor(a);if(current){await remove('bookmarks',current.id);bookmarks=bookmarks.filter(x=>x.id!==current.id)}else{const currentTranslation=translated.get(language+'|'+a.id);const record=await saveBookmark({...a,translations:{...a.translations,...(currentTranslation?.status==='translated'?{[language]:{title:currentTranslation.title,abstract:currentTranslation.abstract}}:{})}});bookmarks.push(record);navigator.storage?.persist?.().catch(()=>{})}render(false)}catch(e){notice(t('storageError')+': '+e.message);b.disabled=false}};
  return b;
}
function validRecord(a){return a&&typeof a.title==='string'&&typeof a.id==='string'&&Array.isArray(a.categories)&&a.categories.some(x=>CATEGORY_IDS.includes(x))&&a.isOA===true&&urlSafe(a.originalUrl)&&urlSafe(a.oaUrl)&&typeof a.date==='string'}
function updateStatus(){
  const s=$('searchStatus');if(page==='bookmarks'){s.textContent=sectionList(bookmarks).length+' · '+t('bookmarks');return}
  if(loadError&&!digest){s.textContent=t('partialCoverage');return}
  if(!digest){s.textContent='';return}
  const partial=digest.partial||loadError;
  const labels=Object.entries(digest.statuses||{}).map(([k,v])=>k+': '+v.state+(v.count!==undefined?' ('+v.count+')':''));
  s.textContent=(digest.generatedAt?t('lastUpdate')+': '+new Date(digest.generatedAt).toLocaleString(language)+' · ':'')+sectionList(articles).length+(partial?' · '+t('partialCoverage'):'');
  s.title=labels.join('\n');
}
function selectedList(){
  let list=page==='bookmarks'?bookmarks:articles.filter(a=>inWindow(a.date));
  list=sectionList(list);
  const q=normalizedTitle(search);
  if(q)list=list.filter(a=>normalizedTitle([a.title,a.abstract,a.authors,a.source,a.doi,translated.get(language+'|'+a.id)?.title,translated.get(language+'|'+a.id)?.abstract,a.translations?.[language]?.title,a.translations?.[language]?.abstract,...a.categories.map(t)].filter(Boolean).join(' ')).includes(q));
  return list;
}
function card(a,current){
  const card=el('article','article-card'),head=el('div','article-header'),controls=el('div','article-controls');
  const state=el('span','translation-status',t('translating'));head.append(controls,el('span','article-time',a.date.slice(0,10)));controls.append(bookmarkButton(a),state);card.append(head);
  const cats=el('div','article-categories');for(const k of a.categories.filter(c=>CATEGORY_IDS.includes(c)))cats.append(el('span','article-category',t(k)));card.append(cats);
  if(a.retracted||a.retractionNotice)card.append(el('p','article-warning',t(a.retracted?'retracted':'retractionNotice')));
  if(a.preprint&&!a.retracted)card.append(el('p','article-warning',t('preprint')));
  const title=el('div','article-title',a.title);card.append(title,el('div','article-authors',a.authors||''));
  const content=el('div','article-content'),section=el('div','article-section'),p=el('p','',a.abstract||t('abstractUnavailable'));section.append(el('h4','',t('abstract')),p);content.append(section,el('hr','article-divider'),el('div','article-source',t('source')+' '+(a.source||'—')+(a.doi?' · DOI: '+a.doi:'')+(a.license?' · '+a.license:'')));card.append(content);
  const footer=el('div','article-link');footer.append(link(t('originalPublication'),a.originalUrl));if(a.oaUrl!==a.originalUrl)footer.append(link(t('openAccess'),a.oaUrl));
  for(const n of a.verifiedTrials||[])if(/^NCT\d{8}$/.test(n))footer.append(link(t('trial')+': '+n,'https://clinicaltrials.gov/study/'+n));
  if(a.categories.includes('physiotherapy'))footer.append(link(t('pedro'),'https://search.pedro.org.au/advanced-search'));card.append(footer);
  function apply(v){if(current!==renderId)return;title.textContent=v.title||a.title;p.textContent=v.abstract||t('abstractUnavailable');state.textContent=v.status==='translated'?t('machineTranslation'):v.status==='same'?'':t('originalUnavailable');state.title=v.status==='unavailable'?t('translationFailed'):state.textContent;}
  const cached=translated.get(language+'|'+a.id);if(cached)apply(cached);else if(sourceLanguage(a)===language)apply({title:a.title,abstract:a.abstract,status:'same'});
  return {card,apply,article:a};
}
function render(reset=true){
  if(reset){controller?.abort();controller=new AbortController()}else{controller?.abort();controller=new AbortController()}
  const version=++renderId,signal=controller.signal,lang=language,list=selectedList(),grid=$('articlesGrid');grid.replaceChildren();
  $('noArticles').style.display=list.length||loading?'none':'block';
  $('loadMore').hidden=list.length<=displayCount;
  const cards=list.slice(0,displayCount).map(a=>card(a,version));for(const c of cards)grid.append(c.card);updateStatus();
  translationObserver?.disconnect();
  const pending=new Set(), attempted=new Set();
  const limit=(navigator.hardwareConcurrency||2)>=6?2:1;
  function pump(){
    if(signal.aborted||document.hidden)return;
    while(activeTranslations<limit&&pending.size){
      const next=[...pending].sort((a,b)=>Math.abs(a.card.getBoundingClientRect().top)-Math.abs(b.card.getBoundingClientRect().top))[0];
      pending.delete(next);const a=next.article,k=lang+'|'+a.id;
      if(attempted.has(k)||translated.has(k))continue;
      attempted.add(k);activeTranslations++;
      (async()=>{let v;try{v=await translateArticle(a,lang,{signal})}catch{v={title:a.title,abstract:a.abstract,status:'unavailable'}}
        if(v.status!=='unavailable')translated.set(k,v);
        if(!signal.aborted)next.apply(v);
      })().finally(()=>{activeTranslations--;wakeTranslation()});
    }
  }
  wakeTranslation=pump;
  if('IntersectionObserver' in window){
    const byNode=new Map(cards.map(c=>[c.card,c]));
    translationObserver=new IntersectionObserver(entries=>{for(const e of entries){const c=byNode.get(e.target);if(e.isIntersecting)pending.add(c);else pending.delete(c)}pump()},{rootMargin:'250px'});
    for(const c of cards)translationObserver.observe(c.card);
  }else{for(const c of cards.slice(0,8))pending.add(c);pump()}

}
const jerusalemDay=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
async function refresh(force=false){
  if(page==='bookmarks')return;
  if(loading)return;loading=true;$('loading').style.display='flex';$('error').style.display='none';
  try{
    let cached;try{cached=await get('cache','digest-v3')}catch{}
    if(cached?.schema===3&&Array.isArray(cached.articles)){digest=cached;articles=cached.articles.filter(validRecord).filter(a=>inWindow(a.date));render()}
    if(!force&&cached?.success&&cached.generatedAt&&getSetting('snapshotCheckedDay')===jerusalemDay()&&articles.length)return;
    const response=await fetch(cfg.DIGEST_URL||'./data.json',{cache:'no-cache',signal:AbortSignal.timeout(20000)});
    if(!response.ok)throw Error('HTTP '+response.status);
    const fresh=await response.json();
    if(fresh.schema!==3||!Array.isArray(fresh.articles))throw Error('Unsupported digest format');
    if(!fresh.success)throw Error('No successful data sources');
    const incoming=fresh.articles.filter(validRecord).filter(a=>inWindow(a.date));
    // Do not silently hide previously verified, still current records after partial source outages.
    if(fresh.partial&&articles.length){const index=new Map(articles.map(x=>[x.id,x]));for(const a of incoming)index.set(a.id,a);articles=[...index.values()].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))}else articles=incoming;
    digest={...fresh,articles};setSetting('snapshotCheckedDay',jerusalemDay());translated.clear();loadError=false;try{await put('cache','digest-v3',digest)}catch{}
  }catch(e){loadError=true;if(!articles.length){$('error').style.display='block';$('errorText').textContent=t('partialCoverage')+'; '+t('noCurrent')}}
  finally{loading=false;$('loading').style.display='none';render()}
}
async function loadBookmarks(){try{bookmarks=await getAll('bookmarks');bookmarkStorage=true}catch{bookmarkStorage=false;notice(t('storageError'))}}
function translationRetry(){for(const [k,v] of translated)if(k.startsWith(language+'|')&&v.status==='unavailable')translated.delete(k);render()}
async function init(){
  readSettings();updateUI();await loadBookmarks();
  $('categoryBtn').onclick=()=>{$('categoryDropdown').classList.toggle('show');$('categoryBtn').setAttribute('aria-expanded',String($('categoryDropdown').classList.contains('show')))};
  document.addEventListener('click',e=>{if(!e.target.closest('.category-filter')){$('categoryDropdown').classList.remove('show');$('categoryBtn').setAttribute('aria-expanded','false')}});
  $('languageSelect').onchange=e=>{language=e.target.value;setSetting('language',language);displayCount=60;updateUI();translationRetry()};
  $('searchInput').oninput=e=>{search=e.target.value;$('clearSearchBtn').style.display=search?'flex':'none';displayCount=60;render()};
  $('searchBtn').onclick=()=>render();$('clearSearchBtn').onclick=()=>{$('searchInput').value='';search='';$('clearSearchBtn').style.display='none';render()};
  $('refreshBtn').onclick=()=>refresh(true);$('loadMore').onclick=()=>{displayCount+=60;render()};
  if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)&&!$('loadMore').hidden){displayCount+=60;render()}},{rootMargin:'180px'});observer.observe($('loadMore'))}$('enableTranslation').onclick=async()=>{try{if(language!=='en'&&globalThis.Translator)await activateTranslation('en',language)}catch{}translationRetry()};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)wakeTranslation()});
  $('exportBookmarks').onclick=()=>{const b=new Blob([JSON.stringify({schema:1,bookmarks},null,2)],{type:'application/json'});const a=el('a');a.href=URL.createObjectURL(b);a.download='daily-science-bookmarks.json';document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)};
  $('importBookmarks').onclick=()=>$('bookmarkInput').click();
  $('bookmarkInput').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>50*1024*1024)throw Error('File too large');await importBookmarks(JSON.parse(await f.text()));await loadBookmarks();render()}catch(err){notice(t('storageError')+': '+err.message)}finally{e.target.value=''}};
  window.addEventListener('focus',async()=>{await loadBookmarks();render()});
  if(page==='bookmarks'){$('loading').style.display='none';$('bookmarkTools').hidden=false;$('refreshBtn').hidden=true;render()}else{$('bookmarkTools').hidden=true;await refresh()}
}
document.addEventListener('DOMContentLoaded',init,{once:true});
