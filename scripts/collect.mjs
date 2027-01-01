import {reviewedAdapters} from './reviewed-feeds.mjs';
import {readFile,writeFile,rename} from 'node:fs/promises';
import {collect} from '../src/sources.mjs';
import {inWindow,LANGUAGES,reusableLicense,classify,SECTIONS} from '../src/digest-core.mjs';
const env=process.env;
const path=new URL('../data.json',import.meta.url),tmp=new URL('../data.json.tmp',import.meta.url);
const opts={extraAdapters:reviewedAdapters(),contactEmail:env.UNPAYWALL_EMAIL||env.CONTACT_EMAIL,openAlexKey:env.OPENALEX_API_KEY,ncbiKey:env.NCBI_API_KEY,maxPages:env.SOURCE_MAX_PAGES,enrichmentLimit:env.UNPAYWALL_LIMIT,trialLimit:env.TRIAL_LIMIT};
if(env.PEDRO_RECORDS_FILE){const records=JSON.parse(await readFile(env.PEDRO_RECORDS_FILE,'utf8'));if(!Array.isArray(records))throw Error('PEDro feed must be an authorized JSON array');opts.pedroRecords=records}
const digest=await collect(opts);
for(const [k,v] of Object.entries(digest.statuses))console.log(k,v.state,v.count??'',v.notes||'');
if(!digest.success)throw Error('All discovery sources failed; previous data.json retained.');
let previous;try{previous=JSON.parse(await readFile(path,'utf8'))}catch{}
if(digest.partial&&previous?.schema===3){const index=new Map(previous.articles.filter(a=>inWindow(a.date)).map(a=>[a.id,a]));for(const a of digest.articles)index.set(a.id,a);digest.articles=[...index.values()].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))}
for(const a of digest.articles){a.categories=[...new Set([...a.categories,...classify(a)])];if(!reusableLicense(a.license)){a.abstract='';a.abstractAvailable=false;if(a.translations)for(const v of Object.values(a.translations))v.abstract=''}}
// Preserve unchanged translations independently of provider availability.
const previousById=new Map((previous?.articles||[]).map(a=>[a.id,a]));
digest.articles=digest.articles.filter(a=>inWindow(a.date));
for(const a of digest.articles){const p=previousById.get(a.id);if(p?.title===a.title&&p?.abstract===a.abstract&&p.translations)a.translations={...p.translations,...a.translations};}
const endpoint=env.LIBRETRANSLATE_URL;
if(endpoint){
  const url=new URL(endpoint);if(url.protocol!=='https:'&&url.hostname!=='localhost'&&url.hostname!=='127.0.0.1')throw Error('Translation service must use HTTPS');
  const languages=(env.TRANSLATE_LANGUAGES||LANGUAGES.join(',')).split(',').filter(x=>LANGUAGES.includes(x));
  const budget=Math.max(0,Math.min(50000,Number(env.TRANSLATION_BUDGET)||1000));
  let calls=0,errors=0;const deadline=Date.now()+12*60*1000;
  const old=new Map((previous?.articles||[]).map(a=>[a.id,a]));
  for(const a of digest.articles){
    const p=old.get(a.id);if(p?.title===a.title&&p?.abstract===a.abstract&&p.translations)a.translations=p.translations;
    a.translations??={};
    for(const lang of languages){
      if(a.translations[lang]||a.language===lang||calls>=budget||Date.now()>=deadline)continue;
      calls++;
      try{
        const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({q:[a.title,a.abstract].filter(Boolean),source:'auto',target:lang,format:'text',...(env.LIBRETRANSLATE_API_KEY?{api_key:env.LIBRETRANSLATE_API_KEY}:{})}),signal:AbortSignal.timeout(30000)});
        if(!r.ok)throw Error('HTTP '+r.status);
        const v=(await r.json()).translatedText;if(!Array.isArray(v)||typeof v[0]!=='string'||a.abstract&&typeof v[1]!=='string')throw Error('Invalid translation result');
        a.translations[lang]={title:v[0],abstract:a.abstract?v[1]:''};
      }catch{errors++}
    }
  }
  digest.translation={configured:true,calls,errors,budgetExhausted:calls>=budget,timeLimitReached:Date.now()>=deadline};
}else digest.translation={configured:false};
const serialized=JSON.stringify(digest,null,2);
for(const key of ['NCBI_API_KEY','OPENALEX_API_KEY','UNPAYWALL_EMAIL','CONTACT_EMAIL','LIBRETRANSLATE_API_KEY']){
  const value=env[key];
  if(value && value.length>=8 && [value,encodeURIComponent(value),JSON.stringify(value).slice(1,-1)].some(part=>serialized.includes(part)))throw Error('Private configuration detected in output. Previous digest retained.');
}
await writeFile(tmp,serialized+'\n');await rename(tmp,path);
console.log('Section counts:',Object.fromEntries(Object.entries(SECTIONS).map(([k,ids])=>[k,digest.articles.filter(a=>a.categories.some(c=>ids.includes(c))).length])));
console.log('Published snapshot:',digest.articles.length,'articles',digest.generatedAt,'partial:',digest.partial);
