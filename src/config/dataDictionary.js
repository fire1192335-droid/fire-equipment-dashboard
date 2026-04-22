export const sheetDictionary = {
  equipmentMaster: {
    sheetName: "Equipment_Master",
    label: "裝備主檔",
    primaryKey: "裝備編號",
    dateFields: ["購置日期", "保固到期", "最近檢查日", "下次檢查日"],
    requiredFields: ["裝備編號", "器材名稱", "類別", "所屬單位", "目前狀態", "戰備狀態"],
    derivedFields: [
      {
        field: "使用年數",
        formula: "若工作表未提供，依 YEAR(今天) - YEAR(購置日期) 推導。",
      },
    ],
  },
  repairControl: {
    sheetName: "Repair_Control",
    label: "送修管制",
    primaryKey: "案件編號",
    foreignKey: "裝備編號",
    dateFields: ["報修日期", "預估完成日", "實際完成日", "復役日期"],
    requiredFields: ["報修日期", "裝備編號", "故障等級", "案件狀態"],
    lookupFields: [
      {
        field: "器材名稱",
        source: "Equipment_Master.器材名稱",
      },
      {
        field: "類別",
        source: "Equipment_Master.類別",
      },
      {
        field: "所屬單位",
        source: "Equipment_Master.所屬單位",
      },
      {
        field: "配置位置",
        source: "Equipment_Master.配置位置",
      },
      {
        field: "責任人",
        source: "Equipment_Master.責任人",
      },
    ],
    derivedFields: [
      {
        field: "案件編號",
        formula: "若空白，依模板規則使用 SR-{資料列序號} 產生。",
      },
      {
        field: "替代裝備是否到位",
        formula: "若影響戰備且有替代裝備編號則為是，否則為否；不影響戰備視為不適用。",
      },
      {
        field: "逾期天數",
        formula: "未結案且預估完成日早於今天時，取 max(0, 今天 - 預估完成日)。",
      },
      {
        field: "送修天數",
        formula: "若未提供，使用 (結案日或今天) - 報修日期 推導。",
      },
      {
        field: "是否結案",
        formula: "若空白，依 案件狀態=驗收完成/已報廢 或 驗收結果=通過且已有復役日期 推導。",
      },
      {
        field: "警示",
        formula: "若空白，優先判定需補替代裝備，其次判定已逾期。",
      },
    ],
  },
  consumableMaster: {
    sheetName: "Consumable_Master",
    label: "救護耗材主檔",
    primaryKey: "耗材編號",
    dateFields: ["建檔日期"],
    requiredFields: ["耗材編號", "品名", "類別", "單位", "安全庫存", "所屬單位", "存放位置"],
  },
  consumableInventory: {
    sheetName: "Consumable_Inventory",
    label: "救護耗材庫存",
    primaryKey: "庫存批號",
    foreignKey: "耗材編號",
    dateFields: ["到期日", "最近補貨日", "最近領用日"],
    requiredFields: ["耗材編號", "現有數量", "可用數量", "到期日"],
    derivedFields: [
      {
        field: "低庫存狀態",
        formula: "可用數量 <= 安全庫存 時判定為低庫存。",
      },
      {
        field: "到期狀態",
        formula: "到期日早於今天為已過期；30 天內為即將到期。",
      },
    ],
  },
  consumableRestock: {
    sheetName: "Consumable_Restock",
    label: "救護耗材補貨",
    primaryKey: "補貨單號",
    foreignKey: "耗材編號",
    dateFields: ["申請日期", "預計到貨日", "實際到貨日"],
    requiredFields: ["耗材編號", "申請日期", "申請數量", "補貨狀態"],
  },
  vehicleMaster: {
    sheetName: "Vehicle_Master",
    label: "車輛主檔",
    primaryKey: "車號",
    dateFields: ["掛牌日期", "最近保養日", "下次保養日", "保險到期日", "驗車到期日"],
    requiredFields: ["車號", "車種", "所屬單位", "目前狀態", "是否可用"],
  },
  vehicleMaintenance: {
    sheetName: "Vehicle_Maintenance",
    label: "車輛保養",
    primaryKey: "保養單號",
    foreignKey: "車號",
    dateFields: ["保養日期", "下次保養日", "建立日期"],
    requiredFields: ["車號", "保養日期", "保養類型", "保養狀態"],
  },
  vehicleRepair: {
    sheetName: "Vehicle_Repair",
    label: "車輛維修",
    primaryKey: "維修單號",
    foreignKey: "車號",
    dateFields: ["報修日期", "預估完成日", "實際完成日", "復役日期"],
    requiredFields: ["車號", "報修日期", "故障等級", "案件狀態"],
  },
};

