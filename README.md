# 消防裝備器材管制儀表板

這是一個以 `Vite + Vanilla JavaScript` 製作的消防裝備器材管制儀表板，重點放在容易部署、容易維護、資料來源可替換。首頁整合裝備主檔、送修案件、停用狀態與戰備風險，並提供全站共用篩選器，讓 KPI、圖表、明細表同步更新。

## 功能概覽

- KPI 卡片：總裝備數、正常可用裝備數、停用裝備數、未結送修案件數、逾期未結案件數、影響戰備案件數、待驗收案件數、平均送修天數
- 每日督辦摘要：最高風險單位、最長逾期案件、未到位替代裝備、近期檢查提醒
- 日常管理面板：大隊／分隊視角切換、單位戰備燈號、替代裝備到位率、今日督辦清單、近期應檢裝備
- 圖表區：案件狀態分布、器材類別分布、各分隊停用件數、各分隊未結案件數、各維修廠商平均送修天數、每月報修件數趨勢、每月結案件數趨勢
- 明細表：逾期未結案件、影響戰備案件、待驗收案件、重複送修裝備、最新報修案件
- 全站篩選器：日期區間、所屬單位、器材類別、故障等級、案件狀態、維修廠商、是否影響戰備、是否停用
- 資料來源：優先讀取 Google Sheet，失敗時自動回退到本地 mock data

## 建議檔案結構

```text
.
├─ index.html
├─ package.json
├─ README.md
└─ src
   ├─ main.js
   ├─ styles
   │  └─ main.css
   ├─ config
   │  └─ appConfig.js
   ├─ data
   │  ├─ dataService.js
   │  ├─ mock
   │  │  ├─ equipmentMaster.json
   │  │  └─ repairControl.json
   │  └─ providers
   │     ├─ googleSheetsProvider.js
   │     └─ mockProvider.js
   ├─ components
   │  ├─ dashboard.js
   │  └─ tables.js
   └─ utils
      ├─ charts.js
      ├─ filters.js
      ├─ formatters.js
      ├─ metrics.js
      └─ normalizers.js
```

## 儀表板資訊架構

1. `資料來源層`
   Google Sheet 公開 CSV 與 mock JSON 兩種 provider。
2. `正規化層`
   統一日期、是/否、數值欄位，並補出衍生欄位如 `isClosed`、`isOverdue`、`needsAcceptance`。
3. `篩選層`
   集中處理全站篩選條件，避免各元件各自寫判斷。
4. `統計層`
   KPI、圖表、表格資料都由同一組計算函式產出。
5. `呈現層`
   UI 分為戰備總覽、圖表分析、風險清單三大區塊。

## 這一版更貼近日常使用的調整

- 日期篩選改為只影響 `Repair_Control` 的報修日期，不再把裝備快照跟著依購置日期過濾
- 新增快速日期按鈕：全部期間、近 7 日、近 30 日、本月
- 新增「大隊視角 / 分隊視角」切換
  大隊視角會回到全單位總覽；分隊視角若尚未指定單位，會自動聚焦目前風險最高的分隊
- KPI 下方新增「每日督辦摘要」，先回答今天最需要催辦的單位與案件
- 新增「單位戰備燈號」，把未結、逾期、影響戰備、停用裝備綜合成單位風險排序
- 新增「替代裝備到位率」面板，清楚顯示影響戰備案件中，替代裝備已到位／未到位的覆蓋率
- 新增「近期應檢裝備」，更符合器材承辦人每日巡檢與排程情境
- 戰備狀態分級規則已集中到 `readinessRiskRules`，可直接調整權重、燈號門檻、近期應檢天數與督辦件數
- 器材類別重要度已可設定倍率，像 SCBA、偵測器、無線電可比一般器材更快拉高風險分數

## 戰備狀態分級規則可設定化

目前所有戰備分級與燈號都集中定義在 [src/config/appConfig.js](/C:/Users/joeya/Documents/裝備器材控管/src/config/appConfig.js) 的 `readinessRiskRules`。

### 可調整項目

- `scoringFactors`
  決定單位戰備燈號的分數權重，例如影響戰備案件、逾期案件、替代裝備未到位、停用裝備、未結送修案件各自加幾分。
- `scoreThresholds`
  決定單位風險分數何時進入高風險、持續追蹤、穩定。
- `alternateCoverageThresholds`
  決定替代裝備到位率的紅黃綠燈門檻。
- `categoryMultipliers`
  決定不同器材類別的戰備重要度倍率。系統會用「基礎風險分數 × 類別倍率」計算單位加權分數。
- `defaultCategoryMultiplier`
  未列入特殊管制的其他器材，預設套用的倍率。
- `inspectionWindowDays`
  決定多久內算「近期應檢裝備」。
- `actionQueueLimits`
  決定首頁今日督辦清單要抓幾件逾期、替代未到位、可結案候選與近期應檢。

### 修改後會同步影響哪些畫面

- 單位戰備燈號
- 每日督辦摘要
- 替代裝備到位率燈號
- 今日督辦清單
- 分隊視角自動聚焦後的風險排序
- 畫面上的「戰備判定規則」說明區

### 類別權重的實際效果

例如同樣都是 1 件逾期未結案件：

