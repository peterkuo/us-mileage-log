# us-mileage-log 專案規則

此為獨立的 GitHub Pages Web App（**Zero-GPS IRS Mileage Log**，US IRS Standard Mileage Deduction Log）。先讀全域指示指定的共用庫，或相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新。已登記時從共用庫執行 `node tools/audit.mjs changes us-mileage-log`，核對收件匣和適用範圍。再按固定順序查本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`、`docs/RIGHTS.md` 和 Git 工作區；預設嚴格隔離不讀其他專案。保留既有修改。討論定案、出現隱性技術取捨、解坑或換題時依共用庫 `docs/KNOWLEDGE.md` 自動記錄重點並定期壓縮；使用者說「`收尾`」時依共用庫標準收尾 SOP 一次完成交接、知識更新、未提交盤點、釋鎖與共通規範建議。

## 本專案分類、地區限定與專案例外

- **硬地區限定分類**：**(A) 硬法規／硬格式地區限定 App**，地區代碼（ISO 3166-1 alpha-2）為 **`US`**（公開清單 `webApps` 標記 `data-region="US"`）。
- **介面語系專案例外（Beta 期）**：介面僅提供美式英文（`en` / `en-US` 拼字與 IRS 稅務術語：odometer, miles, Business, Medical, Moving, Charity, deduction），不於 Beta 期硬翻 18 語介面；公開清單用的 `tools/directory-names.json` 仍維持完整 18 語系簡短顯示名稱並標註美國適用地區。未來若拍板轉正且有需求再評估是否補齊 18 語 UI。
- **Beta 標記**：首版為 `v001 · Beta`（`version.js` 維持嚴格三位數格式 `const RELEASE = 'v001';`，頁首顯示 `v001 · Beta by TaiOne`，公開清單同步標註 `Beta`）。
- **零 GPS 與零上傳隱私底線**：嚴禁請求 `geolocation`、GPS 背景追蹤、帳號登入或雲端上傳；所有行程與車輛設定僅存於瀏覽器 `localStorage`（附 `schemaVersion` 與 `try/catch` 防護），匯出為本機 RFC 4180 CSV、JSON 備份與列印報表。
- **法規與稅務免責**：於主畫面試算摘要下方與「？」說明頁清楚標註「Local estimate only — not formal tax, accounting, or legal advice」及所依據 IRS Standard Mileage Rates 年度常數來源（含 2026 年中調整：H1 `$0.725/mi`、H2 `$0.760/mi`）。

## 開發與驗收指令

- 預覽建置：`node tools/prepare-preview.mjs`
- 本機測試：`node --test tools/verify.mjs`
- 靜態與無頭瀏覽器驗收（共用庫）：`node ../webapp-kit/tools/stability-lint.mjs us-mileage-log`、`node ../webapp-kit/tools/stability-smoke.mjs us-mileage-log`
- 發布投遞：`node ../webapp-kit/tools/publish-app.mjs us-mileage-log --publish --queue`
