import { appConfig } from "../config/appConfig.js";
import { adapterAssumptions, homepageKpiMapping, sheetDictionary } from "../config/dataDictionary.js";
import {
  normalizeConsumableInventoryRow,
  normalizeConsumableMasterRow,
  normalizeConsumableRestockRow,
  normalizeEquipmentRow,
  normalizeRepairRow,
  normalizeVehicleMaintenanceRow,
  normalizeVehicleMasterRow,
  normalizeVehicleRepairRow,
} from "../utils/normalizers.js";
import { googleSheetsProvider } from "./providers/googleSheetsProvider.js";
import { mockProvider } from "./providers/mockProvider.js";

const providers = {
  googleSheets: googleSheetsProvider,
  mock: mockProvider,
};

export const loadDashboardData = async () => {
  const failures = [];
  const mockSupplement = await mockProvider.load();

  for (const providerKey of appConfig.providerStrategy) {
    const provider = providers[providerKey];

    if (!provider) {
      continue;
    }

    try {
      const result = await provider.load();
      const equipmentRows = result.equipmentRows ?? [];
      const repairRows = result.repairRows ?? [];
      const consumableMasterRows = result.consumableMasterRows?.length
        ? result.consumableMasterRows
        : mockSupplement.consumableMasterRows ?? [];
      const consumableInventoryRows = result.consumableInventoryRows?.length
        ? result.consumableInventoryRows
        : mockSupplement.consumableInventoryRows ?? [];
      const consumableRestockRows = result.consumableRestockRows?.length
        ? result.consumableRestockRows
        : mockSupplement.consumableRestockRows ?? [];
      const vehicleMasterRows = result.vehicleMasterRows?.length
        ? result.vehicleMasterRows
        : mockSupplement.vehicleMasterRows ?? [];
      const vehicleMaintenanceRows = result.vehicleMaintenanceRows?.length
        ? result.vehicleMaintenanceRows
        : mockSupplement.vehicleMaintenanceRows ?? [];
      const vehicleRepairRows = result.vehicleRepairRows?.length
        ? result.vehicleRepairRows
        : mockSupplement.vehicleRepairRows ?? [];
      const today = new Date();
      const equipment = equipmentRows
        .map((row) => normalizeEquipmentRow(row, { today }))
        .filter((row) => row.id);
      const equipmentIndex = new Map(equipment.map((row) => [row.id, row]));
      const repairs = repairRows
        .map((row, index) =>
          normalizeRepairRow(row, {
            today,
            equipmentIndex,
            rowNumber: index + 2,
          }),
        )
        .filter((row) => row.caseId);
      const consumableMaster = consumableMasterRows
        .map((row) => normalizeConsumableMasterRow(row))
        .filter((row) => row.id);
      const consumableMasterIndex = new Map(consumableMaster.map((row) => [row.id, row]));
      const consumableInventory = consumableInventoryRows
        .map((row) =>
          normalizeConsumableInventoryRow(row, {
            today,
            consumableMasterIndex,
          }),
        )
        .filter((row) => row.batchId);
      const consumableRestocks = consumableRestockRows
        .map((row) =>
          normalizeConsumableRestockRow(row, {
            consumableMasterIndex,
          }),
        )
        .filter((row) => row.requestId);
      const vehicles = vehicleMasterRows
        .map((row) => normalizeVehicleMasterRow(row))
        .filter((row) => row.plateNumber);
      const vehicleIndex = new Map(vehicles.map((row) => [row.plateNumber, row]));
      const vehicleMaintenances = vehicleMaintenanceRows
        .map((row) =>
          normalizeVehicleMaintenanceRow(row, {
            vehicleIndex,
          }),
        )
        .filter((row) => row.recordId);
      const vehicleRepairs = vehicleRepairRows
        .map((row) =>
          normalizeVehicleRepairRow(row, {
            today,
            vehicleIndex,
          }),
        )
        .filter((row) => row.recordId);

      return {
        provider: provider.label,
        equipment,
        repairs,
        consumableMaster,
        consumableInventory,
        consumableRestocks,
        vehicles,
        vehicleMaintenances,
        vehicleRepairs,
        schema: {
          sheetDictionary,
          homepageKpiMapping,
          adapterAssumptions,
        },
        failures,
        loadedAt: today,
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
