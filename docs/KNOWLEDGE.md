# us-ot-audit 專案知識庫

> 最後壓縮日期：2026-12-26
> 本檔為 `us-ot-audit` 專案專屬知識（純標準 Markdown、隨專案 Git 保存；壓縮後維持 ≤ 150 行）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 讓美國時薪與小費工作者（含餐飲、零售與輪班人員）能 100% 本機離線稽核週工時表與薪資單，立即抓出聯邦 FLSA 與嚴格州法（CA 8h/12h/第7天與餐休罰金、NY、CO、NV、AK）及小費抵免（29 CFR § 531.60）的短付漏算，不外傳任何薪資隱私。

### 🏛️ 不可動憲法原則
- **(A) 類硬地區限定（`US`）**：適用美國聯邦與州法，公開清單標註 `data-region="US"`；Beta 期介面僅提供美式英文（`en`），`tools/directory-names.json` 須齊備 18 語簡短公開名稱並註明適用美國。
- **100% 本機零上傳與明確免責**：所有工時、薪資單金額僅留記憶體、`localStorage` 與本機 `#` 分享片段，絕不上傳；結果區與「？」說明明確標示「僅供本機試算參考，非正式法律／稅務意見」及法規與 2026 常數來源。
- **MUJI 80/20 物理工具美學（TASTE）**：低彩度米白紙感、等寬數字防抖動、零廉價 emoji、單一主強調色動作鈕（`Copy Audit Summary`）、`Clear` 附 Top-Layer Toast Undo 防誤觸。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-26`：「Audits weekly/daily timecards against federal FLSA (40h 1.5x) and strict state rules (CA 8h/12h/7th-day & meal penalty) plus tip credit compliance to catch wage theft locally.」
- `2026-12-26`：「地區代碼（ISO 3166-1 alpha-2）：US；介面語系：僅提供目標地區英文（en，符合 US 當地拼字與術語，例如 en-US 美式英文），免硬翻 18 語 UI；公開清單用的 tools/directory-names.json 仍須填齊 18 語系簡短名稱（並註明適用地區）。」

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2026-12-26`｜**美國法規常數與地區差異取捨**｜內建 2026 聯邦與 6 個代表州級（CA `$16.90`、NY Downstate `$17.00`/`$11.35`、NY Upstate `$16.00`/`$10.70`、CO `$15.16`/`$12.14`、NV `$12.00`/`$18.00`、AK `$14.00` 七月生效）法定底線；部分城市（如舊金山、西雅圖、丹佛）或特定業別（CA 速食 `$20`）有更高地方法規，使用者可直接修改時薪欄覆蓋計算，說明頁已明確揭露此邊界。
- `2026-12-26`｜**CA 雙重加班不重複計算（No Pyramiding）**｜加州工時須先拆分每日 >8h (1.5×) 與 >12h (2.0×) 及第 7 天加班（除非整週 ≤30h 且每日 ≤6h），僅剩餘平時工時超過 40h 才計週加班；小費抵免在 CA/NV/AK 為 `$0`，而在聯邦/NY/CO 小費加班必須以「全額正常工資 × 1.5 − 小費抵免」計算（非 1.5× 現金底薪），並於結果列逐條解釋。
- `2026-12-26`｜**Beta 版號與 `en` 單語相容處理**｜`version.js` 嚴格保持 `const RELEASE = 'v001';` 以相容 `sw.js`、`prepare-preview.mjs` 與公開目錄同步工具；頁首透過 `#releaseTag` 顯示 `v001 · Beta` 與純文字 `by TaiOne`；`locales.js` 僅含 `en` 字典，`verify.mjs` 已依 `(A)` 類 Beta 例外調整語系檢核並維持 18 語 `directory-names.json` 檢查。

## ⭐ 第三層：核心決策與踩坑解法

### 關鍵決策
- `2026-12-26`｜將純運算引擎抽離至零 DOM 的 `audit-engine.js`｜同時供瀏覽器、`offline.html` 內嵌與 Node 單元／不變量測試 (`verify.mjs`、`state-test.mjs`) 直接驗證。
- `2026-12-26`｜CA 餐休違規採單一可點循環鈕 (`0 meals → 1 meal → 2 meals`)｜每列單一 ≥44px 觸控鈕取代兩顆微小 `+/-` 鈕，確保 `390×844` 手機單手好按且通過 `smoke.mjs` 觸控尺寸閘門。

### 踩坑與解法
- `2026-12-26`｜`style.css` 若在 `#toast[popover="manual"]` 直接寫 `display: inline-flex` 會覆蓋瀏覽器 UA 的 `:not(:popover-open) { display: none }`｜改為預設 `display: none`，僅於 `#toast:popover-open, #toast.show` 設 `display: inline-flex` `[promote:global]`。
- `2026-12-26`｜`tools/state-test.mjs` 在 CI (`verify.yml`) 中於 `npm install playwright` 之前執行｜必須維持純 Node 零外部依賴測試，不引入 Playwright，才能在本地與 CI 穩定秒跑 `[promote:global]`。
- `2026-12-26`｜`offline.mjs` 建置 `offline.html` 時會整段移除 `<!-- web:install -->`（含 `#activeVersion` 等元素）｜`app.js` 不得假設安裝區塊內的 DOM 節點必然存在，存取前須檢查 `if (el)`（`versions.js` 本身已於線上版處理 `#activeVersion`），否則離線單檔會拋出 `TypeError` 導致按鈕全部無反應 `[promote:global]`。

### 🚫 故意不做／已否決方案（Anti-Patterns）
- `2026-12-26`｜不在 Beta 首版硬翻 18 語 UI｜本 App 鎖定美國法規與美式英文術語，硬翻容易造成法規專有名詞失真，且依指示僅公開目錄 `directory-names.json` 保留 18 語。
- `2026-12-26`｜不在 `index.html` 說明文字放置外部 `https://` 法條連結｜會違反 `verify.mjs` 離線單檔禁外部 `href` 規則（僅白名單 `#feedback` 連結）。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無）
