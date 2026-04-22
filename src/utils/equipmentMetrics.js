import { readinessRiskRules } from "../config/appConfig.js";

const average = (values) => {
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((total, value) => total + value, 0) / values.length;
};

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

const sortByDateAsc = (left, right, selector) =>
  (selector(left)?.getTime() ?? Number.MAX_SAFE_INTEGER) -
  (selector(right)?.getTime() ?? Number.MAX_SAFE_INTEGER);

const sortByDateDesc = (left, right, selector) =>
  (selector(right)?.getTime() ?? 0) - (selector(left)?.getTime() ?? 0);

const buildEquipmentRows = ({ equipment, repairs }) => {
  const repairsByEquipment = new Map();
  const openRepairsByEquipment = new Map();

  repairs.forEach((repair) => {
    if (!repair.equipmentId) {
      return;
    }

    if (!repairsByEquipment.has(repair.equipmentId)) {
      repairsByEquipment.set(repair.equipmentId, []);
    }

    repairsByEquipment.get(repair.equipmentId).push(repair);

    if (!repair.isClosed) {
      if (!openRepairsByEquipment.has(repair.equipmentId)) {
        openRepairsByEquipment.set(repair.equipmentId, []);
      }

      openRepairsByEquipment.get(repair.equipmentId).push(repair);
    }
  });

  const today = new Date();
  const inspectionThreshold = new Date(today);
  inspectionThreshold.setDate(today.getDate() + readinessRiskRules.inspectionWindowDays);
  const warrantyThreshold = new Date(today);
  warrantyThreshold.setDate(today.getDate() + 90);

  return equipment.map((item) => {
    const linkedRepairs = repairsByEquipment.get(item.id) ?? [];
    const linkedOpenRepairs = openRepairsByEquipment.get(item.id) ?? [];
    const latestRepair = linkedRepairs
      .slice()
      .sort((left, right) => sortByDateDesc(left, right, (entry) => entry.reportedDate))[0] ?? null;
    const latestOpenRepair = linkedOpenRepairs
      .slice()
      .sort((left, right) => sortByDateDesc(left, right, (entry) => entry.reportedDate))[0] ?? null;
    const inspectionDelta = item.nextInspectionDate
      ? diffDays(item.nextInspectionDate, today)
      : null;
    const warrantyDelta = item.warrantyEndDate ? diffDays(item.warrantyEndDate, today) : null;
    const hasReadinessRisk = item.isDisabled || linkedOpenRepairs.some((repair) => repair.isReadinessImpact);
    const inspectionStatus =
      inspectionDelta === null
        ? "未排檢"
        : inspectionDelta < 0
          ? "已逾期"
          : item.nextInspectionDate <= inspectionThreshold
            ? "30日內到期"
            : "正常";
    const warrantyStatus =
      warrantyDelta === null
        ? "未填"
        : warrantyDelta < 0
          ? "已過保"
          : item.warrantyEndDate <= warrantyThreshold
            ? "90日內到期"
            : "保固中";

    return {
      ...item,
      linkedRepairs,
      linkedOpenRepairs,
      latestRepair,
      latestOpenRepair,
      repairCount: linkedRepairs.length,
      openRepairCount: linkedOpenRepairs.length,
      averageRepairDays: average(linkedRepairs.map((repair) => repair.repairDays).filter(Boolean)),
      inspectionDelta,
      inspectionStatus,
      inspectionOverdue: inspectionDelta !== null && inspectionDelta < 0,
      inspectionDueSoon:
        inspectionDelta !== null &&
        inspectionDelta >= 0 &&
        item.nextInspectionDate <= inspectionThreshold,
      warrantyDelta,
      warrantyStatus,
      warrantyExpired: warrantyDelta !== null && warrantyDelta < 0,
      warrantyExpiringSoon:
        warrantyDelta !== null &&
        warrantyDelta >= 0 &&
        item.warrantyEndDate <= warrantyThreshold,
      hasReadinessRisk,
    };
  });
};

const buildUnitBurden = (equipmentRows) =>
  [...new Set(equipmentRows.map((item) => item.unit))]
    .filter(Boolean)
    .map((unit) => {
      const unitRows = equipmentRows.filter((item) => item.unit === unit);
      const disabledCount = unitRows.filter((item) => item.isDisabled).length;
      const readinessRiskCount = unitRows.filter((item) => item.hasReadinessRisk).length;
      const inspectionOverdueCount = unitRows.filter((item) => item.inspectionOverdue).length;
      const openRepairCount = unitRows.reduce((sum, item) => sum + item.openRepairCount, 0);
      const score = disabledCount * 3 + readinessRiskCount * 3 + inspectionOverdueCount * 2 + openRepairCount;

      return {
        unit,
        equipmentCount: unitRows.length,
        disabledCount,
        readinessRiskCount,
        inspectionOverdueCount,
        openRepairCount,
        score,
      };
    })
    .sort((left, right) => right.score - left.score || right.disabledCount - left.disabledCount);

