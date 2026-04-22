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

export const renderConsumableManagement = (refs, metrics) => {
  const { summary, operations, tables } = metrics;

  refs.consumables.kpiGrid.innerHTML = [
    { label: "耗材品項數", value: formatNumber(summary.totalItems), tone: "info" },
    { label: "可用率", value: formatPercent(summary.availableRate), tone: "safe" },
    { label: "低庫存品項", value: formatNumber(summary.lowStockCount), tone: "warning" },
    { label: "30 日內到期", value: formatNumber(summary.expiringSoonCount), tone: "warning" },
    { label: "已過期批次", value: formatNumber(summary.expiredCount), tone: "danger" },
    { label: "待補貨單", value: formatNumber(summary.pendingRestockCount), tone: "info" },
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

  refs.consumables.summaryGrid.innerHTML = [
    {
      label: "最低庫存焦點",
      value: operations.topLowStock?.id ?? "目前無低庫存",
      subtext: operations.topLowStock
        ? `${operations.topLowStock.name}｜可用 ${operations.topLowStock.totalAvailable} ${operations.topLowStock.unitName}｜安全庫存 ${operations.topLowStock.safetyStock}`
        : "目前所有品項都高於安全庫存",
      tone: operations.topLowStock ? "warning" : "safe",
    },
    {
      label: "最近到期批次",
      value: operations.soonestExpiry?.batchId ?? "目前無到期警示",
      subtext: operations.soonestExpiry
        ? `${operations.soonestExpiry.name}｜到期日 ${formatDate(operations.soonestExpiry.expiryDate)}`
        : "目前沒有即將到期或已過期批次",
      tone: operations.soonestExpiry?.isExpired ? "danger" : "warning",
    },
    {
      label: "待補貨進度",
      value: operations.pendingPurchase?.requestId ?? "目前無待補貨單",
      subtext: operations.pendingPurchase
        ? `${operations.pendingPurchase.name}｜狀態 ${operations.pendingPurchase.status}｜預計到貨 ${formatDate(operations.pendingPurchase.eta)}`
        : "目前沒有待處理補貨單",
      tone: operations.pendingPurchase ? "info" : "safe",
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

  refs.consumables.tables.registry.innerHTML = buildRows(
    tables.registryRows,
    (item) => `
      <tr>
        <td><strong>${item.id}</strong><span>${item.name}</span></td>
        <td>${item.unit}</td>
        <td>${item.category}</td>
        <td>${item.totalAvailable} ${item.unitName}</td>
        <td>${item.safetyStock} ${item.unitName}</td>
        <td>${
          item.isExpired
            ? pill("含過期批次", "danger")
            : item.isLowStock
              ? pill("低庫存", "warning")
              : pill("正常", "safe")
        }</td>
      </tr>
    `,
    "目前沒有耗材主檔資料。",
  );

  refs.consumables.tables.lowStock.innerHTML = buildRows(
    tables.lowStockRows,
    (item) => `
      <tr>
        <td><strong>${item.id}</strong><span>${item.name}</span></td>
        <td>${item.unit}</td>
        <td>${item.totalAvailable} ${item.unitName}</td>
        <td>${item.safetyStock} ${item.unitName}</td>
        <td>${item.location}</td>
        <td>${pill("請補貨", "warning")}</td>
      </tr>
    `,
    "目前沒有低庫存品項。",
  );

  refs.consumables.tables.expiry.innerHTML = buildRows(
    tables.expiryAlertRows,
    (item) => `
      <tr>
        <td><strong>${item.batchId}</strong><span>${item.name}</span></td>
        <td>${item.unit}</td>
        <td>${item.availableQuantity} ${item.unitName}</td>
        <td>${formatDate(item.expiryDate)}</td>
        <td>${item.location}</td>
        <td>${item.isExpired ? pill("已過期", "danger") : pill("即將到期", "warning")}</td>
      </tr>
    `,
    "目前沒有即將到期或已過期耗材。",
  );

  refs.consumables.tables.restock.innerHTML = buildRows(
    tables.restockSuggestionRows,
    (item) => `
      <tr>
        <td><strong>${item.id}</strong><span>${item.name}</span></td>
        <td>${item.unit}</td>
        <td>${item.totalAvailable} ${item.unitName}</td>
        <td>${item.suggestedQuantity} ${item.unitName}</td>
        <td>${item.owner}</td>
        <td>${pill("建議補貨", "info")}</td>
      </tr>
    `,
    "目前沒有補貨建議。",
  );

  refs.consumables.tables.pending.innerHTML = buildRows(
    tables.pendingRestockRows,
    (item) => `
      <tr>
        <td><strong>${item.requestId}</strong><span>${item.name}</span></td>
        <td>${item.unit}</td>
        <td>${item.quantity}</td>
        <td>${item.status}</td>
        <td>${formatDate(item.eta)}</td>
        <td>${item.requester}</td>
      </tr>
    `,
    "目前沒有補貨單。",
  );
};
