import {get} from 'node:https';
import {lookup} from 'node:dns/promises';
import {isIP} from 'node:net';
import {classify,inWindow,plain,doiNorm} from '../src/digest-core.mjs';

// The intake form cannot write to this list. Only reviewed free public feeds belong here.
export const approvedFeeds=Object.freeze([]);

export function publicAddress(ip){
  if(isIP(ip)!==4)return false;
  const [a,b,c]=ip.split('.').map(Number);
  return !(a===0||a===10||a===127||a>=224||a===100&&b>=64&&b<=127||
    a===169&&b===254||a===172&&b>=16&&b<=31||a===192&&(b===168||b===0||b===88&&c===99)||
    a===198&&(b===18||b===19||b===51&&c===100)||a===203&&b===0&&c===113);
}
function publicLink(value){
  if(typeof value!=='string'||value.length>1500||!value.startsWith('https://')||/[?#@\\\s]/.test(value))throw Error('Invalid public URL');
  const u=new URL(value);
  if(u.port||isIP(u.hostname)||!/^([a-z0-9-]+\.)+[a-z]{2,63}$/.test(u.hostname)||/\.(local|internal|localhost|home|lan|test|invalid)$/.test(u.hostname))throw Error('Invalid public host');
  return u;
}
export function approved(entry){
  try{
    return entry?.approved===true&&entry.free===true&&entry.rightsChecked===true&&entry.editorialChecked===true&&
      Number.isSafeInteger(entry.issue)&&entry.issue>0&&entry.sampleAccepted>0&&entry.sampleAccepted<=entry.sampleSize&&
      Number.isInteger(entry.sampleAccepted)&&Number.isInteger(entry.sampleSize)&&
      typeof entry.name==='string'&&/^[\p{L}\p{N} .-]{2,90}$/u.test(entry.name)&&
      typeof entry.review==='string'&&entry.review.trim().length>=20&&
      publicLink(entry.endpoint).origin===publicLink(entry.website).origin;
  }catch{return false}
}
async function download(entry){
  if(!approved(entry))throw Error('Review required');
  const url=publicLink(entry.endpoint);
  const signal=AbortSignal.timeout(15000);
  const addresses=await Promise.race([lookup(url.hostname,{family:4,all:true}),new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Error('Timeout')),{once:true}))]);
  if(!addresses.length||!addresses.every(x=>publicAddress(x.address)))throw Error('Invalid address');
  // Pin the checked address to this connection while retaining hostname TLS verification.
  return new Promise((resolve,reject)=>{
    const req=get(url,{agent:false,family:4,signal,lookup:(_host,_opts,cb)=>cb(null,addresses[0].address,4),headers:{Accept:'application/json'}},res=>{
      res.on('error',reject);
      if(res.statusCode!==200||!/^application\/json(?:;|$)/i.test(res.headers['content-type']||'')){
        res.destroy();reject(Error('Expected JSON without redirects'));return;
      }
      let size=0;const chunks=[];
      res.on('data',buf=>{
        size+=buf.length;
        if(size>2000000){res.destroy();reject(Error('Response too large'));return}
        chunks.push(buf);
      });
      res.on('end',()=>{try{resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))}catch{reject(Error('Invalid JSON'))}});
    });
    req.on('error',reject);
  });
}
export function assessSample(website,payload,now=Date.now()){
  const origin=publicLink(website).origin;
  if(!Array.isArray(payload?.articles)||!payload.articles.length||payload.articles.length>500)throw Error('Expected 1–500 articles');
  const items=[],seen=new Set(),rejected={};
  const reject=reason=>{rejected[reason]=(rejected[reason]||0)+1};
  for(const a of payload.articles){
    let url;
    try{url=publicLink(a?.oaUrl);if(url.origin!==origin)throw Error()}catch{reject('link');continue}
    if(a.isOA!==true||!['journal-article','preprint'].includes(a.type)||!plain(a.license)){reject('accessOrType');continue}
    if(typeof a.date!=='string'||!inWindow(a.date,now)){reject('date');continue}
    const title=plain(a.title),doi=doiNorm(a.doi);
    if(title.length<8||title.length>1000||!/^10\.\d{4,9}\/[^\s?#]+$/.test(doi)){reject('metadata');continue}
    if(!classify({title}).length){reject('topic');continue}
    if(seen.has(doi)){reject('duplicate');continue}
    seen.add(doi);
    // Keep only approved metadata. No partner-supplied review flags, abstracts or tracking parameters.
    items.push({title,date:a.date,authors:plain(a.authors).slice(0,1000),doi,originalUrl:url.href,oaUrl:url.href,isOA:true,
      type:a.type,preprint:a.type==='preprint',retracted:a.retracted===true,source:url.hostname,license:plain(a.license).slice(0,150)});
  }
  return {total:payload.articles.length,accepted:items.length,rejected,items};
}
export function reviewedAdapters(entries=approvedFeeds,request=download){
  const adapters={},hosts=new Set();
  for(const source of entries){
    if(!approved(source))continue;
    const host=publicLink(source.endpoint).hostname;
    if(hosts.has(host)||hosts.size>=10)continue;
    hosts.add(host);
    const name='Publication: '+source.name;
    adapters[name]=async({now})=>{
      const report=assessSample(source.website,await request(source),now);
      if(!report.accepted)throw Error('No eligible records');
      return {items:report.items.map(a=>({...a,provider:name})),partial:report.accepted<report.total,notes:'Reviewed feed'};
    };
  }
  return adapters;
}
