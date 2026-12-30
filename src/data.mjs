import {indexData,validateData} from './engine.mjs';
const paths={topics:'topics.json',constructs:'reference/constructs.json',tools:'reference/assessment_tools.json',matrix:'reference/matching_matrix.json',curriculum:'reference/curriculum.json',prototypes:'reference/prototypes.json',profiles:'scoring_profiles.json',modules:'modules.json',relationships:'relationships.json',contexts:'topic_contexts.json',templates:'tool_templates.json',adapters:'tool_adapters.json',blueprints:'question_blueprints.json',deferred:'deferred_constructs.json',evidence:'topic_evidence.json',revision:'construct_revision.json'};
const reference=new Set(['constructs','tools','matrix','curriculum','prototypes']);
export async function loadData(){
 const raw=Object.fromEntries(await Promise.all(Object.entries(paths).map(async ([key,path])=>{
  const res=await fetch(new URL('../data/'+path,import.meta.url));
  if(!res.ok)throw new Error('無法讀取 '+path);
  const obj=await res.json();
  return [key,reference.has(key)?obj.items:obj];
 })));
 const kb=indexData(raw);
 const errors=validateData(kb);
 if(errors.length)throw new Error('資料檢核未通過：'+errors.join('、'));
 return kb;
}
