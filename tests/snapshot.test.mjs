import test from 'node:test';
import assert from 'node:assert/strict';
import {currentSnapshot} from '../src/storage.mjs';

const snapshot=generatedAt=>({schema:3,success:true,partial:true,articles:[{}],generatedAt});
for(const [season,midnight] of [['winter','2026-12-30T22:00:00Z'],['summer','2026-07-14T21:00:00Z']]){
  test('Jerusalem midnight invalidates the previous publication in '+season,()=>{
    const now=Date.parse(midnight);
    const old=snapshot(new Date(now-1).toISOString());
    assert.equal(currentSnapshot(old,now-1),true);
    assert.equal(currentSnapshot(old,now),false);
    assert.equal(currentSnapshot(old,now+4*3600000),false);
    assert.equal(currentSnapshot(snapshot(midnight),now+4*3600000),true);
  });
}
test('Unusable snapshots cannot suppress a new request',()=>{
  const now=Date.parse('2026-12-31T02:05:28Z');
  const valid=snapshot(new Date(now).toISOString());
  for(const invalid of [null,{}, {...valid,success:false},{...valid,schema:2},{...valid,articles:null},snapshot('bad'),snapshot(new Date(now+60000).toISOString())]){
    assert.equal(currentSnapshot(invalid,now),false);
  }
});
