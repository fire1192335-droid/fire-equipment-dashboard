import { formatDate, formatDuration, formatNumber, formatPercent } from "../utils/formatters.js";

const pill = (label, tone) => `<span class="table-pill table-pill-${tone}">${label}</span>`;

const buildRows = (rows, rowBuilder, emptyMessage) => {
  if (rows.length === 0) {
    return `<div class="empty-state">${emptyMessage}</div>`;
  }

  return `
    <div class="table-wrapper">
      <table class="data-table">
        <tbody>
          ${rows.map(rowBuilder).join("")}
        </tbody>
      </table>
    </div>
  `;
};

export const renderEquipmentManagement = (refs, metrics) => {
  const { summary, operations, tables } = metrics;

  const cards = [
    { label: "裝備總數", value: formatNumber(summary.totalEquipment), tone: "info" },
    { label: "妥善率", value: formatPercent(summary.operationalRate), tone: "safe" },
    { label: "正常可用", value: formatNumber(summary.availableEquipment), tone: "safe" },
    { label: "停用或檢修", value: formatNumber(summary.disabledEquipment), tone: "danger" },
    { label: "戰備風險裝備", value: formatNumber(summary.readinessRiskEquipment), tone: "danger" },
    { label: "保養達成率", value: formatPercent(summary.maintenanceComplianceRate), tone: "info" },
    { label: "30 日內應檢", value: formatNumber(summary.inspectionDueSoonCount), tone: "warning" },
    { label: "已逾期檢查", value: formatNumber(summary.inspectionOverdueCount), tone: "danger" },
    { label: "90 日內到期保固", value: formatNumber(summary.warrantyExpiringCount), tone: "warning" },
    { label: "高頻送修裝備", value: formatNumber(summary.repairHotspotCount), tone: "info" }
  ];

  refs.equipment.kpiGrid.innerHTML = cards
    .map(
      (card) => `
        <article class="kpi-card kpi-${card.tone}">
          <span>${card.label}</span>
          <strong>${card.value}</strong>
        </article>
      `,
    )
    .join("");

  const summaryCards = [
    {
      label: "管制壓力最高單位",
      value: operations.highestBurdenUnit?.unit ?? "目前無資料",
      subtext: operations.highestBurdenUnit
        ? `裝備 ${operations.highestBurdenUnit.equipmentCount} 件｜停用 ${operations.highestBurdenUnit.disabledCount} 件｜逾檢 ${operations.highestBurdenUnit.inspectionOverdueCount} 件`
        : "目前沒有可判讀的單位壓力資料",
      tone: operations.highestBurdenUnit ? "danger" : "safe",
    },
    {
      label: "最高複修熱點",
      value: operations.highestRepairHotspot?.id ?? "目前無資料",
      subtext: operations.highestRepairHotspot
        ? `${operations.highestRepairHotspot.name}｜累積 ${operations.highestRepairHotspot.repairCount} 次送修｜未結 ${operations.highestRepairHotspot.openRepairCount} 件`
        : "目前沒有送修熱點裝備",
      tone: operations.highestRepairHotspot ? "warning" : "safe",
    },
    {
      label: "器材量體最多類別",
      value: operations.categoryWithMostRisk?.label ?? "目前無資料",
      subtext: operations.categoryWithMostRisk
        ? `目前共有 ${operations.categoryWithMostRisk.value} 件主檔設備`
        : "目前沒有類別分布資料",
      tone: "info",
    },
    {
      label: "保養警示焦點",
      value: operations.overdueMaintenanceLeader?.id ?? "目前無逾檢裝備",
      subtext: operations.overdueMaintenanceLeader
        ? `${operations.overdueMaintenanceLeader.name}｜${operations.overdueMaintenanceLeader.unit}｜下次檢查 ${formatDate(operations.overdueMaintenanceLeader.nextInspectionDate)}`
        : "目前沒有逾檢或近期應檢裝備",
      tone: operations.overdueMaintenanceLeader?.inspectionOverdue ? "danger" : "warning",
    },
    {
      label: "保固警示焦點",
      value: operations.expiredWarrantyLeader?.id ?? "目前無保固警示",
      subtext: operations.expiredWarrantyLeader
        ? `${operations.expiredWarrantyLeader.name}｜保固到期 ${formatDate(operations.expiredWarrantyLeader.warrantyEndDate)}`
        : "目前沒有即將到期或已過保裝備",
      tone: operations.expiredWarrantyLeader?.warrantyExpired ? "danger" : "warning",
    },
  ];

  refs.equipment.summaryGrid.innerHTML = summaryCards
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

  refs.equipment.tables.registry.innerHTML = buildRows(
    tables.registryRows,
    (item) => `
      <tr>
        <td>
          <strong>${item.id}</strong>
          <span>${item.name}</span>
        </td>
        <td>${item.unit}</td>
        <td>${item.category}</td>
        <td>${item.location}</td>
        <td>${pill(item.currentStatus, item.isDisabled ? "danger" : "safe")}</td>
        <td>${
          item.latestOpenRepair
            ? pill(`未結 ${item.latestOpenRepair.caseStatus}`, "warning")
            : pill("目前無未結案件", "info")
        }</td>
      </tr>
    `,
    "目前沒有符合條件的器材主檔資料。",
  );

  refs.equipment.tables.disabled.innerHTML = buildRows(
    tables.disabledRows,
    (item) => `
      <tr>
        <td>
          <strong>${item.id}</strong>
          <span>${item.name}</span>
        </td>
        <td>${item.unit}</td>
        <td>${pill(item.currentStatus, "danger")}</td>
        <td>${pill(item.readinessStatus, item.hasReadinessRisk ? "danger" : "info")}</td>
        <td>${item.latestOpenRepair?.caseId ?? "無未結案件"}</td>
        <td>${item.latestOpenRepair?.caseStatus ?? "主檔停用"}</td>
      </tr>
    `,
    "目前沒有停用或檢修中的器材。",
  );

  refs.equipment.tables.inspection.innerHTML = buildRows(
    tables.inspectionAlertRows,
    (item) => `
      <tr>
        <td>
          <strong>${item.id}</strong>
          <span>${item.name}</span>
        </td>
        <td>${item.unit}</td>
        <td>${formatDate(item.lastInspectionDate)}</td>
        <td>${formatDate(item.nextInspectionDate)}</td>
        <td>${
          item.inspectionOverdue
            ? pill(`逾期 ${Math.abs(item.inspectionDelta)} 天`, "danger")
            : pill(`${item.inspectionDelta} 天內到期`, "warning")
        }</td>
        <td>${item.owner}</td>
      </tr>
    `,
    "目前沒有近期應檢或已逾檢器材。",
  );

  refs.equipment.tables.warranty.innerHTML = buildRows(
    tables.warrantyAlertRows,
    (item) => `
      <tr>
        <td>
          <strong>${item.id}</strong>
          <span>${item.name}</span>
        </td>
        <td>${item.brand}</td>
        <td>${formatDate(item.purchaseDate)}</td>
        <td>${formatDate(item.warrantyEndDate)}</td>
        <td>${
          item.warrantyExpired
            ? pill(`已過保 ${Math.abs(item.warrantyDelta)} 天`, "danger")
            : pill(`${item.warrantyDelta} 天內到期`, "warning")
        }</td>
        <td>${item.unit}</td>
      </tr>
    `,
    "目前沒有即將到期或已過期的保固項目。",
  );

  refs.equipment.tables.hotspots.innerHTML = buildRows(
    tables.repairHotspotRows,
    (item) => `
      <tr>
        <td>
          <strong>${item.id}</strong>
          <span>${item.name}</span>
        </td>
        <td>${item.unit}</td>
        <td>${formatNumber(item.repairCount)} 次</td>
        <td>${formatNumber(item.openRepairCount)} 件未結</td>
        <td>${item.latestRepair?.caseStatus ?? "未報修"}</td>
        <td>${item.averageRepairDays > 0 ? formatDuration(item.averageRepairDays) : "未填"}</td>
      </tr>
    `,
    "目前沒有送修紀錄可供分析。",
  );

  refs.equipment.tables.unitBurden.innerHTML = buildRows(
    tables.unitBurdenRows,
    (item) => `
      <tr>
        <td>
          <strong>${item.unit}</strong>
          <span>加權壓力 ${formatNumber(item.score)}</span>
        </td>
        <td>${formatNumber(item.equipmentCount)} 件</td>
        <td>${formatNumber(item.disabledCount)} 件停用</td>
        <td>${formatNumber(item.inspectionOverdueCount)} 件逾檢</td>
        <td>${formatNumber(item.openRepairCount)} 件未結</td>
        <td>${formatNumber(item.readinessRiskCount)} 件戰備風險</td>
      </tr>
    `,
    "目前沒有可顯示的單位壓力資料。",
  );
};
