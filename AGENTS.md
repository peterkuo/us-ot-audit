# us-ot-audit 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 ../webapp-kit/AGENTS.md 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

## 地區限定與語系分類（(A) 類硬法規地區限定）

- **地區代碼（ISO 3166-1 alpha-2）**：`US`（公開清單須標記 `data-region="US"`）。
- **分類依據**：綁定美國聯邦 FLSA（29 U.S.C. §§ 203(m), 207; 29 CFR §§ 531.60, 778.209）與各州加班／餐休罰金／小費抵免法規（CA、NY、CO、NV、AK）。
- **介面語系（Beta 期專案例外）**：介面與計算說明僅提供目標地區美式英文（`en`／en-US 拼字與術語），免硬翻 18 語 UI；但公開清單用 `tools/directory-names.json` 仍須完整填齊 18 語系簡短名稱並註明適用美國，供 `webApps` 批次收錄。轉正前再評估是否補齊全 18 語系 UI。
- **版本狀態**：目前為 **`v001 · Beta`** 試作版（`version.js` 維持 `'v001'`，頁首顯示 `v001 · Beta by TaiOne`）。

## 通用協作與開發規則

- 每次施工先依共用開工流程檢查規範更新，再按固定順序查本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`、`docs/RIGHTS.md` 和 Git 工作區；預設嚴格隔離不讀其他專案。保留既有修改。討論定案、出現隱性技術取捨、解坑或換題時依共用庫 `docs/KNOWLEDGE.md` 自動記錄重點並定期壓縮；使用者說「`收尾`」時依共用庫標準收尾 SOP 執行。
- App 交付內容修改後先核對 `origin/main`，第一次預覽前執行 `node tools/prepare-preview.mjs` 編下一版並建置 `offline.html`，再跑 `node --test tools/verify.mjs`、`node tools/state-test.mjs` 及共用庫 `stability-lint.mjs`、`stability-smoke.mjs`（搭配 `concurrency-gate.mjs`），確認離線檔與來源同步。
- 明確同意 Git 與 GH 後才依共用流程存檔並發布。乾淨的 `main` 使用 `node tools/publish.mjs`（或從共用庫以 `node tools/publish-app.mjs us-ot-audit --publish --queue` 同步公開清單），只核對並使用已預覽的版號，不再加一。
