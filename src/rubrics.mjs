/** Context-specific candidate descriptions and examples. These are not validated student answers. */
const copy=v=>JSON.parse(JSON.stringify(v));
const sentence=s=>String(s??'').replace(/[。；]$/,'');
export function evidenceContext(topic,scenario,defaultScenario,evidence){
 const v={...defaultScenario,...scenario.vars};
 // The four original pilot modules have their own action and situation.
 if(topic.id==='Fb'&&scenario.vars.situation?.includes('感染'))v.problem='感染傳染病後需要休息或暫停原本的活動';
 const e={...evidence};
 if(topic.id==='Ea'&&v.action?.includes('有效日期')){
  e.benefit='看清有效日期能讓我多掌握一項食品資訊，做選擇時比較安心';
  e.barrier='有效日期印得太小，朋友又在催我結帳';e.effect='我可能為了不耽誤朋友而略過查看有效日期';
  e.support='若留出查看時間，或選擇標示清楚的商品，我比較容易先確認有效日期';
 }
 return {v,e,topic:topic.name};
}
function hierarchyContent(id,c){
 const {v,e}=c,problem='「'+v.problem+'」',action='「'+v.action+'」',value='「'+v.value+'」',conflict='「'+v.conflict+'」';
 const out={
 C03:{target:'對'+problem+'的個人風險覺察',items:[
 ['辨識本人相關條件','能指出自身與'+problem+'相關的生活條件或個人風險想法。','只陳述一般健康知識，未辨識自己的相關條件或風險。',e.riskFactor],
 ['連結自身風險方向','說明該條件如何影響自己遇到'+problem+'的可能性，例如增加、降低或不變。','只有自身條件，沒有說明與個人可能性的關係。','因此我會較擔心自己遇到這個問題'],
 ['提出具體理由','提出足以支持自己判斷的具體理由，連結條件與個人可能性。','有方向但缺乏支持判斷的具體理由。',e.riskReason],
 ['分析條件變化','說明改變情境、選擇或資訊後，為何會調整或維持對'+problem+'的風險判斷。','已說明理由，但未分析條件變化或估計限制。',e.riskChange]]},
 C04:{target:'對'+problem+'的主觀嚴重性',items:[
 ['辨識可能後果','指出'+problem+'可能帶來的一項後果，而非只寫嚴重或不嚴重。','有效作答但未指出任何相關後果。',e.impact],
 ['連結自己的生活','把上述後果連到自己的上學、活動、心情或其他生活面向。','只列一般後果，沒有連到自身生活。','這可能影響我平時的學習或活動安排'],
 ['解釋主觀嚴重程度','清楚說明後果對自己生活的具體影響及為何認為嚴重、有限或不嚴重。','有生活連結但未解釋其主觀嚴重程度的理由。',e.significance],
 ['分析不同生活條件','說明支持資源、生活安排或後果改變時，對自己判斷嚴重程度的影響，或有理由地說明不變。','未說明條件變化如何影響自己的判斷。','如果能獲得適合的協助並調整活動安排，對我原本在意的生活影響可能減少，所以我會重新判斷其嚴重程度']]},
 C05:{target:'對'+problem+'的整體威脅覺察',items:[
 ['辨識可能性或後果','辨識自己遭遇'+problem+'的可能性或具體後果至少一項。','有效作答未呈現兩者任一項。',e.riskFactor+'，因此我會較在意自己遇到問題的可能性'],
 ['兼顧可能性與後果','同時說出個人可能性及後果，並初步連結至整體威脅。','只說單一面向，未兼顧兩者。',e.impact+'，所以我還會考量後果'],
 ['整合並提出理由','清楚綜合兩者與自身情況，形成有理由的整體威脅判斷。','兩者僅分別列出，未解釋整體判斷。',e.riskReason+'；'+e.significance+'，綜合這兩方面，我認為問題值得在意'],
 ['分析條件調整','指出改變可能性或後果的條件，並說明整體威脅判斷如何改變。','已整合判斷但未分析條件差異。',e.riskChange+'；因此我也會重新衡量整體威脅，而不是只看後果']]},
 C06:{target:'對'+action+'的預期利益',items:[
 ['辨識個人利益','對採取'+action+'指出一項自己可能獲得的利益、利益有限或無利益的具體想法。','只有口號或一般好處，無自己的利益判斷。','我預期自己能'+e.benefitShort],
 ['連結行動與利益','指出'+action+'如何產生所述利益或限制的初步關聯。','列出利益，未連結指定行動。',e.benefit],
 ['說明個人意義','進一步說明該利益或限制何以對自己有意義（不要求高認同）。','有關聯但未清楚說明對自己的意義。','這對我很重要，因為我希望自己的生活選擇不必只依別人的催促或猜測'],
 ['辨識利益條件','說明哪些情境或資源會改變、限制或維持該利益及原因。','未說明行動利益受條件如何影響。',e.support+'；若缺少這些條件，我可能無法充分獲得原本期待的益處']]},
 C07:{target:'採取'+action+'的自覺障礙與支持',items:[
 ['辨識個人困難或支持','說出自己實際可能面對的'+action+'的困難或支持條件至少一項。','有效作答但未呈現與自己的行動相關的具體條件。',e.barrier],
 ['連結執行難易','說明該條件會使自己採取'+action+'比較容易或困難。','只有條件，未連結自己的執行難易。','這會讓我比較難採取這項行動'],
 ['解釋具體影響','清楚描述該條件如何影響自己的想法、反應或實際選擇。','只說容易或困難，未解釋具體影響。',e.effect],
 ['分析條件改變','說明改變條件後，執行'+action+'的難易如何改變及原因，或說明為何不變。','未提出合理的條件比較。',e.support]]},
 C10:{target:value+'與'+conflict+'之間的價值取捨',items:[
 ['辨識個人價值','指出自己在上述情境中在意的一項價值或有理由的初步選擇。','有效作答未辨識個人價值或取捨。','我在意'+v.value],
 ['比較兩種價值','同時辨識'+value+'、'+conflict+'或其他合理價值，說出兩者的衝突。','只說單一價值，未比較衝突。','我也在意'+v.conflict+'，兩者有時難以兼顧'],
 ['說明取捨理由','提出自己排序、折衷或選擇的理由，說明為何如此比較。','列出衝突但未說明怎麼取捨及原因。','我會先考慮'+v.value+'，因為'+e.benefit+'；再找方式兼顧'+v.conflict],
 ['分析取捨條件','說明在時間、支持或他人需求改變時，價值排序或折衷是否改變及理由。','未分析條件如何改變價值取捨。',e.support+'；這時更能兼顧兩個價值，不必直接犧牲其中之一']]},
 C14:{target:'以個人價值認同引導'+action+'的選擇',items:[
 ['辨識個人認同','表達自己對'+value+'的認同或個人價值線索。','只說他人要求或獎懲，未呈現自己的價值。','我自己認同'+v.value],
 ['連結認同與選擇','初步將個人認同連結到做或不做'+action+'的理由。','只有認同，未與行動選擇連結。','這讓我傾向'+v.action],
 ['清楚說明個人理由','說明對自己而言的認同如何成為行動選擇的理由，而非僅遵從他人。','有初步連結但未說明自己認同的價值如何引導選擇。',e.benefit+'，因此即使沒有人要求，我也有自己的理由'],
 ['理解個人意義及調整','具體說明該價值對自己生活的意義，以及沒有獎勵或條件改變時如何調整選擇。','沒有進一步說明價值意義或選擇調整。',e.support+'；即使條件不同，我仍會依自己在意的價值找合適的做法']]},
 C16:{target:'在'+v.topic+'情境中對自身感受、想法與選擇的覺察',items:[
 ['辨識自身內在狀態','辨識情境下自身一項感受、想法、需求、習慣或選擇（例如面對'+v.challenge+'時的反應）。','有效作答僅描述外在事件，未辨識自身狀態或選擇。',e.inner],
 ['初步連結選擇','初步說明感受、想法或需求如何與自己是否採取'+action+'或其他選擇有關。','僅列內在狀態或選擇，未連結兩者。',e.choice],
 ['清楚說明影響','解釋在此健康情境中，內在狀態為何影響自己的行為、選擇或反向影響。','有初步連結但未說明如何影響。',e.innerReason],
 ['分析變化或相互影響','說明條件、感受或需求改變時，如何影響自己的想法及選擇，並提出理由。','未進一步分析變化或相互影響。',e.support+'，我原先的焦慮或顧慮可能減少，也會重新考量自己的選擇']]},
 C17:{target:'對'+v.topic+'中他人處境、感受與需求的覺察',items:[
 ['辨識他人感受或需求','辨識情境人物可能的感受、需求或觀點。','有效作答未呈現對方感受、需求或觀點。',e.otherFeeling],
 ['連結情境線索','把對'+v.other+'的感受或需求推測與具體情境線索連結。','只有感受或需求名稱，未連結線索。','我從情境中'+v.other+'的處境推想其感受'],
 ['解釋他人觀點','從對方處境解釋其感受或需求為何合理，不要求關懷態度。','有初步線索，未從對方觀點解釋。',e.otherPerspective],
 ['辨識差異或不確定性','有理由地說明不同觀點或推測的限制。','未說明觀點差異或推測限制。',e.otherUncertainty]]},
 C18:{target:'在'+v.topic+'情境中對他人健康、福祉及尊嚴的關懷立場',items:[
 ['表達關懷立場','表達在意'+v.other+'的健康、福祉或尊嚴。','有效作答未表達相關關懷立場。','我在意這個人的健康與感受'],
 ['說明關懷理由','說明為何這個人的健康、福祉或尊嚴值得重視。','只有立場或口號，未說明理由。',e.careValue],
 ['尊重自主與界線','說明關懷如何同時尊重對方需求、選擇及界線，不要求直接協助。','有關懷理由，未考量自主或界線。',e.respect],
 ['在限制中維持關懷','說明面對差異、拒絕或自身限制時，為何仍重視對方。','未說明在差異或限制中如何維持關懷立場。',e.careLimit]]}
 };
 return out[id];
}
export function contextualProfile(base,c){
 const p=copy(base),{v,e}=c;
 if(!v||!e||!v.topic)return p;
 if(p.mechanism==='direct'){
  const target={C02:'「'+v.participation+'」的參與意願',C08:'對「'+v.action+'」的行為評價',C09:'對「'+v.value+'」的價值重要性評定',C12:'在'+(v.time||v.period)+'、'+(v.context||v.topic+'情境')+'採取「'+v.action+'」的意願',C15:'面對'+v.challenge+'時採取「'+v.action+'」的主觀把握'}[p.id];
  p.contextTarget=target;
  p.levels=p.levels.map(l=>{const o=p.options.find(x=>x.score===l.score);return {...l,description:target+'，自陳為「'+o.label+'」。不據此推論實際行為或能力。'};});
  p.anchors=p.levels.map(l=>({grade:l.grade,score:l.score,text:'我選擇「'+p.options.find(x=>x.score===l.score).label+'」。'}));
  p.anchorStatus='contextual_candidate';return p;
 }
 const h=hierarchyContent(p.id,c);if(!h)return p;
 p.contextTarget=h.target;
 p.criteria=p.criteria.map((old,i)=>({...old,label:h.items[i][0],one:h.items[i][1],zero:h.items[i][2],example:h.items[i][3]}));
 p.levels=p.levels.map(l=>({...l,description:l.score===0?'在'+v.topic+'情境中，有效作答明確未呈現'+h.target+'的基本辨識。':'在'+v.topic+'情境中，'+(l.score===1?'能':'已呈現'+h.items.slice(0,l.score-1).map(x=>x[0]).join('、')+'，並能進一步')+h.items[l.score-1][1].replace(/^能/,'')}));
 p.anchors=p.levels.map(l=>({grade:l.grade,score:l.score,text:l.score===0?'我理解這是一個'+v.topic+'的情境，但我並未對'+h.target+'進行思考。':h.items.slice(0,l.score).map(it=>sentence(it[3])).join('。')+'。',evidence:p.criteria.map((_,i)=>i<l.score?1:0)}));
 p.anchorStatus='contextual_candidate';
 p.notes=[...p.notes.filter(n=>!n.startsWith('候選作答示例源於')),'候選示例僅示範可能的作答證據；其他立場或說法只要呈現相同構念證據亦可。不可只對照字詞、篇幅或預設健康立場給分。'];
 return p;
}
/** Independent observable components, not a relabelled staircase. The teacher must verify fit with questions. */
const independent=(id,c)=>{
 const {v,e}=c,a='「'+v.action+'」',problem='「'+v.problem+'」',value='「'+v.value+'」';
 const rows={
 C03:[['本人生活條件','描述自己與'+problem+'相關的具體條件',e.riskFactor],['主觀可能性','表達個人遭遇問題的可能性判斷及方向','我覺得自己可能遇到這個問題'],['判斷理由','提出支撐個人風險判斷的具體理由',e.riskReason],['估計限制或改變','辨識會影響判斷的條件或尚缺資訊',e.riskChange]],
 C04:[['可能後果','辨識'+problem+'的具體後果',e.impact],['私人生活影響','說出具體與本人生活的連結','這會影響我平時的活動安排'],['主觀嚴重性','表達自己對後果的嚴重性判斷及理由',e.significance],['條件差異','說明支持資源或生活條件改變的影響','如果有適合的協助，我可能會覺得影響較小']],
 C05:[['個人可能性','表達本人遭遇'+problem+'的可能性及理由',e.riskReason],['主觀後果','表達後果對本人的嚴重程度及理由',e.significance],['整體威脅','結合兩項面向說明整體威脅判斷','我會兼顧自己的可能性與後果作整體判斷'],['變動條件','分析條件變化對威脅估計的影響',e.riskChange]],
 C06:[['預期利益','辨識'+a+'對自己的預期利益或限制',e.benefit],['行動關聯','說明指定行動如何產生該效果',e.benefit],['個人意義','說明該利益對自己的意義','我希望自己能根據需要做出選擇'],['利益條件','說明會改變期待效益的條件',e.support]],
 C07:[['困難或支持','描述與本人採取'+a+'有關的具體條件',e.barrier],['執行難易','說明自己覺得容易或困難的方向','這會讓我較難採取這項行動'],['個人反應','描述條件引發的具體反應或選擇',e.effect],['條件差異','分析情境改變怎樣影響執行',e.support]],
 C10:[['重視的價值','辨識自己重視的相關價值','我在意'+v.value],['另一項價值','辨識另一項有關的價值','我也在意'+v.conflict],['取捨理由','針對衝突提出自己的比較或選擇理由','我會先考量'+v.value+'並想辦法兼顧'+v.conflict],['條件改變','分析取捨如何隨條件改變',e.support]],
 C14:[['個人認同','辨識個人對'+value+'的認同','我個人認同'+v.value],['行動選擇','說明本人做或不做'+a+'的選擇','我會考慮'+v.action],['認同理由','說明個人價值如何成為行動理由',e.benefit],['無外在要求時的調整','說明在無獎勵或條件不同時如何依個人價值選擇',e.support]],
 C16:[['自身感受','辨識在'+v.topic+'情境中的真實或假想感受',e.inner],['自身想法','辨識面對'+v.challenge+'時自己的想法','我會想要不要跟著同伴，還是先考慮自己的需要'],['自身需求或價值','辨識在情境中自己重視、需要或在意的事情','我在意'+v.value+'，也在意'+v.conflict],['對個人選擇的影響','說明上述內在狀態如何影響自己的具體反應或選擇',e.innerReason]],
 C17:[['他人感受或需求','辨識情境人物可能的感受或需求',e.otherFeeling],['情境線索','指出與推測相關的情境線索',v.other],['理解觀點','從對方處境解釋感受或需求',e.otherPerspective],['差異或不確定性','說明不同觀點或推測限制',e.otherUncertainty]],
 C18:[['關懷立場','表達重視情境人物的健康、福祉或尊嚴','我在意這個人的健康與感受'],['關懷理由','說明重視他人健康或尊嚴的理由',e.careValue],['自主與界線','表達關懷且尊重對方自主與界線',e.respect],['限制中的關懷','說明即使有差異或無法直接協助，仍如何看待其福祉',e.careLimit]]
 };
 return rows[id];
};
export function defaultThresholds(max){
 if(max<4)throw new Error('至少四項／層次，才能區分五級');
 return [max,max-1,Math.max(2,max-2),1,0];
}
export function makeCountProfile(base,c,advanced=false){
 const p=copy(base),rows=independent(p.id,c);if(!rows)throw new Error('這個構念不適用此計分選項');
 p.mechanism=advanced?'count_advanced':'count';
 p.mechanismLabel=advanced?'達成項目數＋進階證據':'獨立項目達成數';
 p.criteria=rows.map(([label,one,example],i)=>({id:p.id+'-I'+(i+1),label,one:'能'+one+'。',zero:'有效作答未呈現'+one+'的證據。',example,requires:[]}));
 if(advanced)p.criteria.push({id:p.id+'-ADV',label:'進階完整性或延伸',one:'四項基本證據皆達成，且能在'+c.v.topic+'情境中解釋不同條件的影響、補充合理面向，或具體整合上述證據。',zero:'四項基本證據皆達成，但沒有呈現進一步完整性或延伸證據。',example:p.id==='C17'?c.e.otherUncertainty:p.id==='C18'?c.e.careLimit:c.e.support+'，因此我也會重新考量自己的判斷與選擇。',requires:p.criteria.map(x=>x.id)});
 p.min=0;p.max=p.criteria.length;
 const scope=p.contextTarget.replace('在'+c.v.topic+'情境中',''),facets=rows.map(r=>r[0]).join('、');
 const quality=advanced?[
  '在'+c.v.topic+'情境中，能完整且具體呈現'+scope+'，涵蓋'+facets+'，並進一步分析條件、整合或合理延伸。',
  '在'+c.v.topic+'情境中，能適切呈現'+scope+'，完整涵蓋'+facets+'的基本內容。',
  '在'+c.v.topic+'情境中，能大致呈現'+scope+'；多項內容具體，部分面向仍未達成。',
  '在'+c.v.topic+'情境中，能初步呈現'+scope+'；有部分可判讀內容，但整體理解尚有限。',
  '在'+c.v.topic+'情境中，有效作答僅呈現有限或未呈現'+scope+'的相關證據。'
 ]:[
  '能在'+c.v.topic+'情境完整且具體呈現'+scope+'；相關證據包含'+facets+'。',
  '能在'+c.v.topic+'情境適切呈現'+scope+'，大部分內容有具體證據。',
  '能在'+c.v.topic+'情境大致呈現'+scope+'，部分內容具體，其餘尚待加強。',
  '能在'+c.v.topic+'情境初步呈現'+scope+'，僅具有限的可判讀證據。',
  '在'+c.v.topic+'情境有效作答但未呈現'+scope+'的相關證據。'];
 p.levels=p.levels.map((l,i)=>({...l,score:advanced?[5,4,3,2,0][i]:defaultThresholds(p.max)[i],description:quality[i],quantitativeNote:undefined}));
 p.anchors=p.levels.map(l=>({...l,text:l.score===0?'我理解情境，但沒有對這些個人議題作進一步思考。':p.criteria.slice(0,l.score).map(x=>sentence(x.example)).join('。')+'。',evidence:p.criteria.map((_,i)=>i<l.score?1:0)}));
 p.anchorStatus='count_candidate';
 p.notes=[...p.notes.filter(n=>!n.startsWith('逐項取得1分')&&!n.includes('不按面向數')&&!n.includes('不以障礙數量')),'項目數模式為教師自訂的候選操作化，不是原階層規則的等值替代。須確認每個項目可獨立判讀，題目提供作答機會，且沒有錯評其他構念。','達成指具備可判讀的指定內容，不等於填字、列項或勾選就算達成。'];
 return p;
}
