from playwright.sync_api import sync_playwright
import json, pathlib, os, tempfile
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['BROWSER_PATH']} if os.environ.get('BROWSER_PATH') else {}),args=['--no-sandbox'])
 ctx=b.new_context(viewport={'width':1400,'height':900},device_scale_factor=1,accept_downloads=True)
 page=ctx.new_page()
 errors=[]
 page.on('pageerror', lambda e:errors.append(str(e)))
 page.goto(os.environ.get('BETA_URL','http://127.0.0.1:8000/'))
 page.wait_for_selector('[data-action=topic]')
 def audit(label):
  if os.environ.get('AXE_PATH'):
   page.add_script_tag(path=os.environ['AXE_PATH'])
   result=page.evaluate("async () => (await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations")
   print('axe-core',label, json.dumps([{'id':v['id'],'impact':v['impact'],'targets':[n['target'] for n in v['nodes']]} for v in result],ensure_ascii=False))
 audit('主題')
 assert page.locator('[data-action=topic]').count()==10
 page.locator('[data-action=topic][data-value=Fb]').click()
 page.locator('[data-action=next]').click()
 page.locator('[data-action=construct][data-value=C04]').click()
 page.locator('[data-action=construct][data-value=C12]').click()
 page.locator('[data-action=next]').click()
 page.locator('[data-action=scheme][data-value="T03+T10"]').click()
 page.locator('[data-action=next]').click()
 assert page.locator('select[data-scenario]').count()==2
 audit('編輯規準')
 page.locator('[data-edit-module="Fb-C04-T03"][data-edit-path="blocks.0.prompt"]').fill('教師自訂：疾病對生活會有什麼影響？')
 page.locator('select[data-scenario="Fb-C12-T10"]').select_option('transit')
 page.locator('[data-action=next]').click()
 page.locator('#sim-Fb-C04-T03-0').select_option('1')
 page.locator('#sim-Fb-C04-T03-1').select_option('1')
 page.locator('#sim-Fb-C04-T03-2').select_option('0')
 page.locator('#sim-Fb-C04-T03-3').select_option('0')
 assert 'C 級 · 2 分' in page.locator('#result-Fb-C04-T03').inner_text()
 page.locator('#sim-Fb-C12-T10').select_option('5')
 assert 'A 級 · 5 分' in page.locator('#result-Fb-C12-T10').inner_text()
 page.locator('[data-action=next]').click()
 assert '大眾運輸' in page.locator('#paper-preview').inner_text()
 assert '教師自訂：疾病對生活會有什麼影響？' in page.locator('#paper-preview').inner_text()
 page.locator('[data-action=tab][data-value=teacher]').click()
 assert page.locator('#paper-preview .rubric-table').count()==2
 audit('教師指引')
 page.locator('[data-action=tab][data-value=quality]').click()
 assert page.locator('#paper-preview').inner_text().count('結構通過')==8
 page.locator('[data-action=confirm]').click()
 assert '教師已確認本次設計內容' in page.locator('.notice').inner_text()
 with page.expect_download() as dl:
  page.locator('[data-action=export]').click()
 dl.value.save_as('/tmp/beta-design.json')
 obj=json.loads(pathlib.Path('/tmp/beta-design.json').read_text())
 assert obj['teacherContentConfirmed'] and obj['modules'][1]['scenarioId']=='transit'
 # Return and change topic: downstream selection must be reset
 page.locator('[data-action=go][data-value="1"]').click()
 page.locator('[data-action=topic][data-value=Ea]').click()
 assert page.locator('[data-action=go][data-value="6"]').is_disabled()
 page.locator('[data-action=next]').click()
 page.locator('[data-action=construct][data-value=C07]').click()
 page.locator('[data-action=construct][data-value=C15]').click()
 page.locator('[data-action=next]').click()
 page.locator('[data-action=scheme][data-value="T04+T08"]').click()
 page.locator('[data-action=next]').click()
 page.locator('[data-action=next]').click()
 page.locator('[data-action=next]').click()
 page.locator('[data-action=tab][data-value=teacher]').click()
 assert '中等把握' in page.locator('#paper-preview').inner_text()
 assert '一半把握' not in page.locator('#paper-preview').inner_text()
 # Mobile layout check
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1)
 mobile.goto(os.environ.get('BETA_URL','http://127.0.0.1:8000/'))
 mobile.wait_for_selector('[data-action=topic]')
 assert mobile.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not errors,errors
 print('UI: 2 完整路徑、A–E判等、JSON匯出、返回失效、移動版寬度 PASS')
 b.close()
