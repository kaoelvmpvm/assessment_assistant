/** DOM-free render/interaction smoke: checks real app handlers using inert document stubs.
 * Does not replace an actual browser visual or accessibility test. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../beta-preview.html',import.meta.url),'utf8');
const code=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
test('offline build and six-stage render/interaction smoke',async()=>{
 const elements=new Map(),listeners={};
 const get=s=>{if(!elements.has(s))elements.set(s,{innerHTML:'',addEventListener(){}});return elements.get(s);};
 globalThis.document={querySelector:get,addEventListener(t,f){listeners[t]=f;}};
 globalThis.window={scrollTo(){},confirm(){return true;}};
 globalThis.CSS={escape:x=>x};
 await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
 const click=(action,value='')=>listeners.click({target:{closest(){return {dataset:{action,value},disabled:false};}}});
 const view=()=>get('#app').innerHTML;
 assert.match(view(),/選擇健康主題/);
 assert.equal((view().match(/data-action="topic"/g)||[]).length,10);
 click('topic','Fb');click('next');assert.match(view(),/可完整使用的向度/);
 click('construct','C04');click('construct','C12');click('next');assert.match(view(),/T03\+T10/);
 click('scheme','T03+T10');click('next');assert.match(view(),/質性評分規準/);
 listeners.change({target:{dataset:{scenario:'Fb-C12-T10'},value:'transit'}});
 click('next');assert.match(view(),/量化判等門檻/);
 for(let i=0;i<4;i++)listeners.change({target:{dataset:{sim:'Fb-C04-T03',index:String(i)},value:i<2?'1':'0'}});
 assert.match(get('#result-Fb-C04-T03').innerHTML,/C 級 · 2 分/);
 listeners.change({target:{dataset:{sim:'Fb-C12-T10'},value:'5'}});
 assert.match(get('#result-Fb-C12-T10').innerHTML,/A 級 · 5 分/);
 click('next');assert.match(view(),/大眾運輸/);click('tab','teacher');assert.match(view(),/逐分給分條件/);
 click('tab','quality');assert.equal((view().match(/結構通過/g)||[]).length,7);
 click('confirm');assert.match(view(),/教師已確認本次設計內容/);
 click('go','1');click('topic','Ea');click('next');click('construct','C07');click('construct','C15');click('next');click('scheme','T04+T08');click('next');click('next');click('next');click('tab','teacher');
 assert.match(view(),/中等把握/);assert.doesNotMatch(view(),/一半把握/);
 // New topic through six stages, including candidate rubric and output.
 click('go','1');click('topic','Ba');click('next');click('construct','C03');click('next');
 click('scheme','T03');click('next');assert.match(view(),/本人可能性/);
 click('next');assert.match(view(),/數值測試|語意錨例/);
 click('next');click('tab','student');assert.match(view(),/行人交通安全/);
 click('catalog');assert.match(view(),/資料庫總覽/);assert.match(view(),/533 筆/);
 click('catalog-tab','relations');assert.match(view(),/原始 170 筆工具矩陣/);
 click('catalog-tab','topics');listeners.change({target:{dataset:{catalogRecord:''},value:'1'}});
 assert.match(view(),/編輯主題情境/);
 get('#context-editor').value='{"oops":"invalid"}';click('catalog-apply');assert.match(view(),/未套用/);
 const data=JSON.parse(readFileSync(new URL('../data/topic_contexts.json',import.meta.url),'utf8'));
 const vars=data.find(t=>t.id==='Ba').scenarios[0].vars;vars.situation='候選更新：校門口安全通行';
 get('#context-editor').value=JSON.stringify(vars);click('catalog-apply');
 assert.match(view(),/已套用於本次瀏覽器工作階段/);
 click('catalog');click('topic','Ba');click('next');click('construct','C03');click('next');click('scheme','T03');click('next');click('next');click('next');click('tab','student');
 assert.match(view(),/候選更新：校門口安全通行/);

});