export const statusDictionary = {
  equipmentStatus: {
    available: ["正常可用"],
    disabledKeywords: ["停用", "檢修", "送修", "異常"],
  },
  readinessStatus: {
    riskKeywords: ["降階", "缺裝"],
  },
  repairStatus: {
    open: ["異常待判定", "停用待送修", "已送修", "廠商檢修中", "待料中", "修復待驗收"],
    closed: ["驗收完成", "已報廢"],
  },
  acceptanceResult: {
    pending: ["待驗收"],
    pass: ["通過"],
    fail: ["不通過"],
  },
  booleanValues: {
    trueValues: ["是", "true", "yes", "y", "1"],
    falseValues: ["否", "false", "no", "n", "0", "不適用"],
  },
  consumableStatus: {
    normal: ["正常"],
    warning: ["低庫存", "即將到期"],
    danger: ["已過期", "停用"],
  },
  vehicleStatus: {
    available: ["可出勤", "待命中", "正常"],
    warning: ["保養中", "預約保養", "待料中"],
    danger: ["故障停用", "待修", "事故停用"],
  },
};

export const homepageKpiMapping = [
  {
    id: "totalEquipment",
    label: "總裝備數",
    source: "Equipment_Master",
    fields: ["裝備編號"],
    formula: "以裝備編號去重後計數。",
  },
  {
    id: "availableEquipment",
    label: "正常可用裝備數",
    source: "Equipment_Master + Repair_Control",
    fields: ["目前狀態", "裝備編號", "是否停用", "是否結案"],
    formula: "裝備目前狀態為正常可用，且沒有對應中的未結停用案件。",
  },
  {
    id: "disabledEquipment",
    label: "停用裝備數",
    source: "Equipment_Master + Repair_Control",
    fields: ["目前狀態", "戰備狀態", "裝備編號", "是否停用", "是否結案"],
    formula: "裝備主檔為停用/檢修/送修/降階/缺裝，或存在未結停用案件。",
  },
  {
    id: "openRepairs",
    label: "未結送修案件數",
    source: "Repair_Control",
    fields: ["是否結案", "案件狀態", "驗收結果", "復役日期"],
    formula: "是否結案為否；若欄位空白，依結案推導規則判定。",
  },
  {
    id: "overdueOpenRepairs",
    label: "逾期未結案件數",
    source: "Repair_Control",
    fields: ["預估完成日", "逾期天數", "是否結案"],
    formula: "未結案且逾期天數 > 0；若逾期天數空白則用預估完成日回推。",
  },
  {
    id: "readinessRiskRepairs",
    label: "影響戰備案件數",
    source: "Repair_Control",
    fields: ["是否影響戰備", "是否結案"],
    formula: "未結案且是否影響戰備 = 是。",
  },
  {
    id: "pendingAcceptanceRepairs",
    label: "待驗收案件數",
    source: "Repair_Control",
    fields: ["驗收結果", "案件狀態", "是否結案"],
    formula: "未結案且驗收結果 = 待驗收，或案件狀態仍在待驗收流程。",
  },
  {
    id: "averageRepairDays",
    label: "平均送修天數",
    source: "Repair_Control",
    fields: ["報修日期", "實際完成日", "復役日期", "送修天數"],
    formula: "優先使用送修天數；若空白則用 (結案日或今天) - 報修日期 推導後取平均。",
  },
];

export const adapterAssumptions = [
  "目前未能直接讀取 Notion 規格，欄位與公式先依公開 Google Sheets 模板與本地 XLSX 模板對齊。",
  "Repair_Control 的查詢欄位允許由 Equipment_Master 反查補值，確保首頁 KPI 與篩選器可正常運作。",
  "若 Google Sheets 已有公式結果，adapter 會優先使用工作表值；若沒有，才使用前端推導公式補齊。",
  "耗材與車輛目前尚未對應到公開 Google Sheets 工作表，因此先以建議 schema + mock data 實作頁面與 adapter。",
];
