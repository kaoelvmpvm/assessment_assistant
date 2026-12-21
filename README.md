# 健康教育情意評量設計系統（Beta 0.2）

依 V1.5 六關流程，以固定資料、確定性規則及可審查的候選題目組裝學習單。無 AI API、後端或外部套件。

## 試用
- [GitHub Pages](https://kaoelvmpvm.github.io/assessment_assistant/)（需要 repo 啟用 Pages：Settings → Pages → Deploy from a branch → main / (root)）。
- [離線試用檔 beta-preview.html](./beta-preview.html)：下載 Raw 檔案並雙擊開啟，無須 Pages。
- 下載 repository 後亦可執行 `python -m http.server 8000`，開啟 http://localhost:8000。修改正式檔案後執行 `node scripts/build-preview.mjs` 重建離線版。

## 六大資料庫

| 資料庫 | 內容 | 路徑 |
|---|---|---|
| 健康主題 | 10 課綱主題；10 原創候選情境，各含問題、指定行動、挑戰、價值及人物線索 | data/topics.json；data/topic_contexts.json |
| 情意構念 | 17 原始構念、6 學習表現、12 原型 | data/reference/constructs.json、curriculum.json、prototypes.json |
| 評量工具 | 10 原始工具、10 核心模板、10 可操作轉化配接器 | data/reference/assessment_tools.json；data/tool_templates.json；data/tool_adapters.json |
| 媒合關係 | 原始工具×構念 170 筆；主題×構念 170 筆（50 優先、55 延伸、35 探索、30 暫緩） | data/reference/matching_matrix.json；data/relationships.json |
| 評分規準 | 14 可用候選構念規準（9 階層式、5 直接量尺）；3 暫緩 | data/scoring_profiles.json；data/deferred_constructs.json |
| 學習單模組 | 14 必要證據題組、4 原 Beta 手工試作、533 個可由固定資料組裝的主題×構念×工具候選（含原4） | data/question_blueprints.json；data/modules.json；src/engine.mjs |

所有十個主題均可完成六關。105 組 KB08 優先／延伸配對全部支援候選草案；另有 10 組 C02 自陳參與意願擴充（不是 KB08 推薦、不評實際參與）。共 115 組主題×構念、533 個單工具候選模組；每模組實際可生成題目及評分指引。其餘 25 組非推薦配對保留探索、不直接出卷。30 組暫緩配對是 C01/C11/C13 × 十主題，不出分數。

原始四個模組仍使用獨立、手工整理的情境及題組：Fb-C04-T03、Fb-C12-T10、Ea-C07-T04、Ea-C15-T08。新增模組使用 10 個主題情境、10 個工具核心結構和 14 個必要證據題組組裝；並非另外人工校準了 529 份學習單。原矩陣 ◎／○ 可依已建候選模組出卷，△ 僅查詢，× 禁止。

## 資料庫總覽
網站右上角「資料庫總覽」可查閱六類資料、展開完整記錄、匯出資料庫 JSON、獨立匯出原始工具矩陣。健康主題提供候選情境參數編輯：修改後以結構驗證重新組裝，清除正在進行的設計；修改僅本次瀏覽器工作階段有效，可匯出完整情境資料保留。四個手工模組仍保留各自情境。不會自動上傳 GitHub 或修改原始研究，不提供持久化多人 CRUD。

## 系統架構
```text
data/research/       原始 28 份研究 JSON + 清冊，SHA-256／Git blob 可追溯
data/reference/      原始構念、工具、矩陣、課綱、原型
data/*.json          可編輯的候選資料與配接器（見六大資料庫）
src/engine.mjs       純資料編譯、序位媒合、題組組裝、計分與檢核
src/data.mjs         載入與結構驗證
src/app.mjs          六關互動、資料庫總覽及輸出渲染
src/style.css        RWD 與列印版面
scripts/             離線單檔重建
tests/               引擎、來源清冊、六關及編輯流程測試
docs/                擴充方式與資料邊界
```

### 規則與限制
- 原研究適配符號為序位，不任意加權成效度；單一工具或最多雙工具方案依 M05 非支配規則媒合。若沒有完整可用方案，回到構念選擇。
- 每個生成模組保留工具核心作答欄及獨立必要證據；原四個模組的完整／聚焦規則照舊。對於主量尺與工具核心對象相同的欄位，合併為同一計分欄。其他背景欄不計分。
- 質性 A–E 描述、量化判等門檻、逐分取得／有效未達條件並列；各構念獨立計分。不以缺答、拒答、證據不足當作 0 或 E。
- 階層式計分需教師判讀語意；直接量尺按單一有效選項給分。其他兩種計分機制暫未納入。
- 新增資料是待校準候選；語意錨例與相鄰等級逐案重判仍需依實際題型開發。數值驗證不等於 V01–V15 通過，不等於信效度或評分一致性。
- 原本 28 份結構化研究文件保持原位內容與雜湊；未公開原始學生樣卷、GEM 實測原始對話或完整原教材。
- 目前提供列印／另存 PDF、設計 JSON；不收集學生資訊、不提供雲端帳號、Word 匯出或開放答案自動評分。

## 測試
```sh
node scripts/build-preview.mjs
node --test tests/*.test.mjs
```
測試覆蓋 533 個模組的引擎出卷與結構、所有 14 個規準分數及暫緩阻擋、原始 28 檔雜湊、舊兩條及新行人安全六關模擬、資料庫情境編輯與錯誤拒絕。DOM smoke 不是實際瀏覽器目視檢驗；完整瀏覽器測試腳本為 tests/browser_smoke.py，需可用 Chromium。

詳見 [擴充與資料維護指引](docs/EXTENDING.md)。
