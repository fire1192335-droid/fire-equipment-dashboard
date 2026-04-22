import { filterDefaults } from "../config/appConfig.js";
import { adapterAssumptions, homepageKpiMapping, sheetDictionary } from "../config/dataDictionary.js";
import { formatDate, formatDuration, formatNumber, formatPercent } from "../utils/formatters.js";

const buildSelectOptions = (options, selectedValue) =>
  [`<option value="全部"${selectedValue === "全部" ? " selected" : ""}>全部</option>`]
    .concat(
      options.map(
        (option) =>
          `<option value="${option}"${selectedValue === option ? " selected" : ""}>${option}</option>`,
      ),
    )
    .join("");

const statusPill = (label, tone) =>
  `<span class="table-pill table-pill-${tone}">${label}</span>`;

export const createDashboardShell = (rootElement) => {
  rootElement.innerHTML = `
    <div class="dashboard-shell">
      <header class="hero">
        <div>
          <p class="eyebrow">消防單位裝備管制</p>
          <h1>消防裝備器材管制儀表板</h1>
          <p class="hero-copy">
            以戰備風險、送修進度與裝備管制為核心，讓值勤幹部與器材承辦人第一眼就看見今天必須處理的案件。
          </p>
        </div>
        <div class="hero-status">
          <div class="hero-status-card">
            <span>資料來源</span>
            <strong id="source-badge">載入中</strong>
          </div>
          <div class="hero-status-card">
            <span>最近同步</span>
            <strong id="sync-badge">載入中</strong>
          </div>
        </div>
      </header>

      <section class="panel page-nav-panel">
        <div class="page-nav">
          <button class="page-nav-button is-active" data-page="overview" type="button">首頁總覽</button>
          <button class="page-nav-button" data-page="equipment" type="button">器材管理</button>
          <button class="page-nav-button" data-page="consumables" type="button">救護耗材</button>
          <button class="page-nav-button" data-page="vehicles" type="button">車輛戰力</button>
        </div>
        <p class="page-nav-copy">首頁總覽看戰備風險，器材頁看妥善率與保養，耗材頁看低庫存與效期，車輛頁看可用率與保養排程。</p>
      </section>

      <section class="panel filter-panel">
        <div class="section-heading">
          <div>
            <p class="section-kicker">全站共用篩選器</p>
            <h2>篩選條件</h2>
          </div>
          <button id="reset-filters" class="ghost-button" type="button">重設條件</button>
        </div>
        <div class="quick-filter-row">
          <span>視角切換：</span>
          <div class="quick-filter-buttons">
            <button class="quick-filter-button" data-view-mode="battalion" type="button">大隊視角</button>
            <button class="quick-filter-button" data-view-mode="squad" type="button">分隊視角</button>
          </div>
        </div>
        <div class="quick-filter-row">
          <span>快速日期：</span>
          <div class="quick-filter-buttons">
            <button class="quick-filter-button" data-preset="all" type="button">全部期間</button>
            <button class="quick-filter-button" data-preset="7d" type="button">近 7 日</button>
            <button class="quick-filter-button" data-preset="30d" type="button">近 30 日</button>
            <button class="quick-filter-button" data-preset="month" type="button">本月</button>
          </div>
        </div>
        <form class="filters-grid" id="filters-form">
          <label>
            <span>開始日期</span>
            <input id="filter-startDate" name="startDate" type="date" />
          </label>
          <label>
            <span>結束日期</span>
            <input id="filter-endDate" name="endDate" type="date" />
          </label>
          <label>
            <span>所屬單位</span>
            <select id="filter-unit" name="unit"></select>
          </label>
          <label>
            <span>器材類別</span>
            <select id="filter-category" name="category"></select>
          </label>
          <label>
            <span>故障等級</span>
            <select id="filter-faultLevel" name="faultLevel"></select>
          </label>
          <label>
            <span>案件狀態</span>
            <select id="filter-caseStatus" name="caseStatus"></select>
          </label>
          <label>
            <span>維修廠商</span>
            <select id="filter-vendor" name="vendor"></select>
          </label>
          <label>
            <span>是否影響戰備</span>
            <select id="filter-readinessImpact" name="readinessImpact">
              <option value="全部">全部</option>
              <option value="是">是</option>
              <option value="否">否</option>
            </select>
          </label>
          <label>
            <span>是否停用</span>
            <select id="filter-disabled" name="disabled">
              <option value="全部">全部</option>
              <option value="是">是</option>
              <option value="否">否</option>
            </select>
          </label>
        </form>
        <p class="filter-footnote" id="filter-footnote">
          日期條件只套用於送修案件的報修日期；裝備總覽維持當前快照，不會因購置年份被過濾掉。
        </p>
      </section>

      <div id="page-overview" class="page-view is-active">
        <section class="kpi-grid" id="kpi-grid"></section>

        <section class="section-block">
          <div class="section-heading">
            <div>
              <p class="section-kicker">每日督辦摘要</p>
              <h2 id="ops-title">今日優先處置</h2>
              <p class="section-note" id="ops-subtitle"></p>
            </div>
          </div>
          <div class="ops-summary-grid" id="ops-summary-grid"></div>
          <div class="ops-grid">
            <article class="panel ops-panel">
              <header>
                <h3 id="unit-board-title">單位戰備燈號</h3>
                <p id="unit-board-copy">綜合未結、逾期、影響戰備與停用裝備，快速辨識需優先督導的單位。</p>
              </header>
              <div id="unit-board"></div>
            </article>
            <article class="panel ops-panel">
              <header>
                <h3 id="alternate-coverage-title">替代裝備到位率</h3>
                <p id="alternate-coverage-copy">掌握影響戰備案件中，替代裝備是否已經補位到現場。</p>
              </header>
              <div id="alternate-coverage"></div>
            </article>
            <article class="panel ops-panel">
              <header>
                <h3>今日督辦清單</h3>
                <p id="action-queue-copy">依風險優先序整理今天最值得追蹤的案件與裝備。</p>
              </header>
              <div id="action-queue"></div>
            </article>
            <article class="panel ops-panel">
              <header>
                <h3>近期應檢裝備</h3>
                <p>提醒即將到期或已逾期檢查的裝備，避免檢查週期失控。</p>
              </header>
              <div id="inspection-queue"></div>
            </article>
          </div>
          <article class="panel rules-panel">
            <header>
              <h3>戰備判定規則</h3>
              <p>這一區會顯示目前採用的評分權重、分級門檻與替代裝備到位率燈號。</p>
            </header>
            <div id="risk-rules"></div>
          </article>
          <article class="panel rules-panel">
            <header>
              <h3>首頁 KPI 與欄位對照</h3>
              <p>用來說明首頁總覽的欄位來源、主鍵與前端補值規則，方便後續交接與擴充其他模組。</p>
            </header>
            <div id="kpi-mapping"></div>
          </article>
        </section>

        <section class="section-block">
          <div class="section-heading">
            <div>
              <p class="section-kicker">風險分布</p>
              <h2 id="chart-title">案件與裝備視圖</h2>
              <p class="section-note" id="chart-subtitle"></p>
            </div>
          </div>
          <div class="chart-grid chart-grid-large">
            <article class="panel chart-panel">
              <header>
                <h3>案件狀態分布</h3>
                <p>掌握目前送修流程卡在哪個階段。</p>
              </header>
              <canvas id="case-status-chart"></canvas>
            </article>
            <article class="panel chart-panel">
              <header>
                <h3>器材類別數量分布</h3>
                <p>檢視裝備主檔中各器材類別占比。</p>
              </header>
              <canvas id="category-chart"></canvas>
            </article>
            <article class="panel chart-panel">
              <header>
                <h3>各分隊停用件數</h3>
                <p>從單位角度查看停用裝備壓力。</p>
              </header>
              <canvas id="disabled-unit-chart"></canvas>
            </article>
            <article class="panel chart-panel">
              <header>
                <h3>各分隊未結案件數</h3>
                <p>盤點各單位仍須追蹤的送修案件量。</p>
              </header>
              <canvas id="open-unit-chart"></canvas>
            </article>
            <article class="panel chart-panel">
              <header>
                <h3>各維修廠商平均送修天數</h3>
                <p>比較不同維修路徑的實際處理效率。</p>
              </header>
              <canvas id="vendor-chart"></canvas>
            </article>
            <article class="panel chart-panel">
              <header>
                <h3>每月報修件數趨勢</h3>
                <p>觀察案件進件量是否有上升。</p>
              </header>
              <canvas id="monthly-reported-chart"></canvas>
            </article>
            <article class="panel chart-panel">
              <header>
                <h3>每月結案件數趨勢</h3>
                <p>確認收斂速度是否跟上進件量。</p>
              </header>
              <canvas id="monthly-closed-chart"></canvas>
            </article>
          </div>
        </section>

        <section class="section-block">
          <div class="section-heading">
            <div>
              <p class="section-kicker">案件明細</p>
              <h2>風險與追蹤清單</h2>
            </div>
          </div>
          <div class="table-stack">
            <article class="panel table-panel">
              <header>
                <h3>逾期未結案件清單</h3>
                <p>依逾期天數由高到低排序。</p>
              </header>
              <div id="table-overdue"></div>
            </article>
            <article class="panel table-panel">
              <header>
                <h3>影響戰備案件清單</h3>
                <p>優先掌握缺替代裝備與戰備降階項目。</p>
              </header>
              <div id="table-readiness"></div>
            </article>
            <article class="panel table-panel">
              <header>
                <h3>待驗收案件清單</h3>
                <p>驗收完成且通過者可視為結案候選。</p>
              </header>
              <div id="table-acceptance"></div>
            </article>
            <article class="panel table-panel">
              <header>
                <h3>重複送修次數高的裝備</h3>
                <p>用裝備編號追蹤高頻複修項目。</p>
              </header>
              <div id="table-repeat-repairs"></div>
            </article>
            <article class="panel table-panel">
              <header>
                <h3>最新報修案件清單</h3>
                <p>顯示近期新增與仍在追蹤中的案件。</p>
              </header>
              <div id="table-latest"></div>
            </article>
          </div>
        </section>
      </div>

      <div id="page-equipment" class="page-view">
        <section class="section-block">
          <div class="section-heading">
            <div>
              <p class="section-kicker">器材主檔與妥善度</p>
              <h2>器材管理頁</h2>
              <p class="section-note">聚焦裝備主檔、配置位置、檢查週期、保固到期與高頻送修熱點。</p>
            </div>
          </div>
          <div class="kpi-grid" id="equipment-kpi-grid"></div>
          <div class="ops-summary-grid" id="equipment-summary-grid"></div>
        </section>

        <section class="section-block">
          <div class="section-heading">
            <div>
              <p class="section-kicker">器材分布</p>
              <h2>主檔、戰備與保養視圖</h2>
            </div>
          </div>
          <div class="chart-grid">
            <article class="panel chart-panel">
              <header>
                <h3>目前狀態分布</h3>
                <p>快速盤點正常、停用、檢修中的器材量體。</p>
              </header>
              <canvas id="equipment-current-status-chart"></canvas>
            </article>
            <article class="panel chart-panel">
              <header>
                <h3>戰備狀態分布</h3>
                <p>查看正常、降階、缺裝等戰備狀態分布。</p>
              </header>
              <canvas id="equipment-readiness-status-chart"></canvas>
            </article>
            <article class="panel chart-panel">
              <header>
                <h3>器材類別分布</h3>
                <p>盤點主檔中各器材類別數量。</p>
              </header>
              <canvas id="equipment-category-chart"></canvas>
            </article>
            <article class="panel chart-panel">
              <header>
                <h3>各單位器材數</h3>
                <p>查看各分隊與專責單位的裝備配置量。</p>
              </header>
              <canvas id="equipment-unit-chart"></canvas>
            </article>
            <article class="panel chart-panel">
              <header>
                <h3>檢查排程狀態</h3>
                <p>掌握正常、30 日內到期、逾檢與未排檢件數。</p>
              </header>
              <canvas id="equipment-inspection-status-chart"></canvas>
            </article>
          </div>
        </section>

        <section class="section-block">
          <div class="section-heading">
            <div>
              <p class="section-kicker">器材明細</p>
              <h2>主檔與警示清單</h2>
            </div>
          </div>
          <div class="table-stack">
            <article class="panel table-panel">
              <header>
                <h3>器材主檔總覽</h3>
                <p>用於核對配置位置、目前狀態與未結維修。</p>
              </header>
              <div id="equipment-table-registry"></div>
            </article>
            <article class="panel table-panel">
              <header>
                <h3>停用與檢修裝備</h3>
                <p>優先掌握停用、降階與仍有未結送修的器材。</p>
              </header>
              <div id="equipment-table-disabled"></div>
            </article>
            <article class="panel table-panel">
              <header>
                <h3>應檢與逾檢清單</h3>
                <p>依下次檢查日排序，讓器材保養排程更好追。</p>
              </header>
              <div id="equipment-table-inspection"></div>
            </article>
            <article class="panel table-panel">
              <header>
                <h3>保固到期提醒</h3>
                <p>協助辨識已過保與 90 日內到期的裝備。</p>
              </header>
              <div id="equipment-table-warranty"></div>
            </article>
            <article class="panel table-panel">
              <header>
                <h3>高頻送修熱點</h3>
                <p>用裝備編號追蹤高頻複修與未結維修壓力。</p>
              </header>
              <div id="equipment-table-hotspots"></div>
            </article>
            <article class="panel table-panel">
              <header>
                <h3>各單位器材壓力</h3>
                <p>綜合停用、逾檢、未結維修與戰備風險的單位管制清單。</p>
              </header>
              <div id="equipment-table-unit-burden"></div>
            </article>
          </div>
        </section>
      </div>

      <div id="page-consumables" class="page-view">
        <section class="section-block">
          <div class="section-heading">
            <div>
              <p class="section-kicker">救護耗材與補貨</p>
              <h2>救護耗材管理頁</h2>
              <p class="section-note">聚焦低庫存、即將到期、已過期與補貨建議，先把救護耗材風險拉出來。</p>
            </div>
          </div>
          <div class="kpi-grid" id="consumable-kpi-grid"></div>
          <div class="ops-summary-grid" id="consumable-summary-grid"></div>
        </section>

        <section class="section-block">
          <div class="section-heading">
            <div>
              <p class="section-kicker">耗材分布</p>
              <h2>庫存、效期與單位視圖</h2>
            </div>
          </div>
          <div class="chart-grid">
            <article class="panel chart-panel">
              <header>
                <h3>耗材類別分布</h3>
                <p>查看目前主檔中各類耗材品項數。</p>
              </header>
              <canvas id="consumable-category-chart"></canvas>
            </article>
            <article class="panel chart-panel">
              <header>
                <h3>各單位耗材品項數</h3>
                <p>對照各分隊與專責單位的救護耗材量體。</p>
              </header>
              <canvas id="consumable-unit-chart"></canvas>
            </article>
            <article class="panel chart-panel">
              <header>
                <h3>效期狀態分布</h3>
                <p>掌握已過期、30 日內到期與正常批次比例。</p>
              </header>
              <canvas id="consumable-expiry-status-chart"></canvas>
            </article>
            <article class="panel chart-panel">
              <header>
                <h3>庫存狀態分布</h3>
                <p>快速辨識低庫存與庫存正常的品項比例。</p>
              </header>
              <canvas id="consumable-stock-status-chart"></canvas>
            </article>
          </div>
        </section>

        <section class="section-block">
          <div class="section-heading">
            <div>
              <p class="section-kicker">耗材明細</p>
              <h2>庫存、效期與補貨清單</h2>
            </div>
          </div>
          <div class="table-stack">
            <article class="panel table-panel">
              <header>
                <h3>耗材主檔總覽</h3>
                <p>查看品項、單位、可用數量與安全庫存。</p>
              </header>
              <div id="consumable-table-registry"></div>
            </article>
            <article class="panel table-panel">
              <header>
                <h3>低庫存清單</h3>
                <p>用安全庫存門檻抓出需要補貨的品項。</p>
              </header>
              <div id="consumable-table-low-stock"></div>
            </article>
            <article class="panel table-panel">
              <header>
                <h3>即將到期與過期批次</h3>
                <p>效期敏感耗材請優先處理與汰換。</p>
              </header>
              <div id="consumable-table-expiry"></div>
            </article>
            <article class="panel table-panel">
              <header>
                <h3>補貨建議</h3>
                <p>依低庫存與效期風險推導建議補貨量。</p>
              </header>
              <div id="consumable-table-restock"></div>
            </article>
            <article class="panel table-panel">
              <header>
                <h3>補貨申請追蹤</h3>
                <p>查看待採購、已下單與預計到貨進度。</p>
              </header>
              <div id="consumable-table-pending"></div>
            </article>
          </div>
        </section>
      </div>

      <div id="page-vehicles" class="page-view">
        <section class="section-block">
          <div class="section-heading">
            <div>
              <p class="section-kicker">車輛戰力與保養</p>
              <h2>車輛戰力頁</h2>
              <p class="section-note">聚焦可用率、待修清單、保養到期與驗車提醒，讓車輛戰力一眼可判讀。</p>
            </div>
          </div>
          <div class="kpi-grid" id="vehicle-kpi-grid"></div>
          <div class="ops-summary-grid" id="vehicle-summary-grid"></div>
        </section>

        <section class="section-block">
          <div class="section-heading">
            <div>
              <p class="section-kicker">車輛分布</p>
              <h2>狀態、車種與保養視圖</h2>
            </div>
          </div>
          <div class="chart-grid">
            <article class="panel chart-panel">
              <header>
                <h3>車輛狀態分布</h3>
                <p>查看待命、保養中、故障停用等狀態比例。</p>
              </header>
              <canvas id="vehicle-status-chart"></canvas>
            </article>
            <article class="panel chart-panel">
              <header>
                <h3>車種分布</h3>
                <p>盤點救護車、水箱車、雲梯車等車種量體。</p>
              </header>
              <canvas id="vehicle-type-chart"></canvas>
            </article>
            <article class="panel chart-panel">
              <header>
                <h3>各單位車輛數</h3>
                <p>查看各分隊與專責單位車輛配置。</p>
              </header>
              <canvas id="vehicle-unit-chart"></canvas>
            </article>
            <article class="panel chart-panel">
              <header>
                <h3>保養排程狀態</h3>
                <p>掌握保養逾期、30 日內到期與排程正常比例。</p>
              </header>
              <canvas id="vehicle-maintenance-chart"></canvas>
            </article>
          </div>
        </section>

        <section class="section-block">
          <div class="section-heading">
            <div>
              <p class="section-kicker">車輛明細</p>
              <h2>主檔、待修與到期提醒</h2>
            </div>
          </div>
          <div class="table-stack">
            <article class="panel table-panel">
              <header>
                <h3>車輛主檔總覽</h3>
                <p>查看可用狀態、車種、里程與目前狀態。</p>
              </header>
              <div id="vehicle-table-registry"></div>
            </article>
            <article class="panel table-panel">
              <header>
                <h3>不可用車輛清單</h3>
                <p>優先掌握待修、保養中與故障停用車輛。</p>
              </header>
              <div id="vehicle-table-unavailable"></div>
            </article>
            <article class="panel table-panel">
              <header>
                <h3>保養與驗車提醒</h3>
                <p>依下次保養與驗車日期追蹤近期提醒。</p>
              </header>
              <div id="vehicle-table-maintenance"></div>
            </article>
            <article class="panel table-panel">
              <header>
                <h3>待修清單</h3>
                <p>掌握車輛故障等級、預估完成日與逾期狀況。</p>
              </header>
              <div id="vehicle-table-repairs"></div>
            </article>
          </div>
        </section>
      </div>
    </div>
  `;

  return {
    sourceBadge: rootElement.querySelector("#source-badge"),
    syncBadge: rootElement.querySelector("#sync-badge"),
    resetButton: rootElement.querySelector("#reset-filters"),
    filtersForm: rootElement.querySelector("#filters-form"),
    filterFootnote: rootElement.querySelector("#filter-footnote"),
    pageButtons: [...rootElement.querySelectorAll("[data-page]")],
    pageViews: {
      overview: rootElement.querySelector("#page-overview"),
      equipment: rootElement.querySelector("#page-equipment"),
      consumables: rootElement.querySelector("#page-consumables"),
      vehicles: rootElement.querySelector("#page-vehicles"),
    },
    kpiGrid: rootElement.querySelector("#kpi-grid"),
    opsTitle: rootElement.querySelector("#ops-title"),
    opsSubtitle: rootElement.querySelector("#ops-subtitle"),
    chartTitle: rootElement.querySelector("#chart-title"),
    chartSubtitle: rootElement.querySelector("#chart-subtitle"),
    unitBoardTitle: rootElement.querySelector("#unit-board-title"),
    unitBoardCopy: rootElement.querySelector("#unit-board-copy"),
    alternateCoverageTitle: rootElement.querySelector("#alternate-coverage-title"),
    alternateCoverageCopy: rootElement.querySelector("#alternate-coverage-copy"),
    actionQueueCopy: rootElement.querySelector("#action-queue-copy"),
    opsSummaryGrid: rootElement.querySelector("#ops-summary-grid"),
    unitBoard: rootElement.querySelector("#unit-board"),
    alternateCoverage: rootElement.querySelector("#alternate-coverage"),
    actionQueue: rootElement.querySelector("#action-queue"),
    inspectionQueue: rootElement.querySelector("#inspection-queue"),
    riskRules: rootElement.querySelector("#risk-rules"),
    kpiMapping: rootElement.querySelector("#kpi-mapping"),
    quickPresetButtons: [...rootElement.querySelectorAll("[data-preset]")],
    viewModeButtons: [...rootElement.querySelectorAll("[data-view-mode]")],
    filters: {
      startDate: rootElement.querySelector("#filter-startDate"),
      endDate: rootElement.querySelector("#filter-endDate"),
      unit: rootElement.querySelector("#filter-unit"),
      category: rootElement.querySelector("#filter-category"),
      faultLevel: rootElement.querySelector("#filter-faultLevel"),
      caseStatus: rootElement.querySelector("#filter-caseStatus"),
      vendor: rootElement.querySelector("#filter-vendor"),
      readinessImpact: rootElement.querySelector("#filter-readinessImpact"),
      disabled: rootElement.querySelector("#filter-disabled"),
    },
    charts: {
      caseStatusChart: rootElement.querySelector("#case-status-chart"),
      categoryChart: rootElement.querySelector("#category-chart"),
      disabledUnitChart: rootElement.querySelector("#disabled-unit-chart"),
      openUnitChart: rootElement.querySelector("#open-unit-chart"),
      vendorChart: rootElement.querySelector("#vendor-chart"),
      monthlyReportedChart: rootElement.querySelector("#monthly-reported-chart"),
      monthlyClosedChart: rootElement.querySelector("#monthly-closed-chart"),
    },
    tables: {
      overdue: rootElement.querySelector("#table-overdue"),
      readiness: rootElement.querySelector("#table-readiness"),
      acceptance: rootElement.querySelector("#table-acceptance"),
      repeatRepairs: rootElement.querySelector("#table-repeat-repairs"),
      latest: rootElement.querySelector("#table-latest"),
    },
    equipment: {
      kpiGrid: rootElement.querySelector("#equipment-kpi-grid"),
      summaryGrid: rootElement.querySelector("#equipment-summary-grid"),
      charts: {
        currentStatusChart: rootElement.querySelector("#equipment-current-status-chart"),
        readinessStatusChart: rootElement.querySelector("#equipment-readiness-status-chart"),
        categoryChart: rootElement.querySelector("#equipment-category-chart"),
        unitChart: rootElement.querySelector("#equipment-unit-chart"),
        inspectionStatusChart: rootElement.querySelector("#equipment-inspection-status-chart"),
      },
      tables: {
        registry: rootElement.querySelector("#equipment-table-registry"),
        disabled: rootElement.querySelector("#equipment-table-disabled"),
        inspection: rootElement.querySelector("#equipment-table-inspection"),
        warranty: rootElement.querySelector("#equipment-table-warranty"),
        hotspots: rootElement.querySelector("#equipment-table-hotspots"),
        unitBurden: rootElement.querySelector("#equipment-table-unit-burden"),
      },
    },
    consumables: {
      kpiGrid: rootElement.querySelector("#consumable-kpi-grid"),
      summaryGrid: rootElement.querySelector("#consumable-summary-grid"),
      charts: {
        categoryChart: rootElement.querySelector("#consumable-category-chart"),
        unitChart: rootElement.querySelector("#consumable-unit-chart"),
        expiryStatusChart: rootElement.querySelector("#consumable-expiry-status-chart"),
        stockStatusChart: rootElement.querySelector("#consumable-stock-status-chart"),
      },
      tables: {
        registry: rootElement.querySelector("#consumable-table-registry"),
        lowStock: rootElement.querySelector("#consumable-table-low-stock"),
        expiry: rootElement.querySelector("#consumable-table-expiry"),
        restock: rootElement.querySelector("#consumable-table-restock"),
        pending: rootElement.querySelector("#consumable-table-pending"),
      },
    },
    vehicles: {
      kpiGrid: rootElement.querySelector("#vehicle-kpi-grid"),
      summaryGrid: rootElement.querySelector("#vehicle-summary-grid"),
      charts: {
        statusChart: rootElement.querySelector("#vehicle-status-chart"),
        typeChart: rootElement.querySelector("#vehicle-type-chart"),
        unitChart: rootElement.querySelector("#vehicle-unit-chart"),
        maintenanceChart: rootElement.querySelector("#vehicle-maintenance-chart"),
      },
      tables: {
        registry: rootElement.querySelector("#vehicle-table-registry"),
        unavailable: rootElement.querySelector("#vehicle-table-unavailable"),
        maintenance: rootElement.querySelector("#vehicle-table-maintenance"),
        repairs: rootElement.querySelector("#vehicle-table-repairs"),
      },
    },
  };
};

