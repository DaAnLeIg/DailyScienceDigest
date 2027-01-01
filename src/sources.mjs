import {interval, inWindow, normalize, deduplicate, eligible, doiURL, publicationDate, abstractFromIndex, reusableLicense, urlSafe} from './digest-core.mjs';
const QUERY = '(medicine OR medical OR clinical OR healthcare OR nursing OR pharmacology OR physiotherapy OR rehabilitation OR biology OR genetics OR genomics OR biotechnology OR bioinformatics OR "gene editing" OR "complementary medicine" OR acupuncture OR "traditional medicine" OR "medical robotics" OR "medical artificial intelligence")';
const MEDICAL_QUERIES=['medicine','nursing','healthcare','pharmacology','physiotherapy','biology','genetics','biotechnology','bioinformatics','complementary medicine','medical robotics','medical artificial intelligence'];
// Separate queries avoid drowning small disciplines in general biomedical results.
export const TOPIC_QUERIES=[...MEDICAL_QUERIES,
  'mathematics','physics','chemistry','astronomy','computer science','engineering','materials science','earth sciences','statistics','artificial intelligence','robotics',
  'history','philosophy','linguistics','literary studies','archaeology','sociology','psychology','education','economics','political science and law','anthropology',
  'agronomy','crop science','animal husbandry','soil science','forestry','agricultural engineering','food science','plant protection','sustainable agriculture',
  'physical oceanography','chemical oceanography','marine biology','marine geology','marine ecology','ocean climate','fisheries aquaculture','marine engineering','coastal science'
];
const DOAJ_TERMS=['medicine','health','biology','genetics','pharmacology','rehabilitation','nursing','biotechnology','mathematics','physics','chemistry','astronomy','computing','engineering','history','philosophy','linguistics','sociology','education','economics','agriculture','agronomy','forestry','oceanography','marine','fisheries'];

