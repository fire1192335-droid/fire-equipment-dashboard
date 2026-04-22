import Papa from "papaparse";

import { appConfig } from "../../config/appConfig.js";

const buildSheetUrl = (sheetName) =>
  `https://docs.google.com/spreadsheets/d/${appConfig.spreadsheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`;

const fetchSheetRows = async (sheetName) => {
  const response = await fetch(buildSheetUrl(sheetName), {
    method: "GET",
    mode: "cors",
  });

  if (!response.ok) {
    throw new Error(`無法讀取工作表 ${sheetName}：${response.status}`);
  }

  const csvText = await response.text();
  const parsed = Papa.parse(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header) => header.trim(),
  });

  if (parsed.errors.length > 0) {
    const [firstError] = parsed.errors;
    throw new Error(`工作表 ${sheetName} 解析失敗：${firstError.message}`);
  }

  return parsed.data;
};

const fetchOptionalSheetRows = async (sheetName) => {
  try {
    return await fetchSheetRows(sheetName);
  } catch (_error) {
    return [];
  }
};

export const googleSheetsProvider = {
  id: "googleSheets",
  label: "Google Sheet",
  async load() {
    const [
      equipmentRows,
      repairRows,
      consumableMasterRows,
      consumableInventoryRows,
      consumableRestockRows,
      vehicleMasterRows,
      vehicleMaintenanceRows,
      vehicleRepairRows,
    ] = await Promise.all([
      fetchSheetRows(appConfig.sheetNames.equipment),
      fetchSheetRows(appConfig.sheetNames.repairs),
      fetchOptionalSheetRows(appConfig.sheetNames.consumableMaster),
      fetchOptionalSheetRows(appConfig.sheetNames.consumableInventory),
      fetchOptionalSheetRows(appConfig.sheetNames.consumableRestock),
      fetchOptionalSheetRows(appConfig.sheetNames.vehicleMaster),
      fetchOptionalSheetRows(appConfig.sheetNames.vehicleMaintenance),
      fetchOptionalSheetRows(appConfig.sheetNames.vehicleRepair),
    ]);

    return {
      equipmentRows,
      repairRows,
      consumableMasterRows,
      consumableInventoryRows,
      consumableRestockRows,
      vehicleMasterRows,
      vehicleMaintenanceRows,
      vehicleRepairRows,
    };
  },
};
