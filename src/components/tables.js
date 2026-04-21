import { formatCurrency, formatDate, formatNumber } from "../utils/formatters.js";

const alertBadge = (warning) =>
  warning ? `<span class="table-pill table-pill-danger">${warning}</span>` : "";

const statusBadge = (value, tone = "info") =>
  `<span class="table-pill table-pill-${tone}">${value}</span>`;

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

export const renderTables = (refs, tableData) => {
  refs.overdue.innerHTML = buildRows(
    tableData.overdueOpenRepairs,
    (item) => `
      <tr>
        <td>
          <strong>${item.caseId}</strong>
          <span>${item.equipmentName}</span>
        </td>
        <td>${item.unit}</td>
        <td>${statusBadge(item.caseStatus, "danger")}</td>
        <td>${formatNumber(item.overdueDays)} 天</td>
        <td>${formatDate(item.estimatedCompletionDate)}</td>
        <td>${alertBadge(item.warning)}</td>
      </tr>
    `,
    "目前沒有逾期未結案件。",
  );

  refs.readiness.innerHTML = buildRows(
    tableData.readinessRiskRepairs,
    (item) => `
      <tr>
        <td>
          <strong>${item.caseId}</strong>
          <span>${item.equipmentName}</span>
        </td>
        <td>${item.unit}</td>
        <td>${statusBadge(item.isDisabled ? "停用" : "持續可用", item.isDisabled ? "danger" : "safe")}</td>
        <td>${statusBadge("影響戰備", "danger")}</td>
        <td>${item.alternateEquipmentId || "未配置替代裝備"}</td>
        <td>${alertBadge(item.warning)}</td>
      </tr>
    `,
    "目前沒有影響戰備案件。",
  );

  refs.acceptance.innerHTML = buildRows(
    tableData.pendingAcceptanceRepairs,
    (item) => `
      <tr>
        <td>
          <strong>${item.caseId}</strong>
          <span>${item.equipmentName}</span>
        </td>
        <td>${item.vendor}</td>
        <td>${statusBadge(item.caseStatus, "warning")}</td>
        <td>${item.acceptanceResult}</td>
        <td>${formatDate(item.actualCompletionDate)}</td>
        <td>${
          item.isClosureCandidate
            ? statusBadge("可結案候選", "safe")
            : alertBadge(item.warning)
        }</td>
      </tr>
    `,
    "目前沒有待驗收案件。",
  );

  refs.repeatRepairs.innerHTML = buildRows(
    tableData.repeatRepairRows,
    (item) => `
      <tr>
        <td>
          <strong>${item.equipmentId}</strong>
          <span>${item.equipmentName}</span>
        </td>
        <td>${item.unit}</td>
        <td>${item.category}</td>
        <td>${formatNumber(item.count)} 次</td>
        <td>${item.latestStatus}</td>
        <td>${alertBadge(item.warning)}</td>
      </tr>
    `,
    "目前沒有重複送修次數偏高的裝備。",
  );

  refs.latest.innerHTML = buildRows(
    tableData.latestRepairs,
    (item) => `
      <tr>
        <td>
          <strong>${item.caseId}</strong>
          <span>${item.equipmentName}</span>
        </td>
        <td>${formatDate(item.reportedDate)}</td>
        <td>${item.unit}</td>
        <td>${item.vendor}</td>
        <td>${statusBadge(item.caseStatus, item.isClosed ? "safe" : "info")}</td>
        <td>${formatCurrency(item.repairCost)}</td>
      </tr>
    `,
    "目前沒有最新報修案件可顯示。",
  );
};
