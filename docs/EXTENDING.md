# 持續開發：資料與程式邊界

## 擴充一個新的可用評量模組

例如，要讓「行人交通安全 × 自覺障礙 × 某既有工具」支援完整生成：
1. 查 data/reference/matching_matrix.json，確認不是 ×，保留原判斷、理由與來源；○須有新增證據，△須完成實質轉化。暫緩構念不可直接生題。
2. 按 KB03／KB06 對應工具的核心區塊、順序、作答方式建立候選模組。不可任意省略；完整與聚焦模式保留明確依據。
3. 在 data/modules.json 增加唯一記錄：id、topicId、constructId、toolId、profileId、objective、mode、core、omit、added、sources、scenarios、blocks。
4. scenarios 是已審查的情境變體；每個情境有唯一 id、label、vars。blocks.prompt 可用 {{variable}}；引擎要求參數皆存在。
5. blocks 每個含 id、type、role、title、prompt，type 可為 text（lines）、choice（options）、impactTable（rows/options）、recognitionTable（options）、sequence（count）。role 必須區分 score 與 background。只有必要得分題號交給教師評分頁。
6. 按來源設定 profile（評分機制、A–E質性描述、合法得分、逐項取得規則、前置條件、等價與未知處置、錨例）。同構念可先沿用已審查之候選規準，必要時新增版本，不把題意變更冒充同一份評量。
7. 跑 node --test tests/engine.test.mjs。新增正反例，必要時追加新作答型態 renderer。確認模組有對應工具，題號、參數及分數可達。
8. 教師／研究者審閱實際成品，做完整KB09校準及品質附錄；待實質驗證後方可調整候選狀態。

## R01 的處置落地
- T01–C03/C05：保留○；媒合結果顯示審查旗標，不自動修改研究值。
- C02：原始健康正向態度分類與兩個課綱映射均保留，當作既有原值；是否跨向度使用仍需教師確認。
- C15：中性問句，五級中的「中等把握」不是50%成功率。
- 原始資料不被新題目或規準覆寫。

## 缺口與擴充成本
- 新主題或構念的適配候選已可探索；若要生成成品，需加入適配、必要證據及語意經審查的模組。不是把主題名替換就能完成。
- 第四關仍需充實各工具完整／聚焦轉化、適用情境與精細規準。
- 計分引擎現支援直接量尺、階層累積；其他兩機制保留下一版本開發。
- 品質摘要是資料結構及數值確認；完整V01–V15、13筆反向判讀、四組相鄰作答與真實評分一致性不可偽自動化。
- 現在以選單及預設情境做固定設計，不允許未審查自由文字直接填進正式卷，避免題目與規準脫節。
- 若新增題型，只擴充 block schema、渲染器與對應測試；決策流程及矩陣演算法保持獨立。

## Beta 0.2：以資料驅動擴充

六庫設計詳見 README。正式資料與原始研究檔案分離：
- `data/research/` 是凍結來源（28 個 JSON，清冊）；原始研究符號及定義不改。
- `data/topics.json` 固定十主題及 KB08 推薦；`data/relationships.json` 為完整 10×17 狀態矩陣，不將探索當推薦。
- `data/topic_contexts.json` 為每主題可替代的候選情境，共用參數：situation、problem、action、challenge、value、conflict、other、participation、period、topic。每項需留存來源與版本，特別注意情境有效性、隱私、可理解性。
- `data/tool_templates.json` 保留核心區塊、來源與適配轉化要求；`data/tool_adapters.json` 為實際題幹/型態配接，核心 S 欄均可追溯。replaceDirectCore 只在目標對象完全相同時合併直接量尺。
- `data/question_blueprints.json` 依 KB07 必要證據拆成 14 個題組；直接量尺以 profile 選項為唯一來源。新增題幹後核對每項必要證據不受背景題干擾。
- `data/scoring_profiles.json`：9 階層式、5 直接量尺；3 暫緩另存。新階層的 numeric_only 表示只有數值狀態示例，不能當作實際語意錨例。原兩個階層試作錨例也僅適用原情境。
- `data/modules.json` 是手工特例／優先覆寫清單，不需要把 533 組組合全部重複寫成 JSON。compileModules 依關係層級、原矩陣及模板生成同一結果。C02 為額外自陳參與候選，其餘探索配對不出卷。只有 ◎、○ 轉化；△ 必須另開發後方可新增手工模組。
- 網頁資料庫總覽支援查看、匯出及暫時編輯主題情境。正式維護在 repo 修改候選 JSON，執行驗證與重新產生離線版後提交。尚無介面化永久寫入或多人版本控制。

新增主題情境後，建議先建立針對實際題型的五級語意錨例與相鄰級判例，再由不同教師獨立判讀。若適配或題組仍不合理，應保持候選、下架配對或回到研究規準檢核，不以數值測試取代內容審查。
