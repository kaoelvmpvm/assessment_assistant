import {evidenceContext,contextualProfile,makeCountProfile,defaultThresholds} from './rubrics.mjs';
/** Pure, deterministic rules. Original ordinal fit values are never written back. */
export const FIT=Object.freeze({'×':0,'△':1,'○':2,'◎':3});
export const DEFERRED=new Set(['C01','C11','C13']);
export const GRADES=['A','B','C','D','E'];
const unique=a=>new Set(a).size===a.length;
/** Compile a candidate module from a reviewed source relationship and authored data.
 * No AI, network, free-text generation, or fit-score mutation. */
export function compileModules(data){
 const modules=[...data.modules], existing=new Set(modules.map(m=>m.id));
 if(!data.relationships)return modules;
 const map=(a,k='id')=>Object.fromEntries(a.map(x=>[x[k],x]));
 const contexts=map(data.contexts),blueprints=map(data.blueprints),adapters=map(data.adapters),templates=map(data.templates),profiles=map(data.profiles);
 for(const r of data.relationships){
  // Exploratory pairings remain searchable but cannot automatically produce a worksheet.
  // C02 is a deliberately reviewed expansion: self-reported willingness to participate only.
  if(r.tier==='deferred'||(r.tier==='exploratory'&&r.constructId!=='C02'))continue;
  const p=profiles[r.constructId], bp=blueprints[r.constructId], context=contexts[r.topicId];
  if(!p||!bp||!context)throw new Error('缺少模組資料 '+r.topicId+'/'+r.constructId);
  for(const fit of data.matrix.filter(x=>x.construct_id===r.constructId&&['◎','○'].includes(x.fit))){
   const toolId=fit.tool_id,id=r.topicId+'-'+r.constructId+'-'+toolId;
   if(existing.has(id))continue;
   const a=adapters[toolId], t=templates[toolId];
   if(!a||!t)throw new Error('缺少工具模板 '+toolId);
   const adaptation=t.construct_adaptations.find(x=>x.construct_id===r.constructId);
   const scoreBlocks=bp.blocks.map(b=>{const {scale,...rest}=b;return {...rest,...(scale==='profile'?{options:p.options.map(o=>o.label)}:{})};});
   const replace=a.replaceDirectCore[r.constructId];
   const blocks=a.blocks.map(b=>{if(b.id===replace&&p.mechanism==='direct'){return {...scoreBlocks[0],id:b.id,sourceBlock:b.id};}return {...b};});
   if(!replace)blocks.push(...scoreBlocks);
   if(p.mechanism==='direct')blocks.push({id:'feedback',type:'text',role:'background',title:'個人理由（回饋用）',prompt:'若你願意，請簡短說明選擇此程度的理由；不以理由篇幅加減分。',lines:2});
   modules.push({id,topicId:r.topicId,constructId:r.constructId,toolId,profileId:p.id,objective:r.tier==='priority'?r.description:p.requiredEvidence,
    status:'generated_candidate_requires_review',recommendationTier:r.tier,mode:'完整模式（候選轉化）',
    core:t.core_blocks.map(b=>b.id+' '+b.label),omit:[],
    added:[adaptation?.adaptation||'依構念必要證據新增獨立提問', '引導欄預設不獨立計分；主要證據合併判讀。'],
    sources:[(['C17','C18'].includes(r.constructId)?'Beta 0.4 候選適配 ':'KB02 ')+toolId+'×'+r.constructId+' '+fit.fit,'KB06／'+t.researchFile,(['C17','C18'].includes(r.constructId)?'Beta 0.4 拆分規準 ':'KB07 ')+r.constructId,r.source+' '+r.tier,'KB09 雙層表','Beta 0.2：參數化候選題目，尚待語意校準'],
    scenarios:context.scenarios,blocks});
   existing.add(id);
  }
 }
 return modules;
}
export function indexData(data){
 const originalConstructs=data.originalConstructs??data.constructs,originalMatrix=data.originalMatrix??data.matrix;
 if(data.revision){
  const ids=new Set(data.revision.constructs.map(c=>c.id));
  data={...data,constructs:[...originalConstructs.filter(c=>!ids.has(c.id)),...data.revision.constructs],matrix:[...originalMatrix.filter(r=>!ids.has(r.construct_id)),...data.revision.matrix]};
 }
 data={...data,originalConstructs,originalMatrix,seedModules:data.modules,modules:compileModules(data)};
 const map=(a,k='id')=>Object.fromEntries(a.map(x=>[x[k],x]));
 return {...data, topic:map(data.topics), construct:map(data.constructs), tool:map(data.tools),
   fit:map(data.matrix.map(x=>({...x,id:x.tool_id+':'+x.construct_id}))),
   module:map(data.modules),profile:map(data.profiles)};
}
export function substitute(text,vars){
 return String(text).replace(/\{\{(\w+)\}\}/g,(_,k)=>{
   if(!Object.hasOwn(vars,k))throw new Error('缺少情境參數 '+k);
   return vars[k];
 });
}
export function gradeFor(profile,value){
 if(['count','count_advanced'].includes(profile.mechanism)){
  if(!Number.isInteger(value)||value<0||value>profile.max)return null;
  const ordered=[...profile.levels].sort((a,b)=>b.score-a.score);
  return ordered.find(l=>value>=l.score)?.grade||null;
 }
 const found=profile.levels.filter(l=>l.score===value);
 return found.length===1?found[0].grade:null;
}
export function scoreProfile(profile,inputs){
 if(profile.mechanism==='direct'){
   const value=typeof inputs==='string'&&inputs!==''&&inputs!=='?'?Number(inputs):inputs;
   if(!Number.isInteger(value)||!profile.options.some(o=>o.score===value))return {status:'pending',message:'未答或尚無法判斷，不計為零分或 E。'};
   return {status:'valid',total:value,grade:gradeFor(profile,value)};
 }
 if(!Array.isArray(inputs)||inputs.length!==profile.criteria.length||inputs.some(x=>!['0','1','?'].includes(String(x)))){
   return {status:'pending',message:'請由教師判讀各項證據。'};
 }
 const flags=inputs.map(String);
 if(['count','count_advanced'].includes(profile.mechanism)){
  const core=profile.mechanism==='count_advanced'?flags.slice(0,-1):flags;
  const n=core.filter(x=>x==='1').length,unknown=core.filter(x=>x==='?').length;
  const advance=profile.mechanism==='count_advanced'?flags.at(-1):'0';
  const eligible=n===core.length;
  const lower=n+(eligible&&advance==='1'?1:0);
  const upper=n+unknown+(n+unknown===core.length&&advance!=='0'?1:0);
  if(unknown||(eligible&&advance==='?'))return {status:'pending',min:lower,max:upper,message:'仍有未確認的項目；待判讀，不以缺答計為未達。'};
  return {status:'valid',total:lower,grade:gradeFor(profile,lower),achieved:n,advanced:eligible&&advance==='1'};
 }
 const zero=flags.indexOf('0');
 if(zero!==-1&&flags.slice(zero+1).includes('1'))return {status:'review',message:'前置未達但後項標記達成，請複核證據與前置條件；暫不判等。'};
 if(flags.includes('?')){
   const firstUnknown=flags.indexOf('?');
   const low=flags.slice(0,firstUnknown).filter((x,i,a)=>x==='1'&&a.slice(0,i).every(v=>v==='1')).length;
   const high=zero<0?flags.length:zero;
   return {status:'pending',min:low,max:high,message:'部分證據未確認，先待補充，不以缺答換算分數。'};
 }
 const total=zero<0?flags.length:zero;
 return {status:'valid',total,grade:gradeFor(profile,total)};
}
export function validateData(kb){
 const errors=[],check=(ok,msg)=>{if(!ok)errors.push(msg);};
 check(kb.topics.length===10&&unique(kb.topics.map(x=>x.id)),'固定十主題');
 check(kb.constructs.length===18&&unique(kb.constructs.map(x=>x.id)),'18構念');
 check(kb.tools.length===10&&unique(kb.tools.map(x=>x.id)),'10工具');
 if(kb.evidence)check(kb.evidence.length===10&&unique(kb.evidence.map(e=>e.id))&&kb.topics.every(t=>kb.evidence.some(e=>e.id===t.id)),'十主題內涵示例');
 if(kb.relationships){
  check(kb.relationships.length===180&&unique(kb.relationships.map(r=>r.topicId+':'+r.constructId)),'180筆主題構念關係');
  check(kb.relationships.every(r=>kb.topic[r.topicId]&&kb.construct[r.constructId]&&['priority','extended','exploratory','deferred'].includes(r.tier)&&(DEFERRED.has(r.constructId)===(r.tier==='deferred'))),'主題構念關係合法');
  check(kb.contexts.length===10&&unique(kb.contexts.map(x=>x.id))&&kb.contexts.every(x=>kb.topic[x.id]),'十個情境庫');
  check(kb.templates.length===10&&kb.adapters.length===10&&unique(kb.templates.map(t=>t.id))&&unique(kb.adapters.map(t=>t.id))&&kb.templates.every(t=>kb.tool[t.id]&&kb.adapters.some(a=>a.id===t.id&&t.core_blocks.every(b=>a.blocks.some(x=>x.sourceBlock===b.id)))),'十種工具及所有核心欄');
  check(kb.profiles.length===15&&kb.blueprints.length===15&&unique(kb.profiles.map(p=>p.id))&&unique(kb.blueprints.map(b=>b.constructId))&&kb.profiles.every(p=>kb.construct[p.id]&&!DEFERRED.has(p.id)&&kb.blueprints.some(b=>b.constructId===p.id)),'15種可用構念計分與題組');
  check(kb.deferred.length===3&&kb.deferred.every(p=>DEFERRED.has(p.construct_id)),'3種暫緩規準');
  check(kb.relationships.filter(r=>['priority','extended'].includes(r.tier)||r.constructId==='C02').every(r=>kb.modules.some(m=>m.topicId===r.topicId&&m.constructId===r.constructId)),'推薦、延伸與C02候選覆蓋');
 }
 check(kb.matrix.length===180&&unique(kb.matrix.map(x=>x.tool_id+':'+x.construct_id)),'180筆唯一矩陣');
 check(kb.curriculum.length===6&&kb.prototypes.length===12,'6課綱學習表現與12原型');
 for(const row of kb.matrix){
  check(Object.hasOwn(FIT,row.fit)&&!!kb.tool[row.tool_id]&&!!kb.construct[row.construct_id],'矩陣引用 '+row.tool_id+'/'+row.construct_id);
  if(DEFERRED.has(row.construct_id))check(row.fit==='×','暫緩構念適配值必須為×');
 }
 for(const t of kb.topics)for(const id of [...t.recommended.map(x=>x.id),...t.extended]){
  check(!!kb.construct[id]&&!DEFERRED.has(id),'推薦構念合法 '+t.id+'/'+id);
 }
 check(unique(kb.modules.map(x=>x.id))&&unique(kb.modules.map(x=>x.topicId+':'+x.constructId+':'+x.toolId)),'模組主鍵唯一');
 for(const p of kb.profiles){
  check(p.levels.length===5&&unique(p.levels.map(x=>x.score))&&GRADES.every(g=>p.levels.some(x=>x.grade===g)),'五級唯一 '+p.id);
  const values=p.mechanism==='direct'?p.options.filter(o=>o.score!==null).map(o=>o.score):Array.from({length:p.criteria.length+1},(_,i)=>i);
  check(values.every(v=>gradeFor(p,v))&&p.levels.every(l=>values.includes(l.score)),'所有分數唯一且等級可達 '+p.id);
  check(Math.min(...values)===p.min&&Math.max(...values)===p.max,'範圍 '+p.id);
  if(p.mechanism==='hierarchical'){
   check(p.criteria.every((c,i)=>c.one&&c.zero&&(i===0?c.requires.length===0:c.requires.join()===p.criteria[i-1].id)),'逐分值與前置條件 '+p.id);
   check(p.anchors?.length===5&&p.anchors.every(a=>scoreProfile(p,a.evidence).grade===a.grade&&scoreProfile(p,a.evidence).total===a.score),'候選錨例數值映射 '+p.id);
  }else check(p.options.some(x=>x.score===null),'未知選項獨立 '+p.id);
 }
 for(const m of kb.modules){
  const p=kb.profile[m.profileId];
  if(m.status==='generated_candidate_requires_review'){check(kb.templates.find(t=>t.id===m.toolId)?.core_blocks.every(c=>m.blocks.some(b=>b.sourceBlock===c.id)), '候選模組核心欄映射 '+m.id);}
  check(!!kb.topic[m.topicId]&&!!kb.construct[m.constructId]&&!!kb.tool[m.toolId]&&!!p&&p.id===m.constructId,'模組引用 '+m.id);
  check(!DEFERRED.has(m.constructId)&&kb.fit[m.toolId+':'+m.constructId]?.fit!=='×','模組適配 '+m.id);
  check(m.scenarios.length>0&&m.blocks.some(b=>b.role==='score')&&unique(m.blocks.map(b=>b.id)),'情境與必要得分欄 '+m.id);
  check(m.omit.length===0||m.mode.includes('聚焦'),'省略只限聚焦 '+m.id);
  if(p?.mechanism==='direct'){
   const scored=m.blocks.filter(b=>b.role==='score');
   check(scored.length===1&&scored[0].type==='choice'&&scored[0].options.join('|')===p.options.map(x=>x.label).join('|'),'單一量尺 '+m.id);
  }
  for(const s of m.scenarios)for(const b of m.blocks){
   try{substitute(b.prompt,s.vars);}catch(e){errors.push(m.id+': '+e.message);}
  }
 }
 return errors;
}
export function availableModules(kb,topicId,constructId){
 return kb.modules.filter(m=>m.topicId===topicId&&m.constructId===constructId);
}
export function pilotConstructs(kb,topicId){
 return [...new Set(kb.modules.filter(m=>m.topicId===topicId).map(m=>m.constructId))];
}
export function rankSchemes(kb,topicId,constructIds){
 if(!kb.topic[topicId]||!constructIds.length||constructIds.some(c=>!kb.construct[c]||DEFERRED.has(c)))return [];
 const ids=kb.tools.map(t=>t.id), groups=ids.map(t=>[t]);
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++)groups.push([ids[i],ids[j]]);
 const ranks=(t,c)=>FIT[kb.fit[t+':'+c].fit];
 const proposals=groups.filter(g=>{
  // Each tool in a pair must improve at least one construct over the other.
  return g.length===1||g.every(t=>constructIds.some(c=>ranks(t,c)>ranks(g.find(x=>x!==t),c)));
 }).map(g=>{
  const vector=constructIds.map(c=>{
   const max=Math.max(...g.map(t=>ranks(t,c)));
   const matched=g.filter(t=>ranks(t,c)===max);
   const available=kb.modules.find(m=>m.topicId===topicId&&m.constructId===c&&matched.includes(m.toolId));
   const chosen=available?.toolId||matched[0];
   return {constructId:c,toolId:chosen,fit:kb.fit[chosen+':'+c].fit,reason:kb.fit[chosen+':'+c].reason,rank:max,moduleId:available?.id||null,reviewFlag:kb.fit[chosen+':'+c].review_flag||((chosen==='T01'&&['C03','C05'].includes(c))?'原分析與總表符號差異，須審查':null)};
  });
  return {id:g.join('+'),tools:g,vector,ready:vector.every(v=>v.moduleId),covered:vector.every(v=>v.rank>0)};
 }).filter(p=>p.covered);
 for(const p of proposals){
  p.dominated=proposals.some(q=>q!==p&&q.tools.length<=p.tools.length&&q.vector.every((v,i)=>v.rank>=p.vector[i].rank)&&(q.tools.length<p.tools.length||q.vector.some((v,i)=>v.rank>p.vector[i].rank)));
 }
 const n=(p,s)=>p.vector.filter(v=>v.fit===s).length;
 return proposals.sort((a,b)=>Number(a.dominated)-Number(b.dominated)||n(b,'◎')-n(a,'◎')||n(b,'○')-n(a,'○')||n(b,'△')-n(a,'△')||a.tools.length-b.tools.length||a.id.localeCompare(b.id));
}
export function evidenceRoleEditable(b,profile){
 return (b.sourceRole??b.role)==='background'&&profile.mechanism!=='direct'&&['text','sequence','impactTable','recognitionTable'].includes(b.type);
}
export function buildDesign(kb,selection){
 const {topicId,constructIds,schemeId,scenarios={},edits={}}=selection;
 const scheme=rankSchemes(kb,topicId,constructIds).find(x=>x.id===schemeId);
 if(!scheme?.ready)throw new Error('此方案尚未建立完整評量模組。');
 let no=0;
 const modules=scheme.vector.map(v=>{
  const m=kb.module[v.moduleId];
  const scenario=m.scenarios.find(s=>s.id===scenarios[m.id])||m.scenarios[0];
  const context=evidenceContext(kb.topic[topicId],scenario,kb.contexts?.find(t=>t.id===topicId)?.scenarios[0].vars||scenario.vars,kb.evidence?.find(t=>t.id===topicId));
  const key=m.id+':'+scenario.id,edit=edits[key];
  const originalProfile=contextualProfile(kb.profile[m.profileId],context);
  const profile=edit?.profile||originalProfile;
  const blocks=m.blocks.map(b=>{
   const patched=edit?.blocks?.find(x=>x.id===b.id);
   const result={...b,number:++no,prompt:substitute(b.prompt,scenario.vars),...(patched?{title:patched.title,prompt:patched.prompt,...(patched.options?{options:patched.options}:{})}:{})};
   result.sourceRole=b.role;
   if(evidenceRoleEditable(b,profile)&&patched?.role==='score')result.role='score';
   result.roleReason=result.role==='score'?(b.role==='score'?'本構念必要證據題，依共同規準合併判讀。':'教師指定納入同一構念的補充證據；不另加分。'):(profile.mechanism==='direct'?'保留情境、反思與理由回饋；直接量尺只以指定選項計分。':'保留原工具結構、情境或作答引導；預設不作獨立計分證據。');
   if(profile.mechanism==='direct'&&result.role==='score')result.options=profile.options.map(o=>o.label);
   return result;
  });
  if(['count','count_advanced'].includes(profile.mechanism)){
   const core=profile.criteria.filter(x=>!x.id.endsWith('-ADV'));
   blocks.push({id:'count-evidence',number:++no,role:'score',type:'text',title:'分項書寫與補充',
    prompt:'請依本情境及自己的真實或假想反應，分別說明：'+core.map((x,i)=>(i+1)+'. '+x.label).join('；')+'。已在前題清楚表達的內容可註明題號，不需重複書寫。'+(profile.mechanism==='count_advanced'?'若願意，可再補充條件差異、其他相關面向或完整整合你的想法。':''),lines:Math.max(4,core.length)});
  }
  return {...m,scenarioId:scenario.id,scenarioName:scenario.label,editKey:key,edited:!!edit,context,originalProfile,profile,blocks,fit:v.fit,toolName:kb.tool[m.toolId].name,constructName:kb.construct[m.constructId].name_zh,scoreNumbers:blocks.filter(b=>b.role==='score').map(b=>b.number)};
 });
 return {version:'0.4.0-beta',topic:kb.topic[topicId],scheme,modules,questionCount:no,scoredCount:modules.flatMap(m=>m.blocks).filter(b=>b.role==='score').length,
  status:'候選草案／人工品質審查未完成',selection:{topicId,constructIds:[...constructIds],schemeId,scenarios:Object.fromEntries(modules.map(m=>[m.id,m.scenarioId])),edits}};
}
export function gradeThreshold(p,level){
 if(p.mechanism==='hierarchical')return level.score===0?'有效作答，未達基本層次（0 層）':'依序達成第 1–'+level.score+' 層（累積 '+level.score+' 分）';
 if(p.mechanism==='count_advanced'){
  return {A:'4 項基本證據皆達＋進階證據',B:'4 項基本證據皆達，未達進階',C:'達成 3 項基本證據',D:'達成 2 項基本證據',E:'有效作答，達成 0–1 項基本證據'}[level.grade];
 }
 if(p.mechanism==='count'){
  const i=p.levels.findIndex(l=>l.grade===level.grade);
  const upper=i===0?p.max:p.levels[i-1].score-1;
  return '達成 '+level.score+(upper!==level.score?'–'+upper:'')+'／'+p.max+' 項'+(level.grade==='E'?'（限有效作答）':'');
 }
 const opt=p.options.find(o=>o.score===level.score);
 return '勾選「'+(opt?.label||'')+'」，'+level.score+' 分';
}
export function quantitativeDetail(p,l){
 if(typeof l.quantitativeNote==='string')return l.quantitativeNote;
 if(p.mechanism==='hierarchical'){
  return l.score===0?'有效作答但未呈現「'+p.criteria[0].label+'」的證據。':p.criteria.slice(0,l.score).map(c=>c.label).join(' → ')+'。依下列條件判讀。';
 }
 if(p.mechanism==='count_advanced')return l.grade==='A'?'四項基本證據＋「'+p.criteria.at(-1).label+'」。':l.grade==='B'?'四項基本證據均須依具體條件達成。':'依本主題的四項基本證據分別判讀，不以書寫格數計算。';
 if(p.mechanism==='count')return '在此健康情境中，依下列獨立項目之達成條件判讀，不以字數計算。';
 return '';
}
export function changeMechanism(module,mechanism){
 if(module.originalProfile.mechanism==='direct')return copyProfile(module.originalProfile);
 if(mechanism==='hierarchical')return copyProfile(module.originalProfile);
 return makeCountProfile(module.originalProfile,module.context,mechanism==='count_advanced');
}
const copyProfile=p=>JSON.parse(JSON.stringify(p));
export function resizeCount(p,delta){
 if(p.mechanism!=='count')throw new Error('僅獨立項目數可增減項目');
 const next=copyProfile(p),n=next.criteria.length+delta;
 if(n<4||n>8)throw new Error('項目數需介於 4 至 8');
 if(delta===1)next.criteria.push({id:next.id+'-I'+n,label:'新增證據項目 '+n,one:'',zero:'',example:'',requires:[]});
 else next.criteria.pop();
 next.max=n;const cuts=defaultThresholds(n);
 next.levels.forEach((l,i)=>l.score=cuts[i]);
 next.anchors=next.anchors.map((a,i)=>({...a,score:cuts[i],evidence:next.criteria.map((_,j)=>j<cuts[i]?1:0)}));
 next.anchorStatus='teacher_candidate';return next;
}
export function rubricErrors(p,blocks){
 const errs=[],validText=x=>typeof x==='string'&&x.trim().length>0&&!x.includes('{{');
 if(!p.levels||p.levels.length!==5||p.levels.some((l,i)=>l.grade!==GRADES[i]||!validText(l.description)))errs.push('五級質性規準均須填寫。');
 if(!blocks.every(b=>validText(b.title)&&validText(b.prompt)&&(!b.options||b.options.every(validText)&&unique(b.options.map(x=>x.trim())))))errs.push('所有題目標題及題幹均須填寫。');
 if(!p.anchors||p.anchors.length!==5||p.anchors.some(a=>!validText(a.text)))errs.push('五級示範答案須填寫，並由教師確認。');
 if(p.mechanism==='direct'){
  if(p.options.some(o=>!validText(o.label))||!unique(p.options.map(o=>o.label.trim())))errs.push('量尺選項須完整且不可重複。');
 }else{
  if(!p.criteria.every(c=>validText(c.label)&&validText(c.one)&&validText(c.zero)))errs.push('每項須有名稱、達成及有效未達的明確條件。');
  if(!unique(p.criteria.map(c=>c.label.trim())))errs.push('證據項目名稱不得重複。');
  if(p.mechanism==='count'){
   const cuts=p.levels.map(l=>l.score);
   if(cuts.some((n,i)=>!Number.isInteger(n)||n<0||n>p.max||(i&&n>=cuts[i-1]))||cuts[4]!==0)errs.push('最低達成項數須由 A 至 E 嚴格遞減，E 從 0 起；不得超過總項數。');
  }
 }
 return errs;
}
export function designChecks(design){
 const all=design.modules.flatMap(m=>m.blocks);
 return [
  {name:'主題與工具來源',ok:!!design.topic&&design.scheme.covered,desc:'選定主題、構念與候選工具引用已存在。'},
  {name:'必要得分題號',ok:design.modules.every(m=>m.scoreNumbers.length>0),desc:'每個構念至少有一個獨立得分題目。'},
  {name:'題號唯一',ok:unique(all.map(b=>b.number)),desc:'學生題號與教師給分指引共用同一份設計資料。'},
  {name:'無未替換參數',ok:all.every(b=>!b.prompt.includes('{{')),desc:'所有情境文字已填入。'},
  {name:'計分門檻',ok:design.modules.every(m=>Array.from({length:m.profile.max-m.profile.min+1},(_,i)=>i+m.profile.min).every(n=>gradeFor(m.profile,n))),desc:'合法總分能唯一對應 A–E。'},
  {name:'編修資料完整性',ok:design.modules.every(m=>rubricErrors(m.profile,m.blocks).length===0),desc:'題幹、五級描述、示範答案、可判讀條件及門檻均完整。'},
  {name:'量尺與作答欄',ok:design.modules.every(m=>m.profile.mechanism!=='direct'||m.blocks.filter(b=>b.role==='score').every(b=>b.type==='choice'&&b.options.join('|')===m.profile.options.map(o=>o.label).join('|'))),desc:'直接量尺選項與給分資料一致。'},
  {name:'原工具模式',ok:design.modules.every(m=>!m.omit.length||m.mode.includes('聚焦')),desc:'省略欄位具有聚焦模式明示記錄。'},
 ];
}
