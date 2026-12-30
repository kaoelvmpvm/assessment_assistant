import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {indexData,validateData,pilotConstructs,rankSchemes,buildDesign,gradeFor,scoreProfile,designChecks,DEFERRED,changeMechanism,resizeCount,rubricErrors,gradeThreshold} from '../src/engine.mjs';
const read=path=>JSON.parse(readFileSync(new URL('../data/'+path,import.meta.url),'utf8'));
const kb=indexData({topics:read('topics.json'),constructs:read('reference/constructs.json').items,tools:read('reference/assessment_tools.json').items,matrix:read('reference/matching_matrix.json').items,curriculum:read('reference/curriculum.json').items,prototypes:read('reference/prototypes.json').items,profiles:read('scoring_profiles.json'),modules:read('modules.json'),relationships:read('relationships.json'),contexts:read('topic_contexts.json'),templates:read('tool_templates.json'),adapters:read('tool_adapters.json'),blueprints:read('question_blueprints.json'),deferred:read('deferred_constructs.json'),evidence:read('topic_evidence.json'),revision:read('construct_revision.json')});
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
 assert.equal(kb.relationships.length,180);
 for(const r of kb.relationships){
  const modules=kb.modules.filter(m=>m.topicId===r.topicId&&m.constructId===r.constructId);
  if(r.tier==='deferred'||(r.tier==='exploratory'&&r.constructId!=='C02'))assert.equal(modules.length,0);
  else assert.ok(modules.length>0);
 }
 assert.ok(kb.modules.filter(m=>m.status==='generated_candidate_requires_review').every(m=>['◎','○'].includes(kb.fit[m.toolId+':'+m.constructId].fit)));
 assert.equal(new Set(kb.modules.map(m=>m.constructId)).size,15);
 console.log('candidate module combinations:',kb.modules.length,'topic/construct pairs:',new Set(kb.modules.map(m=>m.topicId+':'+m.constructId)).size);
});

