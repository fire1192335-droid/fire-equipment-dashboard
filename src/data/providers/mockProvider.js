import equipmentRows from "../mock/equipmentMaster.json";
import repairRows from "../mock/repairControl.json";
import consumableMasterRows from "../mock/consumableMaster.json";
import consumableInventoryRows from "../mock/consumableInventory.json";
import consumableRestockRows from "../mock/consumableRestock.json";
import vehicleMasterRows from "../mock/vehicleMaster.json";
import vehicleMaintenanceRows from "../mock/vehicleMaintenance.json";
import vehicleRepairRows from "../mock/vehicleRepair.json";

export const mockProvider = {
  id: "mock",
  label: "Mock Data",
  async load() {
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
