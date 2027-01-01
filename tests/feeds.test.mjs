import test from 'node:test';
import assert from 'node:assert/strict';
import {approved,assessSample,publicAddress,reviewedAdapters} from '../scripts/reviewed-feeds.mjs';
import {collect} from '../src/sources.mjs';
import {LANGUAGES} from '../src/digest-core.mjs';
import {translateUI} from '../src/i18n.mjs';
const now=Date.parse('2027-01-01T12:00Z'),website='https://journal.example.org';
const record={title:'Nursing care after major surgery',date:'2027-01-01',doi:'10.5555/one',oaUrl:website+'/one',isOA:true,license:'CC BY 4.0',type:'journal-article'};
const source={name:'Sample',website,endpoint:website+'/feed',issue:15,approved:true,rightsChecked:true,editorialChecked:true,free:true,sampleSize:5,sampleAccepted:3,review:'The example passed editorial and technical review.'};
test('An issue alone cannot start a collection',()=>{
  for(const [k,v] of Object.entries({issue:0,approved:false,free:false,rightsChecked:false,editorialChecked:false,sampleAccepted:0,review:''})){
    assert.deepEqual(reviewedAdapters([{...source,[k]:v}]),{});
  }
  assert.deepEqual(reviewedAdapters([{website,endpoint:source.endpoint}]),{});
});
test('Reject private addresses, redirects to another origin and credential URLs',()=>{
  for(const ip of ['127.0.0.1','10.0.0.1','192.168.0.10','169.254.169.254','172.16.1.1','::1','0.0.0.0','100.64.0.1'])assert(!publicAddress(ip));
  for(const endpoint of ['https://user:pass@journal.example.org','https://127.0.0.1','http://journal.example.org',website+'?key=x',website+':8080','https://other.example.org'])assert(!approved({...source,endpoint}));
});
test('Sample analysis counts duplicate, stale, off-topic, closed and off-site records',()=>{
  const r=assessSample(website,{articles:[record,record,...[{title:'A quiet afternoon'},{isOA:false},{date:'2026-12-01'},{oaUrl:'https://another.example.org/a'}].map(x=>({...record,...x}))]},now);
  assert.equal(r.accepted,1);assert.deepEqual(r.rejected,{duplicate:1,topic:1,accessOrType:1,date:1,link:1});
});
test('Only a reviewed feed joins the normal collection and no raw server error is exposed',async()=>{
  let hits=0;
  const extraAdapters=reviewedAdapters([source,source],async()=>{hits++;return {articles:[{...record,abstract:'private',peerReviewed:true,type:'preprint'}]}});
  const r=await collect({now,skipEnrichment:true,adapters:{broken:async()=>{throw Error('failure ?api_key=SECRET')}},extraAdapters});
  assert.equal(hits,1);assert.equal(r.articles.length,1);assert(r.articles[0].preprint);assert(!r.articles[0].peerReviewed);assert(!JSON.stringify(r).includes('SECRET'));assert.equal(r.articles[0].abstract,'');
});
test('Publisher settings are localized',()=>{
  for(const lang of LANGUAGES)for(const k of ['digestSettings','suggestApi','apiReview','apiRequest'])assert.notEqual(translateUI(lang,k),k);
});
