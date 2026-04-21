import equipmentRows from "../mock/equipmentMaster.json";
import repairRows from "../mock/repairControl.json";

export const mockProvider = {
  id: "mock",
  label: "Mock Data",
  async load() {
    return {
      equipmentRows,
      repairRows,
    };
  },
};
