import { statusDictionary } from "../config/dataDictionary.js";

const emptyToNull = (value) => {
  if (value === undefined || value === null) {
    return null;
  }

  const trimmed = String(value).trim();
  return trimmed ? trimmed : null;
};

export const parseNumber = (value) => {
  const cleaned = emptyToNull(value);
  if (!cleaned) {
    return 0;
  }

  const numericValue = Number(String(cleaned).replace(/,/g, ""));
  return Number.isFinite(numericValue) ? numericValue : 0;
};

const parseNumberOrNull = (value) => {
  const cleaned = emptyToNull(value);
  if (!cleaned) {
    return null;
  }

  const numericValue = Number(String(cleaned).replace(/,/g, ""));
  return Number.isFinite(numericValue) ? numericValue : null;
};

export const parseDate = (value) => {
  const cleaned = emptyToNull(value);
  if (!cleaned) {
    return null;
  }

  const date = new Date(cleaned);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const parseYesNo = (value) => {
  const cleaned = emptyToNull(value);
  if (!cleaned) {
    return false;
  }

  return statusDictionary.booleanValues.trueValues.includes(cleaned.toLowerCase());
};

const parseYesNoOrNull = (value) => {
  const cleaned = emptyToNull(value);
  if (!cleaned) {
    return null;
  }

  const normalized = cleaned.toLowerCase();

  if (statusDictionary.booleanValues.trueValues.includes(normalized)) {
    return true;
  }

  if (statusDictionary.booleanValues.falseValues.includes(normalized)) {
    return false;
  }

  return null;
};

const includesAny = (value, keywords) => {
  const source = emptyToNull(value) ?? "";
  return keywords.some((keyword) => source.includes(keyword));
};

const startOfDay = (value) => {
  const date = new Date(value);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
};

const diffDays = (laterDate, earlierDate) => {
  if (!laterDate || !earlierDate) {
    return 0;
  }

  const dayMs = 24 * 60 * 60 * 1000;
  return Math.max(0, Math.round((startOfDay(laterDate) - startOfDay(earlierDate)) / dayMs));
};

const inferYearsInUse = (purchaseDate, today) => {
  if (!purchaseDate) {
    return 0;
  }

  return Math.max(0, today.getFullYear() - purchaseDate.getFullYear());
};

export const normalizeEquipmentRow = (row, context = {}) => {
  const today = context.today ?? new Date();
  const currentStatus = emptyToNull(row["目前狀態"]) ?? "未填";
  const readinessStatus = emptyToNull(row["戰備狀態"]) ?? "未填";
  const purchaseDate = parseDate(row["購置日期"]);

  return {
    id: emptyToNull(row["裝備編號"]),
    name: emptyToNull(row["器材名稱"]) ?? "未命名器材",
    category: emptyToNull(row["類別"]) ?? "未分類",
    brand: emptyToNull(row["廠牌"]) ?? "未填",
    model: emptyToNull(row["型號"]) ?? "未填",
    serialNumber: emptyToNull(row["序號"]) ?? "未填",
    unit: emptyToNull(row["所屬單位"]) ?? "未填單位",
    location: emptyToNull(row["配置位置"]) ?? "未填位置",
    owner: emptyToNull(row["責任人"]) ?? "未填責任人",
    purchaseDate,
    warrantyEndDate: parseDate(row["保固到期"]),
    currentStatus,
    readinessStatus,
    lastInspectionDate: parseDate(row["最近檢查日"]),
    nextInspectionDate: parseDate(row["下次檢查日"]),
    notes: emptyToNull(row["備註"]) ?? "",
    yearsInUse: parseNumberOrNull(row["使用年數"]) ?? inferYearsInUse(purchaseDate, today),
    isAvailable: statusDictionary.equipmentStatus.available.includes(currentStatus),
    isDisabled:
      includesAny(currentStatus, statusDictionary.equipmentStatus.disabledKeywords) ||
      includesAny(readinessStatus, statusDictionary.readinessStatus.riskKeywords),
  };
};

export const normalizeRepairRow = (row, context = {}) => {
  const today = context.today ?? new Date();
  const equipmentIndex = context.equipmentIndex ?? new Map();
  const rowNumber = context.rowNumber ?? 2;
  const equipmentId = emptyToNull(row["裝備編號"]);
  const equipment = equipmentId ? equipmentIndex.get(equipmentId) : null;
  const caseStatus = emptyToNull(row["案件狀態"]) ?? "未填狀態";
  const acceptanceResult = emptyToNull(row["驗收結果"]) ?? "未填";
  const reportedDate = parseDate(row["報修日期"]);
  const estimatedCompletionDate = parseDate(row["預估完成日"]);
  const actualCompletionDate = parseDate(row["實際完成日"]);
  const returnToServiceDate = parseDate(row["復役日期"]);
  const explicitClosed = parseYesNoOrNull(row["是否結案"]);
  const inferredClosed =
    statusDictionary.repairStatus.closed.includes(caseStatus) ||
    (acceptanceResult === "通過" && Boolean(returnToServiceDate));
  const isClosed = explicitClosed ?? inferredClosed;
  const explicitReadinessImpact = parseYesNoOrNull(row["是否影響戰備"]);
  const explicitDisabled = parseYesNoOrNull(row["是否停用"]);
  const alternateEquipmentId = emptyToNull(row["替代裝備編號"]) ?? "";
  const alternateReadyExplicit = parseYesNoOrNull(row["替代裝備是否到位"]);
  const isReadinessImpact =
    explicitReadinessImpact ??
    includesAny(equipment?.readinessStatus, statusDictionary.readinessStatus.riskKeywords);
  const isDisabled = explicitDisabled ?? equipment?.isDisabled ?? false;
  const alternateReady = isReadinessImpact
    ? (alternateReadyExplicit ?? Boolean(alternateEquipmentId))
    : false;
  const repairDays =
    parseNumberOrNull(row["送修天數"]) ??
    (reportedDate
      ? diffDays(actualCompletionDate ?? returnToServiceDate ?? today, reportedDate)
      : 0);
  const overdueDays =
    parseNumberOrNull(row["逾期天數"]) ??
    (!isClosed && estimatedCompletionDate ? diffDays(today, estimatedCompletionDate) : 0);
  const caseId =
    emptyToNull(row["案件編號"]) ??
    (reportedDate || equipmentId ? `SR-${Math.max(1, rowNumber - 1)}` : null);
  const warning =
    emptyToNull(row["警示"]) ??
    (equipmentId
      ? isDisabled && !alternateEquipmentId
        ? "需補替代裝備"
        : overdueDays > 0
          ? "已逾期"
          : ""
      : "");

  return {
    caseId,
    reportedDate,
    equipmentId: equipmentId ?? "未填裝備",
    equipmentName: emptyToNull(row["器材名稱"]) ?? equipment?.name ?? "未填名稱",
    category: emptyToNull(row["類別"]) ?? equipment?.category ?? "未分類",
    unit: emptyToNull(row["所屬單位"]) ?? equipment?.unit ?? "未填單位",
    location: emptyToNull(row["配置位置"]) ?? equipment?.location ?? "未填位置",
    owner: emptyToNull(row["責任人"]) ?? equipment?.owner ?? "未填責任人",
    faultLevel: emptyToNull(row["故障等級"]) ?? "未填",
    isDisabled,
    isReadinessImpact,
    alternateEquipmentId,
    alternateReady,
    caseStatus,
    reporter: emptyToNull(row["報修人"]) ?? "未填",
    vendor: emptyToNull(row["維修廠商"]) ?? "未指派",
    estimatedCompletionDate,
    actualCompletionDate,
    overdueDays,
    repairDays,
    repairCost: parseNumber(row["維修費用"]),
    acceptanceResult,
    returnToServiceDate,
    isClosed,
    symptom: emptyToNull(row["故障現象"]) ?? "未填",
    repairContent: emptyToNull(row["維修內容"]) ?? "未填",
    notes: emptyToNull(row["備註"]) ?? "",
    warning,
    hasAlert: Boolean(warning),
    isOverdue: !isClosed && overdueDays > 0,
    needsAcceptance:
      !isClosed &&
      (statusDictionary.acceptanceResult.pending.includes(acceptanceResult) ||
        caseStatus === "修復待驗收" ||
        caseStatus === "驗收完成"),
    isClosureCandidate:
      caseStatus === "驗收完成" &&
      statusDictionary.acceptanceResult.pass.includes(acceptanceResult) &&
      !isClosed,
    closedDate: actualCompletionDate ?? returnToServiceDate,
  };
};

export const normalizeConsumableMasterRow = (row) => ({
  id: emptyToNull(row["耗材編號"]),
  name: emptyToNull(row["品名"]) ?? "未命名耗材",
  category: emptyToNull(row["類別"]) ?? "未分類",
  spec: emptyToNull(row["規格"]) ?? "未填",
  unitName: emptyToNull(row["單位"]) ?? "件",
  safetyStock: parseNumber(row["安全庫存"]),
  unit: emptyToNull(row["所屬單位"]) ?? "未填單位",
  location: emptyToNull(row["存放位置"]) ?? "未填位置",
  owner: emptyToNull(row["管理人"]) ?? "未填",
  createdDate: parseDate(row["建檔日期"]),
  notes: emptyToNull(row["備註"]) ?? "",
});

export const normalizeConsumableInventoryRow = (row, context = {}) => {
  const masterIndex = context.consumableMasterIndex ?? new Map();
  const consumableId = emptyToNull(row["耗材編號"]);
  const master = consumableId ? masterIndex.get(consumableId) : null;
  const today = context.today ?? new Date();
  const expiryDate = parseDate(row["到期日"]);
  const expiryDelta = expiryDate ? diffDays(expiryDate, today) : null;
  const availableQuantity = parseNumber(row["可用數量"] ?? row["現有數量"]);
  const safetyStock = master?.safetyStock ?? 0;

  return {
    batchId: emptyToNull(row["庫存批號"]) ?? `${consumableId ?? "UNK"}-BATCH`,
    consumableId: consumableId ?? "未填耗材",
    name: master?.name ?? "未命名耗材",
    category: master?.category ?? "未分類",
    spec: master?.spec ?? "未填",
    unitName: master?.unitName ?? "件",
    unit: master?.unit ?? "未填單位",
    location: master?.location ?? "未填位置",
    owner: master?.owner ?? "未填",
    quantity: parseNumber(row["現有數量"]),
    availableQuantity,
    safetyStock,
    expiryDate,
    expiryDelta,
    lastRestockDate: parseDate(row["最近補貨日"]),
    lastUsedDate: parseDate(row["最近領用日"]),
    status: emptyToNull(row["狀態"]) ?? "正常",
    notes: emptyToNull(row["備註"]) ?? "",
    isLowStock: availableQuantity <= safetyStock,
    isExpired: expiryDelta !== null && expiryDelta < 0,
    isExpiringSoon: expiryDelta !== null && expiryDelta >= 0 && expiryDelta <= 30,
  };
};

export const normalizeConsumableRestockRow = (row, context = {}) => {
  const masterIndex = context.consumableMasterIndex ?? new Map();
  const consumableId = emptyToNull(row["耗材編號"]);
  const master = consumableId ? masterIndex.get(consumableId) : null;

  return {
    requestId: emptyToNull(row["補貨單號"]),
    consumableId: consumableId ?? "未填耗材",
    name: master?.name ?? "未命名耗材",
    category: master?.category ?? "未分類",
    unit: master?.unit ?? "未填單位",
    requestedAt: parseDate(row["申請日期"]),
    quantity: parseNumber(row["申請數量"]),
    status: emptyToNull(row["補貨狀態"]) ?? "待處理",
    eta: parseDate(row["預計到貨日"]),
    receivedAt: parseDate(row["實際到貨日"]),
    requester: emptyToNull(row["申請人"]) ?? "未填",
    notes: emptyToNull(row["備註"]) ?? "",
  };
};

export const normalizeVehicleMasterRow = (row) => ({
  plateNumber: emptyToNull(row["車號"]),
  type: emptyToNull(row["車種"]) ?? "未分類",
  name: emptyToNull(row["車輛名稱"]) ?? "未命名車輛",
  unit: emptyToNull(row["所屬單位"]) ?? "未填單位",
  owner: emptyToNull(row["保管人"]) ?? "未填",
  registrationDate: parseDate(row["掛牌日期"]),
  currentStatus: emptyToNull(row["目前狀態"]) ?? "未填",
  isAvailable:
    parseYesNoOrNull(row["是否可用"]) ??
    statusDictionary.vehicleStatus.available.includes(emptyToNull(row["目前狀態"]) ?? ""),
  lastMaintenanceDate: parseDate(row["最近保養日"]),
  nextMaintenanceDate: parseDate(row["下次保養日"]),
  insuranceExpiryDate: parseDate(row["保險到期日"]),
  inspectionExpiryDate: parseDate(row["驗車到期日"]),
  mileage: parseNumber(row["里程數"]),
  notes: emptyToNull(row["備註"]) ?? "",
});

export const normalizeVehicleMaintenanceRow = (row, context = {}) => {
  const vehicleIndex = context.vehicleIndex ?? new Map();
  const plateNumber = emptyToNull(row["車號"]);
  const vehicle = plateNumber ? vehicleIndex.get(plateNumber) : null;

  return {
    recordId: emptyToNull(row["保養單號"]),
    plateNumber: plateNumber ?? "未填車號",
    vehicleName: vehicle?.name ?? "未命名車輛",
    vehicleType: vehicle?.type ?? "未分類",
    unit: vehicle?.unit ?? "未填單位",
    maintainedAt: parseDate(row["保養日期"]),
    maintenanceType: emptyToNull(row["保養類型"]) ?? "未填",
    status: emptyToNull(row["保養狀態"]) ?? "未填",
    nextMaintenanceDate: parseDate(row["下次保養日"]),
    vendor: emptyToNull(row["維保廠商"]) ?? "未填",
    cost: parseNumber(row["保養費用"]),
    createdAt: parseDate(row["建立日期"]),
    notes: emptyToNull(row["備註"]) ?? "",
  };
};

export const normalizeVehicleRepairRow = (row, context = {}) => {
  const vehicleIndex = context.vehicleIndex ?? new Map();
  const today = context.today ?? new Date();
  const plateNumber = emptyToNull(row["車號"]);
  const vehicle = plateNumber ? vehicleIndex.get(plateNumber) : null;
  const reportedDate = parseDate(row["報修日期"]);
  const estimatedCompletionDate = parseDate(row["預估完成日"]);
  const actualCompletionDate = parseDate(row["實際完成日"]);
  const returnToServiceDate = parseDate(row["復役日期"]);
  const isAvailable = parseYesNoOrNull(row["是否可用"]);
  const isClosed = Boolean(actualCompletionDate || returnToServiceDate);

  return {
    recordId: emptyToNull(row["維修單號"]),
    plateNumber: plateNumber ?? "未填車號",
    vehicleName: vehicle?.name ?? "未命名車輛",
    vehicleType: vehicle?.type ?? "未分類",
    unit: vehicle?.unit ?? "未填單位",
    reportedDate,
    faultLevel: emptyToNull(row["故障等級"]) ?? "未填",
    caseStatus: emptyToNull(row["案件狀態"]) ?? "未填",
    isAvailable: isAvailable ?? vehicle?.isAvailable ?? false,
    estimatedCompletionDate,
    actualCompletionDate,
    returnToServiceDate,
    vendor: emptyToNull(row["維修廠商"]) ?? "未填",
    symptom: emptyToNull(row["故障描述"]) ?? "未填",
    notes: emptyToNull(row["備註"]) ?? "",
    isClosed,
    overdueDays:
      !isClosed && estimatedCompletionDate ? diffDays(today, estimatedCompletionDate) : 0,
  };
};