export const renderSourceState = (refs, sourceState) => {
  refs.sourceBadge.textContent = sourceState.provider;
  refs.syncBadge.textContent = formatDate(sourceState.loadedAt);
};

export const renderPageState = (refs, activePage) => {
  refs.pageButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.page === activePage);
  });

  Object.entries(refs.pageViews).forEach(([page, element]) => {
    element.classList.toggle("is-active", page === activePage);
  });
};

export const renderFilterControls = (refs, options, filters, activePreset, viewMode) => {
  refs.filters.startDate.value = filters.startDate;
  refs.filters.endDate.value = filters.endDate;
  refs.filters.unit.innerHTML = buildSelectOptions(options.units, filters.unit);
  refs.filters.category.innerHTML = buildSelectOptions(options.categories, filters.category);
  refs.filters.faultLevel.innerHTML = buildSelectOptions(options.faultLevels, filters.faultLevel);
  refs.filters.caseStatus.innerHTML = buildSelectOptions(options.caseStatuses, filters.caseStatus);
  refs.filters.vendor.innerHTML = buildSelectOptions(options.vendors, filters.vendor);
  refs.filters.readinessImpact.value = filters.readinessImpact;
  refs.filters.disabled.value = filters.disabled;

  refs.quickPresetButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.preset === activePreset);
  });

  refs.viewModeButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.viewMode === viewMode);
  });
};

