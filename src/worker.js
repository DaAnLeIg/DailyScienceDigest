// Optional Cloudflare backend. GitHub Pages can run with no Worker at all.
// Serve a precomputed snapshot; do not perform hundreds of source queries on a visitor request.
import {LANGUAGES,inWindow} from './digest-core.mjs';
const headers={'content-type':'application/json; charset=utf-8','access-control-allow-origin':'*','access-control-allow-methods':'GET, POST, OPTIONS','access-control-allow-headers':'Content-Type'};
function json(x,status=200){return new Response(JSON.stringify(x),{status,headers:{...headers,'cache-control':'no-store'}})}
export default {async fetch(req,env){
  const url=new URL(req.url);
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(url.pathname==='/api/digest.json'&&req.method==='GET'){
    if(!env.KV)return json({error:'Digest KV is not configured'},503);
    const data=await env.KV.get('digest:latest','json');
    if(!data||data.schema!==3||!Array.isArray(data.articles))return json({error:'No snapshot available'},503);
    return json({...data,articles:data.articles.filter(a=>inWindow(a.date))});
  }
  if(url.pathname==='/api/translate'&&req.method==='POST'){
    // Do not expose a metered server-side translator as an anonymous public proxy.
    if(!env.LIBRETRANSLATE_URL||!env.ALLOWED_ORIGIN)return json({error:'Translation is not configured'},503);
    if(req.headers.get('origin')!==env.ALLOWED_ORIGIN)return json({error:'Origin not allowed'},403);
    // Origin alone is not authentication; only enable an externally rate-limited, quota-bounded provider.
    if(env.TRANSLATION_PROXY_ENABLED!=='true')return json({error:'Translation proxy disabled; use pretranslation or native translation'},503);
    const length=Number(req.headers.get('content-length')||0);if(length>50000)return json({error:'Request too large'},413);
    try{
      const raw=await req.text();if(raw.length>50000)return json({error:'Request too large'},413);
      const b=JSON.parse(raw);if(!Array.isArray(b.q)||b.q.length>2||!b.q.every(s=>typeof s==='string'&&s.length<=30000)||!LANGUAGES.includes(b.target)||!(b.source==='auto'||LANGUAGES.includes(b.source)))return json({error:'Invalid translation request'},400);
      const r=await fetch(env.LIBRETRANSLATE_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({q:b.q,source:b.source,target:b.target,format:'text',...(env.LIBRETRANSLATE_API_KEY?{api_key:env.LIBRETRANSLATE_API_KEY}:{})}),signal:AbortSignal.timeout(30000)});
      if(!r.ok)return json({error:'Translation provider unavailable'},502);
      const data=await r.json();return json({translatedText:data.translatedText});
    }catch{return json({error:'Translation failed'},502)}
  }
  return json({error:'Not found'},404)
}};