const PUBMED_QUERY='(Medicine[MeSH Terms] OR Nursing[MeSH Terms] OR Biological Science Disciplines[MeSH Terms] OR Pharmacology[MeSH Terms] OR Physical Therapy Modalities[MeSH Terms] OR Genetic Engineering[MeSH Terms] OR Complementary Therapies[MeSH Terms] OR medicine[Title/Abstract] OR medical[Title/Abstract] OR nursing[Title/Abstract] OR clinical[Title/Abstract] OR biology[Title/Abstract] OR genetics[Title/Abstract] OR genomics[Title/Abstract] OR healthcare[Title/Abstract] OR pharmacology[Title/Abstract] OR rehabilitation[Title/Abstract] OR physiotherapy[Title/Abstract] OR biotechnology[Title/Abstract] OR bioinformatics[Title/Abstract] OR acupuncture[Title/Abstract] OR "complementary medicine"[Title/Abstract])';
const params=(base,args)=>base+'?'+new URLSearchParams(Object.entries(args).filter(([,v])=>v!==''&&v!==null&&v!==undefined));
const arr=x=>Array.isArray(x)?x:[];
const text=x=>Array.isArray(x)?x.join(' '):typeof x==='string'?x:'';
const authors=x=>arr(x).map(a=>typeof a==='string'?a:a?.fullName||a?.name||[a?.given,a?.family].filter(Boolean).join(' ')).filter(Boolean).join(', ');
const maxPages=opts=>Math.max(1,Math.min(100,Number(opts.maxPages)||12));
const timeout=ms=>AbortSignal.timeout(ms);
const delay=ms=>new Promise(r=>setTimeout(r,ms));
export async function fetchJSON(url,opts={}){
  const request=opts.fetch||globalThis.fetch;
  let last;
  for(let i=0;i<3;i++){
    try{
      const r=await request(url,{headers:{Accept:'application/json'},signal:timeout(25000)});
      if(!r.ok){const e=Error('HTTP '+r.status);e.retry=r.status===429||r.status>=500;throw e}
      return await r.json()
    }catch(e){last=e;if(e.retry===false)break;if(i<2&&!opts.noDelay)await delay(800*2**i)}
  }throw last;
}
function result(items,partial=false,notes=''){return {items,partial,notes}}
function epRecord(r,provider='Europe PMC'){
  const types=arr(r.pubTypeList?.pubType).join(' '),mesh=arr(r.meshHeadingList?.meshHeading).map(x=>x.descriptorName).join(' ');
  const links=arr(r.fullTextUrlList?.fullTextUrl),oa=String(r.isOpenAccess).toUpperCase()==='Y'||links.some(x=>/^(open access|free)$/i.test(x.availability||''));
  const oaUrl=oa?(links.find(x=>/^(open access|free)$/i.test(x.availability||'')&&urlSafe(x.url))?.url||(r.pmcid?'https://pmc.ncbi.nlm.nih.gov/articles/'+r.pmcid+'/':null)||doiURL(r.doi)):null;
  return {provider,providerId:provider+':'+r.source+':'+r.id,title:r.title,doi:r.doi,pmid:r.pmid||(r.source==='MED'?r.id:''),pmcid:r.pmcid,authors:r.authorString,source:r.journalTitle||r.journalInfo?.journal?.title,abstract:r.abstractText,license:r.license,language:text(r.language||r.languageList?.language),date:r.firstPublicationDate||r.electronicPublicationDate||r.printPublicationDate,classificationText:mesh+' '+text(r.keywordList?.keyword),isOA:oa,oaUrl,originalUrl:r.source==='MED'?'https://pubmed.ncbi.nlm.nih.gov/'+r.id+'/':r.source==='PPR'?'https://europepmc.org/article/PPR/'+r.id:'',preprint:r.source==='PPR'||/preprint/i.test(types),retracted:/retracted publication/i.test(types),retractionNotice:/retraction of publication|withdrawal/i.test(types),type:types};
}
async function epSearch(query,opts){
  let cursor='*',items=[],partial=false;
  for(let i=0;i<maxPages(opts);i++){
    const d=await fetchJSON(params('https://www.ebi.ac.uk/europepmc/webservices/rest/search',{query,format:'json',resultType:'core',pageSize:1000,cursorMark:cursor}),opts);
    const rows=arr(d.resultList?.result);items.push(...rows);
    const next=d.nextCursorMark;if(!rows.length||!next||next===cursor||items.length>=Number(d.hitCount||Infinity))break;
    cursor=next;if(i===maxPages(opts)-1)partial=true;
  }return {items,partial};
}
export async function europePMC(ctx){const {from,to}=ctx.range;const d=await epSearch(QUERY+' AND FIRST_PDATE:['+from+' TO '+to+'] AND OPEN_ACCESS:Y',ctx);return result(d.items.map(r=>epRecord(r)),d.partial)}
export async function pubMed(ctx){
  const {from,to}=ctx.range;const args={db:'pubmed',term:PUBMED_QUERY+' AND free full text[sb] AND ("'+from.replaceAll('-','/')+'"[dp] : "'+to.replaceAll('-','/')+'"[dp])',retmode:'json',retmax:Math.min(9999,maxPages(ctx)*500),sort:'pub date',api_key:ctx.ncbiKey};
  const data=await fetchJSON(params('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi',args),ctx);
  const ids=arr(data.esearchresult?.idlist),items=[];let partial=Number(data.esearchresult?.count||0)>ids.length;
  for(let i=0;i<ids.length;i+=100){
    const chunk=ids.slice(i,i+100).filter(id=>/^\d+$/.test(id));
    if(!chunk.length)continue;
    // Europe PMC supplies abstracts and OA evidence for PubMed IDs; no claim of OA solely from abstract access.
    const d=await epSearch('SRC:MED AND ('+chunk.map(id=>'EXT_ID:'+id).join(' OR ')+')',ctx);
    items.push(...d.items.map(r=>epRecord(r,'PubMed')));partial ||= d.partial;
    if(!ctx.noDelay)await delay(350);
  }
  return result(items,partial,'PubMed IDs enriched through Europe PMC; coverage depends on indexing');
}
export async function openAlex(ctx){
  const {from,to}=ctx.range;let items=[],partial=false,failures=0;
  for(const query of TOPIC_QUERIES){
    let cursor='*';
    for(let i=0;i<Math.max(1,Math.ceil(maxPages(ctx)/3));i++){
      let d;try{d=await fetchJSON(params('https://api.openalex.org/works',{search:query,filter:'from_publication_date:'+from+',to_publication_date:'+to+',is_oa:true',sort:'publication_date:desc',per_page:200,cursor,api_key:ctx.openAlexKey}),ctx)}catch(e){failures++;partial=true;if(!items.length||failures>=3){if(!items.length)throw e;return result(items,true,'Stopped after source errors: '+e.message)}break}
      const rows=arr(d.results);items.push(...rows.map(w=>{
        const location=w.best_oa_location||{},type=w.type||'',doi=w.doi,pmid=w.ids?.pmid?.split('/').filter(Boolean).pop(),pmcid=w.ids?.pmcid?.split('/').filter(Boolean).pop();
        return {provider:'OpenAlex',providerId:w.id,title:w.title||w.display_name,doi,pmid,pmcid,source:w.primary_location?.source?.display_name||location.source?.display_name,authors:arr(w.authorships).map(x=>x.author?.display_name).filter(Boolean).join(', '),abstract:abstractFromIndex(w.abstract_inverted_index),classificationText:arr(w.topics).map(t=>[t.display_name,t.subfield?.display_name,t.field?.display_name].filter(Boolean).join(' ')).join(' '),license:location.license,language:w.language,date:w.publication_date,isOA:w.open_access?.is_oa===true,oaUrl:location.landing_page_url||location.pdf_url||w.open_access?.oa_url,originalUrl:w.primary_location?.landing_page_url,preprint:type==='preprint',retracted:w.is_retracted===true,type};
      }));
      const next=d.meta?.next_cursor;if(!rows.length||!next||next===cursor)break;cursor=next;if(i===Math.max(1,Math.ceil(maxPages(ctx)/3))-1)partial=true;
    }
  }return result(items,partial);
}
export async function crossref(ctx){
  const {from,to}=ctx.range;let items=[],partial=false,failures=0;
  for(const query of TOPIC_QUERIES){
    let cursor='*';
    for(let i=0;i<Math.max(1,Math.ceil(maxPages(ctx)/3));i++){
      let d;try{d=await fetchJSON(params('https://api.crossref.org/works',{query,filter:'from-pub-date:'+from+',until-pub-date:'+to+',type:journal-article',rows:200,cursor,mailto:ctx.contactEmail}),ctx)}catch(e){failures++;partial=true;if(!items.length||failures>=3){if(!items.length)throw e;return result(items,true,'Stopped after source errors: '+e.message)}break}
      const rows=arr(d.message?.items);items.push(...rows.map(w=>{
        const dates=[w['published-online'],w['published-print'],w.published,w.issued].map(x=>publicationDate(x?.['date-parts']?.[0])).filter(Boolean).sort();
        const lic=arr(w.license).find(x=>/creativecommons\.org\/(?:licenses\/by|publicdomain\/zero)/i.test(x.URL||''));
        const update=arr(w['update-to']).map(x=>x.type).join(' ');
        return {provider:'Crossref',providerId:w.DOI,title:w.title?.[0],doi:w.DOI,authors:authors(w.author),source:w['container-title']?.[0],abstract:w.abstract,language:w.language,classificationText:arr(w.subject).join(' '),date:dates[0],license:lic?.URL,isOA:!!lic,oaUrl:lic?doiURL(w.DOI):'',originalUrl:w.URL,preprint:w.type==='posted-content',retracted:false,retractionNotice:/retraction|withdrawal/i.test(update+' '+(w.title?.[0]||'')),type:w.type};
      }));
      const next=d.message?.['next-cursor'];if(rows.length<200||!next||next===cursor)break;cursor=next;if(i===Math.max(1,Math.ceil(maxPages(ctx)/3))-1)partial=true;
    }
  }return result(items,partial);
}
export async function doaj(ctx){
  const {from,to}=ctx.range,years=[...new Set([from.slice(0,4),to.slice(0,4)])];let items=[],partial=false,failures=0;
  for(const year of years)for(const term of DOAJ_TERMS){
    for(let page=1;page<=maxPages(ctx);page++){
      const q='bibjson.year:'+year+' AND (bibjson.title:'+term+' OR bibjson.abstract:'+term+' OR bibjson.subject.term:'+term+')';
      let d;try{d=await fetchJSON(params('https://doaj.org/api/search/articles/'+encodeURIComponent(q),{page,pageSize:100,sort:'created_date:desc'}),ctx)}catch(e){failures++;partial=true;if(!items.length||failures>=3){if(!items.length)throw e;return result(items,true,'Stopped after source errors: '+e.message)}break}
      const rows=arr(d.results);items.push(...rows.map(w=>{
        const b=w.bibjson||{},doi=arr(b.identifier).find(x=>x.type==='doi')?.id,link=arr(b.link).find(x=>x.type==='fulltext')?.url;
        // DOAJ commonly has only year/month. Such candidates may enrich a dated DOI record, never become current articles on their own.
        return {provider:'DOAJ',providerId:w.id,title:b.title,doi,authors:authors(b.author),source:b.journal?.title,abstract:b.abstract,language:text(b.journal?.language),classificationText:arr(b.subject).map(x=>x.term).join(' ')+' '+arr(b.keywords).join(' '),date:b.publication_date||(b.day&&b.month?[b.year,b.month,b.day]:''),license:b.license?.[0]?.type||b.journal?.license?.[0]?.type,isOA:true,oaUrl:link||doiURL(doi),originalUrl:link,type:'journal-article'};
      }));
      if(!rows.length||page*rows.length>=Number(d.total||Infinity))break;if(page===maxPages(ctx))partial=true;
    }
  }return result(items,partial,'Records with only year/month are used for OA enrichment, not displayed as seven-day publications.');
}
export async function rxiv(server,ctx){
  const {from,to}=ctx.range;let items=[],cursor=0,partial=false;
  for(let i=0;i<maxPages(ctx);i++){
    const d=await fetchJSON('https://api.biorxiv.org/details/'+server+'/'+from+'/'+to+'/'+cursor,ctx);
    const rows=arr(d.collection);items.push(...rows.filter(w=>String(w.version||'1')==='1').map(w=>({provider:server==='biorxiv'?'bioRxiv':'medRxiv',providerId:w.doi,title:w.title,doi:w.doi,authors:w.authors,abstract:w.abstract,source:server==='biorxiv'?'bioRxiv':'medRxiv',classificationText:w.category,license:w.license,language:'en',date:w.date,isOA:true,oaUrl:doiURL(w.doi),preprint:true,type:'preprint'})));
    cursor+=rows.length;const total=Number(d.messages?.[0]?.total||0);
    if(!rows.length||total&&cursor>=total)break;if(i===maxPages(ctx)-1)partial=true;
  }return result(items,partial,'New preprints (version 1); revisions do not create fresh publications.');
}

