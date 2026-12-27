# us-mileage-log 專案交接

## 目標與使用情境
- **產品名稱**：Zero-GPS IRS Mileage Log（US IRS Standard Mileage Deduction Log，顯示名稱 `IRS Mileage Log`，公開清單英文 `US IRS Mileage Log`）
- **地區分類**：**(A) 硬法規／硬格式地區限定 App**，地區代碼（ISO 3166-1 alpha-2）為 **`US`**，公開清單 `webApps` 標記 `data-region="US"`。
- **使用情境**：美國自雇者、接案者與小企業主以**零 GPS、零訂閱、零上傳**的手動方式記錄商務／醫療／軍職搬遷／公益里程，依行程日期自動套用 IRS 標準里程費率並即時呈現年度可抵稅金額，匯出符合 IRS Publication 463 查帳欄位的 CSV、JSON 備份與列印報表。

## 使用者已確認的偏好、專案例外及原因
- **Beta 標記 (`v001 · Beta`)**：`version.js` 維持嚴格三位數 `const RELEASE = 'v001';`，頁首顯示 `v001 · Beta by TaiOne`，公開清單同步標註 `Beta`。
- **介面語系專案例外（Beta 期）**：僅提供美式英文（`en` / `en-US`）UI 與 IRS 術語，免硬翻 18 語 UI；公開清單 `tools/directory-names.json` 已填齊 18 語簡短名稱並標註美國適用地區。
- **主要裝置與操作**：全裝置適用（行動單手大拇指優先，按鈕 ≥ 44×44px + 桌機流暢操作），預設 Miles 模式支援一鍵 `×2 Round Trip`，Odometer 模式自動帶入上一筆終點里程錶讀數；刪除／清空／匯入皆支援 4.5 秒 Top-Layer `popover="manual"` Toast Undo；「？」頂端置放符合 R053 的 `Share App`（不外洩私人行程）。
- **免責聲明**：主頁摘要下方與「？」說明頁清楚標註 `Local estimate only — not formal tax or legal advice`，並載明所依據 IRS Standard Mileage Rates 2023–2026（含 2026 年中調整：1–6 月 `$0.725/mi`、7–12 月 `$0.760/mi`）。

## 檔案分工、資料保存、版本與快取機制
- `index.html`、`style.css`、`app.js`、`locales.js`：核心介面、IRS 費率引擎、RFC 4180 CSV 防公式注入匯出、列印報表與本機狀態管理。
- 資料保存：純本機 `localStorage` 鍵 `us-mileage-log.data`（含 `schemaVersion: 1`、`try/catch` 安全讀寫與損毀 JSON 自動降級）。
- 離線與更新：`sw.js` 採瀏覽器自動更新／主畫面安裝版手動更新（`? → Check for updates and install`）雙快取隔離；`tools/offline.mjs` 產製可自 `file://` 獨立執行的 `offline.html`；`site.js` 限制僅於 `https://peterkuo.github.io/us-mileage-log/` 統計連線瀏覽次數（GoatCounter）。

## 單檔離線版產生與驗收、授權和素材來源
- `node tools/prepare-preview.mjs` 重建 `offline.html` 並確認 `version.js` 為 `v001`。
- `LICENSE` 採 MIT License，應用程式圖示由 `tools/icons.mjs` 純 Node `zlib` 產生（無外部 CDN 或第三方素材）。

## 本次更新的通用偏好與範本同步狀態
- 已同步 `webapp-kit` 規範（TASTE.md、R042、R053、R098、R099、R100、意見許願箱 `#feedback` 連結、`stability-lint` 與 `stability-smoke`）。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態
- Local 清單：`catalog.local` 已登記 `us-mileage-log`。
- 公開清單 `webApps`：透過 `node tools/publish-app.mjs us-mileage-log --publish --queue` 投遞佇列（標記為 (A) 類 `data-region="US"`、`Beta`）。

## 本機預覽、測試、建置及發布指令
```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
共用庫檢查與投遞（於 `C:\projects\webApp\webapp-kit`）：
```sh
node tools/stability-lint.mjs us-mileage-log --strict
node tools/stability-smoke.mjs us-mileage-log
node tools/publish-app.mjs us-mileage-log --publish --queue
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 儲存庫：`peterkuo/us-mileage-log`（Public）
- 分支與 Pages 來源：`main` / root (`/`)
- 正式網址：`https://peterkuo.github.io/us-mileage-log/`

## 已測項目與結果、實機待測項目
- `node --test tools/verify.mjs`：21/21 PASS（含 IRS 2023–2026 年中費率分段、CSV 公式注入防護、狀態正規化、SW/離線/GoatCounter/18 語目錄名檢查）。
- `node tools/stability-lint.mjs us-mileage-log --strict`：PASS（0 error, 0 warn）。
- `node tools/stability-smoke.mjs us-mileage-log`：PASS（5/5 gates）。
- Headless Edge CDP（`390×844` + `file://offline.html`）：PASS（載入範例、往返加倍、刪除與 Top-Layer Toast Undo、Odometer 自動帶入、重整還原、全控件 `≥44px` 與 `elementFromPoint` 零遮擋、0 console/page error、0 水平溢位）。
- 實機待測：iOS Safari「加入主畫面」多車輛分開保存與列印輸出實機外觀。

## Wave 2 修繕紀錄（`v002`）
- 修復頁首 `.meta-line` Flexbox 缺少 `gap` 導致 `Betaby TaiOne` 黏字（補 `gap: 0.25em` 並移除前導空白，R155）；「？」頁腳補靜態 `#moreApps` 回主頁連結（R110，同步更新 `locales.js`、`tools/verify.mjs`、`tools/history.mjs` 白名單）；單欄 Grid（`body`/`main`/`.entry-card`/`.form-row`/`.field`/`.logbook-card`）補 `grid-template-columns: minmax(0, 1fr)`（R157）。確認既有 `[hidden] !important`（R105）與 `#toast:not(:popover-open):not(.show)`（R154）皆已合規。

## 已知限制與下一步
- 目前為 `v001 · Beta`（僅 `en-US` UI）；轉正前依 `PERSONA-QA.md` 完成 5 角色黑盒驗貨並評估是否擴充 18 語 UI。
- 本機 `gh` OAuth Token 僅含 `repo` scope、未授權 `workflow` scope，故本輪已自提交歷史移除 `.github/workflows/verify.yml`（改由本機完整執行 `verify.mjs`、`stability-lint` 與 `stability-smoke` 取代）；若未來需啟用 GitHub Actions，可執行 `gh auth refresh -s workflow` 後自 `webapp-kit/template/.github/workflows/verify.yml` 補回。
