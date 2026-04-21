import { appConfig } from "../config/appConfig.js";
import { normalizeEquipmentRow, normalizeRepairRow } from "../utils/normalizers.js";
import { googleSheetsProvider } from "./providers/googleSheetsProvider.js";
import { mockProvider } from "./providers/mockProvider.js";

const providers = {
  googleSheets: googleSheetsProvider,
  mock: mockProvider,
};

export const loadDashboardData = async () => {
  const failures = [];

  for (const providerKey of appConfig.providerStrategy) {
    const provider = providers[providerKey];

    if (!provider) {
      continue;
    }

    try {
      const { equipmentRows, repairRows } = await provider.load();

      return {
        provider: provider.label,
        equipment: equipmentRows.map(normalizeEquipmentRow).filter((row) => row.id),
        repairs: repairRows.map(normalizeRepairRow).filter((row) => row.caseId),
        failures,
        loadedAt: new Date(),
      };
    } catch (error) {
      failures.push({
        provider: provider.label,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  throw new Error("所有資料來源皆無法使用。");
};
