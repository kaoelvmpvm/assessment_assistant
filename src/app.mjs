import {loadData} from './data.mjs';
import {indexData,validateData,evidenceRoleEditable,DEFERRED,pilotConstructs,rankSchemes,availableModules,buildDesign,scoreProfile,designChecks,gradeThreshold,quantitativeDetail,changeMechanism,resizeCount,rubricErrors} from './engine.mjs';
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const E=esc;
const stages=['選擇健康主題','選擇情意向度','選擇評量工具','編輯評量規準','編輯計分與判等','生成評量學習單'];
const subtitles=['從課綱對應的十個主題開始，確定這次評量想探討的健康議題。','依選定主題選擇要了解的學生情意表現，可複選。','查詢既有工具與情意向度的適配關係，選擇可用的方案。','確認實際情境、學習單區塊及各等級質性表現。','檢視每一分的取得條件、計分公式與 A–E 的實際門檻。','預覽學生卷與教師評分指引，確認內容後列印或匯出設計。'];
const initial=()=>({step:1,furthest:1,topicId:null,constructIds:[],schemeId:null,scenarios:{},outputTab:'student',confirmed:false,all:false,expanded:false,sim:{},edits:{},editError:''});
let state=initial(),kb,baseKB,catalogOpen=false,catalogTab="topics",catalogRecord=null,catalogNotice="";
const action=(label,name,value='',style='')=>`<button type="button" class="btn ${style}" data-action="${E(name)}" data-value="${E(value)}">${E(label)}</button>`;
const tag=(text,cls='')=>`<span class="tag ${cls}">${E(text)}</span>`;
const note=(title,desc,cls='')=>`<div class="notice ${cls}"><span class="dot"></span><div><strong>${E(title)}</strong>${E(desc)}</div></div>`;
const fitClass=f=>f==='◎'?'strong':f==='○'?'partial':f==='△'?'adapt':'';
const topic=()=>kb.topic[state.topicId];
const schemes=()=>rankSchemes(kb,state.topicId,state.constructIds);
const currentScheme=()=>schemes().find(x=>x.id===state.schemeId);
const design=()=>buildDesign(kb,state);
const selectedLabels=()=>state.constructIds.map(c=>kb.construct[c].name_zh).join('、');
function go(step){
 state.step=step;state.furthest=Math.max(state.furthest,step);render();window.scrollTo({top:0,behavior:'instant'});$('#content')?.focus?.();
}
function clearAfter(step){
 state.furthest=Math.min(state.furthest,step);
 if(step===1)state.constructIds=[];
 if(step<=2){state.schemeId=null;state.expanded=false;}
 if(step<=3){state.scenarios={};state.edits={};}
 state.sim={};state.confirmed=false;state.editError='';
}
function sidebar(){
 return `<aside class="sidebar" aria-label="設計進度"><div class="side-section">
 <div class="side-heading">評量設計進度 <span class="section-caption" style="float:right">${state.step} / 6</span></div>
 <div class="progress"><div style="width:${state.step/6*100}%"></div></div><nav class="step-list" aria-label="六關操作">
 ${stages.map((s,i)=>`<button type="button" class="step ${state.step===i+1?'active':i+1<state.furthest?'done':''}" ${i+1>state.furthest?'disabled':''} data-action="go" data-value="${i+1}" ${state.step===i+1?'aria-current="step"':''}><span class="num">${i+1<state.furthest&&state.step!==i+1?'✓':String(i+1).padStart(2,'0')}</span><span class="step-name">${s}</span></button>`).join('')}
 </nav></div><div class="side-section project"><h3 class="side-heading">本次設計</h3><dl><div><dt>健康主題</dt><dd>${E(topic()?.name||'尚未選擇')}</dd></div><div><dt>情意向度</dt><dd>${E(selectedLabels()||'尚未選擇')}</dd></div><div><dt>評量工具</dt><dd>${E(currentScheme()?.tools.map(t=>kb.tool[t].name).join(' ＋ ')||'尚未選擇')}</dd></div></dl></div>
 <div class="side-note"><strong>既有研究資料</strong><br>10 個健康主題 · 18 個構念<br>10 種工具 · 180 筆候選適配關係<br><strong>Beta 候選模組</strong>：${kb.modules.length} 組<br>涵蓋 ${new Set(kb.modules.map(m=>m.topicId+":"+m.constructId)).size} 組主題 × 構念</div></aside>`;
}
function head(extra=''){return `<div class="page-head"><div><p class="kicker">第 ${String(state.step).padStart(2,'0')} 關</p><h1>${stages[state.step-1]}</h1><p class="subtitle">${subtitles[state.step-1]}</p></div>${extra?'<span class="count-tag">'+E(extra)+'</span>':''}</div>`;}
function footer(valid,detail,label='確認，下一步'){
 return `<div class="footer-actions"><span class="footer-detail">${E(detail)}</span><div class="buttons">${state.step>1?action('← 上一步','prev'):''}<button type="button" class="btn primary" data-action="next" ${valid?'':'disabled'}>${E(label)} →</button></div></div>`;
}
function renderTopics(){
 return head('10 個主題')+note('十個健康主題均已建置候選評量模組','依既有資料與固定規則組裝學生學習單、質性規準與逐分給分指引。不使用生成式 AI；候選題目尚須教師審閱。')+
 `<div class="topic-grid">${kb.topics.map(t=>`<button type="button" data-action="topic" data-value="${E(t.id)}" aria-pressed="${state.topicId===t.id}" class="topic-card ${state.topicId===t.id?'selected':''}"><span class="topic-code">${E(t.id)}</span><span class="topic-text"><strong>${E(t.name)}</strong><small>${E(t.curriculum)}</small>${pilotConstructs(kb,t.id).length?tag('可完整體驗','good'):tag('可探索媒合')}</span><span class="choice-mark"></span></button>`).join('')}</div>`+footer(!!state.topicId,state.topicId?'已選定：'+topic().name:'請選擇一個健康主題');
}
function constructCard(id,desc,priority){
 const c=kb.construct[id],is=state.constructIds.includes(id),ready=availableModules(kb,state.topicId,id).length>0,blocked=DEFERRED.has(id);
 return `<button type="button" class="construct-card ${is?'selected':''}" data-action="construct" data-value="${E(id)}" aria-pressed="${is}" ${blocked?'disabled':''}><span class="top"><span class="checkbox"></span><b>${E(c.name_zh)}</b><span class="code">${id}</span></span><p>${E(desc||c.purpose)}</p><span class="construct-tags">${priority?tag('優先推薦','neutral'):id==='C18'?tag('新增延伸候選','warn'):id==='C02'?tag('參與意願候選','warn'):topic().extended.includes(id)?tag('延伸選擇','neutral'):tag('非本主題推薦','warn')}${blocked?tag('暫緩開發','warn'):ready?tag('可完整生成','good'):tag('可探索媒合')}</span></button>`;
}
function renderConstructs(){
 const t=topic(),priority=new Set(t.recommended.map(x=>x.id)),ext=new Set(t.extended),pilots=pilotConstructs(kb,t.id);
 const all=state.all?kb.constructs.map(c=>c.id):[...new Set([...priority,...ext,...state.constructIds])];
 const group=domain=>all.filter(id=>kb.construct[id].domain===domain).map(id=>constructCard(id,t.recommended.find(x=>x.id===id)?.description,priority.has(id))).join('');
 return head(t.name)+note(pilots.length?'可完整使用的向度（候選草案）':'此主題目前開放媒合探索',pilots.length?pilots.map(c=>kb.construct[c].name_zh).join('、')+'。KB08 優先及延伸與 Beta 新增候選可出卷；展開所有構念可查看其他配對。':'目前尚無主題專屬題目模組。可繼續查看工具適切性，但無法生成完整評量草案。',pilots.length?'':'warn')+
 `<div class="section-header"><h2>選擇評量向度</h2><span class="section-caption">已選 ${state.constructIds.length} 項</span></div>`+
 ['健康覺察','健康正向態度'].map(d=>group(d)?`<div class="section-header"><h3>${d}</h3></div><div class="construct-grid">${group(d)}</div>`:'').join('')+
 `<div class="section-header">${action(state.all?'收合完整構念':'展開所有 18 項構念','all','','small')}<span class="section-caption">依 KB08 推薦及 Beta 新增候選；可自選構念</span></div>`+
 `<details><summary>本主題的使用注意事項</summary><p class="section-caption">${E(t.reminder)}</p></details>`+
 footer(!!state.constructIds.length,state.constructIds.length?'已選定：'+selectedLabels():'請選擇至少一個情意向度');
}
function schemeCard(s){
 const selected=state.schemeId===s.id;
 return `<article class="scheme-card ${s.ready?'ready':''} ${selected?'selected':''}"><div class="scheme-top"><div><p class="scheme-tools">${s.tools.join(' ＋ ')}</p><h3>${s.tools.map(t=>E(kb.tool[t].name)).join(' ＋ ')}</h3></div><div>${s.ready?tag('可生成草案','good'):tag('模板待建置')}${s.dominated?' '+tag('情境性替代','warn'):''}</div></div>
 ${s.vector.map(v=>`<div class="scheme-row"><span class="fit ${fitClass(v.fit)}">${E(v.fit)}</span><div><b>${E(kb.construct[v.constructId].name_zh)} · ${E(kb.tool[v.toolId].name)}</b><p>${E(v.reason)}</p>${v.fit==='○'?'<p>需另設補充提問或獨立證據。</p>':v.fit==='△'?'<p>需要實質轉化後方可使用。</p>':''}${v.reviewFlag?'<p style="color:#90591c">'+E(v.reviewFlag)+'</p>':''}</div></div>`).join('')}
 <div class="scheme-bottom"><small>${s.dominated?'原矩陣中有較優方案':'原矩陣非支配候選'} · ${s.tools.length} 種工具</small>${s.ready?action(selected?'已選定 ✓':'選擇此方案','scheme',s.id,selected?'primary small':'small'):'<span class="tag">此組合僅供查表</span>'}</div></article>`;
}
function renderSchemes(){
 const list=schemes(),ready=list.filter(x=>x.ready),top=list.filter(x=>!x.dominated).slice(0,3).filter(x=>!x.ready),more=list.filter(x=>!ready.includes(x)&&!top.includes(x));
 return head(topic().name)+note('適配符號來自原始研究矩陣','◎ 直接適合　○ 部分適合（需要補充提問）　△ 需要實質轉化　× 不適用。內部以序位及非支配原則比較，不換算成效度百分比。')+
 (ready.length?`<div class="section-header"><h2>可完成評量設計的方案</h2><span class="section-caption">${ready.length} 個</span></div>${ready.map(schemeCard).join('')}`:note('尚無完整評量模組','目前的選擇仍可查看研究適配候選；請返回情意向度，選擇具有 Beta 模組的構念，以體驗後續評量設計。','warn'))+
 (top.length?`<div class="section-header"><h2>其他矩陣優先候選</h2></div>${top.map(schemeCard).join('')}`:'')+
 (more.length?`<details><summary>查看其他 ${more.length} 個可媒合方案（含情境性替代）</summary>${more.map(schemeCard).join('')}</details>`:'')+
 (!list.length?note('沒有可涵蓋全部構念的單一或雙工具方案','此組合暫緩，請返回調整構念。','warn'):'')+
 footer(!!currentScheme()?.ready,state.schemeId?'已選定工具方案':'須選擇具有完整模組的方案');
}
function rubricTable(p,full){
 return `<div class="table-wrap"><table class="rubric-table"><thead><tr><th>評分指引</th>${p.levels.map(l=>`<th>${l.grade}</th>`).join('')}</tr></thead><tbody><tr><th>質性表現描述</th>${p.levels.map(l=>`<td>${E(l.description)}</td>`).join('')}</tr>${full?`<tr class="score-row"><th>量化判等門檻</th>${p.levels.map(l=>`<td>${E(gradeThreshold(p,l))}${quantitativeDetail(p,l)?'<small class="quant-detail">'+E(quantitativeDetail(p,l))+'</small>':''}</td>`).join('')}</tr>`:''}</tbody></table></div>`;
}
function renderCriteria(p,scored){
 if(p.mechanism==='direct'){
  return '<div class="table-wrap"><table class="direct-table"><thead><tr><th>第 '+scored.join('、')+' 題單一有效勾選</th><th>分數</th><th>等級</th></tr></thead><tbody>'+p.options.map(o=>'<tr><td>'+E(o.label)+'</td><td>'+(o.score===null?'待判讀':o.score+' 分')+'</td><td>'+(o.score===null?'—':p.levels.find(l=>l.score===o.score).grade)+'</td></tr>').join('')+'</tbody></table></div>';
 }
 const mode=p.mechanism,unit=mode==='hierarchical'?'層':'項';
 return '<div class="table-wrap"><table class="criteria-table"><thead><tr><th>評分證據</th><th>達成（取得 1 '+(mode==='hierarchical'?'分':'項')+'）的具體條件</th><th>有效未達（0）</th></tr></thead><tbody>'+p.criteria.map((c,i)=>'<tr><td><strong>'+(i+1)+'. '+E(c.label)+'</strong></td><td>'+(mode==='hierarchical'&&i?'<strong>前項已達成：</strong>':mode==='count_advanced'&&i===4?'<strong>四項基本證據皆達成，才能計進階項：</strong>':'')+E(c.one)+(c.example?'<small class="criterion-example">達成示例：'+E(c.example)+'</small>':'')+'</td><td>'+E(c.zero)+'</td></tr>').join('')+'</tbody></table></div><p class="section-caption">合併判讀第 '+scored.join('、')+' 題的主要作答；'+(mode==='hierarchical'?'依前置條件逐層累積，最多 '+p.max+' 層。':mode==='count_advanced'?'四項基本證據分別判讀；四項皆達才可計入進階證據。':'分別判讀 '+p.criteria.length+' 個獨立項目，計算已達成項數。')+' 未判讀或證據不足不當成有效未達。</p>';
}
function anchors(p){
 return '<div class="anchor-text muted">示範答案僅供教師參考及編修，不是學生標準答案；仍需依本次題目逐項確認其語意證據。</div>'+p.anchors.map((a,i)=>'<div class="anchor-text"><strong>'+a.grade+'｜'+E(gradeThreshold(p,p.levels[i]))+'</strong>：'+E(a.text)+'</div>').join('');
}
const clone=v=>JSON.parse(JSON.stringify(v));
const currentModule=id=>design().modules.find(m=>m.id===id);
function editable(m,path,value,label,kind='textarea'){
 const attrs=' data-edit-module="'+E(m.id)+'" data-edit-path="'+E(path)+'" aria-label="'+E(label)+'"';
 return '<label class="edit-label">'+E(label)+(kind==='number'?'<input type="number" min="0" max="'+m.profile.max+'" value="'+E(value)+'"'+attrs+'>':kind==='input'?'<input type="text" value="'+E(value)+'"'+attrs+'>':'<textarea rows="3"'+attrs+'>'+E(value)+'</textarea>')+'</label>';
}
function editDraft(m){
 if(!state.edits[m.editKey])state.edits[m.editKey]={profile:clone(m.profile),blocks:m.blocks.filter(b=>b.id!=='count-evidence').map(b=>({id:b.id,title:b.title,prompt:b.prompt,role:b.role,...(b.options?{options:[...b.options]}:{})}))};
 return state.edits[m.editKey];
}
function invalidateEdit(step){
 state.confirmed=false;state.furthest=Math.min(state.furthest,step);state.sim={};state.editError='';
 // Do not rebuild inputs on each keystroke. Subsequent navigation reads the draft.
 const mark=$('#edit-status');if(mark)mark.textContent='已修改本次設計 · 進入下一關即套用；可儲存草稿。';
 if(step===5)for(const m of design().modules){const result=$('#result-'+m.id);if(result)result.innerHTML='已修改規準；請按「套用文字與更新預覽」再試算。';}
}
function editingErrors(){return design().modules.flatMap(m=>rubricErrors(m.profile,m.blocks).map(e=>m.constructName+'：'+e));}
function editNotice(){return state.editError?'<div id="edit-status" class="edit-status attention" role="alert" tabindex="-1"><strong>'+E(state.editError)+'</strong></div>':'<div id="edit-status" class="edit-status" role="status">欄位已填入候選內容；直接修改文字，下一關及成品會同步使用。</div>';}
function moduleJump(d){return d.modules.length>1?'<nav class="module-jump" aria-label="快速定位構念">'+d.modules.map(m=>'<a href="#module-'+E(m.id)+'">'+E(m.constructName)+'</a>').join('')+'</nav>':'';}
function questionEditors(m){
 return '<div class="questions">'+m.blocks.filter(b=>b.id!=='count-evidence').map((b,i)=>'<div class="edit-question"><div class="edit-heading"><strong>第 '+b.number+' 題</strong>'+tag(b.role==='score'?(b.sourceRole==='background'?'補充證據':'主要評分證據'):'引導題・不獨立計分',b.role==='score'?'good':'neutral')+'</div><p class="role-explanation">'+E(b.roleReason)+'</p>'+
 (evidenceRoleEditable(b,m.profile)?'<label class="evidence-toggle"><input type="checkbox" data-evidence-module="'+E(m.id)+'" data-evidence-block="'+E(b.id)+'" '+(b.role==='score'?'checked':'')+'> 納入本構念的共同評分證據（不另加分）</label>':'')+
 editable(m,'blocks.'+i+'.title',b.title,'題目標題','input')+editable(m,'blocks.'+i+'.prompt',b.prompt,'題幹與作答指示')+(b.options&&(b.role!=='score'||b.sourceRole==='background')?b.options.map((o,j)=>editable(m,'blocks.'+i+'.options.'+j,o,'選項 '+(j+1),'input')).join(''):'')+'</div>').join('')+'</div>';
}
function qualitativeEditors(m){
 return '<div class="grade-edit-list">'+m.profile.levels.map((l,i)=>'<div class="grade-edit"><div class="grade-letter grade-'+l.grade+'">'+l.grade+'</div><div class="grade-edit-fields">'+editable(m,'profile.levels.'+i+'.description',l.description,'質性評量規準')+editable(m,'profile.anchors.'+i+'.text',m.profile.anchors[i]?.text||'','學生作答示範（教師參考）')+'</div></div>').join('')+'</div>';
}
function quantitativeEditors(m){
 const p=m.profile,isDirect=p.mechanism==='direct';
 let controls='';
 if(!isDirect){
  controls='<label class="edit-label">計分方式<select data-mechanism="'+E(m.id)+'">'+[['hierarchical','逐層達成（有前置條件）'],['count','獨立達成項目數'],['count_advanced','四項基本證據＋進階證據']].map(([v,txt])=>'<option value="'+v+'" '+(p.mechanism===v?'selected':'')+'>'+txt+'</option>').join('')+'</select></label>';
  if(p.mechanism==='count')controls+='<div class="buttons">'+action('＋ 增加一項','criterion-add',m.id,'small')+action('－ 移除最後一項','criterion-remove',m.id,'small')+'</div><p class="section-caption">可設 4–8 項；增減項目後請重新核對質性規準、示範與門檻。</p>';
 }
 controls+=isDirect?'<div class="edit-grid">'+p.options.map((o,i)=>editable(m,'profile.options.'+i+'.label',o.label,o.score===null?'未判讀選項':p.levels.find(l=>l.score===o.score).grade+' 級｜'+o.score+' 分','input')).join('')+'</div>':
 '<div class="criterion-edit-list">'+p.criteria.map((c,i)=>'<div class="criterion-edit"><div class="edit-heading"><strong>'+(p.mechanism==='hierarchical'?'第 '+(i+1)+' 層':p.mechanism==='count_advanced'&&i===4?'進階證據':'第 '+(i+1)+' 項')+'</strong></div>'+editable(m,'profile.criteria.'+i+'.label',c.label,'證據名稱','input')+editable(m,'profile.criteria.'+i+'.one',c.one,'達成／取得 1 分或 1 項的條件')+editable(m,'profile.criteria.'+i+'.zero',c.zero,'有效未達的條件')+editable(m,'profile.criteria.'+i+'.example',c.example||'','達成示例（教師參考，非唯一答案）')+'</div>').join('')+'</div>';
 if(p.mechanism==='count')controls+='<h3>各等級最低達成項數</h3><p class="section-caption">等級採連續區間；A 至 E 須嚴格遞減，E 從 0 起。不可有重疊、空白或超過總項數。</p><div class="edit-grid cuts">'+p.levels.map((l,i)=>editable(m,'profile.levels.'+i+'.score',l.score,l.grade+' 級最低項數','number')).join('')+'</div>';
 controls+='<details><summary>編寫 A–E 量化指引文字（不改動計算門檻）</summary><p class="section-caption">門檻由程式依選項、達成層次或項數運算；此處可補寫各級在本主題中的具體達成狀態。請勿填與計算門檻矛盾的敘述。</p>'+p.levels.map((l,i)=>editable(m,'profile.levels.'+i+'.quantitativeNote',quantitativeDetail(p,l),l.grade+' 級補充說明')).join('')+'</details>';
 return controls;
}
function renderRules(){
 const d=design();
 return head('可編輯的候選內容')+editNotice()+note('題目與分數的關係','引導題供情境、理解或回饋，預設不獨立計分。主要與教師指定的補充證據，依同一構念規準合併判讀，不按題數加分。直接量尺不增設評分題。')+moduleJump(d)+
 d.modules.map(m=>'<section class="panel" id="module-'+E(m.id)+'"><div class="module-title"><div><h2>'+E(m.constructName)+'</h2><p>'+E(m.profile.contextTarget||m.objective)+'</p></div>'+tag(m.mode,'good')+'</div>'+
 '<div class="module-meta">'+tag(m.toolName)+tag(m.edited?'本次已編修':'主題化候選',m.edited?'good':'warn')+'</div>'+
 '<div class="form-field"><label for="scenario-'+m.id+'">選擇情境版本</label><select id="scenario-'+m.id+'" data-scenario="'+m.id+'">'+m.scenarios.map(x=>'<option value="'+E(x.id)+'" '+(x.id===m.scenarioId?'selected':'')+'>'+E(x.label)+'</option>').join('')+'</select></div>'+
 '<details open><summary>編輯學習單題目</summary>'+questionEditors(m)+'</details>'+
 '<details open><summary>編輯 A–E 質性評分規準及示範答案</summary>'+qualitativeEditors(m)+'</details>'+
 '<div class="buttons">'+action('還原此情境預設','edit-reset',m.id,'small')+'</div>'+
 '<details><summary>原工具結構與研究依據</summary><div class="rule-box"><ul>'+m.core.map(c=>'<li>'+E(c)+'</li>').join('')+'</ul>'+E(m.omit.join('；'))+'<br>'+E(m.added.join('；'))+'</div><ul class="source-list">'+m.sources.map(x=>'<li>'+E(x)+'</li>').join('')+'</ul></details></section>').join('')+footer(true,'修改會同步進入量化規準與最終成品。','確認規準');
}
function simResult(p,id){
 const inputs=state.sim[id]??(p.mechanism==='direct'?'?':Array(p.criteria.length).fill('?'));
 const m=currentModule(id);if(m&&rubricErrors(p,m.blocks).length)return '<strong>先修正編修內容，再試算。</strong>';
 const r=scoreProfile(p,inputs);
 return r.status==='valid'?`<strong>${r.grade} 級 · ${p.mechanism==='count_advanced'?r.achieved+' 項基本'+(r.advanced?'＋進階證據':''):p.mechanism==='count'?r.total+' 項':r.total+' 分'}</strong><br><span class="section-caption">依教師輸入之證據狀態計算，並非 AI 判讀學生答案。</span>`:`<strong style="font-size:14px">${r.status==='review'?'需複核':'待補充'}</strong><br>${E(r.message)}${Number.isInteger(r.min)?'<br>可能分數範圍：'+r.min+'–'+r.max+'（非正式判等）':''}`;
}
function simulator(m){
 const p=m.profile,id=m.id,inputs=state.sim[id]??(p.mechanism==='direct'?'?':Array(p.criteria.length).fill('?'));
 return `<div class="simulator"><h3>試算判等</h3><p class="sim-sub">以假設作答或已由教師判讀的證據狀態測試計分規則。</p>
 ${p.mechanism==='direct'?`<div class="sim-row"><label for="sim-${id}">假設作答選項</label><select id="sim-${id}" data-sim="${id}" style="width:auto"><option value="?">未答</option>${p.options.map(o=>`<option value="${o.score??'unknown'}" ${String(inputs)===String(o.score??'unknown')?'selected':''}>${E(o.label)}</option>`).join('')}</select></div>`:p.criteria.map((c,i)=>`<div class="sim-row"><label for="sim-${id}-${i}">${i+1}. ${E(c.label)}</label><select id="sim-${id}-${i}" data-sim="${id}" data-index="${i}"><option value="?" ${inputs[i]==='?'?'selected':''}>待判讀／未確認</option><option value="1" ${inputs[i]==='1'?'selected':''}>已達成</option><option value="0" ${inputs[i]==='0'?'selected':''}>有效未達成</option></select></div>`).join('')}
 <div id="result-${id}" class="sim-result" role="status">${simResult(p,id)}</div></div>`;
}
function renderScoring(){
 const d=design();
 return head('A–E 雙層指引')+editNotice()+moduleJump(d)+d.modules.map(m=>'<section class="panel" id="module-'+E(m.id)+'"><div class="module-title"><div><h2>'+E(m.constructName)+'</h2><p>'+E(m.profile.contextTarget||m.objective)+' · 第 '+m.scoreNumbers.join('、')+' 題</p></div>'+tag(m.profile.mechanismLabel,'good')+'</div>'+
 '<h3>量化條件編修</h3>'+quantitativeEditors(m)+
 '<div class="buttons">'+action('套用文字與更新預覽','preview-edit',m.id,'primary small')+action('還原此情境預設','edit-reset',m.id,'small')+'</div>'+
 '<h3>雙層評分表預覽</h3>'+rubricTable(m.profile,true)+'<h3>分項給分標準</h3>'+renderCriteria(m.profile,m.scoreNumbers)+simulator(m)+
 '<details><summary>編輯配合本計分方式的質性規準及示範答案</summary>'+qualitativeEditors(m)+'</details>'+
 '<details><summary>評分及研究注意事項</summary><div class="rule-box">'+m.profile.notes.map(n=>'<p>'+E(n)+'</p>').join('')+'</div></details></section>').join('')+footer(true,'試算須由教師判讀實際作答，不按字數自動給分。','確認計分');
}
const lines=n=>`<div class="writing-lines">${Array.from({length:n||2},()=>'<span></span>').join('')}</div>`;
const choiceList=options=>`<div class="paper-choice">${options.map(o=>`<span>□ ${E(o)}</span>`).join('')}</div>`;
function questionBlock(b){
 let answer='';
 if(b.type==='text')answer=lines(b.lines);
 if(b.type==='choice')answer=choiceList(b.options);
 if(b.type==='sequence')answer=`<div class="sequence-grid">${Array.from({length:b.count},(_,i)=>`<div>第 ${i+1} 格</div>`).join('')}</div>`;
 if(b.type==='impactTable')answer=`<div class="table-wrap"><table><thead><tr><th style="width:18%">生活面向</th><th style="width:46%">可能影響與原因</th><th>對我的嚴重程度</th></tr></thead><tbody>${b.rows.map(row=>`<tr><th>${E(row)}</th><td class="cell-lines">${lines(2)}</td><td>${choiceList(b.options)}</td></tr>`).join('')}</tbody></table></div>`;
 if(b.type==='recognitionTable')answer=`<div class="table-wrap"><table><thead><tr><th style="width:24%">日常情境與行動</th><th style="width:37%">認同程度（單選）</th><th>我的想法及理由</th></tr></thead><tbody><tr><td>上述情境</td><td>${choiceList(b.options)}</td><td>${lines(3)}</td></tr></tbody></table></div>`;
 return `<div class="paper-question"><p class="title">${b.number}. ${E(b.title)}</p><p>${E(b.prompt)}</p>${answer}</div>`;
}
function studentPaper(d){
 return `<article class="paper"><p class="paper-label">健康教育・學生學習單（候選草案）</p><h2>${E(d.topic.name)} 情意評量</h2><div class="student-meta"><span>班級：________</span><span>座號：______</span><span>姓名：__________</span><span>日期：________</span></div><p>請根據情境寫下自己的真實想法與感受。這些題目沒有標準立場答案，不需要揭露個人不願分享的經驗。選擇題請依題意勾選一項。</p>${d.modules.map((m,i)=>`<section class="paper-section"><h3>第 ${i+1} 部分　${E(m.blocks[0].title)}</h3>${m.blocks.map(questionBlock).join('')}</section>`).join('')}</article>`;
}
function teacherPaper(d){
 return `<article class="paper"><p class="paper-label">健康教育・教師評分指引（候選草案）</p><h2>${E(d.topic.name)} 評分指引</h2><p>向度：${E(d.modules.map(m=>m.constructName).join('、'))}｜工具：${E(d.scheme.tools.map(t=>kb.tool[t].name).join('、'))}</p><p class="footnotes">此為研究候選模組，教師須審閱並依實際作答判讀。尚未經正式品質與信效度驗證。</p>${d.modules.map(m=>`<section class="paper-section"><h3>${E(m.constructName)}（評分題號：第 ${m.scoreNumbers.join('、')} 題）</h3><p>${E(m.objective)}　採${E(m.profile.mechanismLabel)}。</p><p class="footnotes">${m.blocks.filter(b=>b.role==='background').length?'引導題：第 '+m.blocks.filter(b=>b.role==='background').map(b=>b.number).join('、')+' 題，預設不獨立計分。':''}</p><p class="footnotes">依所列評分題號合併判讀構念證據，不逐題加總、不重複計分。直接量尺只依指定選項判等。</p>${rubricTable(m.profile,true)}<h3>逐分給分條件／達成狀態</h3>${renderCriteria(m.profile,m.scoreNumbers)}<div class="rule-box">${m.profile.notes.map(n=>'<p>'+E(n)+'</p>').join('')}<p>缺答、模糊、拒答及無法判明不自動視為 0 分或 E 級。</p></div><h3>${m.profile.anchorStatus==='numeric_only'?'數值測試（語意錨例待建立）':'五級候選錨例'}</h3>${anchors(m.profile)}<p class="footnotes">來源：${E(m.sources.join('；'))}。</p></section>`).join('')}<p class="footnotes">各構念獨立評分，不跨構念自動加總。</p></article>`;
}
function qualityPaper(d){
 return `<article class="paper"><h2>結構檢核與人工審查</h2><p>此處僅呈現目前實際執行的程式結構檢查，不宣稱 V01–V15 全部通過。</p>
 ${designChecks(d).map(c=>`<div class="check-row"><div><strong>${E(c.name)}</strong><p>${E(c.desc)}</p></div>${tag(c.ok?'結構通過':'需修正',c.ok?'good':'warn')}</div>`).join('')}
 <h3 style="margin-top:19px">仍需教師及研究者檢核</h3>
 ${['原工具轉化及證據是否能評量目標構念','五級錨例的逐項語意檢核與相鄰等級區辨','完整品質附錄（四組相鄰雙作答、13 筆逐案重判、V01–V15）','獨立評分一致性、課室試測與效度'].map(x=>`<div class="check-row"><span>${E(x)}</span>${tag('待專業審查','warn')}</div>`).join('')}</article>`;
}
function renderOutput(){
 const d=design(),tab=state.outputTab;
 return head('評量成品預覽')+note(state.confirmed?'教師已確認本次設計內容':'待教師確認成品',state.confirmed?'已確認內容不等於品質檢核或信效度通過。可列印或匯出設計紀錄。':'目前生成的是候選草案。請檢閱實際題目、給分標準及結構檢核，再確認本次內容。',state.confirmed?'':'warn')+
 `<div class="output-toolbar"><div class="segmented" role="group" aria-label="切換文件">${[['student','學生學習單'],['teacher','教師評分指引'],['quality','檢核摘要']].map(([id,label])=>`<button type="button" class="${id===tab?'active':''}" data-action="tab" data-value="${id}" aria-pressed="${id===tab}">${label}</button>`).join('')}</div><div class="buttons">${action('匯出設計 JSON','export','','small')+action('返回編修','go','4','small')}${action('列印／另存 PDF','print','','small')}</div></div>
 <div id="paper-preview">${tab==='student'?studentPaper(d):tab==='teacher'?teacherPaper(d):qualityPaper(d)}</div>
 <div class="footer-actions"><span class="footer-detail">${state.confirmed?'教師已確認內容；專業品質待審。':d.questionCount+' 題 · '+d.scoredCount+' 題提供評分證據'}</span><div class="buttons">${action('← 上一步','prev')}${state.confirmed?action('重新設計','reset','','primary'):action('確認成品內容','confirm','','primary')}</div></div>`;
}
const catalogueInfo={
 topics:['01 健康主題','topics',()=>kb.topics.map(t=>({...t,context:kb.contexts.find(c=>c.id===t.id),generated:pilotConstructs(kb,t.id).length})),r=>r.name+' · '+r.curriculum],
 constructs:['02 情意構念','constructs',()=>kb.constructs,r=>r.name_zh+' · '+r.domain],
 tools:['03 評量工具','tools',()=>kb.templates,r=>r.id+' '+r.source_tool_name+' · '+r.name],
 relations:['04 媒合關係','relationships',()=>kb.relationships,r=>kb.topic[r.topicId].name+' × '+kb.construct[r.constructId].name_zh+' · '+({priority:'優先',extended:'延伸',exploratory:'探索',deferred:'暫緩'}[r.tier])],
 profiles:['05 評分規準','profiles',()=>[...kb.profiles,...kb.deferred],r=>(r.id||r.construct_id)+' '+r.name+' · '+(r.mechanismLabel||'暫緩')],
 modules:['06 學習單模組','modules',()=>kb.modules,r=>r.id+' · '+kb.topic[r.topicId].name+' × '+kb.construct[r.constructId].name_zh+' × '+kb.tool[r.toolId].name]
};
function downloadJson(payload,filename){
 const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'})),a=document.createElement('a');
 a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function renderCatalogue(){
 const [title,key,getRows,label]=catalogueInfo[catalogTab],rows=getRows(),found=catalogRecord!==null?rows[catalogRecord]:null;
 const stats=Object.fromEntries(['priority','extended','exploratory','deferred'].map(t=>[t,kb.relationships.filter(x=>x.tier===t).length]));
 return '<main class="content catalogue" id="content" tabindex="-1"><div class="page-head"><div><h1>資料庫總覽</h1><p class="subtitle">六大資料庫 · 保留原研究與候選內容的區別</p></div>'+action('返回設計','catalog','','small')+'</div>'+
 '<div class="catalog-grid">'+Object.entries(catalogueInfo).map(([id,[name,,get]])=>'<button class="construct-card '+(catalogTab===id?'selected':'')+'" data-action="catalog-tab" data-value="'+id+'"><strong>'+name+'</strong><p>'+get().length+' 筆</p></button>').join('')+'</div>'+
 note('資料涵蓋與使用狀態','工具 × 構念 170 筆原矩陣與 180 筆修訂候選；主題 × 構念 180 筆：優先 '+stats.priority+'、延伸 '+stats.extended+'、探索 '+stats.exploratory+'、暫緩 '+stats.deferred+'。')+
 '<section class="panel"><div class="section-header"><h2>'+title+'</h2>'+action('匯出這個資料庫','catalog-export','','small')+'</div>'+
 '<label for="catalog-record">選擇記錄（'+rows.length+' 筆）</label><select id="catalog-record" data-catalog-record><option value="">選擇記錄查看內容</option>'+rows.map((r,i)=>'<option value="'+i+'" '+(catalogRecord===i?'selected':'')+'>'+E(label(r))+'</option>').join('')+'</select>'+
 (catalogTab==='relations'?'<p class="section-caption">原始工具矩陣另可完整匯出：</p>'+action('匯出原始 170 筆工具矩陣','catalog-matrix','','small')+action('匯出修訂 180 筆候選矩陣','catalog-revision','','small'):'')+
 (found?'<details open><summary>完整記錄</summary><pre class="catalog-json">'+E(JSON.stringify(found,null,2))+'</pre></details>':'')+
 (catalogTab==='topics'&&found?'<h3>編輯主題情境（本次使用）</h3><p class="section-caption">只可編輯候選情境的文字參數；不修改原課綱、推薦、構念或矩陣。套用後重新組裝候選模組，清除進行中的設計。請另匯出 JSON 保留修改內容。</p><textarea id="context-editor" rows="12" spellcheck="false">'+E(JSON.stringify(found.context.scenarios[0].vars,null,2))+'</textarea><div class="buttons">'+action('套用情境修改','catalog-apply','','primary small')+action('匯出完整情境資料','catalog-contexts','','small')+action('還原預設情境','catalog-restore','','small')+'</div>':'')+
 (catalogNotice?note('情境編輯',catalogNotice):'')+'</section></main>';
}
function applyContext(){
 try{
  const rows=catalogueInfo.topics[2](),id=rows[catalogRecord]?.id,old=kb.contexts.find(c=>c.id===id);
  if(!old)throw new Error('請先選擇主題');
  const vars=JSON.parse($('#context-editor').value),keys=Object.keys(old.scenarios[0].vars);
  if(!vars||Array.isArray(vars)||Object.keys(vars).length!==keys.length||!keys.every(k=>typeof vars[k]==='string'&&vars[k].trim()&&!vars[k].includes('{{')))throw new Error('請保留所有既有文字欄位，每欄輸入非空白文字。');
  const contexts=kb.contexts.map(c=>c.id===id?{...c,status:'session_teacher_edit',scenarios:c.scenarios.map((x,i)=>i?x:{...x,vars})}:c);
  const next=indexData({...kb,contexts,modules:baseKB.seedModules});
  const errors=validateData(next);if(errors.length)throw new Error(errors.join('、'));
  kb=next;state=initial();catalogNotice='已套用於本次瀏覽器工作階段；請匯出情境資料保存。原四個手工試作模組保留獨立情境，未同步至 GitHub。';
 }catch(e){catalogNotice='未套用：'+e.message;}
}

function render(){
 if(catalogOpen){$("#app").innerHTML=renderCatalogue();return;}
 const body=[renderTopics,renderConstructs,renderSchemes,renderRules,renderScoring,renderOutput][state.step-1]();
 $('#app').innerHTML=sidebar()+`<main class="content" id="content" tabindex="-1">${body}</main>`;
}
function allowedNext(){
 if(state.step===1)return !!topic();
 if(state.step===2)return state.constructIds.length>0;
 if(state.step===3)return !!currentScheme()?.ready;
 return state.step===4||state.step===5;
}
function reset(){if(state.topicId&&!window.confirm('確定清除本次選擇，重新設計？'))return;catalogOpen=false;state=initial();go(1);}
function exportRecord(){
 const d=design();
 const payload={...d,teacherContentConfirmed:state.confirmed,qualityChecks:designChecks(d),qualityReviewStatus:'待人工審查；未實測信效度'};
 const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`${d.topic.name}_評量設計_Beta.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
document.addEventListener('click',e=>{
 const el=e.target.closest('button[data-action]');if(!el||el.disabled||!kb)return;
 const a=el.dataset.action,v=el.dataset.value;
 switch(a){
 case 'catalog':catalogOpen=!catalogOpen;catalogNotice='';render();return;
 case 'catalog-tab':catalogTab=v;catalogRecord=null;catalogNotice='';break;
 case 'catalog-export':downloadJson(catalogueInfo[catalogTab][2](),catalogueInfo[catalogTab][1]+'.json');return;
 case 'catalog-matrix':downloadJson(kb.originalMatrix,'matching_matrix_original.json');return;
 case 'catalog-revision':downloadJson(kb.matrix,'matching_matrix_beta04.json');return;
 case 'catalog-contexts':downloadJson(kb.contexts,'topic_contexts.json');return;
 case 'catalog-apply':applyContext();break;
 case 'catalog-restore':kb=baseKB;state=initial();catalogNotice='已還原預設情境。';break;
 case 'go':if(Number(v)<=state.furthest)go(Number(v));return;
 case 'prev':go(Math.max(1,state.step-1));return;
 case 'next':if(allowedNext()){if(state.step>=4){const errors=editingErrors();if(errors.length){state.editError=errors.join('；');render();$('#edit-status')?.focus?.();return;}}go(state.step+1);}return;
 case 'topic':if(state.topicId!==v){clearAfter(1);state.topicId=v;state.all=false;}break;
 case 'construct':if(DEFERRED.has(v))return;state.constructIds=state.constructIds.includes(v)?state.constructIds.filter(x=>x!==v):[...state.constructIds,v];clearAfter(2);break;
 case 'all':state.all=!state.all;break;
 case 'scheme':if(!schemes().find(s=>s.id===v)?.ready)return;if(state.schemeId!==v){clearAfter(3);state.schemeId=v;}break;
 case 'preview-edit':{const errors=editingErrors();state.editError=errors.length?errors.join('；'):'已更新雙層表與試算。';break;}
 case 'edit-reset':{const m=currentModule(v);if(m&&window.confirm('還原這個情境的題目、示範及評分規準？')){delete state.edits[m.editKey];invalidateEdit(state.step);}break;}
 case 'criterion-add':case 'criterion-remove':{
  try{const m=currentModule(v),d=editDraft(m);d.profile=resizeCount(d.profile,a==='criterion-add'?1:-1);invalidateEdit(5);}
  catch(error){state.editError=error.message;}break;
 }
 case 'save-draft':saveDraft();return;
 case 'load-draft':loadDraft();return;
 case 'tab':state.outputTab=v;break;
 case 'confirm':{const errors=editingErrors();if(errors.length){state.editError=errors.join('；');go(5);return;}state.confirmed=true;break;}
 case 'reset':reset();return;
 case 'export':exportRecord();return;
 case 'print':$('#print-area').innerHTML=$('#paper-preview').innerHTML;window.print();return;
 default:return;
 }
 render();
});
document.addEventListener('change',e=>{
 const el=e.target;
 if(Object.hasOwn(el.dataset,'catalogRecord')){catalogRecord=el.value===''?null:Number(el.value);catalogNotice='';render();return;}
 if(el.dataset.scenario){state.scenarios[el.dataset.scenario]=el.value;clearAfter(4);render();return;}
 if(el.dataset.evidenceModule){
  const m=currentModule(el.dataset.evidenceModule),b=m?.blocks.find(b=>b.id===el.dataset.evidenceBlock);
  if(!m||!b||!evidenceRoleEditable(b,m.profile))return;
  editDraft(m).blocks.find(x=>x.id===b.id).role=el.checked?'score':'background';
  invalidateEdit(4);render();document.querySelector('[data-evidence-module="'+m.id+'"][data-evidence-block="'+b.id+'"]')?.focus?.();return;
 }
 if(el.dataset.mechanism){
  const m=currentModule(el.dataset.mechanism);
  if(!m||el.value===m.profile.mechanism)return;
  if(!window.confirm('更換計分方式將重建此構念的規準、證據項目及示範答案；已編輯題目仍保留。確定更換？')){el.value=m.profile.mechanism;return;}
  const d=editDraft(m);d.profile=changeMechanism(m,el.value);invalidateEdit(5);render();return;
 }
 if(el.dataset.sim){
  const id=el.dataset.sim,m=currentModule(id),p=m.profile;
  if(p.mechanism==='direct')state.sim[id]=el.value;
  else{state.sim[id]??=Array(p.criteria.length).fill('?');state.sim[id][Number(el.dataset.index)]=el.value;}
  const result=$('#result-'+CSS.escape(id));if(result)result.innerHTML=simResult(p,id);
 }
});
document.addEventListener('input',e=>{
 const el=e.target;if(!el.dataset.editModule)return;
 const m=currentModule(el.dataset.editModule);if(!m)return;
 const draft=editDraft(m),path=el.dataset.editPath.split('.');
 if(!['blocks','profile'].includes(path[0]))return;
 let target=draft;for(const seg of path.slice(0,-1))target=target[seg];
 const field=path.at(-1),old=target[field],value=el.type==='number'?(el.value===''?null:Number(el.value)):el.value;
 target[field]=value;
 if(path[0]==='profile'&&path[1]==='options'&&field==='label'){
  const opt=draft.profile.options[Number(path[2])],l=draft.profile.levels.find(l=>l.score===opt.score),a=draft.profile.anchors.find(a=>a.score===opt.score);
  if(old&&l)l.description=l.description.replaceAll('「'+old+'」','「'+value+'」');
  if(old&&a)a.text=a.text.replaceAll('「'+old+'」','「'+value+'」');
 }
 draft.profile.anchorStatus='teacher_candidate';invalidateEdit(state.step);
});
const DRAFT_KEY='assessment-assistant-beta04-draft';
function saveDraft(){
 try{localStorage.setItem(DRAFT_KEY,JSON.stringify({version:4,state,contexts:kb.contexts}));window.alert('草稿已儲存於目前瀏覽器；不會上傳 GitHub。');}
 catch(e){window.alert('無法儲存草稿：'+e.message);}
}
function loadDraft(){
 try{
  const raw=localStorage.getItem(DRAFT_KEY);if(!raw){window.alert('目前沒有 Beta 0.4 草稿。舊版草稿保留於原版本，不會自動轉換 C17 規準。');return;}
  const data=JSON.parse(raw);if(data.version!==4)throw new Error('草稿版本不相容');
  if(!window.confirm('載入本機草稿並取代目前的設計？'))return;
  const next=indexData({...baseKB,contexts:data.contexts,modules:baseKB.seedModules});
  if(validateData(next).length)throw new Error('草稿的情境資料不合法');
  if(data.state.step>=4)buildDesign(next,data.state);
  kb=next;state={...initial(),...data.state,sim:{},editError:''};catalogOpen=false;render();
 }catch(e){window.alert('無法載入草稿：'+e.message);}
}
$('#reset').addEventListener('click',()=>{if(kb)reset();});
try{kb=await loadData();baseKB=kb;render();}
catch(error){console.error(error);$('#app').innerHTML=`<div class="loading">${note('無法載入系統',error.message,'error')}請使用 HTTP 網頁開啟（GitHub Pages 或本機伺服器），而非直接開啟檔案。</div>`;}
