// Build a one-file offline preview from the canonical project files.
import {readFileSync,writeFileSync} from 'node:fs';
const root=new URL('../',import.meta.url);
const read=f=>readFileSync(new URL(f,root),'utf8');
const data={
 topics:JSON.parse(read('data/topics.json')),
 profiles:JSON.parse(read('data/scoring_profiles.json')),
 modules:JSON.parse(read('data/modules.json')),
 ...Object.fromEntries(Object.entries({relationships:'relationships',contexts:'topic_contexts',templates:'tool_templates',adapters:'tool_adapters',blueprints:'question_blueprints',deferred:'deferred_constructs',evidence:'topic_evidence',revision:'construct_revision'}).map(([key,file])=>[key,JSON.parse(read('data/'+file+'.json'))])),
};
for(const [key,file] of Object.entries({constructs:'constructs',tools:'assessment_tools',matrix:'matching_matrix',curriculum:'curriculum',prototypes:'prototypes'}))
 data[key]=JSON.parse(read('data/reference/'+file+'.json')).items;
const script=read('src/rubrics.mjs').replace(/^export /gm,'')+'\n'+read('src/engine.mjs').replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'')+
 '\nconst bundledData = '+JSON.stringify(data).replaceAll('<','\\u003c')+';\n'+
 'async function loadData(){const kb=indexData(bundledData);const errors=validateData(kb);if(errors.length)throw new Error(errors.join("、"));return kb;}\n'+
 read('src/app.mjs').replace(/^import .*;\s*$/gm,'');
const html=read('index.html').replace(/<link rel="stylesheet" href="src\/style\.css(?:\?[^" ]*)?">/,'<style>\n'+read('src/style.css')+'\n</style>')
 .replace('<a href="./" class="brand"','<a href="" class="brand"')
 .replace(/<script type="module" src="src\/app\.mjs(?:\?[^" ]*)?"><\/script>/,()=>'<script type="module">\n'+script.replaceAll('</script','<\\/script')+'\n</script>');
writeFileSync(new URL('beta-preview.html',root),html);
console.log('Built beta-preview.html: '+Buffer.byteLength(html)+' bytes');
