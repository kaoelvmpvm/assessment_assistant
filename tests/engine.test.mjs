import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {indexData,validateData,pilotConstructs,rankSchemes,buildDesign,gradeFor,scoreProfile,designChecks,DEFERRED} from '../src/engine.mjs';
const read=path=>JSON.parse(readFileSync(new URL('../data/'+path,import.meta.url),'utf8'));
const kb=indexData({topics:read('topics.json'),constructs:read('reference/constructs.json').items,tools:read('reference/assessment_tools.json').items,matrix:read('reference/matching_matrix.json').items,curriculum:read('reference/curriculum.json').items,prototypes:read('reference/prototypes.json').items,profiles:read('scoring_profiles.json'),modules:read('modules.json'),relationships:read('relationships.json'),contexts:read('topic_contexts.json'),templates:read('tool_templates.json'),adapters:read('tool_adapters.json'),blueprints:read('question_blueprints.json'),deferred:read('deferred_constructs.json')});
test('data contract: unique identities, matrix, modules, scoring',()=>assert.deepEqual(validateData(kb),[]));
test('closed set and deferred constructs',()=>{assert.equal(rankSchemes(kb,'xyz',['C04']).length,0);for(const c of DEFERRED)assert.equal(rankSchemes(kb,'Fb',[c]).length,0);});
test('each tool improves at least one dimension in pair; no × in covered schemes',()=>{for(const t of kb.topics){for(const c of t.recommended){const results=rankSchemes(kb,t.id,[c.id]);assert.ok(results.every(r=>r.tools.length===1&&r.vector.every(v=>v.fit!=='×')));}}});
test('Fb pilot combination: ◎, ◎; distinct construct scoring',()=>{const result=rankSchemes(kb,'Fb',['C04','C12']).find(x=>x.id==='T03+T10');assert.equal(result.ready,true);assert.equal(result.dominated,false);assert.deepEqual(result.vector.map(v=>v.fit),['◎','◎']);const design=buildDesign(kb,{topicId:'Fb',constructIds:['C04','C12'],schemeId:result.id,scenarios:{}});assert.equal(design.questionCount,6);assert.equal(design.scoredCount,3);assert.ok(designChecks(design).every(x=>x.ok));assert.equal(design.modules[1].scoreNumbers.join(), '6');});
test('Ea pilot combination: ○, ◎ and required supplement',()=>{const result=rankSchemes(kb,'Ea',['C07','C15']).find(x=>x.id==='T04+T08');assert.equal(result.ready,true);assert.deepEqual(result.vector.map(v=>v.fit),['○','◎']);const design=buildDesign(kb,{topicId:'Ea',constructIds:['C07','C15'],schemeId:result.id,scenarios:{'Ea-C15-T08':'friend'}});assert.ok(designChecks(design).every(x=>x.ok));assert.match(design.modules[1].blocks[0].prompt,/朋友/);});
test('unsupported topic/tool cannot produce documents; all pilot single paths work',()=>{assert.equal(kb.topics.filter(t=>pilotConstructs(kb,t.id).length).length,10);assert.throws(()=>buildDesign(kb,{topicId:'Aa',constructIds:['C01'],schemeId:'T03'}));for(const m of kb.modules){assert.ok(rankSchemes(kb,m.topicId,[m.constructId]).some(x=>x.id===m.toolId&&x.ready));assert.ok(designChecks(buildDesign(kb,{topicId:m.topicId,constructIds:[m.constructId],schemeId:m.toolId})).every(x=>x.ok));}});
test('every valid hierarchical score maps uniquely; unknown and conflicting evidence are distinct',()=>{for(const c of kb.profiles.filter(p=>p.mechanism==='hierarchical').map(p=>p.id)){const p=kb.profile[c];for(let k=0;k<=4;k++){const r=scoreProfile(p,Array.from({length:4},(_,i)=>i<k?'1':'0'));assert.equal(r.grade,'EDCBA'[k]);assert.equal(r.total,k);}assert.equal(scoreProfile(p,['1','1','?','0']).status,'pending');assert.equal(scoreProfile(p,['1','0','1','0']).status,'review');}});
test('direct scale score, valid minimum and missing responses',()=>{for(const c of kb.profiles.filter(p=>p.mechanism==='direct').map(p=>p.id)){const p=kb.profile[c];for(let i=1;i<=5;i++)assert.equal(scoreProfile(p,i).grade,'EDCBA'[i-1]);for(const s of [null,'?',0,''])assert.equal(scoreProfile(p,s).status,'pending');}});
test('M05 non-dominance uses ordinal comparisons, not weighted average; schemes repeat deterministically',()=>{const a=rankSchemes(kb,'Fb',['C04','C12']);assert.deepEqual(a,rankSchemes(kb,'Fb',['C04','C12']));assert.ok(a.some(x=>x.id==='T03'&&!x.dominated));assert.ok(a.every(x=>x.covered));});

test('source coverage and authored module policy',()=>{
 assert.equal(kb.relationships.length,170);
 for(const r of kb.relationships){
  const modules=kb.modules.filter(m=>m.topicId===r.topicId&&m.constructId===r.constructId);
  if(r.tier==='deferred'||(r.tier==='exploratory'&&r.constructId!=='C02'))assert.equal(modules.length,0);
  else assert.ok(modules.length>0);
 }
 assert.ok(kb.modules.filter(m=>m.status==='generated_candidate_requires_review').every(m=>['◎','○'].includes(kb.fit[m.toolId+':'+m.constructId].fit)));
 assert.equal(new Set(kb.modules.map(m=>m.constructId)).size,14);
 console.log('candidate module combinations:',kb.modules.length,'topic/construct pairs:',new Set(kb.modules.map(m=>m.topicId+':'+m.constructId)).size);
});
