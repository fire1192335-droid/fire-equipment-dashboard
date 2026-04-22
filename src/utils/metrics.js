import { appConfig, readinessRiskRules } from "../config/appConfig.js";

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
    .sort((left, right) => right[1] - left[1])
    .map(([label, value]) => ({ label, value }));
};

const groupDistinctEquipmentByUnit = (items) => {
  const map = new Map();

  items.forEach((item) => {
    const equipmentId = item.equipmentId ?? item.id;

    if (!item.unit || !equipmentId) {
      return;
    }

    if (!map.has(item.unit)) {
      map.set(item.unit, new Set());
    }

    map.get(item.unit).add(equipmentId);
  });

  return [...map.entries()]
    .map(([label, values]) => ({ label, value: values.size }))
    .sort((left, right) => right.value - left.value);
};

const groupAverage = (items, labelKey, valueKey) => {
  const buckets = new Map();

  items.forEach((item) => {
    const label = item[labelKey];
    const value = item[valueKey];
    if (!label || !value) {
      return;
    }

    if (!buckets.has(label)) {
      buckets.set(label, []);
    }

    buckets.get(label).push(value);
  });

  return [...buckets.entries()]
    .map(([label, values]) => ({ label, value: average(values) }))
    .sort((left, right) => right.value - left.value);
};

const formatMonthKey = (value) => {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
};

const buildMonthlyTrend = (items, keySelector) => {
  const buckets = new Map();

  items.forEach((item) => {
    const date = keySelector(item);
    if (!date) {
      return;
    }

    const bucketKey = formatMonthKey(date);
    buckets.set(bucketKey, (buckets.get(bucketKey) ?? 0) + 1);
  });

  return [...buckets.entries()]
    .sort((left, right) => left[0].localeCompare(right[0]))
    .map(([label, value]) => ({ label, value }));
};

const getLatestStatusByEquipment = (repairs) => {
  const latestMap = new Map();

  repairs.forEach((repair) => {
    const current = latestMap.get(repair.equipmentId);
    const currentTime = current?.reportedDate?.getTime() ?? 0;
    const nextTime = repair.reportedDate?.getTime() ?? 0;

    if (!current || nextTime >= currentTime) {
      latestMap.set(repair.equipmentId, repair);
    }
  });

  return latestMap;
};

const getRiskLevel = (score) => {
  if (score >= readinessRiskRules.scoreThresholds.dangerAtOrAbove) {
    return "danger";
  }

  if (score >= readinessRiskRules.scoreThresholds.warningAtOrAbove) {
    return "warning";
  }

  return "safe";
};

const getCoverageLevel = (rate) => {
  if (rate === null) {
    return "safe";
  }

  if (rate < readinessRiskRules.alternateCoverageThresholds.dangerBelow) {
    return "danger";
  }

  if (rate < readinessRiskRules.alternateCoverageThresholds.warningBelow) {
    return "warning";
  }

  return "safe";
};

const getCategoryMultiplier = (category) => {
  const matched = readinessRiskRules.categoryMultipliers.find(
    (item) => item.category === category,
  );

  return matched?.multiplier ?? readinessRiskRules.defaultCategoryMultiplier;
};

const getCategoryLabel = (category) => {
  const matched = readinessRiskRules.categoryMultipliers.find(
    (item) => item.category === category,
  );

  return matched?.label ?? category ?? "其他器材";
};

const scoreItemsByFactor = (items, metric) => {
  const factor = readinessRiskRules.scoringFactors.find((item) => item.metric === metric);

  if (!factor) {
    return 0;
  }

  return items.reduce(
    (total, item) => total + factor.weight * getCategoryMultiplier(item.category),
    0,
  );
};

