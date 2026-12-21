import {loadData} from './data.mjs';
import {DEFERRED,pilotConstructs,rankSchemes,availableModules,buildDesign,scoreProfile,designChecks} from './engine.mjs';
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const E=esc;
const stages=['選擇健康主題','選擇情意向度','選擇評量工具','確認評量規準','確認計分與判等','生成評量學習單'];
const subtitles=['從課綱對應的十個主題開始，確定這次評量想探討的健康議題。','依選定主題選擇要了解的學生情意表現，可複選。','查詢既有工具與情意向度的適配關係，選擇可用的方案。','確認實際情境、學習單區塊及各等級質性表現。','檢視每一分的取得條件、計分公式與 A–E 的實際門檻。','預覽學生卷與教師評分指引，確認內容後列印或匯出設計。'];
const initial=()=>({step:1,furthest:1,topicId:null,constructIds:[],schemeId:null,scenarios:{},outputTab:'student',confirmed:false,all:false,expanded:false,sim:{}});
let state=initial(),kb;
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
 state.step=step;state.furthest=Math.max(state.furthest,step);render();window.scrollTo({top:0,behavior:'instant'});
}
function clearAfter(step){
 state.furthest=Math.min(state.furthest,step);
 if(step===1)state.constructIds=[];
 if(step<=2){state.schemeId=null;state.expanded=false;}
 if(step<=3)state.scenarios={};
 state.sim={};state.confirmed=false;
}
function sidebar(){
 return `<aside class="sidebar" aria-label="設計進度"><div class="side-section">
 <div class="side-heading">評量設計進度 <span class="section-caption" style="float:right">${state.step} / 6</span></div>
 <div class="progress"><div style="width:${state.step/6*100}%"></div></div><nav class="step-list">
 ${stages.map((s,i)=>`<button type="button" class="step ${state.step===i+1?'active':i+1<state.furthest?'done':''}" ${i+1>state.furthest?'disabled':''} data-action="go" data-value="${i+1}" ${state.step===i+1?'aria-current="step"':''}><span class="num">${i+1<state.furthest&&state.step!==i+1?'✓':String(i+1).padStart(2,'0')}</span><span class="step-name">${s}</span></button>`).join('')}
 </nav></div><div class="side-section project"><h3 class="side-heading">本次設計</h3><dl><div><dt>健康主題</dt><dd>${E(topic()?.name||'尚未選擇')}</dd></div><div><dt>情意向度</dt><dd>${E(selectedLabels()||'尚未選擇')}</dd></div><div><dt>評量工具</dt><dd>${E(currentScheme()?.tools.map(t=>kb.tool[t].name).join(' ＋ ')||'尚未選擇')}</dd></div></dl></div>
 <div class="side-note"><strong>既有研究資料</strong><br>10 個健康主題 · 17 個構念<br>10 種工具 · 170 筆適配關係<br><strong>Beta 成品模組</strong>：2 個主題、4 個模組</div></aside>`;
}
function head(extra=''){return `<div class="page-head"><div><p class="kicker">第 ${String(state.step).padStart(2,'0')} 關</p><h1>${stages[state.step-1]}</h1><p class="subtitle">${subtitles[state.step-1]}</p></div>${extra?'<span class="count-tag">'+E(extra)+'</span>':''}</div>`;}
function footer(valid,detail,label='確認，下一步'){
 return `<div class="footer-actions"><span class="footer-detail">${E(detail)}</span><div class="buttons">${state.step>1?action('← 上一步','prev'):''}<button type="button" class="btn primary" data-action="next" ${valid?'':'disabled'}>${E(label)} →</button></div></div>`;
}
function renderTopics(){
 return head('10 個主題')+note('先從具備完整候選模組的主題體驗','傳染病預防與食品安全可一路生成學習單及雙層評分指引；其他主題可進行向度及工具媒合探索。')+
 `<div class="topic-grid">${kb.topics.map(t=>`<button type="button" data-action="topic" data-value="${E(t.id)}" aria-pressed="${state.topicId===t.id}" class="topic-card ${state.topicId===t.id?'selected':''}"><span class="topic-code">${E(t.id)}</span><span class="topic-text"><strong>${E(t.name)}</strong><small>${E(t.curriculum)}</small>${pilotConstructs(kb,t.id).length?tag('可完整體驗','good'):tag('可探索媒合')}</span><span class="choice-mark"></span></button>`).join('')}</div>`+footer(!!state.topicId,state.topicId?'已選定：'+topic().name:'請選擇一個健康主題');
}
function constructCard(id,desc,priority){
 const c=kb.construct[id],is=state.constructIds.includes(id),ready=availableModules(kb,state.topicId,id).length>0,blocked=DEFERRED.has(id);
 return `<button type="button" class="construct-card ${is?'selected':''}" data-action="construct" data-value="${E(id)}" aria-pressed="${is}" ${blocked?'disabled':''}><span class="top"><span class="checkbox"></span><b>${E(c.name_zh)}</b><span class="code">${id}</span></span><p>${E(desc||c.purpose)}</p><span class="construct-tags">${priority?tag('優先推薦','neutral'):''}${blocked?tag('暫緩開發','warn'):ready?tag('可完整生成','good'):tag('可探索媒合')}</span></button>`;
}
function renderConstructs(){
 const t=topic(),priority=new Set(t.recommended.map(x=>x.id)),ext=new Set(t.extended),pilots=pilotConstructs(kb,t.id);
 const all=state.all?kb.constructs.map(c=>c.id):[...new Set([...priority,...pilots,...state.constructIds])];
 const group=domain=>all.filter(id=>kb.construct[id].domain===domain).map(id=>constructCard(id,t.recommended.find(x=>x.id===id)?.description,priority.has(id))).join('');
 return head(t.name)+note(pilots.length?'Beta 可完整使用的向度':'此主題目前開放媒合探索',pilots.length?pilots.map(c=>kb.construct[c].name_zh).join('、')+'。其餘向度可查看工具候選，不會生成未建置的評量內容。':'目前尚無主題專屬題目模組。可繼續查看工具適切性，但無法生成完整評量草案。',pilots.length?'':'warn')+
 `<div class="section-header"><h2>選擇評量向度</h2><span class="section-caption">已選 ${state.constructIds.length} 項</span></div>`+
 ['健康覺察','健康正向態度'].map(d=>group(d)?`<div class="section-header"><h3>${d}</h3></div><div class="construct-grid">${group(d)}</div>`:'').join('')+
 `<div class="section-header">${action(state.all?'收合完整構念':'展開所有 17 項構念','all','','small')}<span class="section-caption">依 KB08 推薦；可自選既有構念</span></div>`+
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
 return `<div class="table-wrap"><table class="rubric-table"><thead><tr><th>評分指引</th>${p.levels.map(l=>`<th>${l.grade}</th>`).join('')}</tr></thead><tbody><tr><th>質性表現描述</th>${p.levels.map(l=>`<td>${E(l.description)}</td>`).join('')}</tr>${full?`<tr class="score-row"><th>量化判等門檻</th>${p.levels.map(l=>`<td>${l.score} 分${l.score===0?'<small>（有效作答）</small>':''}</td>`).join('')}</tr>`:''}</tbody></table></div>`;
}
function renderCriteria(p,scored){
 if(p.mechanism==='direct'){
  return `<div class="table-wrap"><table class="direct-table"><thead><tr><th>第 ${scored.join('、')} 題單一有效勾選</th><th>分數</th><th>等級</th></tr></thead><tbody>${p.options.map(o=>`<tr><td>${E(o.label)}</td><td>${o.score===null?'待補充':o.score+' 分'}</td><td>${o.score===null?'—':p.levels.find(l=>l.score===o.score).grade}</td></tr>`).join('')}</tbody></table></div>`;
 }
 return `<div class="table-wrap"><table class="criteria-table"><thead><tr><th>評分項目</th><th>取得 1 分的條件</th><th>取得 0 分的條件（限有效作答）</th></tr></thead><tbody>${p.criteria.map((c,i)=>`<tr><td><strong>${i+1}. ${E(c.label)}</strong><br><span class="muted">0–1 分</span></td><td>${i?'<strong>前項達成：</strong>':''}${E(c.one)}</td><td>${E(c.zero)}</td></tr>`).join('')}</tbody></table></div><p class="section-caption">合併判讀第 ${scored.join('、')} 題的所有主要作答；依前置條件逐項累積。最高 4 分、最低 0 分（有效未達），未確認證據不給 0 分。</p>`;
}
function anchors(p){
 if(p.mechanism==='direct')return '<p class="section-caption">五個有效選項即對應五級錨例；未知、缺答或無效勾選另記。</p>';
 return `<div class="anchor-text muted">示意錨例為候選文字，仍需教師檢視實際語意是否符合各項規則。</div>${p.anchors.map(a=>`<div class="anchor-text"><strong>${a.grade}｜${a.score} 分</strong>（逐項 ${a.evidence.join(' / ')}）：${E(a.text)}</div>`).join('')}`;
}
function renderRules(){
 const d=design();
 return head('規準與情境')+note('確認情境與必要證據','請確認每個構念的評量對象、工具模式與實際題目。此處保留原工具功能，分數計算於下一關確認。')+
 d.modules.map(m=>`<section class="panel"><div class="module-title"><div><h2>${E(m.constructName)}</h2><p>${E(m.objective)}</p></div>${tag(m.mode,'good')}</div>
 <div class="module-meta">${tag(m.toolName)}${tag(m.fit==='○'?'○ 需新增證據':'◎ 原研究直接適合',m.fit==='○'?'warn':'good')}</div>
 <div class="form-field"><label for="scenario-${m.id}">選擇已建置的情境版本</label><select id="scenario-${m.id}" data-scenario="${m.id}">${m.scenarios.map(s=>`<option value="${E(s.id)}" ${s.id===m.scenarioId?'selected':''}>${E(s.label)}</option>`).join('')}</select></div>
 <div class="rule-box"><strong>工具結構</strong><ul>${m.core.map(c=>`<li>${E(c)}</li>`).join('')}</ul>${m.omit.length?'<strong>本聚焦方案省略：</strong>'+E(m.omit.join('；'))+'<br>':''}${m.added.length?'<strong>新增：</strong>'+E(m.added.join('；')):''}</div>
 <h3>必要題目與作答證據</h3><div class="questions">${m.blocks.map(b=>`<div class="question-preview"><span class="qnum">第 ${b.number} 題</span><div><p class="qtitle">${E(b.title)} ${tag(b.role==='score'?'計分題':'背景・不計分',b.role==='score'?'good':'')}</p><p>${E(b.prompt)}</p></div></div>`).join('')}</div>
 <h3 style="margin-top:15px">質性評分規準</h3>${rubricTable(m.profile,false)}
 <details><summary>研究依據與使用限制</summary><ul class="source-list">${m.sources.map(s=>`<li>${E(s)}</li>`).join('')}${m.profile.notes.map(s=>`<li>${E(s)}</li>`).join('')}</ul></details>
 </section>`).join('')+footer(true,'確認後才能進入計分與判等。','確認規準');
}
function simResult(p,id){
 const inputs=state.sim[id]??(p.mechanism==='direct'?'?':Array(p.criteria.length).fill('?'));
 const r=scoreProfile(p,inputs);
 return r.status==='valid'?`<strong>${r.grade} 級 · ${r.total} 分</strong><br><span class="section-caption">依教師輸入之證據狀態計算，並非 AI 判讀學生答案。</span>`:`<strong style="font-size:14px">${r.status==='review'?'需複核':'待補充'}</strong><br>${E(r.message)}${Number.isInteger(r.min)?'<br>可能分數範圍：'+r.min+'–'+r.max+' 分（非正式判等）':''}`;
}
function simulator(m){
 const p=m.profile,id=m.id,inputs=state.sim[id]??(p.mechanism==='direct'?'?':Array(p.criteria.length).fill('?'));
 return `<div class="simulator"><h3>試算判等</h3><p class="sim-sub">以假設作答或已由教師判讀的證據狀態測試計分規則。</p>
 ${p.mechanism==='direct'?`<div class="sim-row"><label for="sim-${id}">假設作答選項</label><select id="sim-${id}" data-sim="${id}" style="width:auto"><option value="?">未答</option>${p.options.map(o=>`<option value="${o.score??'unknown'}" ${String(inputs)===String(o.score??'unknown')?'selected':''}>${E(o.label)}</option>`).join('')}</select></div>`:p.criteria.map((c,i)=>`<div class="sim-row"><label for="sim-${id}-${i}">${i+1}. ${E(c.label)}</label><select id="sim-${id}-${i}" data-sim="${id}" data-index="${i}"><option value="?" ${inputs[i]==='?'?'selected':''}>待判讀／未確認</option><option value="1" ${inputs[i]==='1'?'selected':''}>已達成</option><option value="0" ${inputs[i]==='0'?'selected':''}>有效未達成</option></select></div>`).join('')}
 <div id="result-${id}" class="sim-result" role="status">${simResult(p,id)}</div></div>`;
}
function renderScoring(){
 const d=design();
 return head('A–E 雙層指引')+note('每一分都有明確取得條件','下表保留質性規準與量化門檻的雙層結構。可以透過試算確認計分規則；開放答案的語意仍由教師判讀。')+
 d.modules.map(m=>`<section class="panel"><div class="module-title"><div><h2>${E(m.constructName)}</h2><p>對應第 ${m.scoreNumbers.join('、')} 題｜${E(m.profile.mechanismLabel)}</p></div>${tag(m.profile.min+'–'+m.profile.max+' 分','good')}</div>
 ${rubricTable(m.profile,true)}<h3>分項給分標準</h3>${renderCriteria(m.profile,m.scoreNumbers)}
 <div class="rule-box">${m.profile.notes.map(n=>'<p>'+E(n)+'</p>').join('')}</div>${simulator(m)}
 <details><summary>查看五級作答錨例及分數</summary>${anchors(m.profile)}</details>
 </section>`).join('')+footer(true,'各構念獨立判等，不跨構念加總。','確認計分');
}
const lines=n=>`<div class="writing-lines">${Array.from({length:n||2},()=>'<span></span>').join('')}</div>`;
const choiceList=options=>`<div class="paper-choice">${options.map(o=>`<span>□ ${E(o)}</span>`).join('')}</div>`;
function questionBlock(b){
 let answer='';
 if(b.type==='text')answer=lines(b.lines);
 if(b.type==='choice')answer=choiceList(b.options);
 if(b.type==='sequence')answer=`<div class="sequence-grid">${Array.from({length:b.count},(_,i)=>`<div>第 ${i+1} 格</div>`).join('')}</div>`;
 if(b.type==='impactTable')answer=`<div class="table-wrap"><table><thead><tr><th style="width:18%">生活面向</th><th style="width:46%">可能影響與原因</th><th>對我的嚴重程度</th></tr></thead><tbody>${b.rows.map(row=>`<tr><th>${E(row)}</th><td class="cell-lines">${lines(2)}</td><td>${choiceList(b.options)}</td></tr>`).join('')}</tbody></table></div>`;
 if(b.type==='recognitionTable')answer=`<div class="table-wrap"><table><thead><tr><th style="width:24%">日常情境與行動</th><th style="width:37%">認同程度（單選）</th><th>我的想法及理由</th></tr></thead><tbody><tr><td>上述選購情境</td><td>${choiceList(b.options)}</td><td>${lines(3)}</td></tr></tbody></table></div>`;
 return `<div class="paper-question"><p class="title">${b.number}. ${E(b.title)}</p><p>${E(b.prompt)}</p>${answer}</div>`;
}
function studentPaper(d){
 return `<article class="paper"><p class="paper-label">健康教育・學生學習單（候選草案）</p><h2>${E(d.topic.name)} 情意評量</h2><div class="student-meta"><span>班級：________</span><span>座號：______</span><span>姓名：__________</span><span>日期：________</span></div><p>請根據情境寫下自己的真實想法與感受。這些題目沒有標準立場答案，不需要揭露個人不願分享的經驗。選擇題請依題意勾選一項。</p>${d.modules.map((m,i)=>`<section class="paper-section"><h3>第 ${i+1} 部分　${E(m.blocks[0].title)}</h3>${m.blocks.map(questionBlock).join('')}</section>`).join('')}</article>`;
}
function teacherPaper(d){
 return `<article class="paper"><p class="paper-label">健康教育・教師評分指引（候選草案）</p><h2>${E(d.topic.name)} 評分指引</h2><p>向度：${E(d.modules.map(m=>m.constructName).join('、'))}｜工具：${E(d.scheme.tools.map(t=>kb.tool[t].name).join('、'))}</p><p class="footnotes">此為研究候選模組，教師須審閱並依實際作答判讀。尚未經正式品質與信效度驗證。</p>${d.modules.map(m=>`<section class="paper-section"><h3>${E(m.constructName)}（評分題號：第 ${m.scoreNumbers.join('、')} 題）</h3><p>${E(m.objective)}　採${E(m.profile.mechanismLabel)}。</p><p class="footnotes">${m.blocks.filter(b=>b.role==='background').length?'背景題號：第 '+m.blocks.filter(b=>b.role==='background').map(b=>b.number).join('、')+' 題，不計分。':''}</p>${rubricTable(m.profile,true)}<h3>逐分給分條件</h3>${renderCriteria(m.profile,m.scoreNumbers)}<div class="rule-box">${m.profile.notes.map(n=>'<p>'+E(n)+'</p>').join('')}<p>缺答、模糊、拒答及無法判明不自動視為 0 分或 E 級。</p></div><h3>五級候選錨例</h3>${anchors(m.profile)}<p class="footnotes">來源：${E(m.sources.join('；'))}。</p></section>`).join('')}<p class="footnotes">各構念獨立評分，不跨構念自動加總。</p></article>`;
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
 `<div class="output-toolbar"><div class="segmented" role="group" aria-label="切換文件">${[['student','學生學習單'],['teacher','教師評分指引'],['quality','檢核摘要']].map(([id,label])=>`<button type="button" class="${id===tab?'active':''}" data-action="tab" data-value="${id}" aria-pressed="${id===tab}">${label}</button>`).join('')}</div><div class="buttons">${action('匯出設計 JSON','export','','small')}${action('列印／另存 PDF','print','','small')}</div></div>
 <div id="paper-preview">${tab==='student'?studentPaper(d):tab==='teacher'?teacherPaper(d):qualityPaper(d)}</div>
 <div class="footer-actions"><span class="footer-detail">${state.confirmed?'教師已確認內容；專業品質待審。':d.questionCount+' 題 · '+d.scoredCount+' 個計分題組'}</span><div class="buttons">${action('← 上一步','prev')}${state.confirmed?action('重新設計','reset','','primary'):action('確認成品內容','confirm','','primary')}</div></div>`;
}
function render(){
 const body=[renderTopics,renderConstructs,renderSchemes,renderRules,renderScoring,renderOutput][state.step-1]();
 $('#app').innerHTML=sidebar()+`<main class="content" id="content">${body}</main>`;
}
function allowedNext(){
 if(state.step===1)return !!topic();
 if(state.step===2)return state.constructIds.length>0;
 if(state.step===3)return !!currentScheme()?.ready;
 return state.step===4||state.step===5;
}
function reset(){if(state.topicId&&!window.confirm('確定清除本次選擇，重新設計？'))return;state=initial();go(1);}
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
 case 'go':if(Number(v)<=state.furthest)go(Number(v));return;
 case 'prev':go(Math.max(1,state.step-1));return;
 case 'next':if(allowedNext())go(state.step+1);return;
 case 'topic':if(state.topicId!==v){clearAfter(1);state.topicId=v;state.all=false;}break;
 case 'construct':if(DEFERRED.has(v))return;state.constructIds=state.constructIds.includes(v)?state.constructIds.filter(x=>x!==v):[...state.constructIds,v];clearAfter(2);break;
 case 'all':state.all=!state.all;break;
 case 'scheme':if(!schemes().find(s=>s.id===v)?.ready)return;if(state.schemeId!==v){clearAfter(3);state.schemeId=v;}break;
 case 'tab':state.outputTab=v;break;
 case 'confirm':state.confirmed=true;break;
 case 'reset':reset();return;
 case 'export':exportRecord();return;
 case 'print':$('#print-area').innerHTML=$('#paper-preview').innerHTML;window.print();return;
 default:return;
 }
 render();
});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.dataset.scenario){state.scenarios[el.dataset.scenario]=el.value;clearAfter(4);render();return;}
 if(el.dataset.sim){
  const id=el.dataset.sim,m=kb.module[id],p=kb.profile[m.profileId];
  if(p.mechanism==='direct')state.sim[id]=el.value;
  else{state.sim[id]??=Array(p.criteria.length).fill('?');state.sim[id][Number(el.dataset.index)]=el.value;}
  const result=$('#result-'+CSS.escape(id));if(result)result.innerHTML=simResult(p,id);
 }
});
$('#reset').addEventListener('click',()=>{if(kb)reset();});
try{kb=await loadData();render();}
catch(error){console.error(error);$('#app').innerHTML=`<div class="loading">${note('無法載入系統',error.message,'error')}請使用 HTTP 網頁開啟（GitHub Pages 或本機伺服器），而非直接開啟檔案。</div>`;}
