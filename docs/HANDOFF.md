# us-ot-audit 接手紀錄

## 目標與使用情境

- **產品名稱**：FLSA & State Overtime Audit（US Overtime & Tip Credit Pay Auditor，`us-ot-audit`）
- **地區分類（(A) 類硬法規地區限定）**：`US`（ISO 3166-1 alpha-2，公開清單投遞資訊標註 `data-region="US"`）。
- **核心情境**：美國時薪／輪班／餐飲小費工作者在本機輸入每日工時、加州餐休違規次數、小費與非裁量性獎金，100% 離線即時稽核聯邦 FLSA（>40h 1.5×、29 CFR § 531.60 小費加班費率、29 CFR § 778.209 含獎金正常工資率）與嚴格州法（CA 8h/12h/第7天＋Lab. Code § 226.7 餐休罰金、NY Downstate/Upstate、CO 12h/40h、NV $18 門檻、AK 8h/40h），可選填薪資單實付金額抓出短付差額並匯出對帳摘要與 `#` 參數連結。
- **版本標記**：`v001 · Beta`（`version.js` 維持 `'v001'`，頁首顯示 `v001 · Beta by TaiOne`）。

## 使用者已確認的偏好、專案例外及原因

- **全權授權自動化產線（方案 B）**：首版依授權直接建立、實作 80/20 MVP、通過完整自動化驗收並本機提交。
- **介面語系例外（Beta 期）**：僅提供目標地區美式英文（`en`／en-US 拼字與術語），免硬翻 18 語 UI；公開清單用的 `tools/directory-names.json` 已填齊全部 18 語系簡短名稱並註明適用美國（通過 `validateDirectoryNames`）。
- **美學與隱私底線**：嚴格遵循 `TASTE.md`（米白低彩度紙感、等寬數字防抖動、零廉價 emoji、單一強調色主按鈕 `Copy Audit Summary`、`Clear` 附 4.2 秒 Top-Layer Undo、結果區與「？」明確標示「僅供本機試算參考，非正式法律／稅務意見」及 2026 法規來源）。

## 檔案分工、資料保存、版本與快取機制

- `audit-engine.js`：零 DOM 純運算引擎（7 州／聯邦 2026 基準規則、不重複計算日／週加班、CA 第7天與 ≤30h/≤6h 豁免、小費補足與 29 CFR 531.60 加班現金率），同時供瀏覽器、`offline.html` 與 Node 測試使用。
- `app.js` / `index.html` / `style.css`：介面互動、3 組一鍵情境範例、`localStorage` (`us-ot-audit.state.v1` + `schemaVersion: 1`、`try/catch` 包裝) 與 `#` 網址片段還原。
- `sw.js` / `site.js` / `download.js` / `versions.js` / `offline.html`：瀏覽器與獨立安裝版雙快取隔離（`manual` vs `browser`）、`Ctrl+S`/`⌘S` 離線單檔下載、GoatCounter 僅限正式站 `/us-ot-audit/` 計數、`history/index.json` 維持 `[]`。

## 單檔離線版產生與驗收、授權和素材來源

- `offline.html` 由 `node tools/prepare-preview.mjs` 自動產生並內嵌 `version.js`、`locales.js`、`audit-engine.js`、`app.js` 與 MIT `LICENSE`，保留 `#feedback` 白名單連結，零外部 CDN。
- `icons/app-180.png`、`192.png`、`512.png` 由 `tools/icons.mjs` 原創幾何產生（MIT）。詳見 [RIGHTS.md](RIGHTS.md)。

## 共用測試清單與公開目錄投遞狀態

- **Local 測試清單**：已透過 `webapp-kit/tools/catalog.mjs --add us-ot-audit "US Overtime & Tip Audit"` 登記並刷新。
- **GitHub 公開倉與公開目錄（受全域建倉冷卻阻擋，待補推）**：
  - 檢查 `webapp-kit/tools/gh-throttle.mjs status` 發現目前處於全工作區 `createRepository` 速率限制冷卻中（`blockedBy: "cooldown"`，`cooldownUntil: "2026-12-26T05:41:21.142Z"` 即台灣時間 `2026-12-26 13:41:21`，由 `jp-noshi-guide-dev` 記錄之 `GitHub createRepository secondary rate limit`）。
  - 依指示未強制清除或無限重試，保留乾淨本機 `main` commit，待冷卻期結束後執行下方一鍵補推指令即可建倉、啟用 Pages 並投遞 `--queue` 至 `webApps`（含標註 `(A)` 類 `data-region="US"` 與 `Beta` 標籤）。