const buildUnitReadinessBoard = ({ equipment, openRepairs }) => {
  const units = new Set([
    ...equipment.map((item) => item.unit),
    ...openRepairs.map((item) => item.unit),
  ]);

  return [...units]
    .filter(Boolean)
    .map((unit) => {
      const unitEquipment = equipment.filter((item) => item.unit === unit);
      const unitOpenRepairs = openRepairs.filter((item) => item.unit === unit);
      const disabledEquipmentItems = unitEquipment.filter((item) => item.isDisabled);
      const overdueItems = unitOpenRepairs.filter((item) => item.isOverdue);
      const readinessItems = unitOpenRepairs.filter((item) => item.isReadinessImpact);
      const noAlternateItems = unitOpenRepairs.filter(
        (item) => item.isReadinessImpact && !item.alternateReady,
      );
      const alternateReadyItems = unitOpenRepairs.filter(
        (item) => item.isReadinessImpact && item.alternateReady,
      );
      const alternateCoverageTotal = readinessItems.length;

      const weightedBreakdown = {
        readinessCount: scoreItemsByFactor(readinessItems, "readinessCount"),
        overdueCount: scoreItemsByFactor(overdueItems, "overdueCount"),
        noAlternateCount: scoreItemsByFactor(noAlternateItems, "noAlternateCount"),
        disabledEquipmentCount: scoreItemsByFactor(
          disabledEquipmentItems,
          "disabledEquipmentCount",
        ),
        openRepairs: scoreItemsByFactor(unitOpenRepairs, "openRepairs"),
      };

      const score = Object.values(weightedBreakdown).reduce(
        (total, value) => total + value,
        0,
      );

      return {
        unit,
        equipmentCount: unitEquipment.length,
        disabledEquipmentCount: disabledEquipmentItems.length,
        openRepairs: unitOpenRepairs.length,
        overdueCount: overdueItems.length,
        readinessCount: readinessItems.length,
        noAlternateCount: noAlternateItems.length,
        alternateReadyCount: alternateReadyItems.length,
        alternateCoverageTotal,
        alternateCoverageRate:
          alternateCoverageTotal > 0
            ? (alternateReadyItems.length / alternateCoverageTotal) * 100
            : null,
        score,
        weightedBreakdown,
        level: getRiskLevel(score),
        alternateCoverageLevel:
          alternateCoverageTotal > 0
            ? getCoverageLevel((alternateReadyItems.length / alternateCoverageTotal) * 100)
            : "safe",
      };
    })
    .sort(
      (left, right) =>
        right.score - left.score ||
        right.readinessCount - left.readinessCount ||
        right.overdueCount - left.overdueCount,
    )
    .slice(0, appConfig.maxRows.unitBoard);
};

const buildInspectionQueues = (equipment) => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const thresholdDate = new Date(today);
  thresholdDate.setDate(today.getDate() + readinessRiskRules.inspectionWindowDays);

  const sorted = equipment
    .filter((item) => item.nextInspectionDate)
    .map((item) => {
      const diffMs = item.nextInspectionDate.getTime() - today.getTime();
      const daysUntilInspection = Math.ceil(diffMs / (24 * 60 * 60 * 1000));

      return {
        ...item,
        daysUntilInspection,
        isInspectionOverdue: daysUntilInspection < 0,
        isInspectionDueSoon:
          daysUntilInspection >= 0 && item.nextInspectionDate <= thresholdDate,
      };
    })
    .sort((left, right) => left.nextInspectionDate - right.nextInspectionDate);

  return {
    inspectionDueSoonRows: sorted
      .filter((item) => item.isInspectionDueSoon || item.isInspectionOverdue)
      .slice(0, appConfig.maxRows.inspections),
    inspectionOverdueCount: sorted.filter((item) => item.isInspectionOverdue).length,
    inspectionDueSoonCount: sorted.filter((item) => item.isInspectionDueSoon).length,
  };
};

