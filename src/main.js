import "./styles/main.css";

import {
  collectFilters,
  createDashboardShell,
  renderFilterControls,
  renderKpis,
  renderOperations,
  renderPageState,
  renderSourceState,
} from "./components/dashboard.js";
import { renderConsumableManagement } from "./components/consumables.js";
import { renderEquipmentManagement } from "./components/equipment.js";
import { renderTables } from "./components/tables.js";
import { renderVehicleManagement } from "./components/vehicles.js";
import { loadDashboardData } from "./data/dataService.js";
import { buildConsumableMetrics } from "./utils/consumableMetrics.js";
import { applyFilters, buildFilterOptions, createInitialFilters } from "./utils/filters.js";
import { buildDashboardMetrics } from "./utils/metrics.js";
import { buildEquipmentManagementMetrics } from "./utils/equipmentMetrics.js";
import { buildVehicleMetrics } from "./utils/vehicleMetrics.js";
import {
  renderCharts,
  renderConsumableCharts,
  renderEquipmentCharts,
  renderVehicleCharts,
} from "./utils/charts.js";

const appElement = document.querySelector("#app");

const showLoading = () => {
  appElement.innerHTML = `
    <main class="loading-screen">
      <div class="loading-card">
        <p class="eyebrow">消防單位裝備管制</p>
        <h1>資料載入中</h1>
        <p>正在整理裝備主檔與送修案件資料，請稍候。</p>
      </div>
    </main>
  `;
};

const showError = (error) => {
  appElement.innerHTML = `
    <main class="loading-screen">
      <div class="loading-card error-card">
        <p class="eyebrow">載入失敗</p>
        <h1>暫時無法建立儀表板</h1>
        <p>${error instanceof Error ? error.message : String(error)}</p>
      </div>
    </main>
  `;
};

const formatDateForInput = (date) => {
  const localDate = new Date(date);
  localDate.setMinutes(localDate.getMinutes() - localDate.getTimezoneOffset());
  return localDate.toISOString().slice(0, 10);
};

const resolveDatePreset = (preset) => {
  const today = new Date();
  const endDate = formatDateForInput(today);

  if (preset === "all") {
    return { startDate: "", endDate: "", preset };
  }

  if (preset === "month") {
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    return {
      startDate: formatDateForInput(monthStart),
      endDate,
      preset,
    };
  }

  const days = preset === "7d" ? 6 : 29;
  const startDate = new Date(today);
  startDate.setDate(today.getDate() - days);

  return {
    startDate: formatDateForInput(startDate),
    endDate,
    preset,
  };
};

const resolveRecommendedUnit = (data, filters, options) => {
  const scopedFilters = {
    ...filters,
    unit: "全部",
  };
  const metrics = buildDashboardMetrics(applyFilters(data, scopedFilters));
  return metrics.operations.highestRiskUnit?.unit ?? options.units[0] ?? "全部";
};

const main = async () => {
  showLoading();

  try {
    const data = await loadDashboardData();
    const refs = createDashboardShell(appElement);
    const options = buildFilterOptions(data);
    const state = {
      filters: createInitialFilters(),
      activePreset: "all",
      viewMode: "battalion",
      activePage: "overview",
    };

    const rerender = () => {
      const filteredData = applyFilters(data, state.filters);
      const metrics = buildDashboardMetrics(filteredData);
      const equipmentMetrics = buildEquipmentManagementMetrics(filteredData);
      const consumableMetrics = buildConsumableMetrics(filteredData);
      const vehicleMetrics = buildVehicleMetrics(filteredData);

      renderSourceState(refs, data);
      renderPageState(refs, state.activePage);
      renderFilterControls(refs, options, state.filters, state.activePreset, state.viewMode);
      renderKpis(refs, metrics.summary);
      renderOperations(refs, metrics.operations, state.viewMode, state.filters.unit);
      renderCharts(refs.charts, metrics.charts);
      renderTables(refs.tables, metrics.tables);
      renderEquipmentManagement(refs, equipmentMetrics);
      renderEquipmentCharts(refs.equipment.charts, equipmentMetrics.charts);
      renderConsumableManagement(refs, consumableMetrics);
      renderConsumableCharts(refs.consumables.charts, consumableMetrics.charts);
      renderVehicleManagement(refs, vehicleMetrics);
      renderVehicleCharts(refs.vehicles.charts, vehicleMetrics.charts);
    };

    refs.filtersForm.addEventListener("change", () => {
      state.filters = collectFilters(refs);
      state.activePreset = "custom";

      if (state.viewMode === "squad" && state.filters.unit === "全部") {
        state.filters = {
          ...state.filters,
          unit: resolveRecommendedUnit(data, state.filters, options),
        };
      }

      rerender();
    });

    refs.resetButton.addEventListener("click", () => {
      state.filters = createInitialFilters();
      state.activePreset = "all";
      state.viewMode = "battalion";
      rerender();
    });

    refs.quickPresetButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const nextState = resolveDatePreset(button.dataset.preset);
        state.filters = {
          ...state.filters,
          startDate: nextState.startDate,
          endDate: nextState.endDate,
        };
        state.activePreset = nextState.preset;

        if (state.viewMode === "squad" && state.filters.unit === "全部") {
          state.filters = {
            ...state.filters,
            unit: resolveRecommendedUnit(data, state.filters, options),
          };
        }

        rerender();
      });
    });

    refs.viewModeButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const nextViewMode = button.dataset.viewMode;
        state.viewMode = nextViewMode;

        if (nextViewMode === "battalion") {
          state.filters = {
            ...state.filters,
            unit: "全部",
          };
        } else {
          state.filters = {
            ...state.filters,
            unit:
              state.filters.unit !== "全部"
                ? state.filters.unit
                : resolveRecommendedUnit(data, state.filters, options),
          };
        }

        rerender();
      });
    });

    refs.pageButtons.forEach((button) => {
      button.addEventListener("click", () => {
        state.activePage = button.dataset.page;
        rerender();
      });
    });

    rerender();
  } catch (error) {
    showError(error);
  }
};

main();
