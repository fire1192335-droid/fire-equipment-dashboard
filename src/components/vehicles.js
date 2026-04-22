import { formatDate, formatNumber, formatPercent } from "../utils/formatters.js";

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

export const renderVehicleManagement = (refs, metrics) => {
  const { summary, operations, tables } = metrics;

  refs.vehicles.kpiGrid.innerHTML = [
    { label: "車輛總數", value: formatNumber(summary.totalVehicles), tone: "info" },
    { label: "可用率", value: formatPercent(summary.availabilityRate), tone: "safe" },
    { label: "可出勤車輛", value: formatNumber(summary.availableVehicles), tone: "safe" },
    { label: "不可用車輛", value: formatNumber(summary.unavailableVehicles), tone: "danger" },
    { label: "30 日內保養", value: formatNumber(summary.maintenanceDueSoonCount), tone: "warning" },
    { label: "保養逾期", value: formatNumber(summary.maintenanceOverdueCount), tone: "danger" },
    { label: "待修案件", value: formatNumber(summary.activeRepairCount), tone: "warning" },
    { label: "驗車提醒", value: formatNumber(summary.inspectionAlertCount), tone: "info" },
  ]
    .map(
      (card) => `
        <article class="kpi-card kpi-${card.tone}">
          <span>${card.label}</span>
          <strong>${card.value}</strong>
        </article>
      `,
    )
    .join("");

  refs.vehicles.summaryGrid.innerHTML = [
    {
      label: "戰力風險最高車輛",
      value: operations.highestRiskVehicle?.plateNumber ?? "目前無風險車輛",
      subtext: operations.highestRiskVehicle
        ? `${operations.highestRiskVehicle.name}｜${operations.highestRiskVehicle.currentStatus}｜${operations.highestRiskVehicle.unit}`
        : "目前所有車輛皆可正常調度",
      tone: operations.highestRiskVehicle ? "danger" : "safe",
    },
    {
      label: "最近驗車提醒",
      value: operations.upcomingInspectionVehicle?.plateNumber ?? "目前無提醒",
      subtext: operations.upcomingInspectionVehicle
        ? `${operations.upcomingInspectionVehicle.name}｜驗車到期 ${formatDate(
            operations.upcomingInspectionVehicle.inspectionExpiryDate,
          )}`
        : "目前沒有驗車或保養提醒",
      tone: operations.upcomingInspectionVehicle?.inspectionExpired ? "danger" : "warning",
    },
  ]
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

  refs.vehicles.tables.registry.innerHTML = buildRows(
    tables.registryRows,
    (item) => `
      <tr>
        <td><strong>${item.plateNumber}</strong><span>${item.name}</span></td>
        <td>${item.unit}</td>
        <td>${item.type}</td>
        <td>${item.mileage}</td>
        <td>${item.isAvailable ? pill("可出勤", "safe") : pill("不可用", "danger")}</td>
        <td>${item.currentStatus}</td>
      </tr>
    `,
    "目前沒有車輛主檔資料。",
  );

  refs.vehicles.tables.unavailable.innerHTML = buildRows(
    tables.unavailableRows,
    (item) => `
      <tr>
        <td><strong>${item.plateNumber}</strong><span>${item.name}</span></td>
        <td>${item.unit}</td>
        <td>${item.currentStatus}</td>
        <td>${item.latestRepair?.caseStatus ?? "未填"}</td>
        <td>${formatDate(item.latestRepair?.estimatedCompletionDate)}</td>
        <td>${pill("待追蹤", "danger")}</td>
      </tr>
    `,
    "目前沒有不可用車輛。",
  );

  refs.vehicles.tables.maintenance.innerHTML = buildRows(
    tables.maintenanceAlertRows,
    (item) => `
      <tr>
        <td><strong>${item.plateNumber}</strong><span>${item.name}</span></td>
        <td>${item.unit}</td>
        <td>${formatDate(item.lastMaintenanceDate)}</td>
        <td>${formatDate(item.nextMaintenanceDate)}</td>
        <td>${formatDate(item.inspectionExpiryDate)}</td>
        <td>${
          item.maintenanceOverdue || item.inspectionExpired
            ? pill("已逾期", "danger")
            : pill("30 日內提醒", "warning")
        }</td>
      </tr>
    `,
    "目前沒有保養或驗車提醒。",
  );

  refs.vehicles.tables.repairs.innerHTML = buildRows(
    tables.repairRows,
    (item) => `
      <tr>
        <td><strong>${item.recordId}</strong><span>${item.plateNumber}｜${item.vehicleName}</span></td>
        <td>${item.unit}</td>
        <td>${item.faultLevel}</td>
        <td>${item.caseStatus}</td>
        <td>${formatDate(item.estimatedCompletionDate)}</td>
        <td>${item.overdueDays > 0 ? pill(`逾期 ${item.overdueDays} 天`, "danger") : pill("追蹤中", "warning")}</td>
      </tr>
    `,
    "目前沒有車輛維修案件。",
  );
};