## 一鍵補推與發布指令（冷卻到期後執行）

```powershell
# 1. 檢查並取得建倉節流閘道（確認冷卻已過）
cd C:\projects\webApp\webapp-kit
node tools/gh-throttle.mjs acquire --wait 120 --owner us-ot-audit-dev

# 2. 建立公開倉 peterkuo/us-ot-audit、設定 About/Website 並推送 main
cd C:\projects\webApp\us-ot-audit
gh repo create peterkuo/us-ot-audit --public --source=. --remote=origin --push --description "Audit US timecards against Federal FLSA, CA/NY/CO/NV/AK overtime rules, and tip credit compliance locally offline." --homepage "https://peterkuo.github.io/us-ot-audit/"

# 3. 啟用 GitHub Pages（main 根目錄）
'{"build_type":"legacy","source":{"branch":"main","path":"/"}}' | gh api -X POST repos/peterkuo/us-ot-audit/pages --input -

# 4. 透過共用庫發布並排入 webApps 公關佇列（請記得向 webApps 窗口註明 data-region="US" 與 Beta）
cd C:\projects\webApp\webapp-kit
node tools/publish-app.mjs us-ot-audit --publish --queue
node tools/catalog.mjs --refresh
```

## 本機預覽、測試、建置及發布指令

```powershell
cd C:\projects\webApp\us-ot-audit
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/state-test.mjs
node tools/preview.mjs

cd C:\projects\webApp\webapp-kit
node tools/stability-lint.mjs us-ot-audit --strict
node tools/stability-smoke.mjs us-ot-audit
node tools/knowledge-check.mjs us-ot-audit
```

## 已測項目與結果、實機待測項目

- `node tools/prepare-preview.mjs`：PASS（產出 `v001` 與 `offline.html`）。
- `node --test tools/verify.mjs`：**22/22 PASS**（含聯邦／Tipped 29 CFR 531.60／CA 8h-12h-第7天-餐休／CO／NV／NY 試算、18 語 `directory-names.json`、離線單檔與隔離統計檢查）。
- `node tools/state-test.mjs`：**PASS**（60 組固定 Seed Fuzz 不變量、損毀儲存容錯、範例／清除／Undo、連點防呆、`#` 網址還原）。
- `node tools/stability-lint.mjs us-ot-audit --strict`：**PASS**（`0 error(s), 0 warn(s)`）。
- `node tools/stability-smoke.mjs us-ot-audit`：**PASS**（`5/5 gates`：clean-load、corrupt-storage、3 viewports zero overflow、offline-mode、rapid-clicks）。
- 額外無頭 Edge CDP 實測：**PASS**（桌面 `1280×800` 與手機 `390×844` 全控件 `elementFromPoint` 無遮擋、手機按鈕觸控尺寸達標、實際操作與 `file://offline.html` 零錯誤）。
- `node tools/knowledge-check.mjs us-ot-audit`：**PASS**（0 error, 0 warn）。
- **待補項目**：冷卻到期後建立 `peterkuo/us-ot-audit`、啟用 Pages、執行 `publish-app.mjs us-ot-audit --publish --queue`、驗證正式站 HTTPS 與行動裝置實機（iPhone Safari / Android Chrome）。

## 已知限制與下一步

- 內建為 2026 聯邦與 6 個代表州級法定底線；地方城市較高最低薪資或特殊業別（如 CA 速食／醫療）須由使用者直接於時薪欄輸入。
- 下一步：待 `2026-12-26 13:41:21 (+08:00)` 冷卻到期後執行上述一鍵補推指令上線，並於 `webApps` 公開清單標記 `data-region="US"` 與 `Beta`。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T09:28:13.438Z
- **GitHub 儲存庫**：https://github.com/peterkuo/us-ot-audit（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/us-ot-audit/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs us-ot-audit --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