export const buildEquipmentManagementMetrics = ({ equipment, repairs }) => {
  const equipmentRows = buildEquipmentRows({ equipment, repairs });
  const inspectionTrackedRows = equipmentRows.filter((item) => item.inspectionDelta !== null);
  const availableEquipmentCount = equipmentRows.filter(
    (item) => item.isAvailable && !item.isDisabled,
  ).length;
  const operationalRate =
    equipmentRows.length > 0 ? (availableEquipmentCount / equipmentRows.length) * 100 : 0;
  const maintenanceComplianceRate =
    inspectionTrackedRows.length > 0
      ? (inspectionTrackedRows.filter((item) => !item.inspectionOverdue).length /
          inspectionTrackedRows.length) *
        100
      : 100;
  const disabledRows = equipmentRows
    .filter((item) => item.isDisabled || item.openRepairCount > 0)
    .sort((left, right) => right.openRepairCount - left.openRepairCount || left.unit.localeCompare(right.unit, "zh-Hant"));
  const inspectionAlertRows = equipmentRows
    .filter((item) => item.inspectionOverdue || item.inspectionDueSoon)
    .sort((left, right) => sortByDateAsc(left, right, (entry) => entry.nextInspectionDate));
  const warrantyAlertRows = equipmentRows
    .filter((item) => item.warrantyExpired || item.warrantyExpiringSoon)
    .sort((left, right) => sortByDateAsc(left, right, (entry) => entry.warrantyEndDate));
  const repairHotspotRows = equipmentRows
    .filter((item) => item.repairCount > 0)
    .sort(
      (left, right) =>
        right.repairCount - left.repairCount ||
        right.openRepairCount - left.openRepairCount ||
        sortByDateDesc(left, right, (entry) => entry.latestRepair?.reportedDate),
    );
  const unitBurdenRows = buildUnitBurden(equipmentRows);
  const categoryBurdenRows = groupCounts(equipmentRows, (item) => item.category);
  const highestBurdenUnit = unitBurdenRows[0] ?? null;
  const highestRepairHotspot = repairHotspotRows[0] ?? null;
  const categoryWithMostRisk = categoryBurdenRows[0] ?? null;

  return {
    summary: {
      totalEquipment: equipmentRows.length,
      availableEquipment: availableEquipmentCount,
      disabledEquipment: equipmentRows.filter((item) => item.isDisabled).length,
      readinessRiskEquipment: equipmentRows.filter((item) => item.hasReadinessRisk).length,
      inspectionDueSoonCount: equipmentRows.filter((item) => item.inspectionDueSoon).length,
      inspectionOverdueCount: equipmentRows.filter((item) => item.inspectionOverdue).length,
      warrantyExpiringCount: equipmentRows.filter((item) => item.warrantyExpiringSoon).length,
      repairHotspotCount: repairHotspotRows.filter((item) => item.repairCount > 1).length,
      operationalRate,
      maintenanceComplianceRate,
    },
    operations: {
      highestBurdenUnit,
      highestRepairHotspot,
      categoryWithMostRisk,
      overdueMaintenanceLeader: inspectionAlertRows[0] ?? null,
      expiredWarrantyLeader: warrantyAlertRows[0] ?? null,
    },
    charts: {
      currentStatusDistribution: groupCounts(equipmentRows, (item) => item.currentStatus),
      readinessStatusDistribution: groupCounts(equipmentRows, (item) => item.readinessStatus),
      categoryDistribution: categoryBurdenRows,
      unitDistribution: groupCounts(equipmentRows, (item) => item.unit),
      inspectionStatusDistribution: groupCounts(equipmentRows, (item) => item.inspectionStatus),
    },
    tables: {
      registryRows: equipmentRows
        .slice()
        .sort(
          (left, right) =>
            right.hasReadinessRisk - left.hasReadinessRisk ||
            right.openRepairCount - left.openRepairCount ||
            left.unit.localeCompare(right.unit, "zh-Hant"),
        )
        .slice(0, 20),
      disabledRows: disabledRows.slice(0, 12),
      inspectionAlertRows: inspectionAlertRows.slice(0, 12),
      warrantyAlertRows: warrantyAlertRows.slice(0, 12),
      repairHotspotRows: repairHotspotRows.slice(0, 12),
      unitBurdenRows: unitBurdenRows.slice(0, 10),
    },
  };
};