export const renderKpis = (refs, summary) => {
  const cards = [
    { label: "總裝備數", value: formatNumber(summary.totalEquipment), tone: "info" },
    { label: "正常可用裝備數", value: formatNumber(summary.availableEquipment), tone: "safe" },
    { label: "停用裝備數", value: formatNumber(summary.disabledEquipment), tone: "danger" },
    { label: "未結送修案件數", value: formatNumber(summary.openRepairs), tone: "warning" },
    { label: "逾期未結案件數", value: formatNumber(summary.overdueOpenRepairs), tone: "danger" },
    { label: "影響戰備案件數", value: formatNumber(summary.readinessRiskRepairs), tone: "danger" },
    { label: "待驗收案件數", value: formatNumber(summary.pendingAcceptanceRepairs), tone: "warning" },
    { label: "平均送修天數", value: formatDuration(summary.averageRepairDays), tone: "info" },
  ];

  refs.kpiGrid.innerHTML = cards
    .map(
      (card) => `
        <article class="kpi-card kpi-${card.tone}">
          <span>${card.label}</span>
          <strong>${card.value}</strong>
        </article>
      `,
    )
    .join("");
};

export const renderOperations = (refs, operations, viewMode, selectedUnit) => {
  const activeRiskRules = operations.activeRiskRules;
  const focusUnitLabel =
    selectedUnit && selectedUnit !== "全部"
      ? selectedUnit
      : operations.highestRiskUnit?.unit ?? "全大隊";
  const isSquadView = viewMode === "squad";
  const alternateCoverageRateLabel =
    operations.alternateCoverageRate === null ? "目前無需替代" : formatPercent(operations.alternateCoverageRate);

  refs.opsTitle.textContent = isSquadView ? "分隊當日處置重點" : "今日優先處置";
  refs.opsSubtitle.textContent = isSquadView
    ? `目前以 ${focusUnitLabel} 為主視角，優先查看該分隊的停用、逾期與替代裝備補位狀況。`
    : "以全大隊角度統整各分隊風險，先抓最高風險單位與最急迫案件。";
  refs.chartTitle.textContent = isSquadView ? "分隊案件與裝備視圖" : "案件與裝備視圖";
  refs.chartSubtitle.textContent = isSquadView
    ? `${focusUnitLabel} 的案件與裝備分布已同步套用到所有 KPI、圖表與表格。`
    : "目前顯示全單位的案件與裝備風險分布。";
  refs.unitBoardTitle.textContent = isSquadView ? "分隊戰備摘要" : "單位戰備燈號";
  refs.unitBoardCopy.textContent = isSquadView
    ? "聚焦單一分隊的未結、逾期、影響戰備與停用裝備狀況。"
    : "綜合未結、逾期、影響戰備與停用裝備，快速辨識需優先督導的單位。";
  refs.alternateCoverageTitle.textContent = isSquadView ? `${focusUnitLabel} 替代裝備到位率` : "替代裝備到位率";
  refs.alternateCoverageCopy.textContent = isSquadView
    ? "查看該分隊影響戰備案件中，替代裝備是否已經補位。"
    : "掌握影響戰備案件中，替代裝備是否已經補位到現場。";
  refs.actionQueueCopy.textContent = isSquadView
    ? "依分隊風險優先序整理今天最需要督辦的案件與裝備。"
    : "依風險優先序整理今天最值得追蹤的案件與裝備。";

  const summaryCards = [
    {
      label: isSquadView ? "目前分隊" : "最高風險單位",
      value: focusUnitLabel,
      subtext: operations.highestRiskUnit
        ? `加權分數 ${formatNumber(operations.highestRiskUnit.score, 1)}｜未結 ${operations.highestRiskUnit.openRepairs} 件｜逾期 ${operations.highestRiskUnit.overdueCount} 件`
        : "篩選結果中沒有需督辦單位",
      tone: operations.highestRiskUnit?.level ?? "safe",
    },
    {
      label: "最長逾期案件",
      value: operations.longestOverdueCase?.caseId ?? "目前無逾期案件",
      subtext: operations.longestOverdueCase
        ? `${operations.longestOverdueCase.unit}｜已逾期 ${operations.longestOverdueCase.overdueDays} 天`
        : "目前沒有逾期未結案件",
      tone: operations.longestOverdueCase ? "danger" : "safe",
    },
    {
      label: "替代裝備到位率",
      value: alternateCoverageRateLabel,
      subtext:
        operations.alternateCoverageRate === null
          ? "目前沒有影響戰備且需替代裝備的案件"
          : `需替代 ${operations.alternateCoverageTotal} 件｜已到位 ${operations.alternateReadyCount} 件｜未到位 ${operations.noAlternateCoverageCount} 件`,
      tone: operations.alternateCoverageLevel,
    },
    {
      label: "近期檢查提醒",
      value: `${formatNumber(operations.inspectionDueSoonCount + operations.inspectionOverdueCount)} 件`,
      subtext: `逾期 ${operations.inspectionOverdueCount} 件｜30 日內到期 ${operations.inspectionDueSoonCount} 件`,
      tone: operations.inspectionOverdueCount > 0 ? "danger" : "info",
    },
  ];

  refs.opsSummaryGrid.innerHTML = summaryCards
    .map(
      (card) => `
        <article class="ops-summary-card ops-${card.tone}">
          <span>${card.label}</span>
          <strong>${card.value}</strong>
          <p>${card.subtext}</p>
        </article>
      `,
    )
    .join("");

  refs.unitBoard.innerHTML =
    operations.unitReadinessBoard.length === 0
      ? `<div class="empty-state">目前沒有可顯示的單位戰備資料。</div>`
      : `
          <div class="ops-list">
            ${operations.unitReadinessBoard
              .map(
                (item) => `
                  <article class="ops-list-item">
                    <div class="ops-list-main">
                      <div>
                        <strong>${item.unit}</strong>
                        <p>加權分數 ${formatNumber(item.score, 1)}｜未結 ${item.openRepairs} 件｜逾期 ${item.overdueCount} 件｜停用裝備 ${item.disabledEquipmentCount} 件｜替代到位率 ${
                          item.alternateCoverageRate === null ? "無需求" : formatPercent(item.alternateCoverageRate)
                        }</p>
                      </div>
                      ${statusPill(
                        item.level === "danger" ? "高風險" : item.level === "warning" ? "持續追蹤" : "穩定",
                        item.level,
                      )}
                    </div>
                    <div class="ops-meter">
                      <div class="ops-meter-fill ops-${item.level}" style="width: ${Math.min(100, item.score * 8)}%"></div>
                    </div>
                  </article>
                `,
              )
              .join("")}
          </div>
        `;

  const alternateCoverageRows = operations.unitReadinessBoard.filter(
    (item) => item.alternateCoverageTotal > 0,
  );

  refs.alternateCoverage.innerHTML =
    operations.alternateCoverageRate === null
      ? `<div class="empty-state">目前沒有需要替代裝備補位的影響戰備案件。</div>`
      : `
          <div class="coverage-panel">
            <div class="coverage-kpi">
              <strong>${alternateCoverageRateLabel}</strong>
              <p>影響戰備案件 ${operations.alternateCoverageTotal} 件中，已有 ${operations.alternateReadyCount} 件完成替代補位。</p>
            </div>
            <div class="coverage-track">
              <div class="coverage-fill" style="width: ${operations.alternateCoverageRate}%"></div>
            </div>
            <div class="coverage-meta">
              <span>已到位 ${operations.alternateReadyCount} 件</span>
              <span>未到位 ${operations.noAlternateCoverageCount} 件</span>
            </div>
            ${
              alternateCoverageRows.length > 0
                ? `
                    <div class="coverage-list">
                      ${alternateCoverageRows
                        .map(
                          (item) => `
                            <div class="coverage-row">
                              <strong>${item.unit}</strong>
                              <span>${item.alternateCoverageRate === null ? "無需求" : formatPercent(item.alternateCoverageRate)}</span>
                            </div>
                          `,
                        )
                        .join("")}
                    </div>
                  `
                : ""
            }
          </div>
        `;

  refs.actionQueue.innerHTML =
    operations.actionQueue.length === 0
      ? `<div class="empty-state">目前沒有新增督辦事項。</div>`
      : `
          <div class="ops-list">
            ${operations.actionQueue
              .map(
                (item) => `
                  <article class="ops-list-item">
                    <div class="ops-list-main">
                      <div>
                        <strong>${item.title}</strong>
                        <p>${item.detail}</p>
                      </div>
                      ${statusPill(
                        item.tone === "danger" ? "立即處置" : item.tone === "warning" ? "本日安排" : "排程追蹤",
                        item.tone,
                      )}
                    </div>
                  </article>
                `,
              )
              .join("")}
          </div>
        `;

  refs.inspectionQueue.innerHTML =
    operations.inspectionDueSoonRows.length === 0
      ? `<div class="empty-state">目前沒有近期應檢裝備。</div>`
      : `
          <div class="ops-list">
            ${operations.inspectionDueSoonRows
              .map(
                (item) => `
                  <article class="ops-list-item">
                    <div class="ops-list-main">
                      <div>
                        <strong>${item.id}｜${item.name}</strong>
                        <p>${item.unit}｜${item.location}｜下次檢查 ${formatDate(item.nextInspectionDate)}</p>
                      </div>
                      ${
                        item.isInspectionOverdue
                          ? statusPill(`已逾期 ${Math.abs(item.daysUntilInspection)} 天`, "danger")
                          : statusPill(`${item.daysUntilInspection} 天內到期`, "info")
                      }
                    </div>
                  </article>
                `,
              )
              .join("")}
          </div>
        `;

  refs.riskRules.innerHTML = `
    <div class="rules-grid">
      <section class="rule-card">
        <strong>單位風險分數</strong>
        <div class="rule-list">
          ${activeRiskRules.scoringFactors
            .map(
              (factor) => `
                <div class="rule-row">
                  <span>${factor.label}</span>
                  <span>每 ${factor.unit} +${factor.weight} 分</span>
                </div>
              `,
            )
            .join("")}
        </div>
      </section>
      <section class="rule-card">
        <strong>器材類別重要度倍率</strong>
        <div class="rule-list">
          ${activeRiskRules.categoryMultipliers
            .map(
              (item) => `
                <div class="rule-row">
                  <span>${item.resolvedLabel}</span>
                  <span>x${formatNumber(item.multiplier, 2)}</span>
                </div>
              `,
            )
            .join("")}
          <div class="rule-row">
            <span>其他器材</span>
            <span>x${formatNumber(activeRiskRules.defaultCategoryMultiplier, 2)}</span>
          </div>
        </div>
      </section>
      <section class="rule-card">
        <strong>風險燈號門檻</strong>
        <div class="rule-list">
          <div class="rule-row">
            <span>高風險</span>
            <span>分數 >= ${activeRiskRules.scoreThresholds.dangerAtOrAbove}</span>
          </div>
          <div class="rule-row">
            <span>持續追蹤</span>
            <span>分數 >= ${activeRiskRules.scoreThresholds.warningAtOrAbove}</span>
          </div>
          <div class="rule-row">
            <span>穩定</span>
            <span>低於 ${activeRiskRules.scoreThresholds.warningAtOrAbove}</span>
          </div>
        </div>
      </section>
      <section class="rule-card">
        <strong>替代裝備到位率燈號</strong>
        <div class="rule-list">
          <div class="rule-row">
            <span>紅燈</span>
            <span>低於 ${activeRiskRules.alternateCoverageThresholds.dangerBelow}%</span>
          </div>
          <div class="rule-row">
            <span>黃燈</span>
            <span>低於 ${activeRiskRules.alternateCoverageThresholds.warningBelow}%</span>
          </div>
          <div class="rule-row">
            <span>綠燈</span>
            <span>達 ${activeRiskRules.alternateCoverageThresholds.warningBelow}% 以上</span>
          </div>
        </div>
      </section>
      <section class="rule-card">
        <strong>其他判定視窗</strong>
        <div class="rule-list">
          <div class="rule-row">
            <span>近期應檢裝備</span>
            <span>${activeRiskRules.inspectionWindowDays} 天內</span>
          </div>
          <div class="rule-row">
            <span>今日督辦逾期案件</span>
            <span>前 ${activeRiskRules.actionQueueLimits.overdueCases} 件</span>
          </div>
          <div class="rule-row">
            <span>今日督辦替代未到位</span>
            <span>前 ${activeRiskRules.actionQueueLimits.noAlternateCases} 件</span>
          </div>
        </div>
      </section>
    </div>
  `;

  refs.kpiMapping.innerHTML = `
    <div class="rules-grid">
      <section class="rule-card">
        <strong>Google Sheets 主資料表</strong>
        <div class="rule-list">
          ${Object.values(sheetDictionary)
            .map(
              (sheet) => `
                <div class="rule-block">
                  <div class="rule-row">
                    <span>${sheet.label}</span>
                    <span>${sheet.sheetName}</span>
                  </div>
                  <div class="rule-note">主鍵：${sheet.primaryKey}${sheet.foreignKey ? `｜關聯鍵：${sheet.foreignKey}` : ""}</div>
                  <div class="rule-note">日期欄位：${sheet.dateFields.join("、")}</div>
                </div>
              `,
            )
            .join("")}
        </div>
      </section>
      <section class="rule-card">
        <strong>首頁 KPI Mapping</strong>
        <div class="rule-list">
          ${homepageKpiMapping
            .map(
              (item) => `
                <div class="rule-block">
                  <div class="rule-row">
                    <span>${item.label}</span>
                    <span>${item.source}</span>
                  </div>
                  <div class="rule-note">欄位：${item.fields.join("、")}</div>
                  <div class="rule-note">${item.formula}</div>
                </div>
              `,
            )
            .join("")}
        </div>
      </section>
      <section class="rule-card">
        <strong>目前 adapter 假設</strong>
        <div class="rule-list">
          ${adapterAssumptions
            .map(
              (item) => `
                <div class="rule-note">${item}</div>
              `,
            )
            .join("")}
        </div>
      </section>
    </div>
  `;
};

export const collectFilters = (refs) => ({
  ...filterDefaults,
  startDate: refs.filters.startDate.value,
  endDate: refs.filters.endDate.value,
  unit: refs.filters.unit.value,
  category: refs.filters.category.value,
  faultLevel: refs.filters.faultLevel.value,
  caseStatus: refs.filters.caseStatus.value,
  vendor: refs.filters.vendor.value,
  readinessImpact: refs.filters.readinessImpact.value,
  disabled: refs.filters.disabled.value,
});
