export const appConfig = {
  appName: "消防裝備器材管制儀表板",
  spreadsheetId: "1Jsa3BWUpeUJS9bX2c0mDDLDChjBmgGR-Sh_zWDguSRs",
  sheetNames: {
    equipment: "Equipment_Master",
    repairs: "Repair_Control",
    consumableMaster: "Consumable_Master",
    consumableInventory: "Consumable_Inventory",
    consumableRestock: "Consumable_Restock",
    vehicleMaster: "Vehicle_Master",
    vehicleMaintenance: "Vehicle_Maintenance",
    vehicleRepair: "Vehicle_Repair",
  },
  providerStrategy: ["googleSheets", "mock"],
  maxRows: {
    overdue: 8,
    readiness: 8,
    acceptance: 8,
    repeatRepairs: 8,
    latestRepairs: 8,
    inspections: 8,
    actionQueue: 6,
    unitBoard: 8,
  },
  chartPalette: {
    safe: "#24a36b",
    safeSoft: "#9ddfbe",
    warning: "#f28a2e",
    warningSoft: "#ffd3a7",
    danger: "#d64545",
    dangerSoft: "#ffb9b9",
    info: "#3d6f95",
    infoSoft: "#b8cfde",
    steel: "#5d6b78",
    steelSoft: "#d6dee5",
  },
};

export const readinessRiskRules = {
  scoringFactors: [
    { metric: "readinessCount", label: "影響戰備案件", weight: 5, unit: "件" },
    { metric: "overdueCount", label: "逾期未結案件", weight: 4, unit: "件" },
    { metric: "noAlternateCount", label: "替代裝備未到位", weight: 4, unit: "件" },
    { metric: "disabledEquipmentCount", label: "停用裝備", weight: 2, unit: "件" },
    { metric: "openRepairs", label: "未結送修案件", weight: 1, unit: "件" },
  ],
  scoreThresholds: {
    dangerAtOrAbove: 10,
    warningAtOrAbove: 4,
  },
  alternateCoverageThresholds: {
    dangerBelow: 60,
    warningBelow: 90,
  },
  defaultCategoryMultiplier: 1,
  categoryMultipliers: [
    { category: "SCBA", label: "SCBA／空氣呼吸器", multiplier: 1.6 },
    { category: "偵測器", label: "偵測器", multiplier: 1.45 },
    { category: "無線電", label: "無線電", multiplier: 1.3 },
    { category: "救助器材", label: "救助器材", multiplier: 1.25 },
    { category: "破壞器材", label: "破壞器材", multiplier: 1.25 },
    { category: "PPE", label: "PPE", multiplier: 1.15 },
    { category: "照明器材", label: "照明器材", multiplier: 1.05 },
  ],
  inspectionWindowDays: 30,
  actionQueueLimits: {
    overdueCases: 2,
    noAlternateCases: 2,
    closureCandidates: 1,
    inspections: 2,
  },
};

export const filterDefaults = {
  startDate: "",
  endDate: "",
  unit: "全部",
  category: "全部",
  faultLevel: "全部",
  caseStatus: "全部",
  vendor: "全部",
  readinessImpact: "全部",
  disabled: "全部",
};