export async function arxiv(ctx){
  let items=[],start=0,partial=false;
  const dt=d=>d.replaceAll('-','');
  const groups=[
    '(cat:q-bio.* OR ((cat:cs.AI OR cat:cs.LG OR cat:cs.RO OR cat:cs.CV OR cat:eess.IV) AND (abs:medical OR abs:clinical OR abs:biomedical OR abs:genetics OR abs:rehabilitation OR abs:healthcare)))',
    '(cat:math.* OR cat:stat.* OR cat:math-ph)',
    '(cat:physics.* OR cat:astro-ph.* OR cat:cond-mat.* OR cat:quant-ph OR cat:hep-th OR cat:hep-ph OR cat:gr-qc)',
    '(cat:cs.* OR cat:eess.* OR cat:econ.* OR cat:q-fin.*)'
  ];
  const categoryText=code=>{const prefix=code.split('.')[0];return ({'q-bio':'biology',math:'mathematics',stat:'statistics','math-ph':'mathematical physics',physics:'physics','astro-ph':'astronomy astrophysics','cond-mat':'condensed matter physics','quant-ph':'quantum physics','hep-th':'physics','hep-ph':'physics','gr-qc':'physics',cs:'computer science',eess:'engineering',econ:'economics','q-fin':'finance economics'})[prefix]||code};

  const xmlText=(str,tag)=>str.match(new RegExp('<'+tag+'(?:\\s[^>]*|)>('+String.raw`[\s\S]*?`+')</'+tag+'>','i'))?.[1]||'';
  const unescape=v=>String(v||'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'");
  for(const group of groups){start=0;
  const term=group+' AND submittedDate:['+dt(ctx.range.from)+'0000 TO '+dt(ctx.range.to)+'2359]';
  for(let i=0;i<Math.min(10,maxPages(ctx));i++){
    const url=params('https://export.arxiv.org/api/query',{search_query:term,start,max_results:100,sortBy:'submittedDate',sortOrder:'descending'});
    const r=await (ctx.fetch||globalThis.fetch)(url,{signal:timeout(25000)});
    if(!r.ok){if(items.length)return result(items,true,'arXiv HTTP '+r.status);throw Error('HTTP '+r.status)}
    const xml=await r.text(),total=Number(xmlText(xml,'opensearch:totalResults')||0);
    const rows=[...xml.matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/g)].map(m=>m[1]);
    for(const row of rows){const address=unescape(xmlText(row,'id')),date=xmlText(row,'published'),title=unescape(xmlText(row,'title'));if(!/^https?:\/\/arxiv\.org\/abs\//i.test(address))continue;
      const auth=[...row.matchAll(/<author>([\s\S]*?)<\/author>/g)].map(m=>unescape(xmlText(m[1],'name'))).join(', ');
      items.push({provider:'arXiv',providerId:address.replace(/v\d+$/,''),title,authors:auth,source:'arXiv',abstract:unescape(xmlText(row,'summary')),date,language:'en',isOA:true,oaUrl:address,originalUrl:address,preprint:true,type:'preprint',classificationText:[...row.matchAll(/<category[^>]*term="([^"]+)"/g)].map(m=>categoryText(m[1])+' '+(m[1]==='cs.AI'||m[1]==='cs.LG'?'artificial intelligence':m[1]==='cs.RO'?'robotics':'')).join(' ')})
    }
    start+=rows.length;if(!rows.length||total&&start>=total)break;if(i===Math.min(10,maxPages(ctx))-1)partial=true;
    if(!ctx.noDelay)await delay(3100);
  }
  }
  return result(items,partial,'Life science, mathematics, physics, computing, engineering and economics preprints; abstracts only for compatible licences.');
}
export async function enrichUnpaywall(items,ctx){
  if(!ctx.contactEmail)return {items,partial:true,notes:'Requires UNPAYWALL_EMAIL or CONTACT_EMAIL'};
  const candidates=items.filter(a=>a.doi&&(!a.isOA||!a.oaUrl||!a.license)&&a.categories.length&&inWindow(a.date,ctx.now??Date.now()));
  const cap=Math.max(1,Math.min(1000,Number(ctx.enrichmentLimit)||100));let errors=0;
  for(let i=0;i<Math.min(candidates.length,cap);i+=4)await Promise.all(candidates.slice(i,Math.min(i+4,cap)).map(async a=>{try{
    const d=await fetchJSON(params('https://api.unpaywall.org/v2/'+a.doi.split('/').map(encodeURIComponent).join('/'),{email:ctx.contactEmail}),ctx);
    if(d.is_oa===true){a.isOA=true;a.oaUrl=urlSafe(d.best_oa_location?.url_for_landing_page||d.best_oa_location?.url||d.best_oa_location?.url_for_pdf)||a.oaUrl;a.license=a.license||d.best_oa_location?.license||'';a.abstractReusable ||= reusableLicense(a.license);a.sources=[...new Set([...a.sources,'Unpaywall'])]}
    }catch{errors++}}));
  return {items,partial:candidates.length>cap||errors>0,notes:'Checked '+Math.min(candidates.length,cap)+' DOI records; errors '+errors};
}
export async function verifyTrials(records,ctx){
  const ids=[...new Set(records.flatMap(a=>a.trialIds||[]))],cap=Math.max(1,Math.min(100,Number(ctx.trialLimit)||25)),verified=new Set();let errors=0;
  for(let i=0;i<Math.min(ids.length,cap);i+=4)await Promise.all(ids.slice(i,Math.min(i+4,cap)).map(async id=>{try{const d=await fetchJSON('https://clinicaltrials.gov/api/v2/studies/'+id,ctx);if(d.protocolSection?.identificationModule?.nctId===id)verified.add(id)}catch{errors++}}));
  for(const a of records)a.verifiedTrials=a.trialIds.filter(x=>verified.has(x));
  return {partial:ids.length>cap||errors>0,notes:'Verified '+verified.size+' registry identifiers; registrations are not articles'};
}
export async function collect(opts={}){
  const now=opts.now??Date.now(),ctx={...opts,range:interval(now)};
  const adapters=opts.adapters||{'Europe PMC':europePMC,PubMed:pubMed,OpenAlex:openAlex,Crossref:crossref,DOAJ:doaj,bioRxiv:c=>rxiv('biorxiv',c),medRxiv:c=>rxiv('medrxiv',c),arXiv:arxiv};
  Object.assign(adapters,opts.extraAdapters||{});
  if(opts.pedroRecords)adapters.PEDro=async()=>result(opts.pedroRecords.map(r=>({...r,provider:'PEDro'})),false,'Authorized export; no scraping.');
  const statuses={},raw=[];
  // Keep source failures independent; bounded pagination prevents unlimited consumption of API quotas.
  await Promise.all(Object.entries(adapters).map(async ([name,fn])=>{try{const d=await fn(ctx);raw.push(...d.items);statuses[name]={state:d.partial?'partial':'ok',count:d.items.length,notes:d.notes||''}}catch(e){statuses[name]={state:'error',count:0,notes:/^HTTP [0-9]{3}$/.test(e?.message)?e.message:'Source request failed'}}}));
  let merged=deduplicate(raw.map(normalize).filter(Boolean));
  const unpay=opts.skipEnrichment?{items:merged,partial:true,notes:'Disabled for test'}:await enrichUnpaywall(merged,ctx);
  statuses.Unpaywall={state:unpay.partial?'partial':'ok',notes:unpay.notes};
  const articles=eligible(unpay.items,now);
  const trial=opts.skipEnrichment?{partial:true,notes:'Disabled for test'}:await verifyTrials(articles,ctx);
  statuses['ClinicalTrials.gov']={state:trial.partial?'partial':'ok',notes:trial.notes};
  if(!statuses.PEDro)statuses.PEDro={state:'reference',notes:'Public search is linked for physiotherapy; automated bulk access requires an authorized feed.'};
  const success=Object.entries(statuses).some(([k,v])=>Object.hasOwn(adapters,k)&&v.state!=='error');
  return {schema:3,generatedAt:new Date(now).toISOString(),windowHours:168,articles,statuses,success,partial:Object.values(statuses).some(v=>['partial','error','reference'].includes(v.state))};
}
