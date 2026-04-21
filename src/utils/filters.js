import { filterDefaults } from "../config/appConfig.js";

const ALL = "全部";

const uniqueSorted = (values) =>
  [...new Set(values.filter(Boolean))].sort((left, right) =>
    left.localeCompare(right, "zh-Hant"),
  );

export const createInitialFilters = () => ({ ...filterDefaults });

export const buildFilterOptions = ({ equipment, repairs }) => ({
  units: uniqueSorted([
    ...equipment.map((item) => item.unit),
    ...repairs.map((item) => item.unit),
  ]),
  categories: uniqueSorted([
    ...equipment.map((item) => item.category),
    ...repairs.map((item) => item.category),
  ]),
  faultLevels: uniqueSorted(repairs.map((item) => item.faultLevel)),
  caseStatuses: uniqueSorted(repairs.map((item) => item.caseStatus)),
  vendors: uniqueSorted(repairs.map((item) => item.vendor)),
});

const matchesOption = (value, selectedValue) =>
  selectedValue === ALL || value === selectedValue;

const matchesToggle = (flag, selectedValue) => {
  if (selectedValue === ALL) {
    return true;
  }

  return selectedValue === "是" ? flag : !flag;
};

const withinDateRange = (value, startDate, endDate) => {
  if (!startDate && !endDate) {
    return true;
  }

  if (!value) {
    return false;
  }

  const timestamp = value.getTime();
  const startTimestamp = startDate ? new Date(startDate).getTime() : null;
  const endTimestamp = endDate ? new Date(endDate).getTime() : null;

  if (startTimestamp && timestamp < startTimestamp) {
    return false;
  }

  if (endTimestamp) {
    const inclusiveEnd = endTimestamp + 24 * 60 * 60 * 1000 - 1;
    if (timestamp > inclusiveEnd) {
      return false;
    }
  }

  return true;
};

export const applyFilters = ({ equipment, repairs }, filters) => {
  const filteredEquipment = equipment.filter(
    (item) =>
      matchesOption(item.unit, filters.unit) &&
      matchesOption(item.category, filters.category),
  );

  const filteredRepairs = repairs.filter((item) => {
    const dateSource = item.reportedDate ?? item.estimatedCompletionDate;

    return (
      withinDateRange(dateSource, filters.startDate, filters.endDate) &&
      matchesOption(item.unit, filters.unit) &&
      matchesOption(item.category, filters.category) &&
      matchesOption(item.faultLevel, filters.faultLevel) &&
      matchesOption(item.caseStatus, filters.caseStatus) &&
      matchesOption(item.vendor, filters.vendor) &&
      matchesToggle(item.isReadinessImpact, filters.readinessImpact) &&
      matchesToggle(item.isDisabled, filters.disabled)
    );
  });

  return {
    equipment: filteredEquipment,
    repairs: filteredRepairs,
  };
};
