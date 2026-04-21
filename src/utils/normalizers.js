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

  return ["是", "true", "yes", "y", "1"].includes(cleaned.toLowerCase());
};

const includesAny = (value, keywords) => {
  const source = emptyToNull(value) ?? "";
  return keywords.some((keyword) => source.includes(keyword));
};

export const normalizeEquipmentRow = (row) => {
  const currentStatus = emptyToNull(row["目前狀態"]) ?? "未填";
  const readinessStatus = emptyToNull(row["戰備狀態"]) ?? "未填";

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
    purchaseDate: parseDate(row["購置日期"]),
    warrantyEndDate: parseDate(row["保固到期"]),
    currentStatus,
    readinessStatus,
    lastInspectionDate: parseDate(row["最近檢查日"]),
    nextInspectionDate: parseDate(row["下次檢查日"]),
    notes: emptyToNull(row["備註"]) ?? "",
    yearsInUse: parseNumber(row["使用年數"]),
    isAvailable: currentStatus === "正常可用",
    isDisabled:
      includesAny(currentStatus, ["停用", "檢修", "送修"]) ||
      includesAny(readinessStatus, ["降階", "缺裝"]),
  };
};

export const normalizeRepairRow = (row) => {
  const caseStatus = emptyToNull(row["案件狀態"]) ?? "未填狀態";
  const acceptanceResult = emptyToNull(row["驗收結果"]) ?? "未填";
  const isClosed = parseYesNo(row["是否結案"]);
  const estimatedCompletionDate = parseDate(row["預估完成日"]);
  const actualCompletionDate = parseDate(row["實際完成日"]);
  const returnToServiceDate = parseDate(row["復役日期"]);
  const overdueDays = parseNumber(row["逾期天數"]);
  const repairDays = parseNumber(row["送修天數"]);
  const warning = emptyToNull(row["警示"]);

  return {
    caseId: emptyToNull(row["案件編號"]),
    reportedDate: parseDate(row["報修日期"]),
    equipmentId: emptyToNull(row["裝備編號"]) ?? "未填裝備",
    equipmentName: emptyToNull(row["器材名稱"]) ?? "未填名稱",
    category: emptyToNull(row["類別"]) ?? "未分類",
    unit: emptyToNull(row["所屬單位"]) ?? "未填單位",
    location: emptyToNull(row["配置位置"]) ?? "未填位置",
    owner: emptyToNull(row["責任人"]) ?? "未填責任人",
    faultLevel: emptyToNull(row["故障等級"]) ?? "未填",
    isDisabled: parseYesNo(row["是否停用"]),
    isReadinessImpact: parseYesNo(row["是否影響戰備"]),
    alternateEquipmentId: emptyToNull(row["替代裝備編號"]) ?? "",
    alternateReady: parseYesNo(row["替代裝備是否到位"]),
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
      (acceptanceResult === "待驗收" ||
        caseStatus === "修復待驗收" ||
        caseStatus === "驗收完成"),
    isClosureCandidate:
      caseStatus === "驗收完成" && acceptanceResult === "通過" && !isClosed,
    closedDate: actualCompletionDate ?? returnToServiceDate,
  };
};
