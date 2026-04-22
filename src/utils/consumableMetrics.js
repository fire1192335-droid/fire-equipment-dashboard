const groupCounts = (items, keyGetter) => {
  const map = new Map();

  items.forEach((item) => {
    const key = keyGetter(item);
    if (!key) {
      return;
    }

    map.set(key, (map.get(key) ?? 0) + 1);
  });

  return [...map.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((left, right) => right.value - left.value);
};

const startOfDay = (value) => {
  const date = new Date(value);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
};

const diffDays = (laterDate, earlierDate) => {
  if (!laterDate || !earlierDate) {
    return null;
  }

  const dayMs = 24 * 60 * 60 * 1000;
  return Math.round((startOfDay(laterDate) - startOfDay(earlierDate)) / dayMs);
};

export const buildConsumableMetrics = ({
  consumableMaster,
  consumableInventory,
  consumableRestocks,
}) => {
  const inventoryByConsumable = new Map();

  consumableInventory.forEach((item) => {
    if (!inventoryByConsumable.has(item.consumableId)) {
      inventoryByConsumable.set(item.consumableId, []);
    }
    inventoryByConsumable.get(item.consumableId).push(item);
  });

  const registryRows = consumableMaster.map((item) => {
    const inventoryRows = inventoryByConsumable.get(item.id) ?? [];
    const totalAvailable = inventoryRows.reduce((sum, entry) => sum + entry.availableQuantity, 0);
    const nearestExpiry =
      inventoryRows
        .filter((entry) => entry.expiryDate)
        .sort((left, right) => left.expiryDate - right.expiryDate)[0] ?? null;

    return {
      ...item,
      inventoryRows,
      totalAvailable,
      nearestExpiry,
      isLowStock: totalAvailable <= item.safetyStock,
      isExpired: inventoryRows.some((entry) => entry.isExpired),
      isExpiringSoon: inventoryRows.some((entry) => entry.isExpiringSoon),
    };
  });

  const lowStockRows = registryRows
    .filter((item) => item.isLowStock)
    .sort((left, right) => left.totalAvailable - right.totalAvailable);
  const expiryAlertRows = consumableInventory
    .filter((item) => item.isExpired || item.isExpiringSoon)
    .sort((left, right) => (left.expiryDate?.getTime() ?? 0) - (right.expiryDate?.getTime() ?? 0));
  const restockSuggestionRows = registryRows
    .filter((item) => item.isLowStock || item.isExpired || item.isExpiringSoon)
    .map((item) => ({
      ...item,
      suggestedQuantity: Math.max(item.safetyStock * 2 - item.totalAvailable, item.safetyStock),
    }))
    .sort((left, right) => right.suggestedQuantity - left.suggestedQuantity);
  const pendingRestockRows = consumableRestocks
    .slice()
    .sort((left, right) => (right.requestedAt?.getTime() ?? 0) - (left.requestedAt?.getTime() ?? 0));
  const availableRate =
    registryRows.length > 0
      ? (registryRows.filter((item) => !item.isLowStock && !item.isExpired).length /
          registryRows.length) *
        100
      : 100;
  const soonestExpiry = expiryAlertRows[0] ?? null;
  const topLowStock = lowStockRows[0] ?? null;
  const pendingPurchase = pendingRestockRows.find((item) => !item.receivedAt) ?? null;

  return {
    summary: {
      totalItems: registryRows.length,
      lowStockCount: lowStockRows.length,
      expiringSoonCount: consumableInventory.filter((item) => item.isExpiringSoon).length,
      expiredCount: consumableInventory.filter((item) => item.isExpired).length,
      pendingRestockCount: pendingRestockRows.filter((item) => !item.receivedAt).length,
      availableRate,
    },
    operations: {
      topLowStock,
      soonestExpiry,
      pendingPurchase,
    },
    charts: {
      categoryDistribution: groupCounts(registryRows, (item) => item.category),
      unitDistribution: groupCounts(registryRows, (item) => item.unit),
      expiryStatusDistribution: [
        { label: "已過期", value: consumableInventory.filter((item) => item.isExpired).length },
        {
          label: "30 日內到期",
          value: consumableInventory.filter((item) => item.isExpiringSoon).length,
        },
        {
          label: "效期正常",
          value: consumableInventory.filter((item) => !item.isExpired && !item.isExpiringSoon).length,
        },
      ],
      stockStatusDistribution: [
        { label: "低庫存", value: lowStockRows.length },
        { label: "庫存正常", value: registryRows.length - lowStockRows.length },
      ],
    },
    tables: {
      registryRows: registryRows
        .slice()
        .sort((left, right) => left.totalAvailable - right.totalAvailable)
        .slice(0, 20),
      lowStockRows: lowStockRows.slice(0, 12),
      expiryAlertRows: expiryAlertRows.slice(0, 12),
      restockSuggestionRows: restockSuggestionRows.slice(0, 12),
      pendingRestockRows: pendingRestockRows.slice(0, 12),
    },
  };
};
