import {LANGUAGES} from './digest-core.mjs';
import {get,put} from './storage.mjs';
const translators=new Map();
let fallback;
async function localFallback(a,lang,from){
  if(lang!=='ru'||!['en','auto'].includes(from))throw Error('Local fallback supports English to Russian only');
  if(!fallback)fallback=import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2').then(({pipeline,env})=>{env.allowLocalModels=false;return pipeline('translation','Xenova/opus-mt-en-ru',{device:'wasm',dtype:'q8'})}).catch(e=>{fallback=null;throw e});
  const run=await fallback;
  async function translate(s){if(!s)return '';const chunks=s.match(/[^.!?]+[.!?]*|[.!?]+/g)||[s];const out=[];for(const sentence of chunks){const words=sentence.trim().split(/\s+/);for(let i=0;i<words.length;i+=80){const v=await run(words.slice(i,i+80).join(' '),{max_new_tokens:256});if(!v[0]?.translation_text)throw Error('Empty translation');out.push(v[0].translation_text)}}return out.join(' ')}
  return {title:await translate(a.title),abstract:await translate(a.abstract)};
}
export function activateTranslation(s,t){return nativeTranslator(s,t);}

const map={eng:'en',rus:'ru',heb:'he',ara:'ar',zho:'zh',chi:'zh',fra:'fr',fre:'fr',deu:'de',ger:'de',spa:'es',por:'pt',jpn:'ja',kor:'ko',ita:'it',tur:'tr','zh-cn':'zh','zh-tw':'zh'};
export function sourceLanguage(a){
  const code=String(a.language||'').split(/[ ,;]/)[0].toLowerCase();
  if(map[code])return map[code];if(/^[a-z]{2}$/.test(code))return code;
  // Heuristics only for scripts, not guessing Latin languages.
  const s=a.title+' '+a.abstract;if(/\p{Script=Hebrew}/u.test(s))return'he';if(/\p{Script=Arabic}/u.test(s))return'ar';if(/\p{Script=Hiragana}|\p{Script=Katakana}/u.test(s))return'ja';if(/\p{Script=Hangul}/u.test(s))return'ko';if(/\p{Script=Han}/u.test(s))return'zh';return'auto';
}
function valid(a){return a&&typeof a.title==='string'&&typeof a.abstract==='string'&&a.title.trim()}
async function key(a,lang){
  const content=JSON.stringify([a.title,a.abstract,sourceLanguage(a),lang]);
  if(globalThis.crypto?.subtle){const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(content));return 'v1:'+Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')}
  return 'v1:'+content;
}
export async function nativeTranslator(s,t){
  if(!globalThis.Translator||s==='auto')throw Error('Native translation unavailable');
  const sourceLanguage=s==='zh'?'zh-Hans':s,targetLanguage=t==='zh'?'zh-Hans':t,k=sourceLanguage+':'+targetLanguage;
  if(!translators.has(k))translators.set(k,(async()=>{
    const options={sourceLanguage,targetLanguage};
    if(await Translator.availability(options)==='unavailable')throw Error('Language pair unavailable');
    return Translator.create(options);
  })().catch(e=>{translators.delete(k);throw e}));
  return translators.get(k);
}
export async function translateArticle(a,lang,{signal}={}){
  const from=sourceLanguage(a);if(signal?.aborted)throw Error('Translation cancelled');if(from===lang)return {title:a.title,abstract:a.abstract,status:'same'};
  const pre=a.translations?.[lang];if(valid(pre))return {...pre,status:'translated'};
  const k=await key(a,lang);let cached;try{cached=await get('translations',k)}catch{}
  if(valid(cached))return {...cached,status:'translated'};
  let out;
  try{
    if(from==='auto'&&globalThis.LanguageDetector){
      const detector=await LanguageDetector.create();try{const detected=await detector.detect(a.title+' '+a.abstract.slice(0,300));const langGuess=detected[0]?.detectedLanguage?.split('-')[0];if(langGuess===lang&&detected[0].confidence>.7)return {title:a.title,abstract:a.abstract,status:'same'};if(langGuess&&detected[0].confidence>.7){const translator=await nativeTranslator(langGuess,lang);out={title:await translator.translate(a.title),abstract:a.abstract?await translator.translate(a.abstract):''}}}finally{detector.destroy?.()}
    }else{const translator=await nativeTranslator(from,lang);out={title:await translator.translate(a.title),abstract:a.abstract?await translator.translate(a.abstract):''}}
  }catch{}
  if(!valid(out)&&!signal?.aborted)try{out=await localFallback(a,lang,from)}catch(e){console.warn('Local translation:',e)}
  if(!valid(out))return {title:a.title,abstract:a.abstract,status:'unavailable'};
  if(!signal?.aborted)try{await put('translations',k,out)}catch{}
  return {...out,status:'translated'};
}