const buildActionQueue = ({
  overdueOpenRepairs,
  noAlternateCoverage,
  closureCandidateRepairs,
  inspectionDueSoonRows,
}) => {
  const queue = [];

  overdueOpenRepairs
    .slice(0, readinessRiskRules.actionQueueLimits.overdueCases)
    .forEach((item) => {
      queue.push({
        tone: "danger",
        title: `催辦逾期案件 ${item.caseId}`,
        detail: `${item.unit}｜${item.equipmentName} 已逾期 ${item.overdueDays} 天`,
      });
    });

  noAlternateCoverage
    .slice(0, readinessRiskRules.actionQueueLimits.noAlternateCases)
    .forEach((item) => {
      queue.push({
        tone: "danger",
        title: `補替代裝備 ${item.caseId}`,
        detail: `${item.unit}｜${item.equipmentName} 影響戰備但替代裝備未到位`,
      });
    });

  closureCandidateRepairs
    .slice(0, readinessRiskRules.actionQueueLimits.closureCandidates)
    .forEach((item) => {
      queue.push({
        tone: "warning",
        title: `安排結案確認 ${item.caseId}`,
        detail: `${item.unit}｜${item.equipmentName} 已驗收通過，可進行結案行政作業`,
      });
    });

  inspectionDueSoonRows
    .slice(0, readinessRiskRules.actionQueueLimits.inspections)
    .forEach((item) => {
      const stateLabel = item.isInspectionOverdue
        ? "已逾期檢查"
        : `${item.daysUntilInspection} 天內到期`;
      queue.push({
        tone: item.isInspectionOverdue ? "danger" : "info",
        title: `排定檢查 ${item.id}`,
        detail: `${item.unit}｜${item.name} ${stateLabel}`,
      });
    });

  return queue.slice(0, appConfig.maxRows.actionQueue);
};