test('all generated profiles have topical criteria, grade descriptions and candidate example answers',()=>{
 for(const m of kb.modules){
  const d=buildDesign(kb,{topicId:m.topicId,constructIds:[m.constructId],schemeId:m.toolId});
  const p=d.modules[0].profile;
  assert.ok(p.contextTarget,m.id);
  assert.equal(p.anchors.length,5,m.id);
  assert.equal(p.anchorStatus,'contextual_candidate',m.id);
  assert.ok(p.levels.every(x=>x.description.length>15),m.id);
  if(p.mechanism==='hierarchical')assert.ok(p.criteria.every(x=>x.one&&x.zero&&x.example),m.id);
  assert.ok(p.anchors.every(x=>x.text&&!x.text.includes('數值測試')),m.id);
 }
});
test('count mode independent evidence, grade bands, missing, resized thresholds',()=>{
 const scheme=rankSchemes(kb,'Ba',['C03']).find(s=>s.ready),d=buildDesign(kb,{topicId:'Ba',constructIds:['C03'],schemeId:scheme.id}),m=d.modules[0];
 const p=changeMechanism(m,'count');
 assert.equal(scoreProfile(p,['0','1','0','1']).grade,'C');
 assert.equal(scoreProfile(p,['1','?','0','1']).status,'pending');
 assert.equal(scoreProfile(p,['0','0','0','0']).grade,'E');
 const q=resizeCount(p,1);assert.equal(q.criteria.length,5);
 assert.ok(rubricErrors(q,m.blocks).length>0);
 q.criteria.at(-1).one='能辨識一項相關資訊';q.criteria.at(-1).zero='有效作答未呈現這項資訊';
 assert.deepEqual(rubricErrors(q,m.blocks),[]);
 assert.equal(scoreProfile(q,['1','1','1','1','1']).grade,'A');
 q.levels[1].score=q.levels[0].score;
 assert.ok(rubricErrors(q,m.blocks).some(e=>e.includes('遞減')));
});
test('four core + advanced: A only if all core and bonus; B distinct from A; 0–1 E',()=>{
 const scheme=rankSchemes(kb,'Ba',['C03']).find(s=>s.ready),d=buildDesign(kb,{topicId:'Ba',constructIds:['C03'],schemeId:scheme.id}),p=changeMechanism(d.modules[0],'count_advanced');
 assert.equal(scoreProfile(p,[1,1,1,1,1]).grade,'A');
 assert.equal(scoreProfile(p,[1,1,1,1,0]).grade,'B');
 assert.equal(scoreProfile(p,[1,1,0,1,1]).grade,'C');
 assert.equal(scoreProfile(p,[1,0,1,0,1]).grade,'D');
 assert.equal(scoreProfile(p,[1,0,0,0,1]).grade,'E');
 assert.equal(scoreProfile(p,[1,1,1,1,'?']).status,'pending');
 assert.match(gradeThreshold(p,p.levels[0]),/4 項基本證據皆達＋進階/);
});
test('edited design is isolated from source and count questions/thresholds synchronized',()=>{
 const selection={topicId:'Ba',constructIds:['C03'],schemeId:'T03'};
 const m=buildDesign(kb,selection).modules[0],p=changeMechanism(m,'count_advanced');
 p.levels[0].description='教師自訂交通安全質性描述';
 p.anchors[0].text='教師自訂的作答示範';
 p.criteria[0].label='教師自訂交通證據';
 const blocks=m.blocks.map(b=>({id:b.id,title:b.title,prompt:b.prompt}));
 blocks[0].prompt='教師自訂交通題幹';
 const edited=buildDesign(kb,{...selection,edits:{[m.editKey]:{profile:p,blocks}}}).modules[0];
 assert.match(edited.blocks[0].prompt,/自訂交通題幹/);assert.match(edited.blocks.at(-1).prompt,/自訂交通證據/);
 assert.match(edited.profile.levels[0].description,/自訂交通安全/);
 assert.match(edited.profile.anchors[0].text,/自訂的作答/);
 assert.notEqual(buildDesign(kb,selection).modules[0].blocks[0].prompt,edited.blocks[0].prompt);
 assert.equal(kb.profile.C03.mechanism,'hierarchical');
});
test('C17/C18 split is independent; original 17/170 remain intact and overlay is idempotent',()=>{
 assert.equal(kb.construct.C17.domain,'健康覺察');assert.equal(kb.construct.C18.domain,'健康正向態度');
 assert.equal(kb.originalConstructs.length,17);assert.equal(kb.originalMatrix.length,170);
 assert.equal(kb.matrix.length,180);assert.equal(kb.modules.length,593);
 const next=indexData({...kb,modules:kb.seedModules});assert.deepEqual(validateData(next),[]);assert.equal(next.matrix.length,180);
 for(const topic of kb.topics){assert.ok(pilotConstructs(kb,topic.id).includes('C18'));const m=buildDesign(kb,{topicId:topic.id,constructIds:['C18'],schemeId:'T06'}).modules[0];assert.match(m.profile.criteria[0].one,/健康、福祉或尊嚴/);assert.ok(m.profile.criteria.every(c=>c.example));}
 const d=buildDesign(kb,{topicId:'Aa',constructIds:['C17','C18'],schemeId:'T06'});
 assert.equal(d.modules.length,2);
 assert.ok(d.modules[0].profile.criteria.every(c=>!c.label.includes('關懷')));
 assert.ok(d.modules[1].profile.criteria.every(c=>!c.label.includes('推測')));
 assert.equal(new Set(d.modules.flatMap(m=>m.scoreNumbers)).size,d.scoredCount);
});
test('supplementary evidence role changes do not change score thresholds or original data',()=>{
 const selection={topicId:'Ba',constructIds:['C03'],schemeId:'T03'};
 const m=buildDesign(kb,selection).modules[0];
 const b=m.blocks.find(b=>b.role==='background'&&['text','sequence','impactTable','recognitionTable'].includes(b.type));
 assert.ok(b);
 const blocks=m.blocks.map(b=>({id:b.id,title:b.title,prompt:b.prompt,role:'score'}));
 const edited=buildDesign(kb,{...selection,edits:{[m.editKey]:{blocks}}}).modules[0];
 assert.equal(edited.blocks.find(x=>x.id===b.id).role,'score');assert.equal(edited.profile.max,m.profile.max);
 assert.equal(buildDesign(kb,selection).modules[0].blocks.find(x=>x.id===b.id).role,'background');
 const direct={topicId:'Fb',constructIds:['C12'],schemeId:'T10'},dm=buildDesign(kb,direct).modules[0];
 const db=dm.blocks.map(b=>({id:b.id,title:b.title,prompt:b.prompt,role:'score'}));
 assert.equal(buildDesign(kb,{...direct,edits:{[dm.editKey]:{blocks:db}}}).modules[0].scoreNumbers.length,1);
});
