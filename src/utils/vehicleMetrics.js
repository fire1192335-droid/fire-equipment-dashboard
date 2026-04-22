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

export const buildVehicleMetrics = ({ vehicles, vehicleMaintenances, vehicleRepairs }) => {
  const repairsByVehicle = new Map();
  const maintenanceByVehicle = new Map();

  vehicleRepairs.forEach((item) => {
    if (!repairsByVehicle.has(item.plateNumber)) {
      repairsByVehicle.set(item.plateNumber, []);
    }
    repairsByVehicle.get(item.plateNumber).push(item);
  });

  vehicleMaintenances.forEach((item) => {
    if (!maintenanceByVehicle.has(item.plateNumber)) {
      maintenanceByVehicle.set(item.plateNumber, []);
    }
    maintenanceByVehicle.get(item.plateNumber).push(item);
  });

  const today = new Date();
  const maintenanceWindow = new Date(today);
  maintenanceWindow.setDate(today.getDate() + 30);

  const registryRows = vehicles.map((vehicle) => {
    const repairs = repairsByVehicle.get(vehicle.plateNumber) ?? [];
    const maintenances = maintenanceByVehicle.get(vehicle.plateNumber) ?? [];
    const latestRepair =
      repairs.slice().sort((left, right) => (right.reportedDate?.getTime() ?? 0) - (left.reportedDate?.getTime() ?? 0))[0] ??
      null;
    const latestMaintenance =
      maintenances
        .slice()
        .sort((left, right) => (right.maintainedAt?.getTime() ?? 0) - (left.maintainedAt?.getTime() ?? 0))[0] ?? null;
    const maintenanceDelta = vehicle.nextMaintenanceDate
      ? diffDays(vehicle.nextMaintenanceDate, today)
      : null;
    const inspectionDelta = vehicle.inspectionExpiryDate
      ? diffDays(vehicle.inspectionExpiryDate, today)
      : null;

    return {
      ...vehicle,
      repairs,
      maintenances,
      latestRepair,
      latestMaintenance,
      maintenanceDelta,
      inspectionDelta,
      maintenanceOverdue: maintenanceDelta !== null && maintenanceDelta < 0,
      maintenanceDueSoon:
        maintenanceDelta !== null &&
        maintenanceDelta >= 0 &&
        vehicle.nextMaintenanceDate <= maintenanceWindow,
      inspectionDueSoon:
        inspectionDelta !== null &&
        inspectionDelta >= 0 &&
        vehicle.inspectionExpiryDate <= maintenanceWindow,
      inspectionExpired: inspectionDelta !== null && inspectionDelta < 0,
    };
  });

  const availableCount = registryRows.filter((item) => item.isAvailable).length;
  const availabilityRate = registryRows.length > 0 ? (availableCount / registryRows.length) * 100 : 100;
  const maintenanceAlertRows = registryRows
    .filter((item) => item.maintenanceOverdue || item.maintenanceDueSoon || item.inspectionDueSoon || item.inspectionExpired)
    .sort((left, right) => (left.nextMaintenanceDate?.getTime() ?? Number.MAX_SAFE_INTEGER) - (right.nextMaintenanceDate?.getTime() ?? Number.MAX_SAFE_INTEGER));
  const unavailableRows = registryRows
    .filter((item) => !item.isAvailable || item.currentStatus.includes("停用"))
    .sort((left, right) => (right.latestRepair?.reportedDate?.getTime() ?? 0) - (left.latestRepair?.reportedDate?.getTime() ?? 0));
  const repairRows = vehicleRepairs
    .slice()
    .sort((left, right) => (right.reportedDate?.getTime() ?? 0) - (left.reportedDate?.getTime() ?? 0));
  const highestRiskVehicle = unavailableRows[0] ?? null;
  const upcomingInspectionVehicle =
    maintenanceAlertRows
      .slice()
      .sort((left, right) => (left.inspectionExpiryDate?.getTime() ?? Number.MAX_SAFE_INTEGER) - (right.inspectionExpiryDate?.getTime() ?? Number.MAX_SAFE_INTEGER))[0] ??
    null;

  return {
    summary: {
      totalVehicles: registryRows.length,
      availableVehicles: availableCount,
      unavailableVehicles: registryRows.length - availableCount,
      availabilityRate,
      maintenanceDueSoonCount: registryRows.filter((item) => item.maintenanceDueSoon).length,
      maintenanceOverdueCount: registryRows.filter((item) => item.maintenanceOverdue).length,
      activeRepairCount: repairRows.filter((item) => !item.isClosed).length,
      inspectionAlertCount: registryRows.filter((item) => item.inspectionDueSoon || item.inspectionExpired).length,
    },
    operations: {
      highestRiskVehicle,
      upcomingInspectionVehicle,
    },
    charts: {
      statusDistribution: groupCounts(registryRows, (item) => item.currentStatus),
      typeDistribution: groupCounts(registryRows, (item) => item.type),
      unitDistribution: groupCounts(registryRows, (item) => item.unit),
      maintenanceDistribution: [
        { label: "保養逾期", value: registryRows.filter((item) => item.maintenanceOverdue).length },
        { label: "30 日內保養", value: registryRows.filter((item) => item.maintenanceDueSoon).length },
        {
          label: "排程正常",
          value: registryRows.filter((item) => !item.maintenanceOverdue && !item.maintenanceDueSoon).length,
        },
      ],
    },
    tables: {
      registryRows: registryRows.slice().sort((left, right) => Number(right.isAvailable) - Number(left.isAvailable)).slice(0, 20),
      unavailableRows: unavailableRows.slice(0, 12),
      maintenanceAlertRows: maintenanceAlertRows.slice(0, 12),
      repairRows: repairRows.slice(0, 12),
    },
  };
};