- `SCBA` 會比一般器材得到更高的加權分數
- `偵測器` 與 `無線電` 也會比一般器材更早把單位推向高風險
- 若一個分隊同時有多件高關鍵類別的停用或影響戰備案件，戰備燈號會比單看件數更快升高

## 哪些欄位是儀表板計算依據

### Equipment_Master

- `裝備編號`
- `器材名稱`
- `類別`
- `所屬單位`
- `配置位置`
- `責任人`
- `購置日期`
- `目前狀態`
- `戰備狀態`
- `最近檢查日`
- `下次檢查日`
- `使用年數`

### Repair_Control

- `案件編號`
- `報修日期`
- `裝備編號`
- `器材名稱`
- `類別`
- `所屬單位`
- `配置位置`
- `責任人`
- `故障等級`
- `是否停用`
- `是否影響戰備`
- `替代裝備編號`
- `替代裝備是否到位`
- `案件狀態`
- `維修廠商`
- `預估完成日`
- `實際完成日`
- `逾期天數`
- `送修天數`
- `維修費用`
- `驗收結果`
- `復役日期`
- `是否結案`
- `故障現象`
- `維修內容`
- `警示`

## 內建資料處理邏輯

- 依 `是否結案 = 是/否` 判斷未結案件
- 依 `逾期天數 > 0` 且 `是否結案 = 否` 判斷逾期案件
- 依 `是否影響戰備 = 是` 判斷戰備風險
- 依 `是否停用 = 是` 或裝備主檔狀態顯示停用/送修/檢修 判斷停用裝備
- 依 `裝備編號` 統計重複送修次數
- 若 `案件狀態 = 驗收完成` 且 `驗收結果 = 通過` 且仍未結案，標示為可結案候選
- 若 `警示` 有值，表格中顯示警示標記

## 如何本機開啟

### 1. 安裝套件

```bash
npm install
```

### 2. 啟動開發伺服器

```bash
npm run dev
```

### 3. 建立正式版

```bash
npm run build
```

### 4. 預覽正式版

```bash
npm run preview
```

## 如何更換資料來源

### 方式一：繼續使用 Google Sheet

編輯 [src/config/appConfig.js](/C:/Users/joeya/Documents/裝備器材控管/src/config/appConfig.js)：

- `spreadsheetId`：換成你的 Google Sheet ID
- `sheetNames.equipment`：對應裝備主檔工作表名稱
- `sheetNames.repairs`：對應送修案件工作表名稱

目前採用的讀取方式是：

```text
https://docs.google.com/spreadsheets/d/{spreadsheetId}/gviz/tq?tqx=out:csv&sheet={工作表名稱}
```

注意：

- Google Sheet 需要能被公開讀取，前端才抓得到 CSV
- 若工作表名稱改掉，記得同步更新 `sheetNames`

### 方式二：改用本地 mock / JSON

修改 [src/config/appConfig.js](/C:/Users/joeya/Documents/裝備器材控管/src/config/appConfig.js) 的 `providerStrategy`：

```js
providerStrategy: ["mock"];
```

再更新以下檔案：

- [src/data/mock/equipmentMaster.json](/C:/Users/joeya/Documents/裝備器材控管/src/data/mock/equipmentMaster.json)
- [src/data/mock/repairControl.json](/C:/Users/joeya/Documents/裝備器材控管/src/data/mock/repairControl.json)

### 方式三：新增其他資料來源

1. 在 `src/data/providers/` 新增新的 provider，例如 `apiProvider.js`
2. 回傳格式需符合：

```js
{
  equipmentRows: [...],
  repairRows: [...]
}
```

3. 在 [src/data/dataService.js](/C:/Users/joeya/Documents/裝備器材控管/src/data/dataService.js) 註冊 provider

## 如何部署到 Vercel

### 方式一：GitHub 連動部署

1. 將專案推到 GitHub
2. 到 Vercel 新增專案並匯入此 repo
3. Framework Preset 選 `Vite`
4. Build Command 使用 `npm run build`
5. Output Directory 使用 `dist`
6. 部署完成

### 方式二：Vercel CLI

```bash
npm install -g vercel
vercel
```

首次部署時：

- Framework 選 `Vite`
- Build Command 填 `npm run build`
- Output Directory 填 `dist`

### GitHub push 自動部署流程

本專案已正式接上 GitHub 與 Vercel，自動部署已驗證可用。

目前連動資訊：

- GitHub Repo：`fire1192335-droid/fire-equipment-dashboard`
- Vercel Project：`fire-equipment-dashboard-deploy`
- 正式網址：[https://fire-equipment-dashboard-deploy.vercel.app](https://fire-equipment-dashboard-deploy.vercel.app)

日後更新流程：

```bash
git add .
git commit -m "你的變更說明"
git push origin main
```

說明：

- 推送到 `main` 後，Vercel 會自動觸發新的正式部署
- 若推送其他分支，Vercel 會建立對應的 preview deployment
- 可到 Vercel 專案後台查看每次部署的建置紀錄與錯誤訊息
- 本地 `.vercel/` 為 Vercel 連結設定，已加入 `.gitignore`，不需要提交到 GitHub

## 備註

- 本專案介面為繁體中文
- 手機版可閱讀，但版面以桌機監控情境優先
- 若 Google Sheet 無法讀取，畫面會自動回退到 mock data
