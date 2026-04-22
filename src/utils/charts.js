import { Chart, registerables } from "chart.js";

import { appConfig } from "../config/appConfig.js";

Chart.register(...registerables);

const chartStore = new Map();

const palette = Object.values(appConfig.chartPalette);

const resolveColors = (count) =>
  Array.from({ length: count }, (_, index) => palette[index % palette.length]);

const getOrCreateChart = (canvas, config) => {
  const existingChart = chartStore.get(canvas);

  if (existingChart) {
    existingChart.destroy();
  }

  const nextChart = new Chart(canvas, config);
  chartStore.set(canvas, nextChart);
  return nextChart;
};

const makeBarChart = (canvas, title, rows, horizontal = false) =>
  getOrCreateChart(canvas, {
    type: "bar",
    data: {
      labels: rows.map((item) => item.label),
      datasets: [
        {
          label: title,
          data: rows.map((item) => item.value),
          backgroundColor: resolveColors(rows.length),
          borderRadius: 10,
          maxBarThickness: 28,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: horizontal ? "y" : "x",
      plugins: {
        legend: { display: false },
        title: { display: false },
      },
      scales: {
        x: {
          ticks: { color: "#516370" },
          grid: { color: "rgba(111, 129, 143, 0.14)" },
        },
        y: {
          beginAtZero: true,
          ticks: { color: "#516370", precision: 0 },
          grid: { color: "rgba(111, 129, 143, 0.14)" },
        },
      },
    },
  });

const makeLineChart = (canvas, title, rows, color) =>
  getOrCreateChart(canvas, {
    type: "line",
    data: {
      labels: rows.map((item) => item.label),
      datasets: [
        {
          label: title,
          data: rows.map((item) => item.value),
          borderColor: color,
          backgroundColor: `${color}22`,
          fill: true,
          tension: 0.35,
          pointRadius: 4,
          pointHoverRadius: 5,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
      },
      scales: {
        x: {
          ticks: { color: "#516370" },
          grid: { color: "rgba(111, 129, 143, 0.14)" },
        },
        y: {
          beginAtZero: true,
          ticks: { color: "#516370", precision: 0 },
          grid: { color: "rgba(111, 129, 143, 0.14)" },
        },
      },
    },
  });

const makeDoughnutChart = (canvas, title, rows) =>
  getOrCreateChart(canvas, {
    type: "doughnut",
    data: {
      labels: rows.map((item) => item.label),
      datasets: [
        {
          label: title,
          data: rows.map((item) => item.value),
          backgroundColor: resolveColors(rows.length),
          borderWidth: 0,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "68%",
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            boxWidth: 12,
            color: "#516370",
          },
        },
      },
    },
  });

export const renderCharts = (refs, chartData) => {
  makeDoughnutChart(refs.caseStatusChart, "案件狀態分布", chartData.caseStatusDistribution);
  makeBarChart(refs.categoryChart, "器材類別數量分布", chartData.categoryDistribution);
  makeBarChart(refs.disabledUnitChart, "各分隊停用件數", chartData.disabledByUnit, true);
  makeBarChart(refs.openUnitChart, "各分隊未結案件數", chartData.openByUnit, true);
  makeBarChart(refs.vendorChart, "各維修廠商平均送修天數", chartData.vendorAverageRepairDays, true);
  makeLineChart(
    refs.monthlyReportedChart,
    "每月報修件數趨勢",
    chartData.monthlyReportedTrend,
    appConfig.chartPalette.warning,
  );
  makeLineChart(
    refs.monthlyClosedChart,
    "每月結案件數趨勢",
    chartData.monthlyClosedTrend,
    appConfig.chartPalette.safe,
  );
};

export const renderEquipmentCharts = (refs, chartData) => {
  makeDoughnutChart(refs.currentStatusChart, "器材狀態分布", chartData.currentStatusDistribution);
  makeDoughnutChart(
    refs.readinessStatusChart,
    "戰備狀態分布",
    chartData.readinessStatusDistribution,
  );
  makeBarChart(refs.categoryChart, "器材類別分布", chartData.categoryDistribution, true);
  makeBarChart(refs.unitChart, "各單位器材數", chartData.unitDistribution, true);
  makeDoughnutChart(
    refs.inspectionStatusChart,
    "檢查排程狀態",
    chartData.inspectionStatusDistribution,
  );
};

export const renderConsumableCharts = (refs, chartData) => {
  makeBarChart(refs.categoryChart, "耗材類別分布", chartData.categoryDistribution, true);
  makeBarChart(refs.unitChart, "各單位耗材品項數", chartData.unitDistribution, true);
  makeDoughnutChart(refs.expiryStatusChart, "效期狀態分布", chartData.expiryStatusDistribution);
  makeDoughnutChart(refs.stockStatusChart, "庫存狀態分布", chartData.stockStatusDistribution);
};

export const renderVehicleCharts = (refs, chartData) => {
  makeDoughnutChart(refs.statusChart, "車輛狀態分布", chartData.statusDistribution);
  makeBarChart(refs.typeChart, "車種分布", chartData.typeDistribution, true);
  makeBarChart(refs.unitChart, "各單位車輛數", chartData.unitDistribution, true);
  makeDoughnutChart(refs.maintenanceChart, "保養排程狀態", chartData.maintenanceDistribution);
};