export const buildDashboardMetrics = ({ equipment, repairs }) => {
  const openRepairs = repairs.filter((item) => !item.isClosed);
  const overdueOpenRepairs = openRepairs
    .filter((item) => item.isOverdue)
    .sort((left, right) => right.overdueDays - left.overdueDays);
  const readinessRiskRepairs = openRepairs.filter((item) => item.isReadinessImpact);
  const pendingAcceptanceRepairs = openRepairs.filter((item) => item.needsAcceptance);
  const closureCandidateRepairs = openRepairs.filter((item) => item.isClosureCandidate);
  const noAlternateCoverage = openRepairs.filter(
    (item) => item.isReadinessImpact && !item.alternateReady,
  );
  const alternateReadyRepairs = openRepairs.filter(
    (item) => item.isReadinessImpact && item.alternateReady,
  );
  const disabledEquipmentIds = new Set(
    openRepairs.filter((item) => item.isDisabled).map((item) => item.equipmentId),
  );

  const disabledEquipmentCount = equipment.filter(
    (item) => item.isDisabled || disabledEquipmentIds.has(item.id),
  ).length;
  const availableEquipmentCount = equipment.filter(
    (item) => item.isAvailable && !item.isDisabled && !disabledEquipmentIds.has(item.id),
  ).length;

  const averageRepairDays = average(
    repairs.filter((item) => item.repairDays > 0).map((item) => item.repairDays),
  );

  const latestByEquipment = getLatestStatusByEquipment(repairs);
  const repeatRepairRows = [...latestByEquipment.entries()]
    .map(([equipmentId, latestRepair]) => {
      const totalCount = repairs.filter((repair) => repair.equipmentId === equipmentId).length;

      return {
        equipmentId,
        equipmentName: latestRepair.equipmentName,
        unit: latestRepair.unit,
        category: latestRepair.category,
        latestStatus: latestRepair.caseStatus,
        lastReportedDate: latestRepair.reportedDate,
        count: totalCount,
        warning: latestRepair.warning,
      };
    })
    .filter((item) => item.count > 1)
    .sort(
      (left, right) =>
        right.count - left.count ||
        (right.lastReportedDate?.getTime() ?? 0) - (left.lastReportedDate?.getTime() ?? 0),
    )
    .slice(0, appConfig.maxRows.repeatRepairs);

  const unitReadinessBoard = buildUnitReadinessBoard({ equipment, openRepairs });
  const {
    inspectionDueSoonRows,
    inspectionOverdueCount,
    inspectionDueSoonCount,
  } = buildInspectionQueues(equipment);
  const longestOverdueCase = overdueOpenRepairs[0] ?? null;
  const highestRiskUnit = unitReadinessBoard[0] ?? null;
  const alternateCoverageTotal = readinessRiskRepairs.length;
  const alternateCoverageRate =
    alternateCoverageTotal > 0
      ? (alternateReadyRepairs.length / alternateCoverageTotal) * 100
      : null;
  const alternateCoverageLevel = getCoverageLevel(alternateCoverageRate);
  const actionQueue = buildActionQueue({
    overdueOpenRepairs,
    noAlternateCoverage,
    closureCandidateRepairs,
    inspectionDueSoonRows,
  });

  const activeRiskRules = {
    ...readinessRiskRules,
    categoryMultipliers: readinessRiskRules.categoryMultipliers.map((item) => ({
      ...item,
      resolvedLabel: getCategoryLabel(item.category),
    })),
  };

  return {
    summary: {
      totalEquipment: equipment.length,
      availableEquipment: availableEquipmentCount,
      disabledEquipment: disabledEquipmentCount,
      openRepairs: openRepairs.length,
      overdueOpenRepairs: overdueOpenRepairs.length,
      readinessRiskRepairs: readinessRiskRepairs.length,
      pendingAcceptanceRepairs: pendingAcceptanceRepairs.length,
      averageRepairDays,
    },
    operations: {
      highestRiskUnit,
      longestOverdueCase,
      noAlternateCoverageCount: noAlternateCoverage.length,
      alternateReadyCount: alternateReadyRepairs.length,
      alternateCoverageTotal,
      alternateCoverageRate,
      alternateCoverageLevel,
      closureCandidateCount: closureCandidateRepairs.length,
      inspectionOverdueCount,
      inspectionDueSoonCount,
      actionQueue,
      unitReadinessBoard,
      inspectionDueSoonRows,
      activeRiskRules,
    },
    charts: {
      caseStatusDistribution: groupCounts(repairs, (item) => item.caseStatus),
      categoryDistribution: groupCounts(equipment, (item) => item.category),
      disabledByUnit: groupDistinctEquipmentByUnit(
        equipment.filter((item) => item.isDisabled || disabledEquipmentIds.has(item.id)),
      ),
      openByUnit: groupCounts(openRepairs, (item) => item.unit),
      vendorAverageRepairDays: groupAverage(repairs, "vendor", "repairDays"),
      monthlyReportedTrend: buildMonthlyTrend(repairs, (item) => item.reportedDate),
      monthlyClosedTrend: buildMonthlyTrend(
        repairs.filter((item) => item.isClosed),
        (item) => item.closedDate,
      ),
    },
    tables: {
      overdueOpenRepairs: overdueOpenRepairs.slice(0, appConfig.maxRows.overdue),
      readinessRiskRepairs: readinessRiskRepairs
        .slice()
        .sort((left, right) => right.overdueDays - left.overdueDays)
        .slice(0, appConfig.maxRows.readiness),
      pendingAcceptanceRepairs: pendingAcceptanceRepairs
        .slice()
        .sort(
          (left, right) =>
            (right.reportedDate?.getTime() ?? 0) - (left.reportedDate?.getTime() ?? 0),
        )
        .slice(0, appConfig.maxRows.acceptance),
      repeatRepairRows,
      latestRepairs: repairs
        .slice()
        .sort(
          (left, right) =>
            (right.reportedDate?.getTime() ?? 0) - (left.reportedDate?.getTime() ?? 0),
        )
        .slice(0, appConfig.maxRows.latestRepairs),
    },
  };
};
